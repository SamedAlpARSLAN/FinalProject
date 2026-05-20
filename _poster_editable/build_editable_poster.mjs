import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const require = createRequire(import.meta.url);
const pptxgen = require("pptxgenjs");
const sharp = require("sharp");

const root = path.resolve(".");
const workspace = path.join(root, "_poster_editable");
const outPath = path.join(workspace, "output", "Zaman_Sayar_Sablon_Uyumlu_Gorsel_Poster_Duzenlenebilir.pptx");
const finalPath = path.join(root, "Zaman_Sayar_Sablon_Uyumlu_Gorsel_Poster_Duzenlenebilir.pptx");

function key(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{Letter}\p{Number}.]+/gu, "")
    .toLocaleLowerCase("tr-TR");
}

const rootEntries = fs.readdirSync(root, { withFileTypes: true });
const rootFiles = rootEntries.filter((item) => item.isFile()).map((item) => item.name);
const rootDirs = rootEntries.filter((item) => item.isDirectory()).map((item) => item.name);

function asset(...parts) {
  return path.join(root, ...parts);
}

function assetByKey(partialKey) {
  const wanted = key(partialKey);
  const found = rootFiles.find((name) => key(name).includes(wanted));
  if (!found) throw new Error(`Asset bulunamadı: ${partialKey}`);
  return asset(found);
}

function dirByKey(partialKey) {
  const wanted = key(partialKey);
  const found = rootDirs.find((name) => key(name).includes(wanted));
  if (!found) throw new Error(`Klasör bulunamadı: ${partialKey}`);
  return asset(found);
}

const logoDir = dirByKey("Ostim Teknik Üniversitesi Mühendislik Fakülte Bitirme Proje Şablonu");

const A = {
  logo: path.join(logoDir, "Figures", "Logo", "ostim_logo.png"),
  studentPhoto: assetByKey("SamedAlpArslanFoto"),
  advisorPhoto: assetByKey("Ramin Abbaszadi"),
  screens: [
    ["Ana Sayfa", assetByKey("ANASAYFA1")],
    ["Görev Listesi", assetByKey("GOREVLISTESI1")],
    ["Yeni Görev", assetByKey("YeniGörevOluştur")],
    ["Görev Detay", assetByKey("GorevGorevler")],
    ["Takvim", assetByKey("Takvim.png")],
    ["Notlar", assetByKey("Not.png")],
    ["OCR ile Görev", assetByKey("OCRAnaekran")],
    ["RACI Matrisi", assetByKey("RACI.png")],
    ["Dinamik Tablo", assetByKey("DinamikTablo")],
    ["Hazır Tablo", assetByKey("HazirTabloYukle1")],
    ["İstatistik", assetByKey("İstatistik")],
    ["ZamanChat", assetByKey("Chatbot")],
  ],
  logos: [
    ["ASP.NET Core", asset("TechnologyLogos", "dotnet.png")],
    ["EF Core", asset("TechnologyLogos", "entity-framework.png")],
    ["SQL Server", asset("TechnologyLogos", "sql-server.png")],
    ["Python", asset("TechnologyLogos", "python.png")],
    ["OCR", asset("TechnologyLogos", "ocr.png")],
    ["Node.js", asset("TechnologyLogos", "nodejs.png")],
    ["Socket.IO", asset("TechnologyLogos", "socketio.png")],
    ["JavaScript", asset("TechnologyLogos", "javascript.png")],
    ["Chart.js", asset("TechnologyLogos", "chartjs.png")],
    ["EPPlus", asset("TechnologyLogos", "epplus.png")],
    ["MediaRecorder", asset("TechnologyLogos", "mediarecorder.png")],
    ["LocalStorage", asset("TechnologyLogos", "localstorage.png")],
  ],
};

const imageMeta = new Map();
async function loadImageMeta(file) {
  if (!fs.existsSync(file)) throw new Error(`Görsel bulunamadı: ${file}`);
  if (!imageMeta.has(file)) {
    const metadata = await sharp(file).metadata();
    imageMeta.set(file, { width: metadata.width ?? 1, height: metadata.height ?? 1 });
  }
}

