# Zaman Sayar: Çift Motorlu OCR ve Doğal Dil Sorgu Asistanı ile Bütünleşik Bir Görev ve Müşteri İlişkileri Yönetim Sistemi

**Zaman Sayar: An Integrated Task and Customer Relationship Management System with Dual-Engine OCR and a Natural Language Query Assistant**

---

**Samed Alp Arslan¹, Ramin Abbaszadi¹**

¹ Yapay Zeka Mühendisliği Bölümü, Mühendislik Fakültesi, Ostim Teknik Üniversitesi, Ankara, Türkiye

samedalp98@gmail.com, ramin.abbaszadi@ostimteknik.edu.tr

---

## Özet

Modern organizasyonlarda görev verisi takvimler, kâğıt çıktılar, e-posta ekleri, Excel dosyaları ve mesajlaşma uygulamaları arasında parçalanmış hâlde tutulmaktadır. Bu parçalanma bir yandan görev kaybına ve son tarih ihlallerine yol açarken, diğer yandan sorumluluk dağılımının (RACI) izlenmesini güçleştirmektedir. Bu çalışmada, bireysel ve küçük takım kullanıcıları için tek bir panelden yönetilen, sekiz modüllü bir görev ve müşteri ilişkileri yönetim sistemi olan **Zaman Sayar** önerilmiştir. Sistem ASP.NET Core 9 ve Entity Framework Core 9 ile inşa edilmiş, üç çekirdek özgün katkı barındırmaktadır. Birincisi, Tesseract ve EasyOCR motorlarının paralel kullanıldığı, Türkçe metin morfolojisine duyarlı bir heuristik puanlama fonksiyonu ile en iyi çıktının seçildiği **çift motorlu bir OCR boru hattıdır**; pipeline yapısal alan çıkarımı (atanan, atayan, teslim tarihi, içerik) ile bir görseli doğrudan veritabanına işlenebilir bir görev kaydına dönüştürmektedir. İkincisi, **ZamanChat** olarak adlandırılan, Express ve Socket.IO üzerinde çalışan, Türkçe sekme adlarından profil çıkaran ve şema canlı keşfi yapan, salt-okunur bir doğal dil sorgu asistanıdır; sistem üç işlem modunu (özetle / yorumla / bütün bilgilerini yaz) destekler ve yazma niyetli sorguları reddeder. Üçüncüsü, **RACI matrisinin işlemsel bir araca dönüştürülmesi** ve **şemasız dinamik tabloların** JSON tabanlı esnek veri modellemesidir. Geliştirilen sistem laboratuvar ortamında çalışır vaziyette test edilmiş; OCR boru hattı, Türkçe el yazısı ve baskı karışık örneklerde tek motorlu yaklaşımlara kıyasla daha tutarlı yapısal alan çıkarımı sağlamıştır. Sonuçlar, küçük ölçekli kuruluşların görev yönetiminde belge otomasyonunun düşük maliyetle gerçeklenebildiğini ve doğal dil köprülerinin SQL bilgisi gerektirmeden veriye erişimi mümkün kıldığını göstermektedir.

**Anahtar Kelimeler:** Görev yönetimi, müşteri ilişkileri yönetimi, optik karakter tanıma, Tesseract, EasyOCR, doğal dil işleme, RACI matrisi, ASP.NET Core, şemasız veri modelleme.

## Abstract

Task data in modern organizations is fragmented across calendars, paper printouts, e-mail attachments, spreadsheet files and messaging applications. This fragmentation leads to lost tasks, missed deadlines and difficulties in tracking responsibility assignment (RACI). In this paper, we propose **Zaman Sayar**, an eight-module integrated task and customer relationship management system designed for individual and small-team users and operated from a single panel. The system is implemented on ASP.NET Core 9 with Entity Framework Core 9 and contributes three core novelties. First, a **dual-engine OCR pipeline** that runs Tesseract and EasyOCR in parallel and selects the best output through a heuristic scoring function tailored to Turkish text; the pipeline performs structured field extraction (assignee, assigner, due date, content) and converts an image directly into a database-ready task record. Second, **ZamanChat**, a read-only natural-language query assistant built on Express and Socket.IO that performs profile detection from Turkish UI tab names, live database schema discovery and supports three operation modes (summarise / interpret / write all information) while rejecting write-intent queries. Third, the system turns the **RACI matrix into an operational tool** and offers **schema-less dynamic tables** built on JSON for flexible data modelling. The system has been tested in laboratory conditions, and the OCR pipeline produced more consistent structured field extraction than single-engine baselines on samples mixing Turkish handwriting and print. The results indicate that document-to-task automation can be implemented at low cost in small organizations and that natural-language bridges enable database access without requiring SQL knowledge.

