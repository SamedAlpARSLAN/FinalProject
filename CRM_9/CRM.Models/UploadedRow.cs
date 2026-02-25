using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace CRM.Models
{
    public class UploadedRow
    {
        [Key]
        public int Id { get; set; }

        [Required]
        public int TableId { get; set; }

        [ForeignKey("TableId")]
        public UploadedTable Table { get; set; }

        [Required]
        public string JsonData { get; set; } // Her satırdaki veriler JSON string olarak tutulur
    }
}
