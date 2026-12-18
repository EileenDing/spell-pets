# Scales the cut Christmas outfits to the size of each pet's other wardrobe pictures (by eye spacing, else body width)
# and writes them to ../v14/fit/<kind>-<look>.png, where repack_one.py packs them.
import numpy as np, os
from PIL import Image
from scale_probe import K, low_w, eyes
LOOKS = ['santa', 'elf', 'reindeer']
for k in K:
    bare = Image.open(f'../v14/fit/{k}-bare.png'); re_ = eyes(bare); rw = low_w(bare)
    ims = {l: Image.open(f'raw/{k}-{l}.png') for l in LOOKS}
    es = [re_ / e for e in (eyes(ims[l]) for l in LOOKS) if e and re_]
    s = float(np.median(es)) if len(es) >= 2 else float(np.mean([rw / low_w(ims[l]) for l in ('santa', 'elf')])) * 1.03
    for l, im in ims.items():
        im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS).save(f'../v14/fit/{k}-{l}.png')
    print(k, round(s, 3))
