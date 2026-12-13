"""Finale video v2: motion-designed version on the same real recordings and narration."""
import json, subprocess, os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from build import Video, music
from story_finale import TR, final_card
from motion import page, render_clip, mix_audio, fig, logo, FIELD_SVG, C
import soundfile as sf

ROOT = '/home/claude/fasal-rescue/demo-production'
WORK = Path('/home/claude/vid/work/finale2'); WORK.mkdir(parents=True, exist_ok=True)

def chap(n, text, style='left:770px;top:70px'):
    return f"<div class='chap' id='chap' style='{style}'><b>{n}</b>{text}</div>"

def chap_js():
    return "show('#chap',t,.25,.5,-14);"

# ---------------------------------------------------------------- opening: storm over the wheat
def opening(D):
    stalks = ''.join(f"<line x1='{x}' y1='{y}' x2='{x}' y2='{y - h}' stroke='{c}' stroke-width='{w}' stroke-linecap='round' data-sway='{(x * 37) % 100 / 100:.2f}'/>"
                     f"<ellipse cx='{x}' cy='{y - h - 9}' rx='{w + 2.2}' ry='{9 + w}' fill='{c}' data-sway='{(x * 37) % 100 / 100:.2f}'/>"
                     for (x, y, h, w, c) in [((i * 23 + (j * 11) % 23) % 1960 - 20, 1080 - j * 46, 120 + (i * 7 + j * 13) % 60, 3 + (j % 2), ['#C9962F', '#D9AA45', '#B98426'][(i + j) % 3]) for j in range(5) for i in range(86)])
    clouds = ''.join(f"<ellipse cx='{x}' cy='{y}' rx='{rx}' ry='{ry}' fill='{c}'/>" for x, y, rx, ry, c in
                     [(300, 160, 420, 120, '#3d4a46'), (760, 120, 520, 140, '#34413d'), (1250, 170, 480, 120, '#3a4743'), (1700, 130, 500, 130, '#323e3a'), (520, 250, 380, 90, '#46534e'), (1450, 260, 420, 95, '#44514c')])
    import random; rnd = random.Random(7)
    drops = [(rnd.uniform(-40, 1980), rnd.uniform(-340, 1080), rnd.uniform(30, 58), rnd.uniform(.25, .6)) for _ in range(320)]
    rain = ''.join(f"<line class='drop' x1='{x:.0f}' y1='{y:.0f}' x2='{x - L * .28:.0f}' y2='{y + L:.0f}' stroke='#cfe0e8' stroke-width='2' opacity='{o:.2f}'/>" for x, y, L, o in drops)
    body = f"""
    <svg id='land' class='abs' viewBox='0 0 1920 1080' width='1920' height='1080' style='transform-origin:62% 70%'>
      <defs><linearGradient id='sky' x1='0' y1='0' x2='0' y2='1'><stop id='s1' offset='0' stop-color='#2c4a5c'/><stop id='s2' offset='.62' stop-color='#d99b52'/><stop id='s3' offset='1' stop-color='#f0c983'/></linearGradient></defs>
      <rect width='1920' height='1080' fill='url(#sky)'/>
      <circle id='sun' cx='1460' cy='560' r='70' fill='#f6d79a' opacity='.9'/>
      <path d='M0 610 C 260 560 520 600 780 570 S 1300 540 1520 575 S 1800 560 1920 580 V1080 H0Z' fill='#5d7a5f'/>
      <path d='M0 660 C 300 625 640 670 980 640 S 1580 625 1920 650 V1080 H0Z' fill='#4b6a4f'/>
      <g transform='translate(1500 555)'><rect x='0' y='30' width='120' height='70' fill='#6b4f36'/><path d='M-14 34 L60 -12 L134 34Z' fill='#7a5a3a'/><rect x='48' y='58' width='24' height='42' fill='#3a2c20'/></g>
      <g transform='translate(1380 470)'><rect x='-6' y='60' width='12' height='120' fill='#3a2c20'/><circle cx='0' cy='40' r='62' fill='#355a3f'/><circle cx='-40' cy='70' r='42' fill='#2f5238'/><circle cx='44' cy='66' r='46' fill='#2f5238'/></g>
      <rect width='1920' height='1080' fill='#13212a' id='dusk' opacity='0'/>
      <filter id='soft' x='-20%' y='-50%' width='140%' height='200%'><feGaussianBlur stdDeviation='22'/></filter>
      <g id='clouds' opacity='0' filter='url(#soft)'>{clouds}</g>
      <g id='sunil' transform='translate(1080 700) scale(.62)'>{FIG['sunil'] if False else ''}</g>
      <g id='wheat'>{stalks}</g>
      <g id='rain' opacity='0'>{rain}</g>
      <rect width='1920' height='1080' fill='#fff' id='flash' opacity='0'/>
    </svg>
    <div id='sunilfig' class='abs' style='left:1020px;top:640px;opacity:0'>{fig('sunil', 230)}</div>
    <div id='title' class='abs' style='left:130px;top:250px;color:#fffaf0;text-shadow:0 4px 30px rgba(0,0,0,.35)'>
      <div style='font-size:30px;font-weight:600;color:{C['gold']};letter-spacing:.02em' id='t0'>Bolo Kisan · बोलो किसान</div>
      <div style='font-size:96px;font-weight:700;line-height:1.02;margin-top:18px'><span id='t1'>One village. One day.</span><br><span id='t2'>Three people. One voice.</span></div>
    </div>
    <div id='place' class='pill abs' style='left:130px;top:96px;background:rgba(15,51,37,.78);color:#fffaf0;opacity:0'>📍 Kanke, Jharkhand · 6:00 PM · heavy rain at 10 AM tomorrow</div>"""
    js = """
    function update(t){
      $('#land').style.transform=`scale(${1+.11*ease(t/D)})`;
      show('#t0',t,.5,.7); show('#t1',t,.9,.8,30); show('#t2',t,1.9,.8,30); hide('#title',t,6.2,.8);
      show('#place',t,6.8,.6,-10); hide('#place',t,D-1.2,.5);
      const storm=ease((t-3)/9);
      $('#clouds').setAttribute('opacity',storm); $('#clouds').setAttribute('transform',`translate(${-500+500*storm} ${-60+60*storm})`);
      $('#dusk').setAttribute('opacity',.55*storm); $('#sun').setAttribute('opacity',.9*(1-storm));
      $('#s2').setAttribute('stop-color', storm>.5?'#8a6a45':'#d99b52');
      const fl = (x)=>Math.max(0,1-Math.abs(t-x)/.09);
      $('#flash').setAttribute('opacity', .55*fl(8.3)+.35*fl(8.55)+.5*fl(13.1));
      const r=clamp((t-9.4)/1.5); $('#rain').setAttribute('opacity',r*.9);
      $('#rain').setAttribute('transform',`translate(${-((t*250)%70)} ${(t*900)%240})`);
      const wind=.6+1.8*storm;
      for(const el of $$('#wheat [data-sway]')){ const ph=parseFloat(el.dataset.sway)*6.28; const a=Math.sin(t*1.7+ph)*wind*2.2;
        const x=parseFloat(el.getAttribute('x1')||el.getAttribute('cx')); const y=1080; el.setAttribute('transform',`rotate(${a} ${x} ${y})`); }
      show('#sunilfig',t,11.5,1.4,40);
    }"""
    return page(body, js, D=D), [('thunder', 8.2, .55), ('thunder', 13.0, .4), ('rain', 9.2, .22)]

