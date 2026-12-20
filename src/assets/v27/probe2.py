import cv2, numpy as np
from gclib import gc
S=['spring','summer','autumn','winter','xmas']
rows=[]
for s in S:
    im=cv2.imread('../v23/town-%s.png'%s)
    o,m,crop=gc(im,(794,254,934,314),fgr=[(797,268,812,294),(815,262,925,300)],bgr=[(770,240,794,330),(794,240,830,258)])
    v=crop.copy(); v[m==0]=(v[m==0]*0.25+np.array([255,0,255])*0.75).astype(np.uint8)
    o2,m2,c2=gc(im,(352,548,420,618),fgr=[(368,565,400,595)])
    v2=c2.copy(); v2[m2==0]=(v2[m2==0]*0.25+np.array([255,0,255])*0.75).astype(np.uint8)
    v=cv2.resize(v,None,fx=3,fy=3,interpolation=cv2.INTER_NEAREST); v2=cv2.resize(v2,None,fx=3,fy=3,interpolation=cv2.INTER_NEAREST)
    h=max(v.shape[0],v2.shape[0]); pad=lambda a:np.vstack([a,np.zeros((h-a.shape[0],a.shape[1],3),np.uint8)])
    rows.append(np.hstack([pad(v),pad(v2)]))
cv2.imwrite('/tmp/probe.png',np.vstack(rows[:3])); cv2.imwrite('/tmp/probe2.png',np.vstack(rows[3:]))
