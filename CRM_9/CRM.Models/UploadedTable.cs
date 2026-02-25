using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace CRM.Models
{
    public class UploadedTable
    {
        [Key]
        public int Id { get; set; }

        [Required]
        public string TableName { get; set; } // Örn: "Ürün Listesi" ya da dosya adı

        public DateTime CreatedAt { get; set; } = DateTime.Now;

        public virtual ICollection<UploadedRow> Rows { get; set; }
    }
}
