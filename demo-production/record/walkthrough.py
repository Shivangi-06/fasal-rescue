"""Record every feature for the complete walkthrough (real app, fresh server). Each segment is
independent; a failed segment is logged and skipped, never faked."""
import json, re, sys, time, traceback, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
sys.path.insert(0, str(Path(__file__).parent))
from harness import dress, Cam, Log

B = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:3000'
OUT = Path(sys.argv[2] if len(sys.argv) > 2 else '/home/claude/vid/raw/walk'); OUT.mkdir(parents=True, exist_ok=True)
SMS = '/home/claude/vid/assets/scam_sms.png'
log = Log(OUT / 'events.json'); failed = []
PHONE = dict(viewport={'width': 412, 'height': 892}, device_scale_factor=2, service_workers='block', is_mobile=True, has_touch=True)
DESK = dict(viewport={'width': 1600, 'height': 900}, device_scale_factor=1.2, service_workers='block')
SEED = """(()=>{localStorage.setItem('fr:ui-lang','hi');localStorage.setItem('fr:role','farmer');localStorage.setItem('fr:onboarded','1');
localStorage.setItem('fr:wispr-mode','1');localStorage.setItem('fr:profile',JSON.stringify({name:'सुनील',village:'कांके'}));})()"""

def seg(name):
    def wrap(fn):
        def run(*a):
            log.mark(f'{name}:start')
            try: fn(*a); log.mark(f'{name}:end')
            except Exception as e:
                failed.append((name, str(e)[:200])); log.mark(f'{name}:failed', error=str(e)[:200]); traceback.print_exc(limit=1)
        return run
    return wrap

def fresh(p, path='/'):
    p.evaluate("()=>localStorage.removeItem('fasal-rescue-session')"); p.goto(B + path); p.wait_for_timeout(2200)

def say(p, text, wait=4500, mark=None, follow=True):
    if mark: log.mark(mark)
    p.fill('#composer-input', text)
    if len(text) < 6: p.wait_for_timeout(500); p.keyboard.press('Enter')   # short words are sent with Enter (bursts of 6+ send themselves)
    p.wait_for_timeout(1800)
    if follow: p.evaluate("window.scrollTo({top: document.body.scrollHeight, behavior: 'smooth'})")
    p.wait_for_timeout(max(0, wait - 1800))

