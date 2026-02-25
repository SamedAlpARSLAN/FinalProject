using CRM.DataAccess.Data;
using CRM.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Globalization;

namespace CRM_9.Controllers
{
    public class StatisticsController : Controller
    {
        private readonly ApplicationDbContext _context;

        public StatisticsController(ApplicationDbContext context)
        {
            _context = context;
        }

        // 📊 Genel İstatistikler Sayfası
        public IActionResult Index()
        {
            var viewModel = new StatisticsViewModel
            {
                TotalTasks = _context.TaskItems.Count(t => !t.IsDeleted),
                CompletedTasks = _context.TaskItems.Count(t => t.IsCompleted && !t.IsDeleted),

                BusiestDays = _context.CalendarTasks
                    .GroupBy(t => t.TaskDate.Date)
                    .Select(g => new BusyDayStat
                    {
                        Date = g.Key,
                        TaskCount = g.Count()
                    })
                    .OrderByDescending(x => x.TaskCount)
                    .Take(7)
                    .ToList(),

                TaskCategoryDistribution = _context.TaskAssignments
                    .GroupBy(t => t.TaskCategory)
                    .ToDictionary(
                        g => string.IsNullOrEmpty(g.Key) ? "Bilinmeyen" : g.Key,
                        g => g.Count()
                    ),

                TaskTypeDistribution = _context.TaskAssignments
                    .GroupBy(t => t.TaskType)
                    .ToDictionary(
                        g => string.IsNullOrEmpty(g.Key) ? "Bilinmeyen" : g.Key,
                        g => g.Count()
                    )
            };

            return View(viewModel);
        }

        // 📅 Belirli Gün Detayları
        [HttpGet]
        public IActionResult Details(DateTime date)
        {
            var tasks = _context.CalendarTasks
                .Where(t => t.TaskDate.Date == date.Date)
                .OrderBy(t => t.TaskDate)
                .ToList();

            ViewBag.DateLabel = date.ToString("dd MMMM yyyy", new CultureInfo("tr-TR"));
            return View("DailyDetails", tasks);
        }

        // 📈 Grafik Sayfası
        [HttpGet]
        public IActionResult Chart()
        {
            var viewModel = new StatisticsViewModel
            {
                TotalTasks = _context.TaskItems.Count(t => !t.IsDeleted),
                CompletedTasks = _context.TaskItems.Count(t => t.IsCompleted && !t.IsDeleted),

                TaskCategoryDistribution = _context.TaskAssignments
                    .GroupBy(t => t.TaskCategory)
                    .ToDictionary(
                        g => string.IsNullOrEmpty(g.Key) ? "Bilinmeyen" : g.Key,
                        g => g.Count()
                    ),

                TaskTypeDistribution = _context.TaskAssignments
                    .GroupBy(t => t.TaskType)
                    .ToDictionary(
                        g => string.IsNullOrEmpty(g.Key) ? "Bilinmeyen" : g.Key,
                        g => g.Count()
                    )
            };

            return View(viewModel);
        }

        // 🔍 Detay Bazlı Görünümler
        [HttpGet]
        public IActionResult DetailByType(string type)
        {
            List<DistributionItem> items = new();

            switch (type?.ToLower())
            {
                case "category":
                    items = _context.TaskAssignments
                        .GroupBy(t => t.TaskCategory)
                        .Select(g => new DistributionItem
                        {
                            Label = string.IsNullOrEmpty(g.Key) ? "Bilinmeyen" : g.Key,
                            Count = g.Count()
                        })
                        .OrderByDescending(x => x.Count)
                        .ToList();
                    ViewBag.Title = "Görev Kategori Dağılımı";
                    break;

                case "type":
                    items = _context.TaskAssignments
                        .GroupBy(t => t.TaskType)
                        .Select(g => new DistributionItem
                        {
                            Label = string.IsNullOrEmpty(g.Key) ? "Bilinmeyen" : g.Key,
                            Count = g.Count()
                        })
                        .OrderByDescending(x => x.Count)
                        .ToList();
                    ViewBag.Title = "Görev Türü Dağılımı";
                    break;

                case "busy":
                    var days = _context.CalendarTasks
                        .GroupBy(t => t.TaskDate.Date)
                        .Select(g => new BusyDayStat
                        {
                            Date = g.Key,
                            TaskCount = g.Count()
                        })
                        .OrderByDescending(g => g.TaskCount)
                        .ToList();
                    ViewBag.Title = "Yoğun Günler Detayı";
                    return View("BusyDays", days);

                default:
                    return RedirectToAction("Index");
            }

            return View("DistributionChart", items);
        }
    }
}
