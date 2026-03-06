using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace CRM.Models
{
    public class TaskAssignment
    {
        [Key]
        public int TaskAssignmentId { get; set; }

        // Görevin açıklaması
        public string TaskContent { get; set; }

        // Görevin durumu (örn: Bekliyor, Devam Ediyor, Tamamlandı, İptal Edildi)
        public string TaskStatus { get; set; }

        // Görevin bitmesi gereken tarih
        public DateTime TaskDueDate { get; set; }

        // Görevi atayan kişi
        public string AssignedBy { get; set; }

        // Görevi yapan kişi
        public string AssignedTo { get; set; }

        // Görevin atandığı tarih
        public DateTime AssignedDate { get; set; }

        // Görevin tamamlandığı tarih
        public DateTime? CompletedDate { get; set; }

        // Öncelik seviyesi (örn: Düşük, Orta, Yüksek, Acil)
        public string TaskPriority { get; set; }

        // Görev tipi ve kategorisi
        public string TaskType { get; set; }
        public string TaskCategory { get; set; }
        public string TaskSubCategory { get; set; }

        // Görev yeri
        public string TaskLocation { get; set; }

        // Notlar, açıklamalar
        public string TaskNotes { get; set; }

        // Dosya ekleri (JSON, base64 veya path olabilir)
        public string TaskAttachments { get; set; }

        // Yorumlar
        public string TaskComments { get; set; }

        // Takip gerekli mi?
        public bool RequiresFollowUp { get; set; }

        // Takiple ilgili bilgiler
        public DateTime? FollowUpDate { get; set; }
        public TimeSpan? FollowUpTime { get; set; }
        public string FollowUpStatus { get; set; }
        public string FollowUpNotes { get; set; }
        public string? FollowUpAttachments { get; set; }
        public string FollowUpComments { get; set; }
        public string FollowUpCategory { get; set; }
        public string FollowUpSubCategory { get; set; }
        public string FollowUpLocation { get; set; }
        public string FollowUpAssignedTo { get; set; }

        public ICollection<OcrTaskLog> OcrTaskLogs { get; set; } = new List<OcrTaskLog>();

        // Silinmiş mi (soft delete için)
        public bool IsCompleted => CompletedDate.HasValue;
    }
}
