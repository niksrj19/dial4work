"""Generates the PWA icons (placeholder brand mark: orange tile with a white house-and-wrench shape).
Run: npm run icons  — replace with real artwork when the brand is ready."""
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / "public" / "icons"
OUT.mkdir(parents=True, exist_ok=True)
BRAND = (194, 65, 12, 255)
WHITE = (255, 255, 255, 255)


def draw_mark(size: int, padding: float) -> Image.Image:
    img = Image.new("RGBA", (size, size), BRAND)
    d = ImageDraw.Draw(img)
    s = size * (1 - 2 * padding)
    ox = oy = size * padding

    def p(x: float, y: float):
        return (ox + x * s, oy + y * s)

    # house outline
    d.polygon([p(0.5, 0.12), p(0.9, 0.46), p(0.1, 0.46)], fill=WHITE)
    d.rectangle([p(0.2, 0.44), p(0.8, 0.88)], fill=WHITE)
    # door
    d.rectangle([p(0.42, 0.6), p(0.58, 0.88)], fill=BRAND)
    return img


def save(name: str, size: int, padding: float, rounded: bool = True):
    img = draw_mark(size, padding)
    if rounded:
        mask = Image.new("L", (size, size), 0)
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, size - 1, size - 1], radius=int(size * 0.22), fill=255)
        bg = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        bg.paste(img, (0, 0), mask)
        img = bg
    img.save(OUT / name)


save("icon-192.png", 192, 0.18)
save("icon-512.png", 512, 0.18)
save("maskable-512.png", 512, 0.28, rounded=False)  # extra safe-zone padding for Android masks
save("apple-touch-icon.png", 180, 0.18, rounded=False)
print("icons written to", OUT)
