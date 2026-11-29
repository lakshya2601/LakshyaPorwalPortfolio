exec(open('make_audio.py').read().split("# ---------------- voices ----------------")[0])
import numpy as np
def line(parts, gap=.5):
    v = np.zeros(int(.5 * SR), np.float32); marks = []
    for p in parts: marks.append(round(len(v) / SR, 2)); v = np.concatenate([v, p, np.zeros(int(gap * SR), np.float32)])
    return pad(v, .4), marks
a1, m1 = line([tts('हैलो? मैं आशा… दीदी के फ़ोन से। कुछ पता चला?', 'hf_beta', .95), tts('ठीक है… मैं फ़ोन के पास ही बैठी हूँ।', 'hf_beta', .92)], .9)
print('asha_call_1', save('asha_call_1', phone(a1)), m1)
a2, m2 = line([tts('माफ़ कीजिए, बार बार फ़ोन कर रही हूँ…', 'hf_beta', .95), tts('बस उन्हें ढूंढ लीजिए। प्लीज़।', 'hf_beta', .88)], .8)
print('asha_call_2', save('asha_call_2', phone(a2)), m2)
# radio: an original little tune, then a news bulletin through a small speaker
t = np.arange(int(4.5 * SR)) / SR; tune = np.zeros_like(t)
notes = [(0, 523.3), (.35, 587.3), (.7, 659.3), (1.05, 784), (1.6, 659.3), (1.95, 587.3), (2.3, 523.3), (2.9, 440), (3.25, 523.3)]
for st, f in notes:
    m = t >= st; tt = t[m] - st; env = np.exp(-tt * 3.2)
    tune[m] += (np.sin(2 * np.pi * f * tt) + .35 * np.sin(2 * np.pi * f * 2 * tt) + .15 * np.sin(2 * np.pi * f * 3 * tt)) * env * .3
tune += np.sin(2 * np.pi * 130.8 * t) * .08 * np.exp(-((t % 1.4)) * 2)
news = [tts('रेडियो इंदौर, एक सौ एक दशमलव चार। रात का समाचार।', 'hm_omega', 1.0, -1),
        tts('शहर में लगातार नौवें दिन बारिश। खान नदी का जलस्तर ख़तरे के निशान के पास।', 'hm_omega', 1.0, -1),
        tts('पलासिया के पास ए बी रोड पर जलभराव, यातायात डायवर्ट किया गया।', 'hm_omega', 1.0, -1),
        tts('सराफ़ा चौपाटी लगातार तीसरी रात बंद रही।', 'hm_omega', 1.0, -1)]
v = np.concatenate([tune.astype(np.float32), np.zeros(int(.4 * SR), np.float32)]); marks = []
for n in news: marks.append(round(len(v) / SR, 2)); v = np.concatenate([v, n, np.zeros(int(.5 * SR), np.float32)])
v = pad(v, .5)
radio = bp(v, 250, 4500, 4); radio = np.tanh(radio / (np.abs(radio).max() + 1e-9) * 1.6) * .7 + rng.normal(0, .012, len(radio))
print('radio_news', save('radio_news', norm(radio, .8)), marks)
