#!/usr/bin/env python3
import argparse
import json
import os
import re
import shutil
from datetime import datetime
from typing import Optional

from PIL import Image, ImageEnhance, ImageFilter, UnidentifiedImageError  # type: ignore


LABEL_BOUNDARIES = [
    "teslim tarihi",
    "deadline",
    "due date",
    "atanan",
    "sorumlu",
    "assigned to",
    "atayan",
    "veren",
    "assigned by",
    "içerik",
    "icerik",
    "görev",
    "gorev",
    "task",
]

STRUCTURED_LABEL_ALIASES = {
    "due_date": ["teslim tarihi", "deadline", "due date", "son tarih"],
    "assigned_to": ["atanan", "sorumlu", "assigned to", "gorevli", "görevli", "kisi", "kişi"],
    "assigned_by": ["atayan", "veren", "assigned by", "gorevi veren", "görevi veren"],
    "task_content": ["icerik", "içerik", "gorev", "görev", "task", "konu", "aciklama", "açıklama"],
}


def output(payload: dict, exit_code: int = 0):
    print(json.dumps(payload, ensure_ascii=False), flush=True)
    raise SystemExit(exit_code)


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


def success_payload(raw_text: str, engine: str, confidence: float):
    structured_fields = extract_structured_fields(raw_text)

    due_date_iso = extract_due_date(raw_text, structured_fields)
    assigned_to = extract_assigned_to(raw_text, structured_fields)
    assigned_by = extract_person(raw_text, ["atayan", "veren", "assigned by"], structured_fields)
    task_content = extract_task_content(raw_text, structured_fields)
    due_date_display = format_due_date_for_notes(due_date_iso)
    assigned_display = assigned_to if assigned_to else "Belirtilmedi"
    task_content_display = task_content if task_content else "Belirtilmedi"

    notes = f"Teslim Tarihi: {due_date_display} // Atanan: {assigned_display} // İçerik: {task_content_display}"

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



def validate_image(image_path: str):
    if not os.path.exists(image_path):
        output(error_payload(f"Görsel bulunamadı: {image_path}"), 1)

    try:
        with Image.open(image_path) as img:
            img.verify()
    except (UnidentifiedImageError, OSError) as ex:
        output(error_payload(f"Yüklenen dosya geçerli bir görsel değil veya bozuk: {str(ex)}"), 1)


def _get_resample_filter():
    resampling = getattr(Image, "Resampling", None)
    if resampling is not None:
        return resampling.LANCZOS
    return Image.LANCZOS


def _upscale_if_needed(image: Image.Image) -> Image.Image:
    width, height = image.size
    longest = max(width, height)

    if longest >= 1800:
        return image

    scale = 2.0 if longest < 1200 else 1.5
    new_width = max(1, int(width * scale))
    new_height = max(1, int(height * scale))
    return image.resize((new_width, new_height), _get_resample_filter())


def prepare_image_variants(image_path: str):
    with Image.open(image_path) as src:
        rgb_original = src.convert("RGB")

    base_images = {
        "original": rgb_original,
        "upscaled": _upscale_if_needed(rgb_original),
    }

    variants = {}
    for base_name, base_image in base_images.items():
        gray = ImageEnhance.Contrast(base_image.convert("L")).enhance(1.8)
        sharp = gray.filter(ImageFilter.SHARPEN)
        bw = sharp.point(lambda p: 255 if p > 150 else 0)

        variants[f"{base_name}_rgb"] = base_image
        variants[f"{base_name}_gray"] = gray
        variants[f"{base_name}_sharp"] = sharp
        variants[f"{base_name}_bw"] = bw

    return variants


def score_ocr_text(text: str) -> float:
    normalized = re.sub(r"\s+", " ", text or "").strip()
    if not normalized:
        return 0.0

    has_labels = sum(
        1
        for k in ["teslim tarihi", "atanan", "atayan", "icerik", "içerik", "task", "gorev"]
        if k in normalized.lower()
    )
    tr_chars = len(re.findall(r"[çğıöşüÇĞİÖŞÜ]", normalized))
    delimiter_artifacts = len(re.findall(r"(//|\|\|)", normalized))
    return len(normalized) + (has_labels * 40) + (tr_chars * 3) - (delimiter_artifacts * 15)


