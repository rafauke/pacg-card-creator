import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
import pikepdf
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SPEC = json.loads((ROOT / "src/templates/pacg2e.json").read_text())
OUT = ROOT / "public/templates/pacg2e"
DPI = 600
PROBE_DPI = 100
BACK_PAGE = 1
PATH_OPS = {"m", "l", "c", "v", "y", "h", "re"}
PAINT_OPS = {"f", "F", "f*", "S", "s", "B", "B*", "b", "b*"}
DRAW_OPS = PATH_OPS | PAINT_OPS | {"Do", "sh"}
BOX_ZONE_PAD_MM = 1.6
BOX_PART_MIN_AREA_MM2 = 3
OVER_BOX_MIN_PX = 5
CHECK_BLOCK_TOP_MM = 6.9
HOUR_LABEL_ABOVE_MM = 2.6


def gs(pdf: Path, out: Path, device: str, dpi: int) -> Image.Image:
    subprocess.run(
        [
            "gs", "-q", "-dNOPAUSE", "-dBATCH", "-dSAFER", f"-sDEVICE={device}", f"-r{dpi}",
            "-dTextAlphaBits=4", "-dGraphicsAlphaBits=4", "-dFILTERTEXT", f"-sOutputFile={out}", str(pdf),
        ],
        check=True,
    )
    return Image.open(out)


def drawables(ops) -> list[tuple[int, int]]:
    items, start = [], None
    for i, (operands, op) in enumerate(ops):
        name = str(op)
        if name in PATH_OPS:
            start = i if start is None else start
        elif name in PAINT_OPS:
            items.append((i if start is None else start, i))
            start = None
        elif name == "n":
            start = None
        elif name in ("Do", "sh"):
            items.append((i, i))
            start = None
    return items


def page_copy(src: Path, page: int, out: Path) -> Path:
    with pikepdf.open(src) as pdf:
        single = pikepdf.new()
        single.pages.append(pdf.pages[page - 1])
        single.save(out)
    return out


def recolored(operands, op, colors: dict) -> list:
    key = tuple(round(float(v), 3) for v in operands) if str(op) == "k" else None
    if key in colors:
        return [pikepdf.Object.parse(str(v).encode()) for v in colors[key]]
    return list(operands)


def compose_page(src: Path, frame: dict, out: Path) -> Path:
    spec = frame["compose"]
    colors = {tuple(old): new for old, new in spec["colors"]}
    with pikepdf.open(src) as pdf:
        page = pdf.pages[frame["page"] - 1]
        donor = pdf.pages[spec["background"] - 1]
        page.Resources.XObject[pikepdf.Name.Im0] = donor.Resources.XObject[pikepdf.Name.Im0]
        donor_ops = pikepdf.parse_content_stream(donor)
        start, end = spec["insert"]["ops"] if "insert" in spec else (0, -1)
        before = spec["insert"]["before"] if "insert" in spec else None
        dropped = spec.get("drop", [])
        inserted = []
        for operands, op in donor_ops[start:end + 1]:
            if str(op) in ("gs", "Do"):
                kind = "/ExtGState" if str(op) == "gs" else "/XObject"
                name = pikepdf.Name("/Donor" + str(operands[0])[1:])
                page.Resources[kind][name] = donor.Resources[kind][operands[0]]
                operands = [name]
            inserted.append(pikepdf.ContentStreamInstruction(list(operands), op))
        ops = []
        for i, (operands, op) in enumerate(pikepdf.parse_content_stream(page)):
            if i == before:
                ops.extend(inserted)
            if str(op) in DRAW_OPS and in_ranges((i, i), dropped):
                continue
            ops.append(pikepdf.ContentStreamInstruction(recolored(operands, op, colors), op))
        page.Contents = pdf.make_stream(pikepdf.unparse_content_stream(ops))
        for _, xobject in page.Resources.get("/XObject", {}).items():
            if xobject.get("/Subtype") == "/Form":
                form_ops = [pikepdf.ContentStreamInstruction(recolored(operands, op, colors), op) for operands, op in pikepdf.parse_content_stream(xobject)]
                xobject.write(pikepdf.unparse_content_stream(form_ops))
        single = pikepdf.new()
        single.pages.append(page)
        single.save(out)
    return out


