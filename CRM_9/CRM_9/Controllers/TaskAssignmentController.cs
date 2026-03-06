using CRM.DataAccess.Data;
using CRM.Models;
using CRM_9.Services;
using Microsoft.AspNetCore.Mvc;

namespace CRM_9.Controllers
{
    public class TaskAssignmentController : Controller
    {
        private readonly ApplicationDbContext _db;
        private readonly IOcrTaskExtractionService _ocrTaskExtractionService;
        private readonly IWebHostEnvironment _environment;

        public TaskAssignmentController(ApplicationDbContext db, IOcrTaskExtractionService ocrTaskExtractionService, IWebHostEnvironment environment)
        {
            _db = db;
            _ocrTaskExtractionService = ocrTaskExtractionService;
            _environment = environment;
        }

        // Görevleri listele
        public IActionResult Index()
        {
            List<TaskAssignment> taskList = _db.TaskAssignments.ToList();
            return View(taskList);
        }

        // Görselden OCR ile görev oluşturma ekranı (GET)
        [HttpGet]
        public IActionResult CreateFromImage()
        {
            return View();
        }

        // Görselden OCR ile görev oluşturma (POST)
        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> CreateFromImage(IFormFile imageFile)
        {
            if (imageFile == null || imageFile.Length == 0)
            {
                TempData["ErrorMessage"] = "Lütfen bir görsel dosyası seçin.";
                return View();
            }

            var extension = Path.GetExtension(imageFile.FileName).ToLowerInvariant();
            var allowedExtensions = new[] { ".png", ".jpg", ".jpeg", ".bmp", ".webp" };
            if (!allowedExtensions.Contains(extension))
            {
                TempData["ErrorMessage"] = "Sadece görsel dosyaları yüklenebilir (.png, .jpg, .jpeg, .bmp, .webp).";
                return View();
            }

            var ocrUploadFolder = Path.Combine(_environment.WebRootPath, "uploads", "ocr");
            Directory.CreateDirectory(ocrUploadFolder);

            var generatedFileName = $"{Guid.NewGuid()}{extension}";
            var absoluteFilePath = Path.Combine(ocrUploadFolder, generatedFileName);
            await using (var stream = new FileStream(absoluteFilePath, FileMode.Create))
            {
                await imageFile.CopyToAsync(stream);
            }

            try
            {
                var extraction = await _ocrTaskExtractionService.ExtractFromImageAsync(absoluteFilePath);

                var taskContent = string.IsNullOrWhiteSpace(extraction.TaskContent)
                    ? "OCR ile çıkarılan görev"
                    : extraction.TaskContent.Trim();
                var assignedTo = string.IsNullOrWhiteSpace(extraction.AssignedTo)
                    ? "Belirsiz"
                    : extraction.AssignedTo.Trim();
                var assignedBy = string.IsNullOrWhiteSpace(extraction.AssignedBy)
                    ? "OCR"
                    : extraction.AssignedBy.Trim();
                var structuredTaskNotes = BuildStructuredTaskNotes(extraction.TaskDueDate, assignedTo, taskContent);

                var newTask = new TaskAssignment
                {
                    TaskContent = taskContent,
                    TaskStatus = "Bekliyor",
                    TaskDueDate = extraction.TaskDueDate ?? DateTime.Now.AddDays(1),
                    AssignedBy = assignedBy,
                    AssignedTo = assignedTo,
                    AssignedDate = DateTime.Now,
                    CompletedDate = null,
                    TaskPriority = "Orta",
                    TaskType = "OCR",
                    TaskCategory = "Otomatik",
                    TaskSubCategory = extraction.Engine,
                    TaskLocation = "Belirtilmedi",
                    TaskNotes = structuredTaskNotes,
                    TaskAttachments = $"/uploads/ocr/{generatedFileName}",
                    TaskComments = $"OCR motoru: {extraction.Engine} | Güven: {Math.Round(extraction.Confidence, 2)}",
                    RequiresFollowUp = false,
                    FollowUpDate = null,
                    FollowUpTime = null,
                    FollowUpStatus = string.Empty,
                    FollowUpNotes = string.Empty,
                    FollowUpAttachments = null,
                    FollowUpComments = string.Empty,
                    FollowUpCategory = string.Empty,
                    FollowUpSubCategory = string.Empty,
                    FollowUpLocation = string.Empty,
                    FollowUpAssignedTo = string.Empty
                };

                var ocrLog = new OcrTaskLog
                {
                    SourceImagePath = $"/uploads/ocr/{generatedFileName}",
                    RawText = extraction.RawText ?? string.Empty,
                    Engine = string.IsNullOrWhiteSpace(extraction.Engine) ? "unknown" : extraction.Engine,
                    Confidence = extraction.Confidence,
                    CreatedAt = DateTime.Now,
                    CreatedTaskAssignment = newTask
                };

                _db.TaskAssignments.Add(newTask);
                _db.OcrTaskLogs.Add(ocrLog);
                await _db.SaveChangesAsync();

                TempData["SuccessMessage"] = "Görev OCR ile otomatik oluşturuldu. Düzenlemek için listeden 'Edit' kullanabilirsin.";
                return RedirectToAction(nameof(Index));
            }
            catch (Exception ex)
            {
                var safeMessage = ex.Message.Length > 500 ? ex.Message.Substring(0, 500) + "..." : ex.Message;
                TempData["ErrorMessage"] = $"OCR sırasında hata oluştu: {safeMessage}";
                return View();
            }
        }