function fitBox(file, x, y, w, h, pad = 0) {
  const meta = imageMeta.get(file);
  const boxX = x + pad;
  const boxY = y + pad;
  const boxW = w - pad * 2;
  const boxH = h - pad * 2;
  const imageRatio = meta.width / meta.height;
  const boxRatio = boxW / boxH;
  if (imageRatio > boxRatio) {
    const ih = boxW / imageRatio;
    return { x: boxX, y: boxY + (boxH - ih) / 2, w: boxW, h: ih };
  }
  const iw = boxH * imageRatio;
  return { x: boxX + (boxW - iw) / 2, y: boxY, w: iw, h: boxH };
}

await Promise.all([
  A.logo,
  A.studentPhoto,
  A.advisorPhoto,
  ...A.screens.map(([, file]) => file),
  ...A.logos.map(([, file]) => file),
].map(loadImageMeta));

const pptx = new pptxgen();
pptx.defineLayout({ name: "POSTER_VERTICAL", width: 27.55, height: 39.37 });
pptx.layout = "POSTER_VERTICAL";
pptx.author = "Samed Alp Arslan";
pptx.company = "Ostim Teknik Üniversitesi";
pptx.subject = "Zaman Sayar düzenlenebilir akademik poster";
pptx.title = "Zaman Sayar";
pptx.lang = "tr-TR";
pptx.theme = {
  headFontFace: "Aptos Display",
  bodyFontFace: "Aptos",
  lang: "tr-TR",
};
pptx.margin = 0;

const S = pptx.ShapeType;
const W = 27.55;
const H = 39.37;

const C = {
  red: "B01E45",
  redDark: "7D1431",
  redSoft: "F8DDE7",
  teal: "11A6B8",
  tealDark: "0C7287",
  sky: "E9FBFF",
  panel: "FFFFFF",
  panelBlue: "F4FDFF",
  ink: "172033",
  muted: "4C5C68",
  line: "B7D7DE",
  lineSoft: "D8EBEF",
  green: "117C68",
  amber: "B97916",
  blue: "1D5E9C",
  dark: "1E2B3A",
  code: "111827",
  white: "FFFFFF",
};

function addText(slide, text, x, y, w, h, opts = {}) {
  slide.addText(text, {
    x, y, w, h,
    fontFace: opts.fontFace ?? "Aptos",
    fontSize: opts.fontSize ?? 10,
    color: opts.color ?? C.ink,
    bold: opts.bold ?? false,
    italic: opts.italic ?? false,
    align: opts.align ?? "left",
    valign: opts.valign ?? "top",
    margin: opts.margin ?? 0.04,
    fit: opts.fit ?? "shrink",
    breakLine: false,
    paraSpaceAfterPt: opts.paraSpaceAfterPt ?? 2,
    rotate: opts.rotate,
  });
}

function rect(slide, x, y, w, h, fill, line = fill, opts = {}) {
  slide.addShape(opts.shape ?? S.roundRect, {
    x, y, w, h,
    fill: { color: fill, transparency: opts.transparency ?? 0 },
    line: { color: line, width: opts.lineWidth ?? 0.8, transparency: opts.lineTransparency ?? 0 },
    rectRadius: opts.radius ?? 0.08,
  });
}

function line(slide, x1, y1, x2, y2, color = C.red, width = 1.2, arrow = false) {
  slide.addShape(S.line, {
    x: x1,
    y: y1,
    w: x2 - x1,
    h: y2 - y1,
    line: { color, width, endArrowType: arrow ? "triangle" : undefined },
  });
}

function addContainedImage(slide, file, x, y, w, h, pad = 0) {
  slide.addImage({ path: file, ...fitBox(file, x, y, w, h, pad) });
}

function panel(slide, title, x, y, w, h, opts = {}) {
  rect(slide, x, y, w, h, opts.fill ?? C.panel, opts.line ?? C.line, { radius: 0.12, lineWidth: 0.9 });
  const headerH = opts.headerH ?? 0.58;
  rect(slide, x, y, w, headerH, opts.headerFill ?? C.red, opts.headerFill ?? C.red, { radius: 0.12, lineWidth: 0.1 });
  addText(slide, title, x + 0.22, y + 0.14, w - 0.44, headerH - 0.12, {
    fontFace: "Aptos Display",
    fontSize: opts.headerSize ?? 13.2,
    bold: true,
    color: C.white,
    align: "center",
    valign: "mid",
    margin: 0,
  });
  return { x: x + 0.25, y: y + headerH + 0.24, w: w - 0.5, h: h - headerH - 0.42 };
}

