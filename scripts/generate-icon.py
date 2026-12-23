import os
from PIL import Image, ImageDraw, ImageFont

os.makedirs("build", exist_ok=True)
size = 512
img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
draw = ImageDraw.Draw(img)

# Flat modern ICTC brand tile (#0052CC Royal Tech Blue)
margin = 20
radius = 108
draw.rounded_rectangle(
    [margin, margin, size - margin, size - margin],
    radius=radius,
    fill=(0, 82, 204, 255),
)

# Inner subtle flat border for crispness on both light & dark taskbars
draw.rounded_rectangle(
    [margin + 4, margin + 4, size - margin - 4, size - margin - 4],
    radius=radius - 4,
    outline=(56, 189, 248, 120),
    width=4,
)

# Flat geometric tech accents (Cyan #06B6D4)
draw.rounded_rectangle(
    [size - 168, margin + 32, size - margin - 32, margin + 64],
    radius=16,
    fill=(6, 182, 212, 255),
)
draw.ellipse(
    [size - 206, margin + 34, size - 178, margin + 62],
    fill=(125, 211, 252, 255),
)

draw.rounded_rectangle(
    [margin + 40, size - margin - 64, margin + 190, size - margin - 46],
    radius=9,
    fill=(255, 255, 255, 75),
)
draw.rounded_rectangle(
    [margin + 40, size - margin - 38, margin + 124, size - margin - 24],
    radius=7,
    fill=(6, 182, 212, 235),
)

font = None
for fp in [
    r"C:\Windows\Fonts\segoeuib.ttf",
    r"C:\Windows\Fonts\arialbd.ttf",
    r"C:\Windows\Fonts\calibrib.ttf",
]:
    if os.path.exists(fp):
        font = ImageFont.truetype(fp, 174)
        break
if font is None:
    font = ImageFont.load_default()

text = "ICTC"
bbox = draw.textbbox((0, 0), text, font=font)
tw = bbox[2] - bbox[0]
th = bbox[3] - bbox[1]
tx = (size - tw) / 2 - bbox[0]
ty = (size - th) / 2 - bbox[1] - 18
draw.text((tx, ty), text, font=font, fill=(255, 255, 255, 255))

sub_font = None
for fp in [r"C:\Windows\Fonts\segoeuib.ttf", r"C:\Windows\Fonts\arialbd.ttf"]:
    if os.path.exists(fp):
        sub_font = ImageFont.truetype(fp, 42)
        break
if sub_font:
    sub = "TECH SUITE"
    sb = draw.textbbox((0, 0), sub, font=sub_font)
    stw = sb[2] - sb[0]
    draw.text(((size - stw) / 2, ty + th + 30), sub, font=sub_font, fill=(186, 230, 253, 255))

img.save("build/icon.png", format="PNG")
img.save(
    "build/icon.ico",
    format="ICO",
    sizes=[(256, 256), (128, 128), (64, 64), (48, 48), (32, 32), (16, 16)],
)
print("ICTC icon generated: build/icon.png & build/icon.ico")