# ---------------------------------------------------------------- three people
def people(D):
    P = [('sunil', 'Sunil', 'किसान · Farmer, Kanke', '3 acres of wheat. One night before the rain.'),
         ('ramesh', 'Ramesh Mahto', 'सेवा साथी · Harvester owner', 'Takes jobs on his phone, and answers by voice.'),
         ('meena', 'Meena', 'किसान मित्र · Village helper', 'Speaks up for families who can’t use a smartphone.')]
    cards = ''.join(f"""<div class='card abs pc' style='left:{150 + i * 560}px;top:250px;width:500px;height:620px;overflow:hidden'>
        <div style='height:360px;background:linear-gradient(180deg,#e6eedf,#cfdcc6);display:flex;align-items:flex-end;justify-content:center'>{fig(k, 270)}</div>
        <div style='padding:30px 34px'><div style='font-size:46px;font-weight:700;color:{C['green']}'>{n}</div><div style='font-size:24px;font-weight:600;color:{C['gold']};margin-top:4px;filter:brightness(.8)'>{r}</div>
        <div style='font-size:26px;line-height:1.35;margin-top:16px'>{l}</div></div></div>""" for i, (k, n, r, l) in enumerate(P))
    body = f"<div class='paper'></div>{FIELD_SVG}<div class='abs h1' id='ph' style='left:150px;top:110px'>Three people. One voice.</div>{cards}"
    js = "function update(t){ show('#ph',t,.2,.6); $$('.pc').forEach((c,i)=>show(c,t,.5+i*.55,.7,60)); }"
    return page(body, js, D=D), [('whoosh', .45, .35), ('whoosh', 1.0, .3), ('whoosh', 1.55, .3)]

# ---------------------------------------------------------------- phone scenes
PHONE = "<div class='phone' id='ph1' style='left:184px;top:32px;transform-origin:50% 75%'><img data-cam='{cam}' width='416' height='900'></div>"
def phone_scene(v, sc, cam, n, title, panel, js_extra, tag=None):
    tg = f"<div class='tag' style='left:800px;bottom:200px;background:{tag[1]};color:{tag[2]}'>{tag[0]}</div>" if tag else ''
    body = (f"<div class='paper'></div>{FIELD_SVG}{PHONE.format(cam=cam)}{chap(n, title)}"
            f"<div class='abs' id='panel' style='left:770px;top:150px;width:1060px'>{panel}</div>{tg}")
    D = sc['end'] - sc['start']
    js = f"function update(t){{ {chap_js()} $('#ph1').style.transform=`scale(${{1+.03*ease(t/D)}})`; {js_extra} }}"
    return page(body, js, frames={cam: v.fr(cam)}, start=sc['start'], D=D)

def loc(sc, wall): return wall - sc['start']

