using System;
using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Http;
using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.AspNetCore.Mvc.ModelBinding.Validation;

namespace CRM.Models
{
    public class Note
    {
        [Key]
        public int Id { get; set; }

        [Required(ErrorMessage = "Başlık zorunludur.")]
        [MaxLength(200, ErrorMessage = "Başlık en fazla 200 karakter olabilir.")]
        public string Title { get; set; } = string.Empty;

        [Required(ErrorMessage = "Not içeriği boş olamaz.")]
        public string Content { get; set; } = string.Empty;

        [MaxLength(100, ErrorMessage = "Kategori en fazla 100 karakter olabilir.")]
        public string? Category { get; set; }

        [MaxLength(250, ErrorMessage = "Etiketler çok uzun.")]
        public string? Tags { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.Now;

        public DateTime? UpdatedAt { get; set; }

        public string? VoiceNotePath { get; set; }

        // 🔽 Bunlar sadece formdan gelen geçici veriler
        [NotMapped]
        [ValidateNever]
        public IFormFile? VoiceNotePathFile { get; set; }

        [NotMapped]
        [ValidateNever]
        public string? RecordedAudioBase64 { get; set; }
    }
}
