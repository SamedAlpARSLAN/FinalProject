using CRM.DataAccess.Data;
using CRM.Models;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System;
using System.IO;
using System.Linq;
using System.Threading.Tasks;

namespace CRM_9.Controllers
{
    public class NoteController : Controller
    {
        private readonly ApplicationDbContext _context;
        private readonly IWebHostEnvironment _env;
        private readonly string[] _allowedExtensions = new[] { ".mp3", ".wav" };
        private const long _maxFileSize = 10 * 1024 * 1024; // 10 MB

        public NoteController(ApplicationDbContext context, IWebHostEnvironment env)
        {
            _context = context;
            _env = env;
        }

        public async Task<IActionResult> Index(string search, string category, string tag)
        {
            var notes = _context.Notes.AsQueryable();

            if (!string.IsNullOrEmpty(search))
                notes = notes.Where(n => n.Title.Contains(search) || n.Content.Contains(search));

            if (!string.IsNullOrEmpty(category))
                notes = notes.Where(n => n.Category == category);

            if (!string.IsNullOrEmpty(tag))
                notes = notes.Where(n => n.Tags != null && n.Tags.Contains(tag));

            return View(await notes.OrderByDescending(n => n.CreatedAt).ToListAsync());
        }

        public async Task<IActionResult> Details(int? id)
        {
            if (id == null) return NotFound();
            var note = await _context.Notes.FindAsync(id);
            if (note == null) return NotFound();
            return View(note);
        }

        public IActionResult Create() => View();

        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> Create(Note note)
        {
            if (!ModelState.IsValid)
                return View(note);

            try
            {
                string uploadPath = Path.Combine(_env.WebRootPath, "uploads");
                Directory.CreateDirectory(uploadPath);

                if (note.VoiceNotePathFile != null && note.VoiceNotePathFile.Length > 0)
                {
                    var extension = Path.GetExtension(note.VoiceNotePathFile.FileName).ToLower();
                    if (!_allowedExtensions.Contains(extension))
                    {
                        ModelState.AddModelError("", "Yalnızca MP3 veya WAV dosyası yükleyebilirsiniz.");
                        return View(note);
                    }

                    if (note.VoiceNotePathFile.Length > _maxFileSize)
                    {
                        ModelState.AddModelError("", "Ses dosyası 10 MB'den büyük olamaz.");
                        return View(note);
                    }

                    var fileName = Guid.NewGuid() + extension;
                    var filePath = Path.Combine(uploadPath, fileName);
                    using (var stream = new FileStream(filePath, FileMode.Create))
                    {
                        await note.VoiceNotePathFile.CopyToAsync(stream);
                    }
                    note.VoiceNotePath = "/uploads/" + fileName;
                }
                else if (!string.IsNullOrEmpty(note.RecordedAudioBase64) && note.RecordedAudioBase64.Contains(","))
                {
                    var base64Data = note.RecordedAudioBase64.Split(",")[1];
                    var audioBytes = Convert.FromBase64String(base64Data);
                    var fileName = Guid.NewGuid() + ".wav";
                    var filePath = Path.Combine(uploadPath, fileName);
                    await System.IO.File.WriteAllBytesAsync(filePath, audioBytes);
                    note.VoiceNotePath = "/uploads/" + fileName;
                }

                note.RecordedAudioBase64 = null;
                note.CreatedAt = DateTime.Now;

                _context.Notes.Add(note);
                await _context.SaveChangesAsync();
                return RedirectToAction(nameof(Index));
            }
            catch (Exception ex)
            {
                ModelState.AddModelError("", "Not kaydedilirken hata oluştu: " + ex.Message);
                return View(note);
            }
        }

