import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const require = createRequire(import.meta.url);
const pptxgen = require("pptxgenjs");
const sharp = require("sharp");

const root = path.resolve(".");
const workspace = path.join(root, "_brochure_zaman_sayar");
const outPath = path.join(workspace, "output", "Zaman_Sayar_A4_Uc_Kirim_Brosur_Duzenlenebilir.pptx");
const finalPath = path.join(root, "Zaman_Sayar_A4_Uc_Kirim_Brosur_Duzenlenebilir_Temiz.pptx");

function key(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{Letter}\p{Number}.]+/gu, "")
    .toLocaleLowerCase("tr-TR");
}

const entries = fs.readdirSync(root, { withFileTypes: true });
const files = entries.filter((entry) => entry.isFile()).map((entry) => entry.name);
const dirs = entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name);

function asset(...parts) {
  return path.join(root, ...parts);
}

function assetByKey(partialKey) {
  const wanted = key(partialKey);
  const found = files.find((name) => key(name).includes(wanted));
  if (!found) throw new Error(`Asset bulunamadı: ${partialKey}`);
  return asset(found);
}

function dirByKey(partialKey) {
  const wanted = key(partialKey);
  const found = dirs.find((name) => key(name).includes(wanted));
  if (!found) throw new Error(`Klasör bulunamadı: ${partialKey}`);
  return asset(found);
}

const logoDir = dirByKey("Ostim Teknik Üniversitesi Mühendislik Fakülte Bitirme Proje Şablonu");
const A = {
  logo: path.join(logoDir, "Figures", "Logo", "ostim_logo.png"),
  dashboard: assetByKey("ANASAYFA1"),
  board: assetByKey("GOREVLISTESI1"),
  task: assetByKey("YeniGörevOluştur"),
  calendar: assetByKey("Takvim.png"),
  notes: assetByKey("Not.png"),
  ocr: assetByKey("OCRAnaekran"),
  raci: assetByKey("RACI.png"),
  table: assetByKey("DinamikTablo"),
  upload: assetByKey("HazirTabloYukle1"),
  stats: assetByKey("İstatistik"),
  chat: assetByKey("Chatbot"),
};

const imageMeta = new Map();
async function loadImageMeta(file) {
  if (!fs.existsSync(file)) throw new Error(`Görsel bulunamadı: ${file}`);
  if (!imageMeta.has(file)) {
    const metadata = await sharp(file).metadata();
    imageMeta.set(file, { width: metadata.width ?? 1, height: metadata.height ?? 1 });
  }
}

await Promise.all(Object.values(A).map(loadImageMeta));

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

const pptx = new pptxgen();
pptx.defineLayout({ name: "A4_LANDSCAPE", width: 11.69, height: 8.27 });
pptx.layout = "A4_LANDSCAPE";
pptx.author = "Samed Alp Arslan";
pptx.company = "Ostim Teknik Üniversitesi";
pptx.subject = "Zaman Sayar A4 üç kırımlı broşür";
pptx.title = "Zaman Sayar Broşür";
pptx.lang = "tr-TR";
pptx.theme = {
  headFontFace: "Aptos Display",
  bodyFontFace: "Aptos",
  lang: "tr-TR",
};
pptx.margin = 0;

const S = pptx.ShapeType;
const W = 11.69;
const H = 8.27;
const FLAP = 3.8;
const PANEL = (W - FLAP) / 2;
const X1 = FLAP;
const X2 = FLAP + PANEL;

const C = {
  ink: "101820",
  black: "000000",
  white: "FFFFFF",
  mist: "F5FBFC",
  pale: "E9F8FA",
  teal: "087E8B",
  tealDark: "075965",
  red: "B01E45",
  redDark: "7D1431",
  gold: "D99A18",
  muted: "56636E",
  line: "D5E6EA",
  darkPanel: "081219",
  slate: "162330",
  softRed: "F8DDE7",
};

function addText(slide, text, x, y, w, h, opts = {}) {
  slide.addText(text, {
    x, y, w, h,
    fontFace: opts.fontFace ?? "Aptos",
    fontSize: opts.fontSize ?? 10,
    bold: opts.bold ?? false,
    italic: opts.italic ?? false,
    color: opts.color ?? C.ink,
    align: opts.align ?? "left",
    valign: opts.valign ?? "top",
    margin: opts.margin ?? 0.02,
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
    line: { color: line, width: opts.lineWidth ?? 0.6, transparency: opts.lineTransparency ?? 0, dash: opts.dash },
    rectRadius: opts.radius ?? 0.06,
  });
}