def welcome(v, sc):
    names = [('हिन्दी', 'Hindi'), ('English', 'English'), ('বাংলা', 'Bengali'), ('मराठी', 'Marathi'), ('தமிழ்', 'Tamil'), ('తెలుగు', 'Telugu'), ('ಕನ್ನಡ', 'Kannada'), ('ગુજરાતી', 'Gujarati'), ('ਪੰਜਾਬੀ', 'Punjabi'), ('ଓଡ଼ିଆ', 'Odia')]
    grid = ''.join(f"<div class='card lg' style='padding:18px 22px;display:flex;align-items:center;justify-content:space-between'><div><div style='font-size:34px;font-weight:650'>{a}</div><div style='font-size:18px;opacity:.6'>{b}</div></div><span class='spk' style='font-size:28px;opacity:.5'>🔊</span></div>" for a, b in names)
    panel = (f"<div class='h1' id='w1'>Silent until you choose.</div><div id='w2' style='font-size:30px;margin-top:16px'>Ten Indian languages, each in its own script. Tap 🔊 to listen first.</div>"
             f"<div id='lg' style='display:grid;grid-template-columns:repeat(2,1fr);gap:14px;margin-top:34px;width:820px'>{grid}</div>")
    pv = loc(sc, v.E['welcome_preview_bn'])
    js = f"""show('#w1',t,.3); show('#w2',t,.6); $$('.lg').forEach((c,i)=>{{show(c,t,.9+i*.08,.5,16); const hot=(i===2&&t>{pv:.2f}&&t<{pv + 2.4:.2f}); c.style.outline=hot?'4px solid {C['gold']}':'none'; c.style.background=hot?'#FFF6DC':'#fff'; c.querySelector('.spk').style.opacity=hot?1:.45; c.querySelector('.spk').style.transform=hot?`scale(${{1+.15*Math.abs(Math.sin(t*8))}})`:'none';}});"""
    return phone_scene(v, sc, 'welcome', '◐', 'The first screen', panel, js), [('tick', pv, .5)]

FIELDS = [('🌾', 'Crop', 'गेहूं', 'wheat'), ('📐', 'Land', '2 एकड़', '2 acres'), ('📍', 'Village', 'कांके', 'Kanke'), ('🚜', 'Machine', 'हार्वेस्टर', 'harvester'), ('⏰', 'By', 'कल तक', 'tomorrow, before rain')]
def fields_html(highlight_land=False):
    return ''.join(f"<div class='card fld' id='f{i}' style='padding:18px 22px;width:196px'><div style='font-size:34px'>{e}</div><div style='font-size:18px;opacity:.6;margin-top:6px'>{k}</div>"
                   f"<div class='fv' style='font-size:30px;font-weight:700;color:{C['green']};margin-top:2px'>{v}</div><div style='font-size:17px;opacity:.6'>{en}</div></div>" for i, (e, k, v, en) in enumerate(FIELDS))

def speak(v, sc):
    words = 'कल सुबह भारी बारिश है, मेरा दो एकड़ गेहूं कांके में खड़ा है, हार्वेस्टर चाहिए कल तक'.split()
    key = {'गेहूं', 'दो', 'एकड़', 'कांके', 'हार्वेस्टर', 'कल', 'तक'}
    chips = ''.join(f"<span class='w' data-k='{1 if w.strip(',') in key else 0}' style='display:inline-block;margin:0 10px 12px 0;padding:8px 16px;border-radius:14px;background:#fff;font-size:30px;font-weight:560;box-shadow:0 6px 16px -10px rgba(0,0,0,.3)'>{w}</span>" for w in words)
    o, d = [(o, d) for k, o, d in sc['cues'] if k == 'c_s1'][0]
    rv = loc(sc, v.E['s1_dictate']) + 1.9
    panel = (f"<div class='pill' id='l1' style='background:{C['lilac_bg']};color:{C['lilac']}'>🎙 Wispr Flow · speech → text</div>"
             f"<div id='words' style='margin-top:20px;min-height:170px'>{chips}</div>"
             f"<div id='arrow' style='font-size:44px;color:{C['gold']};margin:4px 0 6px 20px'>↓</div>"
             f"<div class='pill' id='l2' style='background:#DDE8D6;color:{C['green']}'>⚙ Bolo Kisan · text → action (read back before anything happens)</div>"
             f"<div id='fields' style='display:flex;gap:14px;margin-top:20px'>{fields_html()}</div>")
    js = f"""show('#l1',t,.3); const n=$$('.w').length; $$('.w').forEach((w,i)=>{{ show(w,t,{o:.2f}+{d:.2f}*i/n,.35,14); const k=w.dataset.k==='1'&&t>{rv:.2f}; w.style.background=k?'#FFF1CF':'#fff'; w.style.color=k?'#7a5410':''; }});
    show('#arrow',t,{rv - .3:.2f},.4); show('#l2',t,{rv:.2f},.5); $$('.fld').forEach((f,i)=>show(f,t,{rv + .25:.2f}+i*.16,.55,40));"""
    tag = ('Simulated dictation: text inserted by automation, the way Wispr Flow inserts it', C['lilac_bg'], C['lilac'])
    return phone_scene(v, sc, 'sunil', '1', 'Sunil speaks', panel, js, tag), [('whoosh', rv + .2, .25), ('success', rv + 1.2, .22)]

