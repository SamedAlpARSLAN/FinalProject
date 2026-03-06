using CRM.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using System;

namespace CRM.DataAccess.Data
{
    public class ApplicationDbContext : IdentityDbContext<IdentityUser>
    {
        public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
            : base(options)
        {
        }

        public DbSet<TaskAssignment> TaskAssignments { get; set; }
        public DbSet<DynamicTableDefinition> DynamicTableDefinitions { get; set; }
        public DbSet<DynamicTableData> DynamicTableData { get; set; }       
        public DbSet<CalendarTask> CalendarTasks { get; set; }
        public DbSet<UploadedTable> UploadedTables { get; set; }
        public DbSet<UploadedRow> UploadedRows { get; set; }
        public DbSet<Note> Notes { get; set; }
        public DbSet<TaskItem> TaskItems { get; set; }
        public DbSet<DynamicBoardItem> DynamicBoardItems { get; set; }
        public DbSet<DynamicBoardComment> DynamicBoardComments { get; set; }
        public DbSet<OcrTaskLog> OcrTaskLogs { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // TaskItem: Alt görev - Ana görev ilişkisi
            modelBuilder.Entity<TaskItem>()
                .HasMany(t => t.SubTasks)
                .WithOne(t => t.ParentTask)
                .HasForeignKey(t => t.ParentTaskId)
                .OnDelete(DeleteBehavior.Restrict);

            // DynamicBoardItem - DynamicBoardComment ilişkisi
            modelBuilder.Entity<DynamicBoardItem>()
                .HasMany(i => i.Comments)
                .WithOne(c => c.BoardItem)
                .HasForeignKey(c => c.BoardItemId)
                .OnDelete(DeleteBehavior.Cascade);

            // DynamicBoardItem özellikleri
            modelBuilder.Entity<DynamicBoardItem>().Property(i => i.Title).HasMaxLength(200).IsRequired();
            modelBuilder.Entity<DynamicBoardItem>().Property(i => i.RoleR).HasMaxLength(100);
            modelBuilder.Entity<DynamicBoardItem>().Property(i => i.RoleA).HasMaxLength(100);
            modelBuilder.Entity<DynamicBoardItem>().Property(i => i.RoleC).HasMaxLength(100);
            modelBuilder.Entity<DynamicBoardItem>().Property(i => i.RoleI).HasMaxLength(100);
            modelBuilder.Entity<DynamicBoardItem>().Property(i => i.Notes).HasMaxLength(1000);
            modelBuilder.Entity<DynamicBoardItem>().Property(i => i.RaciDescription).HasMaxLength(500);

            // Yeni alanlar
            modelBuilder.Entity<DynamicBoardItem>().Property(i => i.CreatedBy).HasMaxLength(150);
            modelBuilder.Entity<DynamicBoardItem>().Property(i => i.VisibleToRoles).HasMaxLength(1000);
            modelBuilder.Entity<DynamicBoardItem>().Property(i => i.RaciMatrixId);

            // DynamicBoardComment özellikleri
            modelBuilder.Entity<DynamicBoardComment>().Property(c => c.Content).HasMaxLength(500).IsRequired();
            modelBuilder.Entity<DynamicBoardComment>().Property(c => c.Author).HasMaxLength(150);


            // OCR log özellikleri
            modelBuilder.Entity<OcrTaskLog>().Property(i => i.SourceImagePath).HasMaxLength(500).IsRequired();
            modelBuilder.Entity<OcrTaskLog>().Property(i => i.Engine).HasMaxLength(100).IsRequired();
            modelBuilder.Entity<OcrTaskLog>()
                .HasOne(i => i.CreatedTaskAssignment)
                .WithMany(t => t.OcrTaskLogs)
                .HasForeignKey(i => i.CreatedTaskAssignmentId)
                .OnDelete(DeleteBehavior.SetNull);

            // Örnek TaskAssignment verileri (tüm alanlar dolduruldu, migration hatası vermez)
            modelBuilder.Entity<TaskAssignment>().HasData(
                new TaskAssignment
                {
                    TaskAssignmentId = 1,
                    TaskContent = "Yeni CRM modülü test edilecek.",
                    TaskStatus = "Bekliyor",
                    TaskDueDate = new DateTime(2025, 5, 10),
                    AssignedBy = "admin@crm.com",
                    AssignedTo = "testci@crm.com",
                    AssignedDate = new DateTime(2025, 5, 1),
                    CompletedDate = null,
                    TaskPriority = "Yüksek",
                    TaskType = "Teknik",
                    TaskCategory = "Yazılım",
                    TaskSubCategory = "Test",
                    TaskLocation = "Ankara Ofis",
                    TaskNotes = "Modül test planı hazırlandı.",
                    TaskAttachments = "",
                    TaskComments = "Bug takibi yapılacak.",
                    RequiresFollowUp = true,
                    FollowUpDate = new DateTime(2025, 5, 12),
                    FollowUpTime = new TimeSpan(10, 30, 0),
                    FollowUpStatus = "Planlandı",
                    FollowUpNotes = "Sonuç raporu QA tarafından hazırlanacak.",
                    FollowUpAttachments = "",
                    FollowUpComments = "Süreç beklemede.",
                    FollowUpCategory = "Kalite Kontrol",
                    FollowUpSubCategory = "Fonksiyonel Test",
                    FollowUpLocation = "Zoom",
                    FollowUpAssignedTo = "qa@crm.com"
                },
                new TaskAssignment
                {
                    TaskAssignmentId = 2,
                    TaskContent = "Müşteri ile demo toplantısı",
                    TaskStatus = "Devam Ediyor",
                    TaskDueDate = new DateTime(2025, 5, 5),
                    AssignedBy = "admin@crm.com",
                    AssignedTo = "sales@crm.com",
                    AssignedDate = new DateTime(2025, 5, 1),
                    CompletedDate = null,
                    TaskPriority = "Orta",
                    TaskType = "İdari",
                    TaskCategory = "Satış",
                    TaskSubCategory = "Demo",
                    TaskLocation = "İstanbul Şube",
                    TaskNotes = "Zoom bağlantısı eklenecek.",
                    TaskAttachments = "",
                    TaskComments = "Sunum hazırlandı.",
                    RequiresFollowUp = false,
                    FollowUpDate = null,
                    FollowUpTime = null,
                    FollowUpStatus = "",
                    FollowUpNotes = "",
                    FollowUpAttachments = "",
                    FollowUpComments = "",
                    FollowUpCategory = "",
                    FollowUpSubCategory = "",
                    FollowUpLocation = "",
                    FollowUpAssignedTo = ""
                }
            );
        }
    }
}

