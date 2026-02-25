// Models/ViewModels/RaciSummaryViewModel.cs
using System.Collections.Generic;

namespace CRM.Models
{
    // Tek tek kullanıcıya göre RACI sayılarını tutan satır modeli
    public class RaciUserSummary
    {
        public string UserName { get; set; } = "-";
        public int ResponsibleCount { get; set; }
        public int AccountableCount { get; set; }
        public int ConsultedCount { get; set; }
        public int InformedCount { get; set; }
    }

    // Her görev satırında kimin hangi rolde olduğu (tablo için)
    public class RaciTaskSummary
    {
        public int TaskId { get; set; }
        public string TaskTitle { get; set; } = "-";
        public string RoleR { get; set; } = "-";
        public string RoleA { get; set; } = "-";
        public string RoleC { get; set; } = "-";
        public string RoleI { get; set; } = "-";
    }

    // Ana ViewModel: chart ve tablo için verileri bir arada döndürür
    public class RaciSummaryViewModel
    {
        // Grafik/chart için
        public List<RaciUserSummary> UserSummaries { get; set; } = new();

        // Alt tabloda göstermek için
        public List<RaciTaskSummary> TaskSummaries { get; set; } = new();
    }
}
