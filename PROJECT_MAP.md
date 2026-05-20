# Zaman Sayar — Proje Haritası

> Bu dosya, projenin akademik / yazınsal (sunum, poster, makale) çalışmalarda referans olması için hazırlanmıştır. Kod yazımına yönelik teknik detaylar `CODE_MAP.md` dosyasındadır. Yeni bir akademik veya yazınsal istek geldiğinde önce bu iki dosya gözden geçirilir.

## 1. Genel Bilgi

- **Proje adı:** Zaman Sayar
- **Geliştirici:** Samed Alp Arslan (Öğrenci No: 220205012)
- **Kurum:** Ostim Teknik Üniversitesi — Yapay Zeka Mühendisliği Bölümü
- **Danışman:** Asst. Prof. Dr. Ramin Abbaszadi (Oda 812)
- **Çalışma türü:** Bireysel bitirme projesi
- **Kullanılan tez metni:** Overleaf (LaTeX) tabanlı, "Temiz Güncel" sürüm — `uploads/SamedAlpArslan_220205012_Zaman_Sayar_Ostim_Overleaf_Temiz_Guncel (1).pdf`
- **Hedef yayım yeri:** MÜBAK 2026 — Atılım Üniversitesi Mühendislik Bilimleri ve Araştırmaları Öğrenci Kongresi (4–5 Haziran 2026)
- **Kongre adresi:** https://www.atilim.edu.tr/mubak2026/

## 2. Projenin Tek Cümlede Tanımı

Tek panelden yönetilen, çok modüllü, kişisel ve takım odaklı bir görev planlama / CRM sistemidir. Üzerinde özgün üç katkısı vardır: **(i)** çift motorlu (Tesseract + EasyOCR), Türkçe duyarlı OCR ile görselden otomatik görev çıkarma, **(ii)** dinamik şemasız tablolar (JSON tabanlı), **(iii)** doğal dil sorgularıyla çalışan salt-okunur bir veritabanı sohbet asistanı (ZamanChat).

## 3. Modüller (Ana Sayfada Listelenen 8 Kart)

1. **Görev Atama (Task Assignment)** — Atama, öncelik ve takip; **görselden OCR ile otomatik görev oluşturma** burada. (`TaskAssignmentController`, `Views/TaskAssignment/CreateFromImage.cshtml`)
2. **Görev/Görevler (Task Items)** — Hiyerarşik kişisel görevler, alt görev desteği, RACI seçeneği, soft-delete (`IsDeleted`, `IsCompleted`).
3. **Takvim (Calendar)** — Aylık / haftalık / günlük görünüm, tekrar, hatırlatma, renkli etiketler.
4. **Not (Notes)** — Kategori + etiket; metin notu + MP3/WAV ses dosyası eki (Base64 veya dosya seçimi).
5. **Dinamik Tablo (Dynamic Table)** — Manuel şema kurma, satır ekleme, JSON tabanlı şemasız veri.
6. **Hazır Tablo Yükle (Uploaded Table)** — CSV/XLSX dosyası yükleme (EPPlus 5.8.3); başlık güncelleme, satır ekleme/silme, geri export.
7. **RACI Matrisi (Dynamic Board)** — Sorumluluk dağılımı; Responsible / Accountable / Consulted / Informed alanları, rol özetleri ve kullanıcı bazlı görünümler.
8. **İstatistik (Statistics)** — Tamamlama oranı, yoğun günler, kategori dağılımları, Chart.js grafikleri.

> Ana sayfada ayrıca **Günlük Plan Panosu** (Kanban tarzı 3 kolon: Seçilen Gün / Devam Eden / Tamamlanan) ve modüllere hızlı geçiş için kart şeritleri vardır.

## 4. ZamanChat — Yardımcı Sohbet Asistanı

- Node.js + Express + Socket.io tabanlı ayrı bir servis (`NodeBot/server.js`, port `3001`).
- **Salt-okunur** çalışır; INSERT/UPDATE/DELETE/DROP gibi yazma niyetleri tespit edilince güvenlik uyarısı verir.
- 3 işlem modu: **Özetle**, **Yorumla**, **Bütün Bilgilerini Yaz**.
- Türkçe sekme adlarından profil tespit eder: Takvim, Görev Atama, Görev/Görevler, Not, RACI, Dinamik Tablo, Hazır Tablo Yükle.
- MSSQL şemasını canlı keşfeder (INFORMATION_SCHEMA), kamel/altçizgi tablo adlarından n-gram ve eş anlamlı sözlük üzerinden eşleme yapar.
- Tarih ve ID çıkarımı, ses kaydı sınırlamaları için özel uyarılar üretir.

## 5. OCR ile Görevden Görüntü Çıkarma (Özgün Katkı)

