# how big each cut try-on must be to match the legendary pet's own picture (lg-<kind>-<n> in sprdata13.js)
import re, io, base64, sys, json, numpy as np
from PIL import Image
sys.path.insert(0, '../v22'); sys.path.insert(0, '../v14')
from scale_probe import eyes, low_w
from cells import SPECIAL, EVERYDAY, XMAS, CNY
src = open('../../sprdata13.js').read()
def lg(kind, n):
    m = re.search(r'"lg-%s-%d":\s*"data:image/\w+;base64,([^"]+)"' % (kind, n), src); return Image.open(io.BytesIO(base64.b64decode(m.group(1)))).convert('RGBA')
SHEETS = {'everyday': EVERYDAY, 'special': SPECIAL, 'festival': XMAS + CNY}
PLAIN = {'everyday': ['bowtie', 'roundglasses', 'checkscarf', 'redscarf'], 'special': ['sunglasses']}
def scales(kind, n):
    ref = lg(kind, n); re_ = eyes(ref); out = {}
    for cat, names in SHEETS.items():
        ims = [Image.open(f'cut/{kind}-lg{n}-{nm}.png') for nm in names]
        es = [re_ / e for e in (eyes(i) for i in ims) if e and re_]
        hs = [ref.height / Image.open(f'cut/{kind}-lg{n}-{nm}.png').height for nm in PLAIN.get(cat, [])]
        out[cat] = dict(eye=round(float(np.median(es)), 3) if es else None, neye=len(es), h=round(float(np.median(hs)), 3) if hs else None)
    return ref.size, re_, out
if __name__ == '__main__':
    for kind in ['dragon', 'dog']:
        for n in range(1, 5): print(kind, n, scales(kind, n))
