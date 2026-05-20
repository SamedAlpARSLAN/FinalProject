from __future__ import annotations

import re
import sys
import zipfile
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from xml.sax.saxutils import escape


@dataclass
class Heading:
    level: int
    text: str


@dataclass
class Paragraph:
    text: str


@dataclass
class Table:
    headers: list[str]
    rows: list[list[str]]


def split_table_row(line: str) -> list[str]:
    parts = [part.strip() for part in line.strip().strip("|").split("|")]
    return parts


def is_separator_row(cells: list[str]) -> bool:
    return all(re.fullmatch(r"[:\- ]+", cell or "-") is not None for cell in cells)


def parse_markdown(markdown_text: str) -> list[Heading | Paragraph | Table]:
    elements: list[Heading | Paragraph | Table] = []
    lines = markdown_text.splitlines()
    i = 0

    while i < len(lines):
        raw = lines[i]
        line = raw.rstrip()

        if not line.strip():
            i += 1
            continue

        heading_match = re.match(r"^(#{1,3})\s+(.*)$", line)
        if heading_match:
            level = len(heading_match.group(1))
            text = heading_match.group(2).strip()
            elements.append(Heading(level=level, text=text))
            i += 1
            continue

        if line.strip().startswith("|") and line.strip().endswith("|"):
            table_lines = [line.strip()]
            i += 1
            while i < len(lines):
                next_line = lines[i].strip()
                if next_line.startswith("|") and next_line.endswith("|"):
                    table_lines.append(next_line)
                    i += 1
                    continue
                break

            if len(table_lines) >= 2:
                header = split_table_row(table_lines[0])
                body_start = 1
                if is_separator_row(split_table_row(table_lines[1])):
                    body_start = 2
                rows = [split_table_row(row) for row in table_lines[body_start:]]
                elements.append(Table(headers=header, rows=rows))
                continue

            elements.append(Paragraph(text=table_lines[0]))
            continue

        paragraph_lines = [line.strip()]
        i += 1
        while i < len(lines):
            next_line = lines[i].rstrip()
            next_stripped = next_line.strip()
            if not next_stripped:
                break
            if re.match(r"^(#{1,3})\s+(.*)$", next_line):
                break
            if next_stripped.startswith("|") and next_stripped.endswith("|"):
                break
            paragraph_lines.append(next_stripped)
            i += 1

        paragraph_text = " ".join(paragraph_lines).strip()
        elements.append(Paragraph(text=paragraph_text))

    return elements


def build_paragraph_xml(text: str, style: str = "Normal", center: bool = False) -> str:
    safe_text = escape(text)
    justify = '<w:jc w:val="center"/>' if center else ""
    return (
        "<w:p>"
        "<w:pPr>"
        f'<w:pStyle w:val="{style}"/>'
        f"{justify}"
        "</w:pPr>"
        "<w:r>"
        f"<w:t xml:space=\"preserve\">{safe_text}</w:t>"
        "</w:r>"
        "</w:p>"
    )


def build_table_cell_xml(text: str, header: bool = False) -> str:
    safe_text = escape(text)
    shading = '<w:shd w:fill="D9EAF7"/>' if header else ""
    bold = "<w:b/>" if header else ""
    return (
        "<w:tc>"
        "<w:tcPr>"
        '<w:tcW w:w="0" w:type="auto"/>'
        f"{shading}"
        "</w:tcPr>"
        "<w:p>"
        "<w:pPr><w:pStyle w:val=\"TableText\"/></w:pPr>"
        "<w:r>"
        f"<w:rPr>{bold}</w:rPr>"
        f"<w:t xml:space=\"preserve\">{safe_text}</w:t>"
        "</w:r>"
        "</w:p>"
        "</w:tc>"
    )