function bulletList(slide, items, x, y, w, h, opts = {}) {
  addText(slide, items.map((item) => `• ${item}`).join("\n"), x, y, w, h, {
    fontSize: opts.fontSize ?? 10.2,
    color: opts.color ?? C.muted,
    paraSpaceAfterPt: opts.paraSpaceAfterPt ?? 4,
    margin: 0,
  });
}

function smallLabel(slide, text, x, y, w, h, color = C.red) {
  rect(slide, x, y, w, h, "FFFFFF", color, { radius: 0.08, lineWidth: 0.85 });
  addText(slide, text, x + 0.08, y + 0.07, w - 0.16, h - 0.06, {
    fontSize: 7.9,
    bold: true,
    color,
    align: "center",
    valign: "mid",
    margin: 0,
  });
}

function contribution(slide, no, title, body, x, y, w, h, color) {
  rect(slide, x, y, w, h, "FFFFFF", C.lineSoft, { radius: 0.08, lineWidth: 0.7 });
  addText(slide, no, x + 0.18, y + 0.16, 0.42, 0.34, {
    fontFace: "Aptos Display",
    fontSize: 16,
    bold: true,
    color,
    margin: 0,
  });
  addText(slide, title, x + 0.72, y + 0.18, w - 0.9, 0.26, {
    fontSize: 9.8,
    bold: true,
    color: C.ink,
    margin: 0,
  });
  addText(slide, body, x + 0.18, y + 0.62, w - 0.36, h - 0.72, {
    fontSize: 7.8,
    color: C.muted,
    margin: 0,
  });
}

function flowStep(slide, no, title, body, x, y, w, h, color = C.red) {
  rect(slide, x, y, w, h, "FFFFFF", C.lineSoft, { radius: 0.08, lineWidth: 0.7 });
  rect(slide, x + 0.13, y + 0.13, 0.48, 0.48, color, color, { shape: S.ellipse, lineWidth: 0.1 });
  addText(slide, no, x + 0.13, y + 0.22, 0.48, 0.2, {
    fontSize: 9.5,
    bold: true,
    color: C.white,
    align: "center",
    valign: "mid",
    margin: 0,
  });
  addText(slide, title, x + 0.74, y + 0.14, w - 0.9, 0.24, {
    fontSize: 8.9,
    bold: true,
    color: C.ink,
    margin: 0,
  });
  addText(slide, body, x + 0.74, y + 0.46, w - 0.88, h - 0.52, {
    fontSize: 7.2,
    color: C.muted,
    margin: 0,
  });
}

function archBox(slide, title, body, x, y, w, h, fill, border = C.line) {
  rect(slide, x, y, w, h, fill, border, { radius: 0.08, lineWidth: 0.85 });
  addText(slide, title, x + 0.16, y + 0.14, w - 0.32, 0.28, {
    fontSize: 9.6,
    bold: true,
    color: C.ink,
    align: "center",
    valign: "mid",
    margin: 0,
  });
  addText(slide, body, x + 0.18, y + 0.52, w - 0.36, h - 0.58, {
    fontSize: 7.1,
    color: C.muted,
    align: "center",
    margin: 0,
  });
}

function techTile(slide, label, file, x, y, w, h) {
  rect(slide, x, y, w, h, "FFFFFF", C.lineSoft, { radius: 0.08, lineWidth: 0.7 });
  addContainedImage(slide, file, x + 0.1, y + 0.13, w - 0.2, 0.55, 0.02);
  addText(slide, label, x + 0.06, y + 0.78, w - 0.12, 0.25, {
    fontSize: 6.8,
    bold: true,
    color: C.muted,
    align: "center",
    margin: 0,
  });
}

function screenThumb(slide, label, file, x, y, w, h) {
  rect(slide, x, y, w, h, "FFFFFF", C.lineSoft, { radius: 0.08, lineWidth: 0.7 });
  rect(slide, x + 0.08, y + 0.08, w - 0.16, h - 0.48, "F8FBFC", "E6EEF1", { radius: 0.05, lineWidth: 0.3 });
  addContainedImage(slide, file, x + 0.1, y + 0.1, w - 0.2, h - 0.52, 0);
  addText(slide, label, x + 0.1, y + h - 0.34, w - 0.2, 0.22, {
    fontSize: 7.1,
    bold: true,
    color: C.ink,
    align: "center",
    valign: "mid",
    margin: 0,
  });
}

