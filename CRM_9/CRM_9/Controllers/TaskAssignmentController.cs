using CRM.DataAccess.Data;
using CRM.Models;
using Microsoft.AspNetCore.Mvc;

namespace CRM_9.Controllers
{
    public class TaskAssignmentController : Controller
    {
        private readonly ApplicationDbContext _db;

        public TaskAssignmentController(ApplicationDbContext db)
        {
            _db = db;
        }

        // Görevleri listele
        public IActionResult Index()
        {
            List<TaskAssignment> taskList = _db.TaskAssignments.ToList();
            return View(taskList);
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
    }
}
