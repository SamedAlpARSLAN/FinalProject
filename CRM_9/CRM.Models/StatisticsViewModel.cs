using System;
using System.Collections.Generic;

namespace CRM.Models
{
    public class StatisticsViewModel
    {
        // Görev Tamamlama Oranı
        public int TotalTasks { get; set; }
        public int CompletedTasks { get; set; }
        public double CompletionRate => TotalTasks == 0 ? 0 : (double)CompletedTasks / TotalTasks * 100;

        // En Yoğun Günler
        public List<BusyDayStat> BusiestDays { get; set; } = new();

        // Zaman Dağılımı - Kategori ve Tür
        public Dictionary<string, int> TaskCategoryDistribution { get; set; } = new();
        public Dictionary<string, int> TaskTypeDistribution { get; set; } = new();
    }

    public class BusyDayStat
    {
        public DateTime Date { get; set; }
        public int TaskCount { get; set; }
    }

    public class DistributionItem
    {
        public string Label { get; set; } = "Bilinmeyen";
        public int Count { get; set; } = 0;
    }
}
