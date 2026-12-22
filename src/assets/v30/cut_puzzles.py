# The traveling merchant's puzzles (Dec 21, 2026): 6 picture puzzles of 3 x 3 pieces from puzzles.png, each making a
# window or a figurine for the room when finished. -> cut/puz-<k>.png (the picture) and cut/it-<item>.png (the thing).
import numpy as np, os
from PIL import Image
from scipy import ndimage
os.makedirs('cut', exist_ok=True)
im = np.array(Image.open('puzzles.png').convert('RGB')).astype(int)
# key, puzzle box (x0, y0), area of the thing to the right
PUZ = [('train', 27, 138, (300, 130, 500, 420)), ('jelly', 538, 138, (808, 130, 1012, 420)), ('capy', 1051, 138, (1322, 130, 1525, 420)),
       ('lantern', 28, 568, (299, 560, 500, 850)), ('frog', 539, 567, (810, 560, 1012, 850)), ('octo', 1052, 569, (1322, 560, 1525, 850))]
W = H = 270
for k, x, y, (a0, b0, a1, b1) in PUZ:
    sub = im[y:y + 274, x:x + W]
    Image.fromarray(sub.astype(np.uint8)).resize((W, H), Image.LANCZOS).save(f'cut/puz-{k}.png')
    reg = im[b0:b1, a0:a1]; bg = np.median(np.concatenate([reg[:4].reshape(-1, 3), reg[-4:].reshape(-1, 3)]), axis=0)
    near = np.abs(reg - bg).sum(2) < 48
    lab, n = ndimage.label(near); edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    fg = ~np.isin(lab, list(edge))
    l2, n2 = ndimage.label(fg); sz = ndimage.sum(fg, l2, range(1, n2 + 1)); fg = np.isin(l2, [i + 1 for i, v in enumerate(sz) if v > 0.05 * sz.max()])
    fg = ndimage.binary_fill_holes(fg) & ~(ndimage.binary_dilation(~fg, iterations=1) & (np.abs(reg - bg).sum(2) < 90))
    ys, xs = np.where(fg)
    a = np.dstack([reg.astype(np.uint8), (fg * 255).astype(np.uint8)])[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    Image.fromarray(a, 'RGBA').save(f'cut/it-puz{k}.png'); print(k, a.shape[1], a.shape[0])
