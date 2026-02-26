#!/usr/bin/env python3
import argparse
import json
import os
import re
import shutil
from datetime import datetime
from typing import Optional

from PIL import Image, UnidentifiedImageError  # type: ignore


def output(payload: dict, exit_code: int = 0):
    print(json.dumps(payload, ensure_ascii=False), flush=True)
    raise SystemExit(exit_code)


def success_payload(raw_text: str, engine: str, confidence: float):
    due_date_iso = extract_date(raw_text)
    assigned_to = extract_person(raw_text, ["atanan", "sorumlu", "kişi", "assigned to"])
    assigned_by = extract_person(raw_text, ["atayan", "veren", "assigned by"])
    task_content = extract_task_content(raw_text)

    return {
        "IsSuccess": True,
        "ErrorMessage": "",
        "TaskContent": task_content,
        "AssignedTo": assigned_to,
        "AssignedBy": assigned_by,
        "TaskDueDate": due_date_iso,
        "TaskNotes": "OCR ile otomatik çıkarıldı. Lütfen kontrol edin.\n\n" + raw_text[:4000],
        "RawText": raw_text,
        "Engine": engine,
        "Confidence": confidence,
    }


def error_payload(message: str):
    return {
        "IsSuccess": False,
        "ErrorMessage": message,
        "TaskContent": "",
        "AssignedTo": "",
        "AssignedBy": "",
        "TaskDueDate": None,
        "TaskNotes": "",
        "RawText": "",
        "Engine": "none",
        "Confidence": 0.0,
    }



def validate_image(image_path: str):
    if not os.path.exists(image_path):
        output(error_payload(f"Görsel bulunamadı: {image_path}"), 1)

    try:
        with Image.open(image_path) as img:
            img.verify()
    except (UnidentifiedImageError, OSError) as ex:
        output(error_payload(f"Yüklenen dosya geçerli bir görsel değil veya bozuk: {str(ex)}"), 1)

def read_with_easyocr(image_path: str):
    import easyocr  # type: ignore
    import numpy as np  # type: ignore

    reader = easyocr.Reader(["tr", "en"], gpu=False, verbose=False)
    

    with Image.open(image_path) as image:
        rgb_image = image.convert("RGB")
        image_array = np.array(rgb_image)

    result = reader.readtext(image_array)

    if result is None:
        raise RuntimeError("EasyOCR görüntüyü işleyemedi (None döndü).")

    lines = [r[1] for r in result if isinstance(r, (list, tuple)) and len(r) >= 3]
    confidence_values = [float(r[2]) for r in result if isinstance(r, (list, tuple)) and len(r) >= 3]
    confidence = sum(confidence_values) / len(confidence_values) if confidence_values else 0.0
    return "\n".join(lines), confidence, "easyocr"


def resolve_tesseract_cmd(tesseract_cmd: Optional[str]) -> Optional[str]:
    if tesseract_cmd:
        if os.path.isabs(tesseract_cmd):
            return tesseract_cmd if os.path.exists(tesseract_cmd) else None
        return tesseract_cmd

    env_cmd = os.environ.get("TESSERACT_CMD") or os.environ.get("TESSERACT_PATH")
    if env_cmd:
        if os.path.isabs(env_cmd):
            return env_cmd if os.path.exists(env_cmd) else None
        return env_cmd

    path_cmd = shutil.which("tesseract")
    if path_cmd:
        return path_cmd

    common_paths = [
        r"C:\Program Files\Tesseract-OCR\tesseract.exe",
        r"C:\Program Files (x86)\Tesseract-OCR\tesseract.exe",
        "/usr/bin/tesseract",
        "/usr/local/bin/tesseract",
        "/opt/homebrew/bin/tesseract",
    ]

    for candidate in common_paths:
        if os.path.exists(candidate):
            return candidate

    return None


def read_with_tesseract(image_path: str, tesseract_cmd: Optional[str] = None):
    import pytesseract  # type: ignore
    

    resolved_tesseract_cmd = resolve_tesseract_cmd(tesseract_cmd)
    if resolved_tesseract_cmd:
        pytesseract.pytesseract.tesseract_cmd = resolved_tesseract_cmd

    with Image.open(image_path) as image:
        text = pytesseract.image_to_string(image, lang="tur+eng")
    return text, 0.0, "tesseract"


def extract_date(raw_text: str):
    patterns = [
        r"(\d{1,2}[./-]\d{1,2}[./-]\d{2,4})",
        r"(\d{4}[./-]\d{1,2}[./-]\d{1,2})",
    ]
    for pattern in patterns:
        match = re.search(pattern, raw_text)
        if match:
            candidate = match.group(1)
            for fmt in ["%d.%m.%Y", "%d/%m/%Y", "%d-%m-%Y", "%Y-%m-%d", "%d.%m.%y", "%d/%m/%y"]:
                try:
                    parsed = datetime.strptime(candidate, fmt)
                    return parsed.isoformat()
                except ValueError:
                    continue
    return None


def extract_person(raw_text: str, keywords):
    for keyword in keywords:
        match = re.search(rf"{keyword}\s*[:=-]\s*([A-Za-zÇĞİÖŞÜçğıöşü\s\.]+)", raw_text, re.IGNORECASE)
        if match:
            return match.group(1).strip()
    return ""


def extract_task_content(raw_text: str):
    lines = [l.strip() for l in raw_text.splitlines() if l.strip()]
    if not lines:
        return "OCR metni okunamadı"

    priority_line = next((line for line in lines if len(line) > 10), lines[0])
    cleaned = re.sub(r"^(görev|iş|task)\s*[:=-]\s*", "", priority_line, flags=re.IGNORECASE)
    return cleaned[:500]


def main():
    os.environ.setdefault("PYTHONIOENCODING", "utf-8")

    parser = argparse.ArgumentParser()
    parser.add_argument("--image", required=True)
    parser.add_argument("--tesseract-cmd", required=False, default=None)
    args = parser.parse_args()

    validate_image(args.image)

    easyocr_error = None
    tesseract_error = None

    try:
        text, confidence, engine = read_with_easyocr(args.image)
        return output(success_payload(text, engine, confidence), 0)
    except Exception as ex:
        easyocr_error = str(ex)

    try:
        text, confidence, engine = read_with_tesseract(args.image, args.tesseract_cmd)
        return output(success_payload(text, engine, confidence), 0)
    except Exception as ex:
        tesseract_error = str(ex)

    message = (
        "OCR başarısız. EasyOCR ve Tesseract birlikte çalışmadı. "
        "Çözüm: (1) 'python -m pip install -r Python/requirements.txt' çalıştırın, "
        "(2) Tesseract OCR kurup PATH'e ekleyin veya appsettings'e Ocr:TesseractPath yazın."
    )

    details = f" EasyOCR: {easyocr_error}. Tesseract: {tesseract_error}."
    output(error_payload(message + details), 1)


if __name__ == "__main__":
    try:
        main()
    except SystemExit:
        raise
    except Exception as ex:
        output(error_payload(f"Beklenmeyen OCR hatası: {str(ex)}"), 1)