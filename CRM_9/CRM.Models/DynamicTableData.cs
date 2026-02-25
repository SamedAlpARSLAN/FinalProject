using System.ComponentModel.DataAnnotations;

namespace CRM.Models
{
    public class DynamicTableData
    {
        [Key]
        public int Id { get; set; }

        [Required]
        public int TableId { get; set; }

        [Required]
        public string JsonData { get; set; }  // Tüm JSON veri burada saklanır

        public DateTime CreatedAt { get; set; } = DateTime.Now;
    }
}
