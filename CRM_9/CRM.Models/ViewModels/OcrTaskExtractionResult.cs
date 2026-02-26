namespace CRM.Models.ViewModels
{
    public class OcrTaskExtractionResult
    {
        public bool IsSuccess { get; set; } = true;
        public string ErrorMessage { get; set; } = string.Empty;
        public string TaskContent { get; set; } = string.Empty;
        public string AssignedTo { get; set; } = string.Empty;
        public string AssignedBy { get; set; } = string.Empty;
        public DateTime? TaskDueDate { get; set; }
        public string TaskNotes { get; set; } = string.Empty;
        public string RawText { get; set; } = string.Empty;
        public string Engine { get; set; } = string.Empty;
        public double Confidence { get; set; }
    }
}