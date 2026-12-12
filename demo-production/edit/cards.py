"""Render the video's backgrounds and cards (HTML -> 1920x1080 PNG) in the Bolo Kisan palette."""
import json, sys, base64, io
from pathlib import Path
from playwright.sync_api import sync_playwright
import qrcode

F = '/home/claude/vid/fonts/node_modules/@fontsource-variable'
C = dict(green='#174C36', ivory='#F8F5E8', gold='#E4B34F', sage='#A8C29D', earth='#39372D', lilac='#6D4AFF', red='#B4412E')
GEOM = {
  'phone': dict(x=250, y=40, w=416, h=900),
  'split_l': dict(x=380, y=70, w=397, h=860), 'split_r': dict(x=1143, y=70, w=397, h=860),
  'desk': dict(x=192, y=72, w=1536, h=864),
}
HEAD = f"""<meta charset="utf-8"><style>
@font-face{{font-family:AL;font-weight:100 900;src:url(file://{F}/anek-latin/files/anek-latin-latin-wght-normal.woff2)}}
@font-face{{font-family:AD;font-weight:100 900;src:url(file://{F}/anek-devanagari/files/anek-devanagari-devanagari-wght-normal.woff2)}}
*{{box-sizing:border-box;margin:0}} body{{width:1920px;height:1080px;overflow:hidden;font-family:AL,AD,'Noto Sans Devanagari',sans-serif;color:{C['earth']};background:{C['ivory']}}}
.field{{position:absolute;left:0;right:0;bottom:0;height:300px}}
.chap{{font-size:26px;font-weight:600;color:{C['green']};opacity:.8;letter-spacing:.01em}}
h1{{font-size:64px;line-height:1.04;font-weight:650;color:{C['green']};letter-spacing:-.01em}}
.pt{{display:flex;gap:18px;align-items:flex-start;font-size:31px;line-height:1.28;margin-top:22px}}
.n{{flex:none;width:44px;height:44px;border-radius:50%;background:{C['green']};color:{C['ivory']};display:grid;place-items:center;font-size:24px;font-weight:700}}
.tag{{display:inline-block;padding:9px 18px;border-radius:999px;font-size:22px;font-weight:600}}
.bezel{{position:absolute;background:#1d1f1a;border-radius:58px;box-shadow:0 30px 70px rgba(23,76,54,.28)}}
.who{{position:absolute;font-size:30px;font-weight:650;color:{C['green']}}} .who small{{display:block;font-size:22px;font-weight:500;color:{C['earth']};opacity:.75}}
</style>"""
FIELD = f"""<svg class="field" viewBox="0 0 1920 300" preserveAspectRatio="none"><path d="M0 170 C 400 120 800 200 1200 150 S 1700 120 1920 160 V300 H0Z" fill="{C['sage']}" opacity=".35"/><path d="M0 230 C 500 190 900 260 1400 215 S 1800 200 1920 225 V300 H0Z" fill="{C['sage']}" opacity=".5"/></svg>"""

def bezel(g):
    return f"<div class='bezel' style='left:{g['x']-16}px;top:{g['y']-16}px;width:{g['w']+32}px;height:{g['h']+32}px'></div>"

def phone_bg(chap, title, points=(), tags=()):
    g = GEOM['phone']
    pts = ''.join(f"<div class='pt'><span class='n'>{i+1}</span><span>{p}</span></div>" if isinstance(p, str) else f"<div class='pt'><span>{p[0]}</span></div>" for i, p in enumerate(points))
    tg = ''.join(f"<span class='tag' style='background:{bg};color:{fg};margin:0 10px 10px 0'>{t}</span>" for t, bg, fg in tags)
    return f"{HEAD}{FIELD}{bezel(g)}<div style='position:absolute;left:800px;top:120px;width:1000px'><div class='chap'>{chap}</div><h1 style='margin-top:14px'>{title}</h1><div style='margin-top:26px'>{pts}</div><div style='margin-top:34px'>{tg}</div></div>"

def split_bg(chap, left, right, tags=()):
    l, r = GEOM['split_l'], GEOM['split_r']
    tg = ''.join(f"<span class='tag' style='background:{bg};color:{fg};margin-left:10px'>{t}</span>" for t, bg, fg in tags)
    return (f"{HEAD}{FIELD}{bezel(l)}{bezel(r)}<div class='chap' style='position:absolute;left:0;right:0;top:20px;text-align:center'>{chap}</div>"
            f"<div class='who' style='left:40px;top:430px;width:300px;text-align:right'>{left[0]}<small>{left[1]}</small></div>"
            f"<div class='who' style='left:1582px;top:430px;width:310px'>{right[0]}<small>{right[1]}</small></div>"
            f"<div style='position:absolute;left:790px;width:340px;top:440px;text-align:center;line-height:1.3'>{tg}</div>")

def desk_bg(chap, url, tags=()):
    g = GEOM['desk']
    tg = ''.join(f"<span class='tag' style='background:{bg};color:{fg};margin-left:10px'>{t}</span>" for t, bg, fg in tags)
    return (f"{HEAD}{FIELD}<div style='position:absolute;left:{g['x']}px;top:{g['y']-44}px;width:{g['w']}px;height:{g['h']+44}px;border-radius:18px;background:#e9e5d6;box-shadow:0 30px 70px rgba(23,76,54,.25)'>"
            f"<div style='height:44px;display:flex;align-items:center;gap:9px;padding:0 18px'><i style='width:13px;height:13px;border-radius:50%;background:#d9775a'></i><i style='width:13px;height:13px;border-radius:50%;background:#e4b34f'></i><i style='width:13px;height:13px;border-radius:50%;background:#8db37f'></i>"
            f"<span style='margin-left:18px;font-size:19px;background:#fff;border-radius:8px;padding:4px 14px;color:#666'>{url}</span><span style='margin-left:auto'>{tg}</span></div></div>"
            f"<div class='chap' style='position:absolute;left:{g['x']}px;top:0px;height:28px'>{chap}</div>")

def title_card(big, small='', dark=True):
    bg, fg = (C['green'], C['ivory']) if dark else (C['ivory'], C['green'])
    return f"{HEAD}<body style='background:{bg}'><div style='position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;padding:0 170px;color:{fg}'><h1 style='color:{fg};font-size:96px'>{big}</h1><p style='font-size:38px;margin-top:28px;opacity:.85'>{small}</p></div></body>"

def qr(url):
    img = qrcode.make(url, border=2); b = io.BytesIO(); img.save(b, format='PNG'); return 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()

def render(cards, outdir):
    out = Path(outdir).resolve(); out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        b = pw.chromium.launch(); p = b.new_page(viewport={'width': 1920, 'height': 1080})
        for name, html in cards.items():
            f = out / f'{name}.html'; f.write_text(html); p.goto(f'file://{f}'); p.evaluate('document.fonts.ready'); p.wait_for_timeout(300)
            p.screenshot(path=str(out / f'{name}.png'))
        b.close()

def masks(outdir):
    from PIL import Image, ImageDraw
    out = Path(outdir)
    for name, (w, h, r) in {'phone': (416, 900, 44), 'split': (397, 860, 42), 'desk': (1536, 864, 4)}.items():
        m = Image.new('L', (w, h), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, w - 1, h - 1], r, fill=255); m.save(out / f'mask_{name}.png')