function line(slide, x1, y1, x2, y2, color = C.line, width = 0.8, opts = {}) {
  slide.addShape(S.line, {
    x: x1,
    y: y1,
    w: x2 - x1,
    h: y2 - y1,
    line: { color, width, transparency: opts.transparency ?? 0, dash: opts.dash, endArrowType: opts.arrow ? "triangle" : undefined },
  });
}

function imageFit(slide, file, x, y, w, h, pad = 0) {
  slide.addImage({ path: file, ...fitBox(file, x, y, w, h, pad) });
}

function foldGuides(slide) {
  // Temiz baskı dosyasında katlama çizgisi görünmez; panel ölçüleri kodda korunur.
}

function panelTag(slide, label, x, dark = false) {
  // Panel etiketleri baskıya girmesin diye temiz çıktıda devre dışı bırakıldı.
}

function logoMark(slide, x, y, size, fill = C.ink, textColor = C.white) {
  rect(slide, x, y, size, size, fill, fill, { shape: S.ellipse, lineWidth: 0 });
  addText(slide, "ZS", x, y + size * 0.34, size, size * 0.26, {
    fontFace: "Aptos Display",
    fontSize: size * 18,
    bold: true,
    color: textColor,
    align: "center",
    valign: "mid",
    margin: 0,
  });
  line(slide, x + size * 0.5, y + size * 0.18, x + size * 0.5, y + size * 0.5, textColor, 1.0);
  line(slide, x + size * 0.5, y + size * 0.5, x + size * 0.72, y + size * 0.62, textColor, 1.0);
}

function browserFrame(slide, file, x, y, w, h, title = "zaman-sayar.local") {
  rect(slide, x, y, w, h, C.white, C.line, { radius: 0.07, lineWidth: 0.6 });
  rect(slide, x, y, w, 0.25, "EEF5F7", "EEF5F7", { radius: 0.07, lineWidth: 0 });
  ["DA3D4A", "E5A21A", "20A66A"].forEach((color, i) => {
    rect(slide, x + 0.16 + i * 0.16, y + 0.09, 0.07, 0.07, color, color, { shape: S.ellipse, lineWidth: 0 });
  });
  addText(slide, title, x + 0.62, y + 0.07, w - 0.8, 0.09, {
    fontSize: 4.8,
    color: C.muted,
    margin: 0,
  });
  imageFit(slide, file, x + 0.08, y + 0.32, w - 0.16, h - 0.4, 0);
}

function chip(slide, text, x, y, w, color = C.teal, dark = false) {
  rect(slide, x, y, w, 0.24, dark ? "111E28" : C.white, color, { radius: 0.1, lineWidth: 0.65 });
  addText(slide, text, x + 0.06, y + 0.065, w - 0.12, 0.08, {
    fontSize: 5.8,
    bold: true,
    color: dark ? C.white : color,
    align: "center",
    margin: 0,
  });
}

function numbered(slide, no, title, body, x, y, w, dark = false) {
  const accent = no === "1" ? C.red : no === "2" ? C.teal : C.gold;
  rect(slide, x, y, 0.36, 0.36, accent, accent, { shape: S.ellipse, lineWidth: 0 });
  addText(slide, no, x, y + 0.09, 0.36, 0.11, {
    fontSize: 7.2,
    bold: true,
    color: C.white,
    align: "center",
    margin: 0,
  });
  addText(slide, title, x + 0.48, y + 0.01, w - 0.48, 0.16, {
    fontSize: 8.5,
    bold: true,
    color: dark ? C.white : C.ink,
    margin: 0,
  });
  addText(slide, body, x + 0.48, y + 0.24, w - 0.5, 0.34, {
    fontSize: 6.2,
    color: dark ? "C9DCE1" : C.muted,
    margin: 0,
  });
}

function moduleRow(slide, title, body, x, y, color) {
  rect(slide, x, y, 0.16, 0.16, color, color, { shape: S.ellipse, lineWidth: 0 });
  addText(slide, title, x + 0.26, y - 0.01, 1.42, 0.14, {
    fontSize: 6.9,
    bold: true,
    color: C.ink,
    margin: 0,
  });
  addText(slide, body, x + 1.44, y - 0.01, 1.82, 0.14, {
    fontSize: 5.6,
    color: C.muted,
    margin: 0,
  });
}

function featureBlock(slide, title, body, x, y, w, color) {
  rect(slide, x, y, w, 0.78, C.white, C.line, { radius: 0.08, lineWidth: 0.55 });
  rect(slide, x + 0.12, y + 0.14, 0.09, 0.5, color, color, { radius: 0.03, lineWidth: 0 });
  addText(slide, title, x + 0.32, y + 0.12, w - 0.44, 0.15, {
    fontSize: 7.2,
    bold: true,
    color: C.ink,
    margin: 0,
  });
  addText(slide, body, x + 0.32, y + 0.34, w - 0.44, 0.26, {
    fontSize: 5.7,
    color: C.muted,
    margin: 0,
  });
}