        public async Task<IActionResult> Edit(int? id)
        {
            if (id == null) return NotFound();
            var note = await _context.Notes.FindAsync(id);
            if (note == null) return NotFound();
            return View(note);
        }

        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> Edit(int id, Note updatedNote)
        {
            if (id != updatedNote.Id) return NotFound();
            if (!ModelState.IsValid) return View(updatedNote);

            try
            {
                var existing = await _context.Notes.FindAsync(id);
                if (existing == null) return NotFound();

                existing.Title = updatedNote.Title;
                existing.Content = updatedNote.Content;
                existing.Category = updatedNote.Category;
                existing.Tags = updatedNote.Tags;
                existing.UpdatedAt = DateTime.Now;

                string uploadPath = Path.Combine(_env.WebRootPath, "uploads");
                Directory.CreateDirectory(uploadPath);

                if (updatedNote.VoiceNotePathFile != null && updatedNote.VoiceNotePathFile.Length > 0)
                {
                    var extension = Path.GetExtension(updatedNote.VoiceNotePathFile.FileName).ToLower();
                    if (!_allowedExtensions.Contains(extension))
                    {
                        ModelState.AddModelError("", "Yalnızca MP3 veya WAV dosyası yükleyebilirsiniz.");
                        return View(updatedNote);
                    }

                    if (updatedNote.VoiceNotePathFile.Length > _maxFileSize)
                    {
                        ModelState.AddModelError("", "Ses dosyası 10 MB'den büyük olamaz.");
                        return View(updatedNote);
                    }

                    // Eski dosyayı sil
                    if (!string.IsNullOrEmpty(existing.VoiceNotePath))
                    {
                        var oldPath = Path.Combine(_env.WebRootPath, existing.VoiceNotePath.TrimStart('/'));
                        if (System.IO.File.Exists(oldPath))
                            System.IO.File.Delete(oldPath);
                    }

                    var fileName = Guid.NewGuid() + extension;
                    var filePath = Path.Combine(uploadPath, fileName);
                    using (var stream = new FileStream(filePath, FileMode.Create))
                    {
                        await updatedNote.VoiceNotePathFile.CopyToAsync(stream);
                    }
                    existing.VoiceNotePath = "/uploads/" + fileName;
                }
                else if (!string.IsNullOrEmpty(updatedNote.RecordedAudioBase64) && updatedNote.RecordedAudioBase64.Contains(","))
                {
                    // Eski dosyayı sil
                    if (!string.IsNullOrEmpty(existing.VoiceNotePath))
                    {
                        var oldPath = Path.Combine(_env.WebRootPath, existing.VoiceNotePath.TrimStart('/'));
                        if (System.IO.File.Exists(oldPath))
                            System.IO.File.Delete(oldPath);
                    }

                    var base64Data = updatedNote.RecordedAudioBase64.Split(",")[1];
                    var audioBytes = Convert.FromBase64String(base64Data);
                    var fileName = Guid.NewGuid() + ".wav";
                    var filePath = Path.Combine(uploadPath, fileName);
                    await System.IO.File.WriteAllBytesAsync(filePath, audioBytes);
                    existing.VoiceNotePath = "/uploads/" + fileName;
                }

                updatedNote.RecordedAudioBase64 = null;
                _context.Notes.Update(existing);
                await _context.SaveChangesAsync();
                return RedirectToAction(nameof(Index));
            }
            catch (Exception ex)
            {
                ModelState.AddModelError("", "Not güncellenirken hata oluştu: " + ex.Message);
                return View(updatedNote);
            }
        }

        public async Task<IActionResult> Delete(int? id)
        {
            if (id == null) return NotFound();
            var note = await _context.Notes.FindAsync(id);
            if (note == null) return NotFound();
            return View(note);
        }

        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> DeleteConfirmed(int id)
        {
            var note = await _context.Notes.FindAsync(id);
            if (note != null)
            {
                if (!string.IsNullOrEmpty(note.VoiceNotePath))
                {
                    var fullPath = Path.Combine(_env.WebRootPath, note.VoiceNotePath.TrimStart('/'));
                    if (System.IO.File.Exists(fullPath))
                        System.IO.File.Delete(fullPath);
                }

                _context.Notes.Remove(note);
                await _context.SaveChangesAsync();
            }

            return RedirectToAction(nameof(Index));
        }
    }
}
