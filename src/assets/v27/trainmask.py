import cv2, numpy as np
def train_masks(shape, snowy):
    """(engine, car) masks, hand-drawn from the 5x zooms of the picture (the train sits in the same place in every season)"""
    H, W = shape[:2]; e = np.zeros((H, W), np.uint8); c = np.zeros((H, W), np.uint8)
    cv2.circle(e, (802, 283), 10, 1, -1)                                          # headlight
    top = 266 if snowy else 273
    cv2.fillPoly(e, [np.array([(806, top), (812, top - 2), (829, top - 1), (829, 300), (806, 300)])], 1)   # boiler
    cv2.fillPoly(e, [np.array([(806, 260), (814, 259), (815, 275), (806, 275)])], 1)                       # dome / chimney
    cv2.fillPoly(e, [np.array([(829, 263), (866, 262), (867, 300), (829, 300)])], 1)                       # cab with its roof
    cv2.fillPoly(e, [np.array([(794, 292), (868, 292), (869, 309), (797, 309)])], 1)                       # frame and wheels
    cv2.rectangle(e, (864, 282), (872, 292), 1, -1)                                                        # coupling
    cv2.fillPoly(c, [np.array([(871, 262), (932, 261), (933, 299), (871, 299)])], 1)                       # carriage and roof
    cv2.fillPoly(c, [np.array([(873, 299), (930, 299), (929, 310), (874, 310)])], 1)                       # under the carriage
    return e, c
if __name__ == '__main__':
    rows = []
    for s in ['spring', 'summer', 'autumn', 'winter', 'xmas']:
        im = cv2.imread('../v23/town-%s.png' % s); e, c = train_masks(im.shape, s in ('winter', 'xmas'))
        m = (e | c).astype(bool); v = im.copy(); v[~m] = (255, 0, 255)
        rows.append(cv2.resize(v[250:315, 785:940], None, fx=3, fy=3, interpolation=cv2.INTER_NEAREST))
    cv2.imwrite('/tmp/tm.png', np.vstack(rows))
