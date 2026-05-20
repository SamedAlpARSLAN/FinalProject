import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const require = createRequire(import.meta.url);
const pptxgen = require("pptxgenjs");

const workspace = path.resolve(".");
const projectRoot = path.resolve("..");
const outPath = path.join(workspace, "output", "output.pptx");
const finalPath = path.join(projectRoot, "Zaman_Sayar_Bitirme_Projesi_Sunum_Doldurulmus.pptx");
const templateMedia = path.join(workspace, "scratch", "template_media");

const asset = (...parts) => path.join(projectRoot, ...parts);
const tAsset = (...parts) => path.join(templateMedia, ...parts);

const C = {
  red: "B21F49",
  redDark: "7D1230",
  redLight: "FBE7EE",
  ink: "172033",
  muted: "556070",
  pale: "F7F8FA",
  line: "D9DEE7",
  white: "FFFFFF",
  green: "0F7A5F",
  blue: "1E5B9A",
  amber: "B7791F",
  code: "111827",
};

const A = {
  campusWide: tAsset("image5.png"),
  campusRight: tAsset("image6.png"),
  logoWhite: tAsset("image1.png"),
  dashboard: asset("ANASAYFA1.png"),
  ocr: asset("OCRAnaekran.png"),
  chatbot: asset("Chatbot.png"),
  raci: asset("RACI.png"),
  dynamicTable: asset("DinamikTablo.png"),
  uploadTable: asset("HazirTabloYukle1.png"),
  calendar: asset("Takvim.png"),
  task: asset("GorevGorevler.png"),
  note: asset("Not.png"),
  stats: asset("İstatistik.png"),
  board: asset("GOREVLISTESI1.png"),
  logos: {
    dotnet: asset("TechnologyLogos", "dotnet.png"),
    ef: asset("TechnologyLogos", "entity-framework.png"),
    sql: asset("TechnologyLogos", "sql-server.png"),
    python: asset("TechnologyLogos", "python.png"),
    node: asset("TechnologyLogos", "nodejs.png"),
    chart: asset("TechnologyLogos", "chartjs.png"),
    epplus: asset("TechnologyLogos", "epplus.png"),
    ocr: asset("TechnologyLogos", "ocr.png"),
    socket: asset("TechnologyLogos", "socketio.png"),
  },
};

const pptx = new pptxgen();
pptx.layout = "LAYOUT_WIDE";
pptx.author = "Samed Alp Arslan";
pptx.company = "Ostim Teknik Üniversitesi";
pptx.subject = "Zaman Sayar Bitirme Projesi Sunumu";
pptx.title = "Zaman Sayar";
pptx.lang = "tr-TR";
pptx.theme = {
  headFontFace: "Aptos Display",
  bodyFontFace: "Aptos",
  lang: "tr-TR",
};
pptx.margin = 0;
pptx.layout = "LAYOUT_WIDE";

const S = pptx.ShapeType;
const SLIDE_W = 13.333;
const SLIDE_H = 7.5;

function addBg(slide, color = C.pale) {
  slide.background = { color };
  slide.addShape(S.rect, { x: 0, y: 0, w: 0.2, h: SLIDE_H, fill: { color: C.red }, line: { color: C.red } });
}

function addHeader(slide, section, title, subtitle, no) {
  slide.addText(section, { x: 0.6, y: 0.38, w: 5.8, h: 0.25, fontFace: "Aptos", fontSize: 8.5, bold: true, color: C.red, margin: 0 });
  slide.addText(title, { x: 0.6, y: 0.68, w: 12.0, h: 0.52, fontFace: "Aptos Display", fontSize: 24, bold: true, color: C.ink, margin: 0, breakLine: false, fit: "shrink" });
  if (subtitle) {
    slide.addText(subtitle, { x: 0.6, y: 1.17, w: 11.8, h: 0.36, fontFace: "Aptos", fontSize: 9.6, color: C.muted, margin: 0, fit: "shrink" });
  }
  slide.addShape(S.line, { x: 0.6, y: 1.63, w: 1.55, h: 0, line: { color: C.red, width: 2.5 } });
  addFooter(slide, no);
}

function addFooter(slide, no) {
  slide.addText("Zaman Sayar | Bitirme Projesi Sunumu", { x: 0.6, y: 7.13, w: 4.5, h: 0.18, fontSize: 7.2, color: "7A8492", margin: 0 });
  slide.addText(String(no).padStart(2, "0"), { x: 12.1, y: 7.08, w: 0.45, h: 0.2, fontSize: 7.5, bold: true, color: C.red, align: "right", margin: 0 });
}

