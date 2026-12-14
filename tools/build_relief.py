"""Generate a tileable microrelief atlas, no photos. Requires NumPy, SciPy and Pillow."""
from pathlib import Path
import numpy as np
from scipy.ndimage import map_coordinates, gaussian_filter
from PIL import Image

size = 1024
rng = np.random.default_rng(36708)
y, x = np.indices((size, size), dtype=float) / size


def field(freq, u=x, v=y):
    values = rng.standard_normal((freq, freq))
    return map_coordinates(values, [v*freq, u*freq], order=3, mode='grid-wrap')


# Fractures follow irregular ridgelines. Each octave follows the earlier
# one so fine features bend with the larger channels.
u = x + .023*field(5) + .006*field(17)
v = y + .028*field(4) + .008*field(13)
z = np.zeros_like(x)
weight = 1
for octave in range(7):
    ridge = np.abs(field(8 << octave, u, v))
    z += (.78-ridge)*weight
    weight = (.68+.39*np.clip(1-ridge, 0, 1)) * .59**(octave+1)
    u += ridge*.006/(2**octave)
    v -= ridge*.004/(2**octave)

# Store fine relief in red, coarse height in green and a high-frequency
# slope in blue. Decode as data, never sRGB, and prefilter at distance.
fine = z-gaussian_filter(z, 9, mode='wrap')
slope = np.roll(z, 1, 0)-np.roll(z, -1, 0) + np.roll(z, 1, 1)-np.roll(z, -1, 1)
rgb = np.stack([.5 + 1.13*fine, .46 + .24*z, .5 + 1.18*slope], axis=2)
dest = Path(__file__).resolve().parents[1] / 'assets/ranges/relief.jpg'
Image.fromarray(np.clip(rgb*255, 0, 255).astype('uint8')).save(dest,quality=91,subsampling=0)
