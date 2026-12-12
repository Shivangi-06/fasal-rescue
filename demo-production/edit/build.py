"""Assemble a Bolo Kisan video from screencast frames, cards and narration.
Usage: python3 build.py finale|walkthrough"""
import json, subprocess, sys, os
from pathlib import Path
import soundfile as sf
from frames import Frames, events, clip
import cards as K

FPS = 30
def sh(*a): subprocess.run(list(a), check=True)
def dur(p): i = sf.info(str(p)); return i.frames / i.samplerate

class Video:
    def __init__(self, name, raw, audio, lines):
        self.name, self.raw, self.audio = name, Path(raw), Path(audio)
        self.work = Path(f'/home/claude/vid/work/{name}'); self.work.mkdir(parents=True, exist_ok=True)
        self.lines = lines; self.scenes = []; self.cards = {}
        self.E = events(self.raw / 'events.json') if (self.raw / 'events.json').exists() else {}
        self._frames = {}
    def fr(self, cam):
        if cam not in self._frames: self._frames[cam] = Frames(cam if cam.startswith('/') else self.raw / cam)
        return self._frames[cam]
    def a(self, key): return self.audio / f'{key}.wav'

    def scene(self, sid, layout, bg=None, cams=(), t0=None, t1=None, cues=(), hold=0.0, pad=0.8):
        """cues: (key, 'end'|'start', wall_time). Times are wall clock of the recording (or 0-based for cards)."""
        placed = []
        for key, mode, at in cues:
            d = dur(self.a(key)); s = at - d if mode == 'end' else at
            placed.append([key, s, d])
        placed.sort(key=lambda c: c[1])
        for i in range(1, len(placed)):             # never let two voices overlap
            prev_end = placed[i - 1][1] + placed[i - 1][2] + 0.25
            if placed[i][1] < prev_end:
                print(f'  {sid}: shift {placed[i][0]} by {prev_end - placed[i][1]:.2f}s'); placed[i][1] = prev_end
        start = min([t0] + [c[1] - 0.4 for c in placed]) if t0 is not None else 0.0
        end = max([t1 if t1 is not None else 0] + [c[1] + c[2] + pad for c in placed]) + hold
        self.scenes.append(dict(id=sid, layout=layout, bg=bg, cams=cams, start=start, end=end, cues=[(k, s - start, d) for k, s, d in placed]))

    def build_scene(self, sc):
        out = self.work / f"{sc['id']}.mp4"
        D = sc['end'] - sc['start']
        lay = sc['layout']
        vin, filt = [], []
        if lay == 'full':
            c = clip(self.fr(sc['cams'][0]), sc['start'], sc['end'], self.work / f"{sc['id']}_c0.mp4", FPS)
            vin = ['-i', str(c)]; filt.append('[0:v]scale=1920:1080,setsar=1[v0]'); last = 'v0'
        else:
            vin = ['-loop', '1', '-framerate', str(FPS), '-t', f'{D:.3f}', '-i', str(self.work / f"bg_{sc['bg']}.png")]
            last = '0:v'
            slots = {'phone': [('phone', 'phone')], 'split': [('split_l', 'split'), ('split_r', 'split')], 'desk': [('desk', 'desk')], 'card': []}[lay]
            for i, (cam, (g, m)) in enumerate(zip(sc['cams'], slots)):
                c = clip(self.fr(cam), sc['start'], sc['end'], self.work / f"{sc['id']}_c{i}.mp4", FPS)
                G = K.GEOM[g]
                vin += ['-i', str(c), '-loop', '1', '-i', str(self.work / f'mask_{m}.png')]
                vi, mi = 1 + 2 * i, 2 + 2 * i
                filt.append(f"[{vi}:v]scale={G['w']}:{G['h']}:flags=lanczos,format=yuva420p[s{i}];[{mi}:v]format=gray,scale={G['w']}:{G['h']}[m{i}];[s{i}][m{i}]alphamerge[a{i}]")
                filt.append(f"[{last}][a{i}]overlay={G['x']}:{G['y']}:shortest=1[o{i}]"); last = f'o{i}'
        fd = min(0.35, D / 4)
        filt.append(f"[{last}]fps={FPS},format=yuv420p,fade=t=in:st=0:d={fd},fade=t=out:st={D - fd:.3f}:d={fd},trim=duration={D:.3f}[vout]")
        # audio: voices at their offsets
        ain, amix = [], []
        base = len([x for x in vin if x == '-i'])
        for j, (key, off, d) in enumerate(sc['cues']):
            ain += ['-i', str(self.a(key))]
            amix.append(f"[{base + j}:a]aresample=48000,aformat=channel_layouts=stereo,adelay={int(off * 1000)}|{int(off * 1000)}[x{j}]")
        if sc['cues']:
            filt += amix; filt.append(''.join(f'[x{j}]' for j in range(len(sc['cues']))) + f"amix=inputs={len(sc['cues'])}:normalize=0,apad,atrim=duration={D:.3f}[aout]")
        else:
            filt.append(f"anullsrc=r=48000:cl=stereo,atrim=duration={D:.3f}[aout]")
        tmp = str(out).replace('.mp4', '.part.mp4')
        sh('ffmpeg', '-loglevel', 'error', '-y', *vin, *ain, '-filter_complex', ';'.join(filt), '-map', '[vout]', '-map', '[aout]',
           '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-pix_fmt', 'yuv420p', '-r', str(FPS), '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-t', f'{D:.3f}', tmp)
        os.replace(tmp, out); return out

    def subtitles(self, offsets):
        def ts(t): h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60; return f'{h}:{m:02d}:{s:05.2f}'
        def srt(t): ms = int(round(t * 1000)); return f'{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}'
        ass = ["[Script Info]", "ScriptType: v4.00+", "PlayResX: 1920", "PlayResY: 1080", "WrapStyle: 0", "",
               "[V4+ Styles]", "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
               "Style: N,Inter,40,&H00FFFFFF,&H00FFFFFF,&H00364C17,&HC0364C17,0,0,0,0,100,100,0,0,3,14,0,2,260,260,34,1",
               "Style: H,Noto Sans Devanagari,42,&H0054C2F5,&H00FFFFFF,&H001D1F1A,&HC81D1F1A,1,0,0,0,100,100,0,0,3,14,0,2,260,260,34,1", "",
               "[Events]", "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text"]
        srts, n = [], 0
        for sc, off in zip(self.scenes, offsets):
            for key, o, d in sc['cues']:
                who, text = self.lines[key][:2]
                trans = self.lines[key][2] if len(self.lines[key]) > 2 else None
                st, en = off + o, off + o + d
                chunks = split_text(text) if who == 'narrator' else [text]
                L = sum(len(c) for c in chunks)
                t = st
                for c in chunks:
                    e = t + d * len(c) / L
                    label = '' if who == 'narrator' else f"{who.capitalize()}: "
                    body = label + c + (('\\N{\\fs30\\b0\\c&HFFFFFF&}' + trans) if trans and len(chunks) == 1 else '')
                    ass.append(f"Dialogue: 0,{ts(t)},{ts(e - 0.05)},{'N' if who == 'narrator' else 'H'},,0,0,0,,{body}")
                    n += 1; srts.append(f"{n}\n{srt(t)} --> {srt(e - 0.05)}\n{label}{c}" + (f"\n{trans}" if trans and len(chunks) == 1 else '') + "\n")
                    t = e
        return '\n'.join(ass) + '\n', '\n'.join(srts)