function slideBase(section, title, subtitle, no) {
  const slide = pptx.addSlide();
  addBg(slide);
  addHeader(slide, section, title, subtitle, no);
  return slide;
}

function bullets(items) {
  return items.map((item) => `• ${item}`).join("\n");
}

function addBullets(slide, items, x, y, w, h, opts = {}) {
  slide.addText(bullets(items), {
    x, y, w, h,
    fontFace: "Aptos",
    fontSize: opts.fontSize ?? 13,
    color: opts.color ?? C.muted,
    breakLine: false,
    fit: "shrink",
    valign: "top",
    margin: 0.02,
    paraSpaceAfterPt: 5,
  });
}

function addFrame(slide, img, x, y, w, h, opts = {}) {
  slide.addShape(S.roundRect, {
    x, y, w, h,
    rectRadius: 0.06,
    fill: { color: C.white },
    line: { color: opts.line ?? C.line, width: 0.8 },
  });
  const pad = opts.pad ?? 0.06;
  slide.addImage({ path: img, x: x + pad, y: y + pad, w: w - pad * 2, h: h - pad * 2 });
}

function addCard(slide, title, body, x, y, w, h, color = C.red) {
  slide.addShape(S.roundRect, { x, y, w, h, fill: { color: C.white }, line: { color: C.line, width: 0.8 }, rectRadius: 0.07 });
  slide.addText(title, { x: x + 0.18, y: y + 0.25, w: w - 0.36, h: 0.38, fontFace: "Aptos Display", fontSize: 15, bold: true, color, margin: 0 });
  slide.addText(body, { x: x + 0.18, y: y + 0.8, w: w - 0.36, h: h - 1.0, fontFace: "Aptos", fontSize: 11.2, color: C.muted, fit: "shrink", valign: "top", margin: 0 });
}

function addArchCard(slide, title, body, x, y, w, h) {
  slide.addShape(S.roundRect, { x, y, w, h, fill: { color: C.white }, line: { color: C.line, width: 0.8 }, rectRadius: 0.05 });
  slide.addText(title, { x: x + 0.18, y: y + 0.22, w: w - 0.36, h: 0.24, fontFace: "Aptos Display", fontSize: 12.2, bold: true, color: C.ink, margin: 0 });
  slide.addText(body, { x: x + 0.18, y: y + 0.63, w: w - 0.36, h: h - 0.72, fontFace: "Aptos", fontSize: 8.5, color: C.muted, fit: "shrink", valign: "top", margin: 0 });
}

function addStep(slide, no, title, body, x, y, w, h, color = C.red) {
  slide.addShape(S.roundRect, { x, y, w, h, fill: { color: C.white }, line: { color: C.line, width: 0.7 }, rectRadius: 0.05 });
  slide.addText(no, { x: x + 0.14, y: y + 0.14, w: 0.5, h: 0.28, fontFace: "Aptos Display", fontSize: 16, bold: true, color, margin: 0 });
  slide.addText(title, { x: x + 0.14, y: y + 0.54, w: w - 0.28, h: 0.28, fontFace: "Aptos", fontSize: 11.2, bold: true, color: C.ink, margin: 0 });
  slide.addText(body, { x: x + 0.14, y: y + 0.88, w: w - 0.28, h: h - 1.0, fontFace: "Aptos", fontSize: 8.6, color: C.muted, fit: "shrink", margin: 0 });
}

function addFeature(slide, heading, title, body, x, y, w, h, color = C.red) {
  slide.addShape(S.roundRect, { x, y, w, h, fill: { color: C.white }, line: { color: C.line, width: 0.7 }, rectRadius: 0.05 });
  slide.addText(heading, { x: x + 0.14, y: y + 0.12, w: w - 0.28, h: 0.22, fontFace: "Aptos Display", fontSize: 13.5, bold: true, color, margin: 0 });
  slide.addText(title, { x: x + 0.14, y: y + 0.48, w: w - 0.28, h: 0.2, fontFace: "Aptos", fontSize: 9.5, bold: true, color: C.ink, margin: 0 });
  slide.addText(body, { x: x + 0.14, y: y + 0.72, w: w - 0.28, h: h - 0.82, fontFace: "Aptos", fontSize: 7.6, color: C.muted, fit: "shrink", margin: 0 });
}

function addCode(slide, code, x, y, w, h) {
  slide.addShape(S.roundRect, { x, y, w, h, fill: { color: C.code }, line: { color: C.code }, rectRadius: 0.05 });
  slide.addText(code, { x: x + 0.12, y: y + 0.12, w: w - 0.24, h: h - 0.24, fontFace: "Consolas", fontSize: 9.2, color: "E5E7EB", margin: 0, fit: "shrink" });
}

