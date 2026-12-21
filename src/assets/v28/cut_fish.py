# The fish guide (Dec 2026): 10 sheets of 5 x 2 fish on a cream background (src/NN-<chapter>.png, from the user's
# fish guide) -> ../../../fish/<chapter>.webp, each 5 x 2 cells of CW x CH with the fish centred, background see-through.
# The catalog (src/fish-catalog*.json) becomes ../../fishdata.js (names, words, prices, how often each bites).
import json, numpy as np
from PIL import Image
from scipy import ndimage
CW, CH = 240, 120
cat = json.load(open('src/fish-catalog-en.json')); zh = json.load(open('src/fish-catalog.json'))
zhname = {f['id']: f for c in zh['chapters'] for f in c['fish']}
zhch = {c['id']: c for c in zh['chapters']}
import os; os.makedirs('../../../fish', exist_ok=True); os.makedirs('cut', exist_ok=True)
for ch in cat['chapters']:
    im = np.array(Image.open('src/' + os.path.basename(ch['art'])).convert('RGB')).astype(int)
    H, W = im.shape[:2]; g = ch['grid']; cols, rows = g['columns'], g['rows']
    bgc = np.median(np.concatenate([im[:6].reshape(-1, 3), im[-6:].reshape(-1, 3)]), axis=0)
    d = np.abs(im - bgc).sum(2)
    sheet = Image.new('RGBA', (CW * cols, CH * rows))
    for r in range(rows):
        for c in range(cols):
            y0, y1, x0, x1 = H * r // rows, H * (r + 1) // rows, W * c // cols, W * (c + 1) // cols
            dd = d[y0:y1, x0:x1]; near = dd < 40
            lab, n = ndimage.label(near)
            edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
            fg = ~np.isin(lab, list(edge))
            # keep the big shapes only (drop specks), fill holes that are not background colour
            l2, n2 = ndimage.label(fg); sz = ndimage.sum(fg, l2, range(1, n2 + 1))
            fg = np.isin(l2, [i + 1 for i, s in enumerate(sz) if s > max(300, 0.04 * sz.max())])
            # soften the cream fringe: pixels next to the background that are still cream-ish go
            fringe = ndimage.binary_dilation(~fg, iterations=1) & fg & (dd < 70)
            fg &= ~fringe
            ys, xs = np.where(fg)
            a = np.dstack([im[y0:y1, x0:x1].astype(np.uint8), (fg * 255).astype(np.uint8)])[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
            fish = Image.fromarray(a, 'RGBA'); fish.thumbnail((CW - 8, CH - 8), Image.LANCZOS)
            fid = ch['fish'][r * cols + c]['id']; fish.save('cut/%s.png' % fid)
            sheet.alpha_composite(fish, (c * CW + (CW - fish.width) // 2, r * CH + (CH - fish.height) // 2))
    sheet.save('../../../fish/%s.webp' % ch['id'], quality=90, method=6)
# the data
albums, fish = [], []
for ch in cat['chapters']:
    albums.append({'id': ch['id'], 'name': ch['title'], 'zh': zhch[ch['id']]['title'], 'prize': ch['reward'], 'note': ch['category'], 'zhnote': zhch[ch['id']]['category']})
    for i, f in enumerate(ch['fish']):
        z = zhname[f['id']]
        fish.append([f['id'], f['name'], z['name'], ch['id'], i, f['words'], f['sell'], round(f['bitePercent'], 4), f['size'], f['lengthCm'], f['era'], f['intro'], z['intro']])
js = ('// The fish guide (Dec 2026), made by assets/v28/cut_fish.py from the user\'s catalog. Pictures: fish/<album>.webp, 5 x 2 cells.\n'
      '// FISH_ROWS: id, name, Chinese name, album, cell, words to reel it in, aquarium price, how often it bites (% of all bites), size, length cm, era, about, Chinese about\n'
      'const FISH_ALBUMS = ' + json.dumps(albums, ensure_ascii=False) + ';\n'
      'const FISH_ROWS = ' + json.dumps(fish, ensure_ascii=False) + ';\n')
open('../../fishdata.js', 'w').write(js)
print(len(fish), 'fish', sum(f[7] for f in fish))
