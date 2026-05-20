import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const nodeModules = process.env.NODE_PATH
  ?? "C:\\Users\\90530\\.cache\\codex-runtimes\\codex-primary-runtime\\dependencies\\node\\node_modules";
const artifactToolPath = path.join(nodeModules, "@oai", "artifact-tool", "dist", "artifact_tool.mjs");
const { PresentationFile } = await import(pathToFileURL(artifactToolPath).href);

const root = path.resolve(".");
const cleanPath = path.join(root, "Zaman_Sayar_A4_Uc_Kirim_Brosur_Duzenlenebilir_Temiz.pptx");
const fallbackPath = path.join(root, "Zaman_Sayar_A4_Uc_Kirim_Brosur_Duzenlenebilir.pptx");
const pptxPath = fs.existsSync(cleanPath) ? cleanPath : fallbackPath;
const previewDir = path.join(root, "_brochure_zaman_sayar", "rendered");
const layoutDir = path.join(root, "_brochure_zaman_sayar", "layouts");
fs.mkdirSync(previewDir, { recursive: true });
fs.mkdirSync(layoutDir, { recursive: true });

const deck = await PresentationFile.importPptx(fs.readFileSync(pptxPath));
const names = ["dis-yuz", "ic-yuz"];
for (let i = 0; i < deck.slides.count; i += 1) {
  const slide = deck.slides.getItem(i);
  const pngBlob = await deck.export({ slide, format: "png" });
  fs.writeFileSync(
    path.join(previewDir, `brochure-${String(i + 1).padStart(2, "0")}-${names[i] ?? "sayfa"}.png`),
    Buffer.from(await pngBlob.arrayBuffer()),
  );
  const layout = await slide.export({ format: "layout" });
  fs.writeFileSync(
    path.join(layoutDir, `brochure-${String(i + 1).padStart(2, "0")}.layout.json`),
    JSON.stringify(layout, null, 2),
    "utf8",
  );
}

console.log(JSON.stringify({ pptxPath, slideCount: deck.slides.count, previewDir, layoutDir }, null, 2));