function addMiniMetric(slide, value, label, x, y, w, color = C.red) {
  slide.addText(value, { x, y, w, h: 0.38, fontFace: "Aptos Display", fontSize: 23, bold: true, color, align: "center", margin: 0 });
  slide.addText(label, { x, y: y + 0.42, w, h: 0.22, fontSize: 8.6, color: C.muted, align: "center", margin: 0 });
}

function addSmallLogo(slide, img, label, x, y, w) {
  slide.addImage({ path: img, x, y, w, h: 0.38 });
  slide.addText(label, { x: x - 0.15, y: y + 0.46, w: w + 0.3, h: 0.18, fontSize: 6.8, bold: true, color: C.muted, align: "center", margin: 0 });
}

function tableCell(text, fill = C.white, color = C.ink, bold = false) {
  return { text, options: { fill: { color: fill }, color, bold, margin: 0.04, valign: "mid" } };
}

// 1. Cover
{
  const slide = pptx.addSlide();
  slide.addImage({ path: A.campusWide, x: 0, y: 0, w: SLIDE_W, h: SLIDE_H });
  slide.addShape(S.rect, { x: 0, y: 0, w: 4.9, h: SLIDE_H, fill: { color: C.redDark, transparency: 3 }, line: { color: C.redDark } });
  slide.addImage({ path: A.logoWhite, x: 0.42, y: 0.36, w: 2.6, h: 0.55 });
  slide.addText("Zaman Sayar", { x: 0.42, y: 1.18, w: 4.0, h: 0.55, fontFace: "Aptos Display", fontSize: 34, bold: true, color: C.white, margin: 0 });
  slide.addText("Bütünleşik Takvim, Görev, Not ve Sorumluluk Yönetimi Uygulamasının Tasarımı ve Gerçekleştirilmesi", {
    x: 0.42, y: 1.95, w: 4.0, h: 1.1, fontFace: "Aptos Display", fontSize: 17, bold: true, color: C.redLight, fit: "shrink", margin: 0,
  });
  slide.addText("Samed Alp Arslan\nYazılım Mühendisliği Bölümü\n220205012@ostimteknik.edu.tr", {
    x: 0.42, y: 4.6, w: 3.8, h: 0.8, fontFace: "Aptos", fontSize: 9.5, color: C.white, margin: 0,
  });
  slide.addText("Bitirme Projesi Sunumu", { x: 7.35, y: 0.45, w: 2.0, h: 0.25, fontSize: 8.8, bold: true, color: C.white, margin: 0 });
  slide.addText("Danışman: Dr. Öğr. Üyesi Ramin Abbaszadi\nOstim Teknik Üniversitesi | Mühendislik Fakültesi\n05.05.2026", {
    x: 7.35, y: 0.82, w: 4.1, h: 0.72, fontSize: 8.2, color: C.white, margin: 0,
  });
}

// 2. Agenda
{
  const slide = slideBase("Sunum Planı", "Sunum akışı", "Problemden tasarıma, gerçek uygulama modüllerinden doğrulamaya kadar projenin tamamı tek hikayede sunulmaktadır.", 2);
  const items = [
    ["01", "Giriş ve problem", "Dağınık görev, not, takvim ve sorumluluk verisinin oluşturduğu operasyonel yük."],
    ["02", "Literatür ve konumlandırma", "Görev yönetimi, OCR, doğal dil sorgulama ve RACI yaklaşımlarının kısa karşılaştırması."],
    ["03", "Yöntem ve mimari", "ASP.NET Core, SQL Server, Python OCR köprüsü ve Node.js tabanlı ZamanChat yapısı."],
    ["04", "Uygulama / demo ekranları", "Ana pano, OCR, ZamanChat, RACI, dinamik tablo, takvim, görev ve not ekranları."],
  ];
  items.forEach((it, idx) => {
    const y = 2.1 + idx * 0.82;
    slide.addText(it[0], { x: 0.75, y, w: 0.45, h: 0.28, fontFace: "Aptos Display", fontSize: 14, bold: true, color: C.red, margin: 0 });
    slide.addText(it[1], { x: 1.35, y: y - 0.02, w: 3.2, h: 0.25, fontSize: 11.5, bold: true, color: C.ink, margin: 0 });
    slide.addText(it[2], { x: 1.35, y: y + 0.3, w: 4.8, h: 0.32, fontSize: 8.4, color: C.muted, fit: "shrink", margin: 0 });
  });
  addFrame(slide, A.dashboard, 7.35, 1.9, 4.7, 2.65);
  addMiniMetric(slide, "8", "ana modül", 7.55, 4.9, 1.2);
  addMiniMetric(slide, "3", "özgün katkı", 9.0, 4.9, 1.2, C.blue);
  addMiniMetric(slide, "0", "sahte ölçüm", 10.45, 4.9, 1.2, C.green);
}

