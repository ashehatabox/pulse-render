"""shot.depth: a real 3D camera move through one photo, written as a short silent clip.

Usage: depth_move.py <photo> <out.mp4> <model.onnx> <width> <height> <seconds> <move> <focusX> <focusY> [fps]

A depth map (Depth Anything V2 small, ONNX, free) tells how near each pixel is. Each frame marches the depth
layers from near to far (12 steps, then 5 halvings) to find which pixel of the photo the camera now sees, so near
things slide over far ones. The camera turns around the subject's depth, so the subject holds still while the room
moves. Frame 0 is the photo exactly as object-fit: cover shows it (around the focus point); after 0.25 s of rest the
camera eases into the move. Prints one JSON line: {"ok", "spread", "focus"} or {"ok": false, "error"}.
"""
import json
import subprocess
import sys

import numpy as np

MOVES = {
    "push": (0.0, 0.0, 0.16),
    "orbit": (0.055, 0.0, 0.04),
    "rise": (0.0, -0.05, 0.09),
    "arc": (-0.05, 0.012, 0.09),
}


def depth_map(img, model):
    import onnxruntime as ort
    from PIL import Image, ImageFilter

    w, h = img.size
    s = 518 / min(w, h)
    iw, ih = max(14, round(w * s / 14) * 14), max(14, round(h * s / 14) * 14)
    x = np.asarray(img.resize((iw, ih), Image.BICUBIC), dtype=np.float32) / 255.0
    x = (x - [0.485, 0.456, 0.406]) / [0.229, 0.224, 0.225]
    x = x.transpose(2, 0, 1)[None].astype(np.float32)
    sess = ort.InferenceSession(model, providers=["CPUExecutionProvider"])
    d = np.squeeze(sess.run(None, {sess.get_inputs()[0].name: x})[0]).astype(np.float32)
    lo, hi = np.percentile(d, 2), np.percentile(d, 98)
    d = np.clip((d - lo) / max(hi - lo, 1e-6), 0, 1)
    m = Image.fromarray((d * 255).astype(np.uint8)).resize((1024, max(1, round(1024 * h / w))), Image.BICUBIC)
    # Soft edges, and the near side dilated a little so a subject's rim moves with it.
    m = m.filter(ImageFilter.GaussianBlur(radius=4)).filter(ImageFilter.MaxFilter(5))
    return np.asarray(m, dtype=np.float32) / 255.0


def ease(t):
    return 0.5 - 0.5 * np.cos(np.pi * min(1.0, max(0.0, t)))


def main():
    import cv2
    from PIL import Image

    a = sys.argv
    src, out, model = a[1], a[2], a[3]
    W, H, secs, move = int(a[4]), int(a[5]), float(a[6]), a[7]
    fx, fy = float(a[8]), float(a[9])
    fps = int(a[10]) if len(a) > 10 else 30
    try:
        img = Image.open(src).convert("RGB")
        dep = depth_map(img, model)
        spread = float(dep.std())
        focus = float(np.clip(np.percentile(dep, 80), 0.3, 0.95))
        if spread < 0.12:
            print(json.dumps({"ok": False, "error": "the photo is too flat for a 3D move", "spread": spread}))
            return
        iw, ih = img.size
        k = max(W / iw, H / ih)
        crop = np.array([W / (iw * k), H / (ih * k)], dtype=np.float32)
        cofs = np.array([(1 - crop[0]) * fx, (1 - crop[1]) * fy], dtype=np.float32)
        # Photo at a size that covers the frame with a little room to spare; depth map at its own size.
        pic = np.asarray(img.resize((max(W, round(iw * k * 1.15)), max(H, round(ih * k * 1.15))), Image.LANCZOS))[:, :, ::-1].copy()
        ph, pw = pic.shape[:2]
        dh, dw = dep.shape
        # The march runs at half size (the depth map is smooth); the final look-up at full size.
        mw, mh = W // 2, H // 2
        vx, vy = np.meshgrid((np.arange(mw) + 0.5) / mw, (np.arange(mh) + 0.5) / mh)
        ux = (cofs[0] + vx * crop[0]).astype(np.float32)
        uy = (cofs[1] + vy * crop[1]).astype(np.float32)
        cx, cy = cofs[0] + 0.5 * crop[0], cofs[1] + 0.5 * crop[1]
        ox, oy, oz = MOVES.get(move, MOVES["push"])
        enc = subprocess.Popen(
            ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", str(fps), "-i", "-",
             "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-g", "15", "-pix_fmt", "yuv420p", "-an", out],
            stdin=subprocess.PIPE,
        )
        n = max(2, round(secs * fps))
        rest = 0.25
        for f in range(n):
            t = f / fps
            e = ease((t - rest) / max(0.5, secs - rest))
            offx, offy, zoom = ox * e, oy * e, oz * e
            head = 1.0 + 1.6 * float(np.hypot(offx, offy))

            def at(l):
                s = head * (1.0 + zoom * (0.5 + 0.5 * l))
                return cx + (ux - cx) / s - offx * crop[0] * (l - focus), cy + (uy - cy) / s - offy * crop[1] * (l - focus)

            def depth_at(qx, qy):
                return cv2.remap(dep, (qx * dw - 0.5).astype(np.float32), (qy * dh - 0.5).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)

            lo = np.zeros_like(ux)
            hi = np.ones_like(ux)
            found = np.zeros(ux.shape, dtype=bool)
            for i in range(1, 13):
                l = 1.0 - i / 12.0
                qx, qy = at(l)
                hit = (depth_at(qx, qy) >= l) & ~found
                lo[hit] = l
                hi[hit] = l + 1.0 / 12.0
                found |= hit
            for _ in range(5):
                m = 0.5 * (lo + hi)
                s = head * (1.0 + zoom * (0.5 + 0.5 * m))
                qx = cx + (ux - cx) / s - offx * crop[0] * (m - focus)
                qy = cy + (uy - cy) / s - offy * crop[1] * (m - focus)
                ok = depth_at(qx, qy) >= m
                lo = np.where(ok & found, m, lo)
                hi = np.where(~ok & found, m, hi)
            s = head * (1.0 + zoom * (0.5 + 0.5 * lo))
            qx = cx + (ux - cx) / s - offx * crop[0] * (lo - focus)
            qy = cy + (uy - cy) / s - offy * crop[1] * (lo - focus)
            # Image space (the photo was enlarged around its centre by 1.15 at most; map 0..1 onto it).
            sx = (qx * iw * k + (pw - iw * k) / 2 - 0.5).astype(np.float32)
            sy = (qy * ih * k + (ph - ih * k) / 2 - 0.5).astype(np.float32)
            sx = cv2.resize(sx, (W, H), interpolation=cv2.INTER_LINEAR)
            sy = cv2.resize(sy, (W, H), interpolation=cv2.INTER_LINEAR)
            frame = cv2.remap(pic, sx, sy, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
            enc.stdin.write(frame.tobytes())
        enc.stdin.close()
        if enc.wait() != 0:
            raise RuntimeError("the clip couldn't be encoded")
        print(json.dumps({"ok": True, "spread": spread, "focus": focus, "frames": n}))
    except Exception as e:  # never stop a render
        print(json.dumps({"ok": False, "error": str(e)[:200]}))


if __name__ == "__main__":
    main()
