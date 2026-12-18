import numpy as np
from PIL import Image
from scipy import ndimage as nd
K='dragon dinosaur dog cat turtle rabbit pig rat monkey trex snake parrot owl capybara frog octopus'.split()
def low_w(im, f0=0.55, f1=0.9):
    a=np.array(im)[...,3]>100; H=a.shape[0]; ws=[]
    for y in range(int(H*f0),int(H*f1)):
        xs=np.where(a[y])[0]
        if len(xs): ws.append(xs.max()-xs.min())
    return np.median(ws)
def eyes(im):
    A=np.array(im.convert('RGBA')); h,w=A.shape[:2]
    dk=(A[...,:3].astype(int).sum(2)<170)&(A[...,3]>128)
    core=nd.binary_opening(dk,structure=np.ones((3,3))); lb,n=nd.label(core); c=[]
    for i,o in enumerate(nd.find_objects(lb)):
        hh=o[0].stop-o[0].start; ww=o[1].stop-o[1].start; cy=(o[0].start+o[0].stop)/2; cx=(o[1].start+o[1].stop)/2
        if 3<=hh<=30 and 3<=ww<=30 and max(hh,ww)<=1.8*min(hh,ww) and cy<h*0.62:
            ring=nd.binary_dilation(lb==i+1,iterations=3)&~nd.binary_dilation(lb==i+1,iterations=1)
            if (A[...,3][ring]>128).mean()>0.9: c.append((cy,cx,(lb[o]==i+1).sum()))
    best=None
    for a in range(len(c)):
        for b in range(a+1,len(c)):
            p,q=c[a],c[b]; d=abs(p[1]-q[1])
            if abs(p[0]-q[0])<=6 and w*0.12<d<w*0.6 and abs(p[2]-q[2])<=max(p[2],q[2])*0.6:
                sc=-abs(p[0]-q[0])-abs(p[2]-q[2])*0.1+min(p[2],q[2])*0.05
                if best is None or sc>best[0]: best=(sc,d)
    return best[1] if best else None
if __name__ == "__main__":
  for k in K:
      ref=Image.open(f'../v14/fit/{k}-bowtie.png'); bare=Image.open(f'../v14/fit/{k}-bare.png') if __import__('os').path.exists(f'../v14/fit/{k}-bare.png') else ref
      rw=low_w(bare); re_=eyes(bare)
      rs=[]; es=[]
      for l in ['santa','elf','reindeer']:
          im=Image.open(f'raw/{k}-{l}.png'); rs.append(rw/low_w(im)); e=eyes(im); es.append(re_/e if (e and re_) else None)
      print(f'{k:9s} bare{bare.size} w-ratios {np.round(rs,3)} eye {es}')