        // Yeni görev oluştur (GET)
        public IActionResult Create()
        {
            return View();
        }

        // Yeni görev oluştur (POST)
        [HttpPost]
        [ValidateAntiForgeryToken]
        public IActionResult Create(TaskAssignment obj)
        {
            if (ModelState.IsValid)
            {
                _db.TaskAssignments.Add(obj);
                _db.SaveChanges();
                return RedirectToAction("Index");
            }
            return View(obj);
        }

        // Görev detayları
        public IActionResult Details(int id)
        {
            var task = _db.TaskAssignments.FirstOrDefault(t => t.TaskAssignmentId == id);
            if (task == null)
            {
                return NotFound();
            }
            return View(task);
        }

        // Görev silme onay sayfası (GET)
        public IActionResult Delete(int id)
        {
            var task = _db.TaskAssignments.FirstOrDefault(t => t.TaskAssignmentId == id);
            if (task == null)
            {
                return NotFound();
            }
            return View(task);
        }

        // Görevi sil (POST) — HATA BURADA DÜZELTİLDİ
        [HttpPost, ActionName("Delete")]
        [ValidateAntiForgeryToken]
        public IActionResult DeleteConfirmed(int id)
        {
            var task = _db.TaskAssignments.FirstOrDefault(t => t.TaskAssignmentId == id);
            if (task == null)
            {
                return NotFound();
            }

            _db.TaskAssignments.Remove(task);
            _db.SaveChanges();
            return RedirectToAction("Index");
        }

        // Görev düzenle (GET)
        public IActionResult Edit(int id)
        {
            var task = _db.TaskAssignments.FirstOrDefault(t => t.TaskAssignmentId == id);
            if (task == null)
            {
                return NotFound();
            }
            return View(task);
        }

        // Görev düzenle (POST)
        [HttpPost]
        [ValidateAntiForgeryToken]
        public IActionResult Edit(TaskAssignment obj)
        {
            if (ModelState.IsValid)
            {
                _db.TaskAssignments.Update(obj);
                _db.SaveChanges();
                return RedirectToAction("Index");
            }
            return View(obj);
        }

        private static string BuildStructuredTaskNotes(DateTime? dueDate, string assignedTo, string taskContent)
        {
            var dueDateDisplay = dueDate.HasValue ? dueDate.Value.ToString("dd.MM.yyyy") : "Belirtilmedi";
            var assignedDisplay = string.IsNullOrWhiteSpace(assignedTo) ? "Belirtilmedi" : assignedTo.Trim();
            var contentDisplay = string.IsNullOrWhiteSpace(taskContent) ? "Belirtilmedi" : taskContent.Trim();

            return $"Teslim Tarihi: {dueDateDisplay} // Atanan: {assignedDisplay} // İçerik: {contentDisplay}";
        }
    }
}
