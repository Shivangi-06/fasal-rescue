"""Multilingual voice checks with simulated browsers (no real audio in the sandbox).
Each scenario installs a fake speechSynthesis that lists a chosen set of voices and records
every utterance (text, utterance lang, chosen voice). Server voice is mocked with page.route."""
import json, sys, base64, os, subprocess, time, urllib.request
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def fresh_server():
    """Each language books on an empty network (earlier bookings make providers busy, as they should)."""
    subprocess.run("kill $(lsof -t -i:8790) 2>/dev/null", shell=True)
    time.sleep(0.6)
    store = '/tmp/vstore.json'
    if os.path.exists(store): os.remove(store)
    subprocess.Popen(['node', '-e', f"import('./src/app.js').then(({{createApp}})=>createApp({{staticDir:'../client/dist',storeFile:'{store}'}}).listen(8790))"],
                     cwd=os.path.join(ROOT, 'server'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(40):
        try: urllib.request.urlopen('http://localhost:8790/api/health', timeout=1); return
        except Exception: time.sleep(0.25)
os.makedirs('/tmp/qa', exist_ok=True)
from playwright.sync_api import sync_playwright
B = 'http://localhost:8790'
WAV = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'silent.b64')).read()

FAKE = r"""
(() => {
  const VOICES = %s;
  const DUR = window.__fakeDur || 120;
  const mk = (v) => ({ name: v[0], lang: v[1], localService: !!v[2], default: false, voiceURI: v[0] });
  const list = VOICES.map(mk);
  window.__spoken = [];
  class U { constructor(t){ this.text=t; this.lang=''; this.voice=null; this.rate=1; this.pitch=1; this.volume=1; } }
  const listeners = {};
  const synth = {
    speaking: false, pending: false, paused: false,
    getVoices: () => list,
    speak(u) {
      window.__spoken.push({ text: u.text, lang: u.lang, voice: u.voice ? u.voice.name : null, vlang: u.voice ? u.voice.lang : null });
      this.speaking = true;
      setTimeout(() => { u.onstart && u.onstart({}); }, 20);
      const me = (window.__utt = (window.__utt||0) + 1);
      setTimeout(() => { if (window.__utt !== me) return; this.speaking = false; u.onend && u.onend({}); }, DUR);
    },
    cancel() { if (this.speaking) window.__cutoffs = (window.__cutoffs||0)+1; this.speaking = false; window.__utt = (window.__utt||0)+1; window.__cancels = (window.__cancels||0)+1; },
    pause(){}, resume(){},
    addEventListener(n, f){ (listeners[n] ||= []).push(f); },
    removeEventListener(n, f){ listeners[n] = (listeners[n]||[]).filter(x=>x!==f); },
  };
  Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
  window.SpeechSynthesisUtterance = U;
  // recognition is not under test: make the mic look unavailable so nothing listens
})();
"""
CHROME = [['Microsoft Heera - English (India)', 'en-IN', 1], ['Google हिन्दी', 'hi-IN'], ['Google US English', 'en-US']]
EDGE = CHROME + [['Microsoft Tanishaa Online (Natural) - Bengali (India)', 'bn-IN'], ['Microsoft Pallavi Online (Natural) - Tamil (India)', 'ta-IN']]
ALL10 = CHROME + [['Microsoft Tanishaa Online (Natural) - Bengali (India)', 'bn-IN'], ['Microsoft Aarohi Online (Natural) - Marathi (India)', 'mr-IN'],
  ['Microsoft Pallavi Online (Natural) - Tamil (India)', 'ta-IN'], ['Microsoft Shruti Online (Natural) - Telugu (India)', 'te-IN'], ['Microsoft Sapna Online (Natural) - Kannada (India)', 'kn-IN'],
  ['Microsoft Dhwani Online (Natural) - Gujarati (India)', 'gu-IN'], ['Microsoft Vaani Online (Natural) - Punjabi (India)', 'pa-IN'], ['Microsoft Subhasini Online (Natural) - Odia (India)', 'or-IN']]
