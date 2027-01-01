from datetime import datetime
from pathlib import Path
from PIL import Image, ExifTags

memories_dir = Path("assets/images/memories")
exts = {".jpg", ".jpeg", ".png", ".webp"}

EXIF_DATE_TAGS = ("DateTimeOriginal", "DateTimeDigitized", "DateTime")
tag_lookup = {v: k for k, v in ExifTags.TAGS.items()}


def get_photo_timestamp(path: Path) -> tuple[float, str]:
    try:
        with Image.open(path) as img:
            exif = img.getexif()
            if exif:
                for tag_name in EXIF_DATE_TAGS:
                    tag_id = tag_lookup.get(tag_name)
                    raw = exif.get(tag_id) if tag_id else None
                    if raw:
                        dt = datetime.strptime(str(raw).strip(), "%Y:%m:%d %H:%M:%S")
                        return (dt.timestamp(), f"EXIF:{tag_name}")
    except Exception:
        pass
    stat = path.stat()
    return (stat.st_mtime, "MTIME")


files = [
    p for p in memories_dir.iterdir()
    if p.is_file() and p.suffix.lower() in exts and not p.name.startswith("_tmp_")
]

ranked = sorted(
    ((get_photo_timestamp(p), p) for p in files),
    key=lambda item: (item[0][0], item[1].name.lower())
)

# Tahap 1: rename ke nama sementara agar tidak saling menimpa
staged = []
for idx, ((ts, src_type), path) in enumerate(ranked, start=1):
    tmp_path = memories_dir / f"_tmp_{idx:02d}.jpg"
    path.rename(tmp_path)
    staged.append((idx, tmp_path, ts, src_type, path.name))

# Tahap 2: rename ke 01.jpg .. NN.jpg
for idx, tmp_path, ts, src_type, old_name in staged:
    final_path = memories_dir / f"{idx:02d}.jpg"
    tmp_path.rename(final_path)
    tgl = datetime.fromtimestamp(ts).strftime("%Y-%m-%d %H:%M:%S")
    print(f"{old_name} -> {final_path.name}  ({tgl} | {src_type})")

print(f"\nSelesai! Total {len(staged)} foto terurut rapi.")