def normalize_label(label: str) -> str:
    normalized = label.casefold().replace("i̇", "i")
    normalized = (
        normalized.replace("ç", "c")
        .replace("ğ", "g")
        .replace("ı", "i")
        .replace("ö", "o")
        .replace("ş", "s")
        .replace("ü", "u")
    )
    normalized = re.sub(r"[^a-z0-9 ]+", " ", normalized)
    normalized = re.sub(r"\s+", " ", normalized).strip()
    return normalized


def clean_extracted_value(value: str, preserve_sentence_dot: bool = False) -> str:
    if not value:
        return ""

    cleaned = re.sub(r"\s+", " ", value).strip(" |\"'“”")
    boundary_pattern = "|".join(re.escape(label) for label in LABEL_BOUNDARIES)
    cleaned = re.split(
        rf"\s*(?://+|\|+)\s*(?=(?:{boundary_pattern})\s*[:=-])",
        cleaned,
        maxsplit=1,
        flags=re.IGNORECASE,
    )[0]
    cleaned = re.sub(r"(?:\s*(?:\|{1,2}|/{2,}|-{2,})\s*)+$", "", cleaned).strip()

    # OCR artifacts often leave trailing cursor-like underscores.
    cleaned = cleaned.rstrip("_")

    if preserve_sentence_dot:
        cleaned = cleaned.rstrip(" |/\\")
    else:
        cleaned = cleaned.rstrip(" |/\\.;,:-")

    return cleaned.strip()


def split_structured_segments(raw_text: str):
    if not raw_text:
        return []

    text = raw_text.replace("\r", "\n")
    text = re.sub(r"[¦｜‖]+", "|", text)

    # Split only by explicit delimiters. Do not split by newline, otherwise multi-word values get cut.
    segments = re.split(r"\s*(?:/{2,}|\|+)\s*", text)
    return [segment.strip() for segment in segments if segment and segment.strip()]


def resolve_structured_field_key(label: str) -> Optional[str]:
    normalized_label = normalize_label(label)

    for key, aliases in STRUCTURED_LABEL_ALIASES.items():
        for alias in aliases:
            normalized_alias = normalize_label(alias)
            if normalized_label == normalized_alias or normalized_label.startswith(normalized_alias):
                return key

    compact_label = normalized_label.replace(" ", "")
    if any(token in compact_label for token in ["teslim", "deadline", "duedate", "sontarih"]):
        return "due_date"
    if any(token in compact_label for token in ["atanan", "sorumlu", "assignedto"]):
        return "assigned_to"
    if any(token in compact_label for token in ["atayan", "veren", "assignedby"]):
        return "assigned_by"
    if any(token in compact_label for token in ["icer", "erik", "gorev", "task", "aciklama", "konu"]):
        return "task_content"

    return None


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


def score_structured_value(field_key: str, value: str) -> int:
    score = len(value)

    if field_key == "due_date":
        return score + (200 if extract_date(value) else -200)

    if field_key == "task_content":
        if re.search(r"[.!?…]$", value):
            score += 80
        if re.search(r"[:;,\-_]$", value):
            score -= 40
        if "|" in value or "//" in value:
            score -= 120
        if len(value) >= 8:
            score += 20

    if field_key in {"assigned_to", "assigned_by"}:
        words = [w for w in re.split(r"\s+", value) if w]
        if len(words) >= 2:
            score += 40

    return score


def extract_structured_fields(raw_text: str):
    structured = {}
    last_field_key = None

    for segment in split_structured_segments(raw_text):
        match = re.match(r"^\s*([^:=\-]{2,64}?)\s*[:=-]\s*(.+?)\s*$", segment)
        if match:
            field_key = resolve_structured_field_key(match.group(1))
            if field_key:
                value = clean_extracted_value(match.group(2), preserve_sentence_dot=True)
                if value:
                    existing_value = structured.get(field_key)
                    if existing_value is None or score_structured_value(field_key, value) > score_structured_value(field_key, existing_value):
                        structured[field_key] = value
                    last_field_key = field_key
                    continue

        continuation = clean_extracted_value(segment, preserve_sentence_dot=True)
        if not continuation:
            continue

        if last_field_key in {"assigned_to", "assigned_by", "task_content"} and last_field_key in structured:
            # Continue previous field if OCR split value across delimiters.
            merged = f"{structured[last_field_key]} {continuation}".strip()
            if score_structured_value(last_field_key, merged) >= score_structured_value(last_field_key, structured[last_field_key]):
                structured[last_field_key] = merged

    return structured


