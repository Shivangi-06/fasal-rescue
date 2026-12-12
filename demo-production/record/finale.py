"""Record the finale journey on the real app (fresh server, real engine).
Text is inserted into the speaking bar in one burst, exactly how Wispr Flow's desktop app inserts
a dictation; the video labels it as simulated dictation."""
import json, re, sys, time, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
sys.path.insert(0, str(Path(__file__).parent))
from harness import dress, Cam, Log

B = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:3000'
OUT = Path(sys.argv[2] if len(sys.argv) > 2 else '/home/claude/vid/raw/finale')
OUT.mkdir(parents=True, exist_ok=True)
log = Log(OUT / 'events.json')
PHONE = dict(viewport={'width': 412, 'height': 892}, device_scale_factor=2, service_workers='block', is_mobile=True, has_touch=True)
DESK = dict(viewport={'width': 1600, 'height': 900}, device_scale_factor=1.2, service_workers='block')
SEED = """(()=>{localStorage.setItem('fr:ui-lang','hi');localStorage.setItem('fr:role','farmer');localStorage.setItem('fr:onboarded','1');
localStorage.setItem('fr:wispr-mode','1');localStorage.setItem('fr:profile',JSON.stringify({name:'सुनील',village:'कांके'}));})()"""

def api(p):
    return json.loads(urllib.request.urlopen(B + p).read())

with sync_playwright() as pw:
    b = pw.chromium.launch()
    # ---------- the story page opening (desktop, 1920x1080 frames)
    cs = b.new_context(**DESK); dress(cs); st = cs.new_page()
    st.emulate_media(reduced_motion='no-preference')
    st.goto(B + '/story'); st.wait_for_timeout(1500)
    cam = Cam(st, OUT / 'story'); log.mark('story_hero'); st.wait_for_timeout(6000)
    sc = "(()=>{const e=[...document.querySelectorAll('*')].find(x=>x.scrollHeight>x.clientHeight+50&&/(auto|scroll)/.test(getComputedStyle(x).overflowY));return e||document.scrollingElement})()"
    h = st.evaluate(f"{sc}.querySelector ? 900 : 900")
    log.mark('story_scroll_people')
    for y in range(0, 900, 12): st.evaluate(f"{sc}.scrollTo(0,{y})"); st.wait_for_timeout(16)
    st.wait_for_timeout(5000); log.mark('story_scroll_storm')
    for y in range(900, 1800, 12): st.evaluate(f"{sc}.scrollTo(0,{y})"); st.wait_for_timeout(16)
    st.wait_for_timeout(6000); log.mark('story_end'); cam.stop(); cs.close()

    # ---------- first screen: silent, one rotating greeting, ten languages
    cw = b.new_context(**PHONE); dress(cw); wl = cw.new_page()
    wl.goto(B + '/'); wl.wait_for_timeout(800)
    cam = Cam(wl, OUT / 'welcome'); log.mark('welcome'); wl.wait_for_timeout(7000)
    wl.locator('button[lang=bn][aria-label]').click(); log.mark('welcome_preview_bn'); wl.wait_for_timeout(2500)
    wl.locator('button[lang=hi][aria-pressed]').click(); log.mark('welcome_pick_hi'); wl.wait_for_timeout(4000)
    log.mark('welcome_end'); cam.stop(); cw.close()

    # ---------- three people, three screens
    cr = b.new_context(**PHONE); dress(cr); ramesh = cr.new_page()
    cf = b.new_context(**PHONE); dress(cf); sunil = cf.new_page()
    cm = b.new_context(**DESK); dress(cm); meena = cm.new_page()
    ramesh.goto(B + '/?role=provider&id=P01'); ramesh.wait_for_timeout(1500)
    sunil.goto(B + '/start'); sunil.evaluate(SEED); sunil.goto(B + '/'); sunil.wait_for_timeout(2500)
    meena.goto(B + '/?role=mitra'); meena.wait_for_timeout(1500)
    cams = [Cam(sunil, OUT / 'sunil'), Cam(ramesh, OUT / 'ramesh'), Cam(meena, OUT / 'meena')]
    sid = sunil.evaluate("()=>localStorage.getItem('fasal-rescue-session')")
    log.mark('home'); sunil.wait_for_timeout(5000)

    log.mark('s1_dictate'); sunil.fill('#composer-input', 'कल सुबह भारी बारिश है, मेरा दो एकड़ गेहूं कांके में खड़ा है, हार्वेस्टर चाहिए कल तक')
    sunil.wait_for_timeout(7000); s = api(f'/api/sessions/{sid}'); log.mark('s1_review', stage=s['stage'], acres=s['request']['farmSize'])
    log.mark('s2_correct'); sunil.fill('#composer-input', 'दो नहीं, तीन एकड़ है'); sunil.wait_for_timeout(6000)
    s = api(f'/api/sessions/{sid}'); log.mark('s2_done', acres=s['request']['farmSize'])
    log.mark('s3_yes'); sunil.fill('#composer-input', 'हां, सही है'); sunil.wait_for_timeout(9000)
    s = api(f'/api/sessions/{sid}'); log.mark('s3_plan', stage=s['stage'], plan=[(i['providerId'], i['meetsDeadline']) for i in s['plan']['items']])
    sunil.mouse.wheel(0, 500); sunil.wait_for_timeout(2500); sunil.mouse.wheel(0, -500); sunil.wait_for_timeout(1500)
    log.mark('s4_confirm'); sunil.fill('#composer-input', 'हां, कन्फर्म कर दो'); sunil.wait_for_timeout(6000)
    s = api(f'/api/sessions/{sid}'); log.mark('s4_booked', stage=s['stage'], booking=s['booking']['id'])
    ramesh.wait_for_timeout(3000); log.mark('r_job')
    log.mark('r_accept'); ramesh.fill('input[aria-label="Wispr Flow से जवाब"]', 'हां, आ रहा हूं'); ramesh.wait_for_timeout(5000)
    log.mark('f_accepted'); sunil.wait_for_timeout(4000)

    log.mark('m_dictate'); meena.fill('textarea', 'रामू जी, कांके, धान तीन एकड़, कल तक हार्वेस्टर चाहिए।'); meena.wait_for_timeout(2500)
    meena.get_by_role('button', name=re.compile('बुकिंग बनाएं')).first.click(); log.mark('m_split'); meena.wait_for_timeout(4000)
    meena.mouse.wheel(0, 420); meena.wait_for_timeout(1500)
    meena.get_by_role('button', name=re.compile('सबकी बुकिंग पक्की करें')).first.click(); log.mark('m_booked'); meena.wait_for_timeout(5000)

    log.mark('r_cancel'); ramesh.get_by_role('button', name=re.compile('नहीं आ पाऊंगा')).click(); ramesh.wait_for_timeout(4000)
    sunil.wait_for_timeout(3000); s = api(f'/api/sessions/{sid}'); log.mark('f_backup_offer', stage=s['stage'])
    sunil.wait_for_timeout(4000)
    log.mark('s6_yes'); sunil.fill('#composer-input', 'हां, बैकअप भेज दो'); sunil.wait_for_timeout(7000)
    s = api(f'/api/sessions/{sid}'); log.mark('f_backup_booked', stage=s['stage'], items=[(i['providerId'], i['status']) for i in s['booking']['items']])
    sunil.mouse.wheel(0, 600); sunil.wait_for_timeout(3000); log.mark('end')
    for c in cams: c.stop()
    b.close()
log.save()
print('frames:', {d.name: len(list(d.glob('*.jpg'))) for d in OUT.iterdir() if d.is_dir()})