// 3. Motivation
{
  const slide = slideBase("Giriş ve Motivasyon", "Motivasyon: tek panelde günlük iş takibi", "Amaç, kullanıcının görev, takvim, not ve sorumluluk bilgisini farklı araçlar arasında kaybetmeden yönetebilmesidir.", 3);
  slide.addText("Modern küçük ekiplerde iş bilgisi; takvim uygulamalarına, el yazısı notlara, e-posta eklerine, Excel dosyalarına ve mesajlaşma kayıtlarına dağılır.", {
    x: 0.6, y: 2.08, w: 5.4, h: 0.85, fontSize: 15.5, bold: true, color: C.ink, fit: "shrink", margin: 0,
  });
  addBullets(slide, [
    "Dağınıklık görev kaybı ve son tarih ihlali üretir.",
    "Sorumlulukların kimde olduğu geriye dönük izlenemez.",
    "Tekrarlı veri girişi zaman kaybı ve hata riskini artırır.",
    "SQL bilmeyen kullanıcı veriye erişmek için teknik desteğe ihtiyaç duyar.",
  ], 0.62, 3.25, 5.5, 1.35, { fontSize: 10.8 });
  addFrame(slide, A.dashboard, 7.0, 1.85, 5.3, 3.0);
}

// 4. Problem
{
  const slide = slideBase("Problem Tanımı", "Problem: kopuk iş akışı", "Proje, tek bir özelliği değil; görev oluşumundan sorumluluk atamasına ve raporlamaya kadar bütün akışı hedefler.", 4);
  addCard(slide, "1. Veri parçalanması", "Aynı iş; görsel, not, takvim kaydı, tablo ve görev listesi olarak ayrı ayrı tutulabilmektedir.", 0.65, 2.05, 3.75, 3.3);
  addCard(slide, "2. Sorumluluk belirsizliği", "Responsible, Accountable, Consulted ve Informed rolleri çoğu zaman statik dosyalarda kalır.", 4.78, 2.05, 3.75, 3.3);
  addCard(slide, "3. Erişim bariyeri", "Kullanıcı veritabanındaki bilgiyi görmek istediğinde SQL veya raporlama bilgisine ihtiyaç duyabilir.", 8.91, 2.05, 3.75, 3.3);
}

// 5. Literature
{
  const slide = slideBase("Literatür Taraması", "Literatür ve konumlandırma", "Zaman Sayar; görev yönetimi, OCR, doğal dil sorgulama ve RACI alanlarını tek uygulama bağlamında birleştirir.", 5);
  const rows = [
    ["Alan", "Yaygın yaklaşım", "Sınırlılık", "Zaman Sayar konumu"],
    ["Görev yönetimi", "Kanban, takvim, liste ve durum takibi ayrı modüller halinde sunulur.", "Görselden görev üretimi ve RACI entegrasyonu çoğu araçta temel akışın dışında kalır.", "Kanban, takvim, görev atama ve not modülleri aynı veri modeliyle ilişkilendirilir."],
    ["OCR", "Tesseract veya EasyOCR tek başına kullanılır; kalite girdi türüne bağlı değişir.", "Türkçe etiketler, tarih ve kişi alanları için ek kural katmanı gerekir.", "Çift motorlu aday üretimi ve Türkçe etiket eşanlamlılarıyla alan çıkarımı yapılır."],
    ["Doğal dil sorgu", "Text-to-SQL sistemleri kullanıcı talebini sorguya dönüştürmeye odaklanır.", "Yazma yetkisi güvenlik riski oluşturur; şema değişimleri kırılganlık yaratır.", "ZamanChat salt-okunur çalışır, canlı şema keşfi ve profil tespiti kullanır."],
    ["RACI", "RACI rolleri genellikle tablo dokümanı olarak tutulur.", "Statik tablolar günlük iş panosuyla bağ kurmadığında güncelliğini kaybeder.", "RACI kayıtları görev panosu ve özetlerle birlikte operasyonel hale getirilir."],
  ];
  slide.addTable(rows.map((r, i) => r.map((v, j) => tableCell(v, i === 0 ? C.red : C.white, i === 0 ? C.white : C.ink, i === 0 || j === 0))), {
    x: 0.6, y: 1.95, w: 12.15, h: 4.8,
    colW: [1.35, 3.25, 3.5, 4.05],
    fontFace: "Aptos",
    fontSize: 7.4,
    border: { type: "solid", color: C.line, pt: 0.5 },
    valign: "mid",
    fit: "shrink",
  });
}

