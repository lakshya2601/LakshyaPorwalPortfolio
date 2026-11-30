# textures for the transistor radio: leatherette (colour + normal), speaker grille, dial scale, badge
import numpy as np, random, math
from PIL import Image, ImageDraw, ImageFilter, ImageFont
rng = np.random.default_rng(4); random.seed(4)
F = '/home/claude/det/props/fonts/'
import glob; fonts = {p.split('/')[-1]: p for p in glob.glob('/home/claude/det/fonts/*.ttf')}
def font(name, size):
    for k, p in fonts.items():
        if name.lower() in k.lower(): return ImageFont.truetype(p, size)
    return ImageFont.load_default()
def height_to_normal(h, strength=2.0):
    gy, gx = np.gradient(h.astype(np.float32))
    n = np.dstack([-gx * strength, -gy * strength, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    return Image.fromarray(((n * .5 + .5) * 255).astype(np.uint8))
# leatherette: pebbled grain (cellular) + large blotches + worn lighter patches
S = 1024
pts = rng.random((9000, 2)) * S
from scipy.spatial import cKDTree
tree = cKDTree(np.vstack([pts, pts + [S, 0], pts - [S, 0], pts + [0, S], pts - [0, S]]))
yy, xx = np.mgrid[0:S, 0:S]; d, _ = tree.query(np.dstack([xx, yy]).reshape(-1, 2), k=2)
cell = (d[:, 1] - d[:, 0]).reshape(S, S); cell = np.clip(cell / 6, 0, 1)
blot = np.array(Image.fromarray((rng.random((32, 32)) * 255).astype(np.uint8)).resize((S, S), Image.BICUBIC)) / 255
h = cell * .8 + blot * .2
col = np.dstack([np.full((S, S), 52), np.full((S, S), 24), np.full((S, S), 20)]).astype(np.float32)
col *= (.75 + .35 * cell[..., None]) * (.85 + .3 * blot[..., None])
Image.fromarray(np.clip(col, 0, 255).astype(np.uint8)).save('leather_col.png')
height_to_normal(h * 255, .06).save('leather_nrm.png')
# grille: brushed aluminium with a perforated hole grid
W, H = 1024, 768
g = Image.new('RGB', (W, H), (150, 148, 140)); a = np.array(g).astype(np.float32)
a += rng.normal(0, 9, (H, 1, 1)) ; a = np.clip(a, 0, 255).astype(np.uint8); g = Image.fromarray(a); dr = ImageDraw.Draw(g)
gh = Image.new('L', (W, H), 200); dh = ImageDraw.Draw(gh)
for j, y in enumerate(range(20, H - 10, 22)):
    for x in range(20 + (11 if j % 2 else 0), W - 10, 22):
        dr.ellipse([x - 6, y - 6, x + 6, y + 6], fill=(14, 12, 11)); dh.ellipse([x - 6, y - 6, x + 6, y + 6], fill=40)
g.save('grille_col.png'); height_to_normal(np.array(gh.filter(ImageFilter.GaussianBlur(1.5))), .05).save('grille_nrm.png')
# dial scale (behind glass)
W, H = 1024, 512
d = Image.new('RGB', (W, H), (226, 212, 172)); dr = ImageDraw.Draw(d)
for i in range(3):
    y = 110 + i * 130; dr.line([(120, y), (W - 60, y)], fill=(60, 45, 30), width=3)
    lab = ['MW', 'SW1', 'SW2'][i]; dr.text((20, y - 60), lab, font=font('courier-prime-latin-700', 34), fill=(150, 30, 25))
    vals = [['540', '600', '700', '800', '1000', '1200', '1400', '1600'], ['3', '4', '5', '6', '7', '8', '9', '10'], ['11', '12', '13', '15', '17', '19', '21', '22']][i]
    for k, v in enumerate(vals):
        x = 140 + k * (W - 220) / 7; dr.line([(x, y - 14), (x, y + 14)], fill=(60, 45, 30), width=3)
        dr.text((x, y - 50), v, font=font('courier-prime-latin-700', 30), fill=(40, 32, 25), anchor='mm')
        for m in range(1, 5):
            xx = x + m * (W - 220) / 7 / 5
            if xx < W - 80: dr.line([(xx, y - 6), (xx, y + 6)], fill=(90, 70, 50), width=2)
dr.text((W // 2, 470), 'INDORE  ·  BHOPAL  ·  DELHI  ·  CEYLON', font=font('courier-prime-latin-700', 26), fill=(110, 80, 50), anchor='mm')
a = np.array(d).astype(np.float32); a *= (0.92 + 0.08 * rng.random((H, W, 1))); Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save('dial_col.png')
# badge: gold script on dark
b = Image.new('RGB', (512, 128), (30, 22, 16)); db = ImageDraw.Draw(b)
db.text((256, 64), 'Sangeet', font=font('caveat-latin-700', 96), fill=(214, 172, 92), anchor='mm')
b.save('badge_col.png')
print('ok', len(fonts))