def correct(v, sc):
    ch = loc(sc, v.E['s2_correct']) + 1.4
    panel = (f"<div class='pill' style='background:{C['lilac_bg']};color:{C['lilac']}'>🎙 “दो नहीं, तीन एकड़ है”</div>"
             f"<div class='h1' style='margin-top:26px' id='c1'>One field changes. Nothing retyped.</div>"
             f"<div id='fields' style='display:flex;gap:14px;margin-top:34px'>{fields_html()}</div>")
    js = f"""show('#c1',t,.3); const f=$('#f1'); const p=clamp((t-{ch:.2f})/.5); f.querySelector('.fv').innerHTML = p<.5 ? '2 एकड़' : '3 एकड़';
    f.querySelector('.fv').style.textDecoration = (t>{ch - .6:.2f} && p<.5)?'line-through':'none';
    f.style.transform=`translateY(${{-14*Math.sin(Math.PI*p)}}px) scale(${{1+.08*Math.sin(Math.PI*p)}})`;
    f.style.outline = p>.5 ? '4px solid {C['gold']}' : 'none'; f.style.background = p>.5 ? '#FFF6DC' : '#fff'; f.lastElementChild.innerHTML = p<.5?'2 acres':'3 acres';"""
    return phone_scene(v, sc, 'sunil', '2', 'A correction, by voice', panel, js), [('tick', ch + .2, .55)]

def plan(v, sc):
    rows = [('Ramesh Mahto', 'Kanke · 3 km', '3.7 h', '● on the app now', '40 min', '₹6,600', True),
            ('Anil Munda', 'Ormanjhi · 20.7 km', '4.3 h', '—', '1 h 39 min', '₹7,200', False),
            ('Suresh Oraon', 'Bero · 38.6 km', '6.4 h', '—', '3 h 08 min', '₹6,000', False),
            ('Birsa Agro', 'Mandar · 29.3 km', '10.6 h', '—', '7 h 38 min', '₹5,700', False)]
    heads = ['Finishes before the rain?', 'Available now?', 'Arrives in', 'Price']
    hdr = ''.join(f"<div class='gh' style='font-size:19px;font-weight:650;opacity:.4'>{i + 1} · {h}</div>" for i, h in enumerate(heads))
    rws = ''.join(f"""<div class='row' style='display:grid;grid-template-columns:270px 210px 200px 170px 130px;align-items:center;padding:16px 22px;border-radius:18px;background:#fff;margin-top:12px;box-shadow:0 10px 24px -16px rgba(0,0,0,.35)'>
        <div><div style='font-size:28px;font-weight:700'>{n}</div><div style='font-size:18px;opacity:.6'>{w}</div></div>
        <div class='g g0' style='font-size:24px'>✓ <span style='opacity:.6;font-size:19px'>done in {f}</span></div>
        <div class='g g1' style='font-size:22px;color:{C['green'] if pick else C['earth']};font-weight:{650 if pick else 400}'>{av}</div>
        <div class='g g2' style='font-size:26px;font-weight:650'>{a}</div><div class='g g3' style='font-size:26px;font-weight:650'>{pr}</div></div>""" for n, w, f, av, a, pr, pick in rows)
    o, d = [(o, d) for k, o, d in sc['cues'] if k == 'n_s3'][0]
    G = [o + d * x for x in (.12, .3, .45, .6)]; pick = o + d * .78
    panel = (f"<div class='h1' id='p1'>Who can beat the rain?</div>"
             f"<div style='display:grid;grid-template-columns:270px 210px 200px 170px 130px;padding:22px 22px 0'><div></div>{hdr}</div><div id='rows'>{rws}</div>"
             f"<div id='cheap' class='pill' style='margin-top:20px;background:#F7E7C4;color:{C['earth']}'>Cheapest is ₹5,700, but it arrives 7 hours later. Not chosen.</div>"
             f"<div id='chosen' class='pill' style='margin-top:12px;margin-left:12px;background:{C['green']};color:#fff'>✓ चुना · Ramesh Mahto: on time, nearest, on the app now</div>")
    js = f"""show('#p1',t,.3); $$('.row').forEach((r,i)=>show(r,t,.6+i*.15,.5,24)); const G={json.dumps(G)};
    $$('.gh').forEach((h,i)=>{{ h.style.opacity = t>G[i]?1:.35; h.style.color = t>G[i]?'{C['green']}':''; }});
    $$('.row').forEach((r,ri)=>{{ r.querySelectorAll('.g').forEach((g,i)=>{{ g.style.opacity = t>G[i]? 1 : .18; }});
      const pk = t>{pick:.2f}; r.style.outline = (pk&&ri===0)?'4px solid {C['gold']}':'none'; r.style.background=(pk&&ri===0)?'#FFF6DC':'#fff';
      r.style.opacity = r.style.opacity * ((pk&&ri===3)?.55:1); r.style.transform += (pk&&ri===0)?' scale(1.02)':''; }});
    show('#cheap',t,G[3]+.6,.5); show('#chosen',t,{pick:.2f},.5);"""
    return phone_scene(v, sc, 'sunil', '3', 'Deadline-aware matching', panel, js, ('Providers and prices are simulated · the ranking is the real engine', '#F7E7C4', C['earth'])), \
        [('tick', g, .4) for g in G] + [('success', pick, .25)]

