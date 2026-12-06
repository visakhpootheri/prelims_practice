"""Extract text from every PDF under geography/ and history/ into tools/text/*.txt"""
import pathlib, sys
from pypdf import PdfReader

root = pathlib.Path(__file__).resolve().parent.parent
out = pathlib.Path(__file__).resolve().parent / "text"
out.mkdir(exist_ok=True)

for folder in ("geography", "history"):
    for pdf in sorted(p for p in (root / folder).iterdir() if p.suffix.lower() == ".pdf"):
        reader = PdfReader(str(pdf))
        parts = []
        for i, page in enumerate(reader.pages, 1):
            parts.append(f"\n===== PAGE {i} =====\n")
            parts.append(page.extract_text() or "")
        name = pdf.stem.split("_##_")[-1].strip().replace(" ", "_")
        target = out / f"{folder}__{name}.txt"
        text = "".join(parts).replace("\x00", "")
        # collapse runs of blank/whitespace-only lines
        lines = [l.rstrip() for l in text.splitlines()]
        cleaned, blank = [], 0
        for l in lines:
            if l.strip():
                cleaned.append(l); blank = 0
            else:
                blank += 1
                if blank == 1:
                    cleaned.append("")
        target.write_text("\n".join(cleaned), encoding="utf-8")
        print(f"{pdf.name}: {len(reader.pages)} pages -> {target.name} ({target.stat().st_size} bytes)")
