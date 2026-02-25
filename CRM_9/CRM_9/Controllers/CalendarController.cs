// 📁 Controllers/CalendarController.cs
using CRM.DataAccess.Data;
using CRM.Models;
using Microsoft.AspNetCore.Mvc;
using System.Globalization;
using System.Linq;

namespace CRM_9.Controllers
{
    public class CalendarController : Controller
    {
        private readonly ApplicationDbContext _context;

        public CalendarController(ApplicationDbContext context)
        {
            _context = context;
        }

        public IActionResult Index(DateTime? selectedDate, string viewMode = "Month")
        {
            DateTime currentDate = selectedDate ?? DateTime.Today;
            var tasks = _context.CalendarTasks.ToList();

            var model = new CalendarViewModel
            {
                CurrentDate = currentDate,
                ViewMode = viewMode
            };

            if (viewMode == "Month")
                model.Days = GenerateMonthDays(currentDate, tasks);
            else if (viewMode == "Week")
                model.Days = GenerateWeekDays(currentDate, tasks);
            else if (viewMode == "Day")
                model.Hours = GenerateDayHours(currentDate, tasks);

            return View(model);
        }

        private List<CalendarDay> GenerateMonthDays(DateTime date, List<CalendarTask> tasks)
        {
            var days = new List<CalendarDay>();
            var firstDay = new DateTime(date.Year, date.Month, 1);
            int totalDays = DateTime.DaysInMonth(date.Year, date.Month);

            for (int i = 0; i < totalDays; i++)
            {
                var current = firstDay.AddDays(i);
                var dayTasks = tasks.Where(t => t.TaskDate.Date == current.Date).ToList();

                days.Add(new CalendarDay
                {
                    Date = current,
                    Display = current.ToString("dd MMM ddd", new CultureInfo("tr-TR")),
                    Tasks = dayTasks
                });
            }

            return days;
        }

        private List<CalendarDay> GenerateWeekDays(DateTime date, List<CalendarTask> tasks)
        {
            var startOfWeek = date.AddDays(-(int)date.DayOfWeek + (int)DayOfWeek.Monday);
            var days = new List<CalendarDay>();

            for (int i = 0; i < 7; i++)
            {
                var current = startOfWeek.AddDays(i);
                var dayTasks = tasks.Where(t => t.TaskDate.Date == current.Date).ToList();

                days.Add(new CalendarDay
                {
                    Date = current,
                    Display = current.ToString("dd MMM ddd", new CultureInfo("tr-TR")),
                    Tasks = dayTasks
                });
            }

            return days;
        }

        private List<CalendarHour> GenerateDayHours(DateTime date, List<CalendarTask> tasks)
        {
            var hours = new List<CalendarHour>();

            for (int i = 0; i < 24; i++)
            {
                var hour = new DateTime(date.Year, date.Month, date.Day, i, 0, 0);
                var hourTasks = tasks.Where(t => t.TaskDate.Hour == i && t.TaskDate.Date == date.Date).ToList();

                hours.Add(new CalendarHour
                {
                    Time = hour,
                    Tasks = hourTasks
                });
            }

            return hours;
        }

        [HttpGet]
        public IActionResult AddTask(DateTime date)
        {
            ViewBag.SelectedDate = date;
            return View();
        }

        [HttpPost]
        [ValidateAntiForgeryToken]
        public IActionResult AddTask(CalendarTask task)
        {
            if (!ModelState.IsValid)
                return RedirectToAction("Index");

            _context.CalendarTasks.Add(task);
            _context.SaveChanges();

            TempData["Success"] = $"{task.TaskDate:dd.MM.yyyy} tarihine görev eklendi.";
            return RedirectToAction("Index", new { selectedDate = task.TaskDate });
        }

        [HttpPost]
        [ValidateAntiForgeryToken]
        public IActionResult DeleteTask(int id)
        {
            var task = _context.CalendarTasks.Find(id);
            if (task != null)
            {
                _context.CalendarTasks.Remove(task);
                _context.SaveChanges();
                TempData["Success"] = $"{task.TaskDate:dd.MM.yyyy} tarihinden görev silindi.";
            }

            return RedirectToAction("Index", new { selectedDate = task?.TaskDate });
        }

        [HttpGet]
        public IActionResult EditTask(int id)
        {
            var task = _context.CalendarTasks.Find(id);
            if (task == null) return RedirectToAction("Index");
            return View(task);
        }

        [HttpPost]
        [ValidateAntiForgeryToken]
        public IActionResult EditTask(CalendarTask updated)
        {
            var task = _context.CalendarTasks.Find(updated.Id);
            if (task == null)
                return RedirectToAction("Index");

            task.Title = updated.Title;
            task.Description = updated.Description;
            task.TaskDate = updated.TaskDate;
            task.IsCompleted = updated.IsCompleted;
            task.Location = updated.Location;
            task.AssignedTo = updated.AssignedTo;
            task.ReminderTime = updated.ReminderTime;
            task.IsRecurring = updated.IsRecurring;
            task.RecurrencePattern = updated.RecurrencePattern;
            task.ColorTag = updated.ColorTag;

            _context.SaveChanges();
            TempData["Success"] = $"{task.TaskDate:dd.MM.yyyy} tarihindeki görev güncellendi.";

            return RedirectToAction("Index", new { selectedDate = task.TaskDate });
        }
    }
}
