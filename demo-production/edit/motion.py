"""Motion-graphics renderer for the Bolo Kisan videos.

Each scene is an HTML stage (1920x1080) with a deterministic render(t). Real screencast frames are
swapped into device frames by time, so animations and recordings share one clock. Frames are
filmed by stepping t at 30 fps (JPEG), then encoded per scene and joined with audio, subtitles,
music and sound effects."""
import json, os, subprocess, sys, shutil
from pathlib import Path
import soundfile as sf
from playwright.sync_api import sync_playwright
from frames import Frames

FPS = 30
F = '/home/claude/vid/fonts/node_modules/@fontsource-variable'
ASSETS = Path('/home/claude/vid/motion/assets')
FIG = json.loads((ASSETS / 'figures.json').read_text())
LOGO = json.loads((ASSETS / 'logo.json').read_text())['mark']
SFX = Path(__file__).parent / 'sfx'
C = dict(green='#174C36', deep='#0F3325', ivory='#F8F5E8', gold='#E4B34F', sage='#A8C29D', earth='#39372D', lilac='#6D4AFF', lilac_bg='#ECE6FF', red='#B4412E', paper='#EFE9D6')

def fig(name, w):
    return FIG[name].replace('<svg', f'<svg style="width:{w}px;height:auto;display:block"', 1)
def logo(w):
    return LOGO.replace('width="26" height="26"', f'width="{w}" height="{w}"', 1)

BASE_CSS = f"""
@font-face{{font-family:AL;font-weight:100 900;src:url(file://{F}/anek-latin/files/anek-latin-latin-wght-normal.woff2)}}
@font-face{{font-family:AD;font-weight:100 900;src:url(file://{F}/anek-devanagari/files/anek-devanagari-devanagari-wght-normal.woff2)}}
@font-face{{font-family:AB;font-weight:100 900;src:url(file://{F}/anek-bangla/files/anek-bangla-bengali-wght-normal.woff2)}}
*{{box-sizing:border-box;margin:0;padding:0}}
html,body{{width:1920px;height:1080px;overflow:hidden;background:{C['ivory']}}}
body{{font-family:AL,AD,AB,'Noto Sans Devanagari','Noto Sans Tamil','Noto Sans Telugu','Noto Sans Kannada','Noto Sans Gujarati','Noto Sans Gurmukhi','Noto Sans Oriya',sans-serif;color:{C['earth']}}}
#stage{{position:absolute;inset:0;overflow:hidden}}
.paper{{position:absolute;inset:0;opacity:.07;background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3'/></filter><rect width='300' height='300' filter='url(%23n)'/></svg>")}}
.abs{{position:absolute}}
.chap{{position:absolute;left:96px;top:58px;display:flex;align-items:center;gap:14px;font-size:24px;font-weight:600;color:{C['green']}}}
.chap b{{display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:{C['green']};color:{C['ivory']};font-size:20px}}
.h1{{font-size:62px;line-height:1.05;font-weight:680;color:{C['green']};letter-spacing:-.01em}}
.pill{{display:inline-flex;align-items:center;gap:10px;padding:10px 20px;border-radius:999px;font-size:22px;font-weight:620}}
.card{{background:#fff;border-radius:22px;box-shadow:0 1px 0 rgba(57,55,45,.06),0 18px 40px -18px rgba(23,76,54,.28)}}
.phone{{position:absolute;background:#1b1d18;border-radius:60px;padding:16px;box-shadow:0 40px 80px -30px rgba(15,51,37,.55),0 0 0 2px #2a2c26 inset}}
.phone img{{display:block;border-radius:44px;background:#fff}}
.desk{{position:absolute;border-radius:18px;background:#e9e4d3;box-shadow:0 40px 90px -36px rgba(15,51,37,.5)}}
.desk .bar{{height:44px;display:flex;align-items:center;gap:9px;padding:0 18px}}
.desk .bar i{{width:13px;height:13px;border-radius:50%}}
.desk img{{display:block;border-radius:0 0 18px 18px}}
.dip{{position:absolute;inset:0;background:{C['ivory']};pointer-events:none}}
.field{{position:absolute;left:0;right:0;bottom:0;height:240px}}
.tag{{position:absolute;padding:8px 16px;border-radius:999px;font-size:19px;font-weight:600}}
"""

