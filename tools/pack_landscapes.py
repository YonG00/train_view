"""Run after rebuilding the terrain or leaf atlas. Keep raw binaries for fallback."""
import gzip
from pathlib import Path

assets = Path(__file__).resolve().parents[1] / 'assets'
for name in ('coast/nanao', 'wood/canopy', 'east/valley', 'east/horizon'):
    raw = (assets / (name + '.bin')).read_bytes()
    path = assets / (name + '.bin.gz')
    path.write_bytes(gzip.compress(raw, compresslevel=9, mtime=0))
    print(name, len(raw), '->', path.stat().st_size)
