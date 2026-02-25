// Models/DynamicBoardComment.cs
using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace CRM.Models
{
    public class DynamicBoardComment
    {
        [Key]
        public int Id { get; set; }

        [Required(ErrorMessage = "Yorumun hangi göreve ait olduğu belirtilmelidir.")]
        public int BoardItemId { get; set; }

        [ForeignKey("BoardItemId")]
        public DynamicBoardItem? BoardItem { get; set; }

        [Required(ErrorMessage = "Yorum içeriği boş bırakılamaz.")]
        [MaxLength(500, ErrorMessage = "Yorum en fazla 500 karakter olabilir.")]
        public string Content { get; set; } = string.Empty;

        [MaxLength(100, ErrorMessage = "Yazar adı en fazla 100 karakter olabilir.")]
        public string? Author { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.Now;
    }
}