# ---------------------------------------------------------------- two phones talking
SPLIT = (f"<div class='phone' id='pl' style='left:300px;top:46px'><img data-cam='{{a}}' width='397' height='860'></div>"
         f"<div class='phone' id='pr' style='left:1191px;top:46px'><img data-cam='{{b}}' width='397' height='860'></div>"
         f"<svg class='abs' style='left:0;top:0' width='1920' height='1080'><path id='arc' d='M 745 470 C 860 330, 1060 330, 1175 470' fill='none' stroke='{C['gold']}' stroke-width='5' stroke-dasharray='4 14' stroke-linecap='round' opacity='.0'/>"
         f"<circle id='dot' r='14' fill='{C['gold']}' opacity='0'/></svg>"
         f"<div class='pill abs' id='msg' style='left:760px;top:250px;width:400px;justify-content:center;opacity:0'></div>"
         f"<div class='abs' style='left:30px;top:470px;width:250px;text-align:right'><div style='font-size:32px;font-weight:700;color:{C['green']}'>{{la}}</div><div style='font-size:21px;opacity:.7'>{{lb}}</div></div>"
         f"<div class='abs' style='left:1640px;top:470px;width:260px'><div style='font-size:32px;font-weight:700;color:{C['green']}'>{{ra}}</div><div style='font-size:21px;opacity:.7'>{{rb}}</div></div>")
ARC_JS = """
function packet(t, at, dir, label, bg, fg){ const p=ease((t-at)/1.1); if(t<at||t>at+3.2) return false;
  const P=$('#arc'); const L=P.getTotalLength(); const q=P.getPointAtLength(L*(dir>0?p:1-p)); const d=$('#dot'); d.setAttribute('cx',q.x); d.setAttribute('cy',q.y); d.setAttribute('fill',bg); d.setAttribute('opacity',p<1?1:Math.max(0,1-(t-at-1.1)));
  P.setAttribute('opacity',.9); P.setAttribute('stroke',bg); P.style.strokeDashoffset=-t*60;
  const m=$('#msg'); m.innerHTML=label; m.style.background=bg; m.style.color=fg; m.style.opacity=Math.min(out((t-at-.3)/.4), clamp((at+3.2-t)/.4)); return true; }
"""
def split_scene(v, sc, a, b, n, title, labels, events_js, extra=''):
    D = sc['end'] - sc['start']
    body = f"<div class='paper'></div>{FIELD_SVG}{SPLIT.format(a=a, b=b, la=labels[0], lb=labels[1], ra=labels[2], rb=labels[3])}{chap(n, title, 'left:765px;top:60px;width:390px;align-items:flex-start;line-height:1.25')}{extra}"
    js = ARC_JS + f"function update(t){{ {chap_js()} const any=({events_js}); if(!any){{ $('#arc').setAttribute('opacity',.0); $('#dot').setAttribute('opacity',0); $('#msg').style.opacity=0; }} {'' } }}"
    return page(body, js, frames={a: v.fr(a), b: v.fr(b)}, start=sc['start'], D=D)

def book(v, sc):
    job = loc(sc, v.E['s4_booked']) - 4.0
    acc = loc(sc, v.E['r_accept']) + .5
    ev = f"packet(t,{job:.2f},1,'📨 नया काम · New job: wheat, 3 acres, Kanke','{C['gold']}','{C['earth']}') || packet(t,{acc:.2f},-1,'✓ स्वीकार · Accepted, arriving in ~40 min','{C['green']}','#fff')"
    return split_scene(v, sc, 'sunil', 'ramesh', '4', 'Booked, and the owner answers by voice', ('Sunil', 'farmer, Kanke', 'Ramesh Mahto', 'Seva Saathi'), ev), \
        [('chime', job + .9, .5), ('success', acc + 1.0, .35)]