def art_placeholder(pdf: pikepdf.Pdf, required: bool = True):
    images = [
        obj for _, obj in pdf.pages[0].Resources.get("/XObject", {}).items()
        if obj.get("/Subtype") == "/Image" and pikepdf.PdfImage(obj).mode == "RGB"
    ]
    if not images and not required:
        return None
    if len(images) != 1:
        raise SystemExit(f"expected one RGB art placeholder, found {len(images)}")
    return images[0]


def variant(src: Path, out: Path, dropped: list[tuple[int, int]], placeholder=None) -> Path:
    with pikepdf.open(src) as pdf:
        page = pdf.pages[0]
        ops = pikepdf.parse_content_stream(page)
        kept = [op for i, op in enumerate(ops) if not (str(op[1]) in DRAW_OPS and any(a <= i <= b for a, b in dropped))]
        page.Contents = pdf.make_stream(pikepdf.unparse_content_stream(kept))
        if placeholder is not None:
            img = art_placeholder(pdf)
            img.write(bytes(placeholder) * (int(img.Width) * int(img.Height)))
            img.ColorSpace = pikepdf.Name.DeviceRGB
            img.BitsPerComponent = 8
            for key in ("/Decode", "/DecodeParms", "/Filter"):
                if key in img:
                    del img[key]
        pdf.save(out)
    return out


def changed_boxes(src: Path, items: list[tuple[int, int]], tmp: Path) -> list:
    base = np.asarray(gs(src, tmp / "probe-base.png", "png16m", PROBE_DPI).convert("RGB")).astype(np.int16)
    px_per_mm = base.shape[1] / SPEC["widthMm"]
    boxes, masks = [], []
    for item in items:
        img = gs(variant(src, tmp / "probe.pdf", [item]), tmp / "probe.png", "png16m", PROBE_DPI)
        changed = np.abs(np.asarray(img.convert("RGB")).astype(np.int16) - base).max(axis=2) > 12
        masks.append(changed)
        if not changed.any():
            boxes.append(None)
            continue
        ys, xs = np.nonzero(changed)
        boxes.append([xs.min() / px_per_mm, ys.min() / px_per_mm, xs.max() / px_per_mm, ys.max() / px_per_mm])
    return boxes, masks


def footprints(src: Path, items: list[tuple[int, int]], tmp: Path) -> list:
    prints = []
    for item in items:
        alone = variant(src, tmp / "alone.pdf", [other for other in items if other != item])
        prints.append(np.asarray(gs(alone, tmp / "alone.png", "pngalpha", PROBE_DPI).convert("RGBA"))[:, :, 3] > 0)
    return prints


def box_zones(frame: dict) -> dict:
    zones = {"powers": frame["powersBox"]} if frame.get("powersBox") else {}
    rows = frame.get("checks")
    if rows:
        zones["checks"] = [rows[0]["skill"][0], CHECK_BLOCK_TOP_MM, max(r.get("difficulty", r["skill"])[2] for r in rows), rows[-1]["skill"][3]]
    if frame.get("hour"):
        zones["hour"] = [rows[0]["skill"][0], frame["hourLabel"][0] - HOUR_LABEL_ABOVE_MM, zones["checks"][2], frame["hour"][3]]
    if frame.get("traits"):
        zones["traits"] = frame["traits"]
    if frame.get("flavor", {}).get("box"):
        zones["flavor"] = frame["flavor"]["box"]
    table = frame.get("deckTable")
    if table:
        zones["table"] = [table["label"][0], table["header"][0], table["columns"][-1][1], table["rows"][-1][1]]
    if frame.get("role"):
        zones["flavor"] = frame["role"]["bar"]
    if frame.get("skills"):
        zones["skills"] = frame["skills"]["box"]
    deck = frame.get("characterDeck")
    if deck:
        zones["table"] = [deck["label"][0], deck["header"][0], deck["label"][1], deck["rows"][-1][1]]
    return zones


