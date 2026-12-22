# Pet Town extras (Dec 2026), one small picture per season -> ../../../town/extra-<season>.webp (and extra-<season>-en.webp
# for the English map, Dec 21), laid out as ATLAS below:
#   trainpatch: the station with its parked train painted out (shown while the train is away on a ride)
#   engine, car: the train itself, cut out (hand-drawn masks in trainmask.py), driven along the tracks by town.js
#   homepatch:  my house painted out (shown when a bought house stands there instead)
#   homefg:     the sign, the mailbox and the dog in front of the house, drawn again over the bought house
import cv2, numpy as np, json
from PIL import Image
from trainmask import train_masks
from gclib import gc
S = ['spring', 'summer', 'autumn', 'winter', 'xmas']
TRAIN_BOX = (785, 250, 940, 315)
HOME_BOX = (215, 392, 450, 606)
FG_BOX = (160, 490, 420, 630)
HOUSE_POLY = [(210, 498), (300, 440), (338, 411), (366, 422), (366, 398), (402, 398), (402, 450), (442, 498), (436, 506), (436, 603), (214, 603), (210, 510)]
def rgba(im, m, box):
    x0, y0, x1, y1 = box; a = (m[y0:y1, x0:x1] * 255).astype(np.uint8)
    return np.dstack([cv2.cvtColor(im[y0:y1, x0:x1], cv2.COLOR_BGR2RGB), a])
def bbox(m):
    ys, xs = np.where(m); return (int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1)
out = {}
for s, src, outn in [(s, '../v23/town-%s.png' % s, s) for s in S] + [(s, '../v29/town-%s-en.png' % s, s + '-en') for s in S]:   # Chinese signs, then English (v29)
    im = cv2.imread(src); H, W = im.shape[:2]
    # the train
    e, c = train_masks(im.shape, s in ('winter', 'xmas'))
    tm = cv2.dilate((e | c).astype(np.uint8), np.ones((5, 5), np.uint8))
    # the empty station: the rails under the train are the second track just below, moved up; the platform under the
    # canopy is what is just above the train, carried down (its posts go on down); right of the engine, the grass beside
    # the station, mirrored back and forth
    tp = im.copy(); ys, xs = np.where(tm)
    top = {x: ys[xs == x].min() for x in np.unique(xs)}
    for y, x in zip(ys, xs):
        if y >= 297: tp[y, x] = im[min(H - 1, y + 16), x]
        elif x < 868: tp[y, x] = im[top[x] - 1, x]
        else: tp[y, x] = im[y, 936 + abs(((936 - x) % 80) - 40)]
    soft = cv2.GaussianBlur(tm.astype(np.float32), (0, 0), 1.2)[..., None]
    tp = (im * (1 - soft) + tp * soft).astype(np.uint8)
    # the house: painted out; the sign, mailbox and dog come back on top
    hm = np.zeros((H, W), np.uint8); cv2.fillPoly(hm, [np.array(HOUSE_POLY)], 1)
    # filled with the garden just right of the house (cherry tree, bushes), mirrored back and forth, then blended in
    hmd = cv2.dilate(hm, np.ones((7, 7), np.uint8))
    xs = np.arange(W); src = 440 + np.abs(((440 - xs) % 220) - 110) - 0   # ping-pong over x 440..550
    fill = im[:, np.clip(src, 0, W - 1)]
    soft = cv2.GaussianBlur(hmd.astype(np.float32), (0, 0), 3)[..., None]
    hp = (im * (1 - soft) + fill * soft).astype(np.uint8)
    fg = np.zeros((H, W), np.uint8)
    cv2.rectangle(fg, (169, 497), (281, 545), 1, -1); cv2.rectangle(fg, (199, 545), (212, 590), 1, -1)     # the sign and its post
    for cx, cy in [(169, 497), (281, 497), (169, 545), (281, 545)]: fg[cy - 2:cy + 3, cx - 2:cx + 3] = 0     # its round corners
    cv2.rectangle(fg, (256, 585), (282, 606), 1, -1); cv2.rectangle(fg, (265, 606), (273, 628), 1, -1)     # the mailbox
    o, dm, _ = gc(im, (350, 556, 418, 620), fgr=[(368, 570, 400, 600)])
    dl, n = __import__('scipy.ndimage', fromlist=['label']).label(dm)
    if n: sz = np.bincount(dl.ravel())[1:]; dm = (dl == 1 + int(np.argmax(sz))).astype(np.uint8)
    dm = __import__('scipy.ndimage', fromlist=['binary_fill_holes']).binary_fill_holes(dm).astype(np.uint8)
    fg[o[1]:o[1] + dm.shape[0], o[0]:o[0] + dm.shape[1]] |= dm
    parts = {
        'trainpatch': rgba(tp, np.ones((H, W), np.uint8), TRAIN_BOX),
        'engine': rgba(im, e, bbox(e)), 'car': rgba(im, c, bbox(c)),
        'homepatch': rgba(hp, np.ones((H, W), np.uint8), HOME_BOX),
        'homefg': rgba(im, fg, FG_BOX)}
    boxes = {'trainpatch': TRAIN_BOX, 'engine': bbox(e), 'car': bbox(c), 'homepatch': HOME_BOX, 'homefg': FG_BOX}
    AW = max(p.shape[1] for p in parts.values()); AH = sum(p.shape[0] + 2 for p in parts.values())
    atlas = np.zeros((AH, AW, 4), np.uint8); y = 0; meta = {}
    for k, p in parts.items():
        atlas[y:y + p.shape[0], :p.shape[1]] = p
        meta[k] = [0, y, p.shape[1], p.shape[0], boxes[k][0], boxes[k][1]]   # sx, sy, w, h, x on the map, y on the map
        y += p.shape[0] + 2
    Image.fromarray(atlas, 'RGBA').save('../../../town/extra-%s.webp' % outn, quality=88, method=6)
    out[outn] = meta
print(json.dumps(out[S[0]]))
assert all(v == out[S[0]] for v in out.values()), 'the atlas layout must be the same in every season'
