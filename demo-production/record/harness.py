"""Demo-only recording harness for Bolo Kisan (does not change the app).

- Films real pages with Chrome's screencast (JPEG frames + timestamps), so the edit can rebuild
  constant-frame-rate clips and cut them at logged moments.
- Serves the app's own Anek typefaces from npm (@fontsource) when Google Fonts is unreachable.
- Replaces the browser's speech engine with a silent stand-in that reports Hindi/English voices,
  so the recording shows the app's real speaking states instead of "no voice on this device"
  banners. The video's audio is added in the edit and labelled as AI-generated.
"""
import base64, json, os, time, threading
from pathlib import Path

FONTS = Path(os.environ.get('BK_FONTS', '/home/claude/vid/fonts/node_modules/@fontsource-variable'))
FONT_CSS = """
@font-face{font-family:'Anek Latin';font-weight:100 900;font-stretch:75% 125%;src:url(https://fonts.gstatic.com/bk/anek-latin/anek-latin-latin-wght-normal.woff2) format('woff2');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}
@font-face{font-family:'Anek Latin';font-weight:100 900;src:url(https://fonts.gstatic.com/bk/anek-latin/anek-latin-latin-ext-wght-normal.woff2) format('woff2');unicode-range:U+0100-02AF,U+20A0-20C0,U+2C60-2C7F,U+A720-A7FF}
@font-face{font-family:'Anek Devanagari';font-weight:100 900;src:url(https://fonts.gstatic.com/bk/anek-devanagari/anek-devanagari-devanagari-wght-normal.woff2) format('woff2');unicode-range:U+0900-097F,U+1CD0-1CF9,U+200C-200D,U+20A8,U+20B9,U+25CC,U+A830-A839,U+A8E0-A8FF}
@font-face{font-family:'Anek Bangla';font-weight:100 900;src:url(https://fonts.gstatic.com/bk/anek-bangla/anek-bangla-bengali-wght-normal.woff2) format('woff2');unicode-range:U+0951-0952,U+0964-0965,U+0980-09FE,U+1CD0,U+1CD2,U+1CD5-1CD6,U+1CD8,U+1CE1,U+1CEA,U+1CED,U+1CF2,U+1CF5-1CF7,U+200C-200D,U+20B9,U+25CC,U+A8F1}
"""
FAKE_VOICE = r"""
(() => {
  const list = [['Microsoft Swara Online (Natural) - Hindi (India)','hi-IN'],['Microsoft Neerja Online (Natural) - English (India)','en-IN'],
                ['Microsoft Tanishaa Online (Natural) - Bengali (India)','bn-IN']].map(([n,l]) => ({name:n, lang:l, localService:false, default:false, voiceURI:n}));
  window.__said = [];
  class U { constructor(t){ this.text=t; this.lang=''; this.voice=null; this.rate=1; this.pitch=1; this.volume=1; } }
  const synth = { speaking:false, pending:false, paused:false, _n:0,
    getVoices:()=>list,
    speak(u){ const me=++this._n; this.speaking=true; window.__said.push({t:Date.now(), text:u.text, lang:u.voice&&u.voice.lang});
      const ms=Math.max(1200, Math.min(5200, (u.text||'').length*45));
      setTimeout(()=>u.onstart&&u.onstart({}),30); setTimeout(()=>{ if(this._n!==me) return; this.speaking=false; u.onend&&u.onend({}); }, ms); },
    cancel(){ this._n++; this.speaking=false; }, pause(){}, resume(){}, addEventListener(){}, removeEventListener(){} };
  Object.defineProperty(window,'speechSynthesis',{value:synth,configurable:true});
  window.SpeechSynthesisUtterance = U;
  // the device mic exists but is not used by the recording (text is inserted the way Wispr Flow inserts it)
  class R { constructor(){ this.lang='hi-IN'; this.continuous=false; this.interimResults=true; } start(){ setTimeout(()=>this.onend&&this.onend(),50);} stop(){ this.onend&&this.onend(); } abort(){ this.stop(); } addEventListener(){} }
  window.webkitSpeechRecognition = R; window.SpeechRecognition = R;
})();
"""

def dress(ctx):
    """Fonts, silent voice stand-in, no service worker caching."""
    ctx.add_init_script(FAKE_VOICE)
    ctx.route('https://fonts.googleapis.com/**', lambda r, q: r.fulfill(body=FONT_CSS, content_type='text/css', headers={'access-control-allow-origin': '*'}))
    def font(route, req):
        rel = req.url.split('/bk/', 1)[1]
        fam, name = rel.split('/', 1)
        f = FONTS / fam / 'files' / name
        route.fulfill(body=f.read_bytes(), content_type='font/woff2', headers={'access-control-allow-origin': '*'}) if f.exists() else route.abort()
    ctx.route('https://fonts.gstatic.com/bk/**', font)

class Cam:
    """Chrome screencast of one page: JPEG frames named by capture time."""
    def __init__(self, page, outdir, quality=85):
        self.dir = Path(outdir); self.dir.mkdir(parents=True, exist_ok=True)
        self.page = page; self.cdp = page.context.new_cdp_session(page); self.n = 0
        self.cdp.on('Page.screencastFrame', self._frame)
        self.cdp.send('Page.startScreencast', {'format': 'jpeg', 'quality': quality, 'everyNthFrame': 1})
    def _frame(self, ev):
        ts = ev['metadata'].get('timestamp') or time.time()
        (self.dir / f'{ts:.4f}.jpg').write_bytes(base64.b64decode(ev['data']))
        self.n += 1
        try: self.cdp.send('Page.screencastFrameAck', {'sessionId': ev['sessionId']})
        except Exception: pass
    def stop(self):
        try: self.cdp.send('Page.stopScreencast')
        except Exception: pass

class Log:
    def __init__(self, path): self.path = Path(path); self.ev = []
    def mark(self, name, **kw):
        self.ev.append({'t': time.time(), 'name': name, **kw}); print(f'{time.strftime("%H:%M:%S")} {name}', flush=True)
    def save(self): self.path.write_text(json.dumps(self.ev, ensure_ascii=False, indent=1))

def keepalive(pages, seconds):
    """Screencast only sends frames when something changes; a 1px nudge keeps still shots flowing."""
    end = time.time() + seconds
    while time.time() < end:
        for p in pages:
            try: p.evaluate("document.documentElement.style.outlineOffset = (Math.random()*0.01)+'px'")
            except Exception: pass
        time.sleep(0.1)