- Hizmet: `Services/OcrTaskExtractionService.cs` + `Python/ocr_to_task.py`.
- **Çift motor:** Tesseract (PSM 6/7/11; `--oem 3`) ve EasyOCR (Türkçe + İngilizce). Daha iyi puan alan motorun çıktısı seçilir.
- **Görsel ön işleme:** Upscale (`<1800 px` ise 1.5x–2x), gri ton + kontrast (1.8x), keskinleştirme, eşikleme (>150 → 255).
- **Yapısal alan çıkarımı:** Türkçe etiket eş anlamlıları (teslim tarihi/deadline, atanan/sorumlu, atayan/veren, içerik/görev) ile alan-değer ayırma. Tarih, kişi ve içerik için ayrı puanlama fonksiyonu.
- **Metin kalite skoru:** Etiket sayısı, Türkçe karakter yoğunluğu, sınırlayıcı bozukluk gibi heuristiklerle motorlar karşılaştırılır.
- Çıktı şeması (JSON): `TaskContent`, `AssignedTo`, `AssignedBy`, `TaskDueDate (ISO)`, `TaskNotes`, `RawText`, `Engine`, `Confidence`. `OcrTaskLogs` tablosunda denetim izi tutulur.

## 6. Mimari (4 Katman)

```
+--------------------+         +--------------------+
|     CRM_9 (Web)    |  -----> |    CRM.Models      |
|  ASP.NET Core 9    |         |   (Entities + VM)  |
|  Razor + MVC       |  --+    +--------------------+
|  Controllers       |    |
|  Services          |    +--> +--------------------+
|  Views (Razor)     |         |  CRM.DataAccess    |
+--------------------+         |   (EF Core 9 +     |
        |                      |    Migrations)     |
        |                      +--------------------+
        v
+--------------------+         +--------------------+
|  Python/ocr_to_    |         |   CRM.Utility      |
|  task.py (PIL +    |         | (sabitler, yardım) |
|  pytesseract +     |         +--------------------+
|  easyocr)          |
+--------------------+
        ^
        |
+--------------------+
|  NodeBot/server.js |
|  Express+Socket.io |
|  + msnodesqlv8     |
+--------------------+
```

- **Çözüm dosyası:** `CRM_9.sln` — 4 proje: `CRM_9` (Web), `CRM.DataAccess`, `CRM.Models`, `CRM.Utility`.
- **Hedef framework:** .NET 9 (`net9.0`).
- **Veritabanı:** SQL Server (LocalDB / SQLEXPRESS) — bağlantı: `appsettings.json` → `DefaultConnection`.
- **Identity:** Microsoft.AspNetCore.Identity (AspNetUsers tabanlı).

## 7. Veritabanı (Ana Tablolar)

`AspNetUsers` (Identity) + uygulama tabloları:

- `TaskItems` (alt-görev FK), `TaskAssignments`
- `CalendarTasks`
- `Notes` (ses dosya path'i ile)
- `DynamicBoardItems`, `DynamicBoardComments` (RACI alanları: `RoleR/A/C/I`)
- `DynamicTableDefinitions`, `DynamicTableData` (JSON tabanlı şemasız)
- `UploadedTables`, `UploadedRows` (Excel/CSV import)
- `OcrTaskLogs` (OCR denetim ve trace)

Migrations: `20251009130745_FirstMigrationToDb`, `20260226184640_AddOcrTaskLogTable`, `20260226194449_AddOcrTaskLogTable2`, `20260226212422_AddOcrTaskLogTable3`.

## 8. Akademik / Yayın Açısından Vurgulanacak Özgün Katkılar

1. **Türkçe-duyarlı, çift motorlu OCR ile belge → görev otomasyonu:** Hibrit motor seçimi + heuristik kalite skoru + yapısal alan çıkarımı (etiket alyaslama).
2. **ZamanChat — domain-aware, salt-okunur NL→SQL benzeri köprü:** Şema canlı keşfi + n-gram tablo eşleme + Türkçe sekme/eş anlam haritası + 3 mod (özet/yorum/tam).
3. **Şemasız dinamik tablolar + RACI'nin işlemsel araç hâline getirilmesi:** Pano üzerinde rol-bazlı dağılım, kullanıcı/görev kesişim özetleri.
4. **Bütünleşik kişisel CRM:** Bireysel kullanıcı için 8 modülün tek panelden yönetimi, tek SQL şeması, tek kimlik altyapısı.

## 9. Tez Dosyası

- **Ad:** `SamedAlpArslan_220205012_Zaman_Sayar_Ostim_Overleaf_Temiz_Guncel (1).pdf`
- **Kaynak:** Overleaf (LaTeX). PDF olarak yüklenmiştir.
- **Not:** Tez PDF'i bu oturumda görsel olarak okunamadı (PDF→görüntü dönüşümü kullanılamadı). Tez içerik özetinin bir bölümü kullanıcı tarafından paylaşıldığında bu harita içinde "Tez İçeriği — Bölüm Notları" başlığı altında genişletilecektir.

## 10. Yayım Materyalleri (Proje Klasöründe Hazır Bulunan Görseller)

### 10.1 MÜBAK 2026 İçin Şablon
- `Template_MUBAK_2026_Turkce.docx` — Atılım Üniversitesi resmî MÜBAK 2026 Türkçe bildiri şablonu. (Bu çalışma alanından açılamadığı için içeriğine doğrudan müdahale edilemedi; HTML ve Markdown sürümler şablona kopya-yapıştır için hazırlandı.)

### 10.2 Sistem Ekran Görüntüleri (Bildiri / Poster için Hazır Görseller)
- `ANASAYFA1.png` … `ANASAYFA4.png` — Ana sayfa farklı görünümleri (sidebar, Günlük Plan Panosu, ZamanChat penceresi, 8 modül kartı).
- `Chatbot.png` — ZamanChat sohbet penceresi (özet + yorum çıktıları, Drivers_Data örneği).
- `OCRAnaekran.png` — "OCR ile Otomatik Görev Oluştur" sayfası ve dosya seçici diyaloğu.
- `RACI.png` — Yeni RACI görevi formu (R, A, C, I rolleri).
- `DinamikTablo.png` — Yeni Dinamik Tablo Oluştur formu.
- `HazirTabloYukle.png`, `HazırTabloYukle.png`, `HazirTabloYukle1.png` — Hazır tablo yükleme akışı; `HazirTabloYukle1.png` Drivers_Data tablosunun satırları + Excel/CSV aktarım butonlarıyla.
- `Takvim.png`, `Takvim1.png`, `Takvim2.png` — Aylık takvim görünümleri (Nisan 2026 örneği).
- `Not.png` — Yeni not formu (sesli not yükleme / canlı kayıt).
- `GorevGorevler.png` — "Yeni Görev Oluştur" (alt-görev FK'li, RACI seçenekli).
- `YeniGörevOluştur.png` — Yeni görev oluşturma alternatif görünümü.
- `GOREVLISTESI1.png`, `GOREVLISTESI2.png` — Görev Atama liste görünümü (içerik / öncelik / tarih).
- `İstatistik.png` — Görev kategori dağılımı pasta grafiği.
- `OCRAnaekran.png` — OCR akışının arayüzü.

### 10.3 Poster ve Kolaj Görselleri
- `Poster_Gorsel_Arayuz_Kolaji.png` — Bildiri/poster için yedi modülün kolaj sunumu.
- `Zaman_Sayar_Gorsel_Akademik_Poster.png` — Akademik poster taslağı.
- `Zaman_Sayar_Sablon_Uyumlu_Gorsel_Poster.png` — Şablon uyumlu poster sürümü.
- `ProjeOncekiDonemler_Kolaj.jpg` ve `ProjeOncekiDonemler_Extracted/` altındaki WhatsApp 2026-04-21 görselleri — projenin önceki dönem ilerleyiş kayıtları.

### 10.4 Yazar / Danışman Fotoğrafları (gerekirse posterde)
- `SamedAlpArslanFoto.jpeg`
- `Dr. Öğr. Üyesi Ramin Abbaszadi .jpg`

### 10.5 Teknoloji Logoları (`TechnologyLogos/` klasörü)
- `dotnet.png`, `entity-framework.png`, `sql-server.png`, `python.png`, `nodejs.png`, `javascript.png`, `chartjs.png`, `epplus.png`, `mediarecorder.png`, `localstorage.png`, `ocr.png`, `socketio.png`

### 10.6 Ostim Bitirme Tezi LaTeX Şablonu (Tez tarafı için referans)
- `Ostim_Teknik_Üniversitesi_Mühendislik_Fakülte_Bitirme_Proje_Şablonu/`
  - `main.tex`, `MainSections/{10_Introduction,11_Background,12_RelatedWork,13_Method,14_Results,15_Conclusion}.tex`
  - `FormalSections/{01_TitlePage,02_Approval,03_Acknowledgements,04_Abstract_Turkish,05_Abstract_English,06_Abbreviations,CV}.tex`
  - `StyleFiles/OstimRapor.cls` — A4, sol 3 cm, üst/sağ/alt 2.5 cm, 11 pt, 1.5 satır aralığı.
  - `references.bib`, `Figures/resim.png`, `Figures/Logo/ostim_logo.png`

> Bu klasör **tez** için kullanılan stil; MÜBAK 2026 bildiri çıktısı için **`Template_MUBAK_2026_Turkce.docx`** kullanılmalıdır.

## 11. Bildiri Üretim Çıktıları (bu projede hazırlanan)

- `MUBAK_2026_ZamanSayar_TamMetin.html` — Word'de açıldığında doğrudan tüm görselleri yükleyen, tam akademik formatlı bildiri. Resmî şablona kopyala-yapıştır kaynağı.
- `MUBAK_2026_ZamanSayar_TamMetin.md` — Aynı içeriğin Markdown sürümü (görsel referansları + kod blokları + tablolar dahil).
- `MUBAK_2026_OKUNMASI_GEREKEN.md` — Şablona aktarım talimatları, riskler, kontrol noktaları.