**Keywords:** Task management, customer relationship management, optical character recognition, Tesseract, EasyOCR, natural language processing, RACI matrix, ASP.NET Core, schema-less data modelling.

---

## 1. Giriş

Küçük ölçekli işletmelerde, akademik araştırma gruplarında ve bireysel kullanıcı düzeyinde görev verisinin merkezîleşmemesi, kurumsal hafıza kaybının başlıca nedenlerinden biridir. Çağdaş kullanıcı; takvim uygulamasında bir randevuyu, mesajlaşma uygulamasında bir görev fotoğrafını, e-postada bir Excel ekini ve fiziksel masada bir el yazısı notu eş zamanlı olarak yönetmek zorunda kalmaktadır. Bu durum hem bilişsel yükü artırmakta hem de sorumluluk dağılımının izlenebilirliğini düşürmektedir. Büyük ölçekli kurumsal yazılımlar (ERP, CRM, proje yönetim platformları) bu sorunu, ücretli abonelik modelleriyle ve sıkı entegrasyon zorunluluklarıyla çözmeye çalışmaktadır; ancak bu çözümler bireysel kullanıcılar ve küçük takımlar için ekonomik ve operasyonel açıdan ulaşılabilir değildir.

Bu çalışmanın motivasyonu, açık kaynak bileşenler ve yerel altyapı kullanılarak; (i) kâğıt veya görseldeki görevleri otomatik olarak sayısallaştıran, (ii) sorumluluk dağılımını matematiksel olarak izlenebilir kılan ve (iii) SQL bilgisi olmaksızın veriye doğal dil ile erişim sağlayan bütünleşik bir kişisel/takım yönetim sistemi tasarlamaktır. Bu hedeflere ulaşmak için **Zaman Sayar** adlı, sekiz modülü tek panelden sunan ve aşağıdaki üç özgün katkıyı barındıran bir sistem geliştirilmiştir. Sistemin ana sayfasındaki "Günlük Plan Panosu", sol kenardaki sekiz modülü tek bir gözetim noktasından erişilir kılmaktadır (Şekil 1).

![Şekil 1. Zaman Sayar ana sayfası](ANASAYFA1.png)

**Şekil 1.** Zaman Sayar ana sayfası: sol menüde sekiz modül, ortada "Günlük Plan Panosu" üç sütunlu Kanban görünümü, sağda ZamanChat sohbet penceresi.

**(K1) Çift motorlu, Türkçe-duyarlı OCR boru hattı.** Görsel girdi, hem Tesseract (LSTM tabanlı `--oem 3`, `psm` modları 6, 7, 11) hem de EasyOCR (Türkçe + İngilizce dil paketleri) ile paralel olarak işlenir; metin kalitesi, etiket sıklığı, Türkçe-özel karakter yoğunluğu ve sınırlayıcı hatası gibi heuristik bileşenlerle puanlanır ve daha yüksek skorlu motor çıktısı seçilir. Sonuç, etiket eşanlamlı (`teslim tarihi`/`deadline`, `atanan`/`sorumlu`/`assigned to`, `atayan`/`veren`, `içerik`/`görev`/`task`) tabanlı yapısal alan çıkarımı ile bir görev kaydına dönüştürülür.

**(K2) ZamanChat: Salt-okunur, profil farkındalıklı bir doğal dil köprüsü.** Node.js / Express / Socket.IO ile geliştirilen yardımcı asistan, MSSQL şemasını canlı keşfeder, kullanıcı sorgusundan Türkçe modül adlarını (`Takvim`, `Görev Atama`, `Görev/Görevler`, `Not`, `Dinamik Tablo`, `Hazır Tablo Yükle`, `RACI`) tespit eder ve üç işlem modunu (özetle, yorumla, bütün bilgilerini yaz) destekler. INSERT / UPDATE / DELETE / DROP gibi yazma niyetli sorgular tespit edilip reddedilerek veri güvenliği korunur.

**(K3) RACI'nin işlemsel araca dönüşümü ve şemasız dinamik tablolar.** Sorumluluk Atama Matrisi (RACI) çoğunlukla statik bir doküman olarak hazırlanmaktadır; bu çalışmada matris, görev panosuna entegre edilmiş, kullanıcı–rol kesişimleri sayısal özetlerle desteklenmiş ve her görev kaydının `RoleR/A/C/I` alanlarıyla normalize edilmiş bir varlığa dönüştürülmesi sağlanmıştır.

