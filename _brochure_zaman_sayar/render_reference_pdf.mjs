import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const nodeModules = process.env.NODE_PATH
  ?? "C:\\Users\\90530\\.cache\\codex-runtimes\\codex-primary-runtime\\dependencies\\node\\node_modules";
const pdfjs = await import(pathToFileURL(path.join(nodeModules, "pdfjs-dist", "legacy", "build", "pdf.mjs")).href);
const canvasPkg = await import(pathToFileURL(path.join(nodeModules, "@napi-rs", "canvas", "index.js")).href);
const { createCanvas } = canvasPkg;

class NodeCanvasFactory {
  create(width, height) {
    const canvas = createCanvas(width, height);
    return { canvas, context: canvas.getContext("2d") };
  }
  reset(canvasAndContext, width, height) {
    canvasAndContext.canvas.width = width;
    canvasAndContext.canvas.height = height;
  }
  destroy(canvasAndContext) {
    canvasAndContext.canvas.width = 0;
    canvasAndContext.canvas.height = 0;
    canvasAndContext.canvas = null;
    canvasAndContext.context = null;
  }
}

const root = path.resolve(".");
const pdfPath = "C:\\Users\\90530\\Downloads\\Asistika_Broşür.pdf.pdf";
const outDir = path.join(root, "_brochure_zaman_sayar", "reference_render");
fs.mkdirSync(outDir, { recursive: true });

const pdf = await pdfjs.getDocument({
  data: new Uint8Array(fs.readFileSync(pdfPath)),
  useSystemFonts: true,
  disableFontFace: true,
}).promise;

for (let pageNo = 1; pageNo <= pdf.numPages; pageNo += 1) {
  const page = await pdf.getPage(pageNo);
  const viewport = page.getViewport({ scale: 2.2 });
  const canvasFactory = new NodeCanvasFactory();
  const canvasAndContext = canvasFactory.create(viewport.width, viewport.height);
  await page.render({
    canvasContext: canvasAndContext.context,
    viewport,
    canvasFactory,
  }).promise;
  fs.writeFileSync(
    path.join(outDir, `asistika-page-${String(pageNo).padStart(2, "0")}.png`),
    canvasAndContext.canvas.toBuffer("image/png"),
  );
  canvasFactory.destroy(canvasAndContext);
}

console.log(JSON.stringify({ pdfPath, pages: pdf.numPages, outDir }, null, 2));