def split_text(text, maxlen=78):
    import re
    parts = re.split(r'(?<=[.?!:])\s+', text.strip())
    out = []
    for p in parts:
        while len(p) > maxlen:
            cut = p.rfind(', ', 0, maxlen); cut = cut + 1 if cut > 20 else p.rfind(' ', 0, maxlen)
            out.append(p[:cut].strip()); p = p[cut:].strip()
        if p: out.append(p)
    return out

def music(seconds, path, gain=0.06):
    """A soft, original pad (our own synthesis: no third-party rights)."""
    import numpy as np
    sr = 48000; t = np.arange(int(seconds * sr)) / sr
    chords = [(220.0, 261.63, 329.63), (174.61, 220.0, 261.63), (196.0, 246.94, 293.66), (164.81, 207.65, 246.94)]
    y = np.zeros_like(t); L = 6.0
    for k, ch in enumerate(chords * int(seconds // (L * 4) + 2)):
        s = int(k * L * sr); e = min(len(t), s + int((L + 2) * sr))
        if s >= len(t): break
        tt = t[s:e] - t[s]; env = np.minimum(1, tt / 2.0) * np.minimum(1, np.maximum(0, (L + 2 - tt)) / 2.0)
        for f in ch:
            y[s:e] += env * (np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(2 * np.pi * 2 * f * tt + 0.5)) / 3
    y = np.convolve(y, np.ones(400) / 400, mode='same')
    y = y / (np.abs(y).max() + 1e-9) * gain
    fade = np.minimum(1, np.minimum(t / 3, (seconds - t) / 3))
    sf.write(path, np.stack([y * fade, y * fade], 1), sr)

def assemble(v, final, music_gain=0.06):
    K.masks(v.work)
    K.render({f'bg_{k}': h for k, h in v.cards.items()}, v.work)
    outs = [v.build_scene(sc) for sc in v.scenes]
    offsets, t = [], 0.0
    for sc in v.scenes: offsets.append(t); t += sc['end'] - sc['start']
    lst = v.work / 'list.txt'; lst.write_text('\n'.join(f"file '{o}'" for o in outs))
    joined = v.work / 'joined.mp4'
    sh('ffmpeg', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', str(lst), '-c', 'copy', str(joined))
    ass, srt = v.subtitles(offsets)
    (v.work / 'subs.ass').write_text(ass); Path(final).with_suffix('.srt').write_text(srt)
    music(t + 1, v.work / 'music.wav', music_gain)
    tmp = str(final).replace('.mp4', '.part.mp4')
    sh('ffmpeg', '-loglevel', 'error', '-y', '-i', str(joined), '-i', str(v.work / 'music.wav'),
       '-filter_complex', f"[0:v]ass={v.work / 'subs.ass'}[v];[0:a][1:a]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.95[a]",
       '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-r', str(FPS),
       '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', tmp)
    os.replace(tmp, final)
    print(f'{final}: {t:.1f}s, {len(v.scenes)} scenes')
    return t, offsets

if __name__ == '__main__':
    import importlib
    importlib.import_module(f'story_{sys.argv[1]}').main()