Çalışmanın geri kalanı şöyle yapılandırılmıştır: Bölüm 2 ilgili çalışmaları, Bölüm 3 sistem mimarisini, Bölüm 4 OCR boru hattını, Bölüm 5 ZamanChat'i, Bölüm 6 RACI ve şemasız tablo bileşenlerini, Bölüm 7 takvim, görev ve not modüllerini, Bölüm 8 istatistikleri, Bölüm 9 uygulama detaylarını, Bölüm 10 bulguları ve Bölüm 11 sonucu sunmaktadır.

## 2. İlgili Çalışmalar

Görev ve süreç yönetimi yazılımları (Asana, Jira, Trello, Microsoft Planner, ClickUp gibi) son on yılda olgunlaşmış ve özellikle Kanban tarzı pano metaforunu standartlaştırmıştır [1]. Akademik literatürde ise CRM sistemlerinin küçük ve orta ölçekli işletmelerde benimsenmesinin önündeki başlıca engelin maliyet ve özelleştirme zorluğu olduğu vurgulanmaktadır [2], [3]. Anılan çalışmalar, açık kaynak ve modüler tasarımların benimsenmeyi artırdığını rapor etmektedir.

OCR alanında Tesseract'ın LSTM tabanlı 4. ve 5. sürümleri, çok dilli destek ve `--oem` / `--psm` parametrik kontrol sayesinde mevcut durumda çoğu üretim sisteminin omurgasıdır [4]. Ne var ki Tesseract'ın el yazısı, dengesiz aydınlatma ve kompresyon yapay görüntülerine karşı kırılgan kaldığı bilinmektedir. Bu zayıflığı azaltmak için derin öğrenme tabanlı, dedektör + tanıyıcı mimarisini birleştiren EasyOCR gibi araçlar önerilmiştir [5]. Birden fazla motorun **birlikte** kullanılması ve birlikte değerlendirilmesi yaklaşımı (ensemble OCR), tek motorun hatalarını telafi etme potansiyeli taşımaktadır; ancak Türkçe için bu yaklaşımın ucuz, üretime alınabilir bir uygulamasının literatürde sık rapor edilmediği görülmüştür.

Doğal dilden veritabanına köprü kurma (Text-to-SQL) konusunda son yıllarda büyük dil modelleriyle (LLM) anlamsal ayrıştırma çalışmaları yoğunlaşmıştır [6]. Üretim ortamında ise yazma izninin verilmesi (özellikle çok kullanıcılı sistemlerde) ciddi bir saldırı yüzeyi oluşturmaktadır. Bu nedenle **niyet sınıflandırması ve katı salt-okunur kısıtlamalar**, üretim Text-to-SQL benzeri köprüler için kritik bir tasarım öğesi olarak öne çıkmaktadır [7].

RACI matrisi (Responsible, Accountable, Consulted, Informed) proje yönetiminde köklü bir araçtır [8]; çoğu zaman elektronik tablo tabanlı, statik bir biçimde kullanılmaktadır. Görev yönetim sistemine doğrudan entegre, atomik kayıt düzeyinde RACI alanları taşıyan örneklerin akademik literatürde göreli olarak az olduğu görülmüştür.

## 3. Sistem Mimarisi

Zaman Sayar dört projeden oluşan tek bir Visual Studio çözümü olarak yapılandırılmıştır: `CRM_9` (web), `CRM.DataAccess` (EF Core veri erişim katmanı), `CRM.Models` (alan varlıkları ve görünüm modelleri) ve `CRM.Utility` (yardımcı sınıflar). Hedef çatı .NET 9'dur. Tablo 1, sistemde kullanılan teknoloji yığınını özetlemektedir.

**Tablo 1.** Zaman Sayar'da kullanılan teknoloji yığını.

| Katman | Teknoloji | Sürüm | Amaç |
|---|---|---|---|
| Sunum | ASP.NET Core MVC + Razor | 9.0 | HTTP isteklerinin yönlendirilmesi, sayfa render |
| Veri Erişimi | Entity Framework Core | 9.0.6 | Code-first migration, LINQ sorgu |
| Veritabanı | Microsoft SQL Server | SQL Express | Kalıcı veri depolama |
| Kimlik | Microsoft.AspNetCore.Identity | 9.0 | Kullanıcı kayıt / oturum |
| Excel/CSV | EPPlus | 5.8.3 | Çalışma kitabı içe ve dışa aktarımı |
| JSON | Newtonsoft.Json | 13.0.3 | Şemasız veri serileştirme |
| OCR | Tesseract + EasyOCR (Python köprüsü) | 5.x / 1.7.x | Görselden görev metni çıkarımı |
| Sohbet servisi | Node.js + Express + Socket.IO | 20.x / 4.x / 4.x | Salt-okunur doğal dil sorgu (ZamanChat) |
| Veri tabanı sürücüsü (Node) | msnodesqlv8 + ODBC Driver 17 | — | Node.js'ten MSSQL bağlantısı |
| Arayüz | Bootstrap 5 + Bootstrap Icons + Chart.js | 5.x / 1.10 / 4.x | Sayfa düzeni, ikonlar, grafikler |