JS_BASE = r"""
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const ease=x=>{x=clamp(x);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2};
const out=x=>{x=clamp(x);return 1-Math.pow(1-x,3)};
const seg=(t,a,d)=>ease((t-a)/d);
const $=s=>document.querySelector(s); const $$=s=>[...document.querySelectorAll(s)];
function show(el,t,at,d=.5,dy=24){ if(typeof el==='string') el=$(el); if(!el) return; const p=out((t-at)/d); el.style.opacity=p; el.style.transform=`translateY(${(1-p)*dy}px)`; }
function hide(el,t,at,d=.4){ if(typeof el==='string') el=$(el); if(!el) return; const p=clamp((t-at)/d); el.style.opacity=Math.min(parseFloat(el.style.opacity||1),1-p); }
function frameAt(cam,wall){const F=FR[cam]; let lo=0,hi=F.ts.length-1; if(wall<=F.ts[0]) return F.files[0]; while(lo<hi){const m=(lo+hi+1)>>1; if(F.ts[m]<=wall) lo=m; else hi=m-1;} return F.files[lo];}
async function feed(t){ const ps=[]; for(const img of $$('img[data-cam]')){ const f='file://'+frameAt(img.dataset.cam, START+t); if(img.dataset.src!==f){ img.dataset.src=f; img.src=f; ps.push(img.decode().catch(()=>{})); } } await Promise.all(ps); }
function dip(t){ const a=clamp(1-t/.35), b=clamp((t-(D-.35))/.35); $('.dip').style.opacity=Math.max(a,b); }
async function render(t){ update(t); dip(t); await feed(t); return true; }
"""

FIELD_SVG = f"""<svg class="field" viewBox="0 0 1920 240" preserveAspectRatio="none"><path d="M0 120 C 420 70 820 160 1240 110 S 1720 80 1920 120 V240 H0Z" fill="{C['sage']}" opacity=".32"/><path d="M0 180 C 520 140 920 210 1420 170 S 1800 150 1920 175 V240 H0Z" fill="{C['sage']}" opacity=".5"/></svg>"""

def page(body, js, frames=None, start=0.0, D=5.0, bg=None):
    fr = {}
    for cam, f in (frames or {}).items():
        fr[cam] = {'ts': f.ts, 'files': [str(p) for p in f.files]}
    return (f"<!doctype html><html><head><meta charset='utf-8'><style>{BASE_CSS}</style></head><body>"
            f"<div id='stage' style='background:{bg or C['ivory']}'>{body}<div class='dip'></div></div>"
            f"<script>const FR={json.dumps(fr)};const START={start};const D={D};{JS_BASE}{js}</script></body></html>")

def render_clip(html, D, out, workdir, browser):
    """Film the HTML stage at 30 fps into an mp4 (no audio)."""
    wd = Path(workdir); shutil.rmtree(wd, ignore_errors=True); wd.mkdir(parents=True)
    hp = wd / 'scene.html'; hp.write_text(html)
    p = browser.new_page(viewport={'width': 1920, 'height': 1080})
    p.goto(f'file://{hp}'); p.evaluate('document.fonts.ready'); p.wait_for_timeout(300)
    n = int(round(D * FPS))
    for i in range(n):
        p.evaluate(f'render({i / FPS:.4f})')
        p.screenshot(path=str(wd / f'{i:05d}.jpg'), type='jpeg', quality=90)
    p.close()
    tmp = str(out).replace('.mp4', '.part.mp4')
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-framerate', str(FPS), '-i', str(wd / '%05d.jpg'), '-c:v', 'libx264', '-preset', 'veryfast',
                    '-crf', '18', '-pix_fmt', 'yuv420p', '-r', str(FPS), tmp], check=True)
    os.replace(tmp, out); shutil.rmtree(wd, ignore_errors=True)
    return out

def mix_audio(cues, sfx, D, audio_dir, out):
    """Voices at their offsets (never overlapping, placed by build.Video) plus sound effects."""
    ins, filt = [], []
    items = [(str(Path(audio_dir) / f'{k}.wav'), o, 1.0) for k, o, d in cues] + [(str(SFX / f'{n}.wav'), o, g) for n, o, g in sfx]
    for j, (pth, off, g) in enumerate(items):
        ins += ['-i', pth]
        ms = max(0, int(off * 1000))
        filt.append(f"[{j}:a]aresample=48000,aformat=channel_layouts=stereo,volume={g},adelay={ms}|{ms}[x{j}]")
    if items:
        filt.append(''.join(f'[x{j}]' for j in range(len(items))) + f"amix=inputs={len(items)}:normalize=0,apad,atrim=duration={D:.3f}[a]")
        args = [*ins, '-filter_complex', ';'.join(filt), '-map', '[a]']
    else:
        args = ['-f', 'lavfi', '-i', f'anullsrc=r=48000:cl=stereo', '-t', f'{D:.3f}']
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', *args, '-ar', '48000', '-c:a', 'pcm_s16le', str(out)], check=True)
    return out
