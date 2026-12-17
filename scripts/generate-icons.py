#!/usr/bin/env python3
"""Generate Robottino Adult PWA icons from the established avatar design.

The drawing is intentionally local/procedural: large rounded white-blue head,
inset dark-blue face, small glowing cyan arc eyes, compact pear body and the
">-" chest symbol. No external artwork or brand marks are used.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "app" / "public" / "icons"
OUT.mkdir(parents=True, exist_ok=True)
S = 1024


def lerp(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def vertical_gradient(size, top, bottom):
    img = Image.new("RGB", (size, size), top)
    px = img.load()
    for y in range(size):
        color = lerp(top, bottom, y / max(1, size - 1))
        for x in range(size):
            px[x, y] = color
    return img


def rounded(draw, box, radius, fill, outline=None, width=1):
    draw.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=width)


def draw_robot(scale=0.94):
    """Return an RGBA robot layer centred in a 1024 canvas."""
    layer = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)

    # Soft ground shadow.
    shadow = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    sd.ellipse((245, 850, 779, 925), fill=(5, 25, 80, 105))
    layer.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(18)))
    d = ImageDraw.Draw(layer)

    # Legs and feet first, close together as in the reference.
    for x in (405, 545):
        rounded(d, (x, 735, x + 82, 850), 38, (166, 196, 255, 255))
        d.ellipse((x - 28, 818, x + 118, 890), fill=(226, 238, 255, 255))

    # Short rounded arms.
    d.ellipse((205, 565, 350, 760), fill=(174, 205, 255, 255))
    d.ellipse((674, 565, 819, 760), fill=(174, 205, 255, 255))
    d.ellipse((225, 690, 335, 790), fill=(222, 236, 255, 255))
    d.ellipse((689, 690, 799, 790), fill=(222, 236, 255, 255))

    # Compact pear-shaped body.
    d.ellipse((300, 535, 724, 850), fill=(188, 216, 255, 255))
    d.ellipse((340, 560, 684, 835), fill=(205, 228, 255, 255))

    # Chest symbol with a small cyan glow.
    glow = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.line([(438, 650), (492, 695), (438, 740)], fill=(80, 235, 255, 255), width=30, joint="curve")
    gd.line([(525, 695), (600, 695)], fill=(80, 235, 255, 255), width=30)
    layer.alpha_composite(glow.filter(ImageFilter.GaussianBlur(13)))
    d = ImageDraw.Draw(layer)
    d.line([(438, 650), (492, 695), (438, 740)], fill=(145, 250, 255, 255), width=20, joint="curve")
    d.line([(525, 695), (600, 695)], fill=(145, 250, 255, 255), width=20)

    # Very large rounded slab head.
    rounded(d, (132, 105, 892, 610), 190, (218, 232, 255, 255))
    rounded(d, (155, 128, 869, 587), 172, (238, 246, 255, 255))
    # Inset dark-blue face, proportionate to the head.
    rounded(d, (222, 205, 802, 535), 118, (0, 22, 68, 255))
    rounded(d, (238, 220, 786, 520), 104, (0, 31, 92, 255))

    # Small bright close-set glowing arc eyes.
    eyes = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    ed = ImageDraw.Draw(eyes)
    ed.arc((335, 300, 485, 450), 180, 360, fill=(90, 240, 255, 255), width=34)
    ed.arc((539, 300, 689, 450), 180, 360, fill=(90, 240, 255, 255), width=34)
    layer.alpha_composite(eyes.filter(ImageFilter.GaussianBlur(14)))
    d = ImageDraw.Draw(layer)
    d.arc((335, 300, 485, 450), 180, 360, fill=(190, 255, 255, 255), width=24)
    d.arc((539, 300, 689, 450), 180, 360, fill=(190, 255, 255, 255), width=24)

    if scale != 1:
        new_size = round(S * scale)
        robot = layer.resize((new_size, new_size), Image.Resampling.LANCZOS)
        canvas = Image.new("RGBA", (S, S), (0, 0, 0, 0))
        offset = (S - new_size) // 2
        canvas.alpha_composite(robot, (offset, offset))
        return canvas
    return layer


def master(maskable=False):
    img = vertical_gradient(S, (50, 100, 189), (18, 55, 139)).convert("RGBA")
    # Gentle background depth, kept inside the icon. Draw on an overlay so
    # the low alpha values really blend instead of replacing pixels.
    overlay = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    d.ellipse((-260, -300, 430, 390), fill=(255, 255, 255, 28))
    d.ellipse((650, 610, 1220, 1180), fill=(90, 220, 255, 34))
    d.ellipse((735, 55, 985, 305), fill=(255, 255, 255, 20))
    img.alpha_composite(overlay)
    # Maskable icons need the subject inside the central safe zone.
    img.alpha_composite(draw_robot(0.78 if maskable else 0.94))
    return img.convert("RGB")


def save(img, name, size):
    img.resize((size, size), Image.Resampling.LANCZOS).save(OUT / name, optimize=True)
    print(name, size)


normal = master(False)
maskable = master(True)
for size in (72, 96, 128, 144, 152, 192, 256, 384, 512):
    save(normal, f"icon-{size}.png", size)
for size in (192, 512):
    save(maskable, f"maskable-{size}.png", size)
save(normal, "apple-touch-icon.png", 180)
save(normal, "favicon-32.png", 32)
save(normal, "favicon-16.png", 16)
