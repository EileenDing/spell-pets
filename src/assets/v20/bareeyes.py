# find the eyes on each pet's plain (bare) picture, in the packed atlas's scale: FIT_META.eyes[kind] = [ex, ey, es, er, [[x, y], ...]]
# used to place small clothes when several are worn together, and for blinking
import json, sys, numpy as np
from PIL import Image
from scipy import ndimage as nd
S9 = '../../sprdata9.js'; s9 = open(S9).read(); meta = json.loads(s9[s9.index('{'):s9.rindex('}') + 1]); meta.setdefault('eyes', {})
KINDS = sys.argv[1:] or 'dragon dinosaur dog cat turtle rabbit pig rat monkey trex snake parrot owl capybara frog octopus'.split()
dbg = []
for k in KINDS:
    w, h, cx, x, y = meta['img'][f'{k}-bare']; A = np.array(Image.open(f'../../../fit/{k}.webp').convert('RGBA').crop((x, y, x + w, y + h)))
    dk = (A[..., :3].astype(int).sum(2) < 170) & (A[..., 3] > 128)
    # outlines are thin and long; eyes are solid round blobs: keep what survives an opening
    core = nd.binary_opening(dk, structure=np.ones((3, 3)))
    lb, n = nd.label(core); cands = []
    for i, o in enumerate(nd.find_objects(lb)):
        c = lb[o] == i + 1; hh = o[0].stop - o[0].start; ww = o[1].stop - o[1].start
        cy, cxx = (o[0].start + o[0].stop) / 2, (o[1].start + o[1].stop) / 2
        if 3 <= hh <= 16 and 3 <= ww <= 16 and max(hh, ww) <= 1.8 * min(hh, ww) and c.mean() > 0.5 and cy < h * 0.62:
            # an eye sits inside the face: mostly light pixels around it, not the background
            ring = nd.binary_dilation(lb == i + 1, iterations=3) & ~nd.binary_dilation(lb == i + 1, iterations=1)
            if (A[..., 3][ring] > 128).mean() > 0.9: cands.append((cy, cxx, (hh + ww) / 4, c.sum()))
    best = None
    for a in range(len(cands)):
        for b in range(a + 1, len(cands)):
            p, q = cands[a], cands[b]; d = abs(p[1] - q[1])
            if abs(p[0] - q[0]) <= 4 and w * 0.12 < d < w * 0.6 and abs(p[3] - q[3]) <= max(p[3], q[3]) * 0.6:
                sc = -abs(p[0] - q[0]) - abs(p[3] - q[3]) * 0.1 + min(p[3], q[3]) * 0.05
                if best is None or sc > best[0]: best = (sc, p, q)
    if best:
        p, q = best[1], best[2]; meta['eyes'][k] = [round((p[1] + q[1]) / 2, 1), round((p[0] + q[0]) / 2, 1), round(abs(p[1] - q[1]), 1), round((p[2] + q[2]) / 2, 1), [[round(p[1], 1), round(p[0], 1)], [round(q[1], 1), round(q[0], 1)]]]
    elif cands:
        p = max(cands, key=lambda c: c[3]); row = A[int(p[0]), :, 3] > 128; xs = np.where(row)[0]
        # one eye showing (side view): the head's middle on that row, and a spacing from the head's width
        runs = np.split(xs, np.where(np.diff(xs) > 1)[0] + 1); run = next((r for r in runs if r[0] <= p[1] <= r[-1]), xs)
        meta['eyes'][k] = [round((run[0] + run[-1]) / 2, 1), round(p[0], 1), round((run[-1] - run[0]) * 0.42, 1), round(p[2], 1), [[round(p[1], 1), round(p[0], 1)]]]
    else:                                                   # eyes shut (capybara): middle of the head, a third of the way down
        ys, xs = np.where(A[..., 3] > 128); top = ys.min(); row = int(top + (h - top) * 0.3); xr = np.where(A[row, :, 3] > 128)[0]
        meta['eyes'][k] = [round((xr[0] + xr[-1]) / 2, 1), float(row), round((xr[-1] - xr[0]) * 0.38, 1), 4.0, []]
    print(k, meta['eyes'].get(k))
    v = A.copy()
    if k in meta['eyes']:
        for ex, ey in meta['eyes'][k][4]: v[int(ey) - 1:int(ey) + 2, int(ex) - 1:int(ex) + 2] = [0, 255, 0, 255]
        ex, ey = meta['eyes'][k][:2]; v[int(ey), max(0, int(ex - 20)):int(ex + 20)] = [255, 0, 255, 255]
    dbg.append(v)
open(S9, 'w').write(s9[:s9.index('{')] + json.dumps(meta) + s9[s9.rindex('}') + 1:])
W = 8 * 230; c = Image.new('RGBA', (W, 2 * 250), (70, 120, 180, 255))
for i, v in enumerate(dbg):
    im = Image.fromarray(v); im = im.resize((im.width, im.height)); c.alpha_composite(im, ((i % 8) * 230, (i // 8) * 250))
c.resize((W * 2 // 2, 500)).save('/home/claude/work/eyes.png')