def recover(v, sc):
    E = v.E
    t_c = loc(sc, E['r_cancel']) + .2; t_o = loc(sc, E['f_backup_offer']); t_y = loc(sc, E['s6_yes']); t_b = loc(sc, E['f_backup_booked'])
    steps = [('✗', 'Ramesh cancelled: machine broke', C['red'], t_c + .6), ('⟳', 'Finding who still beats the rain…', C['earth'], t_c + 1.8),
             ('🚜', 'Backup: Suresh Oraon · 3 h 08 min · ₹6,000', C['green'], t_o + .2), ('🎙', 'Sunil: “हां, बैकअप भेज दो”', C['lilac'], t_y - .3), ('✓', 'Booked. Sunil decided.', C['green'], t_b - .5)]
    tl = ''.join(f"<div class='st' style='display:flex;gap:12px;align-items:flex-start;background:#fff;border-radius:16px;padding:12px 14px;margin-top:10px;box-shadow:0 10px 22px -16px rgba(0,0,0,.4);border-left:6px solid {c}'><span style='font-size:22px;color:{c};font-weight:800'>{i}</span><span style='font-size:20px;line-height:1.25'>{s}</span></div>" for i, s, c, _ in steps)
    extra = f"<div class='abs' id='tl' style='left:768px;top:560px;width:384px'>{tl}</div><div class='abs' id='ring' style='left:1175px;top:30px;width:429px;height:892px;border-radius:64px;border:8px solid {C['red']};opacity:0'></div>"
    times = [s[3] for s in steps]
    ev = f"packet(t,{t_c:.2f},-1,'✗ रद्द · Ramesh cancelled','{C['red']}','#fff') || packet(t,{t_y + .9:.2f},1,'📨 Backup job sent','{C['gold']}','{C['earth']}')"
    body_js = ev
    D = sc['end'] - sc['start']
    html = split_scene(v, sc, 'sunil', 'ramesh', '6', 'Cancellation and recovery', ('Sunil', 'gets a backup, decides', 'Ramesh Mahto', 'cancels after accepting'), body_js, extra)
    html = html.replace("function update(t){", f"function update(t){{ const T={json.dumps(times)}; $$('.st').forEach((s,i)=>show(s,t,T[i],.45,18)); const rp=Math.max(0,1-Math.abs(t-{t_c + .3:.2f})/1.2); $('#ring').style.opacity=rp*(.6+.4*Math.sin(t*14));", 1)
    return html, [('cancel', t_c + .3, .5), ('tick', t_c + 1.9, .35), ('chime', t_o + .3, .4), ('success', t_b - .4, .35)]

def mitra(v, sc):
    D = sc['end'] - sc['start']
    bk = loc(sc, v.E['m_booked']) + .6
    body = (f"<div class='paper'></div>{FIELD_SVG}<div class='desk' id='dk' style='left:192px;top:96px;width:1536px;transform-origin:50% 70%'><div class='bar'><i style='background:#d9775a'></i><i style='background:#e4b34f'></i><i style='background:#8db37f'></i>"
            f"<span style='margin-left:16px;font-size:18px;background:#fff;border-radius:8px;padding:4px 14px;color:#666'>localhost:3000/?role=mitra</span></div><img data-cam='meena' width='1536' height='864'></div>{chap('5', 'Kisan Mitra: one helper, many families', 'left:192px;top:10px')}"
            f"<div class='pill abs' id='call' style='left:1060px;top:880px;background:{C['green']};color:#fff;opacity:0'>✓ Ramu ji booked with a different harvester. Ramesh is never offered twice.</div>"
            f"<div class='tag' style='left:1380px;top:8px;background:#F7E7C4;color:{C['earth']}'>Providers and bookings are simulated</div>")
    js = f"function update(t){{ {chap_js()} $('#dk').style.transform=`scale(${{1+.06*ease(t/D)}})`; show('#call',t,{bk:.2f},.5,16); }}"
    return page(body, js, frames={'meena': v.fr('meena')}, start=sc['start'], D=D), [('success', bk, .3)]

def evid(D):
    tiles = [('145', 'automated server tests'), ('54', 'simulated voice-routing checks<br><small>not audible verification</small>'), ('3', 'connected roles'), ('10', 'core languages')]
    tl = ''.join(f"<div class='card tl' style='padding:34px 30px;width:380px'><div class='num' data-n='{n}' style='font-size:96px;font-weight:750;color:{C['green']};line-height:1'>0</div><div style='font-size:27px;margin-top:10px;line-height:1.25'>{l}</div></div>" for n, l in tiles)
    chips = ''.join(f"<span class='pill ch' style='background:#DDE8D6;color:{C['green']};margin:0 12px 12px 0'>{c}</span>" for c in ['Own language engine', 'Deadline-aware matching', 'No double booking', 'Cancellation recovery', 'No paid AI for the core rescue'])
    body = f"<div class='paper'></div>{FIELD_SVG}<div class='abs h1' id='e1' style='left:150px;top:120px'>Real engine. Honest limits.</div><div class='abs' style='left:150px;top:290px;display:flex;gap:28px'>{tl}</div><div class='abs' style='left:150px;top:640px;width:1600px'>{chips}</div>" \
           f"<div class='abs' id='opt' style='left:150px;top:800px;font-size:24px;opacity:.75'>Optional, off by default: Sarvam voice · AI translation · Wispr Flow API key</div>"
    js = "function update(t){ show('#e1',t,.2); $$('.tl').forEach((c,i)=>show(c,t,.5+i*.2,.5,30)); $$('.num').forEach((n,i)=>{ const v=parseInt(n.dataset.n); n.textContent=Math.round(v*out((t-.6-i*.2)/1.6)); }); $$('.ch').forEach((c,i)=>show(c,t,2.2+i*.25,.4,14)); show('#opt',t,3.6,.5); }"
    return page(body, js, D=D), [('tick', 2.2 + i * .25, .25) for i in range(5)]