function moduleNode(slide, text, x, y, w, h, fill = "FFFFFF", color = C.red, fontSize = 7.1) {
  rect(slide, x, y, w, h, fill, color, { radius: 0.1, lineWidth: 0.85 });
  addText(slide, text, x + 0.08, y + 0.08, w - 0.16, h - 0.12, {
    fontSize,
    bold: true,
    color: C.ink,
    align: "center",
    valign: "mid",
    margin: 0,
  });
}

const slide = pptx.addSlide();
slide.background = { color: C.sky };

// Editable background and poster frame.
rect(slide, 0, 0, W, H, "0B8EA9", "0B8EA9", { shape: S.rect, lineWidth: 0 });
rect(slide, 0, 0, 0.42, H, "6F2B88", "6F2B88", { shape: S.rect, lineWidth: 0, transparency: 6 });
rect(slide, W - 0.42, 0, 0.42, H, "00A3C7", "00A3C7", { shape: S.rect, lineWidth: 0, transparency: 5 });
rect(slide, 0.52, 0.52, W - 1.04, H - 1.04, C.sky, C.white, { shape: S.rect, lineWidth: 1.1 });

// Header.
addContainedImage(slide, A.logo, 0.95, 0.78, 2.1, 1.55, 0.03);
addText(slide, "OSTİM TEKNİK ÜNİVERSİTESİ", 3.15, 0.78, 17.7, 0.36, {
  fontFace: "Aptos Display",
  fontSize: 16.8,
  bold: true,
  color: C.ink,
  align: "center",
  margin: 0,
});
addText(slide, "MÜHENDİSLİK FAKÜLTESİ", 3.15, 1.25, 17.7, 0.3, {
  fontSize: 12.7,
  bold: true,
  color: C.muted,
  align: "center",
  margin: 0,
});
addText(slide, "YAZILIM MÜHENDİSLİĞİ BÖLÜMÜ", 3.15, 1.65, 17.7, 0.3, {
  fontSize: 11.4,
  bold: true,
  color: C.tealDark,
  align: "center",
  margin: 0,
});
smallLabel(slide, "Bitirme Projesi Posteri", 22.25, 0.86, 4.25, 0.48, C.red);
addText(slide, "2025-2026", 23.15, 1.48, 2.45, 0.25, {
  fontSize: 10.2,
  bold: true,
  color: C.muted,
  align: "center",
  margin: 0,
});

rect(slide, 0.88, 2.72, 25.8, 1.16, C.red, C.red, { radius: 0.06, lineWidth: 0 });
addText(slide, "Zaman Sayar: Bütünleşik Takvim, Görev, Not, RACI ve OCR Destekli Planlama Sistemi", 1.25, 2.98, 25.05, 0.55, {
  fontFace: "Aptos Display",
  fontSize: 20.6,
  bold: true,
  color: C.white,
  align: "center",
  valign: "mid",
  margin: 0,
});

rect(slide, 0.88, 4.22, 25.8, 2.26, "F8FDFF", C.red, { radius: 0.1, lineWidth: 1.1 });
addContainedImage(slide, A.studentPhoto, 1.12, 4.48, 1.45, 1.65, 0);
addText(slide, "Hazırlayan", 2.78, 4.44, 4.6, 0.22, {
  fontSize: 8.2,
  bold: true,
  color: C.red,
  margin: 0,
});
addText(slide, "Samed Alp Arslan", 2.78, 4.78, 5.9, 0.35, {
  fontFace: "Aptos Display",
  fontSize: 14.8,
  bold: true,
  color: C.ink,
  margin: 0,
});
addText(slide, "Öğrenci No: 220205012\nE-posta: 220205012@ostimteknik.edu.tr", 2.8, 5.24, 6.6, 0.55, {
  fontSize: 9.3,
  color: C.muted,
  margin: 0,
});
line(slide, 13.78, 4.48, 13.78, 6.14, C.line, 1.0, false);
addContainedImage(slide, A.advisorPhoto, 24.92, 4.48, 1.42, 1.62, 0);
addText(slide, "Danışman", 15.1, 4.44, 5.2, 0.22, {
  fontSize: 8.2,
  bold: true,
  color: C.red,
  align: "right",
  margin: 0,
});
addText(slide, "Dr. Öğr. Üyesi Ramin Abbaszadi", 14.2, 4.78, 10.2, 0.35, {
  fontFace: "Aptos Display",
  fontSize: 14.2,
  bold: true,
  color: C.ink,
  align: "right",
  margin: 0,
});
addText(slide, "Ostim Teknik Üniversitesi\nMühendislik Fakültesi", 16.3, 5.24, 8.1, 0.55, {
  fontSize: 9.2,
  color: C.muted,
  align: "right",
  margin: 0,
});