def in_ranges(item: tuple[int, int], ranges: list) -> bool:
    return any(first <= item[0] and item[1] <= last for first, last in ranges)


def box_roles(frame: dict, items: list, boxes: list) -> dict:
    zones = box_zones(frame)
    roles = {role: [] for role in zones}
    for item, box in zip(items, boxes):
        for role, z in zones.items():
            if box and (box[2] - box[0]) * (box[3] - box[1]) >= BOX_PART_MIN_AREA_MM2 and all(box[i] >= z[i] - BOX_ZONE_PAD_MM for i in (0, 1)) and all(box[i] <= z[i] + BOX_ZONE_PAD_MM for i in (2, 3)):
                roles[role].append(item)
                break
    for role, ranges in frame.get("opBoxes", {}).items():
        roles[role] = [item for item in items if in_ranges(item, ranges)]
    missing = [role for role, its in roles.items() if not its]
    if missing:
        raise SystemExit(f"no drawing found for {missing}")
    return roles


def cut_from_variants(magenta: np.ndarray, green: np.ndarray) -> Image.Image:
    diff = magenta - green
    strength = np.linalg.norm(diff, axis=2)
    exposed = strength >= np.percentile(strength, 99)
    full_diff = np.median(diff[exposed], axis=0)
    shown_magenta = np.median(magenta[exposed], axis=0)
    seen = np.clip((diff @ full_diff) / (full_diff @ full_diff), 0, 1)
    cover = 1 - seen
    fg = (magenta - seen[..., None] * shown_magenta) / np.maximum(cover, 1e-3)[..., None]
    fg = np.where(cover[..., None] > 1e-3, np.clip(fg, 0, 255), 0)
    return Image.fromarray(np.dstack([fg, cover * 255]).round().astype(np.uint8), "RGBA")


def placeholder_items(src: Path, items: list[tuple[int, int]]) -> set:
    with pikepdf.open(src) as pdf:
        page = pdf.pages[0]
        placeholder = art_placeholder(pdf, required=False)
        if placeholder is None:
            return set()
        names = {str(name) for name, obj in page.Resources.XObject.items() if obj.objgen == placeholder.objgen}
        ops = pikepdf.parse_content_stream(page)
        return {item for item in items if str(ops[item[0]][1]) == "Do" and str(ops[item[0]][0][0]) in names}


def stacking_levels(items: list, masks: list, roles: dict, pinned: set, forced: dict) -> tuple[list, dict]:
    box_order = sorted(roles, key=lambda role: min(a for a, _ in roles[role]))
    box_of = {item: role for role, its in roles.items() for item in its}
    box_masks = {role: np.any([masks[items.index(i)] for i in its], axis=0) for role, its in roles.items()}
    first_op = {role: min(a for a, _ in roles[role]) for role in roles}
    touches = lambda a, b: (a & b).sum() >= OVER_BOX_MIN_PX
    levels = {}
    for k, item in enumerate(items):
        if item in box_of:
            continue
        if item in pinned:
            levels[item] = 0
            continue
        forced_role = next((role for role, ranges in forced.items() if in_ranges(item, ranges)), None)
        if forced_role:
            levels[item] = sorted(roles, key=lambda role: min(a for a, _ in roles[role])).index(forced_role) + 1
            continue
        level = 0
        for role in box_order:
            if first_op[role] < item[0] and touches(masks[k], box_masks[role]):
                level = max(level, box_order.index(role) + 1)
        for j in range(k):
            if levels.get(items[j], 0) > level and touches(masks[k], masks[j]):
                level = levels[items[j]]
        levels[item] = level
    return box_order, levels


