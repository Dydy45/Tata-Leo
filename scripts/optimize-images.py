#!/usr/bin/env python3
"""Convertit une photo en WebP redimensionné (et orientée selon l'EXIF).

Usage : python3 scripts/optimize-images.py SOURCE.jpg SORTIE.webp LARGEUR [QUALITE]
Exemple : python3 scripts/optimize-images.py ~/photo.jpg images/nouveau-produit.webp 1000
"""
import sys
from PIL import Image, ImageOps


def optimize(src, dst, width, quality=78):
    im = ImageOps.exif_transpose(Image.open(src)).convert("RGB")
    if im.width > width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    im.save(dst, "WEBP", quality=quality, method=6)
    return im.size


if __name__ == "__main__":
    if len(sys.argv) < 4:
        sys.exit(__doc__)
    q = int(sys.argv[4]) if len(sys.argv) > 4 else 78
    print(optimize(sys.argv[1], sys.argv[2], int(sys.argv[3]), q))
