"""Pack 3x2 Mapzen Terrarium elevation tiles into a region-local metre grid."""
import sys
from pathlib import Path
from urllib.request import urlopen
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image

REGIONS = {'forest': (3429,1362), 'prairie': (3408,1397),
           'tianshan': (3051,1492), 'qinghai': (3179,1591), 'badain': (3212,1553),
           'guilin': (3304,1754)}
TARGET = Path(__file__).resolve().parents[1] / 'assets' / 'ranges'

def get(cache, x, y):
    path = cache / f'{x}-{y}.png'
    if not path.exists():
        url = f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/{x}/{y}.png'
        with urlopen(url, timeout=35) as res:
            path.write_bytes(res.read())
    data = np.asarray(Image.open(path).convert('RGB'), dtype=float)
    return (data[:,:,0] - 128)*256 + data[:,:,1] + data[:,:,2]/256

def build(cache, name):
    cache.mkdir(exist_ok=True, parents=True)
    TARGET.mkdir(exist_ok=True, parents=True)
    x, y = REGIONS[name]
    with ThreadPoolExecutor(max_workers=4) as pool:
        tiles = list(pool.map(lambda i: get(cache, x+i%3, y+i//3), range(6)))
    grid = np.block([tiles[:3],tiles[3:]])
    print(name, np.percentile(grid,[0,5,25,50,75,95,100]),np.unravel_index(grid.argmax(),grid.shape),flush=True)
    np.rint(grid).astype('<i2').tofile(TARGET / (name + '.bin'))

if __name__=='__main__':
    for region in sys.argv[2:] or REGIONS:
        build(Path(sys.argv[1]),region)
