
using CRM.DataAccess.Data;
using CRM.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System;
using System.Linq;
using System.Threading.Tasks;

namespace CRM_9.Controllers
{
    public class TaskController : Controller
    {
        private readonly ApplicationDbContext _context;

        public TaskController(ApplicationDbContext context)
        {
            _context = context;
        }

        // GET: Task
        public async Task<IActionResult> Index()
        {
            var tasks = await _context.TaskItems
                .Include(t => t.ParentTask)
                .Where(t => !t.IsDeleted)
                .OrderByDescending(t => t.CreatedAt)
                .ToListAsync();

            return View(tasks);
        }

        // GET: Task/Details/5
        public async Task<IActionResult> Details(int? id)
        {
            if (id == null) return NotFound();

            var task = await _context.TaskItems
                .Include(t => t.SubTasks)
                .Include(t => t.ParentTask)
                .FirstOrDefaultAsync(t => t.Id == id && !t.IsDeleted);

            if (task == null) return NotFound();

            return View(task);
        }

        // GET: Task/Create
        public IActionResult Create()
        {
            ViewBag.AllTasks = _context.TaskItems
                .Where(t => !t.IsDeleted && !t.IsCompleted)
                .OrderByDescending(t => t.CreatedAt)
                .ToList();

            return View();
        }

        // POST: Task/Create
        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> Create(TaskItem task)
        {
            if (!ModelState.IsValid)
            {
                ViewBag.AllTasks = _context.TaskItems
                    .Where(t => !t.IsDeleted && !t.IsCompleted)
                    .OrderByDescending(t => t.CreatedAt)
                    .ToList();

                return View(task);
            }

            task.CreatedAt = DateTime.Now;
            if (!task.IncludeRACI)
                task.RACI = null;

            _context.TaskItems.Add(task);
            await _context.SaveChangesAsync();
            return RedirectToAction(nameof(Index));
        }

        // GET: Task/Edit/5
        public async Task<IActionResult> Edit(int? id)
        {
            if (id == null) return NotFound();

            var task = await _context.TaskItems.FindAsync(id);
            if (task == null || task.IsDeleted) return NotFound();

            ViewBag.AllTasks = _context.TaskItems
                .Where(t => !t.IsDeleted && t.Id != task.Id)
                .OrderByDescending(t => t.CreatedAt)
                .ToList();

            return View(task);
        }

        // POST: Task/Edit/5
        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> Edit(int id, TaskItem updatedTask)
        {
            if (id != updatedTask.Id) return NotFound();

            if (!ModelState.IsValid)
            {
                ViewBag.AllTasks = _context.TaskItems
                    .Where(t => !t.IsDeleted && t.Id != updatedTask.Id)
                    .OrderByDescending(t => t.CreatedAt)
                    .ToList();

                return View(updatedTask);
            }

            var existing = await _context.TaskItems.FindAsync(id);
            if (existing == null || existing.IsDeleted) return NotFound();

            existing.Title = updatedTask.Title;
            existing.Description = updatedTask.Description;
            existing.DueDate = updatedTask.DueDate;
            existing.Priority = updatedTask.Priority;
            existing.AssignedTo = updatedTask.AssignedTo;
            existing.IncludeRACI = updatedTask.IncludeRACI;
            existing.RACI = updatedTask.IncludeRACI ? updatedTask.RACI : null;
            existing.ReminderDate = updatedTask.ReminderDate;
            existing.IsCompleted = updatedTask.IsCompleted;
            existing.UpdatedAt = DateTime.Now;
            existing.ParentTaskId = updatedTask.ParentTaskId;

            if (updatedTask.IsCompleted && !existing.CompletedAt.HasValue)
                existing.CompletedAt = DateTime.Now;

            _context.TaskItems.Update(existing);
            await _context.SaveChangesAsync();

            return RedirectToAction(nameof(Index));
        }

        // GET: Task/Delete/5
        public async Task<IActionResult> Delete(int? id)
        {
            if (id == null) return NotFound();

            var task = await _context.TaskItems
                .FirstOrDefaultAsync(t => t.Id == id && !t.IsDeleted);

            if (task == null) return NotFound();

            return View(task);
        }

        // POST: Task/DeleteConfirmed/5
        [HttpPost, ActionName("DeleteConfirmed")]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> DeleteConfirmed(int id)
        {
            var task = await _context.TaskItems.FindAsync(id);
            if (task != null)
            {
                task.IsDeleted = true;
                _context.TaskItems.Update(task);
                await _context.SaveChangesAsync();
            }
            return RedirectToAction(nameof(Index));
        }
    }
}
