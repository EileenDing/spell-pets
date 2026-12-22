# Cuts the 14 Lunar New Year pieces and the wallpaper/floor swatches out of cny-sheet.png -> cut/
import numpy as np, os
from PIL import Image
from scipy import ndimage
os.makedirs('cut', exist_ok=True)
im = Image.open('cny-sheet.png').convert('RGB'); a = np.array(im).astype(int)
bg = a[5, 5]; d = np.abs(a - bg).sum(2)
ROWS = [(16, 233), (285, 563), (612, 836)]                    # the pictures; the names sit under each row
NAMES = [['daybed', 'elmchair', 'drumtable', 'cnyconsole', 'displaystand', 'cloudrug'],
         ['moonwindow', 'plumpapercut', 'silklantern', 'fuplaque', 'kumquat', 'lionhead'],
         ['plumvase', 'snackbox', 'redenvelopes', 'porcelaintea', 'WALL', 'FLOOR']]
def runs(v, gap=18):
    out = []; on = False
    for j, x in enumerate(v):
        if x > 0 and not on: s = j; on = True
        if x == 0 and on: out.append([s, j]); on = False
    if on: out.append([s, len(v)])
    m = []
    for r in out:
        if m and r[0] - m[-1][1] < gap: m[-1][1] = r[1]
        else: m.append(r)
    return [r for r in m if r[1] - r[0] > 40]
for r, (y0, y1) in enumerate(ROWS):
    cols = runs((d[y0:y1] > 30).sum(0)); assert len(cols) == 6, (r, cols)
    for c, (x0, x1) in enumerate(cols):
        nm = NAMES[r][c]; sub = a[y0:y1, x0:x1]; dd = d[y0:y1, x0:x1]
        if nm in ('WALL', 'FLOOR'): Image.fromarray(sub.astype(np.uint8)).save(f'cut/raw-{nm}.png'); continue
        lab, n = ndimage.label(dd <= 28)
        edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
        keep = ~np.isin(lab, list(edge))
        keep &= ~(ndimage.binary_dilation(~keep, iterations=1) & keep & (dd < 60))
        ys, xs = np.where(keep)
        rgba = np.dstack([sub.astype(np.uint8), (keep * 255).astype(np.uint8)])[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
        Image.fromarray(rgba, 'RGBA').save(f'cut/it-{nm}.png'); print(nm, rgba.shape[1], rgba.shape[0])
# closed-in background inside a piece (the drum table's openings, the console's legs, the lantern's tassel gap):
# big pockets of the exact sheet colour become see-through
for nm in ['drumtable', 'cnyconsole', 'displaystand', 'elmchair']:          # (not the white porcelain)
    p = np.array(Image.open(f'cut/it-{nm}.png')).astype(int); dd = np.abs(p[..., :3] - bg).sum(2)
    lab, n = ndimage.label((dd <= 14) & (p[..., 3] > 0))
    if not n: continue
    sz = ndimage.sum(np.ones_like(dd), lab, range(1, n + 1)); hole = np.isin(lab, [i + 1 for i, s in enumerate(sz) if s > 150])
    hole |= ndimage.binary_dilation(hole, iterations=1) & (dd < 60)
    p[..., 3] = np.where(hole, 0, p[..., 3]); Image.fromarray(p.astype(np.uint8), 'RGBA').save(f'cut/it-{nm}.png')
# The elm armchair: a cleaner picture sent on its own (already see-through around and between the spindles)
# replaces the one cut from the sheet.
im = Image.open('elmchair-clean.png').convert('RGBA'); im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox())
im.thumbnail((360, 360), Image.LANCZOS); im.save('cut/it-elmchair.png'); print('elmchair (clean)', im.size)
# The drum table: a cleaner picture sent on its own (Dec 21), with its tea set on top (no longer a piece of its own).
im = Image.open('drumtable-clean.png').convert('RGBA'); im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox())
im.thumbnail((360, 360), Image.LANCZOS); im.save('cut/it-drumtable.png'); print('drumtable (clean, with tea)', im.size)
