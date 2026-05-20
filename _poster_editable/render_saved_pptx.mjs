import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const nodeModules = process.env.NODE_PATH
  ?? "C:\\Users\\90530\\.cache\\codex-runtimes\\codex-primary-runtime\\dependencies\\node\\node_modules";
const artifactToolPath = path.join(nodeModules, "@oai", "artifact-tool", "dist", "artifact_tool.mjs");
const { PresentationFile } = await import(pathToFileURL(artifactToolPath).href);

const root = path.resolve(".");
const pptxPath = path.join(root, "Zaman_Sayar_Sablon_Uyumlu_Gorsel_Poster_Duzenlenebilir.pptx");
const previewDir = path.join(root, "_poster_editable", "rendered");
const layoutDir = path.join(root, "_poster_editable", "layouts");

fs.mkdirSync(previewDir, { recursive: true });
fs.mkdirSync(layoutDir, { recursive: true });

const deck = await PresentationFile.importPptx(fs.readFileSync(pptxPath));
for (let i = 0; i < deck.slides.count; i += 1) {
  const slide = deck.slides.getItem(i);
  const pngBlob = await deck.export({ slide, format: "png" });
  fs.writeFileSync(
    path.join(previewDir, `poster-slide-${String(i + 1).padStart(2, "0")}.png`),
    Buffer.from(await pngBlob.arrayBuffer()),
  );
  const layout = await slide.export({ format: "layout" });
  fs.writeFileSync(
    path.join(layoutDir, `poster-slide-${String(i + 1).padStart(2, "0")}.layout.json`),
    JSON.stringify(layout, null, 2),
    "utf8",
  );
}

console.log(JSON.stringify({
  pptxPath,
  slideCount: deck.slides.count,
  previewDir,
  layoutDir,
}, null, 2));
