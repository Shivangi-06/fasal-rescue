"""The 3-minute finale video: storyboard on top of the real recording (record/finale.py)."""
import json
from build import Video, assemble
import cards as K
C = K.C
ROOT = '/home/claude/fasal-rescue/demo-production'
TR = {'c_s1': 'Heavy rain tomorrow morning. My two acres of wheat stand in Kanke. I need a harvester by tomorrow.',
      'c_s2': 'Not two, it is three acres.', 'c_s3': 'Yes, that is right.', 'c_s4': 'Yes, confirm it.',
      'c_r1': 'Yes, I am coming.', 'c_m1': 'Ramu ji, Kanke, three acres of paddy, needs a harvester by tomorrow.', 'c_s6': 'Yes, send the backup.'}
SIM = ('Simulated dictation: text inserted by automation, the way Wispr Flow inserts it', '#ECE6FF', C['lilac'])
DEMO = ('Providers, prices and bookings are simulated', '#F7E7C4', C['earth'])
REAL = ('Real app, real engine', '#DDE8D6', C['green'])

def main():
    cfg = json.load(open(f'{ROOT}/narration/finale.json'))
    lines = {k: v + ([TR[k]] if k in TR else []) for k, v in cfg['lines'].items()}
    v = Video('finale', '/home/claude/vid/raw/finale', '/home/claude/vid/audio/finale', lines)
    E = v.E
    v.cards = {
        'title': K.title_card('One village. One day.<br>Three people. One voice.', 'Bolo Kisan · बोलो किसान'),
        'welcome': K.phone_bg('Bolo Kisan · the first screen', 'Silent until you choose.', [('Ten Indian languages, each in its own script.',), ('Tap 🔊 to hear a language before choosing it.',), ('No Hindi is assumed.',)], [REAL]),
        'speak': K.phone_bg('1 · Sunil speaks', 'One sentence, the way he talks.', ['Wispr Flow: speech → clean text', 'Bolo Kisan: text → crop, land, village, machine, deadline', 'Read back before anything happens'], [SIM, REAL]),
        'correct': K.phone_bg('2 · A correction, by voice', 'दो नहीं, तीन एकड़', [('Only the land changes: 2 → 3 acres.',), ('Nothing retyped, no form.',)], [SIM]),
        'plan': K.phone_bg('3 · Deadline-aware matching', 'Who can beat the rain?', ['Can they finish before the deadline?', 'Are they available now?', 'Who arrives first?', 'Only then: who is cheapest?'], [DEMO]),
        'book': K.split_bg('4 · Booked, and the owner answers by voice', ('Sunil', 'farmer, Kanke'), ('Ramesh Mahto', 'Seva Saathi, harvester owner'), [DEMO]),
        'mitra': K.desk_bg('5 · Kisan Mitra: one helper, many families', 'localhost:3000/?role=mitra', [DEMO]),
        'recover': K.split_bg('6 · Cancellation and recovery', ('Sunil', 'gets a backup, decides'), ('Ramesh Mahto', 'machine broke, cancels'), [DEMO]),
        'evid': K.title_card('Real engine. Honest limits.', '145 automated server tests · 54 simulated voice-routing checks (not audible verification)<br>3 connected roles · 10 core languages · own language engine<br>Deadline-aware matching · no double booking · cancellation recovery · no paid AI needed', dark=False),
        'close': K.title_card('Fasal Rescue → connected helpers → Bolo Kisan', 'Farmers · machine owners · village helpers, on one engine'),
        'final': final_card(),
    }
    v.scene('title', 'card', 'title', t1=3.0)
    st = v.fr('story').ts[0]
    v.scene('story', 'full', cams=['story'], t0=st, t1=st + 17.0, cues=[('n_open', 'start', st + 0.5)], pad=0.5)
    w = E['welcome']
    v.scene('welcome', 'phone', 'welcome', ['welcome'], t0=w, t1=E['welcome_end'] - 0.3, cues=[('n_begin', 'start', w + 0.4)], pad=0.5)
    v.scene('speak', 'phone', 'speak', ['sunil'], t0=E['home'] + 2.5, t1=E['s2_correct'] - 0.5,
            cues=[('c_s1', 'end', E['s1_dictate'] - 0.15), ('n_s1', 'start', E['s1_dictate'] + 2.2)])
    v.scene('correct', 'phone', 'correct', ['sunil'], t0=E['s2_correct'] - 2.2, t1=E['s2_correct'] + 4.2,
            cues=[('c_s2', 'end', E['s2_correct'] - 0.1), ('n_s2', 'start', E['s2_correct'] + 2.4)], pad=0.5)
    v.scene('plan', 'phone', 'plan', ['sunil'], t0=E['s3_yes'] - 1.5, t1=E['s4_confirm'] - 0.4,
            cues=[('c_s3', 'end', E['s3_yes'] - 0.1), ('n_s3', 'start', E['s3_yes'] + 3.0)])
    v.scene('book', 'split', 'book', ['sunil', 'ramesh'], t0=E['s4_confirm'] - 2.0, t1=E['f_accepted'] + 1.5,
            cues=[('c_s4', 'end', E['s4_confirm'] - 0.1), ('c_r1', 'end', E['r_accept'] - 0.1), ('n_s4', 'start', E['r_accept'] + 1.2)])
    v.scene('mitra', 'desk', 'mitra', ['meena'], t0=E['m_dictate'] - 4.1, t1=E['m_booked'] + 3.0,
            cues=[('c_m1', 'end', E['m_dictate'] - 0.1), ('n_m1', 'start', E['m_split'] + 0.6)], pad=0.4)
    v.scene('recover', 'split', 'recover', ['sunil', 'ramesh'], t0=E['r_cancel'] - 0.8, t1=E['f_backup_booked'] + 1.0,
            cues=[('c_s6', 'end', E['s6_yes'] - 0.1), ('n_rec', 'start', E['s6_yes'] + 1.0)])
    v.scene('evid', 'card', 'evid', cues=[('n_evid', 'start', 0.4)], pad=0.6)
    v.scene('close', 'card', 'close', cues=[('n_close', 'start', 0.4)], pad=0.5)
    v.scene('final', 'card', 'final', t1=4.6)
    for s in v.scenes: print(f"{s['id']:8s} {s['end'] - s['start']:5.1f}s")
    print('total', round(sum(s['end'] - s['start'] for s in v.scenes), 1))
    assemble(v, f'{ROOT}/out/Bolo-Kisan-Finale-Demo.mp4')

