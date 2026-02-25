// 📁 Models/CalendarViewModel.cs
using CRM.Models;
using System;
using System.Collections.Generic;

namespace CRM.Models
{
    public class CalendarViewModel
    {
        public DateTime CurrentDate { get; set; }
        public string ViewMode { get; set; } = "Month"; // "Month", "Week", "Day"

        public List<CalendarDay> Days { get; set; } = new();
        public List<CalendarHour>? Hours { get; set; } // Günlük/haftalık görünüm için
    }

    public class CalendarDay
    {
        public DateTime Date { get; set; }
        public string Display { get; set; } = "";
        public List<CalendarTask> Tasks { get; set; } = new();
    }

    public class CalendarHour
    {
        public DateTime Time { get; set; }
        public string Display => Time.ToString("HH:mm");
        public List<CalendarTask> Tasks { get; set; } = new();
    }
}
