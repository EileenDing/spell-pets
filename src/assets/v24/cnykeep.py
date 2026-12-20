# Lunar New Year looks (same as ../v22/xmaskeep.py): mark the clothes whose colour is close to the pet's own fur (elf green on green pets, reindeer brown on
# brown/orange pets, Santa red on the parrot) so a colour skin never recolours them.
# A piece (an area between dark outlines) counts as clothes when the game would recolour it (fur-like hue) but its colour
# hardly appears on the plain pet. Writes FIT_META.keep['<kind>-<look>'] and a check sheet /tmp/xkeep.png.
import json, numpy as np
from PIL import Image
from scipy import ndimage
S9 = '../../sprdata9.js'; s9 = open(S9).read(); meta = json.loads(s9[s9.index('{'):s9.rindex('}') + 1]); meta.setdefault('keep', {})
KINDS = 'dragon dinosaur dog cat turtle rabbit pig rat monkey trex snake parrot owl capybara frog octopus'.split()
LOOKS = ['general', 'official', 'emperor']
def hsl(A):
    r, g, b = A[..., 0] / 255, A[..., 1] / 255, A[..., 2] / 255
    mx, mn = np.maximum(np.maximum(r, g), b), np.minimum(np.minimum(r, g), b); l = (mx + mn) / 2; d = mx - mn
    s = np.where(d == 0, 0, d / (1 - np.abs(2 * l - 1) + 1e-9))
    h = np.where(d == 0, 0, np.where(mx == r, ((g - b) / (d + 1e-9)) % 6, np.where(mx == g, (b - r) / (d + 1e-9) + 2, (r - g) / (d + 1e-9) + 4))) * 60
    return h, l, s
def rle(m):
    rows = []
    for y in range(m.shape[0]):
        xs = np.flatnonzero(np.diff(np.concatenate([[0], m[y].astype(int), [0]])))
        if len(xs): rows.append(f'{y}:' + ','.join(f'{a}+{b - a}' for a, b in zip(xs[::2], xs[1::2])))
    return ';'.join(rows)
def pic(at, k, n):
    w, h, cx, x, y = meta['img'][f'{k}-{n}']; return np.array(at.crop((x, y, x + w, y + h))).astype(float)
def body_hue(A):
    h, l, s = hsl(A); m = (A[..., 3] > 200) & (s > 0.15) & (l > 0.25) & (l < 0.92)
    bins = np.bincount((h[m] // 10).astype(int) % 36, minlength=36); top = bins.argmax() * 10 + 5
    hs = h[m]; near = hs[np.abs(hs - top) <= 15]; return float(near.mean())
sheet = []
for k in KINDS:
    at = Image.open(f'../../../fit/{k}.webp').convert('RGBA'); B = pic(at, k, 'bare'); hue = body_hue(B)
    def furlike(A):
        h, l, s = hsl(A); dh = np.minimum(np.abs(h - hue), 360 - np.abs(h - hue)); return (A[..., 3] > 30) & (dh <= 24) & (s >= 0.12) & (l > 0.18)
    bc = B[..., :3][furlike(B)]                                # the plain pet's own fur-like colours
    looks = {n: pic(at, k, n) for n in LOOKS}; lc = {n: A[..., :3][furlike(A)] for n, A in looks.items()}
    for n in LOOKS:
        A = looks[n]; h, l, s = hsl(A); fl = furlike(A)
        lab, cnt = ndimage.label(fl); keep = np.zeros(fl.shape, bool)
        for i, sl in enumerate(ndimage.find_objects(lab)):
            pc = lab[sl] == i + 1
            if pc.sum() < 6: continue
            med = np.median(A[sl][..., :3][pc], axis=0)
            near = (np.abs(bc - med).sum(1) < 55).mean() if len(bc) else 0
            # the pet's own fur as drawn in this set (it can differ a little from the plain picture): a big share of every look
            body = all(len(lc[m]) and (np.abs(lc[m] - med).sum(1) < 40).mean() > 0.08 for m in LOOKS)
            if near < 0.03 and not body: keep[sl] |= pc
        keep = ndimage.binary_closing(keep, iterations=1) & fl
        if n == 'elf':                                         # the elf's dark green on the mint pets (dragon, T-rex): never their fur
            keep |= (A[..., 3] > 30) & (h >= 80) & (h <= 145) & (l < 0.7) & (l > 0.15) & (s > 0.3) & (k in ('dragon', 'trex'))
        key = f'{k}-{n}'
        if keep.sum() > 20: meta['keep'][key] = rle(keep)
        else: meta['keep'].pop(key, None)
        v = A.astype(np.uint8).copy(); v[keep] = (v[keep] * 0.35 + np.array([255, 0, 255, 255]) * 0.65).astype(np.uint8); sheet.append(Image.fromarray(v))
        print(key, 'hue', round(hue), 'kept', int(keep.sum()))
open(S9, 'w').write(s9[:s9.index('{')] + json.dumps(meta) + s9[s9.rindex('}') + 1:])
cw = max(i.width for i in sheet); ch = max(i.height for i in sheet)
W = Image.new('RGBA', (cw * 12, ch * 4), (120, 160, 200, 255))
for i, im in enumerate(sheet): W.alpha_composite(im, ((i % 12) * cw, (i // 12) * ch))
W.save('/tmp/xkeep.png')
