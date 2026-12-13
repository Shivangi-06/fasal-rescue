"""Record the all-features tour: open each of the four sections on the home screen (Fasal, Paisa,
Sahayata, Seekho) by tapping, and use every option inside them on the real app. Each option is an
independent segment; a failed one is logged and skipped, never faked.
Run against record/sample_weather_server.mjs (the real app with a sample forecast, labelled in the video)."""
import re, sys, traceback
from pathlib import Path
from playwright.sync_api import sync_playwright
sys.path.insert(0, str(Path(__file__).parent))
from harness import dress, Cam, Log

B = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:3401'
OUT = Path(sys.argv[2] if len(sys.argv) > 2 else '/home/claude/vid/raw/features'); OUT.mkdir(parents=True, exist_ok=True)
ASSETS = Path('/home/claude/vid/assets')
log = Log(OUT / 'events.json'); failed = []
PHONE = dict(viewport={'width': 412, 'height': 892}, device_scale_factor=2, service_workers='block', is_mobile=True, has_touch=True)
SEED = """(()=>{localStorage.setItem('fr:ui-lang','hi');localStorage.setItem('fr:role','farmer');localStorage.setItem('fr:onboarded','1');
localStorage.setItem('fr:wispr-mode','1');localStorage.setItem('fr:profile',JSON.stringify({name:'सुनील',village:'कांके'}));})()"""

def seg(name):
    def wrap(fn):
        log.mark(f'{name}:start')
        try: fn(); log.mark(f'{name}:end')
        except Exception as e:
            failed.append((name, str(e)[:200])); log.mark(f'{name}:failed', error=str(e)[:200]); traceback.print_exc(limit=1)
    return wrap