with sync_playwright() as pw:
    b = pw.chromium.launch()

    @seg('onboard')
    def onboard():
        c = b.new_context(**PHONE); dress(c); p = c.new_page(); p.goto(B + '/'); p.wait_for_timeout(900)
        cam = Cam(p, OUT / 'onboard'); p.wait_for_timeout(5000)
        for code in ('bn', 'ta'):
            p.locator(f'button[lang={code}][aria-label]').click(); log.mark(f'onboard:preview_{code}'); p.wait_for_timeout(1800)
        p.locator('button[lang=hi][aria-pressed]').click(); log.mark('onboard:pick_hi'); p.wait_for_timeout(3500)
        log.mark('onboard:roles'); p.wait_for_timeout(3000)
        p.locator('main .grid button').first.click(); log.mark('onboard:farmer'); p.wait_for_timeout(2500)
        for i, inp in enumerate(p.locator('main input').all()[:2]):
            inp.fill(['सुनील', 'कांके'][i]); p.wait_for_timeout(700)
        log.mark('onboard:named'); p.wait_for_timeout(1500)
        for k in range(8):
            if p.locator('#composer-input').count(): break
            btn = p.locator('div.sticky button').last
            if btn.count(): btn.click(); log.mark(f'onboard:step{k}')
            p.wait_for_timeout(2600)
        log.mark('onboard:home'); p.wait_for_timeout(4000); cam.stop(); c.close()
    onboard()

    @seg('desk_home')
    def desk_home():
        c = b.new_context(**DESK); dress(c); p = c.new_page(); p.goto(B + '/start'); p.evaluate(SEED); p.goto(B + '/'); p.wait_for_timeout(2500)
        cam = Cam(p, OUT / 'desk_home'); p.wait_for_timeout(5000); cam.stop(); c.close()
    desk_home()

    # one phone for Sunil's many tasks
    cf = b.new_context(**PHONE); dress(cf); sunil = cf.new_page(); sunil.goto(B + '/start'); sunil.evaluate(SEED); sunil.goto(B + '/'); sunil.wait_for_timeout(2000)
    cam = Cam(sunil, OUT / 'sunil')

    @seg('hinglish')
    def hinglish():
        fresh(sunil); sunil.wait_for_timeout(1500)
        say(sunil, 'Kal subah baarish hone wali hai, mere teen acre gehun hain, harvester chahiye aur chaar mazdoor bhi, Kanke mein', 7000, 'hinglish:insert')
        log.mark('hinglish:review'); say(sunil, 'हां, सही है', 9000, 'hinglish:yes')
        log.mark('hinglish:plan'); sunil.mouse.wheel(0, 450); sunil.wait_for_timeout(3000); sunil.mouse.wheel(0, -450); sunil.wait_for_timeout(1500)
        say(sunil, 'हां, कन्फर्म कर दो', 6000, 'hinglish:confirm'); log.mark('hinglish:booked')
        sunil.locator('nav button').nth(1).click(); log.mark('hinglish:tasks'); sunil.wait_for_timeout(4500)
        sunil.locator('nav button').nth(0).click(); sunil.wait_for_timeout(1500)
        say(sunil, 'बुकिंग रद्द करो', 4500, 'hinglish:cancel_ask'); say(sunil, 'हां, रद्द करो', 5000, 'hinglish:cancelled')
    hinglish()

    def simple(name, lines, waits=None, scroll=0):
        @seg(name)
        def run():
            fresh(sunil); sunil.wait_for_timeout(1200)
            for i, l in enumerate(lines):
                say(sunil, l, (waits or [5500] * len(lines))[i], f'{name}:say{i}')
            if scroll: sunil.mouse.wheel(0, -scroll); sunil.wait_for_timeout(2500)
            sunil.mouse.wheel(0, -380); sunil.wait_for_timeout(2200); sunil.mouse.wheel(0, 380); sunil.wait_for_timeout(1200)
            log.mark(f'{name}:done'); sunil.wait_for_timeout(2500)
        run()

    simple('yojana', ['मेरे लिए कौन सी सरकारी योजना है?', 'दो एकड़', '45 साल'], [4500, 4500, 7000])
    @seg('yojana_detail')
    def yd():
        b2 = sunil.get_by_role('button', name=re.compile('पीएम-किसान')).first
        b2.click(); sunil.wait_for_timeout(6000)
    yd()
    simple('fraud', ['मुझे मैसेज आया: आपका PM-Kisan खाता बंद होगा, OTP बताइए'], [7000])
    simple('msp', ['व्यापारी गेहूं का 2000 रुपये क्विंटल दे रहा है, ठीक है?'], [7000])

    @seg('camera')
    def camera():
        fresh(sunil); sunil.wait_for_timeout(1000)
        sunil.locator('nav button').nth(2).click(); log.mark('camera:open'); sunil.wait_for_timeout(2500)
        sunil.locator('[role=dialog] input[type=file]').set_input_files(SMS); log.mark('camera:picked'); sunil.wait_for_timeout(2500)
        chip = sunil.get_by_role('button', name=re.compile('धोखा'))
        if chip.count(): chip.first.click(); log.mark('camera:sent')
        sunil.wait_for_timeout(4000); sunil.evaluate("window.scrollTo({top: document.body.scrollHeight, behavior: 'smooth'})")
        sunil.wait_for_timeout(9000); log.mark('camera:done')
    camera()

    simple('claim', ['ओले से मेरी फसल खराब हो गई, बीमा क्लेम कैसे करूं?', 'गेहूं', 'कल', 'दो एकड़', 'हां'], [4000, 3500, 3500, 3500, 7000])
    simple('arzi', ['बिजली विभाग को अर्जी लिखनी है, तीन दिन से ट्रांसफार्मर खराब है', 'सुनील कुमार', 'कांके'], [4000, 3500, 8000])
    simple('khata', ['आज खाद पर 1200 रुपये खर्च किए', 'धान बेचा, 15000 रुपये कमाई हुई', 'हिसाब बताओ'], [4500, 4500, 6000])
    simple('sehat', ['कीटनाशक छिड़कते समय चक्कर आ रहा है'], [8000])
    simple('crop', ['गेहूं के पत्ते पीले हो रहे हैं'], [7000])
    simple('kcc', ['किसान क्रेडिट कार्ड कैसे बनेगा?'], [7000])
    simple('seekho', ['कुछ सिखाओ', '5'], [4000, 6000])

    @seg('course')
    def course():
        fresh(sunil); sunil.wait_for_timeout(800)
        sunil.get_by_role('button', name='सीखो', exact=True).first.click(); sunil.wait_for_timeout(1500)
        sunil.get_by_role('button', name='अंग्रेज़ी सीखो').click(); sunil.wait_for_timeout(1800)
        sunil.get_by_role('button', name='फ़सल और सब्ज़ी 1').click(); sunil.wait_for_timeout(1500)
        HI2EN = {'आलू': 'potato', 'प्याज़': 'onion', 'टमाटर': 'tomato', 'मिर्च': 'chilli', 'मक्का': 'maize'}; EN2HI = {v: k for k, v in HI2EN.items()}
        D = sunil.locator('[role=dialog]'); wrong_done = False
        for step in range(40):
            body = D.inner_text()
            if 'पाठ पूरा' in body: log.mark('course:finished'); sunil.wait_for_timeout(3500); break
            if D.get_by_role('button', name='अभी नहीं बोल सकता').count(): D.get_by_role('button', name='अभी नहीं बोल सकता').click(); sunil.wait_for_timeout(500); continue
            if 'जोड़ी मिलाइए' in body:
                for hi, en in HI2EN.items():
                    if not D.get_by_role('button', name=hi).count() or not D.get_by_role('button', name=en, exact=True).count(): continue
                    D.get_by_role('button', name=hi).first.click(); sunil.wait_for_timeout(260); D.get_by_role('button', name=en, exact=True).first.click(); sunil.wait_for_timeout(380)
                sunil.wait_for_timeout(900)
            elif 'सुनिए और चुनिए' in body:
                said = sunil.evaluate("(window.__said.at(-1)||{}).text"); D.get_by_role('button', name=EN2HI.get(said, 'आलू')).first.click(); sunil.wait_for_timeout(900)
            elif 'सही शब्द चुनिए' in body:
                hits = [h for h in HI2EN if h in body.split('सही शब्द चुनिए')[1][:30]]
                if not hits: break
                hi = hits[0]
                if not wrong_done:
                    other = next(e for e in ['tomato', 'paddy', 'maize', 'potato', 'onion', 'chilli', 'wheat'] if e != HI2EN[hi] and D.get_by_role('button', name=e, exact=True).count())
                    D.get_by_role('button', name=other, exact=True).click(); log.mark('course:wrong'); sunil.wait_for_timeout(1800); wrong_done = True
                    nx = D.get_by_role('button', name='आगे')
                    if nx.count(): nx.last.click(); sunil.wait_for_timeout(700)
                    continue
                D.get_by_role('button', name=HI2EN[hi], exact=True).click(); sunil.wait_for_timeout(1000)
            nxt = D.get_by_role('button', name='आगे')
            if nxt.count(): nxt.last.click(); sunil.wait_for_timeout(650)
        sunil.keyboard.press('Escape'); sunil.wait_for_timeout(1000)
    course()

    @seg('lang')
    def lang():
        fresh(sunil); sunil.wait_for_timeout(800)
        sel = sunil.locator('header select').first
        sel.select_option('bn'); log.mark('lang:bn'); sunil.wait_for_timeout(3000)
        say(sunil, 'কাল ভারী বৃষ্টি হবে, আমার ধান পেকে গেছে। একটা হারভেস্টার দরকার, 2 একর, কাঙ্কে', 6500, 'lang:bn_say')
        sel.select_option('ta'); log.mark('lang:ta'); sunil.wait_for_timeout(3500)
        sel.select_option('hi'); log.mark('lang:hi'); sunil.wait_for_timeout(2500)
        sunil.locator('nav button').nth(3).click(); log.mark('lang:profile'); sunil.wait_for_timeout(2000)
        sunil.locator('section[aria-labelledby=voice-h]').scroll_into_view_if_needed(); log.mark('lang:voice'); sunil.wait_for_timeout(3500)
        sunil.mouse.wheel(0, 700); log.mark('lang:profile_more'); sunil.wait_for_timeout(3500)
        sunil.get_by_role('button', name=re.compile('मिटा|forget', re.I)).first.click(); log.mark('lang:forget_ask'); sunil.wait_for_timeout(3000)
        sunil.keyboard.press('Escape'); sunil.wait_for_timeout(500)
    lang()
    cam.stop(); cf.close()

    @seg('mitra')
    def mitra():
        c = b.new_context(**DESK); dress(c); p = c.new_page(); p.goto(B + '/?role=mitra'); p.wait_for_timeout(1800)
        cm = Cam(p, OUT / 'mitra'); p.wait_for_timeout(1500)
        p.fill('textarea', 'गीता देवी बेड़ो से, 3 एकड़ धान, 4 मज़दूर चाहिए कल तक। मोहन जी ओरमांझी से, 2 एकड़ गेहूं, ट्रैक्टर चाहिए।'); log.mark('mitra:dictate'); p.wait_for_timeout(2500)
        p.get_by_role('button', name=re.compile('बुकिंग बनाएं')).first.click(); log.mark('mitra:split'); p.wait_for_timeout(4500)
        p.mouse.wheel(0, 450); p.wait_for_timeout(2000)
        p.get_by_role('button', name=re.compile('सबकी बुकिंग पक्की करें')).first.click(); log.mark('mitra:booked'); p.wait_for_timeout(5000)
        p.mouse.wheel(0, -2000); p.wait_for_timeout(800)
        p.get_by_role('button', name=re.compile('अर्ज')).first.click(); log.mark('mitra:arzi_tab'); p.wait_for_timeout(2000)
        p.fill('textarea', 'रमेश महतो, कांके गांव। इनकी पीएम किसान की दो किस्त नहीं आई, ई-केवाईसी हो चुका है।'); p.wait_for_timeout(1500)
        bt = p.get_by_role('button', name=re.compile('अर्ज़ी (बनाएं|लिखें)|बनाएं'))
        bt.first.click(); log.mark('mitra:arzi_made'); p.wait_for_timeout(6000); cm.stop(); c.close()
    mitra()

    @seg('pages')
    def pages():
        c = b.new_context(**DESK); dress(c); p = c.new_page()
        for path in ('/impact', '/qr'):
            p.goto(B + path); p.wait_for_timeout(1500); cm = Cam(p, OUT / ('page_' + path.strip('/'))); log.mark(f'pages:{path}')
            p.wait_for_timeout(3000); p.mouse.wheel(0, 600); p.wait_for_timeout(3000); cm.stop()
        p.goto(B + '/story'); p.wait_for_timeout(1500); cm = Cam(p, OUT / 'page_story')
        sc = "(()=>{const e=[...document.querySelectorAll('*')].find(x=>x.scrollHeight>x.clientHeight+50&&/(auto|scroll)/.test(getComputedStyle(x).overflowY));return e||document.scrollingElement})()"
        H = p.evaluate(f"{sc}.scrollHeight"); log.mark('pages:story')
        for y in range(0, int(H * 0.82), 14): p.evaluate(f"{sc}.scrollTo(0,{y})"); p.wait_for_timeout(14)
        p.wait_for_timeout(2000); cm.stop(); c.close()
    pages()
    b.close()
log.save()
print('FAILED:', failed)
print('frames:', {d.name: len(list(d.glob('*.jpg'))) for d in OUT.iterdir() if d.is_dir()})
