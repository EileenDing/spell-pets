# Packs the Lunar New Year Room set (Dec 2026) -> ../../sprdata15.js (pictures) and ../../sets4.js (the set, its pieces, wallpaper and floor).
# Run cut_cnyroom.py first. Laid out like cny-room-mockup.png: console with vase, snack box and red envelopes on the left,
# kumquat tree and lion head, the moon window in the middle with the papercut on it, armchair and drum table with tea on the right.
# Made from ../v21/pack_xmas.py.
import base64, io, json, os
import numpy as np
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); os.chdir(here)
RW, RH, WALL, S2 = 768, 512, 380, 2
def enc(im, q=88):
    b = io.BytesIO(); im.save(b, 'WEBP', method=6, quality=q, alpha_quality=100); return 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()

wraw = Image.open('cut/raw-WALL.png').convert('RGB'); fraw = Image.open('cut/raw-FLOOR.png').convert('RGB')
CREAM = (254, 231, 188)
# wallpaper tile: the cream cloud paper as drawn on the swatch
def wall_tile():
    return wraw.crop((12, 34, 236, 128)).copy()                  # inside the swatch's shaded edges, so the seams don't show
# floor tile: four rows of planks, each ending on its gap line, so it repeats top to bottom
def floor_tile():
    t = fraw.crop((4, 41, 262, 176)).copy(); a = np.array(t)
    a[:, 0:2] = (120, 62, 22); return Image.fromarray(a)          # a plank joint where the tile meets itself
WAINS = wraw.crop((5, 134, 82, 208))                              # one green panel and its frame
def tile(t, w, h, s):
    t = t.resize((round(t.width * s), round(t.height * s)), Image.LANCZOS); out = Image.new('RGB', (w, h))
    for y in range(0, h, t.height):
        for x in range(0, w, t.width): out.paste(t, (x, y))
    return out
def fade(im, wash, white):
    a = np.array(im).astype(float); avg = a.reshape(-1, 3).mean(0); a = a * (1 - wash) + avg * wash; a = a * (1 - white) + 255 * white
    return Image.fromarray(a.clip(0, 255).astype(np.uint8))
def background():
    W, H, WY = RW * S2, RH * S2, WALL * S2
    bg = Image.new('RGB', (W, H))
    bg.paste(fade(tile(wall_tile(), W, WY, 1.9), 0.1, 0.03), (0, 0))
    wh = 92 * S2; ws = wh / WAINS.height                            # wainscot: 92 units tall, standing on the skirting
    bg.paste(fade(tile(WAINS, W, wh, ws), 0.08, 0.0), (0, WY - wh - 6))
    bg.paste(fade(tile(floor_tile(), W, H - WY, 2.0), 0.3, 0.05), (0, WY))
    px = np.zeros((H, W), np.float32); ys = np.arange(H)[:, None]; xs = np.arange(W)[None, :]
    px += np.clip(1 - np.abs(ys - WY) / 70.0, 0, 1) * 70
    px += np.clip((ys - (H - 90)) / 90.0, 0, 1) * 40
    px += np.clip(1 - np.minimum(xs, W - xs) / 120.0, 0, 1) * 45
    dark = Image.new('RGB', (W, H), (60, 32, 12)); bg = Image.composite(dark, bg, Image.fromarray(px.clip(0, 255).astype(np.uint8)))
    a = np.array(bg)
    a[WY - 22:WY + 6] = (122, 74, 38); a[WY - 22:WY - 13] = (176, 122, 72); a[WY + 4:WY + 10] = (77, 44, 20)
    a[0:30] = (143, 90, 46); a[0:10] = (196, 134, 80); a[28:34] = (77, 44, 20)
    return Image.fromarray(a)

