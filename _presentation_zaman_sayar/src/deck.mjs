import fs from "node:fs";
import path from "node:path";

import {
  PresentationFile,
  auto,
  column,
  fill,
  fixed,
  fr,
  grid,
  hug,
  image,
  layers,
  panel,
  row,
  rule,
  shape,
  text,
  wrap,
} from "@oai/artifact-tool";
import { stroke } from "@oai/artifact-tool/presentation-jsx";

const W = 1920;
const H = 1080;
const workspace = path.resolve(".");
const projectRoot = path.resolve("..");
const templatePath = path.join(projectRoot, "BitirmeProjeSunumŞablonu.pptx");
const outputPath = path.join(workspace, "output", "output.pptx");
const finalCopyPath = path.join(projectRoot, "Zaman_Sayar_Bitirme_Projesi_Sunum_Doldurulmus.pptx");
const previewDir = path.join(workspace, "scratch", "rendered_pptx");
const layoutDir = path.join(workspace, "scratch", "layouts");

const asset = (...parts) => path.join(projectRoot, ...parts);
const templateAsset = (...parts) => path.join(workspace, "scratch", "template_media", ...parts);
const imageBlobCache = new Map();

function mimeFor(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === ".jpg" || ext === ".jpeg") return "image/jpeg";
  if (ext === ".svg") return "image/svg+xml";
  return "image/png";
}

function imageBlob(filePath) {
  const resolved = path.resolve(filePath);
  if (!imageBlobCache.has(resolved)) {
    const bytes = fs.readFileSync(resolved);
    imageBlobCache.set(resolved, new Blob([bytes], { type: mimeFor(resolved) }));
  }
  return imageBlobCache.get(resolved);
}

function img(filePath, opts = {}) {
  return image({
    ...opts,
    blob: imageBlob(filePath),
    contentType: mimeFor(filePath),
  });
}

const A = {
  campusWide: templateAsset("image5.png"),
  campusRight: templateAsset("image6.png"),
  logoWhite: templateAsset("image1.png"),
  logoColor: asset(
    "Ostim_Teknik_Üniversitesi_Mühendislik_Fakülte_Bitirme_Proje_Şablonu",
    "Figures",
    "Logo",
    "ostim_logo.png",
  ),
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
    js: asset("TechnologyLogos", "javascript.png"),
    chart: asset("TechnologyLogos", "chartjs.png"),
    epplus: asset("TechnologyLogos", "epplus.png"),
    ocr: asset("TechnologyLogos", "ocr.png"),
    socket: asset("TechnologyLogos", "socketio.png"),
  },
};

const C = {
  red: "#B21F49",
  redDark: "#7D1230",
  redLight: "#FBE7EE",
  ink: "#172033",
  muted: "#556070",
  pale: "#F7F8FA",
  line: "#D9DEE7",
  white: "#FFFFFF",
  green: "#0F7A5F",
  blue: "#1E5B9A",
  amber: "#B7791F",
};

const F = {
  display: "Aptos Display",
  body: "Aptos",
  mono: "Consolas",
};

function bullets(items) {
  return items.map((item) => `• ${item}`).join("\n");
}

function titleText(value, size = 50, color = C.ink) {
  return text(value, {
    name: "slide-title",
    width: fill,
    height: hug,
    style: { fontFamily: F.display, fontSize: size, bold: true, color },
  });
}

function bodyText(value, opts = {}) {
  return text(value, {
    name: opts.name ?? "body-text",
    width: opts.width ?? fill,
    height: opts.height ?? hug,
    style: {
      fontFamily: F.body,
      fontSize: opts.size ?? 25,
      bold: opts.bold ?? false,
      color: opts.color ?? C.ink,
      lineHeight: opts.lineHeight ?? 1.18,
    },
  });
}

function labelText(value, color = C.red) {
  return text(value, {
    name: "section-label",
    width: fill,
    height: hug,
    style: { fontFamily: F.body, fontSize: 18, bold: true, color },
  });
}

function footer(slideNo) {
  return row(
    { name: "footer", width: fill, height: hug, align: "center", justify: "between" },
    [
      text("Zaman Sayar | Bitirme Projesi Sunumu", {
        width: wrap(640),
        height: hug,
        style: { fontFamily: F.body, fontSize: 16, color: "#7A8492" },
      }),
      text(`${String(slideNo).padStart(2, "0")}`, {
        width: fixed(64),
        height: hug,
        style: { fontFamily: F.body, fontSize: 16, bold: true, color: C.red },
      }),
    ],
  );
}

function screenshot(pathValue, alt, opts = {}) {
  return panel(
    {
      name: opts.name ?? "screenshot-frame",
      width: opts.width ?? fill,
      height: opts.height ?? fill,
      fill: C.white,
      line: stroke(opts.line ?? C.line),
      padding: opts.padding ?? { x: 10, y: 10 },
      borderRadius: 8,
    },
    img(pathValue, {
      name: opts.imageName ?? "screenshot",
      width: fill,
      height: fill,
      fit: opts.fit ?? "contain",
      alt,
    }),
  );
}