// 6. Method
{
  const slide = slideBase("Yöntem / Yaklaşım", "Yöntem: modüler ve izlenebilir tasarım", "Uygulama, her modülü bağımsız geliştirmeye izin verirken veriyi ortak SQL Server tabanında tutacak şekilde tasarlanmıştır.", 6);
  addStep(slide, "A", "Bütünleşik modüller", "Ana pano, görev, takvim, not, RACI, OCR, dinamik tablo ve hazır tablo yükleme aynı uygulamada toplanır.", 0.7, 2.0, 2.85, 2.0);
  addStep(slide, "B", "Otomatikleştirilmiş giriş", "OCR modülü görseldeki iş bilgisini atanacak görev kaydına dönüştürür.", 3.85, 2.0, 2.85, 2.0, C.blue);
  addStep(slide, "C", "Doğal dil erişimi", "ZamanChat veritabanını yazmadan, sadece okunabilir sonuçlar üretir.", 7.0, 2.0, 2.85, 2.0, C.green);
  addStep(slide, "D", "Esnek veri modeli", "JSON tabanlı dinamik tablolar farklı alan yapılarını yeniden derleme gerektirmeden saklar.", 10.15, 2.0, 2.85, 2.0, C.amber);
  addFrame(slide, A.board, 1.2, 4.45, 10.95, 1.65);
}

// 7. Architecture
{
  const slide = slideBase("Sistem Mimarisi", "Sistem mimarisi", "ASP.NET Core kullanıcı arayüzünü ve iş akışını yürütür; Python OCR ve Node.js ZamanChat ayrı hizmetler olarak konumlandırılır.", 7);
  slide.addShape(S.roundRect, { x: 1.0, y: 2.0, w: 11.2, h: 0.55, fill: { color: C.red }, line: { color: C.red }, rectRadius: 0.05 });
  slide.addText("Tarayıcı: Razor View, Bootstrap, Chart.js", { x: 1.15, y: 2.16, w: 10.8, h: 0.18, fontSize: 11.5, bold: true, color: C.white, align: "center", margin: 0 });
  addArchCard(slide, "ASP.NET Core 9 MVC", "Kontrolcüler, servisler, oturum ve statik dosyalar", 1.0, 3.05, 2.6, 1.05);
  addArchCard(slide, "ZamanChat Node.js", "Express, Socket.IO, msnodesqlv8, salt-okunur sorgu", 3.9, 3.05, 2.6, 1.05);
  addArchCard(slide, "Entity Framework Core 9", "ApplicationDbContext, migration, LINQ ve ilişkisel model", 6.8, 3.05, 2.6, 1.05);
  addArchCard(slide, "Python OCR köprüsü", "Pillow, Tesseract, EasyOCR ve JSON çıktısı", 9.7, 3.05, 2.6, 1.05);
  slide.addShape(S.roundRect, { x: 1.0, y: 5.05, w: 11.2, h: 0.58, fill: { color: C.ink }, line: { color: C.ink }, rectRadius: 0.05 });
  slide.addText("Microsoft SQL Server: görev, takvim, not, RACI, dinamik tablo ve OCR günlükleri", { x: 1.2, y: 5.23, w: 10.8, h: 0.18, fontSize: 11.3, bold: true, color: C.white, align: "center", margin: 0 });
  slide.addText("OCR çıktısı JSON olarak .NET tarafına döner. ZamanChat veritabanını canlı şema keşfiyle okur. Identity tabloları kullanıcı/oturum yönetimini taşır.", {
    x: 1.1, y: 6.1, w: 11.0, h: 0.38, fontSize: 9.6, color: C.muted, align: "center", fit: "shrink", margin: 0,
  });
}

