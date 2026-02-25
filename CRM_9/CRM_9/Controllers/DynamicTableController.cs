using CRM.DataAccess.Data;
using CRM.Models;
using Microsoft.AspNetCore.Mvc;
using Newtonsoft.Json;

namespace CRM_9.Controllers
{
    public class DynamicTableController : Controller
    {
        private readonly ApplicationDbContext _db;

        public DynamicTableController(ApplicationDbContext db)
        {
            _db = db;
        }

        // Tabloları listele
        public IActionResult Index()
        {
            var tables = _db.DynamicTableDefinitions.ToList();
            return View(tables); // @model IEnumerable<DynamicTableDefinition>
        }

        // Yeni tablo oluştur (GET)
        public IActionResult CreateTable()
        {
            return View(); // @model DynamicTableDefinition
        }

        // Yeni tablo oluştur (POST)
        [HttpPost]
        [ValidateAntiForgeryToken]
        public IActionResult CreateTable(DynamicTableDefinition table)
        {
            if (!string.IsNullOrWhiteSpace(table.Fields))
                table.Fields = string.Join(",", table.Fields.Split(',').Select(f => f.Trim()));

            _db.DynamicTableDefinitions.Add(table);
            _db.SaveChanges();
            return RedirectToAction("Index");
        }

        // Tablo düzenleme (GET)
        public IActionResult EditTable(int id)
        {
            var table = _db.DynamicTableDefinitions.FirstOrDefault(t => t.Id == id);
            if (table == null) return NotFound();

            return View(table); // @model DynamicTableDefinition
        }

        // Tablo düzenleme (POST)
        [HttpPost]
        [ValidateAntiForgeryToken]
        public IActionResult EditTable(DynamicTableDefinition updated)
        {
            var table = _db.DynamicTableDefinitions.FirstOrDefault(t => t.Id == updated.Id);
            if (table == null) return NotFound();

            table.Name = updated.Name;
            table.Description = updated.Description;
            table.Fields = string.Join(",", updated.Fields.Split(',').Select(f => f.Trim()));

            _db.SaveChanges();
            return RedirectToAction("Index");
        }

        // Verileri görüntüle
        public IActionResult ViewData(int id)
        {
            var table = _db.DynamicTableDefinitions.FirstOrDefault(t => t.Id == id);
            if (table == null) return NotFound();

            var data = _db.DynamicTableData.Where(d => d.TableId == id).ToList();
            ViewBag.Headers = table.Fields.Split(',').ToList();
            ViewBag.Table = table;

            return View(data); // @model IEnumerable<DynamicTableData>
        }

        // Satır ekle (GET)
        public IActionResult AddData(int id)
        {
            var table = _db.DynamicTableDefinitions.FirstOrDefault(t => t.Id == id);
            if (table == null) return NotFound();

            ViewBag.Headers = table.Fields.Split(',').ToList();
            ViewBag.Table = table;

            return View(); // @model Dictionary<string, string>
        }

        // Satır ekle (POST)
        [HttpPost]
        [ValidateAntiForgeryToken]
        public IActionResult AddData(int id, Dictionary<string, string> fields)
        {
            var table = _db.DynamicTableDefinitions.FirstOrDefault(t => t.Id == id);
            if (table == null) return NotFound();

            var expected = table.Fields.Split(',').Select(f => f.Trim()).ToList();
            var dataDict = expected.ToDictionary(k => k, k => fields.ContainsKey(k) ? fields[k] : "");

            var row = new DynamicTableData
            {
                TableId = id,
                JsonData = JsonConvert.SerializeObject(dataDict),
                CreatedAt = DateTime.Now
            };

            _db.DynamicTableData.Add(row);
            _db.SaveChanges();

            return RedirectToAction("ViewData", new { id });
        }

        // Satır düzenle (GET)
        public IActionResult EditData(int id)
        {
            var row = _db.DynamicTableData.FirstOrDefault(r => r.Id == id);
            if (row == null) return NotFound();

            var table = _db.DynamicTableDefinitions.FirstOrDefault(t => t.Id == row.TableId);
            if (table == null) return NotFound();

            ViewBag.Table = table;
            ViewBag.Fields = JsonConvert.DeserializeObject<Dictionary<string, string>>(row.JsonData);

            return View(row); // @model DynamicTableData
        }

        // Satır düzenle (POST)
        [HttpPost]
        [ValidateAntiForgeryToken]
        public IActionResult EditData(int id, Dictionary<string, string> updatedFields)
        {
            var row = _db.DynamicTableData.FirstOrDefault(d => d.Id == id);
            if (row == null) return NotFound();

            row.JsonData = JsonConvert.SerializeObject(updatedFields);
            _db.SaveChanges();

            return RedirectToAction("ViewData", new { id = row.TableId });
        }

        // Satır sil (GET)
        public IActionResult DeleteData(int id)
        {
            var row = _db.DynamicTableData.FirstOrDefault(d => d.Id == id);
            if (row == null) return NotFound();

            var table = _db.DynamicTableDefinitions.FirstOrDefault(t => t.Id == row.TableId);
            if (table == null) return NotFound();

            ViewBag.Table = table;
            ViewBag.Fields = JsonConvert.DeserializeObject<Dictionary<string, string>>(row.JsonData);

            return View(row); // @model DynamicTableData
        }

        // Satır sil (POST)
        [HttpPost, ActionName("DeleteData")]
        [ValidateAntiForgeryToken]
        public IActionResult DeleteDataConfirmed(int id)
        {
            var row = _db.DynamicTableData.FirstOrDefault(d => d.Id == id);
            if (row == null) return NotFound();

            int tableId = row.TableId;

            _db.DynamicTableData.Remove(row);
            _db.SaveChanges();

            return RedirectToAction("ViewData", new { id = tableId });
        }

        // Tabloyu sil
        [HttpPost]
        [ValidateAntiForgeryToken]
        public IActionResult DeleteTable(int id)
        {
            var table = _db.DynamicTableDefinitions.FirstOrDefault(t => t.Id == id);
            if (table == null) return NotFound();

            var rows = _db.DynamicTableData.Where(d => d.TableId == id).ToList();
            _db.DynamicTableData.RemoveRange(rows);
            _db.DynamicTableDefinitions.Remove(table);
            _db.SaveChanges();

            return RedirectToAction("Index");
        }
    }
}