def build_table_xml(table: Table) -> str:
    column_count = max(1, len(table.headers))
    grid_cols = "".join('<w:gridCol w:w="2400"/>' for _ in range(column_count))
    rows_xml = []

    header_cells = "".join(build_table_cell_xml(cell, header=True) for cell in table.headers)
    rows_xml.append(f"<w:tr>{header_cells}</w:tr>")

    for row in table.rows:
        normalized_row = row + [""] * (column_count - len(row))
        row_cells = "".join(build_table_cell_xml(cell) for cell in normalized_row[:column_count])
        rows_xml.append(f"<w:tr>{row_cells}</w:tr>")

    return (
        "<w:tbl>"
        "<w:tblPr>"
        '<w:tblStyle w:val="TableGrid"/>'
        '<w:tblW w:w="0" w:type="auto"/>'
        '<w:tblBorders>'
        '<w:top w:val="single" w:sz="8" w:space="0" w:color="4F81BD"/>'
        '<w:left w:val="single" w:sz="8" w:space="0" w:color="4F81BD"/>'
        '<w:bottom w:val="single" w:sz="8" w:space="0" w:color="4F81BD"/>'
        '<w:right w:val="single" w:sz="8" w:space="0" w:color="4F81BD"/>'
        '<w:insideH w:val="single" w:sz="4" w:space="0" w:color="A6A6A6"/>'
        '<w:insideV w:val="single" w:sz="4" w:space="0" w:color="A6A6A6"/>'
        "</w:tblBorders>"
        '<w:tblCellMar>'
        '<w:top w:w="90" w:type="dxa"/>'
        '<w:left w:w="90" w:type="dxa"/>'
        '<w:bottom w:w="90" w:type="dxa"/>'
        '<w:right w:w="90" w:type="dxa"/>'
        "</w:tblCellMar>"
        "</w:tblPr>"
        f"<w:tblGrid>{grid_cols}</w:tblGrid>"
        f"{''.join(rows_xml)}"
        "</w:tbl>"
    )


def build_document_xml(elements: list[Heading | Paragraph | Table]) -> str:
    body_parts: list[str] = []

    for index, element in enumerate(elements):
        if isinstance(element, Heading):
            if index == 0 and element.level == 1:
                body_parts.append(build_paragraph_xml(element.text, style="Title", center=True))
            else:
                style = {1: "Heading1", 2: "Heading2", 3: "Heading3"}.get(element.level, "Heading3")
                body_parts.append(build_paragraph_xml(element.text, style=style))
        elif isinstance(element, Paragraph):
            if element.text.startswith(("Hazırlayan:", "Danışman:")):
                body_parts.append(build_paragraph_xml(element.text, style="Meta", center=True))
            else:
                style = "Keywords" if element.text.startswith("Anahtar Kelimeler:") else "Normal"
                body_parts.append(build_paragraph_xml(element.text, style=style))
        else:
            body_parts.append(build_table_xml(element))

    sect_pr = (
        "<w:sectPr>"
        '<w:pgSz w:w="11906" w:h="16838"/>'
        '<w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="708" w:footer="708" w:gutter="0"/>'
        '<w:cols w:space="708"/>'
        '<w:docGrid w:linePitch="360"/>'
        "</w:sectPr>"
    )

    return (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<w:document xmlns:wpc="http://schemas.microsoft.com/office/word/2010/wordprocessingCanvas" '
        'xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006" '
        'xmlns:o="urn:schemas-microsoft-com:office:office" '
        'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" '
        'xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math" '
        'xmlns:v="urn:schemas-microsoft-com:vml" '
        'xmlns:wp14="http://schemas.microsoft.com/office/word/2010/wordprocessingDrawing" '
        'xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" '
        'xmlns:w10="urn:schemas-microsoft-com:office:word" '
        'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" '
        'xmlns:w14="http://schemas.microsoft.com/office/word/2010/wordml" '
        'xmlns:wpg="http://schemas.microsoft.com/office/word/2010/wordprocessingGroup" '
        'xmlns:wpi="http://schemas.microsoft.com/office/word/2010/wordprocessingInk" '
        'xmlns:wne="http://schemas.microsoft.com/office/word/2006/wordml" '
        'xmlns:wps="http://schemas.microsoft.com/office/word/2010/wordprocessingShape" '
        'mc:Ignorable="w14 wp14">'
        f"<w:body>{''.join(body_parts)}{sect_pr}</w:body>"
        "</w:document>"
    )


