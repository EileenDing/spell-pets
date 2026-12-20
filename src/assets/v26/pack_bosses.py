# The season bosses (Dec 2026), cut out of their sheets -> ../../sprdata16.js (WebP data URIs):
#   xmas-bosses.png: the snowman (level 1) and the gift-box giant (level 2)
#   cny-bosses.png:  the lantern imp (level 1) and the Nian beast (level 2)
import base64, io, json, os
import numpy as np
from PIL import Image
from scipy import ndimage
here = os.path.dirname(os.path.abspath(__file__)); os.chdir(here)
out = {}
for sheet, names in [('xmas-bosses.png', ['boss-snowman', 'boss-giftbox']), ('cny-bosses.png', ['boss-lantern', 'boss-nian'])]:
    a = np.array(Image.open(sheet).convert('RGB')).astype(int); bg = a[5, 5]; d = np.abs(a - bg).sum(2)
    lab, n = ndimage.label(d <= 30); edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    fg = ~np.isin(lab, list(edge)); fg &= ~(ndimage.binary_dilation(~fg, iterations=1) & fg & (d < 70))
    # pockets of the sheet's own colour closed in by the drawing (inside the lantern's string loop): see-through
    lp, npk = ndimage.label(fg & (d <= 12))
    if npk:
        szp = ndimage.sum(np.ones_like(d), lp, range(1, npk + 1)); pk = np.isin(lp, [i + 1 for i, v in enumerate(szp) if v > 150])
        fg &= ~(pk | (ndimage.binary_dilation(pk, iterations=1) & (d < 70)))
    parts, m = ndimage.label(ndimage.binary_closing(fg, iterations=6))
    sizes = ndimage.sum(fg, parts, range(1, m + 1)); big = sorted(range(1, m + 1), key=lambda i: -sizes[i - 1])[:2]
    objs = ndimage.find_objects(parts); boxes = sorted([objs[i - 1] for i in big], key=lambda s: s[1].start)   # left: level 1, right: level 2
    for name, (sy, sx) in zip(names, boxes):
        rgba = np.dstack([a[sy, sx].astype(np.uint8), (fg[sy, sx] * 255).astype(np.uint8)])
        im = Image.fromarray(rgba, 'RGBA'); im.save(name + '.png')
        im.thumbnail((520, 300) if name in ('boss-giftbox', 'boss-nian') else (300, 300), Image.LANCZOS)   # about twice the size it is shown at
        b = io.BytesIO(); im.save(b, 'WEBP', method=6, quality=90, alpha_quality=100); out[name] = 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()
        print(name, im.size)
open(os.path.join(here, '..', '..', 'sprdata16.js'), 'w').write('// Season bosses (Dec 2026): Christmas snowman and gift-box giant, Lunar New Year lantern imp and Nian beast\nObject.assign(SPR_SRC, ' + json.dumps(out) + ');\n')