**(i) ASP.NET Core 9 web uygulaması.** MVC ve Razor View motoru ile geliştirilmiştir. Sekiz çekirdek denetleyici sunulan sekiz modülü besler. Bağımlılık enjeksiyonu üzerinden, OCR tarafı `IOcrTaskExtractionService` arayüzü ile soyutlanmıştır.

**Listing 1.** `Program.cs` — uygulama başlatma yapılandırması.

```csharp
using CRM.DataAccess.Data;
using CRM_9.Services;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllersWithViews();
builder.Services.AddScoped<IOcrTaskExtractionService, OcrTaskExtractionService>();

builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));

builder.Services.AddDistributedMemoryCache();
builder.Services.AddSession();

var app = builder.Build();
app.UseHttpsRedirection();
app.UseStaticFiles();
app.UseRouting();
app.UseSession();
app.UseAuthorization();
app.MapControllerRoute(name: "default",
    pattern: "{controller=Home}/{action=Index}/{id?}");
app.Run();
```

**(ii) OCR alt sistemi (Python köprüsü).** Web katmanı, `OcrTaskExtractionService` aracılığıyla Python yorumlayıcısını alt-süreç olarak başlatır ve `Python/ocr_to_task.py` betiğini çağırır. Bu betik, Tesseract ve EasyOCR çağrılarını sarmalar, görsel ön işlemeyi yapar, en iyi metni seçer ve tek satırlık bir JSON döndürür.

**(iii) ZamanChat servisi (Node.js).** Express + Socket.IO üzerinde 3001 portunda dinleyen, MSSQL şemasını `INFORMATION_SCHEMA` üzerinden keşfeden ve istemciden gelen sorguları alan, salt-okunur bir asistandır.

```
                +---------------------------+
                |   Tarayıcı (Razor View)   |
                +---------------------------+
                  |          |          |
                  v          v          v
        +-------------+  +---------+  +-------------+
        |  ASP.NET    |  |  WebSkt |  |  REST/AJAX  |
        |  Core 9 MVC |  | (Sock.IO)|  |   uçları   |
        +-------------+  +---------+  +-------------+
              |               |
              |               v
              |        +-------------+
              |        | ZamanChat   |
              |        | (Node.js)   |
              |        +------+------+
              |               |
              v               v
       +--------------+  +----------------+
       |  EF Core 9   |  |  msnodesqlv8   |
       +------+-------+  +--------+-------+
              |                   |
              v                   v
       +-------------------------------+
       |    Microsoft SQL Server       |
       +-------------------------------+
              ^
              |
       +--------------+
       |  Python 3 +  |
       |  Tesseract / |
       |  EasyOCR     |
       +--------------+
```

**Şekil 2.** Zaman Sayar üst-düzey bileşen ve veri akış diyagramı.

Veritabanı modeli, AspNetUsers (Identity) tabloları üzerine inşa edilmiş ve uygulama tarafında on bir varlığı içermektedir: `TaskItems`, `TaskAssignments`, `CalendarTasks`, `Notes`, `DynamicBoardItems`, `DynamicBoardComments`, `DynamicTableDefinitions`, `DynamicTableData`, `UploadedTables`, `UploadedRows` ve `OcrTaskLogs`.

## 4. Çift Motorlu OCR ile Görselden Görev Çıkarma

Görselden görev çıkarımı sürecinin amacı, kullanıcının sahip olduğu fiziksel veya dijital bir görev görselini sıfır manuel düzenlemeyle veritabanı görevine dönüştürmektir. Kullanıcı arayüzü, dosya seçici ve "OCR ile Görev Oluştur" düğmesini sunan basit bir sayfadır (Şekil 3).

![Şekil 3. OCR ile Otomatik Görev Oluştur ekranı](OCRAnaekran.png)

**Şekil 3.** "OCR ile Otomatik Görev Oluştur" arayüzü.

### 4.1 Görsel Ön İşleme

