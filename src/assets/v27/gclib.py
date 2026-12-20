import cv2, numpy as np
def gc(im, rect, fgr=(), bgr=(), it=8):
    x0,y0,x1,y1=rect; pad=20
    X0,Y0=x0-pad,y0-pad
    crop=im[Y0:y1+pad, X0:x1+pad].copy()
    m=np.zeros(crop.shape[:2],np.uint8); m[:]=cv2.GC_BGD
    m[pad:pad+y1-y0, pad:pad+x1-x0]=cv2.GC_PR_FGD
    for (a,b,c,d) in bgr: m[b-Y0:d-Y0, a-X0:c-X0]=cv2.GC_BGD
    for (a,b,c,d) in fgr: m[b-Y0:d-Y0, a-X0:c-X0]=cv2.GC_FGD
    bg=np.zeros((1,65)); fg=np.zeros((1,65))
    cv2.grabCut(crop,m,None,bg,fg,it,cv2.GC_INIT_WITH_MASK)
    return (X0,Y0), ((m==1)|(m==3)).astype(np.uint8), crop
