#!/usr/bin/env python3
"""Gera variantes WebP responsivas sem alterar os arquivos originais.

Requisito local: python3 -m pip install -r requirements-image.txt
Execução na raiz do repositório: python3 scripts/optimize-images.py
"""
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "img" / "optimized"
ASSETS = {
    "hero.jpg": (768, 1280, 1920),
    "bullying.png": (480, 800, 1280),
    "cyberbullying.png": (480, 800, 1184),
    "nomofobia.jpg": (480, 800, 1280),
    "logo-proteja-a-mente.png": (860,),
}


def webp_variant(source: Path, width: int, output: Path) -> None:
    with Image.open(source) as opened:
        image = ImageOps.exif_transpose(opened)
        if width >= image.width:
            resized = image.copy()
        else:
            height = round(image.height * width / image.width)
            resized = image.resize((width, height), Image.Resampling.LANCZOS)
        options = {
            "format": "WEBP",
            "quality": 92 if source.name.startswith("logo-") else 83,
            "method": 6,
            "exact": True,
        }
        if "icc_profile" in image.info:
            options["icc_profile"] = image.info["icc_profile"]
        if "A" in resized.getbands():
            options["alpha_quality"] = 100
        output.parent.mkdir(parents=True, exist_ok=True)
        resized.save(output, **options)
        resized.close()


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    total_before = 0
    total_after = 0
    for filename, widths in ASSETS.items():
        source = ROOT / "img" / filename
        if not source.is_file():
            raise FileNotFoundError(f"Imagem original não encontrada: {source}")
        total_before += source.stat().st_size
        for width in widths:
            output = OUT / f"{source.stem}-{width}.webp"
            webp_variant(source, width, output)
            size = output.stat().st_size
            total_after += size
            print(f"{output.relative_to(ROOT)}: {size:,} bytes")
    print(f"Originais usados como fallback: {total_before:,} bytes")
    print(f"Total das variantes geradas: {total_after:,} bytes")


if __name__ == "__main__":
    main()
