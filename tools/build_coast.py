"""Prepare the Nan'ao relief. Pass a tile cache as the sole argument.
Input: Mapzen Terrarium, zoom 12. Output: two bytes per vertex, elevation
in 2.25 m units and visibility towards the sun. See EAST.md for attribution.
"""
from io import BytesIO
from pathlib import Path
from sys import argv
from urllib.request import urlopen

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter


def tile(x, y, cache):
    path = cache / f'{x}-{y}.png'
    if not path.exists():
        url = f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/{x}/{y}.png'
        with urlopen(url, timeout=30) as stream:
            path.write_bytes(stream.read())
    a = np.asarray(Image.open(BytesIO(path.read_bytes())).convert('RGB'), dtype=float)
    return (a[:, :, 0] - 128) * 256 + a[:, :, 1] + a[:, :, 2] / 256


def build(cache):
    cache.mkdir(exist_ok=True, parents=True)
    mainland = np.block([[tile(x, y, cache) for x in range(3378, 3381)]
                         for y in range(1772, 1775)])
    # South side first. The northern edge falls in the strait off the island.
    height = gaussian_filter(np.maximum(0, mainland[226:563, :][::-1] - 2), .68)
    height = np.clip(np.rint(height / 2.25), 0, 255)
    # Horizon test with the same stage scale and sun used in coast.js.
    z = height * 2.25 * .52
    horizon = np.full_like(z, -.6)
    for i in range(1, 120):
        j = round(i * 8 / 16.4 * .55 / .797)
        view = np.s_[:z.shape[0]-i, :z.shape[1]-j]
        slope = (z[i:, j:] - z[view]) / np.hypot(8*i, 16.4*j)
        horizon[view] = np.maximum(horizon[view], slope)
    sun = np.clip((.34 - horizon) / .17, 0, 1)
    out = Path(__file__).resolve().parents[1] / 'assets' / 'coast' / 'nanao.bin'
    out.parent.mkdir(exist_ok=True)
    np.stack([height, np.rint(sun * 255)], axis=-1).astype('u1').tofile(out)
    print(out, height.shape, z.max())


if __name__ == '__main__':
    build(Path(argv[1]))
