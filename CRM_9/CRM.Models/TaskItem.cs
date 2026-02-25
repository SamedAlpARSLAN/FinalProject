using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace CRM.Models
{
    public class TaskItem
    {
        [Key]
        public int Id { get; set; }

        [Required(ErrorMessage = "Görev başlığı zorunludur.")]
        [MaxLength(200)]
        public string Title { get; set; } = string.Empty;

        [MaxLength(1000)]
        public string? Description { get; set; }

        public DateTime? DueDate { get; set; }

        [MaxLength(20)]
        public string? Priority { get; set; }

        [MaxLength(1000)]
        public string? AssignedTo { get; set; }

        public bool IncludeRACI { get; set; } = false;

        [MaxLength(2000)]
        public string? RACI { get; set; }

        public int? ParentTaskId { get; set; }

        [ForeignKey("ParentTaskId")]
        public TaskItem? ParentTask { get; set; }

        public List<TaskItem>? SubTasks { get; set; } // ❗ Liste olarak tanımla

        public bool IsCompleted { get; set; } = false;

        public DateTime CreatedAt { get; set; } = DateTime.Now;

        public DateTime? CompletedAt { get; set; }

        public DateTime? ReminderDate { get; set; }

        public bool IsDeleted { get; set; } = false;

        public DateTime? UpdatedAt { get; set; } // 🔥 Eksikse hata çıkıyordu
    }
}
