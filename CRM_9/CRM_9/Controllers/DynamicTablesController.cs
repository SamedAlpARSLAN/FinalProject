using CRM.DataAccess.Data;
using CRM.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using OfficeOpenXml;
using System.Text;
using System.Text.Json;

namespace CRM_9.Controllers
{
    public class DynamicTablesController : Controller
    {
        private readonly ApplicationDbContext _context;
        private readonly IWebHostEnvironment _env;

        public DynamicTablesController(ApplicationDbContext context, IWebHostEnvironment env)
        {
            _context = context;
            _env = env;
        }

        public IActionResult Index()
        {
            var tables = _context.UploadedTables.Include(t => t.Rows).OrderByDescending(t => t.CreatedAt).ToList();
            return View(tables);
        }

        public IActionResult Upload()
        {
            return View();
        }

        [HttpPost]
        public async Task<IActionResult> Upload(IFormFile file)
        {
            if (file == null || file.Length == 0)
                return BadRequest("Dosya seçilmedi.");

            var table = new UploadedTable
            {
                TableName = Path.GetFileNameWithoutExtension(file.FileName),
                Rows = new List<UploadedRow>()
            };

            using var stream = new MemoryStream();
            await file.CopyToAsync(stream);
            stream.Position = 0;

            List<string> headers = new();

            if (file.FileName.EndsWith(".xlsx"))
            {
                ExcelPackage.LicenseContext = LicenseContext.NonCommercial;
                using var package = new ExcelPackage(stream);
                var worksheet = package.Workbook.Worksheets.First();
                int colCount = worksheet.Dimension.Columns;
                int rowCount = worksheet.Dimension.Rows;

                for (int col = 1; col <= colCount; col++)
                    headers.Add(worksheet.Cells[1, col].Text);

                for (int row = 2; row <= rowCount; row++)
                {
                    var rowData = new Dictionary<string, string>();
                    for (int col = 1; col <= colCount; col++)
                        rowData[headers[col - 1]] = worksheet.Cells[row, col].Text;

                    table.Rows.Add(new UploadedRow
                    {
                        JsonData = JsonSerializer.Serialize(rowData)
                    });
                }
            }
            else if (file.FileName.EndsWith(".csv"))
            {
                using var reader = new StreamReader(stream);
                string? line;
                bool isFirstLine = true;
                char delimiter = ',';

                while ((line = await reader.ReadLineAsync()) != null)
                {
                    if (isFirstLine)
                    {
                        delimiter = line.Contains(';') ? ';' : ',';
                        var cols = line.Split(delimiter);
                        headers.AddRange(cols);
                        isFirstLine = false;
                    }
                    else
                    {
                        var values = line.Split(delimiter);
                        var rowData = new Dictionary<string, string>();
                        for (int i = 0; i < headers.Count; i++)
                            rowData[headers[i]] = values.ElementAtOrDefault(i) ?? "";

                        table.Rows.Add(new UploadedRow
                        {
                            JsonData = JsonSerializer.Serialize(rowData)
                        });
                    }
                }
            }

            _context.UploadedTables.Add(table);
            await _context.SaveChangesAsync();

            return RedirectToAction("Index");
        }

        public IActionResult Details(int id)
        {
            var table = _context.UploadedTables.Include(t => t.Rows).FirstOrDefault(t => t.Id == id);
            if (table == null) return NotFound();

            var headers = new HashSet<string>();
            var combinedModel = new List<(int RowId, Dictionary<string, string> Data)>();

            foreach (var row in table.Rows)
            {
                var dict = JsonSerializer.Deserialize<Dictionary<string, string>>(row.JsonData);
                if (dict != null)
                {
                    combinedModel.Add((row.Id, dict));
                    foreach (var key in dict.Keys)
                        headers.Add(key);
                }
            }

            ViewBag.Headers = headers.ToList();
            ViewBag.Table = table;

            return View(combinedModel);
        }

        [HttpPost]
        public IActionResult UpdateHeaders(int tableId, List<string> newHeaders)
        {
            var table = _context.UploadedTables.Include(t => t.Rows).FirstOrDefault(t => t.Id == tableId);
            if (table == null) return NotFound();

            if (!table.Rows.Any()) return RedirectToAction("Details", new { id = tableId });

            var firstRow = table.Rows.First();
            var originalDict = JsonSerializer.Deserialize<Dictionary<string, string>>(firstRow.JsonData);
            if (originalDict == null) return RedirectToAction("Details", new { id = tableId });

            var oldHeaders = originalDict.Keys.ToList();
            if (oldHeaders.Count != newHeaders.Count)
            {
                TempData["Error"] = "Başlık sayısı uyuşmuyor.";
                return RedirectToAction("Details", new { id = tableId });
            }

            foreach (var row in table.Rows)
            {
                var oldData = JsonSerializer.Deserialize<Dictionary<string, string>>(row.JsonData);
                if (oldData == null) continue;

                var newData = new Dictionary<string, string>();
                for (int i = 0; i < oldHeaders.Count; i++)
                {
                    var oldKey = oldHeaders[i];
                    var newKey = newHeaders[i];
                    newData[newKey] = oldData.ContainsKey(oldKey) ? oldData[oldKey] : "";
                }

                row.JsonData = JsonSerializer.Serialize(newData);
            }

            _context.SaveChanges();
            TempData["Success"] = "Başlıklar başarıyla güncellendi.";
            return RedirectToAction("Details", new { id = tableId });
        }

