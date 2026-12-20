# Takes the painted "好友小镇" sign (by the tunnel) out of every season picture (Dec 2026): friends' towns are now
# reached from the train station. The sign and its posts are covered with a piece of scenery (trees, grass, flowers)
# copied from the same picture, blended in at the edges.   town-<season>.png -> town-<season>-nosign.png
import cv2, numpy as np
SEASONS = ['xmas', 'winter', 'spring', 'summer', 'autumn']
DONOR = (505, 335)                 # top-left of the scenery copied over the sign (trees on the grass west of the square)
BOX = (980, 66, 1120, 162)         # the sign with its posts and shadow
def sign_mask():
    x0, y0, x1, y1 = BOX; m = np.zeros((y1 - y0, x1 - x0), np.uint8)
    cv2.rectangle(m, (986 - x0, 72 - y0), (1117 - x0, 125 - y0), 255, -1)    # the board, with the snow on it
    cv2.rectangle(m, (986 - x0, 72 - y0), (1013 - x0, 156 - y0), 255, -1)    # left post and its cap
    cv2.rectangle(m, (1063 - x0, 118 - y0), (1086 - x0, 158 - y0), 255, -1)  # right post
    return cv2.dilate(m, np.ones((5, 5), np.uint8))
if __name__ == '__main__':
    for s in SEASONS:
        im = cv2.imread(f'town-{s}.png'); x0, y0, x1, y1 = BOX; w, h = x1 - x0, y1 - y0
        donor = im[DONOR[1]:DONOR[1] + h, DONOR[0]:DONOR[0] + w].copy()
        out = cv2.seamlessClone(donor, im, sign_mask(), ((x0 + x1) // 2, (y0 + y1) // 2), cv2.NORMAL_CLONE)
        cv2.imwrite(f'town-{s}-nosign.png', out); print(s)
