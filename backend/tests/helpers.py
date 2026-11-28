from io import BytesIO

from pypdf import PdfWriter


def text_pdf(text: str) -> bytes:
    """Build a minimal single-page PDF containing real, extractable text."""
    return lines_pdf([text])


def lines_pdf(lines: list[str]) -> bytes:
    """Single-page PDF with one text line per entry (no parentheses or backslashes)."""
    body = " T* ".join(f"({line}) Tj" for line in lines)
    stream = f"BT /F1 11 Tf 50 740 Td 15 TL {body} ET".encode()
    objs = [
        b"<</Type/Catalog/Pages 2 0 R>>",
        b"<</Type/Pages/Kids[3 0 R]/Count 1>>",
        b"<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents 4 0 R"
        b"/Resources<</Font<</F1 5 0 R>>>>>>",
        b"<</Length %d>>stream\n" % len(stream) + stream + b"\nendstream",
        b"<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>",
    ]
    out = b"%PDF-1.4\n"
    offsets = []
    for i, obj in enumerate(objs, 1):
        offsets.append(len(out))
        out += b"%d 0 obj\n" % i + obj + b"\nendobj\n"
    xref = len(out)
    out += b"xref\n0 %d\n0000000000 65535 f \n" % (len(objs) + 1)
    for off in offsets:
        out += b"%010d 00000 n \n" % off
    out += b"trailer\n<</Size %d/Root 1 0 R>>\nstartxref\n%d\n%%%%EOF" % (len(objs) + 1, xref)
    return out


def blank_pdf() -> bytes:
    """A valid PDF with no text, standing in for a scanned resume."""
    buf = BytesIO()
    writer = PdfWriter()
    writer.add_blank_page(612, 792)
    writer.write(buf)
    return buf.getvalue()
