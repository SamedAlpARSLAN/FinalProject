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
    due_date_iso = extract_due_date(raw_text)
    assigned_to = extract_assigned_to(raw_text)
    assigned_by = extract_person(raw_text, ["atayan", "veren", "assigned by"])
    task_content = extract_task_content(raw_text)
    due_date_display = format_due_date_for_notes(due_date_iso)
    assigned_display = assigned_to if assigned_to else "Belirtilmedi"
    task_content_display = task_content if task_content else "Belirtilmedi"

    notes = (
        "OCR ile otomatik çıkarıldı. Lütfen kontrol edin.\n"
        f"Teslim Tarihi: {due_date_display} | "
        f"Atanan: {assigned_display} | "
        f"İçerik: {task_content_display}"
    )

    return {
        "IsSuccess": True,
        "ErrorMessage": "",
        "TaskContent": task_content,
        "AssignedTo": assigned_to,
        "AssignedBy": assigned_by,
        "TaskDueDate": due_date_iso,
        "TaskNotes": notes,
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


def format_due_date_for_notes(due_date_iso: Optional[str]) -> str:
    if not due_date_iso:
        return "Belirtilmedi"

    try:
        return datetime.fromisoformat(due_date_iso).strftime("%d.%m.%Y")
    except ValueError:
        return due_date_iso


def extract_labeled_value(raw_text: str, labels):
    compact_text = re.sub(r"\s+", " ", raw_text)
    escaped_labels = "|".join(re.escape(label) for label in labels)
    all_boundary_labels = [
        "teslim tarihi",
        "deadline",
        "due date",
        "atanan",
        "sorumlu",
        "assigned to",
        "içerik",
        "icerik",
        "görev",
        "task",
    ]
    boundary_labels = "|".join(re.escape(label) for label in all_boundary_labels)

    patterns = [
        rf"(?:^|[\n|])\s*(?:{escaped_labels})\s*[:=-]\s*(.+?)(?=\s*(?:[|]|\n|(?:{boundary_labels})\s*[:=-])|$)",
        rf"(?:{escaped_labels})\s*[:=-]\s*(.+?)(?=\s*(?:[|]|\n|(?:{boundary_labels})\s*[:=-])|$)",
    ]

    for candidate_text in [raw_text, compact_text]:
        for pattern in patterns:
            match = re.search(pattern, candidate_text, re.IGNORECASE)
            if not match:
                continue

            value = re.sub(r"\s+", " ", match.group(1)).strip(" |\"'“”")
            if value:
                return value

    return ""


def extract_due_date(raw_text: str):
    labeled_due_date = extract_labeled_value(raw_text, ["teslim tarihi", "deadline", "due date"])
    if labeled_due_date:
        parsed_due_date = extract_date(labeled_due_date)
        if parsed_due_date:
            return parsed_due_date

    return extract_date(raw_text)


def extract_assigned_to(raw_text: str):
    labeled_assigned_to = extract_labeled_value(raw_text, ["atanan", "sorumlu", "assigned to"])
    if labeled_assigned_to:
        return labeled_assigned_to

    return extract_person(raw_text, ["atanan", "sorumlu", "kişi", "assigned to"])


def extract_person(raw_text: str, keywords):
    boundary_labels = "|".join(
        re.escape(label)
        for label in ["teslim tarihi", "deadline", "due date", "atanan", "sorumlu", "assigned to", "içerik", "icerik", "görev", "task"]
    )

    for keyword in keywords:
        match = re.search(
            rf"{keyword}\s*[:=-]\s*(.+?)(?=\s*(?:[|]|\n|(?:{boundary_labels})\s*[:=-])|$)",
            raw_text,
            re.IGNORECASE,
        )
        if match:
            value = re.sub(r"\s+", " ", match.group(1)).strip(" |\"'“”")
            if value:
                return value
            
    return ""


def extract_task_content(raw_text: str):
    labeled_content = extract_labeled_value(raw_text, ["içerik", "icerik", "görev", "task"])
    if labeled_content:
        return labeled_content[:500]
    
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