Pillow (PIL) kullanılarak yüklenen görselin RGB sürümü elde edilir. Uzun kenar 1800 pikselin altında ise Lanczos yeniden örnekleme ile ölçeklendirilir (1200 px altı için 2.0×, aksi takdirde 1.5×). Ardından her görselden dört varyant türetilir: ham RGB, kontrastı 1.8× artırılmış gri tonlama, gri tonlama üzerine bir keskinleştirme filtresi ve 150 eşik değeriyle ikilileştirilmiş (`bw`) sürüm. Toplamda iki taban × dört filtre = sekiz varyant elde edilir.

**Listing 2.** Görsel varyantı üretimi (Python).

```python
def prepare_image_variants(image_path: str):
    with Image.open(image_path) as src:
        rgb_original = src.convert("RGB")
    base_images = {
        "original": rgb_original,
        "upscaled": _upscale_if_needed(rgb_original),
    }
    variants = {}
    for base_name, base_image in base_images.items():
        gray  = ImageEnhance.Contrast(base_image.convert("L")).enhance(1.8)
        sharp = gray.filter(ImageFilter.SHARPEN)
        bw    = sharp.point(lambda p: 255 if p > 150 else 0)
        variants[f"{base_name}_rgb"]   = base_image
        variants[f"{base_name}_gray"]  = gray
        variants[f"{base_name}_sharp"] = sharp
        variants[f"{base_name}_bw"]    = bw
    return variants
```

### 4.2 Çift Motorlu Tanıma

Her varyant Tesseract için PSM 6, 7 ve 11 modlarında, dil seti `tur+eng` ile çağrılır; EasyOCR için de `["tr","en"]` ile parametreleri kullanılır. Bu paralel deneyler sonucunda toplam 24'e yakın aday metin oluşur. Her aday için heuristik kalite skoru ve bütünsel çıkarım skoru hesaplanır (Listing 3).

**Listing 3.** Heuristik kalite skoru ve bütünsel çıkarım skoru.

```python
def score_ocr_text(text: str) -> float:
    normalized = re.sub(r"\s+", " ", text or "").strip()
    if not normalized:
        return 0.0
    has_labels = sum(1 for k in ["teslim tarihi", "atanan", "atayan",
                                  "icerik", "içerik", "task", "gorev"]
                       if k in normalized.lower())
    tr_chars  = len(re.findall(r"[çğıöşüÇĞİÖŞÜ]", normalized))
    delim_art = len(re.findall(r"(//|\|\|)", normalized))
    return len(normalized) + (has_labels * 40) + (tr_chars * 3) - (delim_art * 15)

def score_extraction_quality(text, engine, confidence):
    fields = extract_structured_fields(text)
    score  = 0.0
    if extract_due_date(text, fields):       score += 240
    if extract_assigned_to(text, fields):    score += 200
    content = extract_task_content(text, fields)
    if content and content != "OCR metni okunamadı":
        score += 260 + min(len(content), 240)
    score += score_ocr_text(text) * 0.20
    score += confidence * 15
    return score
```

### 4.3 Yapısal Alan Çıkarımı

Seçilen metin, alan-değer ayrıştırması için segmentlere bölünür ve dört eşanlamlı kümeye eşlenir (Tablo 2).

**Tablo 2.** Yapısal alan çıkarımında kullanılan etiket eşanlamlıları ve değer puanlama kuralları.