function contentSlide(presentation, slideNo, { section, title, subtitle, children, background = C.pale }) {
  const slide = presentation.slides.add();
  slide.compose(
    layers({ name: `slide-${slideNo}-layers`, width: fill, height: fill }, [
      shape({ name: "background", width: fill, height: fill, fill: background }),
      shape({ name: "left-rail", width: fixed(28), height: fill, fill: C.red }),
      grid(
        {
          name: "slide-root",
          width: fill,
          height: fill,
          columns: [fr(1)],
          rows: [auto, fr(1), auto],
          padding: { x: 86, y: 48 },
          rowGap: 24,
        },
        [
          column({ name: "title-stack", width: fill, height: hug, gap: 8 }, [
            labelText(section),
            titleText(title),
            subtitle
              ? bodyText(subtitle, { name: "subtitle", width: wrap(1280), size: 22, color: C.muted })
              : text("", { width: fixed(1), height: fixed(1), style: { fontSize: 1, color: background } }),
            rule({ name: "title-rule", width: fixed(220), stroke: C.red, weight: 5 }),
          ]),
          children,
          footer(slideNo),
        ],
      ),
    ]),
    { frame: { left: 0, top: 0, width: W, height: H }, baseUnit: 8 },
  );
  return slide;
}

function agendaItem(no, title, detail) {
  return row({ width: fill, height: hug, gap: 22, align: "start" }, [
    text(no, {
      width: fixed(72),
      height: hug,
      style: { fontFamily: F.display, fontSize: 34, bold: true, color: C.red },
    }),
    column({ width: fill, height: hug, gap: 4 }, [
      bodyText(title, { size: 28, bold: true }),
      bodyText(detail, { size: 20, color: C.muted, width: wrap(820) }),
    ]),
  ]);
}

function miniMetric(value, label, color = C.red) {
  return column({ width: fill, height: hug, gap: 4, align: "center" }, [
    text(value, {
      width: fill,
      height: hug,
      style: { fontFamily: F.display, fontSize: 44, bold: true, color },
    }),
    text(label, {
      width: fill,
      height: hug,
      style: { fontFamily: F.body, fontSize: 18, color: C.muted },
    }),
  ]);
}

function processStep(no, title, detail, color = C.red) {
  return column(
    {
      width: fill,
      height: fill,
      gap: 10,
      padding: { x: 18, y: 18 },
    },
    [
      text(no, {
        width: fixed(56),
        height: hug,
        style: { fontFamily: F.display, fontSize: 32, bold: true, color },
      }),
      bodyText(title, { size: 24, bold: true }),
      bodyText(detail, { size: 18, color: C.muted }),
    ],
  );
}

function tableCell(value, opts = {}) {
  return panel(
    {
      width: fill,
      height: fill,
      fill: opts.fill ?? C.white,
      line: stroke(opts.line ?? C.line),
      padding: { x: opts.x ?? 14, y: opts.y ?? 10 },
    },
    bodyText(value, {
      size: opts.size ?? 18,
      bold: opts.bold ?? false,
      color: opts.color ?? C.ink,
      lineHeight: 1.12,
    }),
  );
}

function logoCell(pathValue, label) {
  return column({ width: fill, height: fill, gap: 8, align: "center", justify: "center" }, [
    img(pathValue, { width: fixed(92), height: fixed(58), fit: "contain", alt: label }),
    text(label, {
      width: fill,
      height: hug,
      style: { fontFamily: F.body, fontSize: 15, bold: true, color: C.muted },
    }),
  ]);
}

