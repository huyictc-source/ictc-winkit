import os
from PIL import Image, ImageDraw, ImageFont

os.makedirs("build", exist_ok=True)


def load_font(size, bold=True):
    candidates = (
        [
            r"C:\Windows\Fonts\segoeuib.ttf",
            r"C:\Windows\Fonts\arialbd.ttf",
            r"C:\Windows\Fonts\calibrib.ttf",
        ]
        if bold
        else [
            r"C:\Windows\Fonts\segoeui.ttf",
            r"C:\Windows\Fonts\arial.ttf",
            r"C:\Windows\Fonts\calibri.ttf",
        ]
    )
    for fp in candidates:
        if os.path.exists(fp):
            return ImageFont.truetype(fp, size)
    return ImageFont.load_default()


def draw_ictc_badge(size=512):
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    margin = int(size * 0.04)
    radius = int(size * 0.21)
    draw.rounded_rectangle(
        [margin, margin, size - margin, size - margin],
        radius=radius,
        fill=(0, 82, 204, 255),
    )
    draw.rounded_rectangle(
        [margin + 4, margin + 4, size - margin - 4, size - margin - 4],
        radius=max(4, radius - 4),
        outline=(56, 189, 248, 140),
        width=max(2, size // 128),
    )

    # Top-right cyan accent pill + dot
    draw.rounded_rectangle(
        [int(size * 0.67), margin + int(size * 0.06), size - margin - int(size * 0.06), margin + int(size * 0.125)],
        radius=max(4, size // 32),
        fill=(6, 182, 212, 255),
    )
    draw.ellipse(
        [int(size * 0.595), margin + int(size * 0.065), int(size * 0.65), margin + int(size * 0.12)],
        fill=(125, 211, 252, 255),
    )

    # Bottom-left subtle tech bars
    draw.rounded_rectangle(
        [margin + int(size * 0.08), size - margin - int(size * 0.125), margin + int(size * 0.37), size - margin - int(size * 0.09)],
        radius=max(3, size // 56),
        fill=(255, 255, 255, 85),
    )
    draw.rounded_rectangle(
        [margin + int(size * 0.08), size - margin - int(size * 0.075), margin + int(size * 0.24), size - margin - int(size * 0.048)],
        radius=max(2, size // 70),
        fill=(6, 182, 212, 235),
    )

    font = load_font(int(size * 0.34), bold=True)
    text = "ICTC"
    bbox = draw.textbbox((0, 0), text, font=font)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    tx = (size - tw) / 2 - bbox[0]
    ty = (size - th) / 2 - bbox[1] - int(size * 0.035)
    draw.text((tx, ty), text, font=font, fill=(255, 255, 255, 255))

    sub_font = load_font(int(size * 0.082), bold=True)
    sub = "WINKIT"
    sb = draw.textbbox((0, 0), sub, font=sub_font)
    stw = sb[2] - sb[0]
    draw.text(((size - stw) / 2, ty + th + int(size * 0.055)), sub, font=sub_font, fill=(186, 230, 253, 255))
    return img


def make_gradient(w, h, top_rgb, bot_rgb):
    img = Image.new("RGB", (w, h))
    px = img.load()
    for y in range(h):
        t = y / max(1, h - 1)
        r = int(top_rgb[0] * (1 - t) + bot_rgb[0] * t)
        g = int(top_rgb[1] * (1 - t) + bot_rgb[1] * t)
        b = int(top_rgb[2] * (1 - t) + bot_rgb[2] * t)
        for x in range(w):
            px[x, y] = (r, g, b)
    return img


def generate_sidebar(filename, top_rgb, bot_rgb, badge_img, footer_text):
    w, h = 164, 314
    bg = make_gradient(w, h, top_rgb, bot_rgb)
    draw = ImageDraw.Draw(bg)

    # Subtle geometric tech grid lines
    for y in range(20, h, 26):
        draw.line([(0, y), (w, y)], fill=(255, 255, 255), width=1)
    # Blend grid lightly
    overlay = make_gradient(w, h, top_rgb, bot_rgb)
    bg = Image.blend(overlay, bg, 0.06)
    draw = ImageDraw.Draw(bg)

    # Top accent bar
    draw.rectangle([0, 0, w, 4], fill=(6, 182, 212))

    # Paste centered ICTC badge
    icon_s = 76
    badge_small = badge_img.resize((icon_s, icon_s), Image.Resampling.LANCZOS)
    bg.paste(badge_small, ((w - icon_s) // 2, 28), badge_small)

    # Brand Title
    f_title = load_font(17, bold=True)
    f_sub = load_font(10, bold=False)
    f_pill = load_font(9, bold=True)

    title = "ICTC WinKit"
    tb = draw.textbbox((0, 0), title, font=f_title)
    draw.text(((w - (tb[2] - tb[0])) // 2, 114), title, font=f_title, fill=(255, 255, 255))

    sub = "Technician Suite"
    sb = draw.textbbox((0, 0), sub, font=f_sub)
    draw.text(((w - (sb[2] - sb[0])) // 2, 138), sub, font=f_sub, fill=(186, 230, 253))

    # Feature pills
    features = [
        "28+ Module KTV Pro",
        "Fix May In LAN & IP",
        "Test Phan Cung 8-in-1",
        "Bao Mat & Hardening",
        "Auto-Update SHA-512",
    ]
    y_pos = 170
    for feat in features:
        draw.rounded_rectangle([14, y_pos, w - 14, y_pos + 19], radius=5, fill=(15, 42, 96))
        draw.ellipse([21, y_pos + 7, 26, y_pos + 12], fill=(6, 182, 212))
        draw.text((31, y_pos + 4), feat, font=f_pill, fill=(226, 232, 240))
        y_pos += 23

    # Footer
    fb = draw.textbbox((0, 0), footer_text, font=f_pill)
    draw.text(((w - (fb[2] - fb[0])) // 2, h - 22), footer_text, font=f_pill, fill=(148, 163, 184))

    bg.save(filename, format="BMP")


def generate_header(filename, badge_img):
    w, h = 150, 57
    bg = Image.new("RGB", (w, h), (255, 255, 255))
    draw = ImageDraw.Draw(bg)

    # Bottom accent bar
    draw.rectangle([0, h - 3, w, h], fill=(0, 82, 204))

    icon_s = 36
    badge_small = badge_img.resize((icon_s, icon_s), Image.Resampling.LANCZOS)
    bg.paste(badge_small, (w - icon_s - 10, (h - icon_s) // 2 - 1), badge_small)

    f_title = load_font(12, bold=True)
    f_sub = load_font(9, bold=False)
    draw.text((10, 12), "ICTC WinKit", font=f_title, fill=(15, 23, 42))
    draw.text((10, 29), "IT Toolkit Pro", font=f_sub, fill=(0, 82, 204))

    bg.save(filename, format="BMP")


badge = draw_ictc_badge(512)
badge.save("build/icon.png", format="PNG")
badge.save(
    "build/icon.ico",
    format="ICO",
    sizes=[(256, 256), (128, 128), (64, 64), (48, 48), (32, 32), (16, 16)],
)
generate_sidebar("build/installerSidebar.bmp", (0, 82, 204), (11, 25, 58), badge, "ICTC Open Source • MIT")
generate_sidebar("build/uninstallerSidebar.bmp", (30, 41, 59), (15, 23, 42), badge, "ICTC WinKit Uninstaller")
generate_header("build/installerHeader.bmp", badge)
print("✓ Generated icon.png, icon.ico, installerSidebar.bmp, uninstallerSidebar.bmp, installerHeader.bmp")