def extract_layered(pdf: Path, fid: str, frame: dict, tmp: Path, out: Path):
    src = compose_page(pdf, frame, tmp / "page.pdf") if frame.get("compose") else page_copy(pdf, frame["page"], tmp / "page.pdf")
    with pikepdf.open(src) as doc:
        items = drawables(pikepdf.parse_content_stream(doc.pages[0]))
    boxes, _ = changed_boxes(src, items, tmp)
    roles = box_roles(frame, items, boxes)
    box_order, levels = stacking_levels(items, footprints(src, items, tmp), roles, placeholder_items(src, items), frame.get("opAbove", {}))
    above = {role: [item for item, level in levels.items() if level == box_order.index(role) + 1] for role in box_order}
    under_drop = [item for item in items if levels.get(item, -1) != 0]
    rgb = lambda p: np.asarray(gs(p, p.with_suffix(".png"), "png16m", DPI).convert("RGB")).astype(np.float32)
    gs(variant(src, tmp / "under.pdf", under_drop), tmp / "under.png", "png16m", DPI).convert("RGB").save(out / f"{fid}.webp", quality=92, method=6)
    with pikepdf.open(src) as doc:
        has_art = art_placeholder(doc, required=False) is not None
    if has_art:
        magenta = rgb(variant(src, tmp / "magenta.pdf", under_drop, (255, 0, 255)))
        green = rgb(variant(src, tmp / "green.pdf", under_drop, (0, 255, 0)))
        cut_from_variants(magenta, green).save(out / f"{fid}-cut.webp", quality=92, method=6)
    keep_only = lambda wanted: [item for item in items if item not in wanted]
    layers = [(role, roles[role]) for role in box_order] + [(f"above-{role}", above[role]) for role in box_order if above[role]]
    for name, wanted in layers:
        layer = gs(variant(src, tmp / f"{name}.pdf", keep_only(wanted)), tmp / f"{name}.png", "pngalpha", DPI)
        layer.convert("RGBA").save(out / f"{fid}-{name}.webp", quality=92, method=6)
    donor = frame.get("compose", {}).get("boxesFrom")
    if donor:
        for role in box_order:
            staged = out / f"{donor}-{role}.webp"
            shutil.copy(staged if staged.exists() else OUT / f"{donor}-{role}.webp", out / f"{fid}-{role}.webp")
    manifest = {"order": box_order, "above": [role for role in box_order if above[role]]}
    (out / f"{fid}.json").write_text(json.dumps(manifest) + "\n")


def extract_back(pdf: Path, tmp: Path):
    img = gs(page_copy(pdf, BACK_PAGE, tmp / "back.pdf"), tmp / "back.png", "png16m", DPI)
    img.convert("RGB").save(OUT / "card-back.webp", quality=92, method=6)
    print(f"card-back: page {BACK_PAGE}")


def main():
    if len(sys.argv) < 2:
        sys.exit("usage: extract_pacg2e_frames.py /path/to/BlankACGCards.pdf [frame-id ...]")
    only = set(sys.argv[2:])
    pdf = Path(sys.argv[1]).expanduser().resolve()
    OUT.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as t:
        tmp = Path(t)
        staging = tmp / "frames"
        staging.mkdir()
        if not only or "card-back" in only:
            extract_back(pdf, tmp)
        done = []
        for fid, frame in SPEC["frames"].items():
            if only and fid not in only:
                continue
            extract_layered(pdf, fid, frame, tmp, staging)
            done.append(fid)
            print(f"{fid}: page {frame['page']}")
        for fid in done:
            for old in OUT.glob(f"{fid}-*"):
                old.unlink()
        for path in staging.iterdir():
            shutil.move(path, OUT / path.name)
    print(f"wrote frames to {OUT}")


if __name__ == "__main__":
    main()