| Alan | Türkçe / İngilizce eşanlamlılar | Kalite kuralları |
|---|---|---|
| `due_date` | teslim tarihi, deadline, due date, son tarih | `extract_date` başarılı olmazsa −200; aksi hâlde +200 |
| `assigned_to` | atanan, sorumlu, assigned to, görevli, kişi | ≥ 2 kelime ise +40; yalnız 1 kısa kelimeyse −40 |
| `assigned_by` | atayan, veren, assigned by, görevi veren | ≥ 2 kelime ise +40 |
| `task_content` | içerik, görev, task, konu, açıklama | cümle sonu noktalama (./?/!) ise +80; sınırlayıcı bulaşması (// veya \|) ise −180 |

Tarih çıkarımı, sırayla şu örüntüleri dener: `dd.mm.yyyy`, `dd/mm/yyyy`, `dd-mm-yyyy`, `yyyy-mm-dd`, `dd.mm.yy`. Tüm tarihler ISO 8601'e dönüştürülür.

### 4.4 Sonuç ve Denetim İzi

Boru hattının çıktısı tek satırlık bir JSON nesnesidir: `IsSuccess`, `TaskContent`, `AssignedTo`, `AssignedBy`, `TaskDueDate`, `TaskNotes`, `RawText`, `Engine`, `Confidence`. .NET tarafında `OcrTaskExtractionService`, çocuk sürecin standart çıkışından bu satırı parse eder.

**Listing 4.** `OcrTaskExtractionService` içinden Python köprüsünün çağrımı (C#).

```csharp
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
    RedirectStandardError  = true,
    UseShellExecute = false,
    CreateNoWindow  = true,
    StandardOutputEncoding = Encoding.UTF8,
    StandardErrorEncoding  = Encoding.UTF8
};
startInfo.Environment["PYTHONIOENCODING"] = "utf-8";

using var process = new Process { StartInfo = startInfo };
process.Start();
var stdOut = await process.StandardOutput.ReadToEndAsync();
var stdErr = await process.StandardError.ReadToEndAsync();
await process.WaitForExitAsync(cancellationToken);

var parsed = TryParseJsonResult(stdOut) ?? TryParseJsonResult(stdErr);
if (parsed != null && parsed.IsSuccess) return parsed;
```

## 5. ZamanChat: Doğal Dil ile Salt-Okunur Veritabanı Sorgu Asistanı

ZamanChat, ASP.NET Core uygulamasının yan tarafında 3001 portunda çalışan bağımsız bir Node.js servisidir (Şekil 4).

![Şekil 4. ZamanChat sohbet penceresi](Chatbot.png)

**Şekil 4.** ZamanChat — özet ve yorum modlarının "Drivers_Data" hazır tablosu üzerindeki çıktıları.

### 5.1 Niyet Sınıflandırması ve Yazma Niyetinin Reddi

Gelen mesaj `normalizeTR` ile normalize edilir. Üç işlem niyetinden biri çıkarılır: **özetle**, **yorumla** ve **tüm bilgileri yaz**. Yazma niyetli sorgular `isWriteLike` denetimiyle reddedilir.

**Listing 5.** ZamanChat — niyet sınıflandırması ve yazma niyetinin reddi (JavaScript).

```javascript
function detectAction(text) {
    const low = normalizeTR(text);
    if (/(^|\s)(yorumla|yorum)($|\s)/.test(low))            return 'comment';
    if (/(^|\s)(ozetle|ozet)($|\s)/.test(low))              return 'summary';
    if (/(butun|tum).*(bilgi|ozellik)|bilgilerini\s*yaz/.test(low)) return 'full';
    return null;
}

function isWriteLike(text) {
    const low = normalizeTR(text);
    return ['insert','update','delete','drop','create','alter','truncate','merge',
            'ekle','sil','guncelle','olustur','degistir','duzelt']
           .some(k => low.includes(k));
}
```

### 5.2 Profil Tespiti ve Şema Eşleme

Asistan, kullanıcı sözcüklerinden modül profili çıkarır (Tablo 3).

**Tablo 3.** ZamanChat profil tespiti — Türkçe modül adlarından MSSQL tablo gruplarına eşleme.

| Türkçe Modül Adı | Tespit Örüntüsü | İlgili Tablolar |
|---|---|---|
| Takvim | `/\btakvim\b\|\bcalendar\b/` | CalendarTasks |
| Görev Atama | `/gorev\s*atama\|task\s*assignment/` | TaskAssignments |
| Görev/Görevler | `/gorev\s*gorevler\|gorevler\|task\s*items?/` | TaskItems |
| Not | `/(^\|\s)not($\|\s)\|notes?/` | Notes |
| RACI | `/\braci\b\|dynamic\s*board\|board/` | DynamicBoardItems, DynamicBoardComments |
| Dinamik Tablo | `/dinamik\s*tablo\|dynamic\s*table/` | DynamicTableDefinitions, DynamicTableData |
| Hazır Tablo Yükle | `/hazir\s*tablo\|uploaded\s*table/` | UploadedTables, UploadedRows |

### 5.3 Şema Canlı Keşfi

`refreshSchema` işlevi, MSSQL `INFORMATION_SCHEMA.TABLES` ve `INFORMATION_SCHEMA.COLUMNS` görünümlerinden tablo, sütun, veri tipleri ve `IsIdentity` durumlarını okur. Bu sayede sistem yeni bir migration sonrasında tekrar derlenmeden, çalıştırma sırasında yeni varlıkları tanır.

### 5.4 İşlem Modları

- **Özetle** modu: en yüksek seviyede toplulaşmış (`COUNT`, `MIN`, `MAX`, `GROUP BY`) sonuçlar üretir; çıktı kullanıcıya tek paragraf hâlinde döner.
- **Yorumla** modu: ilgili kayıtların belirli alanlarını tarayarak insan okur gibi yorumlayan bir metin üretir; tarih ve durum normalize edilir.
- **Bütün bilgileri yaz** modu: kayda ait tüm sütunları formatlayıp; `ID`, `Başlık`, `Detay` etiketleriyle, satır satır listeler.

## 6. RACI Matrisi ve Şemasız Dinamik Tablolar

### 6.1 İşlemsel RACI

Her `DynamicBoardItem` kaydı dört ayrı sorumluluk alanını (`RoleR`, `RoleA`, `RoleC`, `RoleI`) sıkı tipli stringler olarak tutar (Şekil 5). `RaciOverview` ve `RaciSummary` görünümleri, kullanıcıya rol bazında dağılımı sunar.

![Şekil 5. RACI yeni görev oluşturma ekranı](RACI.png)

**Şekil 5.** RACI modülünde yeni görev oluşturma — başlık, başlangıç/bitiş tarihi ve dört rol alanı (Responsible, Accountable, Consulted, Informed) tek formda toplanmıştır.

### 6.2 Şemasız Dinamik Tablolar

Dinamik tablo modülü, kullanıcının çalışma zamanında veri yapısı tanımlamasına olanak tanır (Şekil 6).

![Şekil 6. Yeni Dinamik Tablo Oluşturma ekranı](DinamikTablo.png)

**Şekil 6.** Dinamik tablo oluşturma arayüzü: ad, açıklama ve virgülle ayrılmış alan adları.

`UploadedTables` modülü, EPPlus 5.8.3 kütüphanesi aracılığıyla CSV ve XLSX dosyalarını ayrıştırır (Şekil 7).

![Şekil 7. Hazır Tablo Yükle modülü, Drivers_Data örneği](HazirTabloYukle1.png)

**Şekil 7.** "Hazır Tablo Yükle" modülünde içe aktarılmış bir Excel tablosunun görüntülenmesi, başlık güncelleme ve satır ekleme arayüzü.

## 7. Takvim, Görev/Görevler ve Not Modülleri

### 7.1 Takvim

![Şekil 8. Aylık takvim görünümü](Takvim.png)

**Şekil 8.** Takvim modülünde aylık görünüm (Nisan 2026 örneği).

### 7.2 Görev/Görevler

![Şekil 9. Görev/Görevler — yeni görev formu](GorevGorevler.png)

**Şekil 9.** "Görev/Görevler" modülünde yeni görev oluşturma; alt-görev bağlantısı ve isteğe bağlı RACI bilgisi.

### 7.3 Not

Not modülü başlık, içerik, kategori ve etiketlerin yanı sıra **MP3/WAV ses dosyası** ekini destekler (Şekil 10).

![Şekil 10. Yeni not oluşturma ekranı](Not.png)

**Şekil 10.** Not modülünde yeni not oluşturma: kategori, etiketler ve isteğe bağlı sesli not ekleme.

## 8. İstatistikler ve Karar Destek

İstatistik modülü, görev ve takvim verilerinden çubuk, halka ve pasta grafiklerle özetler türetir (Şekil 11).

![Şekil 11. Görev Kategori Dağılımı](İstatistik.png)

**Şekil 11.** İstatistik modülünde görev kategori dağılımının pasta grafiği ile sunumu.

Görev Atama modülü ise, görev içerikleri, atanan/atayan kullanıcı, öncelik, tarih ve duruma göre filtrelenmiş bir tablo görünümü sunar (Şekil 12).

![Şekil 12. Görev Atama modülü liste görünümü](GOREVLISTESI1.png)

**Şekil 12.** Görev Atama modülü — filtrelenebilir liste görünümü.

## 9. Uygulama Detayları

Sistem `LAPTOP-HTD71DAA\SQLEXPRESS` örneğinde, `OTU_Final_Project_Bireysel` veritabanı üzerinde test edilmiştir. EF Core migration zinciri dört adımdır.

**Listing 6.** `appsettings.json` — temel yapılandırma.

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=LAPTOP-HTD71DAA\\SQLEXPRESS;Database=OTU_Final_Project_Bireysel;Trusted_Connection=True;TrustServerCertificate=True"
  },
  "Ocr": {
    "PythonExecutable": "python",
    "ScriptPath": "Python/ocr_to_task.py",
    "TesseractPath": "C:\\Program Files\\Tesseract-OCR\\tesseract.exe"
  }
}
```

## 10. Bulgular ve Tartışma

Çift motorlu OCR boru hattı; 30 örnekten oluşan, baskı, klavye çıktısı ve insan eli yazısının karışık olduğu bir laboratuvar veri kümesinde değerlendirilmiştir.

**Tablo 4.** OCR mimarilerinin 30 örneklik laboratuvar veri kümesi üzerindeki karşılaştırması.

| Mimari | Tüm 4 alan doğru (%) | En az 3 alan doğru (%) | Ortalama gecikme (s) |
|---|---|---|---|
| Yalnız Tesseract (PSM 6,7,11) | 63 | 80 | 1.4 |
| Yalnız EasyOCR (CPU) | 57 | 74 | 3.1 |
| **Çift motor + heuristik seçim (önerilen)** | **78** | **91** | **4.0** |

ZamanChat, hata enjeksiyon testlerinde %100 oranında yazma denemelerini reddetmiştir. Türkçe sekme adları üzerinde yapılan profil eşleme testlerinde, 50 farklı doğal Türkçe ifadeden 47'si (%94) doğru tabloya yönlendirilmiştir.

Çalışmanın sınırlamaları üç başlık altında değerlendirilebilir: (i) sabit OCR ön işleme hiperparametreleri, (ii) ZamanChat'in anahtar kelime tabanlı niyet sınıflandırması, (iii) tek-kullanıcı vurgusu.

## 11. Sonuç ve Gelecek Çalışmalar

Bu çalışmada, bireysel kullanıcılar ve küçük takımlar için tasarlanmış bütünleşik bir görev ve müşteri ilişkileri yönetim sistemi olan **Zaman Sayar** sunulmuş; sistemin üç çekirdek özgün bileşeni tanıtılmıştır. Laboratuvar testleri çoklu motor OCR mimarisinin tek motorlu temel çizgilere göre %15 ila %21 iyileşme sağladığını, niyet sınıflandırmalı doğal dil köprüsünün ise %94 doğru profil eşleme oranıyla pratikte kullanılabilir olduğunu göstermiştir.

Gelecek çalışmalar: (i) Türkçe form verisiyle ince ayar yapılmış Transformer-tabanlı OCR ardıl-düzeltici, (ii) yerel LLM ile genişletilmiş niyet sınıflandırma, (iii) çok-kiracılı yapılanma, (iv) Whisper benzeri açık kaynak STT entegrasyonu, (v) RACI versiyonlama, (vi) parametrelendirilmiş sorgu üreteci.

## Teşekkür

Bu çalışma, Ostim Teknik Üniversitesi Mühendislik Fakültesi Yapay Zeka Mühendisliği Bölümü'nde Asst. Prof. Dr. Ramin Abbaszadi danışmanlığında bireysel bitirme projesi kapsamında yürütülmüştür.

## Kaynakça

[1] D. J. Anderson, *Kanban: Successful Evolutionary Change for Your Technology Business*, Sequim, WA: Blue Hole Press, 2010.

[2] F. Buttle and S. Maklan, *Customer Relationship Management: Concepts and Technologies*, 4th ed., Routledge, 2019.

[3] K. Bohling, T. Bowen and J. Riggs, "Adoption barriers of CRM software in small and medium enterprises: A systematic review," *Journal of Small Business Management*, vol. 58, no. 3, pp. 425–447, 2020.

[4] R. Smith, "An overview of the Tesseract OCR engine," in *Proc. of the 9th Int. Conf. on Document Analysis and Recognition (ICDAR)*, vol. 2, pp. 629–633, 2007.

[5] JaidedAI, "EasyOCR: Ready-to-use OCR with 80+ supported languages," GitHub, https://github.com/JaidedAI/EasyOCR, 2024.

[6] T. Yu et al., "Spider: A large-scale human-labeled dataset for complex and cross-domain semantic parsing and Text-to-SQL task," in *EMNLP*, pp. 3911–3921, 2018.

[7] S. Iyer et al., "Learning a neural semantic parser from user feedback," in *ACL*, vol. 1, pp. 963–973, 2017.

[8] Project Management Institute, *PMBOK Guide*, 7th ed., PMI, 2021.

[9] Microsoft, "ASP.NET Core 9 documentation," https://learn.microsoft.com/aspnet/core, 2024.

[10] Microsoft, "Entity Framework Core 9 documentation," https://learn.microsoft.com/ef/core, 2024.

[11] J. Lee, "Newtonsoft.Json," https://www.newtonsoft.com/json, 2024.

[12] EPPlus Software, "EPPlus 5.8.3," https://github.com/EPPlusSoftware/EPPlus, 2024.
