"""The complete walkthrough (7-9 min): every implemented feature, recorded on the real app."""
import json
from build import Video, assemble
from frames import events
import cards as K
from story_finale import TR, SIM, DEMO, REAL, final_card
C = K.C
ROOT = '/home/claude/fasal-rescue/demo-production'
FIN = '/home/claude/vid/raw/finale'
TRW = dict(TR, c_hing='Umm, heavy rain tomorrow morning, my two acres, no no, three acres of wheat, need a harvester and four labourers too, in Kanke.')
ILL = ('Illustration of Wispr Flow cleanup', '#ECE6FF', C['lilac'])
INFO = ('Guidance, not a decision: official sources linked', '#DDE8D6', C['green'])

def main():
    cfg = json.load(open(f'{ROOT}/narration/walkthrough.json'))
    lines = {k: v + ([TRW[k]] if k in TRW else []) for k, v in cfg['lines'].items()}
    v = Video('walk', '/home/claude/vid/raw/walk', '/home/claude/vid/audio/walk', lines)
    E, F = v.E, events(f'{FIN}/events.json')
    ph = lambda chap, title, pts=(), tags=(): K.phone_bg(chap, title, pts, tags)
    v.cards = {
        'title': K.title_card('Bolo Kisan · बोलो किसान<br>The complete walkthrough', 'One village. One day. Three people. One voice.'),
        'onboard': ph('First-time experience', 'Silent until you choose.', [('Ten languages, each in its own script; tap 🔊 to listen.',), ('Three roles: farmer, Seva Saathi, Kisan Mitra.',), ('Name and village only: no password, no phone number.',)], [REAL]),
        'desk': K.desk_bg('A real desktop layout', 'localhost:3000', [REAL]),
        'wispr': wispr_card(),
        'rescue': ph('Fasal Rescue', 'Many needs, one sentence.', [('Harvester + 4 labourers, read back first.',), ('One plan: arrival, finish time, reasons, cost.',), ('Booked only after "हां, कन्फर्म कर दो".',)], [SIM, DEMO]),
        'rank': ph('How a provider is chosen', 'Cheapest is not best.', ['Can they finish before the deadline?', 'Are they available now?', 'Who arrives first?', 'Only then: who is cheapest?'], [DEMO]),
        'vcancel': ph('Voice cancellation', 'बुकिंग रद्द करो', [('Asked once, then every provider is released.',)], [SIM]),
        'seva': K.split_bg('Seva Saathi: the provider answers by voice', ('Sunil', 'farmer'), ('Ramesh Mahto', 'Seva Saathi'), [DEMO]),
        'nodouble': K.desk_bg('No double booking: re-checked at "yes"', 'localhost:3000/?role=mitra', [DEMO]),
        'recover': K.split_bg('Intelligent recovery', ('Sunil', 'gets a backup, decides'), ('Ramesh Mahto', 'cancels after accepting'), [DEMO]),
        'mitra': K.desk_bg('Kisan Mitra: several farmers in one dictation', 'localhost:3000/?role=mitra', [DEMO]),
        'yojana': ph('Yojana Mitra · schemes', 'Which schemes may fit?', [('At most two short questions.',), ('Documents and where to apply.',), ('No promise of eligibility or approval.',)], [INFO]),
        'fraud': ph('Fraud protection', '“Share your OTP”: a scam.', [('Flagged at once, explained simply.',), ('1930 cyber-crime helpline.',)], [REAL]),
        'msp': ph('Mandi price vs MSP', '₹2,000 offered. MSP ₹2,585.', [('Official MSP, Rabi 2026-27.',), ('Market prices are not live: e-NAM / Agmarknet.',)], [INFO]),
        'camera': ph('Camera assistant', 'Read a message from a photo.', [('Text read on the phone itself.',), ('Checked for fraud.',)], [('Sample message made for this demo', '#F7E7C4', C['earth'])]),
        'claim': ph('Crop insurance (PMFBY)', 'Report within 72 hours.', [('Crop, date, area gathered by voice.',), ('A claim letter to print or share.',), ('No real claim is filed.',)], [INFO]),
        'arzi': ph('Application writer', 'A complaint becomes a letter.', [('Addressed to the right office.',), ('Copy, print, share, or edit by voice.',)], [SIM]),
        'khata': ph('Account book', 'Spoken, then totalled.', [('Income ₹15,000 · spent ₹1,200 · saved ₹13,800',)], [SIM]),
        'sehat': ph('Health and safety', 'First steps, then 108 / 112.', [('Pesticide poisoning: safe first aid.',), ('Not a doctor, and says so.',)], [INFO]),
        'crop': ph('Crop guidance', 'Yellow wheat leaves?', [('Likely causes and first steps.',), ('KVK and Kisan Call Centre 1800-180-1551.',)], [INFO]),
        'kcc': ph('Kisan Credit Card', 'Cheap farm credit, explained.', [('Interest, limits, documents, where to go.',)], [INFO]),
        'learn': ph('Play and learn', 'Lessons, XP, hearts, streaks.', [('Fraud, insurance, spraying safety, PM-Kisan.',), ('Language course: pictures, listening, matching.',)], [REAL]),
        'lang': ph('Ten languages, layered speech', 'বাংলা, தமிழ், हिन्दी…', ['Bundled clips for fixed sentences', "The device's own voice", 'Optional Sarvam voice (server key)', 'Otherwise a clear note: never another language'], [REAL]),
        'profile': ph('Profile', 'Your data, your choice.', [('Role switching, guide, tour.',), ('Delete my data: removed from the server.',)], [REAL]),
        'pages': K.desk_bg('Impact, QR and story pages', 'localhost:3000/impact', [('Counts include demo and test conversations', '#F7E7C4', C['earth'])]),
        'evid': K.title_card('Real engine. Honest limits.', '145 automated server tests · 54 simulated voice-routing checks (not audible verification)<br>3 connected roles · 10 core languages · own language engine · no paid AI for the core rescue<br>Optional: Sarvam voice · AI translation · Wispr Flow API key', dark=False),
        'close': K.title_card('Fasal Rescue → connected helpers → Bolo Kisan', 'Farmers · machine owners · village helpers, on one engine'),
        'final': final_card(),
    }
    sc = v.scene
    sc('title', 'card', 'title', t1=3.5)
    st = v.fr(f'{FIN}/story').ts[0]
    sc('story', 'full', cams=[f'{FIN}/story'], t0=st, t1=st + 17.0, cues=[('n_open', 'start', st + 0.5)], pad=0.5)
    o = E['onboard:start']
    sc('onboard', 'phone', 'onboard', ['onboard'], t0=o + 0.3, t1=E['onboard:end'], cues=[('n_w_onboard', 'start', o + 1.0)])
    d = v.fr('desk_home').ts[0]
    sc('desk', 'desk', 'desk', ['desk_home'], t0=d, t1=d + 5, cues=[('n_w_desk', 'start', d + 0.4)])
    sc('wispr', 'card', 'wispr', cues=[('c_hing', 'start', 0.6), ('n_w_wispr', 'start', 0.6 + 9.6)])
    h = E['hinglish:insert']
    sc('rescue', 'phone', 'rescue', ['sunil'], t0=h - 0.8, t1=E['hinglish:plan'] + 1, cues=[('n_w_rescue', 'start', h + 2.4)])
    sc('rank', 'phone', 'rank', ['sunil'], t0=E['hinglish:plan'] + 1, t1=E['hinglish:cancel_ask'] - 0.5, cues=[('n_w_rank', 'start', E['hinglish:plan'] + 1.3)])
    sc('vcancel', 'phone', 'vcancel', ['sunil'], t0=E['hinglish:cancel_ask'] - 0.3, t1=E['hinglish:cancelled'] + 4.5, cues=[('n_w_vcancel', 'start', E['hinglish:cancel_ask'] + 2.0)], pad=0.4)
    sc('seva', 'split', 'seva', [f'{FIN}/sunil', f'{FIN}/ramesh'], t0=F['s4_confirm'] - 2.0, t1=F['f_accepted'] + 1.5,
       cues=[('c_s4', 'end', F['s4_confirm'] - 0.1), ('c_r1', 'end', F['r_accept'] - 0.1), ('n_w_seva', 'start', F['r_accept'] + 0.6)])
    sc('nodouble', 'desk', 'nodouble', [f'{FIN}/meena'], t0=F['m_dictate'] - 4.1, t1=F['m_booked'] + 3.0,
       cues=[('c_m1', 'end', F['m_dictate'] - 0.1), ('n_w_nodouble', 'start', F['m_split'] + 0.4)], pad=0.4)
    sc('recover', 'split', 'recover', [f'{FIN}/sunil', f'{FIN}/ramesh'], t0=F['r_cancel'] - 0.8, t1=F['f_backup_booked'] + 1.0,
       cues=[('c_s6', 'end', F['s6_yes'] - 0.1), ('n_rec', 'start', F['s6_yes'] + 1.0)])
    m = E['mitra:dictate']
    sc('mitra', 'desk', 'mitra', ['mitra'], t0=m - 0.5, t1=E['mitra:booked'] + 4.5, cues=[('n_w_mitra', 'start', m + 0.8)], pad=0.5)
    def sec(name, key, a, b, d0=2.2):
        b2 = b.replace(':end', ':done') if b.replace(':end', ':done') in E else b
        sc(name, 'phone', name, ['sunil'], t0=E[a] - 0.4, t1=E[b2] + 1.0, cues=[(key, 'start', E[a] + d0)], pad=0.5)
    sec('yojana', 'n_w_yojana', 'yojana:say0', 'yojana_detail:end')
    sec('fraud', 'n_w_fraud', 'fraud:say0', 'fraud:end')
    sec('msp', 'n_w_msp', 'msp:say0', 'msp:end')
    sec('camera', 'n_w_camera', 'camera:open', 'camera:done', 3.0)
    sec('claim', 'n_w_claim', 'claim:say0', 'claim:end', 3.0)
    sec('arzi', 'n_w_arzi', 'arzi:say0', 'arzi:end', 3.0)
    sec('khata', 'n_w_khata', 'khata:say0', 'khata:end')
    sec('sehat', 'n_w_sehat', 'sehat:say0', 'sehat:end')
    sec('crop', 'n_w_crop', 'crop:say0', 'crop:end')
    sec('kcc', 'n_w_kcc', 'kcc:say0', 'kcc:end')
    sc('learn', 'phone', 'learn', ['sunil'], t0=E['seekho:say0'] - 0.4, t1=E['seekho:say1'] + 4.0, cues=[('n_w_learn', 'start', E['seekho:say0'] + 1.0)], pad=0.2)
    sc('learn2', 'phone', 'learn', ['sunil'], t0=E['course:wrong'] - 2.5, t1=E['course:wrong'] + 2.5)
    sc('learn3', 'phone', 'learn', ['sunil'], t0=E['course:finished'] - 0.8, t1=E['course:finished'] + 3.2)
    sc('lang', 'phone', 'lang', ['sunil'], t0=E['lang:start'] + 0.5, t1=E['lang:voice'] + 3.4, cues=[('n_w_lang', 'start', E['lang:bn'] + 0.5)], pad=0.5)
    sc('profile', 'phone', 'profile', ['sunil'], t0=E['lang:profile_more'] - 0.3, t1=E['lang:end'], cues=[('n_w_profile', 'start', E['lang:profile_more'] + 0.2)], pad=0.4)
    sc('pages', 'desk', 'pages', ['page_story'], t0=E['pages:story'], t1=E['pages:end'], cues=[('n_w_pages', 'start', E['pages:story'] + 0.5)], pad=0.4)
    sc('evid', 'card', 'evid', cues=[('n_w_evid', 'start', 0.5)], pad=0.8)
    sc('close', 'card', 'close', cues=[('n_close', 'start', 0.4)], pad=0.5)
    sc('final', 'card', 'final', t1=5.0)
    tot = 0
    for s in v.scenes: d_ = s['end'] - s['start']; tot += d_; print(f"{s['id']:9s} {d_:5.1f}s  t={tot:6.1f}")
    assemble(v, f'{ROOT}/out/Bolo-Kisan-Complete-Walkthrough.mp4')

