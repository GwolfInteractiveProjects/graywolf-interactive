"""Build the hero wolf maps (grey metallic albedo + depth) from a source portrait.

Usage: python3 -I scripts/build-wolf-maps.py <source-image> <out-dir>
Produces wolf-albedo.webp (grey, metal-toned) and wolf-depth.webp (grayscale height).
"""
import sys
import numpy as np
from PIL import Image, ImageFilter

src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert("RGB")
w, h = im.size
a = np.asarray(im).astype(np.float32) / 255.0

# Perceptual luminance; take max channel into account so baked coloured glow becomes bright metal.
lum = 0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2]
mx = a.max(axis=2)
g = 0.65 * lum + 0.35 * mx

# Metallic tone curve: crush blacks, lift mids, S-curve for hard steel contrast.
g = np.clip((g - 0.03) / 0.9, 0, 1)
g = g ** 0.9
g = g * g * (3 - 2 * g)
g = np.clip(g * 1.08, 0, 1)

# Cool steel tint (very slight), stays grey.
steel = np.stack([g * 0.96, g * 0.985, g * 1.0], axis=-1)
Image.fromarray((np.clip(steel, 0, 1) * 255).astype(np.uint8)).save(f"{out}/wolf-albedo.webp", quality=88, method=6)

# Depth: ellipsoid bust prior + soft luminance relief + object mask.
yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
u, v = xx / w, yy / h
head = 1 - np.clip(((u - 0.5) / 0.30) ** 2 + ((v - 0.45) / 0.36) ** 2, 0, 1)
snout = 1 - np.clip(((u - 0.5) / 0.11) ** 2 + ((v - 0.56) / 0.12) ** 2, 0, 1)
body = 1 - np.clip(((u - 0.5) / 0.55) ** 2 + ((v - 0.95) / 0.55) ** 2, 0, 1)
prior = np.maximum(np.maximum(head ** 0.6, body ** 0.8 * 0.75), 0) + snout ** 1.2 * 0.35

blur_big = np.asarray(Image.fromarray((lum * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(w / 60))).astype(np.float32) / 255
blur_small = np.asarray(Image.fromarray((lum * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(w / 400))).astype(np.float32) / 255
blur_sil = np.asarray(Image.fromarray((lum * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(w / 22))).astype(np.float32) / 255
mask = np.clip((blur_sil - 0.015) / 0.05, 0, 1)
ears = np.maximum(
    1 - np.clip(((u - 0.34) / 0.09) ** 2 + ((v - 0.13) / 0.14) ** 2, 0, 1),
    1 - np.clip(((u - 0.66) / 0.09) ** 2 + ((v - 0.13) / 0.14) ** 2, 0, 1),
)
prior = np.maximum(prior, ears ** 0.7 * 0.55)

depth = (0.74 * prior + 0.12 * blur_big + 0.14 * blur_small) * mask
depth = depth / max(depth.max(), 1e-5)
Image.fromarray((depth * 255).astype(np.uint8), "L").filter(ImageFilter.GaussianBlur(1.2)).save(f"{out}/wolf-depth.webp", quality=90, method=6)
print("ok", w, h)
