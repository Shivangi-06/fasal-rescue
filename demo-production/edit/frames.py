"""Helpers: pick screencast frames by time, rebuild constant-frame-rate clips."""
import bisect, json, subprocess
from pathlib import Path

class Frames:
    def __init__(self, d):
        self.d = Path(d); self.files = sorted(self.d.glob('*.jpg'), key=lambda p: float(p.stem)); self.ts = [float(p.stem) for p in self.files]
    def at(self, t):
        i = bisect.bisect_right(self.ts, t) - 1
        return self.files[max(0, i)]

def events(path):
    return {e['name']: e['t'] for e in json.load(open(path))}

def clip(frames, t0, t1, out, fps=30, speed=1.0):
    """Constant-fps video of [t0, t1] (wall clock), optionally sped up, via the concat demuxer."""
    n = int(round((t1 - t0) / speed * fps))
    lst = Path(str(out) + '.txt')
    lines, prev, run = [], None, 0
    for k in range(n):
        f = frames.at(t0 + k * speed / fps)
        if f == prev: run += 1; continue
        if prev is not None: lines += [f"file '{prev}'", f'duration {run / fps:.5f}']
        prev, run = f, 1
    lines += [f"file '{prev}'", f'duration {run / fps:.5f}', f"file '{prev}'"]
    lst.write_text('\n'.join(lines))
    tmp = str(out).replace('.mp4', '.part.mp4')
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', str(lst), '-vf', f'fps={fps},format=yuv420p',
                    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-r', str(fps), tmp], check=True)
    Path(tmp).rename(out); lst.unlink()
    return out