const leftX = 0.82;
const leftW = 7.75;
const centerX = 8.85;
const centerW = 9.72;
const rightX = 18.86;
const rightW = 7.86;
const topY = 7.08;

// Left column: purpose.
{
  const c = panel(slide, "PROJE AMACI", leftX, topY, leftW, 5.95);
  addText(slide, "Zaman Sayar, takvim, görev, not, tablo ve sorumluluk takibi gibi günlük planlama işlemlerini tek bir web uygulamasında birleştirmek için geliştirilmiştir.", c.x, c.y, c.w, 1.0, {
    fontSize: 9.7,
    color: C.ink,
    margin: 0,
  });
  bulletList(slide, [
    "Dağınık araç kullanımını azaltmak",
    "Görsel, metin ve tablo verisini göreve dönüştürmek",
    "Bireysel ve ekip sorumluluklarını aynı veri modeliyle izlemek",
    "Kullanıcının geçmiş verisine doğal dil ile erişmesini sağlamak",
  ], c.x, c.y + 1.28, c.w, 2.05, { fontSize: 8.55 });
  rect(slide, c.x, c.y + 3.62, c.w, 1.14, "F7FCFF", C.lineSoft, { radius: 0.08, lineWidth: 0.6 });
  addText(slide, "Araştırma odağı", c.x + 0.18, c.y + 3.78, 2.1, 0.22, {
    fontSize: 8.5,
    bold: true,
    color: C.red,
    margin: 0,
  });
  addText(slide, "Klasik yapılacaklar listesinin ötesinde; OCR, RACI, şemasız tablolar ve ZamanChat ile genişleyen bütünleşik bir planlama deneyimi.", c.x + 0.18, c.y + 4.08, c.w - 0.36, 0.44, {
    fontSize: 7.7,
    color: C.muted,
    margin: 0,
  });
}

// Left column: contributions.
{
  const c = panel(slide, "TEMEL KATKILAR", leftX, 13.35, leftW, 6.3);
  contribution(slide, "1", "OCR ile görev çıkarımı", "Tesseract ve EasyOCR çıktıları karşılaştırılır; Türkçe etiket eş anlamlılarıyla görev içeriği, sorumlu kişi ve teslim tarihi ayrıştırılır.", c.x, c.y, c.w, 1.22, C.red);
  contribution(slide, "2", "ZamanChat", "Node.js + Socket.IO tabanlı salt-okunur sohbet servisi, SQL şemasını keşfederek kullanıcının doğal dil sorgularını özet/yorum/tam bilgi modlarında yanıtlar.", c.x, c.y + 1.38, c.w, 1.34, C.blue);
  contribution(slide, "3", "Dinamik veri ve RACI", "JSON tabanlı dinamik tablolar ile RACI matrisi aynı yönetim panelinde kullanılır; görev, kişi ve rol ilişkileri görünür hale gelir.", c.x, c.y + 2.9, c.w, 1.22, C.green);
  contribution(slide, "4", "Tek panel yaklaşımı", "Takvim, not, görev listesi, dosya yükleme, istatistik ve sorumluluk yönetimi tek uygulama akışında toplanır.", c.x, c.y + 4.28, c.w, 1.0, C.amber);
}

// Left column: flow.
{
  const c = panel(slide, "SİSTEM AKIŞI", leftX, 19.95, leftW, 8.35);
  const stepW = c.w;
  const y0 = c.y;
  flowStep(slide, "1", "Veri girişi", "Kullanıcı görev, not, takvim kaydı, OCR görseli veya tablo dosyası ekler.", c.x, y0, stepW, 0.98, C.red);
  flowStep(slide, "2", "İşleme", "Controller ve servis katmanı doğrulama, OCR, JSON ayrıştırma ve rol eşleştirme yapar.", c.x, y0 + 1.35, stepW, 1.05, C.blue);
  flowStep(slide, "3", "Kalıcı kayıt", "Entity Framework Core üzerinden SQL Server tablolarına yazılır; OCR için log tutulur.", c.x, y0 + 2.78, stepW, 1.03, C.green);
  flowStep(slide, "4", "Planlama", "Takvim, görev listesi, RACI panosu ve dinamik tablo ekranları aynı veriyi işlenebilir hale getirir.", c.x, y0 + 4.18, stepW, 1.06, C.amber);
  flowStep(slide, "5", "Geri bildirim", "İstatistikler, ZamanChat ve günlük plan panosu kullanıcının karar almasını destekler.", c.x, y0 + 5.62, stepW, 1.02, C.redDark);
  [1.16, 2.58, 3.98, 5.42].forEach((dy) => line(slide, c.x + c.w / 2, y0 + dy, c.x + c.w / 2, y0 + dy + 0.18, C.red, 1.2, true));
}

