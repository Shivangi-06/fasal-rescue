import re, sys
from pathlib import Path
sys.path.insert(0, 'record')
from harness import dress, Cam, Log
from playwright.sync_api import sync_playwright
B='http://localhost:3401'; OUT=Path('/home/claude/vid/raw/features'); log=Log(OUT/'events_padho.json')
SEED = """(()=>{localStorage.setItem('fr:ui-lang','hi');localStorage.setItem('fr:role','farmer');localStorage.setItem('fr:onboarded','1');
localStorage.setItem('fr:wispr-mode','1');localStorage.setItem('fr:profile',JSON.stringify({name:'सुनील',village:'कांके'}));})()"""
with sync_playwright() as pw:
    b=pw.chromium.launch(); c=b.new_context(viewport={'width':412,'height':892},device_scale_factor=2,service_workers='block',is_mobile=True,has_touch=True); dress(c); p=c.new_page()
    p.goto(B+'/start'); p.evaluate(SEED); p.goto(B+'/'); p.wait_for_timeout(2000)
    cam=Cam(p, OUT/'padho')
    btn=p.get_by_role('button',name='सीखो',exact=True); btn.evaluate("e=>e.scrollIntoView({block:'center',behavior:'smooth'})"); p.wait_for_timeout(900); btn.click(); p.wait_for_timeout(1200)
    log.mark('k_padho:start')
    it=p.locator('section[aria-label="सेवाएं"] ul li button').nth(2); it.evaluate("e=>e.scrollIntoView({block:'center',behavior:'smooth'})"); p.wait_for_timeout(800); it.click(); p.wait_for_timeout(900)
    p.locator('#answer').last.evaluate("e=>e.scrollIntoView({block:'start',behavior:'smooth'})"); p.wait_for_timeout(2500)
    p.locator('#answer input[type=file]').set_input_files('/home/claude/vid/assets/notice_sample.png'); log.mark('k_padho:picked')
    for _ in range(60):
        if p.get_by_text(re.compile('soil testing')).count(): break
        p.wait_for_timeout(500)
    log.mark('k_padho:read'); p.wait_for_timeout(600)
    p.get_by_text(re.compile('soil testing')).first.evaluate("e=>e.scrollIntoView({block:'center',behavior:'smooth'})"); p.wait_for_timeout(4000)
    print('OCR:', p.locator('#answer').last.inner_text()[-260:].replace('\n',' | '))
    p.locator('#answer').last.evaluate("e=>e.scrollIntoView({block:'start',behavior:'smooth'})"); p.wait_for_timeout(1200)
    p.get_by_role('tab',name=re.compile('लिखकर')).click(); log.mark('k_padho:write'); p.wait_for_timeout(3000)
    log.mark('k_padho:end'); cam.stop(); log.save(); b.close()
