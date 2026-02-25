// 📁 Models/CalendarTask.cs
using System;
using System.ComponentModel.DataAnnotations;

namespace CRM.Models
{
    public class CalendarTask
    {
        [Key]
        public int Id { get; set; }

        [Required]
        [DataType(DataType.DateTime)]
        public DateTime TaskDate { get; set; }  // Görevin ait olduğu gün ve saat

        [Required]
        [MaxLength(200)]
        public string Title { get; set; }       // Görev başlığı

        public string? Description { get; set; } // Detaylı açıklama

        public string? Location { get; set; }    // Görev konumu

        public string? AssignedTo { get; set; }  // Görev kime atandı?

        public bool IsCompleted { get; set; } = false;  // Tamamlandı mı?

        public bool IsRecurring { get; set; } = false; // Tekrar eden görev mi?

        public string? RecurrencePattern { get; set; } // Günlük, Haftalık, Aylık vb.

        public DateTime? ReminderTime { get; set; }  // Hatırlatma zamanı

        public string? ColorTag { get; set; } // Renk etiketi (önemli günler vs için)
    }
}