// Left column: result.
{
  const c = panel(slide, "SONUÇ", leftX, 28.58, leftW, 5.08);
  addText(slide, "Geliştirilen uygulama, bireysel planlama ile ekip sorumluluk takibini aynı sistem içinde birleştiren çalışır durumdaki bir prototiptir.", c.x, c.y, c.w, 0.78, {
    fontSize: 9.0,
    bold: true,
    color: C.ink,
    margin: 0,
  });
  bulletList(slide, [
    ".NET çözümü derlendi: 0 uyarı, 0 hata",
    "Python OCR betiği sözdizimi açısından doğrulandı",
    "NodeBot sunucu betiği node --check ile doğrulandı",
    "Sayısal başarı oranı uydurulmadı; ölçüm için etiketli test seti gereklidir",
  ], c.x, c.y + 0.98, c.w, 1.78, { fontSize: 7.8 });
  rect(slide, c.x, c.y + 3.0, c.w, 0.82, "F7FCFF", C.lineSoft, { radius: 0.08, lineWidth: 0.6 });
  addText(slide, "Gelecek çalışma: OCR alan doğruluğu için en az 30-50 etiketli görselden oluşan test seti hazırlanabilir.", c.x + 0.16, c.y + 3.15, c.w - 0.32, 0.4, {
    fontSize: 7.6,
    color: C.muted,
    margin: 0,
  });
}

// Center column: architecture.
{
  const c = panel(slide, "YAZILIM MİMARİSİ", centerX, topY, centerW, 12.98);
  const x = c.x;
  const y = c.y + 0.05;
  const bw = 3.85;
  archBox(slide, "ASP.NET Core MVC", "Razor Views\nControllers\nSession / Static Files", x + 2.7, y, 3.7, 1.32, "FFFFFF", C.red);
  archBox(slide, "Uygulama Servisleri", "IOcrTaskExtractionService\nValidasyon\nİş akışı yönetimi", x + 2.7, y + 1.92, 3.7, 1.32, "F9FEFF", C.blue);
  archBox(slide, "Entity Framework Core", "ApplicationDbContext\nMigrations\nIdentity + ilişkisel tablolar", x + 2.7, y + 3.84, 3.7, 1.32, "FFFFFF", C.green);
  archBox(slide, "SQL Server", "TaskItems, CalendarTasks, Notes,\nDynamicTables, RACI, OCR Logs", x + 2.7, y + 5.76, 3.7, 1.32, "F9FEFF", C.amber);
  archBox(slide, "Python OCR", "Pillow + Tesseract + EasyOCR\nEtiket eşleme ve JSON çıktı", x, y + 1.95, bw, 1.55, "FFFFFF", C.teal);
  archBox(slide, "NodeBot / ZamanChat", "Express + Socket.IO\nSalt-okunur SQL sorgu köprüsü", x + c.w - bw, y + 1.95, bw, 1.55, "FFFFFF", C.redDark);
  archBox(slide, "Kullanıcı Modülleri", "Görev | Takvim | Not | RACI\nDinamik Tablo | İstatistik", x + 0.7, y + 7.78, c.w - 1.4, 1.34, "FFFFFF", C.red);
  line(slide, x + 4.55, y + 1.34, x + 4.55, y + 1.9, C.red, 1.15, true);
  line(slide, x + 4.55, y + 3.26, x + 4.55, y + 3.82, C.blue, 1.15, true);
  line(slide, x + 4.55, y + 5.18, x + 4.55, y + 5.74, C.green, 1.15, true);
  line(slide, x + 3.85, y + 2.72, x + 2.72, y + 2.72, C.teal, 1.0, true);
  line(slide, x + 6.4, y + 2.72, x + c.w - bw, y + 2.72, C.redDark, 1.0, true);
  line(slide, x + 4.55, y + 7.1, x + 4.55, y + 7.76, C.red, 1.1, true);
  addText(slide, "Katmanlı yapı, OCR ve sohbet servislerini ana web uygulamasına gevşek bağlı entegrasyonlar olarak ekler; böylece çekirdek görev/takvim/not yönetimi korunurken akıllı giriş ve sorgulama yetenekleri genişletilir.", x + 0.1, y + 9.5, c.w - 0.2, 0.72, {
    fontSize: 7.8,
    color: C.muted,
    align: "center",
    margin: 0,
  });
}

