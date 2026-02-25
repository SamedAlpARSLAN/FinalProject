// Controllers/DynamicBoardController.cs
using CRM.DataAccess.Data;
using CRM.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace CRM_9.Controllers
{
    public class DynamicBoardController : Controller
    {
        private readonly ApplicationDbContext _context;

        public DynamicBoardController(ApplicationDbContext context)
        {
            _context = context;
        }

        // GÖREV PANOSU (Index)
        public async Task<IActionResult> Index()
        {
            var items = await _context.DynamicBoardItems
                .Include(i => i.Comments)
                .OrderByDescending(i => i.CreatedAt)
                .ToListAsync();

            return View(items);
        }

        // DETAY
        public async Task<IActionResult> Details(int? id)
        {
            if (id == null) return NotFound();
            var item = await _context.DynamicBoardItems.Include(i => i.Comments)
                .FirstOrDefaultAsync(i => i.Id == id);
            if (item == null) return NotFound();
            item.Comments = item.Comments?.OrderByDescending(c => c.CreatedAt).ToList();
            ViewBag.NewComment = new DynamicBoardComment { BoardItemId = item.Id };
            return View(item);
        }

        // OLUŞTUR (GET)
        public IActionResult Create()
        {
            return View(new DynamicBoardItem { Progress = 0, CreatedAt = DateTime.Now });
        }

        // OLUŞTUR (POST)
        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> Create(DynamicBoardItem item)
        {
            if (!ModelState.IsValid) return View(item);

            item.CreatedAt = DateTime.Now;
            item.UpdatedAt = null;
            item.CreatedBy = User.Identity?.Name ?? "Anonim";
            var visibleRoles = new[] { item.RoleR, item.RoleA, item.RoleC, item.RoleI }
                .Where(r => !string.IsNullOrWhiteSpace(r)).Distinct();
            item.VisibleToRoles = string.Join(",", visibleRoles);

            _context.DynamicBoardItems.Add(item);
            await _context.SaveChangesAsync();

            TempData["SuccessMessage"] = "Yeni görev başarıyla oluşturuldu.";
            return RedirectToAction(nameof(Index));
        }

        // DÜZENLE (GET)
        public async Task<IActionResult> Edit(int? id)
        {
            if (id == null) return NotFound();
            var item = await _context.DynamicBoardItems.FindAsync(id);
            if (item == null) return NotFound();
            return View(item);
        }

        // DÜZENLE (POST)
        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> Edit(int id, DynamicBoardItem updated)
        {
            if (id != updated.Id) return NotFound();
            if (!ModelState.IsValid) return View(updated);

            try
            {
                updated.UpdatedAt = DateTime.Now;
                updated.VisibleToRoles = string.Join(",",
                    new[] { updated.RoleR, updated.RoleA, updated.RoleC, updated.RoleI }
                    .Where(r => !string.IsNullOrWhiteSpace(r)).Distinct());

                _context.Update(updated);
                await _context.SaveChangesAsync();

                TempData["SuccessMessage"] = "Görev başarıyla güncellendi.";
            }
            catch (DbUpdateConcurrencyException)
            {
                if (!_context.DynamicBoardItems.Any(e => e.Id == updated.Id))
                    return NotFound();

                throw;
            }

            return RedirectToAction(nameof(Index));
        }

        // SİL (GET)
        public async Task<IActionResult> Delete(int? id)
        {
            if (id == null) return RedirectToAction(nameof(Index));
            var item = await _context.DynamicBoardItems.FirstOrDefaultAsync(i => i.Id == id);
            if (item == null) return RedirectToAction(nameof(Index));
            return View(item);
        }

        // SİL (POST)
        [HttpPost, ActionName("Delete")]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> DeleteConfirmed(int id)
        {
            var item = await _context.DynamicBoardItems.FindAsync(id);
            if (item == null) return RedirectToAction(nameof(Index));
            _context.DynamicBoardItems.Remove(item);
            await _context.SaveChangesAsync();
            TempData["SuccessMessage"] = "Görev başarıyla silindi.";
            return RedirectToAction(nameof(Index));
        }

        // YORUM EKLE
        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> AddComment(DynamicBoardComment comment)
        {
            if (string.IsNullOrWhiteSpace(comment.Content))
                ModelState.AddModelError("Content", "Yorum boş olamaz.");

            if (!ModelState.IsValid)
            {
                var item = await _context.DynamicBoardItems
                    .Include(i => i.Comments)
                    .FirstOrDefaultAsync(i => i.Id == comment.BoardItemId);

                if (item == null)
                    return NotFound();

                item.Comments = item.Comments?.OrderByDescending(c => c.CreatedAt).ToList();
                ViewBag.NewComment = comment;
                return View("Details", item);
            }

            comment.Author = string.IsNullOrWhiteSpace(comment.Author) ? "Anonim" : comment.Author;
            comment.CreatedAt = DateTime.Now;

            _context.DynamicBoardComments.Add(comment);
            await _context.SaveChangesAsync();

            TempData["SuccessMessage"] = "Yorum başarıyla eklendi.";
            return RedirectToAction("Details", new { id = comment.BoardItemId });
        }

        // RACI MATRİSİ OLUŞTUR (GET)
        public IActionResult RaciMatrixCreate()
        {
            return View(new DynamicBoardItem { Progress = 0, CreatedAt = DateTime.Now });
        }

        // RACI MATRİSİ OLUŞTUR (POST)
        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> RaciMatrixCreate(DynamicBoardItem item)
        {
            if (!ModelState.IsValid) return View(item);

            item.CreatedAt = DateTime.Now;
            item.UpdatedAt = null;
            item.CreatedBy = User.Identity?.Name ?? "Anonim";
            var visibleRoles = new[] { item.RoleR, item.RoleA, item.RoleC, item.RoleI }
                .Where(r => !string.IsNullOrWhiteSpace(r)).Distinct();
            item.VisibleToRoles = string.Join(",", visibleRoles);

            _context.DynamicBoardItems.Add(item);
            await _context.SaveChangesAsync();

            TempData["SuccessMessage"] = "RACI Matrisi başarıyla oluşturuldu.";
            return RedirectToAction(nameof(Index));
        }

        // RACI MATRİSİ DETAY (tek görev için)
        public async Task<IActionResult> RaciMatrix(int? id)
        {
            if (id == null) return NotFound();
            var item = await _context.DynamicBoardItems.FindAsync(id);
            if (item == null) return NotFound();
            return View(item);
        }

        // RACI GÖREVLERİM (Kullanıcıya atanmış görevler)
        public async Task<IActionResult> RaciOverview()
        {
            var user = User.Identity?.Name ?? "Anonim";
            var items = await _context.DynamicBoardItems
                .Where(x =>
                    (x.RoleR != null && x.RoleR.Contains(user)) ||
                    (x.RoleA != null && x.RoleA.Contains(user)) ||
                    (x.RoleC != null && x.RoleC.Contains(user)) ||
                    (x.RoleI != null && x.RoleI.Contains(user))
                )
                .OrderByDescending(x => x.CreatedAt)
                .ToListAsync();
            return View(items);
        }

        // YETKİLİ OLDUĞUM GÖREVLER (VisibleToRoles içinde kullanıcı varsa)
        public async Task<IActionResult> RoleFilter()
        {
            var user = User.Identity?.Name ?? "Anonim";
            var items = await _context.DynamicBoardItems
                .Where(x => x.VisibleToRoles != null && x.VisibleToRoles.Contains(user))
                .OrderByDescending(x => x.CreatedAt)
                .ToListAsync();
            return View(items);
        }

        // RACI GLOBAL ÖZETİ (RACI rol istatistikleri + chart + tablo)
        public async Task<IActionResult> RaciSummary()
        {
            var tasks = await _context.DynamicBoardItems.OrderByDescending(i => i.CreatedAt).ToListAsync();

            // Görev Tablosu
            var taskSummaries = tasks.Select(t => new RaciTaskSummary
            {
                TaskId = t.Id,
                TaskTitle = t.Title,
                RoleR = string.IsNullOrWhiteSpace(t.RoleR) ? "-" : t.RoleR,
                RoleA = string.IsNullOrWhiteSpace(t.RoleA) ? "-" : t.RoleA,
                RoleC = string.IsNullOrWhiteSpace(t.RoleC) ? "-" : t.RoleC,
                RoleI = string.IsNullOrWhiteSpace(t.RoleI) ? "-" : t.RoleI
            }).ToList();

            // Kullanıcı-Role Sayacı
            var userDict = new Dictionary<string, RaciUserSummary>(StringComparer.OrdinalIgnoreCase);

            void AddRole(string? userNames, Action<RaciUserSummary> increment)
            {
                if (string.IsNullOrWhiteSpace(userNames))
                    return;
                foreach (var user in userNames.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
                {
                    if (!userDict.TryGetValue(user, out var entry))
                    {
                        entry = new RaciUserSummary { UserName = user };
                        userDict[user] = entry;
                    }
                    increment(entry);
                }
            }

            foreach (var t in tasks)
            {
                AddRole(t.RoleR, u => u.ResponsibleCount++);
                AddRole(t.RoleA, u => u.AccountableCount++);
                AddRole(t.RoleC, u => u.ConsultedCount++);
                AddRole(t.RoleI, u => u.InformedCount++);
            }

            var model = new RaciSummaryViewModel
            {
                UserSummaries = userDict.Values
                    .OrderByDescending(u => u.ResponsibleCount + u.AccountableCount + u.ConsultedCount + u.InformedCount)
                    .ThenBy(u => u.UserName)
                    .ToList(),
                TaskSummaries = taskSummaries
            };

            return View(model);
        }
    }
}