def wispr_card():
    return (f"{K.HEAD}<body style='background:{C['ivory']}'><div style='position:absolute;left:150px;top:110px;width:1620px'>"
            f"<div class='chap'>The Wispr Flow experience</div><h1 style='margin-top:12px'>Speech → clean text → action</h1>"
            f"<div style='display:grid;grid-template-columns:1fr 1fr 1fr;gap:34px;margin-top:56px'>"
            f"<div style='background:#fff;border-radius:28px;padding:34px;font-size:30px;line-height:1.4'><div class='chap'>1 · How Sunil talks</div><p style='margin-top:14px'>“Umm, kal subah baarish hone wali hai, mere do acre, <s>nahi nahi</s>, teen acre gehun hain, harvester chahiye aur chaar mazdoor bhi, Kanke mein.”</p></div>"
            f"<div style='background:#ECE6FF;border-radius:28px;padding:34px;font-size:30px;line-height:1.4;color:#3b2a8f'><div class='chap' style='color:{C['lilac']}'>2 · Wispr Flow (speech → text)</div><p style='margin-top:14px'>“Kal subah baarish hone wali hai, mere teen acre gehun hain, harvester chahiye aur chaar mazdoor bhi, Kanke mein.”</p></div>"
            f"<div style='background:{C['green']};color:{C['ivory']};border-radius:28px;padding:34px;font-size:30px;line-height:1.55'><div class='chap' style='color:{C['gold']}'>3 · Bolo Kisan (text → action)</div>"
            f"<p style='margin-top:14px'>Crop: wheat<br>Land: 3 acres<br>Village: Kanke<br>Deadline: tomorrow (rain)<br>Need: harvester + 4 labourers</p></div></div>"
            f"<p style='margin-top:40px'><span class='tag' style='background:#ECE6FF;color:{C['lilac']}'>Step 2 is an illustration: in this video the clean text is inserted by automation</span></p></div></body>")

if __name__ == '__main__': main()
