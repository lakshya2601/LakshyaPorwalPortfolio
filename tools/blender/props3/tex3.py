import numpy as np, random, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter
rng = np.random.default_rng(7); random.seed(7)
FD = '/home/claude/det/fonts/'
def F(n, s): return ImageFont.truetype(FD + n, s)
SANS = 'noto-sans-devanagari-latin-400-normal.ttf'; SANSB = 'noto-sans-devanagari-latin-700-normal.ttf'
def nrm(h, k):
    gy, gx = np.gradient(h.astype(np.float32)); n = np.dstack([-gx * k, -gy * k, np.ones_like(gx)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    return Image.fromarray(((n * .5 + .5) * 255).astype(np.uint8))
# ---- Asha's phone screen, matching the timeline
W, H = 1080, 2340; s = Image.new('RGB', (W, H), (14, 15, 18)); d = ImageDraw.Draw(s)
d.text((60, 40), '3:12', font=F(SANSB, 44), fill=(235, 235, 240)); d.text((W - 60, 40), '31%', font=F(SANS, 40), fill=(220, 220, 225), anchor='ra')
d.text((60, 200), 'Call recordings', font=F(SANSB, 70), fill=(240, 240, 245))
d.rounded_rectangle([40, 330, W - 40, 980], 40, fill=(30, 32, 38))
d.ellipse([90, 390, 190, 490], fill=(90, 50, 50)); d.text((140, 440), '?', font=F(SANSB, 60), fill=(240, 220, 220), anchor='mm')
d.text((230, 395), 'Unknown number', font=F(SANSB, 52), fill=(240, 240, 245)); d.text((230, 465), 'Incoming · Today, 2:15 AM', font=F(SANS, 38), fill=(150, 152, 160))
for i in range(60):
    x = 100 + i * 15; h = 20 + abs(math.sin(i * .41)) * 90 + (i * 37 % 25); c = (240, 165, 60) if i < 14 else (110, 112, 120)
    d.rectangle([x, 690 - h / 2, x + 7, 690 + h / 2], fill=c)
d.text((100, 790), '0:03', font=F(SANS, 34), fill=(150, 152, 160)); d.text((W - 100, 790), '0:14', font=F(SANS, 34), fill=(150, 152, 160), anchor='ra')
d.ellipse([W // 2 - 70, 830, W // 2 + 70, 970], fill=(240, 165, 60)); d.polygon([(W // 2 - 22, 860), (W // 2 - 22, 940), (W // 2 + 38, 900)], fill=(20, 20, 20))
rows = [('Rakesh', 'Outgoing · Today, 12:10 AM · No answer'), ('Rakesh', 'Outgoing · Today, 12:24 AM · No answer'), ('Didi', 'Outgoing · Today, 1:05 AM · 2:31'), ('Rakesh', 'Incoming · Yesterday, 7:02 PM · 4:12')]
for i, (n, t) in enumerate(rows):
    y = 1060 + i * 160; d.ellipse([60, y, 150, y + 90], fill=(52, 55, 64)); d.text((190, y + 2), n, font=F(SANSB, 46), fill=(235, 235, 240)); d.text((190, y + 58), t, font=F(SANS, 34), fill=(150, 152, 160))
d.rounded_rectangle([W // 2 - 120, H - 50, W // 2 + 120, H - 38], 6, fill=(200, 200, 205))
# fingerprint smudges (separate roughness-ish overlay baked into colour very faintly)
s.save('screen.png')
# ---- kulhad terracotta: throwing rings + mottling + soot speckles; normal from rings
S = 1024
yy = np.linspace(0, 1, S)[:, None]; xx = np.linspace(0, 1, S)[None, :]
rings = np.sin(yy * 2 * math.pi * 38 + np.sin(xx * 2 * math.pi * 3) * .6) * .5 + .5
mott = np.array(Image.fromarray((rng.random((24, 24)) * 255).astype(np.uint8)).resize((S, S), Image.BICUBIC)) / 255
fine = rng.random((S, S))
base = np.array([150, 74, 46], np.float32)
col = base[None, None, :] * (.8 + .18 * mott[..., None] + .025 * rings[..., None] + .1 * fine[..., None])
soot = (rng.random((S, S)) < .0025); col[soot] *= .45
# darker wet band near the rim (top of UV) where chai has soaked in
wet = np.clip((yy - .82) / .12, 0, 1); col *= (1 - .28 * wet[..., None])
Image.fromarray(np.clip(col, 0, 255).astype(np.uint8)).save('kulhad_col.png')
nrm(rings * 18 + fine * 30, .05).save('kulhad_nrm.png')
# chai surface: milky with a thin skin (malai)
c = Image.new('RGB', (512, 512), (152, 98, 58)); a = np.array(c).astype(np.float32)
sk = np.array(Image.fromarray((rng.random((16, 16)) * 255).astype(np.uint8)).resize((512, 512), Image.BICUBIC)) / 255
a *= (.9 + .2 * sk[..., None]); Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save('chai_col.png')
# ---- watch strap: brown leather with edge stitching + holes
W2, H2 = 256, 1024; st = Image.new('RGB', (W2, H2), (78, 44, 24)); a = np.array(st).astype(np.float32)
a *= (.85 + .25 * rng.random((H2, 1, 1))) * (.9 + .15 * rng.random((H2, W2, 1))); st = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(st)
for y in range(10, H2, 22):
    for x in (22, W2 - 22): d.line([(x, y), (x, y + 12)], fill=(205, 185, 150), width=4)
for y in range(140, 520, 70): d.ellipse([W2 // 2 - 12, y - 12, W2 // 2 + 12, y + 12], fill=(25, 14, 8))
d.rectangle([0, 0, W2, 6], fill=(40, 22, 12)); st.save('strap_col.png')
print('ok')
