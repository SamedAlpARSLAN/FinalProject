import fs from "node:fs";
import path from "node:path";

import { PresentationFile } from "@oai/artifact-tool";

const workspace = path.resolve(".");
const pptxPath = path.join(workspace, "output", "output.pptx");
const previewDir = path.join(workspace, "scratch", "rendered_pptx");
const layoutDir = path.join(workspace, "scratch", "layouts");

fs.mkdirSync(previewDir, { recursive: true });
fs.mkdirSync(layoutDir, { recursive: true });

const deck = await PresentationFile.importPptx(fs.readFileSync(pptxPath));
for (let i = 0; i < deck.slides.count; i += 1) {
  const slide = deck.slides.getItem(i);
  const pngBlob = await deck.export({ slide, format: "png" });
  fs.writeFileSync(
    path.join(previewDir, `slide-${String(i + 1).padStart(2, "0")}.png`),
    Buffer.from(await pngBlob.arrayBuffer()),
  );
  const layout = await slide.export({ format: "layout" });
  fs.writeFileSync(
    path.join(layoutDir, `slide-${String(i + 1).padStart(2, "0")}.layout.json`),
    JSON.stringify(layout, null, 2),
    "utf8",
  );
}

console.log(
  JSON.stringify(
    {
      pptxPath,
      slideCount: deck.slides.count,
      previewDir,
      layoutDir,
    },
    null,
    2,
  ),
);
