# Zaman Sayar — Kod Haritası

> Bu dosya, projede kod ile ilgili bir istek geldiğinde başvurulacak teknik haritadır. Genel proje bilgisi `PROJECT_MAP.md` içindedir.

## 1. Çözüm Yapısı

```
CRM_9.sln
├── CRM_9            (Web — ASP.NET Core 9, MVC + Razor)
│   ├── Program.cs
│   ├── appsettings.json
│   ├── Controllers/
│   ├── Services/
│   ├── Views/
│   ├── Python/ocr_to_task.py
│   ├── NodeBot/server.js
│   └── wwwroot/
├── CRM.DataAccess   (EF Core 9 — DbContext + Migrations)
│   ├── Data/ApplicationDbContext.cs
│   └── Migrations/
├── CRM.Models       (Entity sınıfları + ViewModels)
└── CRM.Utility      (Sabitler / yardımcılar — SD.cs)
```

## 2. Teknolojiler

| Katman | Teknoloji |
|---|---|
| Backend | ASP.NET Core 9 (`net9.0`), MVC + Razor |
| ORM | Entity Framework Core 9.0.6 |
| Veritabanı | SQL Server (`LAPTOP-HTD71DAA\SQLEXPRESS`, db: `OTU_Final_Project_Bireysel`) |
| Kimlik | Microsoft.AspNetCore.Identity |
| Excel/CSV | EPPlus 5.8.3 |
| JSON | Newtonsoft.Json 13.0.3 |
| OCR | Python: `Pillow`, `pytesseract` (Tesseract 5+), `easyocr` |
| Sohbet servisi | Node.js + Express + Socket.io + `msnodesqlv8` |
| Frontend | Razor + Bootstrap 5 + Bootstrap Icons + Chart.js (istatistikler) |

## 3. Yapılandırma (`appsettings.json`)

```json
"ConnectionStrings": {
  "DefaultConnection": "Server=LAPTOP-HTD71DAA\\SQLEXPRESS;Database=OTU_Final_Project_Bireysel;Trusted_Connection=True;TrustServerCertificate=True"
},
"Ocr": {
  "PythonExecutable": "python",
  "ScriptPath": "Python/ocr_to_task.py",
  "TesseractPath": "C:\\Program Files\\Tesseract-OCR\\tesseract.exe"
}
```

`Program.cs` içinde:
- `IOcrTaskExtractionService` → `OcrTaskExtractionService` (Scoped)
- `AddDbContext<ApplicationDbContext>` (UseSqlServer)
- `AddDistributedMemoryCache` + `AddSession`

## 4. Controller Haritası

| Controller | Amaç |
|---|---|
| `HomeController` | Ana sayfa, günlük plan panosu için verileri toplama |
| `TaskController` | Hiyerarşik kişisel görevler (Index/Create/Edit/Delete/Details) |
| `TaskAssignmentController` | Görev atama + **OCR ile görselden görev oluşturma** (`CreateFromImage`) |
| `CalendarController` | Aylık/haftalık/günlük takvim, tekrar, hatırlatma |
| `NoteController` | Notlar (kategori, etiket, ses dosyası eki) |
| `DynamicTableController` | Manuel şema oluşturma + satır yönetimi |
| `DynamicTablesController` | Excel/CSV upload (EPPlus), JSON depolama, export |
| `DynamicBoardController` | RACI matris yönetimi, rol özetleri |
| `StatisticsController` | Tamamlama oranı, yoğun günler, dağılım grafikleri |
| `ToolsController` | Yardımcı işlemler (örn. `ClearCookies`) |

## 5. Servis & Entegrasyon

### `OcrTaskExtractionService` (`Services/OcrTaskExtractionService.cs`)
- Görsel yolunu Python betiğine `--image` argümanıyla gönderir.
- Tesseract yolu önce `appsettings`, sonra `TESSERACT_PATH` env, sonra Windows/Linux/macOS standart yollarından çözümlenir.
- Çocuk süreç stdout/stderr UTF-8 olarak okunur; **son satırdaki JSON** parse edilir (`Newtonsoft.Json`).
- Hata mesajları normalize edilir (TesseractNotFound, UnicodeEncodeError vb.).

