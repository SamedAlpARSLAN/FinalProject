using CRM.Models.ViewModels;

namespace CRM_9.Services
{
    public interface IOcrTaskExtractionService
    {
        Task<OcrTaskExtractionResult> ExtractFromImageAsync(string imagePath, CancellationToken cancellationToken = default);
    }
}