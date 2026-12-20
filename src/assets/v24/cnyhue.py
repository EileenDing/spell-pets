# The fur colour of each Lunar New Year picture, read around the eyes (the face shows in every look), so a colour skin
# recolours the pet's own fur in that picture. Writes FIT_META.hue['<kind>-<look>'] when the face is clearly coloured.
import json, numpy as np
from PIL import Image
from scipy import ndimage as nd
S9 = '../../sprdata9.js'; s9 = open(S9).read(); meta = json.loads(s9[s9.index('{'):s9.rindex('}') + 1]); meta.setdefault('hue', {}); meta.setdefault('lmax', {})
KINDS = 'dragon dinosaur dog cat turtle rabbit pig rat monkey trex snake parrot owl capybara frog octopus'.split()
LOOKS = ['general', 'official', 'emperor']
def hsl(A):
    r, g, b = A[..., 0] / 255, A[..., 1] / 255, A[..., 2] / 255
    mx, mn = np.maximum(np.maximum(r, g), b), np.minimum(np.minimum(r, g), b); l = (mx + mn) / 2; d = mx - mn
    s = np.where(d == 0, 0, d / (1 - np.abs(2 * l - 1) + 1e-9))
    h = np.where(d == 0, 0, np.where(mx == r, ((g - b) / (d + 1e-9)) % 6, np.where(mx == g, (b - r) / (d + 1e-9) + 2, (r - g) / (d + 1e-9) + 4))) * 60
    return h, l, s
def eyes(A):
    h, w = A.shape[:2]; dk = (A[..., :3].sum(2) < 170) & (A[..., 3] > 128)
    core = nd.binary_opening(dk, structure=np.ones((3, 3))); lb, n = nd.label(core); c = []
    for i, o in enumerate(nd.find_objects(lb)):
        hh = o[0].stop - o[0].start; ww = o[1].stop - o[1].start; cy = (o[0].start + o[0].stop) / 2; cx = (o[1].start + o[1].stop) / 2
        if 3 <= hh <= 30 and 3 <= ww <= 30 and max(hh, ww) <= 1.8 * min(hh, ww) and cy < h * 0.62:
            ring = nd.binary_dilation(lb == i + 1, iterations=3) & ~nd.binary_dilation(lb == i + 1, iterations=1)
            if (A[..., 3][ring] > 128).mean() > 0.9: c.append((cy, cx, (lb[o] == i + 1).sum()))
    best = None
    for a in range(len(c)):
        for b in range(a + 1, len(c)):
            p, q = c[a], c[b]; d = abs(p[1] - q[1])
            if abs(p[0] - q[0]) <= 6 and w * 0.12 < d < w * 0.6 and abs(p[2] - q[2]) <= max(p[2], q[2]) * 0.6:
                sc = -abs(p[0] - q[0]) - abs(p[2] - q[2]) * 0.1 + min(p[2], q[2]) * 0.05
                if best is None or sc > best[0]: best = (sc, p, q)
    return best
BARE = {'dragon': 102, 'dinosaur': 85, 'dog': 29, 'cat': 34, 'turtle': 69, 'rabbit': 42, 'pig': 18, 'rat': 36, 'monkey': 30, 'trex': 145,
        'snake': 277, 'parrot': 9, 'owl': 29, 'capybara': 33, 'frog': 68, 'octopus': 16}   # the plain pictures' fur hue (xmaskeep.py prints it)
for k in KINDS:
    at = Image.open(f'../../../fit/{k}.webp').convert('RGBA')
    for n in LOOKS:
        w, hh, cx, x, y = meta['img'][f'{k}-{n}']; A = np.array(at.crop((x, y, x + w, y + hh))).astype(float)
        e = eyes(A); key = f'{k}-{n}'
        if not e: print(key, 'no eyes'); continue
        p, q = e[1], e[2]; cy = (p[0] + q[0]) / 2; x0, x1 = sorted([p[1], q[1]]); d = x1 - x0
        sub = A[int(max(0, cy - d * 0.35)):int(cy + d * 0.1), int(max(0, x0 - d * 0.45)):int(x1 + d * 0.45)]
        h, l, s = hsl(sub); m = (sub[..., 3] > 200) & (s > 0.15) & (l > 0.3) & (l < 0.9)
        if m.sum() < 30: print(key, 'pale face', int(m.sum())); continue
        bins = np.bincount((h[m] // 10).astype(int) % 36, minlength=36); top = bins.argmax() * 10 + 5
        hs = h[m]; dd = (hs - top + 180) % 360 - 180; near = hs[np.abs(dd) <= 15]
        hue = float((top + np.mean(((near - top + 180) % 360) - 180)) % 360); share = len(near) / m.sum()
        print(key, 'hue', round(hue), 'share', round(share, 2), 'px', int(m.sum()))
        dh = abs((hue - BARE[k] + 180) % 360 - 180)            # far from the plain pet's fur: the eyes' surroundings were a hat or antlers
        fl = np.median(l[m][np.abs((h[m] - hue + 180) % 360 - 180) <= 15]) if len(near) else 0
        # pale fur (mint, lilac) is lighter than the game's "never fur" line (0.86): lift it for this picture
        if share > 0.5 and dh <= 20 and fl > 0.8 and not (20 <= hue <= 50): meta['lmax'][key] = round(min(0.95, fl + 0.1), 3)
        else: meta['lmax'].pop(key, None)
        print('   face lightness', round(float(fl), 3))
        if share > 0.5 and dh <= 20: meta['hue'][key] = round(hue, 1)
        else: meta['hue'].pop(key, None)
for k in KINDS:                                                 # a look whose face could not be read takes the others' shade
    got = [meta['hue'][f'{k}-{n}'] for n in LOOKS if f'{k}-{n}' in meta['hue']]
    for n in LOOKS:
        if got and f'{k}-{n}' not in meta['hue']: meta['hue'][f'{k}-{n}'] = round(float(np.median(got)), 1)
    lm = [meta['lmax'][f'{k}-{n}'] for n in LOOKS if f'{k}-{n}' in meta['lmax']]
    for n in LOOKS:
        if lm and f'{k}-{n}' not in meta['lmax']: meta['lmax'][f'{k}-{n}'] = round(float(np.median(lm)), 3)
open(S9, 'w').write(s9[:s9.index('{')] + json.dumps(meta) + s9[s9.rindex('}') + 1:])