// Center column: method table.
{
  const c = panel(slide, "MODÜL HARİTASI", centerX, 20.38, centerW, 4.32, { headerFill: C.tealDark });
  const cols = [c.x, c.x + 2.95, c.x + 5.9];
  const widths = [2.75, 2.75, 2.95];
  const rows = [
    ["Planlama", "Takvim, görev, not", "Günlük akış ve hatırlatma"],
    ["Sorumluluk", "RACI + görev atama", "Rol ve kişi ilişkisi"],
    ["Akıllı giriş", "OCR + tablo yükleme", "Görsel/veri dosyasından kayıt"],
    ["Analiz", "İstatistik + ZamanChat", "Sorgu, özet ve karar desteği"],
  ];
  ["Katman", "Modül", "Çıktı"].forEach((head, i) => {
    rect(slide, cols[i], c.y, widths[i], 0.42, C.redSoft, C.lineSoft, { radius: 0.04, lineWidth: 0.5 });
    addText(slide, head, cols[i] + 0.05, c.y + 0.1, widths[i] - 0.1, 0.18, {
      fontSize: 7.8,
      bold: true,
      color: C.redDark,
      align: "center",
      margin: 0,
    });
  });
  rows.forEach((row, r) => {
    row.forEach((text, i) => {
      rect(slide, cols[i], c.y + 0.48 + r * 0.46, widths[i], 0.42, r % 2 === 0 ? "FFFFFF" : "F8FCFD", C.lineSoft, { radius: 0.02, lineWidth: 0.35 });
      addText(slide, text, cols[i] + 0.06, c.y + 0.58 + r * 0.46, widths[i] - 0.12, 0.16, {
        fontSize: 6.9,
        color: i === 0 ? C.ink : C.muted,
        bold: i === 0,
        align: "center",
        margin: 0,
      });
    });
  });
}

// Center column: technology.
{
  const c = panel(slide, "KULLANILAN TEKNOLOJİLER", centerX, 25.02, centerW, 5.9, { headerFill: C.redDark });
  const tileW = 2.08;
  const tileH = 1.08;
  A.logos.forEach(([label, file], index) => {
    const col = index % 4;
    const row = Math.floor(index / 4);
    techTile(slide, label, file, c.x + col * 2.24, c.y + row * 1.34, tileW, tileH);
  });
}

// Center column: code and validation.
{
  const c = panel(slide, "KOD VE DOĞRULAMA", centerX, 31.18, centerW, 2.8, { headerFill: C.tealDark, headerSize: 12.2 });
  rect(slide, c.x, c.y, 5.42, 1.62, C.code, C.code, { radius: 0.06, lineWidth: 0.2 });
  addText(slide, "builder.Services.AddScoped<IOcrTaskExtractionService, OcrTaskExtractionService>();\noptions.UseSqlServer(builder.Configuration.GetConnectionString(\"DefaultConnection\"));\napp.MapControllerRoute(name: \"default\", pattern: \"{controller=Home}/{action=Index}/{id?}\");", c.x + 0.18, c.y + 0.18, 5.06, 1.2, {
    fontFace: "Consolas",
    fontSize: 5.8,
    color: "E5E7EB",
    margin: 0,
  });
  bulletList(slide, [
    "dotnet build: başarılı",
    "py_compile: başarılı",
    "node --check: başarılı",
  ], c.x + 5.78, c.y + 0.18, c.w - 5.9, 0.95, { fontSize: 7.7 });
  addText(slide, "Doğrulama, mevcut çalışma alanındaki kaynak kod üzerinden yapılmıştır.", c.x + 5.78, c.y + 1.24, c.w - 5.9, 0.24, {
    fontSize: 6.5,
    italic: true,
    color: C.muted,
    margin: 0,
  });
}

