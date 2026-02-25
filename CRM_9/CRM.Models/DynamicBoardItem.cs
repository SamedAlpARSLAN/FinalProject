// Models/DynamicBoardItem.cs
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace CRM.Models
{
    public class DynamicBoardItem
    {
        [Key]
        public int Id { get; set; }

        [Required, MaxLength(200)]
        public string Title { get; set; } = string.Empty;

        public DateTime? StartDate { get; set; }
        public DateTime? EndDate { get; set; }

        [MaxLength(100)] public string? RoleR { get; set; }
        [MaxLength(100)] public string? RoleA { get; set; }
        [MaxLength(100)] public string? RoleC { get; set; }
        [MaxLength(100)] public string? RoleI { get; set; }

        [MaxLength(1000)] public string? Notes { get; set; }

        [Range(0, 100)]
        public int Progress { get; set; } = 0;

        public DateTime CreatedAt { get; set; } = DateTime.Now;
        public DateTime? UpdatedAt { get; set; }

        public ICollection<DynamicBoardComment>? Comments { get; set; }

        [MaxLength(500)]
        public string? RaciDescription { get; set; }

        [MaxLength(150)]
        public string? CreatedBy { get; set; }

        [MaxLength(1000)]
        [RegularExpression("^[^,]+(,[^,]+)*$", ErrorMessage = "Kullanıcı adlarında virgül kullanılmamalıdır.")]
        public string? VisibleToRoles { get; set; }

        public int? RaciMatrixId { get; set; }

        [NotMapped]
        public List<string> RoleList
        {
            get
            {
                var roles = new List<string>();
                if (!string.IsNullOrWhiteSpace(RoleR)) roles.Add("R");
                if (!string.IsNullOrWhiteSpace(RoleA)) roles.Add("A");
                if (!string.IsNullOrWhiteSpace(RoleC)) roles.Add("C");
                if (!string.IsNullOrWhiteSpace(RoleI)) roles.Add("I");
                return roles;
            }
        }
    }
}
