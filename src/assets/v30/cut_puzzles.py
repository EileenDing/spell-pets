# The traveling merchant's puzzles (Dec 21, 2026): 6 picture puzzles of 3 x 3 pieces, each making a window or a
# figurine. The art came as one sheet first (puzzles.png); the user then sent each one cleanly cut out (new/<k>.png,
# see-through background): the puzzle on the left, the thing on the right. -> cut/puz-<k>.png and cut/it-puz<k>.png
import numpy as np, os
from PIL import Image
from scipy import ndimage
os.makedirs('cut', exist_ok=True)
for k in ['train', 'jelly', 'capy', 'lantern', 'frog', 'octo']:
    im = Image.open(f'new/{k}.png').convert('RGBA'); al = np.array(im)[..., 3] > 40
    lab, n = ndimage.label(ndimage.binary_dilation(al, iterations=3)); sz = ndimage.sum(al, lab, range(1, n + 1)); objs = ndimage.find_objects(lab)
    big = sorted([objs[i] for i in range(n) if sz[i] > 0.05 * sz.max()], key=lambda o: o[1].start)
    (pz, it) = big[0], big[-1]
    puz = im.crop((pz[1].start, pz[0].start, pz[1].stop, pz[0].stop)).resize((300, 300), Image.LANCZOS)
    bgp = Image.new('RGBA', puz.size, (255, 248, 232, 255)); bgp.alpha_composite(puz); bgp.convert('RGB').save(f'cut/puz-{k}.png')
    im.crop((it[1].start, it[0].start, it[1].stop, it[0].stop)).save(f'cut/it-puz{k}.png')
    print(k, puz.size, it[1].stop - it[1].start, it[0].stop - it[0].start)
