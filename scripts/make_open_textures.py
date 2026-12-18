import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter, ImageOps

OUT = Path(__file__).resolve().parent.parent / "public" / "templates" / "open2e"
SIZE = (860, 1200)
QUALITY = 60


def prepare(path: Path, turn: int = 0, trim: int = 0, blur: float = 0, align: float = 0.5) -> np.ndarray:
    image = Image.open(path).convert("L")
    image = image.crop((trim, trim, image.width - trim, image.height - trim)).rotate(turn, expand=True)
    image = ImageOps.fit(image, SIZE, Image.LANCZOS, centering=(align, 0.5))
    return np.asarray(image.filter(ImageFilter.GaussianBlur(blur)), dtype=float) / 255


def stretch(gray: np.ndarray, low: float = 0, high: float = 1) -> np.ndarray:
    start, end = np.percentile(gray, (2, 98))
    return low + np.clip((gray - start) / (end - start), 0, 1) * (high - low)


def overlay(base: np.ndarray, top: np.ndarray) -> np.ndarray:
    return np.where(base < 0.5, 2 * base * top, 1 - 2 * (1 - base) * (1 - top))


def center_on_median(gray: np.ndarray) -> np.ndarray:
    start, middle, end = np.percentile(gray, (2, 50, 98))
    return np.interp(gray, (start, middle, end), (0, 0.5, 1))


def save(name: str, gray: np.ndarray) -> None:
    path = OUT / f"{name}.webp"
    Image.fromarray(np.round(center_on_median(gray) * 255).astype(np.uint8)).save(path, "WEBP", quality=QUALITY, method=6)
    print(f"{path} {path.stat().st_size // 1024} KB")


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit("usage: make_open_textures.py <folder with the source images>")
    source = Path(sys.argv[1])
    OUT.mkdir(parents=True, exist_ok=True)
    grunge = prepare(source / "abstrakt-hintergrund-kunst-grunge-1609891895xB0.jpg", turn=-90, blur=0.8)
    flourish = prepare(source / "floral-leaf-flourish-purple.jpg", blur=2, align=0)
    save("acanthus", prepare(source / "image-1736628004cpV.jpg", trim=70, blur=1))
    save("deco", prepare(source / "image-17141640013T6.jpg", blur=1))
    save("grunge", grunge)
    save("flourish", overlay(stretch(flourish, 0.3, 0.75), stretch(grunge, 0.2, 0.8)))
    save("paper", prepare(source / "paper_pergament-papier-vintage-retro-1621420185SxJ.jpg", turn=-90, blur=1))


if __name__ == "__main__":
    main()
