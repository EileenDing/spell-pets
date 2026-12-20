# Scales the cut Lunar New Year outfits to each pet's own size: by the eye spacing against the plain pet picture
# (like the Christmas looks); where the eyes can't be found, the Christmas looks' scale for that pet.
# Writes ../v14/fit/<kind>-<look>.png, which repack_one.py packs.
import numpy as np
from PIL import Image
from scale_probe import K, eyes
LOOKS = ['general', 'official', 'emperor']
for k in K:
    re_ = eyes(Image.open(f'../v14/fit/{k}-bare.png')); ims = {l: Image.open(f'raw/{k}-{l}.png') for l in LOOKS}
    es = [re_ / e for e in (eyes(ims[l]) for l in LOOKS) if e and re_]
    s = float(np.median(es)) if es else Image.open(f'../v14/fit/{k}-santa.png').width / Image.open(f'../v22/raw/{k}-santa.png').width
    s *= {'pig': 1.05}.get(k, 1)                                    # the pig's face measured 5% small next to its Christmas looks
    for l, im in ims.items():
        im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS).save(f'../v14/fit/{k}-{l}.png')
    print(k, round(s, 3), len(es))