def close(D):
    pos = [('sunil', 960 - 520, 560, 'Farmer'), ('ramesh', 960 + 520, 560, 'Seva Saathi'), ('meena', 960, 860, 'Kisan Mitra')]
    figs = ''.join(f"<div class='abs nd' style='left:{x - 120}px;top:{y - 190}px;width:240px;text-align:center'><div style='width:220px;height:220px;margin:0 auto;border-radius:50%;background:#2a5e47;overflow:hidden;display:flex;align-items:flex-end;justify-content:center'>{fig(k, 190)}</div><div style='font-size:28px;font-weight:650;color:{C['ivory']};margin-top:10px'>{l}</div></div>" for k, x, y, l in pos)
    lines = ''.join(f"<path class='ln' d='M 960 470 L {x} {y - 80}' stroke='{C['gold']}' stroke-width='4' fill='none' stroke-dasharray='600' stroke-dashoffset='600'/>" for _, x, y, _ in pos[:2]) + \
            f"<path class='ln' d='M 960 470 L 960 680' stroke='{C['gold']}' stroke-width='4' fill='none' stroke-dasharray='600' stroke-dashoffset='600'/>"
    dots = ''.join(f"<circle class='dt' r='8' fill='{C['gold']}' opacity='0'/>" for _ in range(3))
    body = (f"<svg class='abs' width='1920' height='1080'>{lines}{dots}</svg>{figs}"
            f"<div class='abs' id='core' style='left:860px;top:370px;width:200px;height:200px;border-radius:50%;background:{C['ivory']};display:grid;place-items:center;box-shadow:0 0 0 14px rgba(228,179,79,.25)'>{logo(120)}</div>"
            f"<div class='abs' style='left:0;right:0;top:100px;text-align:center;font-size:56px;font-weight:700;color:{C['ivory']}'><span id='e1'>Fasal Rescue</span> <span id='e2' style='color:{C['gold']}'>→ connected helpers</span> <span id='e3'>→ Bolo Kisan</span></div>"
            f"<div class='abs' id='sub' style='left:0;right:0;top:186px;text-align:center;font-size:28px;color:{C['sage']}'>Farmers · machine owners · village helpers, on one engine</div>")
    js = """function update(t){ show('#e1',t,.3); show('#e2',t,1.6); show('#e3',t,2.9); show('#sub',t,3.8);
      show('#core',t,1.0,.7,0); $$('.nd').forEach((n,i)=>show(n,t,1.5+i*.4,.6,30));
      $$('.ln').forEach((l,i)=>{ l.style.strokeDashoffset = 600*(1-ease((t-2.0-i*.4)/1.2)); });
      $$('.dt').forEach((d,i)=>{ const L=$$('.ln')[i]; const len=L.getTotalLength(); const p=((t*.45+i*.33)%1); const q=L.getPointAtLength(len*(i%2?1-p:p)); d.setAttribute('cx',q.x); d.setAttribute('cy',q.y); d.setAttribute('opacity', t>3.4?.95:0); });
      $('#core').style.boxShadow=`0 0 0 ${14+6*Math.sin(t*2)}px rgba(228,179,79,.25)`; }"""
    return page(body, js, D=D, bg=C['green']), [('whoosh', 1.0, .3)]

def final(D):
    html = final_card()
    body = html.split('<body', 1)[1].split('>', 1)[1].rsplit('</body>', 1)[0]
    js = "function update(t){ const k=$$('#stage > div > *'); k.forEach((e,i)=>show(e,t,.2+i*.12,.6,20)); }"
    return page(f"<div style='color:{C['ivory']}'>{body}</div>", js, D=D, bg=C['green']), []