def final_card():
    gh = 'https://github.com/Shivangi-06/fasal-rescue'
    return (f"{K.HEAD}<body style='background:{C['green']};color:{C['ivory']}'>"
            f"<div style='position:absolute;left:150px;top:150px;width:1250px'>"
            f"<h1 style='color:{C['ivory']};font-size:96px;white-space:nowrap'>Bolo Kisan <span style='color:{C['gold']}'>|</span> बोलो किसान</h1>"
            f"<p style='font-size:48px;margin-top:26px'>अपनी भाषा। अपनी आवाज़। अपना समाधान।</p>"
            f"<p style='font-size:40px;margin-top:14px;color:{C['sage']}'>One voice. A stronger village.</p>"
            f"<p style='font-size:30px;margin-top:56px'>Built with <b style='color:#CBB8FF'>Wispr Flow</b> · India Runs on Voice · #BuildForBharat</p>"
            f"<p style='font-size:30px;margin-top:10px;opacity:.85'>Shivangi Kumari</p>"
            f"<p style='font-size:19px;margin-top:60px;opacity:.6;line-height:1.5'>Sunil, Ramesh and Meena are fictional. Providers, prices and bookings are simulated. Dictation in this video is simulated (inserted by automation).<br>All voices in this video are AI-generated (Kokoro, open model); in the app, replies use the device's voice or the optional Sarvam voice.</p></div>"
            f"<div style='position:absolute;right:150px;top:300px;text-align:center'><img src='{K.qr(gh)}' style='width:300px;height:300px;border-radius:16px'>"
            f"<p style='font-size:24px;margin-top:16px'>Source code</p><p style='font-size:20px;opacity:.75'>github.com/Shivangi-06/fasal-rescue</p>"
            f"<p style='font-size:18px;opacity:.6;margin-top:18px;width:300px'>No public demo URL: runs locally with npm start or Docker</p></div></body>")

if __name__ == '__main__': main()