def extract_labeled_value(raw_text: str, labels):
    compact_text = re.sub(r"\s+", " ", raw_text)
    escaped_labels = "|".join(re.escape(label) for label in labels)
    boundary_labels = "|".join(re.escape(label) for label in LABEL_BOUNDARIES)

    patterns = [
        rf"(?:^|[\n|]|//)\s*(?:{escaped_labels})\s*[:=-]\s*(.+?)(?=\s*(?://+|\|+|(?:{boundary_labels})\s*[:=-])|$)",
        rf"(?:{escaped_labels})\s*[:=-]\s*(.+?)(?=\s*(?://+|\|+|(?:{boundary_labels})\s*[:=-])|$)",
    ]

    for candidate_text in [raw_text, compact_text]:
        for pattern in patterns:
            match = re.search(pattern, candidate_text, re.IGNORECASE)
            if not match:
                continue

            value = clean_extracted_value(match.group(1), preserve_sentence_dot=True)
            if value:
                return value

    return ""


def extract_due_date(raw_text: str, structured_fields=None):
    fields = structured_fields if structured_fields is not None else extract_structured_fields(raw_text)
    structured_due_date = fields.get("due_date")
    if structured_due_date:
        parsed_due_date = extract_date(structured_due_date)
        if parsed_due_date:
            return parsed_due_date

    labeled_due_date = extract_labeled_value(raw_text, ["teslim tarihi", "deadline", "due date"])
    if labeled_due_date:
        parsed_due_date = extract_date(labeled_due_date)
        if parsed_due_date:
            return parsed_due_date

    return extract_date(raw_text)


def extract_assigned_to(raw_text: str, structured_fields=None):
    fields = structured_fields if structured_fields is not None else extract_structured_fields(raw_text)
    structured_assigned_to = fields.get("assigned_to")
    if structured_assigned_to:
        return structured_assigned_to

    labeled_assigned_to = extract_labeled_value(raw_text, ["atanan", "sorumlu", "assigned to"])
    if labeled_assigned_to:
        return labeled_assigned_to

    return extract_person(raw_text, ["atanan", "sorumlu", "kişi", "assigned to"], fields)


def extract_person(raw_text: str, keywords, structured_fields=None):
    fields = structured_fields if structured_fields is not None else extract_structured_fields(raw_text)

    normalized_keywords = {normalize_label(keyword) for keyword in keywords}
    if normalized_keywords.intersection({"atayan", "veren", "assigned by"}):
        structured_assigned_by = fields.get("assigned_by")
        if structured_assigned_by:
            return structured_assigned_by
    if normalized_keywords.intersection({"atanan", "sorumlu", "assigned to", "kisi"}):
        structured_assigned_to = fields.get("assigned_to")
        if structured_assigned_to:
            return structured_assigned_to

    boundary_labels = "|".join(re.escape(label) for label in LABEL_BOUNDARIES)

    for keyword in keywords:
        match = re.search(
            rf"{keyword}\s*[:=-]\s*(.+?)(?=\s*(?://+|\|+|(?:{boundary_labels})\s*[:=-])|$)",
            raw_text,
            re.IGNORECASE,
        )
        if match:
            value = clean_extracted_value(match.group(1), preserve_sentence_dot=True)
            if value:
                return value

    return ""


def extract_task_content(raw_text: str, structured_fields=None):
    fields = structured_fields if structured_fields is not None else extract_structured_fields(raw_text)
    structured_content = fields.get("task_content")
    if structured_content:
        return structured_content

    labeled_content = extract_labeled_value(raw_text, ["içerik", "icerik", "görev", "task"])
    if labeled_content:
        return labeled_content.strip()

    if fields.get("due_date") or fields.get("assigned_to") or fields.get("assigned_by"):
        for segment in reversed(split_structured_segments(raw_text)):
            match = re.match(r"^\s*([^:=\-]{2,64}?)\s*[:=-]\s*(.+?)\s*$", segment)
            if not match:
                continue

            candidate_value = clean_extracted_value(match.group(2), preserve_sentence_dot=True)
            if not candidate_value:
                continue
            if extract_date(candidate_value):
                continue
            if candidate_value in fields.values():
                continue
            return candidate_value

    lines = [l.strip() for l in raw_text.splitlines() if l.strip()]
    if not lines:
        return "OCR metni okunamadı"

    priority_line = next((line for line in lines if len(line) > 10), lines[0])
    cleaned = re.sub(r"^(görev|iş|task)\s*[:=-]\s*", "", priority_line, flags=re.IGNORECASE)
    return cleaned.strip()