# ---------------------------------------------------------------- assemble
def main():
    cfg = json.load(open(f'{ROOT}/narration/finale.json'))
    lines = {k: vv + ([TR[k]] if k in TR else []) for k, vv in cfg['lines'].items()}
    v = Video('finale2', '/home/claude/vid/raw/finale', '/home/claude/vid/audio/finale', lines)
    E = v.E
    v.scene('opening', 'card', None, t1=17.8, cues=[('n_open', 'start', 0.9)], pad=0.3)
    v.scene('people', 'card', None, t1=5.0)
    w = E['welcome']
    v.scene('welcome', 'phone', None, ['welcome'], t0=w, t1=E['welcome_end'] - 0.3, cues=[('n_begin', 'start', w + 0.4)], pad=0.5)
    v.scene('speak', 'phone', None, ['sunil'], t0=E['home'] + 2.5, t1=E['s2_correct'] - 0.5, cues=[('c_s1', 'end', E['s1_dictate'] - 0.15), ('n_s1', 'start', E['s1_dictate'] + 2.2)])
    v.scene('correct', 'phone', None, ['sunil'], t0=E['s2_correct'] - 2.2, t1=E['s2_correct'] + 4.2, cues=[('c_s2', 'end', E['s2_correct'] - 0.1), ('n_s2', 'start', E['s2_correct'] + 2.4)], pad=0.5)
    v.scene('plan', 'phone', None, ['sunil'], t0=E['s3_yes'] - 1.5, t1=E['s4_confirm'] - 0.4, cues=[('c_s3', 'end', E['s3_yes'] - 0.1), ('n_s3', 'start', E['s3_yes'] + 3.0)])
    v.scene('book', 'split', None, ['sunil', 'ramesh'], t0=E['s4_confirm'] - 2.0, t1=E['f_accepted'] + 1.5, cues=[('c_s4', 'end', E['s4_confirm'] - 0.1), ('c_r1', 'end', E['r_accept'] - 0.1), ('n_s4', 'start', E['r_accept'] + 1.2)])
    v.scene('mitra', 'desk', None, ['meena'], t0=E['m_dictate'] - 4.1, t1=E['m_booked'] + 3.0, cues=[('c_m1', 'end', E['m_dictate'] - 0.1), ('n_m1', 'start', E['m_split'] + 0.6)], pad=0.4)
    v.scene('recover', 'split', None, ['sunil', 'ramesh'], t0=E['r_cancel'] - 0.8, t1=E['f_backup_booked'] + 1.0, cues=[('c_s6', 'end', E['s6_yes'] - 0.1), ('n_rec', 'start', E['s6_yes'] + 1.0)])
    v.scene('evid', 'card', None, cues=[('n_evid', 'start', 0.4)], pad=0.6)
    v.scene('close', 'card', None, cues=[('n_close', 'start', 0.4)], pad=0.5)
    v.scene('final', 'card', None, t1=4.0)
    total = sum(s['end'] - s['start'] for s in v.scenes)
    for s in v.scenes: print(f"{s['id']:8s} {s['end'] - s['start']:5.1f}s")
    print('total', round(total, 1)); assert total <= 180, total
    builders = {'opening': lambda sc: opening(sc['end'] - sc['start']), 'people': lambda sc: people(sc['end'] - sc['start']), 'welcome': lambda sc: welcome(v, sc),
                'speak': lambda sc: speak(v, sc), 'correct': lambda sc: correct(v, sc), 'plan': lambda sc: plan(v, sc), 'book': lambda sc: book(v, sc),
                'mitra': lambda sc: mitra(v, sc), 'recover': lambda sc: recover(v, sc), 'evid': lambda sc: evid(sc['end'] - sc['start']),
                'close': lambda sc: close(sc['end'] - sc['start']), 'final': lambda sc: final(sc['end'] - sc['start'])}
    if 'preview' in sys.argv:
        prev = Path('/tmp/qa/prev'); prev.mkdir(parents=True, exist_ok=True)
        want = set(sys.argv[2:])
        with sync_playwright() as pw:
            b = pw.chromium.launch(args=['--allow-file-access-from-files'])
            for sc in v.scenes:
                if want and sc['id'] not in want: continue
                D = sc['end'] - sc['start']; html, _ = builders[sc['id']](sc)
                hp = prev / f"{sc['id']}.html"; hp.write_text(html)
                pg = b.new_page(viewport={'width': 1920, 'height': 1080}); pg.goto(f'file://{hp}'); pg.evaluate('document.fonts.ready')
                for k, tt in enumerate((min(1.2, D / 3), D * .55, D - .5)):
                    pg.evaluate(f'render({tt:.3f})'); pg.screenshot(path=str(prev / f"{sc['id']}_{k}.jpg"), type='jpeg', quality=70)
                pg.close()
            b.close()
        return
    only = set(sys.argv[1:])

    with sync_playwright() as pw:
        b = pw.chromium.launch(args=['--allow-file-access-from-files'])
        for sc in v.scenes:
            vid = WORK / f"{sc['id']}.v.mp4"; aud = WORK / f"{sc['id']}.wav"
            if only and sc['id'] not in only and vid.exists(): continue
            D = sc['end'] - sc['start']
            html, sfx = builders[sc['id']](sc)
            print('render', sc['id'], f'{D:.1f}s', flush=True)
            render_clip(html, D, vid, WORK / f"f_{sc['id']}", b)
            mix_audio(sc['cues'], sfx, D, v.audio, aud)
        b.close()
    parts = []
    for sc in v.scenes:
        o = WORK / f"{sc['id']}.mp4"
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', str(WORK / f"{sc['id']}.v.mp4"), '-i', str(WORK / f"{sc['id']}.wav"), '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', str(o)], check=True)
        parts.append(o)
    (WORK / 'list.txt').write_text('\n'.join(f"file '{p}'" for p in parts))
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', str(WORK / 'list.txt'), '-c', 'copy', str(WORK / 'joined.mp4')], check=True)
    offsets, t = [], 0.0
    for s in v.scenes: offsets.append(t); t += s['end'] - s['start']
    ass, srt = v.subtitles(offsets)
    (WORK / 'subs.ass').write_text(ass)
    final_mp4 = f'{ROOT}/out/Bolo-Kisan-Finale-Demo.mp4'
    Path(final_mp4).with_suffix('.srt').write_text(srt)
    music(t + 1, WORK / 'music.wav', 0.05)
    tmp = final_mp4.replace('.mp4', '.part.mp4')
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', str(WORK / 'joined.mp4'), '-i', str(WORK / 'music.wav'),
                    '-filter_complex', f"[0:v]ass={WORK / 'subs.ass'}[v];[0:a][1:a]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.95[a]",
                    '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-pix_fmt', 'yuv420p', '-r', '30', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', tmp], check=True)
    os.replace(tmp, final_mp4)
    print('done', final_mp4, round(t, 1))

if __name__ == '__main__':
    main()
