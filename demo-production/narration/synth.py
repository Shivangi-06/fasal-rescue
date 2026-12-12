"""Generate one WAV per narration/character line with Kokoro (local, Apache-2.0 model).
Usage: python3 synth.py finale.json OUTDIR [narrator_voice]"""
import json, sys, os, soundfile as sf
from kokoro_onnx import Kokoro
M = os.environ.get('KOKORO_DIR', '/home/claude/tts')
cfg = json.load(open(sys.argv[1])); out = sys.argv[2]; os.makedirs(out, exist_ok=True)
if len(sys.argv) > 3: cfg['voices']['narrator'][0] = sys.argv[3]
k = Kokoro(f'{M}/kokoro-v1.0.int8.onnx', f'{M}/voices-v1.0.bin')
dur = {}
for key, (who, text) in cfg['lines'].items():
    p = f'{out}/{key}.wav'
    voice, lang = cfg['voices'][who]
    if not os.path.exists(p):
        a, sr = k.create(text, voice=voice, speed=0.93 if who == 'narrator' else 0.97, lang=lang)
        sf.write(p, a, sr)
    info = sf.info(p); dur[key] = round(info.frames / info.samplerate, 2)
    print(key, dur[key], flush=True)
json.dump(dur, open(f'{out}/durations.json', 'w'), indent=1)
