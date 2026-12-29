from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
from rembg import new_session, remove

src = Image.open("me.jpg").convert("RGBA")
w, h = src.size
draw = ImageDraw.Draw(src)
draw.rectangle([int(w * 0.82), int(h * 0.84), w, h], fill=(16, 16, 18, 255))

session = new_session("bria-rmbg")
cut = remove(src, session=session, post_process_mask=True)

r, g, b, a = cut.split()
a = a.filter(ImageFilter.GaussianBlur(radius=0.6))
cut = Image.merge("RGBA", (r, g, b, a))

Path("public").mkdir(exist_ok=True)
cut.save("public/me.webp", "WEBP", lossless=True)
print("Saved public/me.webp", cut.size)
