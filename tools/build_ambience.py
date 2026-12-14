"""Build the independent nature loops. See notices/nature.md for credits.
Usage: python3 tools/build_ambience.py /path/to/original/recordings
Requires FFmpeg with libmp3lame, and NumPy. No network or runtime dependencies.
"""
from pathlib import Path
from subprocess import run
from sys import argv

import numpy as np

RATE = 24000
OUTPUT = Path(__file__).resolve().parents[1] / "assets" / "audio"
# Source, trim start, period, overlap, channels, filters (Hz), RMS in dBFS.
LOOPS = {
    "snow": ("abisko.wav", 2, 37, 3, 2, 88, 2050, -24.0),
    "pine": ("pine.ogg", 6, 39, 4, 2, 104, 2700, -24.0),
    "lark": ("lark.ogg", 3, 33, 3, 1, 840, 6100, -24.0),
    "gull": ("gull.mp3", 1, 16, 2, 1, 420, 3900, -24.0),
    "tide": ("waves.ogg", 10, 37, 3, 2, 84, 7900, -22.5),
    "lap": ("lap.ogg", 93, 31, 3, 2, 84, 5900, -23.0),
    "stream": ("river.ogg", .25, 8, 2, 2, 125, 6500, -23.0),
    "grove": ("forest.ogg", 10, 29, 3, 2, 235, 7400, -24.0),
    "summer": ("field.ogg", 8, 11, 1, 1, 740, 7800, -24.0),
}


def build(root, name, spec):
    source, start, period, overlap, channels, low, high, level = spec
    pcm = ["-ar", str(RATE), "-ac", str(channels), "-f", "f32le"]
    filters = (f"aresample={RATE},atrim=start_sample={int(start*RATE)}:"
               f"end_sample={int((start+period+overlap)*RATE)},highpass=f={low},lowpass=f={high}")
    data = run(["ffmpeg", "-v", "error", "-i", str(root / source), "-af", filters,
                *pcm, "pipe:1"], capture_output=True, check=True).stdout
    samples = np.frombuffer(data, dtype="<f4").reshape(-1, channels).astype(float)
    if len(samples) != (period + overlap) * RATE:
        raise ValueError(f"Incomplete recording: {source}")
    # Reduce sudden nearby splashes while preserving the shape of each wave.
    window = RATE // 4
    power = np.mean(samples.reshape(-1, window, channels)**2, axis=(1, 2))
    gain = np.clip((power.mean() / np.maximum(power, 1e-12))**.23, .44, 1.44)
    samples *= np.interp(np.arange(len(samples)), (np.arange(len(gain))+.5)*window, gain)[:, None]
    n = overlap * RATE
    w = np.linspace(0, np.pi/2, n)[:, None]
    cross = np.cos(w)*samples[-n:] + np.sin(w)*samples[:n]
    loop = np.concatenate([samples[n:-n], cross])
    loop *= 10**(level/20) / np.sqrt(np.mean(loop**2))
    loop = .8 * np.tanh(loop/.8)
    # Leave a continuation on both sides of the MP3 cut to avoid padding
    # and decoder latency, even in browsers without gapless MP3 decoding.
    pad = RATE // 4
    padded = np.concatenate([loop[-pad:], loop, loop[:pad]])
    run(["ffmpeg", "-v", "error", "-y", *pcm, "-i", "pipe:0", "-map_metadata", "-1",
         "-c:a", "libmp3lame", "-b:a", "96k" if channels == 2 else "56k",
         str(OUTPUT / (name + ".mp3"))], input=padded.astype("<f4").tobytes(), check=True)


if __name__ == "__main__":
    for key in argv[2:] or LOOPS:
        build(Path(argv[1]), key, LOOPS[key])