def format_due_date_for_notes(due_date_iso: Optional[str]) -> str:
    if not due_date_iso:
        return "Belirtilmedi"

    try:
        return datetime.fromisoformat(due_date_iso).strftime("%d.%m.%Y")
    except ValueError:
        return due_date_iso


def score_extraction_quality(text: str, engine: str, confidence: float) -> float:
    fields = extract_structured_fields(text)
    due = extract_due_date(text, fields)
    assigned_to = extract_assigned_to(text, fields)
    content = extract_task_content(text, fields)

    score = 0.0

    if due:
        score += 240
    if assigned_to:
        score += 200
    if content and content != "OCR metni okunamadı":
        score += 260
        score += min(len(content), 240)

    if content:
        if re.search(r"[.!?…]$", content):
            score += 80
        if re.search(r"[:;,\-_]$", content):
            score -= 60
        if "|" in content or "//" in content:
            score -= 180

    if assigned_to:
        words = [w for w in re.split(r"\s+", assigned_to) if w]
        if len(words) >= 2:
            score += 70
        elif len(words) == 1 and len(words[0]) <= 3:
            score -= 40

    if engine == "tesseract" and due and assigned_to and content:
        score += 30

    score += (score_ocr_text(text) * 0.20)
    score += (confidence * 15)

    return score


def read_with_easyocr(image_path: str):
    import easyocr  # type: ignore
    import numpy as np  # type: ignore

    reader = easyocr.Reader(["tr", "en"], gpu=False, verbose=False)
    variants = prepare_image_variants(image_path)

    best_text = ""
    best_conf = 0.0
    best_score = -1.0

    for _, image in variants.items():
        image_array = np.array(image.convert("RGB"))
        result = reader.readtext(image_array)

        if result is None:
            continue

        lines = [r[1] for r in result if isinstance(r, (list, tuple)) and len(r) >= 3 and str(r[1]).strip()]
        confidence_values = [float(r[2]) for r in result if isinstance(r, (list, tuple)) and len(r) >= 3]
        confidence = sum(confidence_values) / len(confidence_values) if confidence_values else 0.0
        text = "\n".join(lines)
        score = score_ocr_text(text)

        if score > best_score:
            best_text = text
            best_conf = confidence
            best_score = score

    if best_score < 0:
        raise RuntimeError("EasyOCR görüntüyü işleyemedi (None döndü).")

    return best_text, best_conf, "easyocr"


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

    variants = prepare_image_variants(image_path)
    best_text = ""
    best_score = -1.0

    psm_options = [6, 7, 11]

    for _, image in variants.items():
        for psm in psm_options:
            config = f"--oem 3 --psm {psm}"
            text = pytesseract.image_to_string(image, lang="tur+eng", config=config)
            score = score_ocr_text(text)
            if score > best_score:
                best_text = text
                best_score = score

    return best_text, 0.0, "tesseract"


def main():
    os.environ.setdefault("PYTHONIOENCODING", "utf-8")

    parser = argparse.ArgumentParser()
    parser.add_argument("--image", required=True)
    parser.add_argument("--tesseract-cmd", required=False, default=None)
    args = parser.parse_args()

    validate_image(args.image)

    easyocr_error = None
    tesseract_error = None

    candidates = []

    try:
        text, confidence, engine = read_with_tesseract(args.image, args.tesseract_cmd)
        candidates.append((text, confidence, engine))
    except Exception as ex:
        tesseract_error = str(ex)

    try:
        text, confidence, engine = read_with_easyocr(args.image)
        candidates.append((text, confidence, engine))
    except Exception as ex:
        easyocr_error = str(ex)

    if candidates:
        best_text, best_confidence, best_engine = max(
            candidates,
            key=lambda item: (
                score_extraction_quality(item[0], item[2], item[1]),
                score_ocr_text(item[0]),
            ),
        )
        return output(success_payload(best_text, best_engine, best_confidence), 0)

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
