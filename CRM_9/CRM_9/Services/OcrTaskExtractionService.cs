using System.Diagnostics;
using System.Text;
using CRM.Models.ViewModels;
using Newtonsoft.Json;

namespace CRM_9.Services
{
    public class OcrTaskExtractionService : IOcrTaskExtractionService
    {
        private readonly IConfiguration _configuration;
        private readonly IWebHostEnvironment _environment;

        public OcrTaskExtractionService(IConfiguration configuration, IWebHostEnvironment environment)
        {
            _configuration = configuration;
            _environment = environment;
        }

        public async Task<OcrTaskExtractionResult> ExtractFromImageAsync(string imagePath, CancellationToken cancellationToken = default)
        {
            var pythonExecutable = _configuration["Ocr:PythonExecutable"] ?? "python";
            var scriptRelativePath = _configuration["Ocr:ScriptPath"] ?? "Python/ocr_to_task.py";
            var tesseractPath = _configuration["Ocr:TesseractPath"];
            var scriptPath = Path.Combine(_environment.ContentRootPath, scriptRelativePath);

            if (!File.Exists(scriptPath))
            {
                throw new FileNotFoundException("OCR python script bulunamadı.", scriptPath);
            }

            var argsBuilder = new StringBuilder($"\"{scriptPath}\" --image \"{imagePath}\"");
            if (!string.IsNullOrWhiteSpace(tesseractPath))
            {
                argsBuilder.Append($" --tesseract-cmd \"{tesseractPath}\"");
            }

            var startInfo = new ProcessStartInfo
            {
                FileName = pythonExecutable,
                Arguments = argsBuilder.ToString(),
                RedirectStandardOutput = true,
                RedirectStandardError = true,
                UseShellExecute = false,
                CreateNoWindow = true,
                StandardOutputEncoding = Encoding.UTF8,
                StandardErrorEncoding = Encoding.UTF8
            };

            startInfo.Environment["PYTHONIOENCODING"] = "utf-8";

            using var process = new Process { StartInfo = startInfo };
            process.Start();

            var stdOutTask = process.StandardOutput.ReadToEndAsync();
            var stdErrTask = process.StandardError.ReadToEndAsync();

            await process.WaitForExitAsync(cancellationToken);
            var stdOut = await stdOutTask;
            var stdErr = await stdErrTask;

            var parsed = TryParseJsonResult(stdOut) ?? TryParseJsonResult(stdErr);
            if (parsed != null)
            {
                if (!parsed.IsSuccess)
                {
                    throw new InvalidOperationException(parsed.ErrorMessage);
                }

                return parsed;
            }

            var safeError = BuildSafeErrorMessage(process.ExitCode, stdErr, stdOut);
            throw new InvalidOperationException(safeError);
        }

        private static OcrTaskExtractionResult? TryParseJsonResult(string content)
        {
            if (string.IsNullOrWhiteSpace(content))
            {
                return null;
            }

            var lines = content
                .Split(new[] { "\r\n", "\n" }, StringSplitOptions.RemoveEmptyEntries)
                .Select(l => l.Trim())
                .ToList();

            for (var i = lines.Count - 1; i >= 0; i--)
            {
                var line = lines[i];
                if (!line.StartsWith("{") || !line.EndsWith("}"))
                {
                    continue;
                }

                try
                {
                    return JsonConvert.DeserializeObject<OcrTaskExtractionResult>(line);
                }
                catch
                {
                    // ignore and continue
                }
            }

            return null;
        }

        private static string BuildSafeErrorMessage(int exitCode, string stdErr, string stdOut)
        {
            var combined = $"{stdErr}\n{stdOut}";

            if (combined.Contains("TesseractNotFoundError", StringComparison.OrdinalIgnoreCase))
            {
                return "OCR yapılamadı: Tesseract bulunamadı. Bilgisayarına Tesseract kurup PATH'e ekleyin veya appsettings'te Ocr:TesseractPath belirtin.";
            }

            if (combined.Contains("UnicodeEncodeError", StringComparison.OrdinalIgnoreCase))
            {
                return "OCR sırasında karakter kodlama hatası oluştu. Lütfen Python ortamında UTF-8 kullanıldığından emin olun (güncel sürümde bu otomatik ayarlı).";
            }

            return $"OCR script çalıştırılamadı (ExitCode: {exitCode}). Lütfen Python bağımlılıklarını ve OCR kurulumunu kontrol edin.";
        }
    }
}