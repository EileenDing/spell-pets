# English Pet Town + the traveling merchant (Dec 21, 2026)
#   town-<season>-en.png -> ../../../town/<season>-en.webp (the same map with English signs; same layout as ../v23)
#   merchant-zh.png / merchant-en.png -> ../../../town/merchant-zh.webp / merchant-en.webp, cut out. The English sheet
#   came on a messy background, so it uses the cut-out shape of the Chinese one (the same cart, only the sign differs).
import numpy as np
from PIL import Image
from scipy import ndimage
for s in ['spring', 'summer', 'autumn', 'winter', 'xmas']:
    Image.open('town-%s-en.png' % s).convert('RGB').save('../../../town/%s-en.webp' % s, quality=82, method=6)
Z = np.array(Image.open('merchant-zh.png').convert('RGBA')); E = np.array(Image.open('merchant-en.png').convert('RGBA'))
z, e = Z[..., :3].astype(int), E[..., :3].astype(int)
fg = Z[..., 3] > 128                                                  # the Chinese sheet comes cut out already
l2, n2 = ndimage.label(fg); sz = ndimage.sum(fg, l2, range(1, n2 + 1)); fg = np.isin(l2, [i + 1 for i, v in enumerate(sz) if v > 0.02 * sz.max()])
print('en vs zh inside the cart (mean diff):', round(float(np.abs(z - e)[fg].mean()), 1))
ys, xs = np.where(fg); box = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
for lang, im in [('zh', z), ('en', e)]:
    a = np.dstack([im.astype(np.uint8), (fg * 255).astype(np.uint8)])
    out = Image.fromarray(a, 'RGBA').crop(box); out.thumbnail((420, 420), Image.LANCZOS)
    out.save('../../../town/merchant-%s.webp' % lang, quality=90, method=6); out.save('merchant-%s-cut.png' % lang)
    print(lang, out.size)
