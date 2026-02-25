using System.ComponentModel.DataAnnotations;

namespace CRM.Models
{
    public class DynamicTableDefinition
    {
        [Key]
        public int Id { get; set; }

        // Tablo adı
        public string Name { get; set; }

        // Açıklama
        public string Description { get; set; }

        // Alanlar (JSON ya da virgül ile ayrılmış string olabilir)
        public string Fields { get; set; }

        // Oluşturulma tarihi
        public DateTime CreatedAt { get; set; } = DateTime.Now;
    }
}
