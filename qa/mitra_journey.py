# Kisan Mitra journey: one dictation with several farmers -> farmers split -> book one.
from playwright.sync_api import sync_playwright
B='http://localhost:3000'
with sync_playwright() as pw:
    b=pw.chromium.launch(); e=[]
    for W,H in [(390,844),(1366,768)]:
        ctx=b.new_context(viewport={'width':W,'height':H}, service_workers='block'); p=ctx.new_page(); p.on('pageerror', lambda x: e.append(str(x)))
        p.goto(B+'/?role=mitra'); p.wait_for_timeout(1800)
        box=p.locator('textarea, input[type=text]').first
        box.fill('रामू जी कांके से, 2 एकड़ गेहूं, हार्वेस्टर चाहिए कल तक। सीता देवी बेड़ो से, 3 एकड़ धान, 4 मज़दूर चाहिए।')
        p.wait_for_timeout(300)
        btn=p.get_by_role('button', name='बुकिंग बनाएं')
        if btn.count(): btn.first.click()
        p.wait_for_timeout(3000)
        bk=p.get_by_role('button', name='सबकी बुकिंग पक्की करें')
        if bk.count(): bk.first.click(); p.wait_for_timeout(2500)
        t=p.inner_text('main') if p.locator('main').count() else p.inner_text('body')
        import re
        n=re.search(r'(\d+) किसान', t)
        print(W, 'farmers found:', n and n.group(1), 'both named:', 'रामू' in t and 'सीता' in t, '| booked:', 'FR-' in (p.inner_text('body')), '| overflow', p.evaluate('document.documentElement.scrollWidth')>W)
        p.screenshot(path=f'/tmp/qa/mitra_{W}.jpg', quality=50); ctx.close()
    print('errors', e); b.close()