async function buildDeck() {
  const templateBytes = fs.readFileSync(templatePath);
  const presentation = await PresentationFile.importPptx(templateBytes);
  for (let i = presentation.slides.count - 1; i >= 0; i -= 1) {
    presentation.slides.remove(i);
  }

  // 1. Cover
  {
    const slide = presentation.slides.add();
    slide.compose(
      layers({ width: fill, height: fill }, [
        img(A.campusWide, { width: fill, height: fill, fit: "cover", alt: "Ostim Teknik Üniversitesi yerleşkesi" }),
        shape({ width: fixed(920), height: fill, fill: C.redDark }),
        grid(
          {
            width: fill,
            height: fill,
            columns: [fr(0.82), fr(1.18)],
            rows: [auto, fr(1), auto],
            padding: { x: 84, y: 58 },
            columnGap: 60,
          },
          [
            img(A.logoWhite, { width: fixed(470), height: fixed(95), fit: "contain", alt: "Ostim Teknik Üniversitesi" }),
            text("Bitirme Projesi Sunumu", {
              width: fill,
              height: hug,
              style: { fontFamily: F.body, fontSize: 22, bold: true, color: "#F7DCE5" },
            }),
            column({ width: fill, height: fill, gap: 24, rowSpan: 1 }, [
              text("Zaman Sayar", {
                width: fill,
                height: hug,
                style: { fontFamily: F.display, fontSize: 88, bold: true, color: C.white },
              }),
              text("Bütünleşik Takvim, Görev, Not ve Sorumluluk Yönetimi Uygulamasının Tasarımı ve Gerçekleştirilmesi", {
                width: wrap(780),
                height: hug,
                style: { fontFamily: F.display, fontSize: 36, bold: true, color: "#FBE7EE", lineHeight: 1.08 },
              }),
              rule({ width: fixed(260), stroke: C.white, weight: 4 }),
              bodyText("Samed Alp Arslan\nYazılım Mühendisliği Bölümü\n220205012@ostimteknik.edu.tr", {
                size: 24,
                color: "#F7DCE5",
              }),
            ]),
            column({ width: fill, height: hug, gap: 4 }, [
              bodyText("Danışman: Dr. Öğr. Üyesi Ramin Abbaszadi", { size: 22, color: C.white }),
              bodyText("Ostim Teknik Üniversitesi | Mühendislik Fakültesi", { size: 18, color: "#F7DCE5" }),
              bodyText("05.05.2026", { size: 18, color: "#F7DCE5" }),
            ]),
          ],
        ),
      ]),
      { frame: { left: 0, top: 0, width: W, height: H }, baseUnit: 8 },
    );
  }

  // 2. Agenda
  contentSlide(presentation, 2, {
    section: "Sunum Planı",
    title: "Şablonun beklediği akademik akışa göre ilerleyeceğiz",
    subtitle: "Problemden tasarıma, gerçek uygulama modüllerinden doğrulamaya kadar projenin tamamı tek hikayede sunulmaktadır.",
    children: grid(
      {
        width: fill,
        height: fill,
        columns: [fr(1), fr(1)],
        columnGap: 70,
      },
      [
        column({ width: fill, height: fill, gap: 24, justify: "center" }, [
          agendaItem("01", "Giriş ve problem", "Dağınık görev, not, takvim ve sorumluluk verisinin oluşturduğu operasyonel yük."),
          agendaItem("02", "Literatür ve konumlandırma", "Görev yönetimi, OCR, doğal dil sorgulama ve RACI yaklaşımlarının kısa karşılaştırması."),
          agendaItem("03", "Yöntem ve mimari", "ASP.NET Core, SQL Server, Python OCR köprüsü ve Node.js tabanlı ZamanChat yapısı."),
          agendaItem("04", "Uygulama / demo ekranları", "Ana pano, OCR, ZamanChat, RACI, dinamik tablo, takvim, görev ve not ekranları."),
        ]),
        column({ width: fill, height: fill, gap: 28, justify: "center" }, [
          screenshot(A.dashboard, "Zaman Sayar ana ekranı", { height: fixed(480) }),
          row({ width: fill, height: hug, gap: 40, justify: "center" }, [
            miniMetric("8", "ana modül"),
            miniMetric("3", "özgün katkı", C.blue),
            miniMetric("0", "sahte ölçüm", C.green),
          ]),
        ]),
      ],
    ),
  });

  // 3. Motivation
  contentSlide(presentation, 3, {
    section: "Giriş ve Motivasyon",
    title: "Zaman Sayar, günlük iş takibini tek panelde toplar",
    subtitle: "Amaç, kullanıcının görev, takvim, not ve sorumluluk bilgisini farklı araçlar arasında kaybetmeden yönetebilmesidir.",
    children: grid(
      { width: fill, height: fill, columns: [fr(0.88), fr(1.12)], columnGap: 50 },
      [
        column({ width: fill, height: fill, gap: 26, justify: "center" }, [
          bodyText(
            "Modern küçük ekiplerde iş bilgisi takvim uygulamalarına, el yazısı notlara, e-posta eklerine, Excel dosyalarına ve mesajlaşma kayıtlarına dağılır.",
            { size: 29, lineHeight: 1.16 },
          ),
          bodyText(
            bullets([
              "Dağınıklık görev kaybı ve son tarih ihlali üretir.",
              "Sorumlulukların kimde olduğu geriye dönük izlenemez.",
              "Tekrarlı veri girişi zaman kaybı ve hata riskini artırır.",
              "SQL bilmeyen kullanıcı veriye erişmek için teknik desteğe ihtiyaç duyar.",
            ]),
            { size: 24, color: C.muted, lineHeight: 1.22 },
          ),
        ]),
        screenshot(A.dashboard, "Günlük Plan Panosu ekran görüntüsü"),
      ],
    ),
  });

  // 4. Problem definition
  contentSlide(presentation, 4, {
    section: "Problem Tanımı",
    title: "Çözülmek istenen ana sorun: kopuk iş akışı",
    subtitle: "Proje, tek bir özelliği değil; görev oluşumundan sorumluluk atamasına ve raporlamaya kadar bütün akışı hedefler.",
    children: grid(
      { width: fill, height: fill, columns: [fr(1), fr(1), fr(1)], columnGap: 26 },
      [
        panel({ width: fill, height: fill, fill: C.white, line: stroke(C.line), padding: { x: 28, y: 30 }, borderRadius: 8 },
          column({ width: fill, height: fill, gap: 18 }, [
            bodyText("1. Veri parçalanması", { size: 28, bold: true, color: C.red }),
            bodyText("Aynı iş; görsel, not, takvim kaydı, tablo ve görev listesi olarak ayrı ayrı tutulabilmektedir.", { size: 23, color: C.muted }),
          ])),
        panel({ width: fill, height: fill, fill: C.white, line: stroke(C.line), padding: { x: 28, y: 30 }, borderRadius: 8 },
          column({ width: fill, height: fill, gap: 18 }, [
            bodyText("2. Sorumluluk belirsizliği", { size: 28, bold: true, color: C.red }),
            bodyText("Responsible, Accountable, Consulted ve Informed rolleri çoğu zaman statik dosyalarda kalır.", { size: 23, color: C.muted }),
          ])),
        panel({ width: fill, height: fill, fill: C.white, line: stroke(C.line), padding: { x: 28, y: 30 }, borderRadius: 8 },
          column({ width: fill, height: fill, gap: 18 }, [
            bodyText("3. Erişim bariyeri", { size: 28, bold: true, color: C.red }),
            bodyText("Kullanıcı veritabanındaki bilgiyi görmek istediğinde çoğu kez SQL veya raporlama bilgisine ihtiyaç duyar.", { size: 23, color: C.muted }),
          ])),
      ],
    ),
  });

  // 5. Literature
  contentSlide(presentation, 5, {
    section: "Literatür Taraması",
    title: "Mevcut yaklaşımlar güçlü, fakat bütünleşik kullanımda boşluk bırakıyor",
    subtitle: "Zaman Sayar; görev yönetimi, OCR, doğal dil sorgulama ve RACI alanlarını tek uygulama bağlamında birleştirir.",
    children: grid(
      {
        width: fill,
        height: fill,
        columns: [fr(0.9), fr(1.1), fr(1.1), fr(1.1)],
        rows: [fixed(68), fixed(118), fixed(118), fixed(118), fixed(118)],
      },
      [
        tableCell("Alan", { fill: C.red, color: C.white, bold: true, size: 20 }),
        tableCell("Yaygın yaklaşım", { fill: C.red, color: C.white, bold: true, size: 20 }),
        tableCell("Sınırlılık", { fill: C.red, color: C.white, bold: true, size: 20 }),
        tableCell("Zaman Sayar konumu", { fill: C.red, color: C.white, bold: true, size: 20 }),
        tableCell("Görev yönetimi", { bold: true }),
        tableCell("Kanban, takvim, liste ve durum takibi ayrı modüller halinde sunulur."),
        tableCell("Görselden görev üretimi ve RACI entegrasyonu çoğu araçta temel akışın dışında kalır."),
        tableCell("Kanban, takvim, görev atama ve not modülleri aynı veri modeliyle ilişkilendirilir."),
        tableCell("OCR", { bold: true }),
        tableCell("Tesseract veya EasyOCR tek başına kullanılır; kalite girdi türüne bağlı değişir."),
        tableCell("Türkçe etiketler, tarih ve kişi alanları için ek kural katmanı gerekir."),
        tableCell("Çift motorlu aday üretimi ve Türkçe etiket eşanlamlılarıyla alan çıkarımı yapılır."),
        tableCell("Doğal dil sorgu", { bold: true }),
        tableCell("Text-to-SQL sistemleri kullanıcı talebini sorguya dönüştürmeye odaklanır."),
        tableCell("Yazma yetkisi güvenlik riski oluşturur; şema değişimleri kırılganlık yaratır."),
        tableCell("ZamanChat salt-okunur çalışır, canlı şema keşfi ve profil tespiti kullanır."),
        tableCell("RACI", { bold: true }),
        tableCell("Responsible, Accountable, Consulted, Informed rolleri genellikle tablo dokümanı olarak tutulur."),
        tableCell("Statik tablolar günlük iş panosuyla bağ kurmadığında güncelliğini kaybeder."),
        tableCell("RACI kayıtları görev panosu ve özetlerle birlikte operasyonel hale getirilir."),
      ],
    ),
  });

  // 6. Objective and scope
  contentSlide(presentation, 6, {
    section: "Yöntem / Yaklaşım",
    title: "Tasarım hedefi: tek panel, modüler yapı, izlenebilir veri",
    subtitle: "Uygulama mimarisi, her modülü bağımsız geliştirmeye izin verirken veriyi ortak SQL Server tabanında tutacak şekilde tasarlanmıştır.",
    children: grid(
      { width: fill, height: fill, columns: [fr(1.1), fr(0.9)], columnGap: 48 },
      [
        grid(
          {
            width: fill,
            height: fill,
            columns: [fr(1), fr(1)],
            rows: [fr(1), fr(1)],
            columnGap: 24,
            rowGap: 24,
          },
          [
            processStep("A", "Bütünleşik modüller", "Ana pano, görev, takvim, not, RACI, OCR, dinamik tablo ve hazır tablo yükleme aynı uygulamada toplanır."),
            processStep("B", "Otomatikleştirilmiş giriş", "OCR modülü görseldeki iş bilgisini atanacak görev kaydına dönüştürür.", C.blue),
            processStep("C", "Doğal dil erişimi", "ZamanChat veritabanını yazmadan, sadece okunabilir sonuçlar üretir.", C.green),
            processStep("D", "Esnek veri modeli", "JSON tabanlı dinamik tablolar farklı alan yapılarını yeniden derleme gerektirmeden saklar.", C.amber),
          ],
        ),
        screenshot(A.board, "Görev listesi ekran görüntüsü"),
      ],
    ),
  });

  // 7. Architecture
  contentSlide(presentation, 7, {
    section: "Sistem Mimarisi",
    title: "Uygulama dört ana katmanda çalışır",
    subtitle: "ASP.NET Core kullanıcı arayüzünü ve iş akışını yürütür; Python OCR ve Node.js ZamanChat ayrı hizmetler olarak konumlandırılır.",
    children: grid(
      { width: fill, height: fill, columns: [fr(1.1), fr(0.9)], columnGap: 46 },
      [
        column({ width: fill, height: fill, gap: 18, justify: "center" }, [
          panel({ width: fill, height: fixed(88), fill: C.red, padding: { x: 24, y: 20 }, borderRadius: 8 },
            bodyText("Tarayıcı: Razor View, Bootstrap, Chart.js", { size: 25, bold: true, color: C.white })),
          rule({ width: fixed(4), height: fixed(18), stroke: C.red, weight: 4 }),
          row({ width: fill, height: fixed(118), gap: 18 }, [
            panel({ width: fill, height: fill, fill: C.white, line: stroke(C.line), padding: { x: 20, y: 18 }, borderRadius: 8 },
              column({ width: fill, height: fill, gap: 8 }, [
                bodyText("ASP.NET Core 9 MVC", { size: 24, bold: true }),
                bodyText("Kontrolcüler, servisler, oturum ve statik dosyalar", { size: 18, color: C.muted }),
              ])),
            panel({ width: fill, height: fill, fill: C.white, line: stroke(C.line), padding: { x: 20, y: 18 }, borderRadius: 8 },
              column({ width: fill, height: fill, gap: 8 }, [
                bodyText("ZamanChat Node.js", { size: 24, bold: true }),
                bodyText("Express, Socket.IO, msnodesqlv8, salt-okunur sorgu", { size: 18, color: C.muted }),
              ])),
          ]),
          rule({ width: fixed(4), height: fixed(18), stroke: C.red, weight: 4 }),
          row({ width: fill, height: fixed(118), gap: 18 }, [
            panel({ width: fill, height: fill, fill: C.white, line: stroke(C.line), padding: { x: 20, y: 18 }, borderRadius: 8 },
              column({ width: fill, height: fill, gap: 8 }, [
                bodyText("Entity Framework Core 9", { size: 24, bold: true }),
                bodyText("ApplicationDbContext, migration, LINQ ve ilişkisel model", { size: 18, color: C.muted }),
              ])),
            panel({ width: fill, height: fill, fill: C.white, line: stroke(C.line), padding: { x: 20, y: 18 }, borderRadius: 8 },
              column({ width: fill, height: fill, gap: 8 }, [
                bodyText("Python OCR köprüsü", { size: 24, bold: true }),
                bodyText("Pillow, Tesseract, EasyOCR ve JSON çıktısı", { size: 18, color: C.muted }),
              ])),
          ]),
          rule({ width: fixed(4), height: fixed(18), stroke: C.red, weight: 4 }),
          panel({ width: fill, height: fixed(86), fill: C.ink, padding: { x: 24, y: 20 }, borderRadius: 8 },
            bodyText("Microsoft SQL Server: görev, takvim, not, RACI, dinamik tablo ve OCR günlükleri", { size: 23, bold: true, color: C.white })),
        ]),
        column({ width: fill, height: fill, gap: 18, justify: "center" }, [
          bodyText("Çözümde bağımlılıklar servis katmanıyla ayrılmıştır.", { size: 30, bold: true }),
          bodyText(
            bullets([
              "OCR çıktısı JSON olarak .NET tarafına döner.",
              "ZamanChat veritabanını canlı şema keşfiyle okur.",
              "Identity tabloları kullanıcı ve oturum yönetimini taşır.",
              "Dinamik tablo verileri JSON ile esnek saklanır.",
            ]),
            { size: 23, color: C.muted },
          ),
        ]),
      ],
    ),
  });

  // 8. Technologies
  contentSlide(presentation, 8, {
    section: "Kullanılan Teknolojiler",
    title: "Teknoloji seçimi üretilebilirlik ve sürdürülebilirlik üzerine kuruldu",
    subtitle: "Açık kaynak ve yerel çalıştırılabilir bileşenlerle, küçük ekipler için düşük maliyetli bir mimari hedeflendi.",
    children: grid(
      { width: fill, height: fill, columns: [fr(0.9), fr(1.1)], columnGap: 44 },
      [
        grid(
          { width: fill, height: fill, columns: [fr(1), fr(1)], rows: [fr(1), fr(1), fr(1), fr(1), fr(1)], columnGap: 18, rowGap: 12 },
          [
            logoCell(A.logos.dotnet, ".NET 9"),
            logoCell(A.logos.ef, "EF Core"),
            logoCell(A.logos.sql, "SQL Server"),
            logoCell(A.logos.python, "Python"),
            logoCell(A.logos.ocr, "OCR"),
            logoCell(A.logos.node, "Node.js"),
            logoCell(A.logos.socket, "Socket.IO"),
            logoCell(A.logos.js, "JavaScript"),
            logoCell(A.logos.chart, "Chart.js"),
            logoCell(A.logos.epplus, "EPPlus"),
          ],
        ),
        grid(
          { width: fill, height: fill, columns: [fr(0.8), fr(1.2), fr(1.5)], rows: [fixed(62), fixed(95), fixed(95), fixed(95), fixed(95), fixed(95)] },
          [
            tableCell("Katman", { fill: C.red, color: C.white, bold: true }),
            tableCell("Teknoloji", { fill: C.red, color: C.white, bold: true }),
            tableCell("Kullanım amacı", { fill: C.red, color: C.white, bold: true }),
            tableCell("Sunum", { bold: true }),
            tableCell("ASP.NET Core MVC, Razor, Bootstrap"),
            tableCell("Sayfa akışı, formlar, ana pano ve demo ekranları"),
            tableCell("Veri", { bold: true }),
            tableCell("EF Core 9, SQL Server, Identity"),
            tableCell("Kalıcı model, migration, kullanıcı/oturum altyapısı"),
            tableCell("OCR", { bold: true }),
            tableCell("Python, Pillow, Tesseract, EasyOCR"),
            tableCell("Görsel ön işleme, çoklu motor denemesi, JSON görev çıktısı"),
            tableCell("Sohbet", { bold: true }),
            tableCell("Node.js, Express, Socket.IO, msnodesqlv8"),
            tableCell("Salt-okunur doğal dil sorgu ve canlı şema keşfi"),
            tableCell("Aktarım", { bold: true }),
            tableCell("EPPlus, CSV/Excel, Newtonsoft.Json"),
            tableCell("Hazır tablo yükleme, dinamik tablo ve JSON veri alanları"),
          ],
        ),
      ],
    ),
  });

  // 9. OCR
  contentSlide(presentation, 9, {
    section: "Uygulama / OCR Modülü",
    title: "Görselden görev kaydı üretimi çift motorlu bir boru hattıyla yapılır",
    subtitle: "Kullanıcı bir görev görseli yükler; sistem metni okur, tarih/kişi/içerik alanlarını çıkarır ve veritabanına aktarılabilir görev nesnesi oluşturur.",
    children: grid(
      { width: fill, height: fill, columns: [fr(1.02), fr(0.98)], columnGap: 42 },
      [
        screenshot(A.ocr, "OCR ile Otomatik Görev Oluştur ekranı"),
        column({ width: fill, height: fill, gap: 22, justify: "center" }, [
          row({ width: fill, height: hug, gap: 18 }, [
            processStep("1", "Ön işleme", "RGB, gri tonlama, keskinleştirme ve ikilileştirme varyantları oluşturulur."),
            processStep("2", "Motor denemesi", "Tesseract ve EasyOCR aday metinleri üretir.", C.blue),
          ]),
          row({ width: fill, height: hug, gap: 18 }, [
            processStep("3", "Skorlama", "Etiket, Türkçe karakter, tarih ve içerik kalitesi birlikte değerlendirilir.", C.green),
            processStep("4", "JSON çıktı", "TaskContent, AssignedTo, AssignedBy ve TaskDueDate alanları döner.", C.amber),
          ]),
          panel({ width: fill, height: fixed(132), fill: "#111827", padding: { x: 20, y: 18 }, borderRadius: 8 },
            text("score = fieldQuality + textQuality * 0.20 + confidence * 15\nreturn { TaskContent, AssignedTo, AssignedBy, TaskDueDate }", {
              width: fill,
              height: hug,
              style: { fontFamily: F.mono, fontSize: 20, color: "#E5E7EB", lineHeight: 1.2 },
            })),
        ]),
      ],
    ),
  });

  // 10. ZamanChat
  contentSlide(presentation, 10, {
    section: "Uygulama / ZamanChat",
    title: "ZamanChat veritabanına doğal dille, salt-okunur erişim sağlar",
    subtitle: "Amaç, kullanıcının SQL bilmeden görev, takvim, not ve tablo verisini sorgulayabilmesidir; yazma niyetli istekler reddedilir.",
    children: grid(
      { width: fill, height: fill, columns: [fr(1), fr(1)], columnGap: 42 },
      [
        column({ width: fill, height: fill, gap: 20, justify: "center" }, [
          bodyText(
            bullets([
              "Express + Socket.IO üzerinde ayrı bir servis olarak çalışır.",
              "MSSQL şemasını INFORMATION_SCHEMA üzerinden canlı keşfeder.",
              "Türkçe modül adlarından profil tespiti yapar: Takvim, Not, RACI, Dinamik Tablo vb.",
              "Üç okuma modu sunar: özetle, yorumla, bütün bilgilerini yaz.",
              "INSERT, UPDATE, DELETE, DROP gibi yazma niyetlerini engeller.",
            ]),
            { size: 24, color: C.muted, lineHeight: 1.2 },
          ),
          panel({ width: fill, height: fixed(120), fill: "#111827", padding: { x: 20, y: 18 }, borderRadius: 8 },
            text("if (isWriteLike(userText)) {\n  return readOnlyRefusal();\n}", {
              width: fill,
              height: hug,
              style: { fontFamily: F.mono, fontSize: 22, color: "#E5E7EB", lineHeight: 1.2 },
            })),
        ]),
        screenshot(A.chatbot, "ZamanChat ekran görüntüsü"),
      ],
    ),
  });

  // 11. RACI
  contentSlide(presentation, 11, {
    section: "Uygulama / Sorumluluk Yönetimi",
    title: "RACI matrisi statik tablo olmaktan çıkarılıp iş akışına bağlanır",
    subtitle: "Her görevde sorumluluk rolünün açık biçimde tutulması, ekip içi hesap verebilirliği ve izlenebilirliği artırır.",
    children: grid(
      { width: fill, height: fill, columns: [fr(1.1), fr(0.9)], columnGap: 44 },
      [
        screenshot(A.raci, "RACI ekran görüntüsü"),
        column({ width: fill, height: fill, gap: 22, justify: "center" }, [
          grid(
            { width: fill, height: hug, columns: [fr(0.42), fr(1.4)], rows: [fixed(58), fixed(58), fixed(58), fixed(58)], rowGap: 10, columnGap: 14 },
            [
              tableCell("R", { fill: C.red, color: C.white, bold: true, size: 24 }),
              tableCell("Responsible: işi yapan / yürüten kişi"),
              tableCell("A", { fill: C.red, color: C.white, bold: true, size: 24 }),
              tableCell("Accountable: sonuçtan nihai sorumlu kişi"),
              tableCell("C", { fill: C.red, color: C.white, bold: true, size: 24 }),
              tableCell("Consulted: görüşü alınan kişi"),
              tableCell("I", { fill: C.red, color: C.white, bold: true, size: 24 }),
              tableCell("Informed: bilgilendirilen kişi"),
            ],
          ),
          bodyText("Bu yaklaşım RACI'yi rapor için hazırlanmış bir doküman değil, günlük görev yönetiminin parçası haline getirir.", {
            size: 26,
            bold: true,
          }),
        ]),
      ],
    ),
  });

  // 12. Dynamic tables
  contentSlide(presentation, 12, {
    section: "Uygulama / Dinamik Veri",
    title: "Dinamik tablolar ve hazır tablo yükleme esnek veri yönetimi sağlar",
    subtitle: "Kullanıcı, önceden sabitlenmiş alanlarla sınırlı kalmadan farklı veri tiplerini sisteme alabilir ve düzenleyebilir.",
    children: grid(
      { width: fill, height: fill, columns: [fr(1), fr(1)], rows: [fr(1), auto], columnGap: 28, rowGap: 18 },
      [
        screenshot(A.dynamicTable, "Dinamik tablo ekranı"),
        screenshot(A.uploadTable, "Hazır tablo yükleme ekranı"),
        row({ width: fill, height: hug, columnSpan: 2, gap: 24 }, [
          processStep("JSON", "Şemasız satır yapısı", "Farklı kolonlar tek modelde saklanabilir.", C.green),
          processStep("EPPlus", "Excel içe/dışa aktarımı", "Çalışma kitapları uygulama verisine dönüştürülür.", C.blue),
          processStep("CSV", "Pratik veri aktarımı", "Küçük ekiplerde yaygın dosya formatı desteklenir.", C.amber),
        ]),
      ],
    ),
  });

  // 13. Calendar/task/note
  contentSlide(presentation, 13, {
    section: "Uygulama / Çekirdek Modüller",
    title: "Takvim, görev ve not modülleri ortak günlük akışı tamamlar",
    subtitle: "Sistem, kullanıcının yapılacak işlerini hem tarih hem durum hem de bağlamsal not düzeyinde izlemesini sağlar.",
    children: grid(
      { width: fill, height: fill, columns: [fr(1.05), fr(0.95)], rows: [fr(1), fr(1)], columnGap: 28, rowGap: 22 },
      [
        screenshot(A.calendar, "Takvim ekranı", { name: "calendar-shot" }),
        screenshot(A.task, "Görevler ekranı", { name: "task-shot" }),
        screenshot(A.note, "Not ekranı", { name: "note-shot" }),
        column({ width: fill, height: fill, gap: 20, justify: "center" }, [
          bodyText("Kullanıcı için beklenen temel döngü:", { size: 29, bold: true }),
          bodyText(
            bullets([
              "Görev oluşturulur veya OCR ile çıkarılır.",
              "Takvimde tarihsel bağlama yerleştirilir.",
              "Notlarla karar ve açıklama izi korunur.",
              "Durum ve sorumluluk bilgisi panoda izlenir.",
            ]),
            { size: 23, color: C.muted },
          ),
        ]),
      ],
    ),
  });

  // 14. Validation
  contentSlide(presentation, 14, {
    section: "Doğrulama ve Bulgular",
    title: "Sunuma yazılan sonuçlar gerçek proje doğrulamalarına dayandırıldı",
    subtitle: "Temsilî OCR yüzdeleri kullanılmadı; ölçülmemiş performans değeri slaytlara eklenmedi.",
    children: grid(
      { width: fill, height: fill, columns: [fr(1.15), fr(0.85)], columnGap: 44 },
      [
        grid(
          { width: fill, height: fill, columns: [fr(0.9), fr(1.2), fr(1.2)], rows: [fixed(66), fixed(94), fixed(94), fixed(94), fixed(94)] },
          [
            tableCell("Kontrol", { fill: C.red, color: C.white, bold: true, size: 20 }),
            tableCell("Komut / kapsam", { fill: C.red, color: C.white, bold: true, size: 20 }),
            tableCell("Sonuç", { fill: C.red, color: C.white, bold: true, size: 20 }),
            tableCell(".NET derleme", { bold: true }),
            tableCell("dotnet build CRM_9/CRM_9.sln --no-restore"),
            tableCell("Başarılı: 0 hata, 0 uyarı"),
            tableCell("Python OCR betiği", { bold: true }),
            tableCell("python -m py_compile ocr_to_task.py"),
            tableCell("Başarılı: sözdizimi hatası yok"),
            tableCell("Node.js ZamanChat", { bold: true }),
            tableCell("node --check NodeBot/server.js"),
            tableCell("Başarılı: sözdizimi hatası yok"),
            tableCell("OCR doğruluğu", { bold: true }),
            tableCell("Etiketli test seti gerektirir"),
            tableCell("Ölçülmemiş yüzde verilmedi; gelecek çalışma olarak bırakıldı"),
          ],
        ),
        column({ width: fill, height: fill, gap: 24, justify: "center" }, [
          miniMetric("0", "build hatası", C.green),
          miniMetric("0", "sözdizimi hatası", C.green),
          bodyText("Bulguların güvenilirliği için slaytlarda yalnızca doğrulanmış çıktılar kullanıldı.", {
            size: 26,
            bold: true,
          }),
          bodyText("OCR başarımı için önerilen sonraki adım: en az 30 etiketli görselden oluşan küçük bir test setiyle alan bazlı doğruluk ölçümü yapmak.", {
            size: 21,
            color: C.muted,
          }),
        ]),
      ],
    ),
  });

  // 15. Results and future work
  contentSlide(presentation, 15, {
    section: "Sonuç ve Gelecek Çalışmalar",
    title: "Proje, kişisel ve küçük ekip iş yönetimi için uçtan uca çalışan bir temel sunar",
    subtitle: "Zaman Sayar'ın katkısı, modülleri yan yana koymaktan çok, veri girişinden sorgulamaya kadar akışı birbirine bağlamasıdır.",
    children: grid(
      { width: fill, height: fill, columns: [fr(1), fr(1)], columnGap: 44 },
      [
        column({ width: fill, height: fill, gap: 22, justify: "center" }, [
          bodyText("Öne çıkan katkılar", { size: 32, bold: true, color: C.red }),
          bodyText(
            bullets([
              "Takvim, görev, not, sorumluluk ve tablo yönetimi tek panelde birleştirildi.",
              "OCR ile görselden görev oluşturma iş akışı tasarlandı ve servis katmanına bağlandı.",
              "ZamanChat ile SQL bilmeden, salt-okunur veri sorgulama yaklaşımı geliştirildi.",
              "RACI matrisi operasyonel görev yönetimi nesnesi haline getirildi.",
            ]),
            { size: 23, color: C.muted },
          ),
          bodyText("Gelecek çalışmalar", { size: 32, bold: true, color: C.red }),
          bodyText(
            bullets([
              "OCR motor bağımlılıklarının kurulum paketine dahil edilmesi.",
              "Etiketli görsel test setiyle alan bazlı doğruluk ölçümü.",
              "ZamanChat için daha güçlü niyet sınıflandırma ve kullanıcı yetki katmanı.",
              "RACI değişiklik geçmişi ve çok kullanıcılı bildirim akışları.",
            ]),
            { size: 22, color: C.muted },
          ),
        ]),
        screenshot(A.stats, "İstatistik ekranı"),
      ],
    ),
  });

  // 16. Closing
  {
    const slide = presentation.slides.add();
    slide.compose(
      layers({ width: fill, height: fill }, [
        img(A.campusRight, { width: fill, height: fill, fit: "cover", alt: "Ostim Teknik Üniversitesi yerleşkesi" }),
        shape({ width: fill, height: fill, fill: C.redDark }),
        grid(
          { width: fill, height: fill, columns: [fr(1)], rows: [auto, fr(1), auto], padding: { x: 86, y: 64 } },
          [
            img(A.logoWhite, { width: fixed(430), height: fixed(88), fit: "contain", alt: "Ostim Teknik Üniversitesi" }),
            column({ width: fill, height: fill, gap: 24, justify: "center", align: "center" }, [
              text("Dinlediğiniz için teşekkürler", {
                width: fill,
                height: hug,
                style: { fontFamily: F.display, fontSize: 74, bold: true, color: C.white },
              }),
              text("Soru?", {
                width: fill,
                height: hug,
                style: { fontFamily: F.display, fontSize: 80, bold: true, color: "#FBE7EE" },
              }),
              bodyText("Samed Alp Arslan | 220205012@ostimteknik.edu.tr", { size: 24, color: "#F7DCE5" }),
            ]),
            text("Danışman: Dr. Öğr. Üyesi Ramin Abbaszadi", {
              width: fill,
              height: hug,
              style: { fontFamily: F.body, fontSize: 22, color: "#F7DCE5" },
            }),
          ],
        ),
      ]),
      { frame: { left: 0, top: 0, width: W, height: H }, baseUnit: 8 },
    );
  }

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.mkdirSync(previewDir, { recursive: true });
  fs.mkdirSync(layoutDir, { recursive: true });

  const pptxBlob = await PresentationFile.exportPptx(presentation);
  await pptxBlob.save(outputPath);
  fs.copyFileSync(outputPath, finalCopyPath);

  const savedBytes = fs.readFileSync(outputPath);
  const savedDeck = await PresentationFile.importPptx(savedBytes);
  for (let i = 0; i < savedDeck.slides.count; i += 1) {
    const slide = savedDeck.slides.getItem(i);
    const pngBlob = await savedDeck.export({ slide, format: "png" });
    const pngBuffer = Buffer.from(await pngBlob.arrayBuffer());
    fs.writeFileSync(path.join(previewDir, `slide-${String(i + 1).padStart(2, "0")}.png`), pngBuffer);
    const layout = await slide.export({ format: "layout" });
    fs.writeFileSync(path.join(layoutDir, `slide-${String(i + 1).padStart(2, "0")}.layout.json`), JSON.stringify(layout, null, 2), "utf8");
  }

  return {
    outputPath,
    finalCopyPath,
    previewDir,
    layoutDir,
    slideCount: presentation.slides.count,
  };
}

buildDeck()
  .then((result) => {
    console.log(JSON.stringify(result, null, 2));
  })
  .catch((error) => {
    console.error(error?.stack || error?.message || String(error));
    process.exit(1);
  });