# key, name, group, place, size (height; rugs: width), x, y (bottom; rugs: centre; ceiling: 0), on
PIECES = [     # sizes raised Dec 21, 2026 to match the other room sets (they were about 2/3 as big)
  ('moonwindow', 'Moon Window', 'rugs', 'wall', 240, 400, 318, None),
  ('plumpapercut', 'Plum Papercut', 'lights', 'wall', 78, 400, 228, None),   # Dec 21: a wall piece (stuck on the window), so it can be moved anywhere on the glass
  ('silklantern', 'Silk Lanterns (pair)', 'lights', 'ceil', 175, 228, 0, None),     # a pair: one each side of the moon window
  ('fuplaque', 'Fu Plaque', 'lights', 'wall', 100, 690, 215, None),
  ('cnyconsole', 'Carved Console', 'tables', 'floor', 135, 130, 410, None),
  ('plumvase', 'Plum Vase', 'plants', 'floor', 104, 79, 283, 'cnyconsole'),
  ('snackbox', 'Snack Box', 'cosy', 'floor', 70, 155, 283, 'cnyconsole'),
  ('redenvelopes', 'Red Envelopes', 'cosy', 'floor', 37, 206, 283, 'cnyconsole'),
  ('kumquat', 'Kumquat Tree', 'plants', 'floor', 150, 300, 436, None),
  ('displaystand', 'Display Stand', 'tables', 'floor', 52, 420, 432, None),
  ('lionhead', 'Lion Head', 'cosy', 'floor', 77, 420, 385, 'displaystand'),
  ('cloudrug', 'Cloud Rug', 'rugs', 'rug', 360, 420, 462, None),
  ('daybed', 'Cloud Daybed', 'beds', 'floor', 120, 140, 498, None),
  ('elmchair', 'Elm Armchair', 'beds', 'floor', 150, 598, 450, None),
  ('drumtable', 'Drum Table & Tea', 'tables', 'floor', 128, 708, 470, None),   # Dec 21: one picture with its tea set (was two pieces)
]
# the second of the pair (same piece, no entry of its own in the shop)
EXTRA = [('silklantern', 'Silk Lanterns (pair)', 'lights', 'ceil', 175, 572, 0, None)]
RUG_SQ = 0.6
def rect(p):
    k, _, _, place, size, x, y, _ = p; im = Image.open(f'cut/it-{k}.png')
    if place == 'rug': w = size; h = im.height * w / im.width * RUG_SQ; return im, (x - w / 2, y - h / 2, x + w / 2, y + h / 2)
    h = size; w = im.width * h / im.height; y1 = h + 2 if place == 'ceil' else y
    return im, (x - w / 2, y1 - h, x + w / 2, y1)
def compose():
    room = background().convert('RGBA')
    # same order the game draws in: rugs, then by the bottom edge (riders just after their host, ceiling lamps at the wall line)
    def z(p):
        if p[3] == 'rug': return -1
        if p[3] == 'ceil': return WALL
        if p[7]: return rect(next(q for q in PIECES if q[0] == p[7]))[1][3] + 0.5
        return rect(p)[1][3]
    for p in sorted(PIECES + EXTRA, key=z):
        im, (x0, y0, x1, y1) = rect(p)
        r = im.resize((max(1, round((x1 - x0) * S2)), max(1, round((y1 - y0) * S2))), Image.LANCZOS)
        if p[3] == 'floor' and not p[7]:
            sh = Image.new('RGBA', room.size, (0, 0, 0, 0)); from PIL import ImageDraw
            ImageDraw.Draw(sh).ellipse(((p[5] - (x1 - x0) * 0.42) * S2, (y1 - 2 - max(5, (x1 - x0) * 0.06)) * S2, (p[5] + (x1 - x0) * 0.42) * S2, (y1 - 2 + max(5, (x1 - x0) * 0.06)) * S2), fill=(42, 29, 51, 46))
            room.alpha_composite(sh)
        room.alpha_composite(r, (round(x0 * S2), round(y0 * S2)))
    return room.convert('RGB')

if __name__ == '__main__':
    imgs = {}
    bg = background(); imgs['theme-cny'] = enc(bg.resize((1152, 768), Image.LANCZOS), 84)
    full = compose(); full.save('cny-preview.png'); imgs['setprev-cny'] = enc(full.resize((480, 320), Image.LANCZOS), 84)
    imgs['wall-cny'] = enc(wall_tile(), 90); imgs['floor-cny'] = enc(floor_tile(), 90)
    furn, items = [], []
    for k, name, group, place, size, x, y, on in PIECES:
        imgs['it-' + k] = enc(Image.open(f'cut/it-{k}.png').convert('RGBA'), 88)
        furn.append([k, name, group, 0, place, size, x, y, ['cny']])
        it = {'k': k, 'x': x, 'y': y}
        if on: it['on'] = on
        items.append(it)
    for k, name, group, place, size, x, y, on in EXTRA: items.append({'k': k, 'x': x, 'y': y})
    room = {'k': 'cny', 'name': 'Lunar New Year Room', 'wall': 'cny', 'floor': 'cny', 'items': items, 'scene': 1, 'floorY': 380, 'wy': 380,
            'price': int(5 * round((80 + 10 * len(PIECES)) / 5)), 'pieces': len(PIECES), 'isNew': 1}
    out = os.path.join(here, '..', '..')
    open(os.path.join(out, 'sprdata15.js'), 'w').write('// Lunar New Year Room pictures (Dec 2026): background, preview, wallpaper, floor and 14 pieces (WebP data URIs)\nObject.assign(SPR_SRC, ' + json.dumps(imgs) + ');\n')
    open(os.path.join(out, 'sets4.js'), 'w').write('\n'.join([
      '// The Lunar New Year Room set (Dec 2026), added in front of the other sets. Generated by assets/v24/pack_cny.py.',
      'SET_FURN.push(...' + json.dumps(furn) + ');',
      'SET_WALLS.push(["cny", "Cloud Paper & Wainscot", 20]); SET_FLOORS.push(["cny", "Warm Elm Plank", 20]);',
      'SET_ROOMS.unshift(' + json.dumps(room) + ');']) + '\n')
    print('cny', len(PIECES), 'pieces', sum(len(v) for v in imgs.values()) // 1024, 'KB')
