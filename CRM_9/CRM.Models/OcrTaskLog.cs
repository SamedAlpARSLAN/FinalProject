using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

using System.ComponentModel.DataAnnotations;

namespace CRM.Models
{
    public class OcrTaskLog
    {
        [Key]
        public int OcrTaskLogId { get; set; }
        public string SourceImagePath { get; set; } = string.Empty;
        public string RawText { get; set; } = string.Empty;
        public string Engine { get; set; } = string.Empty;
        public double Confidence { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.Now;
        public int? CreatedTaskAssignmentId { get; set; }
    }
}