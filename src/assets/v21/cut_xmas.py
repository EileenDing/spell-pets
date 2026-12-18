# Cuts the 14 Christmas pieces and the wallpaper/floor swatches out of xmas-sheet.png -> cut/
import numpy as np, sys
from PIL import Image
from scipy import ndimage
im=Image.open('xmas-sheet.png').convert('RGB'); a=np.array(im).astype(int)
bg=np.array([252,247,237]); d=np.abs(a-bg).sum(2)
ROWS=[(30,292),(346,632),(690,934),(1015,1232)]
NAMES=[['sleighbed','pinearmchair','stumptable2','hotcocoa'],['snowywindow','xfireplace','xmastree','wrappedgifts'],['pinewreath','mantelgarland','knitstockings','bellpendant'],['braidedrug2','mantellights','WALL','FLOOR']]
for r,(y0,y1) in enumerate(ROWS):
    m=d[y0:y1]>30
    cols=m.sum(0); runs=[];on=False
    for x,v in enumerate(cols):
        if v>0 and not on: s=x;on=True
        if v==0 and on:
            runs.append((s,x));on=False
    if on: runs.append((s,len(cols)))
    # merge runs with gaps < 25
    mr=[]
    for s,e in runs:
        if mr and s-mr[-1][1]<25: mr[-1]=(mr[-1][0],e)
        else: mr.append((s,e))
    mr=[x for x in mr if x[1]-x[0]>40]
    if r==2: mr=[(42,273),(298,636),(645,882),(982,1108)]
    print(r,mr)
    for c,(x0,x1) in enumerate(mr):
        nm=NAMES[r][c]
        sub=a[y0:y1,x0:x1]; dd=d[y0:y1,x0:x1]
        if nm in('WALL','FLOOR'):
            Image.fromarray(sub.astype(np.uint8)).save(f'cut/raw-{nm}.png'); continue
        fg=dd>28
        # background = region connected to border among non-fg
        lab,n=ndimage.label(~fg)
        border=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}
        bgm=np.isin(lab,list(border))
        alpha=np.where(bgm,0,255).astype(np.uint8)
        # soften: pixels near bg that are pale -> partial
        ys,xs=np.where(alpha>0); 
        bb=(xs.min(),ys.min(),xs.max()+1,ys.max()+1)
        rgba=np.dstack([sub.astype(np.uint8),alpha])
        out=Image.fromarray(rgba,'RGBA').crop(bb)
        out.save(f'cut/it-{nm}.png'); print(nm,out.size)

# the wreath's middle is the sheet's cream background, closed in by the ring: make it see-through
im = Image.open('cut/it-pinewreath.png'); a = np.array(im).astype(int)
d = np.abs(a[..., :3] - np.array([252, 247, 237])).sum(2)
lab, n = ndimage.label((d < 40) & (a[..., 3] > 0))
k = np.argmax(ndimage.sum(np.ones_like(d), lab, range(1, n + 1))) + 1
hole = lab == k; hole = hole | (ndimage.binary_dilation(hole, iterations=1) & (d < 90))
a[..., 3] = np.where(hole, 0, a[..., 3]); Image.fromarray(a.astype(np.uint8), 'RGBA').save('cut/it-pinewreath.png')