### `Python/ocr_to_task.py`
- Çift motor: `read_with_tesseract` (PSM 6/7/11 deneme; `tur+eng`) ve `read_with_easyocr` (`["tr","en"]`, gpu=False).
- Görsel varyantları: `original/upscaled` × `rgb/gray/sharp/bw`.
- `score_ocr_text` ve `score_extraction_quality` — etiket sayısı, Türkçe karakter, sınırlayıcı bozukluk, içerik/atanan/tarih varlığı üzerinden iki motoru karşılaştırır.
- Yapısal alan çıkarımı: `STRUCTURED_LABEL_ALIASES` ile Türkçe-İngilizce eş anlamlılar (`teslim tarihi/deadline/due date`, `atanan/sorumlu/assigned to`, `atayan/veren/assigned by`, `içerik/görev/task/konu`).
- Çıktı: tek satırlık JSON (`IsSuccess`, `TaskContent`, `AssignedTo`, `AssignedBy`, `TaskDueDate`, `TaskNotes`, `RawText`, `Engine`, `Confidence`).

### `NodeBot/server.js`
- Express + Socket.io (port 3001), CORS allowed: `localhost`, `localhost:3000`, `localhost:5173`, `https://localhost:7222`.
- MSSQL bağlantısı: `mssql/msnodesqlv8` + ODBC Driver 17.
- **Salt-okunur**; `isWriteLike` → INSERT/UPDATE/DELETE/DROP/ALTER/MERGE/`ekle`/`sil`/`güncelle` vb. yakalanır.
- Şema canlı keşfi (`INFORMATION_SCHEMA.TABLES`/`COLUMNS`) + `splitCamelOrUnderscore` + `ngrams` + `TABLE_ALIASES` ile sekme/Türkçe → tablo eşlemesi.
- 3 işlem modu (`detectAction`): **özetle / yorumla / bütün bilgilerini yaz**.
- Tarih ve ID çıkarımı (`parseDateFromText`, `extractIdFromText`); ses sorgularına özel uyarı (`isVoiceQuery`).

## 6. Veritabanı (DbContext)

`CRM.DataAccess/Data/ApplicationDbContext.cs` — Identity + 9 DbSet civarında entity:

- `TaskItem`, `TaskAssignment`
- `CalendarTask`, `CalendarViewModel` (VM)
- `Note`
- `DynamicBoardItem`, `DynamicBoardComment`
- `DynamicTableDefinition`, `DynamicTableData`
- `UploadedTable`, `UploadedRow`
- `OcrTaskLog`

Migrations:
- `20251009130745_FirstMigrationToDb`
- `20260226184640_AddOcrTaskLogTable`
- `20260226194449_AddOcrTaskLogTable2`
- `20260226212422_AddOcrTaskLogTable3`

## 7. Önemli View'ler

- `Views/Home/Index.cshtml` — Hero + günlük plan panosu + 8 modül kartı; "ZamanChat ile 3 İşlem Modu" vurgusu.
- `Views/TaskAssignment/CreateFromImage.cshtml` — OCR ile görselden görev oluşturma akışı.
- `Views/DynamicBoard/RaciMatrixView.cshtml` + `RaciOverview.cshtml` + `RaciSummary.cshtml` + `RaciMatrixCreate.cshtml` — RACI deneyimi.
- `Views/DynamicTable/CreateTable.cshtml` + `AddData.cshtml` — Şemasız tablo akışı.
- `Views/DynamicTables/Upload.cshtml` — Excel/CSV upload.
- `Views/Statistics/*.cshtml` — Chart.js grafikleri (Distribution, BusyDays, Daily, Detail).
- `Views/Calendar/Index.cshtml` + `AddTask.cshtml` + `EditTask.cshtml`.
- `Views/Note/*.cshtml` — Ses dosyası ekli notlar.

## 8. Kod Üzerinde Çalışırken Dikkat Edilecekler

- `Program.cs` minimal hosting modeli; yeni servis eklerken DI burada tanımlanır.
- OCR akışında her yeni alan `OcrTaskExtractionResult` view-model'ine **ve** Python tarafındaki `success_payload`'a aynı anda eklenmelidir.
- ZamanChat tarafında yeni bir tablo eklendiğinde `PROFILE_TABLE_PATTERNS`, `PROFILE_CHILD_TABLE_PATTERNS` ve `TABLE_ALIASES` üçlüsü güncellenmelidir.
- Migration eklerken `dotnet ef migrations add ...` komutu `CRM.DataAccess` projesinde çalıştırılır.
- Tesseract yolu kullanıcı bilgisayarında `C:\Program Files\Tesseract-OCR\tesseract.exe` olarak sabitlenmiş; başka makineye taşıma için `Ocr:TesseractPath` veya `TESSERACT_PATH` env güncellenmelidir.