// Slide 1: Outside side, printed front. Panel order: flap, back cover, front cover.
{
  const slide = pptx.addSlide();
  slide.background = { color: C.white };
  rect(slide, 0, 0, FLAP, H, C.white, C.white, { shape: S.rect, lineWidth: 0 });
  rect(slide, X1, 0, PANEL, H, C.darkPanel, C.darkPanel, { shape: S.rect, lineWidth: 0 });
  rect(slide, X2, 0, PANEL, H, C.white, C.white, { shape: S.rect, lineWidth: 0 });
  foldGuides(slide);

  // Left flap.
  addText(slide, "3 adımda\nzamanı toparla", 0.48, 0.62, 2.75, 0.82, {
    fontFace: "Aptos Display",
    fontSize: 24,
    bold: true,
    color: C.ink,
    margin: 0,
  });
  addText(slide, "Dağınık not, takvim ve görev kayıtları tek çalışma akışına dönüşür.", 0.5, 1.58, 2.75, 0.42, {
    fontSize: 7.9,
    color: C.muted,
    margin: 0,
  });
  numbered(slide, "1", "Kaydet", "Görev, not, tarih, tablo veya görsel ekle.", 0.52, 2.35, 2.85);
  numbered(slide, "2", "Otomatikleştir", "OCR ve tablo ayrıştırma ile kayıtları yapılandır.", 0.52, 3.18, 2.85);
  numbered(slide, "3", "Yönet", "Takvim, RACI, istatistik ve ZamanChat ile izle.", 0.52, 4.02, 2.85);
  rect(slide, 0.48, 5.15, 2.85, 1.16, C.mist, C.line, { radius: 0.09, lineWidth: 0.5 });
  addText(slide, "Akademik odak", 0.68, 5.36, 2.45, 0.16, {
    fontSize: 7.8,
    bold: true,
    color: C.red,
    margin: 0,
  });
  addText(slide, "Bütünleşik görev yönetimi, Türkçe duyarlı OCR ve salt-okunur doğal dil sorgulama yaklaşımı.", 0.68, 5.64, 2.35, 0.36, {
    fontSize: 6.2,
    color: C.muted,
    margin: 0,
  });
  chip(slide, "OCR", 0.5, 6.75, 0.62, C.red);
  chip(slide, "RACI", 1.2, 6.75, 0.68, C.teal);
  chip(slide, "ZamanChat", 1.98, 6.75, 1.08, C.gold);
  panelTag(slide, "DIŞ SOL: içe katlanan kapak", 0);

  // Back cover.
  addText(slide, "İletişim\nve akademik bilgi", X1 + 0.45, 0.58, 2.95, 0.76, {
    fontFace: "Aptos Display",
    fontSize: 22,
    bold: true,
    color: C.white,
    margin: 0,
  });
  addText(slide, "Zaman Sayar, Ostim Teknik Üniversitesi Yazılım Mühendisliği Bölümü bitirme projesi kapsamında tasarlanmış ve gerçekleştirilmiş bir web uygulaması prototipidir.", X1 + 0.47, 1.58, 2.95, 0.58, {
    fontSize: 7.2,
    color: "D6E6EA",
    margin: 0,
  });
  rect(slide, X1 + 0.48, 2.54, 2.92, 1.62, "111E28", "2B4854", { radius: 0.08, lineWidth: 0.65 });
  addText(slide, "Hazırlayan", X1 + 0.68, 2.82, 1.0, 0.12, {
    fontSize: 6,
    bold: true,
    color: C.gold,
    margin: 0,
  });
  addText(slide, "Samed Alp Arslan", X1 + 0.68, 3.04, 2.2, 0.16, {
    fontSize: 8.2,
    bold: true,
    color: C.white,
    margin: 0,
  });
  addText(slide, "220205012@ostimteknik.edu.tr", X1 + 0.68, 3.34, 2.3, 0.13, {
    fontSize: 6.4,
    color: "D6E6EA",
    margin: 0,
  });
  addText(slide, "Danışman: Dr. Öğr. Üyesi Ramin Abbaszadi", X1 + 0.68, 3.68, 2.35, 0.15, {
    fontSize: 6.4,
    color: "D6E6EA",
    margin: 0,
  });
  rect(slide, X1 + 0.72, 4.72, 2.42, 1.44, C.white, C.white, { radius: 0.08, lineWidth: 0 });
  imageFit(slide, A.logo, X1 + 1.3, 4.94, 1.26, 0.88, 0.02);
  addText(slide, "Ostim Teknik Üniversitesi\nMühendislik Fakültesi", X1 + 0.72, 6.36, 2.42, 0.28, {
    fontSize: 6.4,
    color: "D6E6EA",
    align: "center",
    margin: 0,
  });
  addText(slide, "A4 yatay | üç kırımlı broşür | fiyatlandırma içermez", X1 + 0.47, 7.52, 2.94, 0.14, {
    fontSize: 5.3,
    color: "AFC7CE",
    align: "center",
    margin: 0,
  });
  panelTag(slide, "DIŞ ORTA: arka kapak", X1, true);

  // Front cover.
  logoMark(slide, X2 + 0.5, 0.56, 0.7, C.ink, C.white);
  addText(slide, "ZAMAN\nSAYAR", X2 + 1.35, 0.56, 2.0, 0.72, {
    fontFace: "Aptos Display",
    fontSize: 27,
    bold: true,
    color: C.ink,
    margin: 0,
  });
  addText(slide, "Bütünleşik takvim, görev, not ve sorumluluk yönetimi web uygulaması", X2 + 0.52, 1.62, 2.95, 0.34, {
    fontSize: 8.1,
    bold: true,
    color: C.red,
    align: "center",
    margin: 0,
  });
  browserFrame(slide, A.dashboard, X2 + 0.43, 2.22, 3.08, 2.12, "Ana panel / günlük plan panosu");
  addText(slide, "Planla. Ata. Hatırla. Sorgula.", X2 + 0.54, 4.72, 2.92, 0.27, {
    fontSize: 12.2,
    bold: true,
    color: C.ink,
    align: "center",
    margin: 0,
  });
  addText(slide, "OCR destekli görev çıkarımı, RACI sorumluluk matrisi, dinamik tablolar ve ZamanChat ile veriyi tek merkezden okunabilir hale getirir.", X2 + 0.58, 5.18, 2.84, 0.58, {
    fontSize: 7.1,
    color: C.muted,
    align: "center",
    margin: 0,
  });
  [["Takvim", C.teal], ["Görev", C.red], ["Not", C.gold], ["RACI", C.tealDark], ["OCR", C.redDark], ["ZamanChat", C.ink]].forEach(([label, color], i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    chip(slide, label, X2 + 0.49 + col * 1.02, 6.25 + row * 0.35, 0.86, color);
  });
  addText(slide, "Yazılım Mühendisliği Bölümü", X2 + 0.62, 7.46, 2.72, 0.13, {
    fontSize: 5.9,
    bold: true,
    color: C.ink,
    align: "center",
    margin: 0,
  });
  panelTag(slide, "DIŞ SAĞ: ön kapak", X2);
}