// 8. Technologies
{
  const slide = slideBase("Kullanılan Teknolojiler", "Kullanılan teknolojiler", "Açık kaynak ve yerel çalıştırılabilir bileşenlerle, küçük ekipler için düşük maliyetli bir mimari hedeflendi.", 8);
  const logoX = [0.9, 2.3, 3.7, 5.1, 6.5, 7.9, 9.3, 10.7];
  [
    [A.logos.dotnet, ".NET 9"],
    [A.logos.sql, "SQL Server"],
    [A.logos.python, "Python"],
    [A.logos.node, "Node.js"],
    [A.logos.ocr, "OCR"],
    [A.logos.socket, "Socket.IO"],
    [A.logos.chart, "Chart.js"],
    [A.logos.epplus, "EPPlus"],
  ].forEach(([img, label], i) => addSmallLogo(slide, img, label, logoX[i], 1.92, 0.65));
  const rows = [
    ["Katman", "Teknoloji", "Kullanım amacı"],
    ["Sunum", "ASP.NET Core MVC, Razor, Bootstrap", "Sayfa akışı, formlar, ana pano ve demo ekranları"],
    ["Veri", "EF Core 9, SQL Server, Identity", "Kalıcı model, migration, kullanıcı/oturum altyapısı"],
    ["OCR", "Python, Pillow, Tesseract, EasyOCR", "Görsel ön işleme, çoklu motor denemesi, JSON görev çıktısı"],
    ["Sohbet", "Node.js, Express, Socket.IO, msnodesqlv8", "Salt-okunur doğal dil sorgu ve canlı şema keşfi"],
    ["Aktarım", "EPPlus, CSV/Excel, Newtonsoft.Json", "Hazır tablo yükleme, dinamik tablo ve JSON veri alanları"],
  ];
  slide.addTable(rows.map((r, i) => r.map((v, j) => tableCell(v, i === 0 ? C.red : C.white, i === 0 ? C.white : C.ink, i === 0 || j === 0))), {
    x: 0.75, y: 3.1, w: 11.85, h: 3.25,
    colW: [1.4, 4.35, 6.1],
    fontFace: "Aptos",
    fontSize: 8.2,
    border: { type: "solid", color: C.line, pt: 0.5 },
    fit: "shrink",
  });
}

// 9. OCR
{
  const slide = slideBase("Uygulama / OCR Modülü", "OCR ile görselden görev üretimi", "Kullanıcı bir görev görseli yükler; sistem metni okur, tarih/kişi/içerik alanlarını çıkarır ve veritabanına aktarılabilir görev nesnesi oluşturur.", 9);
  addFrame(slide, A.ocr, 0.65, 1.92, 6.2, 3.45);
  addStep(slide, "1", "Ön işleme", "RGB, gri tonlama, keskinleştirme ve ikilileştirme varyantları oluşturulur.", 7.2, 1.95, 2.5, 1.25);
  addStep(slide, "2", "Motor denemesi", "Tesseract ve EasyOCR aday metinleri üretir.", 10.0, 1.95, 2.5, 1.25, C.blue);
  addStep(slide, "3", "Skorlama", "Etiket, Türkçe karakter, tarih ve içerik kalitesi birlikte değerlendirilir.", 7.2, 3.45, 2.5, 1.25, C.green);
  addStep(slide, "4", "JSON çıktı", "TaskContent, AssignedTo, AssignedBy ve TaskDueDate alanları döner.", 10.0, 3.45, 2.5, 1.25, C.amber);
  addCode(slide, "score = fieldQuality + textQuality * 0.20 + confidence * 15\nreturn { TaskContent, AssignedTo, AssignedBy, TaskDueDate }", 7.2, 5.05, 5.3, 0.88);
}

// 10. ZamanChat
{
  const slide = slideBase("Uygulama / ZamanChat", "ZamanChat: salt-okunur doğal dil erişimi", "Amaç, kullanıcının SQL bilmeden görev, takvim, not ve tablo verisini sorgulayabilmesidir; yazma niyetli istekler reddedilir.", 10);
  addBullets(slide, [
    "Express + Socket.IO üzerinde ayrı bir servis olarak çalışır.",
    "MSSQL şemasını INFORMATION_SCHEMA üzerinden canlı keşfeder.",
    "Türkçe modül adlarından profil tespiti yapar: Takvim, Not, RACI, Dinamik Tablo vb.",
    "Üç okuma modu sunar: özetle, yorumla, bütün bilgilerini yaz.",
    "INSERT, UPDATE, DELETE, DROP gibi yazma niyetlerini engeller.",
  ], 0.68, 2.05, 6.0, 2.05, { fontSize: 11.2 });
  addCode(slide, "if (isWriteLike(userText)) {\n  return readOnlyRefusal();\n}", 0.68, 4.48, 6.0, 0.8);
  addFrame(slide, A.chatbot, 7.35, 1.9, 4.85, 4.25);
}

