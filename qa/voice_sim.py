"""Multilingual voice checks with simulated browsers (no real audio in the sandbox).
Each scenario installs a fake speechSynthesis that lists a chosen set of voices and records
every utterance (text, utterance lang, chosen voice). Server voice is mocked with page.route."""
import json, sys, base64, os
os.makedirs('/tmp/qa', exist_ok=True)
from playwright.sync_api import sync_playwright
B = 'http://localhost:8790'
WAV = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'silent.b64')).read()

FAKE = r"""
(() => {
  const VOICES = %s;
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
      setTimeout(() => { this.speaking = false; u.onend && u.onend({}); }, 120);
    },
    cancel() { this.speaking = false; window.__cancels = (window.__cancels||0)+1; },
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
BROKEN = CHROME + [['Microsoft undefined Online (Natural) - undefined', 'bn-IN'], ['Microsoft undefined Online (Natural) - undefined', 'undefined']]

results = []
def check(name, ok, info=''):
    results.append((name, bool(ok), info)); print(('PASS ' if ok else 'FAIL ') + name + ('  ' + info if info else ''))

def page_with(b, voices, server=False, posts=None):
    ctx = b.new_context(viewport={'width': 390, 'height': 844})
    ctx.add_init_script(FAKE % json.dumps(voices))
    p = ctx.new_page(); errs = []
    p.on('pageerror', lambda x: errs.append(str(x)))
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
    b.close()

fails = [r for r in results if not r[1]]
print(f'\n{len(results) - len(fails)}/{len(results)} pass')
