from pathlib import Path

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor


OUTPUT = Path("bitirmeprojesiiçerik/British_Congress_Zaman_Sayar_Abstract_GONDERIME_HAZIR.docx")


TITLE = (
    "Design and Implementation of an Integrated Calendar, Task, Note, "
    "and Responsibility Management Application: Zaman Sayar"
)

AUTHOR = "Samed Alp Arslan"
AFFILIATION = (
    "Undergraduate Student, Department of Software Engineering, "
    "Faculty of Engineering, Ostim Technical University, Ankara, Türkiye"
)
EMAIL = "220205012@ostimteknik.edu.tr"

ABSTRACT = (
    "This study presents Zaman Sayar, an integrated web-based software system designed to reduce "
    "fragmentation in personal and small-team work management. The system combines calendar planning, "
    "task and subtask management, detailed task assignment, note taking, RACI-based responsibility "
    "mapping, dynamic tables, Excel/CSV import, statistical dashboards, OCR-supported task extraction "
    "from images, and a read-only natural language query assistant within a single operational panel. "
    "The application was developed using ASP.NET Core MVC and Razor for the presentation layer, Entity "
    "Framework Core and SQL Server for data persistence, Python with Tesseract/EasyOCR for OCR "
    "processing, and Node.js with Socket.IO for the ZamanChat assistant layer. The main engineering "
    "contribution of the study is not limited to combining multiple modules in one interface; it lies "
    "in organizing these modules around a traceable data model and controlled service interactions. "
    "The OCR workflow converts visual task information into structured task records, while ZamanChat "
    "supports read-only access to database information by rejecting write-oriented user intentions. "
    "The system was evaluated through module-level functional checks, interface outputs, architectural "
    "analysis, and local build verification with the .NET 9 SDK. The results indicate that Zaman Sayar "
    "provides a coherent and extensible software engineering foundation for task-time coordination, "
    "responsibility tracking, and practical information retrieval. Future improvements should focus "
    "on production-level authorization, automated testing, richer error monitoring, and broader user "
    "experience validation."
)

KEYWORDS = [
    "Software Engineering",
    "Task Management",
    "ASP.NET Core MVC",
    "OCR",
    "RACI",
    "SQL Server",
    "Natural Language Querying",
]


def set_cell_shading(cell, fill):
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:fill"), fill)
    tc_pr.append(shd)


def set_cell_margins(cell, top=100, start=120, bottom=100, end=120):
    tc = cell._tc
    tc_pr = tc.get_or_add_tcPr()
    tc_mar = tc_pr.first_child_found_in("w:tcMar")
    if tc_mar is None:
        tc_mar = OxmlElement("w:tcMar")
        tc_pr.append(tc_mar)
    for m, v in {"top": top, "start": start, "bottom": bottom, "end": end}.items():
        node = tc_mar.find(qn(f"w:{m}"))
        if node is None:
            node = OxmlElement(f"w:{m}")
            tc_mar.append(node)
        node.set(qn("w:w"), str(v))
        node.set(qn("w:type"), "dxa")


def set_font(run, size=11, bold=False, italic=False, color=None):
    run.font.name = "Times New Roman"
    run._element.rPr.rFonts.set(qn("w:eastAsia"), "Times New Roman")
    run.font.size = Pt(size)
    run.bold = bold
    run.italic = italic
    if color:
        run.font.color.rgb = RGBColor(*color)


def add_centered_paragraph(doc, text, size=11, bold=False, italic=False, color=None, after=3):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(after)
    p.paragraph_format.line_spacing = 1.0
    run = p.add_run(text)
    set_font(run, size=size, bold=bold, italic=italic, color=color)
    return p


def add_heading(doc, text):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(8)
    p.paragraph_format.space_after = Pt(4)
    run = p.add_run(text)
    set_font(run, size=11, bold=True)
    return p


def add_body_paragraph(doc, text):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    p.paragraph_format.first_line_indent = Cm(0)
    p.paragraph_format.space_after = Pt(6)
    p.paragraph_format.line_spacing = 1.08
    run = p.add_run(text)
    set_font(run, size=11)
    return p


def count_words(text):
    return len([w for w in text.replace("/", " ").split() if w.strip()])


def build():
    doc = Document()
    section = doc.sections[0]
    section.page_width = Cm(21.0)
    section.page_height = Cm(29.7)
    section.top_margin = Cm(2.5)
    section.bottom_margin = Cm(2.5)
    section.left_margin = Cm(2.5)
    section.right_margin = Cm(2.5)

    styles = doc.styles
    styles["Normal"].font.name = "Times New Roman"
    styles["Normal"]._element.rPr.rFonts.set(qn("w:eastAsia"), "Times New Roman")
    styles["Normal"].font.size = Pt(11)

    add_centered_paragraph(doc, "6th International British Congress", size=11, italic=True, color=(89, 89, 89), after=2)
    add_centered_paragraph(doc, TITLE, size=12, bold=True, after=8)
    add_centered_paragraph(doc, AUTHOR, size=11, bold=True, after=1)
    add_centered_paragraph(doc, AFFILIATION, size=11, after=1)
    add_centered_paragraph(
        doc,
        f"E-mail: {EMAIL} | Mobile Phone: +905300739694 | ORCID: 0009-0001-8341-5142",
        size=11,
        after=10,
    )

    add_heading(doc, "Abstract")
    add_body_paragraph(doc, ABSTRACT)

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    p.paragraph_format.space_before = Pt(2)
    p.paragraph_format.space_after = Pt(0)
    r = p.add_run("Keywords: ")
    set_font(r, size=11, bold=True)
    r = p.add_run(", ".join(KEYWORDS))
    set_font(r, size=11)

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    doc.save(OUTPUT)
    print(OUTPUT)
    print(f"Abstract word count: {count_words(ABSTRACT)}")


if __name__ == "__main__":
    build()