// 11. RACI
{
  const slide = slideBase("Uygulama / Sorumluluk Yönetimi", "RACI ile sorumluluk yönetimi", "Her görevde sorumluluk rolünün açık biçimde tutulması, ekip içi hesap verebilirliği ve izlenebilirliği artırır.", 11);
  addFrame(slide, A.raci, 0.65, 1.9, 8.2, 4.55);
  const roles = [
    ["R", "Responsible: işi yapan / yürüten kişi"],
    ["A", "Accountable: sonuçtan nihai sorumlu kişi"],
    ["C", "Consulted: görüşü alınan kişi"],
    ["I", "Informed: bilgilendirilen kişi"],
  ];
  roles.forEach(([r, desc], idx) => {
    const y = 2.1 + idx * 0.86;
    slide.addShape(S.roundRect, { x: 9.3, y, w: 0.65, h: 0.5, fill: { color: C.red }, line: { color: C.red }, rectRadius: 0.05 });
    slide.addText(r, { x: 9.48, y: y + 0.12, w: 0.25, h: 0.18, fontSize: 13, bold: true, color: C.white, margin: 0 });
    slide.addText(desc, { x: 10.12, y: y + 0.08, w: 2.25, h: 0.35, fontSize: 9.4, color: C.ink, fit: "shrink", margin: 0 });
  });
  slide.addText("Bu yaklaşım RACI'yi rapor için hazırlanmış bir doküman değil, günlük görev yönetiminin parçası haline getirir.", {
    x: 9.3, y: 5.75, w: 3.0, h: 0.48, fontSize: 10.3, bold: true, color: C.ink, fit: "shrink", margin: 0,
  });
}

// 12. Dynamic tables
{
  const slide = slideBase("Uygulama / Dinamik Veri", "Dinamik tablo ve hazır veri yükleme", "Kullanıcı, önceden sabitlenmiş alanlarla sınırlı kalmadan farklı veri tiplerini sisteme alabilir ve düzenleyebilir.", 12);
  addFrame(slide, A.dynamicTable, 0.65, 1.9, 5.85, 3.3);
  addFrame(slide, A.uploadTable, 6.85, 1.9, 5.85, 3.3);
  addFeature(slide, "JSON", "Şemasız satır yapısı", "Farklı kolonlar tek modelde saklanabilir.", 1.0, 5.55, 3.35, 0.85, C.green);
  addFeature(slide, "EPPlus", "Excel içe/dışa aktarımı", "Çalışma kitapları uygulama verisine dönüştürülür.", 4.95, 5.55, 3.35, 0.85, C.blue);
  addFeature(slide, "CSV", "Pratik veri aktarımı", "Küçük ekiplerde yaygın dosya formatı desteklenir.", 8.9, 5.55, 3.35, 0.85, C.amber);
}

// 13. Calendar/task/note
{
  const slide = slideBase("Uygulama / Çekirdek Modüller", "Takvim, görev ve not akışı", "Sistem, kullanıcının yapılacak işlerini hem tarih hem durum hem de bağlamsal not düzeyinde izlemesini sağlar.", 13);
  addFrame(slide, A.calendar, 0.65, 1.9, 6.5, 3.65);
  addFrame(slide, A.task, 7.45, 1.9, 4.95, 1.75);
  addFrame(slide, A.note, 7.45, 3.9, 4.95, 1.65);
  addBullets(slide, [
    "Görev oluşturulur veya OCR ile çıkarılır.",
    "Takvimde tarihsel bağlama yerleştirilir.",
    "Notlarla karar ve açıklama izi korunur.",
    "Durum ve sorumluluk bilgisi panoda izlenir.",
  ], 0.75, 5.9, 11.7, 0.65, { fontSize: 9.8 });
}

// 14. Validation
{
  const slide = slideBase("Doğrulama ve Bulgular", "Doğrulama ve bulgular", "Temsilî OCR yüzdeleri kullanılmadı; ölçülmemiş performans değeri slaytlara eklenmedi.", 14);
  const rows = [
    ["Kontrol", "Komut / kapsam", "Sonuç"],
    [".NET derleme", "dotnet build CRM_9/CRM_9.sln --no-restore", "Başarılı: 0 hata, 0 uyarı"],
    ["Python OCR betiği", "python -m py_compile ocr_to_task.py", "Başarılı: sözdizimi hatası yok"],
    ["Node.js ZamanChat", "node --check NodeBot/server.js", "Başarılı: sözdizimi hatası yok"],
    ["OCR doğruluğu", "Etiketli test seti gerektirir", "Ölçülmemiş yüzde verilmedi; gelecek çalışma olarak bırakıldı"],
  ];
  slide.addTable(rows.map((r, i) => r.map((v, j) => tableCell(v, i === 0 ? C.red : C.white, i === 0 ? C.white : C.ink, i === 0 || j === 0))), {
    x: 0.75, y: 2.0, w: 8.2, h: 3.45,
    colW: [1.65, 3.65, 2.9],
    fontFace: "Aptos",
    fontSize: 8.3,
    border: { type: "solid", color: C.line, pt: 0.5 },
    fit: "shrink",
  });
  addMiniMetric(slide, "0", "build hatası", 9.55, 2.15, 1.55, C.green);
  addMiniMetric(slide, "0", "sözdizimi hatası", 9.55, 3.05, 1.55, C.green);
  slide.addText("Bulguların güvenilirliği için slaytlarda yalnızca doğrulanmış çıktılar kullanıldı.", {
    x: 9.25, y: 4.05, w: 3.0, h: 0.5, fontSize: 12, bold: true, color: C.ink, fit: "shrink", margin: 0,
  });
  slide.addText("OCR başarımı için önerilen sonraki adım: en az 30 etiketli görselden oluşan küçük bir test setiyle alan bazlı doğruluk ölçümü yapmak.", {
    x: 9.25, y: 4.75, w: 3.2, h: 0.7, fontSize: 9, color: C.muted, fit: "shrink", margin: 0,
  });
}

