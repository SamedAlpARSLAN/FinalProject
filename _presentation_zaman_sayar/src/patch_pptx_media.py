from __future__ import annotations

import shutil
import zipfile
from pathlib import Path


WORKSPACE = Path(__file__).resolve().parents[1]
PROJECT_ROOT = WORKSPACE.parent
PPTX = WORKSPACE / "output" / "output.pptx"
FINAL = PROJECT_ROOT / "Zaman_Sayar_Bitirme_Projesi_Sunum_Doldurulmus.pptx"

MEDIA_SOURCES = [
    WORKSPACE / "scratch" / "template_media" / "image5.png",  # cover campus
    WORKSPACE / "scratch" / "template_media" / "image1.png",  # white logo
    PROJECT_ROOT / "ANASAYFA1.png",
    PROJECT_ROOT / "ANASAYFA1.png",
    PROJECT_ROOT / "GOREVLISTESI1.png",
    PROJECT_ROOT / "TechnologyLogos" / "dotnet.png",
    PROJECT_ROOT / "TechnologyLogos" / "entity-framework.png",
    PROJECT_ROOT / "TechnologyLogos" / "sql-server.png",
    PROJECT_ROOT / "TechnologyLogos" / "python.png",
    PROJECT_ROOT / "TechnologyLogos" / "ocr.png",
    PROJECT_ROOT / "TechnologyLogos" / "nodejs.png",
    PROJECT_ROOT / "TechnologyLogos" / "socketio.png",
    PROJECT_ROOT / "TechnologyLogos" / "javascript.png",
    PROJECT_ROOT / "TechnologyLogos" / "chartjs.png",
    PROJECT_ROOT / "TechnologyLogos" / "epplus.png",
    PROJECT_ROOT / "OCRAnaekran.png",
    PROJECT_ROOT / "Chatbot.png",
    PROJECT_ROOT / "RACI.png",
    PROJECT_ROOT / "DinamikTablo.png",
    PROJECT_ROOT / "HazirTabloYukle1.png",
    PROJECT_ROOT / "Takvim.png",
    PROJECT_ROOT / "GorevGorevler.png",
    PROJECT_ROOT / "Not.png",
    PROJECT_ROOT / "İstatistik.png",
    WORKSPACE / "scratch" / "template_media" / "image6.png",  # closing campus
    WORKSPACE / "scratch" / "template_media" / "image1.png",  # white logo
]


def media_sort_key(name: str) -> int:
    stem = Path(name).stem
    if stem == "image":
        return 1
    return int(stem.replace("image", ""))


def patch_media(pptx_path: Path) -> None:
    tmp = pptx_path.with_suffix(".patched.pptx")
    with zipfile.ZipFile(pptx_path, "r") as zin:
        names = zin.namelist()
        media_names = sorted(
            [n for n in names if n.startswith("ppt/media/image") and n.endswith(".png")],
            key=media_sort_key,
        )
        if len(media_names) != len(MEDIA_SOURCES):
            raise RuntimeError(f"Expected {len(MEDIA_SOURCES)} media parts, found {len(media_names)}")

        source_by_part = {part: source for part, source in zip(media_names, MEDIA_SOURCES)}
        with zipfile.ZipFile(tmp, "w", compression=zipfile.ZIP_DEFLATED) as zout:
            for item in zin.infolist():
                data = source_by_part[item.filename].read_bytes() if item.filename in source_by_part else zin.read(item.filename)
                zout.writestr(item, data)

    tmp.replace(pptx_path)
    shutil.copyfile(pptx_path, FINAL)


if __name__ == "__main__":
    patch_media(PPTX)
    print(PPTX)
    print(FINAL)
