#!/usr/bin/env python3
"""Product cut-out for the Director's hero shot, with rembg (isnet-general-use,
MIT, runs on the CPU, no key). Same recipe as the Everlore ring film:
smooth the mask (upscale, blur, re-threshold, downscale, 1 px erode, light
blur) so bright edges don't stair-step, then crop to the product with a margin.

Usage: product_cutout.py <photo> <out.png> [max_side]
Prints JSON: {"ok": true, "width": w, "height": h, "cover": share of the
frame the product fills, "edge": share of the photo's border it touches, "cx": centre x 0..1, "cy": centre y 0..1}
"""
import json
import sys

import numpy as np
from PIL import Image, ImageFilter


def smooth(mask: Image.Image) -> Image.Image:
    w, h = mask.size
    big = mask.resize((w * 4, h * 4), Image.LANCZOS).filter(ImageFilter.GaussianBlur(3))
    arr = np.array(big)
    arr = np.where(arr > 127, 255, 0).astype("uint8")
    m = Image.fromarray(arr).resize((w, h), Image.LANCZOS)
    m = m.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
    return m


def scattered(solid: np.ndarray) -> bool:
    """Whether the "product" is a few slivers of the photo (a shelf edge, a stem) and not a thing.

    Thin alone is fine (a ring, a chain) and so are several solid pieces (a plate of
    cookies): only thin AND in pieces is refused. On 11 photos the two that came out as
    slivers kept 26% of their area when thinned by 0.8% of the photo; the rest kept 97%+.
    """
    from scipy import ndimage

    step = max(1, max(solid.shape) // 350)
    small = solid[::step, ::step]
    area = int(small.sum())
    if not area:
        return True
    kept = ndimage.binary_opening(small, iterations=max(1, round(0.008 * max(small.shape)))).sum() / area
    parts, n = ndimage.label(small)
    biggest = max(ndimage.sum(small, parts, range(1, n + 1))) / area
    return bool(kept < 0.5 and biggest < 0.7)


def main():
    src, out = sys.argv[1], sys.argv[2]
    max_side = int(sys.argv[3]) if len(sys.argv) > 3 else 1400
    # "full": keep the whole frame (for a 2.5D lift, the cut-out sits exactly on its own photo).
    full = len(sys.argv) > 4 and sys.argv[4] == "full"
    from rembg import new_session, remove

    img = Image.open(src).convert("RGB")
    img.thumbnail((max_side, max_side), Image.LANCZOS)
    session = new_session("isnet-general-use")
    mask = remove(img, session=session, only_mask=True, post_process_mask=True)
    mask = smooth(mask.convert("L"))
    arr = np.array(mask)
    ys, xs = np.where(arr > 40)
    if len(xs) < 200:
        print(json.dumps({"ok": False, "error": "no product found"}))
        return
    cover = float((arr > 127).mean())
    # How much of the photo's edge the product touches: a product cut by the
    # frame comes out with straight, cut-off sides, so it shouldn't float alone.
    solid = arr > 127
    if scattered(solid):
        print(json.dumps({"ok": False, "error": "no clear product, only slivers of the photo"}))
        return
    border = np.concatenate([solid[0, :], solid[-1, :], solid[:, 0], solid[:, -1]])
    edge = float(border.mean())
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    W, H = img.size
    pad = int(0.06 * max(x1 - x0, y1 - y0))
    x0, x1, y0, y1 = int(x0), int(x1), int(y0), int(y1)
    box = (max(0, x0 - pad), max(0, y0 - pad), min(W, x1 + pad), min(H, y1 + pad))
    rgba = img.copy()
    rgba.putalpha(mask)
    (rgba if full else rgba.crop(box)).save(out, optimize=True)
    # The subject's top edge (0..1 of the photo height) and how bright the background is just above it
    # (0..1), so the Director can set a word behind the subject in a colour that reads (shot.behind).
    rgb = np.asarray(img.convert("RGB"), dtype=np.float32) / 255.0
    lum = rgb[..., 0] * 0.2126 + rgb[..., 1] * 0.7152 + rgb[..., 2] * 0.0722
    a0 = max(0, y0 - int(0.2 * H))
    band = lum[a0:max(a0 + 1, y0), int(W * 0.2):int(W * 0.8)]
    keep = arr[a0:max(a0 + 1, y0), int(W * 0.2):int(W * 0.8)] < 40
    bg = float(band[keep].mean()) if keep.any() else float(lum.mean())
    print(json.dumps({
        "ok": True,
        "top": round(float(y0 / H), 3),
        "lum": round(bg, 3),
        "width": int(W if full else box[2] - box[0]),
        "height": int(H if full else box[3] - box[1]),
        "cover": round(cover, 3),
        "edge": round(edge, 3),
        "cx": round(float((x0 + x1) / 2 / W), 3),
        "cy": round(float((y0 + y1) / 2 / H), 3),
        # The subject's lowest point (0..1 of the photo height), where it stands (shot.sundial's shadow pivots there).
        "bottom": round(float(y1 / H), 3),
        # Its left and right edges (0..1 of the photo width): with top/bottom, the product's box (shot.contour, shot.teleport).
        "left": round(float(x0 / W), 3),
        "right": round(float(x1 / W), 3),
    }))


if __name__ == "__main__":
    main()