// 15. Result
{
  const slide = slideBase("Sonuç ve Gelecek Çalışmalar", "Sonuç ve gelecek çalışmalar", "Zaman Sayar'ın katkısı, modülleri yan yana koymaktan çok veri girişinden sorgulamaya kadar akışı birbirine bağlamasıdır.", 15);
  slide.addText("Öne çıkan katkılar", { x: 0.7, y: 2.0, w: 4.5, h: 0.25, fontSize: 13.2, bold: true, color: C.red, margin: 0 });
  addBullets(slide, [
    "Takvim, görev, not, sorumluluk ve tablo yönetimi tek panelde birleştirildi.",
    "OCR ile görselden görev oluşturma iş akışı tasarlandı ve servis katmanına bağlandı.",
    "ZamanChat ile SQL bilmeden, salt-okunur veri sorgulama yaklaşımı geliştirildi.",
    "RACI matrisi operasyonel görev yönetimi nesnesi haline getirildi.",
  ], 0.72, 2.42, 5.7, 1.55, { fontSize: 9.6 });
  slide.addText("Gelecek çalışmalar", { x: 0.7, y: 4.35, w: 4.5, h: 0.25, fontSize: 13.2, bold: true, color: C.red, margin: 0 });
  addBullets(slide, [
    "OCR motor bağımlılıklarının kurulum paketine dahil edilmesi.",
    "Etiketli görsel test setiyle alan bazlı doğruluk ölçümü.",
    "ZamanChat için daha güçlü niyet sınıflandırma ve kullanıcı yetki katmanı.",
    "RACI değişiklik geçmişi ve çok kullanıcılı bildirim akışları.",
  ], 0.72, 4.78, 5.7, 1.42, { fontSize: 9.6 });
  addFrame(slide, A.stats, 7.15, 2.0, 5.1, 3.7);
}

// 16. Closing
{
  const slide = pptx.addSlide();
  slide.addImage({ path: A.campusRight, x: 0, y: 0, w: SLIDE_W, h: SLIDE_H });
  slide.addShape(S.rect, { x: 0, y: 0, w: SLIDE_W, h: SLIDE_H, fill: { color: C.redDark, transparency: 8 }, line: { color: C.redDark } });
  slide.addImage({ path: A.logoWhite, x: 0.55, y: 0.45, w: 2.6, h: 0.55 });
  slide.addText("Dinlediğiniz için teşekkürler", { x: 4.9, y: 3.1, w: 6.5, h: 0.65, fontFace: "Aptos Display", fontSize: 32, bold: true, color: C.white, margin: 0 });
  slide.addText("Soru?", { x: 4.9, y: 4.0, w: 3.0, h: 0.55, fontFace: "Aptos Display", fontSize: 31, bold: true, color: C.redLight, margin: 0 });
  slide.addText("Samed Alp Arslan | 220205012@ostimteknik.edu.tr", { x: 4.92, y: 4.85, w: 4.8, h: 0.25, fontSize: 9, color: C.white, margin: 0 });
  slide.addText("Danışman: Dr. Öğr. Üyesi Ramin Abbaszadi", { x: 0.55, y: 6.82, w: 4.5, h: 0.25, fontSize: 9.2, color: C.redLight, margin: 0 });
}

fs.mkdirSync(path.dirname(outPath), { recursive: true });
await pptx.writeFile({ fileName: outPath });
fs.copyFileSync(outPath, finalPath);
console.log(JSON.stringify({ outPath, finalPath, slides: pptx._slides.length }, null, 2));
