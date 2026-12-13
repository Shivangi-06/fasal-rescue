"""All-features tour (about 5 min): every option under Fasal, Paisa, Sahayata and Seekho, tapped on
the real app (record/features.py against record/sample_weather_server.mjs)."""
import json
from build import Video, assemble
from frames import events
import cards as K
from story_finale import SIM, DEMO, REAL, final_card
C = K.C
ROOT = '/home/claude/fasal-rescue/demo-production'
RAW = '/home/claude/vid/raw/features'
INFO = ('Guidance, not a decision: official sources linked', '#DDE8D6', C['green'])
SAMPLE_W = ('Sample forecast: the recording machine was offline. The app uses live Open-Meteo.', '#F7E7C4', C['earth'])
SAMPLE_IMG = ('Sample image made for this demo', '#F7E7C4', C['earth'])
NOKEY = ('No AI key: the answer comes from his words, not the picture', '#ECE6FF', C['lilac'])
TYPED = ('Words inserted by automation, the way Wispr Flow inserts them', '#ECE6FF', C['lilac'])

def main():
    cfg = json.load(open(f'{ROOT}/narration/features.json'))
    v = Video('features', RAW, '/home/claude/vid/audio/features', cfg['lines'])
    E = v.E; P = events(f'{RAW}/events_padho.json')
    ph = lambda chap, title, pts=(), tags=(): K.phone_bg(chap, title, pts, tags)
    v.cards = {
        'title': K.title_card('Bolo Kisan · बोलो किसान<br>Every feature, one tap away', 'Fasal · Paisa · Sahayata · Seekho'),
        'home': ph('The home screen', 'Four sections. Tap or speak.', [('फसल · Crops',), ('पैसा · Money',), ('सहायता · Support',), ('सीखो · Learn',)], [REAL]),
        'f_rescue': ph('फसल · Fasal Bachao', 'Any place in India.', [('“Nashik mein 3 acre gehun…”',), ('Read back, then one plan.',), ('Outside the pilot: simulated local providers.',)], [TYPED, DEMO]),
        'f_weather': ph('फसल · मौसम', 'Rain and heat, next 3 days.', [('For the farmer’s own village.',)], [SAMPLE_W]),
        'f_grow': ph('फसल · फसल गाइड', '“गेहूं” is enough.', [('Season, duration, care.',)], [TYPED, INFO]),
        'f_disease': ph('फसल · फसल रोग', 'Don’t guess pesticides.', [('Safe first steps.',), ('KVK and Kisan Call Centre.',)], [INFO]),
        'f_photo': ph('फसल · फसल की फोटो', 'Show it, say it.', [('Photo + “भूरे धब्बे”.',), ('Likely causes and first steps.',)], [SAMPLE_IMG, NOKEY]),
        'f_claim': ph('फसल · बीमा क्लेम', 'Report within 72 hours.', [('Crop, cause, area by voice.',), ('Countdown + 14447 helpline.',), ('No real claim is filed.',)], [TYPED, INFO]),
        'f_insurance': ph('फसल · फसल बीमा', 'PMFBY explained.', [('Premium, cover, where to ask.',)], [INFO]),
        'paisa': ph('पैसा · Paisa', 'Money.', [('Mandi price · Fraud check · Account book',)], [REAL]),
        'p_price': ph('पैसा · मंडी भाव', '₹2,000 offered. MSP ₹2,585.', [('₹585 below the support price.',)], [TYPED, INFO]),
        'p_dhokha': ph('पैसा · धोखा जांच', '“Share your OTP”: a scam.', [('Flagged at once.',), ('1930 cyber-crime helpline.',)], [TYPED, REAL]),
        'p_khata': ph('पैसा · हिसाब किताब', 'Spoken, then totalled.', [('Earned ₹15,000 · spent ₹1,200 · saved ₹13,800',)], [TYPED, REAL]),
        'sahayata': ph('सहायता · Sahayata', 'Support.', [('Schemes · PM-Kisan · KCC · Applications · Health · Helplines',)], [REAL]),
        's_yojana': ph('सहायता · योजना मित्र', 'Which schemes may fit?', [('Two questions: land, age.',), ('No promise of approval.',)], [TYPED, INFO]),
        's_pmkisan': ph('सहायता · पीएम-किसान', '₹6,000 a year.', [('Three instalments, e-KYC, helpline.',)], [INFO]),
        's_loan': ph('सहायता · केसीसी लोन', 'Kisan Credit Card.', [('Interest, limits, documents.',)], [INFO]),
        's_arzi': ph('सहायता · अर्ज़ी लिखवाओ', 'A complaint becomes a letter.', [('To the right office.',), ('Copy, print or share.',)], [TYPED, REAL]),
        's_sehat': ph('सहायता · सेहत', 'First steps, then 108.', [('Not a doctor, and says so.',)], [TYPED, INFO]),
        's_helpline': ph('सहायता · किसान हेल्पलाइन', 'Every number in one place.', [('1800-180-1551 · 14447 · 155261',)], [INFO]),
        'seekho': ph('सीखो · Seekho', 'Learn, and play.', [('Game · Language course · Read & write',)], [REAL]),
        'k_game': ph('सीखो · खेलो और सीखो', 'Read. Listen. Tap.', [('Points, hearts, streaks.',), ('Lesson complete!',)], [REAL]),
        'k_course': ph('सीखो · अंग्रेज़ी सीखो', 'English from your own language.', [('Pictures, listening, matching pairs.',)], [REAL]),
        'k_padho': ph('सीखो · पढ़ो-लिखो', 'Any paper, read aloud.', [('Read on the phone itself.',), ('Write tab: needs the optional translation key.',)], [('Sample notice made for this demo', '#F7E7C4', C['earth'])]),
        'close': K.title_card('Four sections. Eighteen services. One voice.', 'Every service in this video ran without an AI key · Optional keys add natural voices and translation', dark=False),
        'final': final_card(),
    }
    sc = v.scene
    sc('title', 'card', 'title', cues=[('ft_open', 'start', 0.6)], pad=0.6)
    sc('home', 'phone', 'home', ['phone'], t0=E['intro'] - 0.2, t1=E['f_rescue:start'] + 0.3, cues=[('ft_open2', 'start', E['intro'] + 0.2)], pad=0.2)

    def item(name, d0=1.0, t0=None, t1=None, pad=0.6):
        a = E[f'{name}:start'] if t0 is None else t0
        sc(name, 'phone', name, ['phone'], t0=a - 0.3, t1=(E[f'{name}:end'] if t1 is None else t1), cues=[(name, 'start', a + d0)], pad=pad)

    item('f_rescue')
    item('f_weather', 0.6, pad=0.2)
    item('f_grow')
    item('f_disease', 0.6, pad=0.3)
    item('f_photo')
    item('f_claim')
    item('f_insurance')
    sc('paisa', 'phone', 'paisa', ['phone'], t0=E['paisa'] - 0.2, t1=E['p_price:start'], cues=[('ft_paisa', 'start', E['paisa'] + 0.3)], pad=0.2)
    item('p_price'); item('p_dhokha'); item('p_khata')
    sc('sahayata', 'phone', 'sahayata', ['phone'], t0=E['sahayata'] - 0.2, t1=E['s_yojana:start'], cues=[('ft_sahayata', 'start', E['sahayata'] + 0.3)], pad=0.2)
    item('s_yojana'); item('s_pmkisan', 0.6, pad=0.3); item('s_loan'); item('s_arzi'); item('s_sehat'); item('s_helpline')
    sc('seekho', 'phone', 'seekho', ['phone'], t0=E['seekho'] - 0.2, t1=E['k_game:start'], cues=[('ft_seekho', 'start', E['seekho'] + 0.3)], pad=0.2)
    item('k_game', 2.0, t0=E['k_game:start'] + 1.5, t1=E['k_game:end'])
    item('k_course', 1.0, t0=E['k_course:start'], t1=E['k_course:match'] + 7.0)
    sc('k_course2', 'phone', 'k_course', ['phone'], t0=E['k_course:finished'] - 1.0, t1=E['k_course:finished'] + 3.2)
    a = P['k_padho:start']
    sc('k_padho', 'phone', 'k_padho', ['padho'], t0=a - 0.2, t1=P['k_padho:end'], cues=[('k_padho', 'start', a + 1.0)], pad=0.4)
    sc('close', 'card', 'close', cues=[('ft_close', 'start', 0.5)], pad=0.8)
    sc('final', 'card', 'final', t1=5.0)
    tot = 0
    for s in v.scenes: d_ = s['end'] - s['start']; tot += d_; print(f"{s['id']:11s} {d_:5.1f}s  t={tot:6.1f}")
    assemble(v, f'{ROOT}/out/Bolo-Kisan-All-Features-Tour.mp4')

if __name__ == '__main__': main()
