"""All-features tour, 3-minute cut: the same recording as story_features.py, each option trimmed to
the moment its answer appears, with shorter narration (narration/features3.json)."""
import json
from build import Video, assemble
from frames import events
from story_features import ROOT, RAW, INFO, SAMPLE_W, SAMPLE_IMG, NOKEY, TYPED
from story_finale import DEMO, REAL, final_card
import cards as K
C = K.C

def main():
    cfg = json.load(open(f'{ROOT}/narration/features3.json'))
    v = Video('features3', RAW, '/home/claude/vid/audio/features3', cfg['lines'])
    E = v.E; P = events(f'{RAW}/events_padho.json')
    ph = lambda chap, title, pts=(), tags=(): K.phone_bg(chap, title, pts, tags)
    v.cards = {
        'title': K.title_card('Bolo Kisan · बोलो किसान<br>Every feature in 3 minutes', 'Fasal · Paisa · Sahayata · Seekho'),
        'home': ph('The home screen', 'Four sections. Tap or speak.', [('फसल · Crops',), ('पैसा · Money',), ('सहायता · Support',), ('सीखो · Learn',)], [REAL]),
        'f_rescue': ph('फसल · फसल बचाओ', 'Any place in India.', [('“Nashik mein 3 acre gehun…”',), ('Read back, then one plan.',)], [TYPED, DEMO]),
        'f_weather': ph('फसल · मौसम', 'Rain and heat, next 3 days.', [], [SAMPLE_W]),
        'f_grow': ph('फसल · फसल गाइड', '“गेहूं” is enough.', [], [TYPED, INFO]),
        'f_disease': ph('फसल · फसल रोग', 'Don’t guess pesticides.', [], [INFO]),
        'f_photo': ph('फसल · फसल की फोटो', 'Show it, say it.', [], [SAMPLE_IMG, NOKEY]),
        'f_claim': ph('फसल · बीमा क्लेम', 'Report within 72 hours.', [('No real claim is filed.',)], [TYPED, INFO]),
        'f_insurance': ph('फसल · फसल बीमा', 'PMFBY explained.', [], [INFO]),
        'p_price': ph('पैसा · मंडी भाव', '₹2,000 offered. MSP ₹2,585.', [], [TYPED, INFO]),
        'p_dhokha': ph('पैसा · धोखा जांच', '“Share your OTP”: a scam.', [('1930 cyber-crime helpline.',)], [TYPED, REAL]),
        'p_khata': ph('पैसा · हिसाब किताब', 'Spoken, then totalled.', [], [TYPED, REAL]),
        's_yojana': ph('सहायता · योजना मित्र', 'Which schemes may fit?', [('No promise of approval.',)], [TYPED, INFO]),
        's_pmkisan': ph('सहायता · पीएम-किसान', '₹6,000 a year.', [], [INFO]),
        's_loan': ph('सहायता · केसीसी लोन', 'Kisan Credit Card.', [], [INFO]),
        's_arzi': ph('सहायता · अर्ज़ी लिखवाओ', 'A complaint becomes a letter.', [], [TYPED, REAL]),
        's_sehat': ph('सहायता · सेहत', 'First steps, then 108.', [], [TYPED, INFO]),
        's_helpline': ph('सहायता · किसान हेल्पलाइन', 'Every number in one place.', [], [INFO]),
        'k_game': ph('सीखो · खेलो और सीखो', 'Read. Listen. Tap.', [('Points, hearts, streaks.',)], [REAL]),
        'k_course': ph('सीखो · अंग्रेज़ी सीखो', 'English from your own language.', [], [REAL]),
        'k_padho': ph('सीखो · पढ़ो-लिखो', 'Any paper, read aloud.', [], [('Sample notice made for this demo', '#F7E7C4', C['earth'])]),
        'close': K.title_card('Four sections. Eighteen services. One voice.', 'Every service in this video ran without an AI key · Optional keys add natural voices and translation', dark=False),
        'final': final_card(),
    }
    sc = v.scene
    def cut(name, t0, t1, d0=0.4, cam='phone', bg=None, pad=0.5):
        sc(name, 'phone', bg or name, [cam], t0=t0, t1=t1 + 1.5, cues=[(name, 'start', t0 + d0)], pad=pad)

    sc('title', 'card', 'title', cues=[('ft_open', 'start', 0.4)], pad=0.4)
    cut('ft_open2', E['intro'] + 0.5, E['intro:pillars'] + 1.0, bg='home')
    cut('f_rescue', E['f_rescue:yes'] - 0.8, E['f_rescue:plan'] + 2.5)
    s = E['f_weather:start']; cut('f_weather', s + 1.2, s + 7.5)
    cut('f_grow', E['f_grow:say'] - 0.5, E['f_grow:say'] + 5.0)
    s = E['f_disease:start']; cut('f_disease', s + 1.2, s + 6.5)
    cut('f_photo', E['f_photo:picked'] - 0.4, E['f_photo:sent'] + 5.0)
    cut('f_claim', E['f_claim:say3'] - 0.5, E['f_claim:say3'] + 5.0)
    s = E['f_insurance:start']; cut('f_insurance', s + 1.2, s + 5.5)
    cut('p_price', E['p_price:say'] - 0.4, E['p_price:say'] + 6.5)
    cut('p_dhokha', E['p_dhokha:say'] - 0.4, E['p_dhokha:say'] + 5.5)
    cut('p_khata', E['p_khata:say2'] - 0.4, E['p_khata:say2'] + 5.0)
    cut('s_yojana', E['s_yojana:say1'] - 0.4, E['s_yojana:say1'] + 5.0)
    s = E['s_pmkisan:start']; cut('s_pmkisan', s + 1.2, s + 5.5)
    s = E['s_loan:start']; cut('s_loan', s + 1.2, s + 5.5)
    cut('s_arzi', E['s_arzi:say2'] - 0.4, E['s_arzi:say2'] + 5.0)
    cut('s_sehat', E['s_sehat:say'] - 0.4, E['s_sehat:say'] + 5.0)
    s = E['s_helpline:start']; cut('s_helpline', s + 1.2, s + 5.5)
    cut('k_game', E['k_game:q0'] - 0.6, E['k_game:a2'] + 3.2, d0=0.6)
    cut('k_course', E['k_course:match'] - 0.8, E['k_course:match'] + 4.0)
    sc('k_course2', 'phone', 'k_course', ['phone'], t0=E['k_course:finished'] - 0.5, t1=E['k_course:finished'] + 2.5)
    cut('k_padho', P['k_padho:picked'] - 1.0, P['k_padho:read'] + 5.5, cam='padho')
    sc('close', 'card', 'close', cues=[('ft_close', 'start', 0.4)], pad=0.6)
    sc('final', 'card', 'final', t1=4.0)
    tot = 0
    for s_ in v.scenes: d_ = s_['end'] - s_['start']; tot += d_; print(f"{s_['id']:11s} {d_:5.1f}s  t={tot:6.1f}")
    assemble(v, f'{ROOT}/out/Bolo-Kisan-All-Features-3min.mp4')

if __name__ == '__main__': main()