with sync_playwright() as pw:
    b = pw.chromium.launch()
    c = b.new_context(**PHONE); dress(c); p = c.new_page()
    p.goto(B + '/start'); p.evaluate(SEED); p.goto(B + '/'); p.wait_for_timeout(2000)
    cam = Cam(p, OUT / 'phone')

    def home():
        p.evaluate("()=>localStorage.removeItem('fasal-rescue-session')"); p.goto(B + '/'); p.wait_for_timeout(1800)

    def pillar(name):
        btn = p.get_by_role('button', name=name, exact=True)
        btn.evaluate("e=>e.scrollIntoView({block:'center',behavior:'smooth'})"); p.wait_for_timeout(900)
        btn.click(); p.wait_for_timeout(1300)

    def item(i, wait=3800):
        it = p.locator('section[aria-label="सेवाएं"] ul li button').nth(i)
        it.evaluate("e=>e.scrollIntoView({block:'center',behavior:'smooth'})"); p.wait_for_timeout(800)
        it.click(); p.wait_for_timeout(900)
        show_answer(); p.wait_for_timeout(wait)

    def show_answer():
        a = p.locator('#answer')
        if a.count(): a.last.evaluate("e=>e.scrollIntoView({block:'start',behavior:'smooth'})")
        else: p.evaluate("window.scrollTo({top: document.body.scrollHeight, behavior: 'smooth'})")

    def say(text, wait=4500, mark=None):
        if mark: log.mark(mark)
        p.fill('#composer-input', text)
        if len(text) < 6: p.wait_for_timeout(500); p.keyboard.press('Enter')
        p.wait_for_timeout(1800); show_answer(); p.wait_for_timeout(max(0, wait - 1800))

    # ---------------------------------------------------------------- intro
    home(); log.mark('intro'); p.wait_for_timeout(2500)
    pillar('फसल'); log.mark('intro:pillars'); p.wait_for_timeout(1500)

    # ---------------------------------------------------------------- FASAL
    @seg('f_rescue')
    def _():
        item(0, 3000)
        say('Nashik mein 3 acre gehun hai, kal baarish hai, harvester chahiye kal tak', 7000, 'f_rescue:say')
        say('haan sahi hai', 8000, 'f_rescue:yes'); log.mark('f_rescue:plan')
        p.mouse.wheel(0, 420); p.wait_for_timeout(2500)
    home(); pillar('फसल')

    @seg('f_weather')
    def _(): item(1, 6000)

    @seg('f_grow')
    def _():
        item(2, 2800); say('गेहूं', 7000, 'f_grow:say')

    @seg('f_disease')
    def _(): item(3, 6500)

    @seg('f_photo')
    def _():
        it = p.locator('section[aria-label="सेवाएं"] ul li button').nth(4)
        it.evaluate("e=>e.scrollIntoView({block:'center',behavior:'smooth'})"); p.wait_for_timeout(800); it.click(); p.wait_for_timeout(2200)
        log.mark('f_photo:sheet')
        p.locator('[role=dialog] input[type=file]').set_input_files(str(ASSETS / 'leaf_sample.jpg')); p.wait_for_timeout(2200)
        log.mark('f_photo:picked')
        p.fill('#composer-input', 'पत्तों पर भूरे धब्बे हैं, क्या करूं?'); p.wait_for_timeout(1200)
        send = p.get_by_role('button', name=re.compile('भेजें'))
        if send.count() and send.last.is_enabled(): send.last.click()
        else: p.keyboard.press('Enter')
        log.mark('f_photo:sent'); p.wait_for_timeout(2500); show_answer(); p.wait_for_timeout(6500)
    home(); pillar('फसल')

    @seg('f_claim')
    def _():
        item(5, 3200)
        for i, (t, w) in enumerate([('गेहूं', 3200), ('कल ओले गिरे', 3400), ('दो एकड़', 3400), ('हां', 7000)]): say(t, w, f'f_claim:say{i}')
    home(); pillar('फसल')

    @seg('f_insurance')
    def _(): item(6, 6500)

    # ---------------------------------------------------------------- PAISA
    home(); log.mark('paisa'); pillar('पैसा'); p.wait_for_timeout(1200)

    @seg('p_price')
    def _():
        item(0, 3000); say('व्यापारी गेहूं का 2000 रुपये क्विंटल दे रहा है, ठीक है?', 7000, 'p_price:say')
    home(); pillar('पैसा')

    @seg('p_dhokha')
    def _():
        item(1, 3000); say('मुझे मैसेज आया: आपका PM-Kisan खाता बंद होगा, OTP बताइए', 7500, 'p_dhokha:say')
    home(); pillar('पैसा')

    @seg('p_khata')
    def _():
        item(2, 3000)
        for i, (t, w) in enumerate([('आज खाद पर 1200 रुपये खर्च किए', 4200), ('धान बेचा, 15000 रुपये कमाई हुई', 4200), ('हिसाब बताओ', 6500)]): say(t, w, f'p_khata:say{i}')

    # ---------------------------------------------------------------- SAHAYATA
    home(); log.mark('sahayata'); pillar('सहायता'); p.wait_for_timeout(1200)

    @seg('s_yojana')
    def _():
        item(0, 3000); say('दो एकड़', 3800, 's_yojana:say0'); say('45 साल', 7500, 's_yojana:say1')
    home(); pillar('सहायता')

    @seg('s_pmkisan')
    def _(): item(1, 6500)

    @seg('s_loan')
    def _(): item(2, 6500)

    @seg('s_arzi')
    def _():
        item(3, 3000)
        for i, (t, w) in enumerate([('बिजली विभाग को अर्जी लिखनी है, तीन दिन से ट्रांसफार्मर खराब है', 3800), ('सुनील कुमार', 3600), ('कांके', 8000)]): say(t, w, f's_arzi:say{i}')
    home(); pillar('सहायता')

    @seg('s_sehat')
    def _():
        item(4, 3000); say('कीटनाशक छिड़कते समय चक्कर आ रहा है', 8000, 's_sehat:say')
    home(); pillar('सहायता')

    @seg('s_helpline')
    def _(): item(5, 6500)

    # ---------------------------------------------------------------- SEEKHO
    home(); log.mark('seekho'); pillar('सीखो'); p.wait_for_timeout(1200)

    @seg('k_game')
    def _():
        item(0, 3500)
        les = p.locator('button[aria-label^="नंबर"]').first
        les.evaluate("e=>e.scrollIntoView({block:'center',behavior:'smooth'})"); p.wait_for_timeout(1000); les.click(); p.wait_for_timeout(1500)
        for i, ans in enumerate(['दो हज़ार चार सौ इकतालीस', 'एंबुलेंस', '500 किलो']):
            p.evaluate("window.scrollTo({top: document.body.scrollHeight*0.25, behavior: 'smooth'})"); p.wait_for_timeout(2600)
            log.mark(f'k_game:q{i}')
            opt = p.get_by_role('button', name=re.compile(ans)).first
            opt.evaluate("e=>e.scrollIntoView({block:'center',behavior:'smooth'})"); p.wait_for_timeout(900)
            opt.click(); log.mark(f'k_game:a{i}'); p.wait_for_timeout(1500); show_answer(); p.wait_for_timeout(1800)
        log.mark('k_game:done'); p.wait_for_timeout(1500)
        done = p.get_by_text('पाठ पूरा').first
        if done.count(): done.evaluate("e=>e.scrollIntoView({block:'center',behavior:'smooth'})")
        p.wait_for_timeout(3500)
    home(); pillar('सीखो')

    @seg('k_course')
    def _():
        item(1, 2000)
        p.get_by_role('button', name='फ़सल और सब्ज़ी 1').click(); p.wait_for_timeout(1500)
        HI2EN = {'आलू': 'potato', 'प्याज़': 'onion', 'टमाटर': 'tomato', 'मिर्च': 'chilli', 'मक्का': 'maize'}; EN2HI = {v: k for k, v in HI2EN.items()}
        D = p.locator('[role=dialog]')
        for step in range(40):
            body = D.inner_text()
            if 'पाठ पूरा' in body: log.mark('k_course:finished'); p.wait_for_timeout(3500); break
            if D.get_by_role('button', name='अभी नहीं बोल सकता').count(): D.get_by_role('button', name='अभी नहीं बोल सकता').click(); p.wait_for_timeout(500); continue
            if 'जोड़ी मिलाइए' in body:
                log.mark('k_course:match')
                for hi, en in HI2EN.items():
                    if not D.get_by_role('button', name=hi).count() or not D.get_by_role('button', name=en, exact=True).count(): continue
                    D.get_by_role('button', name=hi).first.click(); p.wait_for_timeout(300); D.get_by_role('button', name=en, exact=True).first.click(); p.wait_for_timeout(400)
                p.wait_for_timeout(900)
            elif 'सुनिए और चुनिए' in body:
                said = p.evaluate("(window.__said.at(-1)||{}).text"); D.get_by_role('button', name=EN2HI.get(said, 'आलू')).first.click(); p.wait_for_timeout(900)
            elif 'सही शब्द चुनिए' in body:
                hits = [h for h in HI2EN if h in body.split('सही शब्द चुनिए')[1][:30]]
                if not hits: break
                D.get_by_role('button', name=HI2EN[hits[0]], exact=True).click(); p.wait_for_timeout(1000)
            nxt = D.get_by_role('button', name='आगे')
            if nxt.count(): nxt.last.click(); p.wait_for_timeout(700)
        p.keyboard.press('Escape'); p.wait_for_timeout(800)
    home(); pillar('सीखो')

    @seg('k_padho')
    def _():
        item(2, 2500)
        p.locator('#answer input[type=file]').set_input_files(str(ASSETS / 'notice_sample.png')); log.mark('k_padho:picked')
        for _ in range(40):
            if p.get_by_text('Free soil testing').count(): break
            p.wait_for_timeout(500)
        log.mark('k_padho:read'); show_answer(); p.wait_for_timeout(4500)
        p.get_by_role('tab', name=re.compile('लिखकर')).click(); log.mark('k_padho:write'); p.wait_for_timeout(3000)

    log.mark('end'); p.wait_for_timeout(1500)
    cam.stop(); c.close(); b.close()
log.save()
print('FAILED:', failed)
