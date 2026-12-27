from functools import lru_cache
from pathlib import Path

from fpdf import FPDF

from app.constants import DocumentKind

FONTS_ROOT = Path(__file__).resolve().parent.parent / "assets" / "fonts"
FONT = "Manrope"
MARGIN = 20
FOOTER_HEIGHT = 20
HEADING_SPACE = 25

FILE_NAMES = {
    DocumentKind.TERMS: "regulamin",
    DocumentKind.PRIVACY: "polityka-prywatnosci",
}


class DocumentPdf(FPDF):
    def __init__(self, document):
        super().__init__(format="A4")
        self.document = document
        self.set_title(document.title)
        self.set_lang("pl")
        self.set_margin(MARGIN)
        self.set_auto_page_break(True, margin=FOOTER_HEIGHT)
        self.add_font(FONT, "", FONTS_ROOT / "Manrope-Regular.ttf")
        self.add_font(FONT, "B", FONTS_ROOT / "Manrope-Bold.ttf")

    def footer(self):
        self.set_y(-15)
        self.set_font(FONT, "", 8)
        self.cell(0, 5, f"{self.document.title}, wersja {self.document.version}, strona {self.page_no()} z {{nb}}", align="C")

    def write_block(self, text, size, style="", line_height=6, space_after=0):
        self.set_font(FONT, style, size)
        self.multi_cell(0, line_height, text, align="L", new_x="LMARGIN", new_y="NEXT")
        self.ln(space_after)


def _format_date(value):
    return f"{value.day}.{value.month:02}.{value.year}"


def pdf_file_name(document):
    return f"{FILE_NAMES[document.kind]}-{document.version}.pdf"


@lru_cache(maxsize=16)
def render_pdf(document):
    pdf = DocumentPdf(document)
    pdf.add_page()
    pdf.write_block(document.title, 20, style="B", line_height=10, space_after=1)
    pdf.write_block(f"Wersja {document.version}, obowiązuje od {_format_date(document.effective_from)}", 10)
    if document.draft:
        pdf.write_block("WERSJA ROBOCZA", 10, style="B")
    pdf.ln(6)

    for section in document.sections:
        if pdf.will_page_break(HEADING_SPACE):
            pdf.add_page()
        pdf.write_block(section["title"], 13, style="B", line_height=7, space_after=1)
        for paragraph in section["paragraphs"]:
            pdf.write_block(paragraph, 10.5, space_after=2)
        pdf.ln(3)

    return bytes(pdf.output())
