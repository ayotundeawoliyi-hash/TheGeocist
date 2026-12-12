"""Finishes the Blender frames into the video: the 6-frame dissolves (outgoing picture fading over the incoming one),
the word-by-word captions (Montserrat 800, white with a black outline and soft shadow, centred at 70 % height), the
TheGeocist watermark (top-left, top-right, centre-left, centre-right, 6 s each with 0.6 s fades, 50 % opacity), then
encodes H.264 with the mix.
usage: python3 post.py <frames_dir> <mix.wav> <out.mp4> [--frames a:b] [--png outdir]"""
import json, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import story
FONT = os.path.join(HERE, "fonts", "montserrat-latin-800-normal.woff2")
W, H = 1080, 1920
CAP_F = ImageFont.truetype(FONT, 78); WM_F = ImageFont.truetype(FONT, 34)
CAP_Y = 1350; LEAD = 0.05
SPOTS = [("l", 148), ("r", 148), ("l", 860), ("r", 860)]; HOLD, FADE = 6.0, 0.6

def caption_layer(text):
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    if not text: return lay
    d = ImageDraw.Draw(lay)
    bb = d.textbbox((0, 0), text, font=CAP_F, stroke_width=8, anchor="mm")
    x, y = W / 2, CAP_Y
    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0)); ds = ImageDraw.Draw(sh)
    ds.text((x + 4, y + 6), text, font=CAP_F, fill=(0, 0, 0, 115), stroke_width=8, stroke_fill=(0, 0, 0, 115), anchor="mm")
    sh = sh.filter(ImageFilter.GaussianBlur(4))
    lay.alpha_composite(sh)
    d.text((x, y), text, font=CAP_F, fill=(255, 255, 255, 255), stroke_width=8, stroke_fill=(0, 0, 0, 255), anchor="mm")
    return lay

WM_CACHE = {}
def wm_layer(t):
    k = int(t // HOLD); u = t - k * HOLD
    a = 0.5 * min(max(0.0, min(1.0, u / FADE)), max(0.0, min(1.0, (HOLD - u) / FADE)))
    side, top = SPOTS[k % 4]
    key = (side, top)
    if key not in WM_CACHE:
        lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
        tw = d.textlength("TheGeocist", font=WM_F)
        x = 44 if side == "l" else W - 44 - tw
        sh = Image.new("RGBA", (W, H), (0, 0, 0, 0)); ImageDraw.Draw(sh).text((x, top + 2), "TheGeocist", font=WM_F, fill=(0, 0, 0, 140))
        lay.alpha_composite(sh.filter(ImageFilter.GaussianBlur(3)))
        d.text((x, top), "TheGeocist", font=WM_F, fill=(255, 255, 255, 255))
        WM_CACHE[key] = lay
    lay = WM_CACHE[key].copy()
    lay.putalpha(lay.getchannel("A").point(lambda v: int(v * a)))
    return lay

def cap_at(t):
    for c in story.CAPS:
        if c["s"] - LEAD <= t < c["e"] - LEAD: return c["t"]
    return ""

def frame(fr_dir, f):
    im = Image.open(f"{fr_dir}/{f:05d}.png").convert("RGB")
    for j in story.JOINS:
        if j["d"] and j["f"] <= f < j["f"] + j["d"]:
            a = (f - j["f"] + 1) / (j["d"] + 1)
            old = Image.open(f"{fr_dir}/{f:05d}d.png").convert("RGB")
            im = Image.blend(old, im, a)
    if im.size != (W, H): im = im.resize((W, H), Image.LANCZOS)
    t = f / story.FPS
    im = im.convert("RGBA")
    im.alpha_composite(caption_layer(cap_at(t)))
    im.alpha_composite(wm_layer(t))
    return im.convert("RGB")

def main():
    fr_dir, mix, out = sys.argv[1:4]
    a, b = 0, story.TOTAL; png = None
    if "--frames" in sys.argv: a, b = map(int, sys.argv[sys.argv.index("--frames") + 1].split(":"))
    if "--png" in sys.argv: png = sys.argv[sys.argv.index("--png") + 1]; os.makedirs(png, exist_ok=True)
    if png:
        for f in range(a, b): frame(fr_dir, f).save(f"{png}/{f:05d}.png")
        return
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(story.FPS), "-i", "-",
           "-ss", f"{a / story.FPS:.3f}", "-t", f"{(b - a) / story.FPS:.3f}", "-i", mix,
           "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-preset", "medium", "-crf", "16", "-pix_fmt", "yuv420p",
           "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-shortest", out]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for f in range(a, b):
        p.stdin.write(frame(fr_dir, f).tobytes())
    p.stdin.close(); p.wait()
    print("wrote", out, b - a, "frames")

if __name__ == "__main__":
    main()