CLIPS = json.load(open('/tmp/clipkeys.json')) if os.path.exists('/tmp/clipkeys.json') else []
REQ = {
  'hi': 'कल बारिश होने वाली है, मेरी धान की फसल तैयार है, मुझे हार्वेस्टर चाहिए, 2 एकड़, कांके',
  'en': 'Heavy rain tomorrow, my paddy is ready, I need a harvester, 2 acres, Kanke',
  'bn': 'কাল ভারী বৃষ্টি হবে, আমার ধান পেকে গেছে। একটা হারভেস্টার দরকার, 2 একর, কাঙ্কে',
  'mr': 'उद्या मुसळधार पाऊस येणार आहे, माझे भात पीक तयार आहे. मला हार्वेस्टर हवा, 2 एकर, कांके',
  'ta': 'நாளை கனமழை வரும், என் நெல் அறுவடைக்கு தயார். அறுவடை இயந்திரம் வேண்டும், 2 ஏக்கர், காங்கே',
  'te': 'రేపు భారీ వర్షం వస్తుంది, నా వరి పంట కోతకు సిద్ధంగా ఉంది. హార్వెస్టర్ కావాలి, 2 ఎకరాలు, కాంకే',
  'kn': 'ನಾಳೆ ಭಾರಿ ಮಳೆ ಬರುತ್ತದೆ, ನನ್ನ ಭತ್ತ ಕಟಾವಿಗೆ ಸಿದ್ಧವಾಗಿದೆ. ಹಾರ್ವೆಸ್ಟರ್ ಬೇಕು, 2 ಎಕರೆ, ಕಾಂಕೆ',
  'gu': 'કાલે ભારે વરસાદ આવવાનો છે, મારી ડાંગર તૈયાર છે. હાર્વેસ્ટર જોઈએ, 2 એકર, કાંકે',
  'pa': 'ਕੱਲ੍ਹ ਭਾਰੀ ਮੀਂਹ ਪੈਣਾ ਹੈ, ਮੇਰਾ ਝੋਨਾ ਪੱਕ ਗਿਆ ਹੈ। ਕੰਬਾਈਨ ਚਾਹੀਦੀ ਹੈ, 2 ਏਕੜ, ਕਾਂਕੇ',
  'or': 'କାଲି ପ୍ରବଳ ବର୍ଷା ହେବ, ମୋ ଧାନ ପାଚିଛି। ହାରଭେଷ୍ଟର ଦରକାର, 2 ଏକର, କାଙ୍କେ',
}
YES = {'hi': 'हां', 'en': 'yes', 'bn': 'হ্যাঁ', 'mr': 'हो', 'ta': 'ஆம்', 'te': 'అవును', 'kn': 'ಹೌದು', 'gu': 'હા', 'pa': 'ਹਾਂ', 'or': 'ହଁ'}
LOC = {'hi': 'hi-IN', 'en': 'en', 'bn': 'bn-IN', 'mr': 'mr-IN', 'ta': 'ta-IN', 'te': 'te-IN', 'kn': 'kn-IN', 'gu': 'gu-IN', 'pa': 'pa-IN', 'or': 'or-IN'}
BROKEN = CHROME + [['Microsoft undefined Online (Natural) - undefined', 'bn-IN'], ['Microsoft undefined Online (Natural) - undefined', 'undefined']]

results = []
clip_hits = []
def check(name, ok, info=''):
    results.append((name, bool(ok), info)); print(('PASS ' if ok else 'FAIL ') + name + ('  ' + info if info else ''))

def page_with(b, voices, server=False, posts=None, clips=None, dur=None):
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block')
    if dur: ctx.add_init_script(f'window.__fakeDur = {dur};')
    ctx.add_init_script(FAKE % json.dumps(voices))
    p = ctx.new_page(); errs = []
    p.on('pageerror', lambda x: errs.append(str(x)))
    if clips is not None:
        p.route('**/audio/manifest.json', lambda r, q: r.fulfill(json={'clips': clips}))
        p.route('**/audio/*.mp3', lambda r, q: (clip_hits.append(q.url.rsplit('/', 1)[1]), r.fulfill(body=base64.b64decode(WAV), content_type='audio/wav')))
    if server:
        def h(route, req):
            if req.method == 'GET':
                route.fulfill(json={'enabled': True, 'provider': 'sarvam', 'languages': ['hi','en','bn','mr','ta','te','kn','gu','pa','or','ml']})
            else:
                posts.append(json.loads(req.post_data or '{}'))
                route.fulfill(json={'audio': WAV, 'mime': 'audio/wav', 'cached': False})
        p.route('**/api/tts', h)
    return ctx, p, errs

