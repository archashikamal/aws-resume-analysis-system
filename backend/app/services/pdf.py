from io import BytesIO

from pypdf import PdfReader
from pypdf.errors import PyPdfError

# Below this many characters we treat the PDF as scanned/image-only.
MIN_TEXT_CHARS = 100


class PdfExtractionError(Exception):
    """The PDF cannot be used; the message is safe to show to the user."""


def extract_text(data: bytes) -> str:
    try:
        reader = PdfReader(BytesIO(data))
        if reader.is_encrypted:
            raise PdfExtractionError("Password-protected PDFs are not supported.")
        pages = [page.extract_text() or "" for page in reader.pages]
    except PdfExtractionError:
        raise
    except (PyPdfError, ValueError, KeyError, OSError) as exc:
        raise PdfExtractionError("This file could not be read as a valid PDF.") from exc

    text = "\n".join(pages).strip()
    if not text:
        raise PdfExtractionError(
            "No text found in this PDF. It looks scanned or image-only; "
            "please upload a text-based PDF."
        )
    if len(text) < MIN_TEXT_CHARS:
        raise PdfExtractionError(
            "Almost no text could be extracted. This looks like a scanned PDF; "
            "please upload a text-based PDF."
        )
    return text