// Center column: module map.
{
  const c = panel(slide, "MODÜL HARİTASI VE GÖRSEL ÖZET", centerX, 34.25, centerW, 4.35, { headerFill: C.red });
  const centerNode = { x: c.x + c.w / 2 - 1.28, y: c.y + 1.18, w: 2.56, h: 0.94 };
  const nodes = [
    { text: "Görev", x: c.x, y: c.y + 0.25, color: C.red },
    { text: "Takvim", x: c.x + 3.05, y: c.y + 0.25, color: C.blue },
    { text: "Not", x: c.x + 6.1, y: c.y + 0.25, color: C.green },
    { text: "OCR", x: c.x, y: c.y + 2.65, color: C.teal },
    { text: "RACI", x: c.x + 3.05, y: c.y + 2.65, color: C.amber },
    { text: "ZamanChat", x: c.x + 6.1, y: c.y + 2.65, color: C.redDark },
  ];
  nodes.forEach((node) => {
    line(
      slide,
      node.x + 1.14,
      node.y + 0.33,
      centerNode.x + centerNode.w / 2,
      centerNode.y + centerNode.h / 2,
      node.color,
      0.65,
      false,
    );
  });
  nodes.forEach((node) => {
    moduleNode(slide, node.text, node.x, node.y, 2.28, 0.66, "FFFFFF", node.color);
  });
  moduleNode(slide, "ZAMAN\nSAYAR", centerNode.x, centerNode.y, centerNode.w, centerNode.h, C.redSoft, C.red, 8.4);
  addText(slide, "Her modül ayrı ekrandan yönetilir; veriler aynı SQL tabanında tutularak günlük plan panosu, istatistikler ve sohbet arayüzü tarafından yeniden kullanılır.", c.x + 0.05, c.y + 3.48, c.w - 0.1, 0.36, {
    fontSize: 6.8,
    color: C.muted,
    align: "center",
    margin: 0,
  });
}

// Right column: application screenshots.
{
  const c = panel(slide, "UYGULAMA EKRANLARI", rightX, topY, rightW, 26.54, { headerFill: C.redDark });
  const cellW = 3.48;
  const cellH = 3.55;
  A.screens.forEach(([label, file], index) => {
    const col = index % 2;
    const row = Math.floor(index / 2);
    const x = c.x + col * 3.84;
    const y = c.y + row * 3.9;
    screenThumb(slide, label, file, x, y, cellW, cellH);
  });
}

// Right column: references and contact.
{
  const c = panel(slide, "KAYNAKLAR VE İLETİŞİM", rightX, 34.0, rightW, 4.6, { headerFill: C.dark, fill: "243245", line: "243245" });
  addText(slide, "[1] Microsoft ASP.NET Core ve Entity Framework Core belgeleri.\n[2] Tesseract OCR ve EasyOCR açık kaynak dokümantasyonu.\n[3] Socket.IO, Node.js, Bootstrap, Chart.js ve EPPlus proje belgeleri.\n[4] Zaman Sayar kaynak kodu ve proje ekran çıktıları, 2026.", c.x, c.y, c.w, 1.55, {
    fontSize: 6.8,
    color: "DDE9EF",
    margin: 0,
  });
  rect(slide, c.x, c.y + 1.82, c.w, 1.05, "FFFFFF", "FFFFFF", { radius: 0.08, lineWidth: 0.2, transparency: 4 });
  addText(slide, "İletişim", c.x + 0.18, c.y + 1.98, 1.6, 0.22, {
    fontSize: 7.4,
    bold: true,
    color: C.red,
    margin: 0,
  });
  addText(slide, "Samed Alp Arslan\n220205012@ostimteknik.edu.tr", c.x + 1.82, c.y + 1.96, c.w - 2.0, 0.46, {
    fontSize: 7.6,
    color: C.ink,
    margin: 0,
  });
  addText(slide, "Poster, PowerPoint içinde düzenlenebilir metin, şekil, tablo ve ayrı görsel nesneleriyle yeniden oluşturulmuştur.", c.x, c.y + 3.12, c.w, 0.38, {
    fontSize: 6.4,
    italic: true,
    color: "CDE0E7",
    align: "center",
    margin: 0,
  });
}

fs.mkdirSync(path.dirname(outPath), { recursive: true });
await pptx.writeFile({ fileName: outPath });
fs.copyFileSync(outPath, finalPath);
console.log(JSON.stringify({ outPath, finalPath, slides: pptx._slides.length }, null, 2));