spoken = lambda p: p.evaluate('window.__spoken')
log = lambda p: p.evaluate('window.__bkSpeech || []')
HINDI_VOICE = lambda s: [x for x in s if x['vlang'] and x['vlang'].startswith('hi')]

with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])

    # ---- A. Chrome-like device: only Hindi/English voices, no server voice
    ctx, p, errs = page_with(b, CHROME)
    p.goto(B + '/'); p.wait_for_timeout(1800)
    body = p.inner_text('body')
    check('A1 first screen is neutral (many scripts, nothing Hindi-only)', 'নমস্কার' in body and 'வணக்கம்' in body and 'Choose your language' in body)
    check('A2 nothing is spoken before a language is chosen', len(spoken(p)) == 0, str(spoken(p)))
    bn_btn = p.locator('button[lang=bn][aria-label]')
    lab = bn_btn.get_attribute('aria-label') or ''
    check('A3 Bengali speaker shows "no voice on this device"', 'আওয়াজ' in lab or 'ভয়েস' in lab or 'নেই' in lab, lab)
    hi_lab = p.locator('button[lang=hi][aria-label]').get_attribute('aria-label') or ''
    check('A4 Hindi speaker is available', 'नहीं' not in hi_lab, hi_lab)
    bn_btn.click(); p.wait_for_timeout(600)
    check('A5 Bengali preview never uses a Hindi voice', not HINDI_VOICE(spoken(p)), str(spoken(p)))
    p.locator('button[lang=bn][aria-pressed]').click(); p.wait_for_timeout(1500)
    t = p.inner_text('main')
    check('A6 onboarding continues in Bengali', any('ঀ' <= c <= '৿' for c in t[:200]), t[:80].replace('\n', ' '))
    check('A7 a Bengali "no voice" note is shown in onboarding', p.locator('main [role=status]').count() > 0 and any('ঀ' <= c <= '৿' for c in p.locator('main [role=status]').first.inner_text()))
    check('A8 still no Hindi voice for Bengali', not HINDI_VOICE(spoken(p)), str(spoken(p)))
    check('A9 language remembered', p.evaluate("localStorage.getItem('fr:ui-lang')") == 'bn')
    p.screenshot(path='/tmp/qa/v_A_bn_onboard.jpg', quality=60)
    p.goto(B + '/'); p.wait_for_timeout(1500)
    check('A10 reload keeps Bengali', p.evaluate("document.documentElement.lang") == 'bn')
    check('A errors', not errs, str(errs)); ctx.close()

    # ---- B. Edge-like device with a Bengali Natural voice
    ctx, p, errs = page_with(b, EDGE)
    p.goto(B + '/'); p.wait_for_timeout(1800)
    p.screenshot(path='/tmp/qa/v_B_first.jpg', quality=60)
    p.locator('button[lang=bn][aria-label]').click(); p.wait_for_timeout(700)
    s = spoken(p)
    check('B1 Bengali preview uses the bn-IN voice', s and s[-1]['vlang'] == 'bn-IN' and s[-1]['lang'] == 'bn-IN', str(s[-1:]))
    p.locator('button[lang=bn][aria-pressed]').click(); p.wait_for_timeout(1600)
    s = spoken(p)
    check('B2 onboarding step is read aloud in Bengali', s and s[-1]['vlang'] == 'bn-IN' and any('ঀ' <= c <= '৿' for c in s[-1]['text']), str(s[-1:])[:160])
    p.locator('button[lang=ta][aria-label]').count()  # (not on this step)
    check('B errors', not errs, str(errs)); ctx.close()

    # ---- C. Broken "undefined" voices are ignored
    ctx, p, errs = page_with(b, BROKEN)
    p.goto(B + '/'); p.wait_for_timeout(1800)
    lab = p.locator('button[lang=bn][aria-label]').get_attribute('aria-label') or ''
    p.locator('button[lang=bn][aria-label]').click(); p.wait_for_timeout(600)
    check('C1 broken Edge voices do not count as Bengali', not [x for x in spoken(p) if x['voice'] and 'undefined' in x['voice']], str(spoken(p)))
    check('C2 Bengali marked as no voice', 'নেই' in lab or 'আওয়াজ' in lab or 'ভয়েস' in lab, lab)
    ctx.close()

    # ---- D. Server voice (Sarvam mocked) on a Chrome-like device
    posts = []
    ctx, p, errs = page_with(b, CHROME, server=True, posts=posts)
    p.goto(B + '/'); p.wait_for_timeout(1800)
    lab = p.locator('button[lang=or][aria-label]').get_attribute('aria-label') or ''
    p.locator('button[lang=bn][aria-label]').click(); p.wait_for_timeout(1200)
    check('D1 Bengali preview goes to the server voice with lang bn', posts and posts[-1].get('lang') == 'bn', str(posts[-1:]))
    check('D2 no device Hindi voice used', not HINDI_VOICE(spoken(p)))
    check('D3 Odia speaker available via server', 'ନାହିଁ' not in lab, lab)
    p.locator('button[lang=hi][aria-label]').click(); p.wait_for_timeout(700)
    s = spoken(p)
    check('D4 Hindi still prefers the device voice', s and s[-1]['vlang'] == 'hi-IN', str(s[-1:]))
    check('D errors', not errs, str(errs)); ctx.close()

    # ---- E. Marathi on a Hindi-only device: approximate (Devanagari) voice, flagged
    ctx, p, errs = page_with(b, CHROME)
    p.goto(B + '/'); p.wait_for_timeout(1800)
    p.locator('button[lang=mr][aria-label]').click(); p.wait_for_timeout(600)
    s = spoken(p); L = log(p)
    check('E1 Marathi uses the Hindi voice as an approximation', s and s[-1]['vlang'] == 'hi-IN' and L and L[-1].get('via') == 'approx', str(L[-1:]))
    ctx.close()

    # ---- F. Switching language stops the old speech
    ctx, p, errs = page_with(b, EDGE)
    p.goto(B + '/'); p.wait_for_timeout(1800)
    p.locator('button[lang=hi][aria-label]').click(); p.wait_for_timeout(30)
    before = p.evaluate('window.__cancels || 0')
    p.locator('button[lang=bn][aria-label]').click(); p.wait_for_timeout(600)
    check('F1 a new language cancels speech in progress', p.evaluate('window.__cancels || 0') > before)
    ctx.close()

    # ---- G. A Bengali farmer, Edge-like device: onboarding → harvester → plan → confirm
    ctx, p, errs = page_with(b, EDGE)
    p.goto(B + '/'); p.wait_for_timeout(1500)
    p.locator('button[lang=bn][aria-pressed]').click(); p.wait_for_timeout(900)
    # walk the remaining onboarding steps with the main forward button
    for i in range(10):
        if p.locator('#composer-input').count(): break
        txt = p.locator('main input').first if p.locator('main input').count() else None
        if txt and not txt.input_value(): txt.fill('রহিম')
        btns = p.locator('button.bg-hara-600, footer button, [data-next]')
        nxt = p.get_by_role('button').filter(has_text='→')
        clicked = False
        for loc in [p.locator('main button[aria-pressed]').first, ]:
            pass
        # step 1 picks the farmer role; later steps use the sticky primary button
        farmer = p.locator('main button').filter(has_text='কৃষক')
        if farmer.count() and i == 0:
            farmer.first.click(); clicked = True
        if not clicked:
            prim = p.locator('div.sticky button, footer button').last
            if prim.count(): prim.click()
        p.wait_for_timeout(900)
    p.wait_for_timeout(1500)
    on_home = p.locator('#composer-input').count() > 0
    check('G1 Bengali onboarding completes to the home screen', on_home)
    if on_home:
        p.fill('#composer-input', 'কাল বৃষ্টি হবে, ২ একর গম কাটতে হারভেস্টার চাই, রামপুর গ্রাম'); p.keyboard.press('Enter'); p.wait_for_timeout(3000)
        s = spoken(p)
        bn_spoken = [x for x in s if x['vlang'] == 'bn-IN']
        check('G2 replies are spoken with the Bengali voice', len(bn_spoken) >= 1 and not HINDI_VOICE(s[1:]), str(s[-1:])[:200])
        p.screenshot(path='/tmp/qa/v_G_plan.jpg', quality=60)
        for _ in range(4):
            tx = p.inner_text('main')
            if 'হ্যাঁ' in tx or 'নিশ্চিত' in tx: break
            p.fill('#composer-input', 'হ্যাঁ'); p.keyboard.press('Enter'); p.wait_for_timeout(2500)
        p.fill('#composer-input', 'হ্যাঁ'); p.keyboard.press('Enter'); p.wait_for_timeout(3000)
        s = spoken(p)
        check('G3 confirmation spoken in Bengali, never Hindi', s and s[-1]['vlang'] == 'bn-IN' and not HINDI_VOICE(s), s[-1]['text'][:90] if s else '')
        p.screenshot(path='/tmp/qa/v_G_confirm.jpg', quality=60)
        print('LAST REPLIES:', [x['text'][:70] for x in s[-4:]])
    check('G errors', not errs, str(errs)); ctx.close()

    # ---- H. Profile voice settings
    ctx, p, errs = page_with(b, CHROME)
    p.goto(B + '/'); p.evaluate("localStorage.setItem('fr:ui-lang','bn'); localStorage.setItem('fr:role','farmer'); localStorage.setItem('fr:onboarded','1')")
    p.goto(B + '/?role=farmer'); p.wait_for_timeout(1500)
    prof = p.get_by_role('button', name='প্রোফাইল')
    if not prof.count(): prof = p.locator('nav button').last
    prof.first.click(); p.wait_for_timeout(1200)
    sec = p.locator('section[aria-labelledby=voice-h]')
    check('H1 voice settings card present', sec.count() == 1)
    if sec.count():
        st = sec.locator('[role=status]').inner_text()
        check('H2 says Bengali has no voice here, in Bengali', any('ঀ' <= c <= '৿' for c in st), st[:90])
        sec.get_by_role('radio').nth(2).click()
        check('H3 speed saved', p.evaluate("localStorage.getItem('fr:voice-rate')") in ('1.2',))
        sec.get_by_role('switch').click()
        check('H4 voice off saved', p.evaluate("localStorage.getItem('fr:voice-on')") == '0')
        sec.get_by_role('switch').click()
        sec.screenshot(path='/tmp/qa/v_H_settings.jpg', quality=70)
    check('H errors', not errs, str(errs)); ctx.close()

    # ---- I. Bundled clips: Chrome-like device (no Bengali voice), no key → the bundled Bengali clip plays
    keys = [c['key'] for c in CLIPS if c['lang'] in ('bn', 'ta')]
    clip_hits.clear()
    ctx, p, errs = page_with(b, CHROME, clips=keys)
    p.goto(B + '/'); p.wait_for_timeout(1800)
    lab = p.locator('button[lang=bn][aria-label]').get_attribute('aria-label') or ''
    check('I1 with a bundled clip, Bengali preview is not marked "no voice"', 'নেই' not in lab, lab)
    p.locator('button[lang=bn][aria-label]').click(); p.wait_for_timeout(900)
    L = log(p)
    check('I2 Bengali preview plays the bundled clip', any(h.startswith('bn-') for h in clip_hits) and L and L[-1].get('via') == 'clip', str(L[-1:]))
    check('I3 no device Hindi voice for Bengali', not HINDI_VOICE(spoken(p)))
    p.locator('button[lang=bn][aria-pressed]').click(); p.wait_for_timeout(1600)
    check('I4 onboarding step plays the Bengali clip', len([h for h in clip_hits if h.startswith('bn-')]) >= 2, str(clip_hits))
    check('I errors', not errs, str(errs)); ctx.close()

    # ---- J. No clip for Telugu on a Chrome-like device → the tap shows a Telugu note, never silence or Hindi
    ctx, p, errs = page_with(b, CHROME, clips=keys)
    p.goto(B + '/'); p.wait_for_timeout(1800)
    p.locator('button[lang=te][aria-label]').click(); p.wait_for_timeout(800)
    note = p.locator('[role=status][lang=te]')
    check('J1 Telugu tap without any voice shows a Telugu note', note.count() == 1 and any('\u0C00' <= c <= '\u0C7F' for c in note.inner_text()), note.inner_text() if note.count() else '')
    check('J2 nothing spoken in another language', not spoken(p))
    ctx.close()

    # ---- S. Switching languages in the app: Hindi -> Bengali -> Tamil -> English -> Hindi
    ctx, p, errs = page_with(b, ALL10, dur=4000)
    p.goto(B + '/'); p.evaluate("localStorage.setItem('fr:ui-lang','hi'); localStorage.setItem('fr:role','farmer'); localStorage.setItem('fr:onboarded','1'); localStorage.setItem('fr:profile-skip','1')")
    p.goto(B + '/?role=farmer'); p.wait_for_timeout(2000)
    sel = p.locator('header select').first
    for code in ['bn', 'ta', 'en', 'hi']:
        p.fill('#composer-input', 'weather'); p.keyboard.press('Enter'); p.wait_for_timeout(1200)  # something is being read aloud
        before = p.evaluate('window.__cutoffs || 0'); n0 = len(spoken(p))
        sel.select_option(code); p.wait_for_timeout(2200)
        s2 = spoken(p)[n0:]
        cut = p.evaluate('window.__cutoffs || 0') > before
        same = all((x['vlang'] or '').startswith(LOC[code][:2]) for x in s2)
        check(f'S {code}: old speech stopped at the switch, new speech only in {code}', cut and s2 and same, f"cut={cut} new={[ (x['vlang'], x['text'][:30]) for x in s2]}")
    check('S errors', not errs, str(errs)); ctx.close()

    # ---- P. Each of the 10 languages end to end on a device with all ten voices
    for code in ['hi', 'en', 'bn', 'mr', 'ta', 'te', 'kn', 'gu', 'pa', 'or']:
        fresh_server()
        ctx, p, errs = page_with(b, ALL10)
        p.goto(B + '/'); p.wait_for_timeout(1300)
        p.locator(f'button[lang={code}][aria-label]').click(); p.wait_for_timeout(500)
        pv = spoken(p)
        p.locator(f'button[lang={code}][aria-pressed]').click(); p.wait_for_timeout(900)
        p.locator('main .grid button').first.click(); p.wait_for_timeout(900)   # first role: farmer
        for _ in range(8):
            if p.locator('#composer-input').count(): break
            prim = p.locator('div.sticky button').last
            if prim.count(): prim.click()
            p.wait_for_timeout(700)
        p.wait_for_timeout(1200)
        home = p.locator('#composer-input').count() > 0
        stage = None
        if home:
            p.fill('#composer-input', REQ[code]); p.keyboard.press('Enter'); p.wait_for_timeout(2200)
            sid = p.evaluate("localStorage.getItem('fasal-rescue-session')")
            for _ in range(5):
                stage = p.evaluate(f"fetch('/api/sessions/{sid}').then(r=>r.json()).then(j=>j.stage)") if sid else None
                if stage == 'booked': break
                p.fill('#composer-input', YES[code]); p.keyboard.press('Enter'); p.wait_for_timeout(2000)
        s = spoken(p)
        wrong = [x for x in s if not (x['vlang'] or '').startswith(LOC[code][:2])]
        check(f'P {code}: preview, onboarding, request, plan, booking — all spoken in {code}', pv and home and stage == 'booked' and not wrong and len(s) >= 5,
              f"preview={bool(pv)} home={home} stage={stage} spoken={len(s)} wrong={[(x['vlang'], x['text'][:25]) for x in wrong][:3]}")
        if code in ('bn', 'or'): p.screenshot(path=f'/tmp/qa/v_P_{code}.jpg', quality=55)
        if errs: check(f'P {code} errors', False, str(errs))
        ctx.close()
    b.close()

fails = [r for r in results if not r[1]]
print(f'\n{len(results) - len(fails)}/{len(results)} pass')
