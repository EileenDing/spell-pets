# Legendary dragons and dogs drawn wearing every wardrobe outfit (raw/<kind>-0<n>-<everyday|special|festival>.png):
# cut each figure out of its sheet -> cut/<kind>-lg<n>-<item>.png (transparent), in the wardrobe's order (v14/cells.py).
import sys, os, numpy as np
from PIL import Image
from scipy import ndimage as nd
sys.path.insert(0, '../v14'); from cells import SPECIAL, EVERYDAY, XMAS, CNY
ORDER = {'everyday': EVERYDAY, 'special': SPECIAL, 'festival': XMAS + CNY}
os.makedirs('cut', exist_ok=True)
def figures(path, want, holes_ok=True):
    a = np.array(Image.open(path).convert('RGB')).astype(int); H, W = a.shape[:2]
    bg = np.median(np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3), a[:, :6].reshape(-1, 3), a[:, -6:].reshape(-1, 3)]), 0)
    d = np.sqrt(((a - bg) ** 2).sum(2))
    near = d < 30
    lab, n = nd.label(near); sz = nd.sum(near, lab, range(1, n + 1))
    back = np.isin(lab, [i + 1 for i, s in enumerate(sz) if s > 20000])          # the sheet's background (one big region)
    holes = near & ~back & (d < 9); hl, hn = nd.label(holes); hs = nd.sum(holes, hl, range(1, hn + 1))
    # background-coloured gaps inside a figure (under a tail): flat sheet colour only, so white fur (dalmatian, ghost) stays
    keep_h = []
    for i, o in enumerate(nd.find_objects(hl)):
        if not holes_ok or hs[i] <= 120 or hs[i] > 3500: continue
        m = hl[o] == i + 1; px = a[o][m]; dd = d[o][m]
        if px.std(0).max() < 2.2 and dd.mean() < 4.5: keep_h.append(i + 1)
    holemask = np.isin(hl, keep_h); back |= holemask
    fg = ~back
    gl, gn = nd.label(fg); objs = nd.find_objects(gl); szs = nd.sum(fg, gl, range(1, gn + 1))
    big = [i for i in range(gn) if szs[i] > 1500]
    # small bits (sparkles, a detached feather) join the nearest figure
    def gap(o, p): return max(0, max(o[0].start, p[0].start) - min(o[0].stop, p[0].stop)) + max(0, max(o[1].start, p[1].start) - min(o[1].stop, p[1].stop))
    for i in range(gn):
        if i in big or szs[i] < 6: continue
        j = min(big, key=lambda b: gap(objs[i], objs[b]))
        if gap(objs[i], objs[j]) < 25: gl[gl == i + 1] = j + 1
    objs = nd.find_objects(gl)
    while len(big) > want:                                  # a big detached piece (a hat above the head): join the nearest figure
        i = min(big, key=lambda b: nd.sum(fg, gl, b + 1)); big.remove(i)
        j = min(big, key=lambda b: gap(objs[i], objs[b])); gl[gl == i + 1] = j + 1; objs = nd.find_objects(gl)
    figs = [(objs[i], i + 1) for i in big]
    if len(figs) != want: print(path, 'found', len(figs), 'want', want)
    # rows top to bottom, then left to right
    figs.sort(key=lambda f: (f[0][0].start + f[0][0].stop) / 2)
    rows = []
    for f in figs:
        cy = (f[0][0].start + f[0][0].stop) / 2
        if rows and abs(cy - rows[-1][0]) < 60: rows[-1][1].append(f)
        else: rows.append([cy, [f]])
    out = []
    for _, r in rows:
        for o, i in sorted(r, key=lambda f: f[0][1].start):
            m0 = fg & (gl == i); ys, xs = o
            # white fur in the sheet's own colour (the ghost pup's face) leaks into the background: close the outline's small
            # gaps and fill the figure in, keeping the part that is this figure
            Y0, X0 = max(0, ys.start - 8), max(0, xs.start - 8); Y1, X1 = min(H, ys.stop + 8), min(W, xs.stop + 8)
            sub = ~near[Y0:Y1, X0:X1]; sub = nd.binary_fill_holes(nd.binary_closing(sub, structure=np.ones((7, 7))) | sub)
            sl, sn = nd.label(sub); ov = nd.sum(m0[Y0:Y1, X0:X1], sl, range(1, sn + 1))
            m = np.zeros_like(m0); m[Y0:Y1, X0:X1] = sl == (int(np.argmax(ov)) + 1)
            m = (m & ~holemask) | m0                                                    # the flat gaps found above stay cut out
            ys, xs = nd.find_objects(m.astype(int))[0]
            rgba = np.zeros((ys.stop - ys.start, xs.stop - xs.start, 4), np.uint8)
            rgba[..., :3] = a[ys, xs]; al = m[ys, xs].astype(np.float32)
            # soften the cut edge a little: pixels that are partly background colour get partial alpha
            edge = al.astype(bool) & ~nd.binary_erosion(al.astype(bool)); k = np.clip(d[ys, xs] / 60, 0.25, 1)
            al = np.where(edge, k, al); rgba[..., 3] = (al * 255).astype(np.uint8)
            out.append(Image.fromarray(rgba))
    return out
for kind in ['dragon', 'dog']:
    for n in range(1, 5):
        for cat, names in ORDER.items():
            figs = figures(f'raw/{kind}-0{n}-{cat}.png', len(names), not (kind == 'dog' and n == 2))   # the ghost pup is white all over
            for nm, im in zip(names, figs): im.save(f'cut/{kind}-lg{n}-{nm}.png')
print('done', len(os.listdir('cut')))
