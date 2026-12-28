"""Photo files made plain before anything reads them (src/plain-photos.js).

usage: plain_photos.py <width> <height> <json>
  json: [{"id", "file", "out", "grow"}, ...]; `grow` = the photo fills the frame, so it may need a ground round it
Prints one JSON line: {"<id>": {"out", "w", "h", "was": [w, h], "did": ["turned" | "ground" | "smaller" | "framed", ...]}, ...}
Only photos that were changed are listed; a file that can't be read is left alone.

  turned   the phone stored the photo on its side and noted which way is up: a browser follows the note, most other readers don't
  ground   a see-through picture gets a plain studio ground (light, or dark behind a pale product) and stands whole on it
  smaller  far more pixels than a video can show
  framed   too few pixels for the frame: the photo stands on a blurred copy of itself, no more than KEEP times enlarged
"""
import json
import sys

from PIL import Image, ImageFilter, ImageOps

TOO_FAR = 4.0  # frame pixels per photo pixel from which a photo is only a blur
KEEP = 3.0  # how far a framed photo is enlarged
MOST = 3200  # the longest side worth keeping
LIGHT = (239, 236, 230)
DARK = (58, 55, 52)
CLEAR = 0.01  # share of see-through pixels from which a picture needs a ground
STANDS = 0.1  # from here it is a product cut out of its photo, not a picture with round corners
ROOM = (0.84, 0.56)  # the part of the frame such a product may fill
MIDDLE = 0.56  # and where its middle stands, from the top
LOW_ROOM = 0.5  # square and wide frames: the line reaches further down
LOW_MIDDLE = 0.59


def ground(img, W=0, H=0):
    """The picture on a plain ground, or None when it has no see-through part. With W and H a cut-out product stands whole
    inside a frame of that shape, under the line; without them the picture keeps its own shape."""
    if img.mode not in ("RGBA", "LA", "PA") and "transparency" not in img.info:
        return None
    rgba = img.convert("RGBA")
    alpha = rgba.getchannel("A")
    hist = alpha.histogram()
    whole = rgba.width * rgba.height
    clear = sum(hist[:128]) / whole
    if clear < CLEAR:
        return rgba.convert("RGB")
    solid = alpha.point(lambda v: 255 if v > 200 else 0)
    grey = rgba.convert("RGB").convert("L")
    tones = grey.histogram(solid)
    n = sum(tones) or 1
    pale = sum(tones[205:]) / n > 0.5
    box = solid.getbbox()
    if W and H and box and clear > STANDS:
        thing = rgba.crop(box)
        low = H < 1.2 * W
        k = min(ROOM[0] * W / thing.width, (LOW_ROOM if low else ROOM[1]) * H / thing.height, KEEP)
        thing = thing.resize((max(1, round(thing.width * k)), max(1, round(thing.height * k))), Image.LANCZOS)
        out = Image.new("RGB", (W, H), DARK if pale else LIGHT)
        out.paste(thing.convert("RGB"), ((W - thing.width) // 2, round(H * (LOW_MIDDLE if low else MIDDLE) - thing.height / 2)), thing.getchannel("A"))
        return out
    out = Image.new("RGB", rgba.size, DARK if pale else LIGHT)
    out.paste(rgba.convert("RGB"), (0, 0), alpha)
    return out


def framed(img, W, H):
    """The photo with a blurred copy of itself round it, big enough that the frame enlarges it KEEP times and no more."""
    w, h = img.size
    if max(W / w, H / h) <= TOO_FAR:
        return None
    k = max(1.0, KEEP / 2)  # drawn larger than the original here, with a better filter than the browser's
    cw, ch = max(w, round(W / KEEP)), max(h, round(H / KEEP))
    big = (round(cw * k), round(ch * k))
    back = ImageOps.fit(img, big, Image.BICUBIC).filter(ImageFilter.GaussianBlur(max(big) * 0.03))
    back = back.point(lambda v: round(v * 0.72))
    pic = img.resize((round(w * k), round(h * k)), Image.LANCZOS)
    back.paste(pic, ((big[0] - pic.width) // 2, (big[1] - pic.height) // 2))
    return back


def plain(job, W, H):
    with Image.open(job["file"]) as src:
        did = []
        icc = src.info.get("icc_profile")
        turned = src.getexif().get(0x0112, 1) not in (0, 1)
        # A see-through picture isn't read any further than it has to be.
        img = ImageOps.exif_transpose(src) if turned else src
        if turned:
            did.append("turned")
        was = img.size
        flat = ground(img, *((W, H) if job.get("grow") else ()))
        if flat is not None:
            img = flat
            did.append("ground")
        if max(img.size) > MOST:
            img = img.copy() if img is src else img
            img.thumbnail((MOST, MOST), Image.LANCZOS)
            did.append("smaller")
        if job.get("grow") and flat is None:
            around = framed(img.convert("RGB") if img.mode not in ("RGB", "L") else img, W, H)
            if around is not None:
                img = around
                did.append("framed")
        if not did:
            return None
        if img.mode not in ("RGB", "L", "CMYK"):
            img = img.convert("RGB")
            icc = None
        img.save(job["out"], "JPEG", quality=93, subsampling=0, **({"icc_profile": icc} if icc else {}))
        return {"out": job["out"], "w": img.width, "h": img.height, "was": list(was), "did": did}


if __name__ == "__main__":
    W, H = int(sys.argv[1]), int(sys.argv[2])
    found = {}
    for job in json.loads(sys.argv[3]):
        try:
            r = plain(job, W, H)
        except Exception as e:  # noqa: BLE001 - one bad file must not cost the others
            print(f"{job.get('id')}: {e}", file=sys.stderr)
            continue
        if r:
            found[job["id"]] = r
    print(json.dumps(found))