// Slide 2: Inside spread, read left to right after opening the brochure.
{
  const slide = pptx.addSlide();
  slide.background = { color: C.white };
  rect(slide, 0, 0, FLAP, H, C.darkPanel, C.darkPanel, { shape: S.rect, lineWidth: 0 });
  rect(slide, X1, 0, PANEL, H, C.white, C.white, { shape: S.rect, lineWidth: 0 });
  rect(slide, X2, 0, PANEL, H, C.mist, C.mist, { shape: S.rect, lineWidth: 0 });
  foldGuides(slide);

  // Inside left.
  addText(slide, "Tek ekranda\ngünlük plan", 0.42, 0.55, 2.9, 0.75, {
    fontFace: "Aptos Display",
    fontSize: 23,
    bold: true,
    color: C.white,
    margin: 0,
  });
  addText(slide, "Görevler, takvim kayıtları ve notlar birbirinden kopuk kalmaz; kullanıcı günün iş yükünü tek panelden izler.", 0.44, 1.52, 2.82, 0.48, {
    fontSize: 7.2,
    color: "D6E6EA",
    margin: 0,
  });
  browserFrame(slide, A.board, 0.42, 2.28, 2.96, 1.82, "Görev listesi");
  browserFrame(slide, A.calendar, 0.62, 4.44, 2.56, 1.58, "Takvim görünümü");
  addText(slide, "Kimler için?", 0.48, 6.45, 1.1, 0.16, {
    fontSize: 7.8,
    bold: true,
    color: C.gold,
    margin: 0,
  });
  addText(slide, "Öğrenciler, proje ekipleri, danışmanlar ve küçük çalışma grupları için düzenli takip ortamı.", 0.48, 6.73, 2.75, 0.34, {
    fontSize: 6.4,
    color: "D6E6EA",
    margin: 0,
  });
  panelTag(slide, "İÇ SOL: açıldığında ilk panel", 0, true);

  // Inside middle.
  addText(slide, "Modüller", X1 + 0.46, 0.6, 2.4, 0.35, {
    fontFace: "Aptos Display",
    fontSize: 25,
    bold: true,
    color: C.ink,
    margin: 0,
  });
  addText(slide, "Tek platform; sekiz tamamlayıcı iş akışı", X1 + 0.48, 1.16, 2.5, 0.18, {
    fontSize: 7.1,
    bold: true,
    color: C.red,
    margin: 0,
  });
  const modules = [
    ["Görev Atama", "öncelik, tarih, sorumlu", C.red],
    ["Görev/Görevler", "hiyerarşik yapılacaklar", C.teal],
    ["Takvim", "günlük / haftalık / aylık", C.gold],
    ["Not", "etiket ve ses eki", C.redDark],
    ["Dinamik Tablo", "JSON tabanlı veri", C.tealDark],
    ["Hazır Tablo", "Excel / CSV yükleme", C.ink],
    ["RACI", "rol bazlı sorumluluk", C.red],
    ["İstatistik", "Chart.js görselleri", C.gold],
  ];
  modules.forEach(([title, body, color], i) => {
    moduleRow(slide, title, body, X1 + 0.52, 1.76 + i * 0.47, color);
  });
  rect(slide, X1 + 0.46, 5.95, 2.95, 1.1, C.pale, C.line, { radius: 0.08, lineWidth: 0.5 });
  addText(slide, "Mimari özet", X1 + 0.66, 6.12, 1.2, 0.14, {
    fontSize: 7.4,
    bold: true,
    color: C.tealDark,
    margin: 0,
  });
  addText(slide, "ASP.NET Core MVC + Entity Framework Core + SQL Server ana omurgayı oluşturur; Python OCR ve Node.js ZamanChat ayrı entegrasyon servisleri olarak bağlanır.", X1 + 0.66, 6.4, 2.48, 0.35, {
    fontSize: 5.8,
    color: C.muted,
    margin: 0,
  });
  panelTag(slide, "İÇ ORTA: ana modül listesi", X1);

  // Inside right.
  addText(slide, "Neden\nZaman Sayar?", X2 + 0.42, 0.55, 2.95, 0.74, {
    fontFace: "Aptos Display",
    fontSize: 24,
    bold: true,
    color: C.ink,
    margin: 0,
  });
  addText(slide, "Sadece kayıt tutmaz; veriyi göreve, sorumluluğa ve okunabilir bilgiye dönüştürür.", X2 + 0.44, 1.5, 2.72, 0.36, {
    fontSize: 7.2,
    color: C.muted,
    margin: 0,
  });
  featureBlock(slide, "OCR ile görev üretimi", "Görselden görev içeriği, sorumlu ve teslim tarihi ayrıştırılır.", X2 + 0.44, 2.16, 2.95, C.red);
  featureBlock(slide, "ZamanChat", "Veritabanı şeması keşfedilir; kullanıcı doğal dil ile özet ve yorum alır.", X2 + 0.44, 3.12, 2.95, C.teal);
  featureBlock(slide, "RACI + dinamik tablolar", "Ekip sorumlulukları ve esnek veri yapıları aynı arayüzde yönetilir.", X2 + 0.44, 4.08, 2.95, C.gold);
  browserFrame(slide, A.ocr, X2 + 0.48, 5.28, 1.38, 0.98, "OCR");
  browserFrame(slide, A.chat, X2 + 2.02, 5.28, 1.38, 0.98, "ZamanChat");
  addText(slide, "Tanıtım mesajı", X2 + 0.48, 6.65, 1.3, 0.14, {
    fontSize: 6.6,
    bold: true,
    color: C.red,
    margin: 0,
  });
  addText(slide, "Zaman Sayar; proje takibi, kişisel üretkenlik ve ekip içi sorumluluk görünürlüğü için akademik olarak geliştirilmiş, genişletilebilir bir web uygulamasıdır.", X2 + 0.48, 6.93, 2.78, 0.38, {
    fontSize: 6.0,
    color: C.muted,
    margin: 0,
  });
  panelTag(slide, "İÇ SAĞ: özgün katkılar", X2);
}

fs.mkdirSync(path.dirname(outPath), { recursive: true });
await pptx.writeFile({ fileName: outPath });
fs.copyFileSync(outPath, finalPath);
console.log(JSON.stringify({ outPath, finalPath, slides: pptx._slides.length }, null, 2));
