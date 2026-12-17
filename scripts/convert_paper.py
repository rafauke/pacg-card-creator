import sys
from pathlib import Path

from PIL import Image

KEEP_WIDTH = 0.76
ASPECT = 42.5 / 64.75
OUT_WIDTH = 1050
OUT = Path(__file__).resolve().parent.parent / "public" / "templates" / "pacg2e" / "paper.jpg"


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit("usage: convert_paper.py <background image>")
    src = Image.open(sys.argv[1]).convert("RGB")
    w = round(src.width * KEEP_WIDTH)
    h = min(round(w / ASPECT), src.height)
    w = round(h * ASPECT)
    left = (src.width - w) // 2
    top = (src.height - h) // 2
    paper = src.crop((left, top, left + w, top + h))
    paper = paper.resize((OUT_WIDTH, round(OUT_WIDTH / ASPECT)), Image.LANCZOS)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    paper.save(OUT, "JPEG", quality=92, optimize=True, progressive=True)
    print(f"{OUT} {paper.width}x{paper.height} {OUT.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
