# Cuts the Lunar New Year outfits (General, Official, Emperor) for all 16 pets out of sheet1-4.png -> raw/<kind>-<look>.png
# Each sheet: 4 pets (rows) x 3 looks (columns), on a cream background, every figure closed by a dark outline.
import numpy as np, os
from PIL import Image
from scipy import ndimage
os.makedirs('raw', exist_ok=True)
LOOKS = ['general', 'official', 'emperor']
PETS = [['dragon', 'dinosaur', 'dog', 'cat'], ['turtle', 'rabbit', 'pig', 'rat'], ['monkey', 'trex', 'snake', 'parrot'], ['owl', 'capybara', 'frog', 'octopus']]
def runs(v, gap=12):
    out = []; on = False
    for j, x in enumerate(v):
        if x > 0 and not on: s = j; on = True
        if x == 0 and on: out.append([s, j]); on = False
    if on: out.append([s, len(v)])
    m = []
    for r in out:
        if m and r[0] - m[-1][1] < gap: m[-1][1] = r[1]
        else: m.append(r)
    return [r for r in m if r[1] - r[0] > 60]
for si in range(4):
    a = np.array(Image.open(f'sheet{si + 1}.png').convert('RGB')).astype(int); bg = a[5, 5]
    fg = np.abs(a - bg).sum(2) > 40
    rows = runs(fg.sum(1), 2); assert len(rows) == 4, rows          # plumes come close to the row above
    for ri, (y0, y1) in enumerate(rows):
        cols = runs(fg[y0:y1].sum(0)); assert len(cols) == 3, cols
        for ci, (x0, x1) in enumerate(cols):
            sub = a[y0:y1, x0:x1]; d = np.abs(sub - bg).sum(2)
            lab, n = ndimage.label(d <= 34)                 # background: the pale pieces that reach the edge
            edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
            out = ~np.isin(lab, list(edge))
            # pale halo left between the outline and the background
            halo = ndimage.binary_dilation(~out, iterations=1) & out & (d < 70)
            out &= ~halo
            lab2, n2 = ndimage.label(out)                    # drop specks
            if n2 > 1:
                sz = ndimage.sum(out, lab2, range(1, n2 + 1)); out = np.isin(lab2, [i + 1 for i, s in enumerate(sz) if s > 60])
            ys, xs = np.where(out)
            rgba = np.dstack([sub.astype(np.uint8), (out * 255).astype(np.uint8)])[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
            Image.fromarray(rgba, 'RGBA').save(f'raw/{PETS[si][ri]}-{LOOKS[ci]}.png')
print('cut', len(os.listdir('raw')))