        public IActionResult ExportCsv(int id)
        {
            var table = _context.UploadedTables.Include(t => t.Rows).FirstOrDefault(t => t.Id == id);
            if (table == null) return NotFound();

            var sb = new StringBuilder();
            var headers = new HashSet<string>();
            var rowData = new List<Dictionary<string, string>>();

            foreach (var row in table.Rows)
            {
                var dict = JsonSerializer.Deserialize<Dictionary<string, string>>(row.JsonData);
                if (dict != null)
                {
                    rowData.Add(dict);
                    foreach (var key in dict.Keys)
                        headers.Add(key);
                }
            }

            var headerList = headers.ToList();
            sb.AppendLine(string.Join(";", headerList));
            foreach (var row in rowData)
            {
                var line = string.Join(";", headerList.Select(h => row.ContainsKey(h) ? row[h] : ""));
                sb.AppendLine(line);
            }

            return File(Encoding.UTF8.GetBytes(sb.ToString()), "text/csv", table.TableName + ".csv");
        }

        public IActionResult ExportExcel(int id)
        {
            var table = _context.UploadedTables.Include(t => t.Rows).FirstOrDefault(t => t.Id == id);
            if (table == null) return NotFound();

            var headers = new HashSet<string>();
            var rowData = new List<Dictionary<string, string>>();

            foreach (var row in table.Rows)
            {
                var dict = JsonSerializer.Deserialize<Dictionary<string, string>>(row.JsonData);
                if (dict != null)
                {
                    rowData.Add(dict);
                    foreach (var key in dict.Keys)
                        headers.Add(key);
                }
            }

            ExcelPackage.LicenseContext = LicenseContext.NonCommercial;
            using var package = new ExcelPackage();
            var worksheet = package.Workbook.Worksheets.Add(table.TableName);

            var headerList = headers.ToList();
            for (int i = 0; i < headerList.Count; i++)
                worksheet.Cells[1, i + 1].Value = headerList[i];

            for (int i = 0; i < rowData.Count; i++)
            {
                for (int j = 0; j < headerList.Count; j++)
                {
                    var key = headerList[j];
                    worksheet.Cells[i + 2, j + 1].Value = rowData[i].ContainsKey(key) ? rowData[i][key] : "";
                }
            }

            var bytes = package.GetAsByteArray();
            return File(bytes, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", table.TableName + ".xlsx");
        }

        public IActionResult DeleteTable(int id)
        {
            var table = _context.UploadedTables.Include(t => t.Rows).FirstOrDefault(t => t.Id == id);
            if (table == null) return NotFound();

            _context.UploadedRows.RemoveRange(table.Rows);
            _context.UploadedTables.Remove(table);
            _context.SaveChanges();

            return RedirectToAction("Index");
        }

        public IActionResult DeleteRow(int id, int tableId)
        {
            var row = _context.UploadedRows.Find(id);
            if (row == null) return NotFound();

            _context.UploadedRows.Remove(row);
            _context.SaveChanges();

            return RedirectToAction("Details", new { id = tableId });
        }

        // ✅ Yeni Satır Ekleme
        [HttpPost]
        public IActionResult AddRow(int tableId, Dictionary<string, string> newData)
        {
            var table = _context.UploadedTables.Include(t => t.Rows).FirstOrDefault(t => t.Id == tableId);
            if (table == null) return NotFound();

            var row = new UploadedRow
            {
                TableId = tableId,
                JsonData = JsonSerializer.Serialize(newData)
            };

            _context.UploadedRows.Add(row);
            _context.SaveChanges();

            return RedirectToAction("Details", new { id = tableId });
        }

        // ✅ Satır Güncelleme
        [HttpPost]
        public IActionResult UpdateRow(int rowId, int tableId, Dictionary<string, string> updatedData)
        {
            var row = _context.UploadedRows.FirstOrDefault(r => r.Id == rowId && r.TableId == tableId);
            if (row == null) return NotFound();

            row.JsonData = JsonSerializer.Serialize(updatedData);
            _context.SaveChanges();

            return RedirectToAction("Details", new { id = tableId });
        }
    }
}