def build_styles_xml() -> str:
    return """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:docDefaults>
    <w:rPrDefault>
      <w:rPr>
        <w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:eastAsia="Times New Roman" w:cs="Times New Roman"/>
        <w:sz w:val="24"/>
        <w:szCs w:val="24"/>
        <w:lang w:val="tr-TR"/>
      </w:rPr>
    </w:rPrDefault>
    <w:pPrDefault>
      <w:pPr>
        <w:spacing w:after="120" w:line="360" w:lineRule="auto"/>
      </w:pPr>
    </w:pPrDefault>
  </w:docDefaults>
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal">
    <w:name w:val="Normal"/>
    <w:qFormat/>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Title">
    <w:name w:val="Title"/>
    <w:basedOn w:val="Normal"/>
    <w:qFormat/>
    <w:pPr>
      <w:spacing w:before="120" w:after="240"/>
      <w:jc w:val="center"/>
    </w:pPr>
    <w:rPr>
      <w:b/>
      <w:sz w:val="30"/>
      <w:szCs w:val="30"/>
    </w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading1">
    <w:name w:val="heading 1"/>
    <w:basedOn w:val="Normal"/>
    <w:next w:val="Normal"/>
    <w:qFormat/>
    <w:pPr>
      <w:spacing w:before="240" w:after="120"/>
    </w:pPr>
    <w:rPr>
      <w:b/>
      <w:sz w:val="28"/>
      <w:szCs w:val="28"/>
      <w:color w:val="1F497D"/>
    </w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading2">
    <w:name w:val="heading 2"/>
    <w:basedOn w:val="Normal"/>
    <w:next w:val="Normal"/>
    <w:qFormat/>
    <w:pPr>
      <w:spacing w:before="180" w:after="90"/>
    </w:pPr>
    <w:rPr>
      <w:b/>
      <w:sz w:val="26"/>
      <w:szCs w:val="26"/>
      <w:color w:val="2F5496"/>
    </w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading3">
    <w:name w:val="heading 3"/>
    <w:basedOn w:val="Normal"/>
    <w:next w:val="Normal"/>
    <w:qFormat/>
    <w:pPr>
      <w:spacing w:before="120" w:after="60"/>
    </w:pPr>
    <w:rPr>
      <w:b/>
      <w:sz w:val="24"/>
      <w:szCs w:val="24"/>
    </w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Keywords">
    <w:name w:val="Keywords"/>
    <w:basedOn w:val="Normal"/>
    <w:rPr>
      <w:i/>
    </w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Meta">
    <w:name w:val="Meta"/>
    <w:basedOn w:val="Normal"/>
    <w:pPr>
      <w:spacing w:after="60"/>
      <w:jc w:val="center"/>
    </w:pPr>
    <w:rPr>
      <w:b/>
      <w:sz w:val="24"/>
      <w:szCs w:val="24"/>
    </w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="TableText">
    <w:name w:val="Table Text"/>
    <w:basedOn w:val="Normal"/>
    <w:pPr>
      <w:spacing w:after="0" w:line="300" w:lineRule="auto"/>
    </w:pPr>
    <w:rPr>
      <w:sz w:val="22"/>
      <w:szCs w:val="22"/>
    </w:rPr>
  </w:style>
</w:styles>
"""


def build_content_types_xml() -> str:
    return """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
  <Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
  <Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>
</Types>
"""


def build_root_rels_xml() -> str:
    return """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>
</Relationships>
"""


def build_document_rels_xml() -> str:
    return """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"></Relationships>
"""


def build_core_xml(title: str) -> str:
    created = datetime.now(timezone.utc).replace(microsecond=0).isoformat()
    safe_title = escape(title)
    return f"""<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties"
 xmlns:dc="http://purl.org/dc/elements/1.1/"
 xmlns:dcterms="http://purl.org/dc/terms/"
 xmlns:dcmitype="http://purl.org/dc/dcmitype/"
 xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <dc:title>{safe_title}</dc:title>
  <dc:creator>OpenAI Codex</dc:creator>
  <cp:lastModifiedBy>OpenAI Codex</cp:lastModifiedBy>
  <dcterms:created xsi:type="dcterms:W3CDTF">{created}</dcterms:created>
  <dcterms:modified xsi:type="dcterms:W3CDTF">{created}</dcterms:modified>
</cp:coreProperties>
"""


def build_app_xml() -> str:
    return """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"
 xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes">
  <Application>Microsoft Office Word</Application>
</Properties>
"""


def write_docx(output_path: Path, document_xml: str, styles_xml: str, title: str) -> None:
    output_path.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(output_path, "w", compression=zipfile.ZIP_DEFLATED) as archive:
        archive.writestr("[Content_Types].xml", build_content_types_xml())
        archive.writestr("_rels/.rels", build_root_rels_xml())
        archive.writestr("docProps/core.xml", build_core_xml(title))
        archive.writestr("docProps/app.xml", build_app_xml())
        archive.writestr("word/document.xml", document_xml)
        archive.writestr("word/styles.xml", styles_xml)
        archive.writestr("word/_rels/document.xml.rels", build_document_rels_xml())


def main() -> int:
    base_dir = Path.cwd()
    input_path = Path(sys.argv[1]) if len(sys.argv) > 1 else base_dir / "CRM_9_Akademik_Makale.md"
    output_path = Path(sys.argv[2]) if len(sys.argv) > 2 else base_dir / "CRM_9_Akademik_Makale.docx"

    markdown_text = input_path.read_text(encoding="utf-8")
    elements = parse_markdown(markdown_text)
    if not elements or not isinstance(elements[0], Heading):
        raise ValueError("Markdown dosyasi bir baslikla baslamalidir.")

    title = elements[0].text
    document_xml = build_document_xml(elements)
    styles_xml = build_styles_xml()
    write_docx(output_path, document_xml, styles_xml, title)

    print(f"Olusturuldu: {output_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
