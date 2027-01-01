from pathlib import Path
from PIL import Image, ImageOps
from pillow_heif import register_heif_opener

register_heif_opener()

src_dir = Path("assets/images/memories")
out_dir = src_dir / "converted"
out_dir.mkdir(exist_ok=True)

files = sorted(
    [p for p in src_dir.iterdir() if p.is_file() and p.name != ".DS_Store"],
    key=lambda p: p.name.lower()
)

index = 1
for file_path in files:
    try:
        with Image.open(file_path) as img:
            # Rapikan orientasi foto iPhone (EXIF) & ubah ke RGB agar bisa disimpan sebagai JPG
            img = ImageOps.exif_transpose(img).convert("RGB")
            out_path = out_dir / f"{index:02d}.jpg"
            img.save(out_path, "JPEG", quality=90)
            print(f"[OK] {file_path.name} -> {out_path.name}")
            index += 1
    except Exception as e:
        print(f"[SKIP] {file_path.name}: {e}")

print(f"\nSelesai! Total {index - 1} foto tersimpan di: {out_dir}")