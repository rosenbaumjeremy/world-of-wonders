import cv2,numpy as np,math
from PIL import Image
im=cv2.imread('hyp.tif')
def P(phi): p2=phi*phi;p4=p2*p2; return .8707-.131979*p2+p4*(-.013791+p4*(.003971*p2-.001529*p4))
def Y(phi): p2=phi*phi;p4=p2*p2; return phi*(1.007226+p2*(.015085+p4*(-.044475+.028874*p2-.005916*p4)))
def proj(W,blur):
    k0=W/4096;S=748.7063821*k0;H=round(2130*k0)
    ph=np.linspace(-math.pi/2,math.pi/2,20001);ys=np.array([Y(p) for p in ph])
    phi=np.interp((H/2-(np.arange(H)+.5))/S,ys,ph);k=np.array([P(p) for p in phi])*S
    lam=(np.arange(W)+.5-W/2)[None,:]/k[:,None];lam=np.clip(lam,-math.pi,math.pi)
    h,w=im.shape[:2]
    mx=((lam/math.pi+1)/2*w-.5).astype(np.float32);my=np.repeat(((.5-phi/math.pi)*h-.5)[:,None],W,1).astype(np.float32)
    s=cv2.GaussianBlur(im,(0,0),blur) if blur else im
    o=cv2.remap(s,mx,my,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    # richer colour, deeper sea
    hsv=cv2.cvtColor(o,cv2.COLOR_BGR2HSV);hsv[...,1]=cv2.LUT(hsv[...,1],np.clip(np.arange(256)*1.32,0,255).astype(np.uint8));o=cv2.cvtColor(hsv,cv2.COLOR_HSV2BGR)
    return cv2.LUT(o,np.clip(((np.arange(256)/255)**1.12)*255,0,255).astype(np.uint8))
I='../world-of-wonders/img/'
sv=lambda a,n,q:Image.fromarray(cv2.cvtColor(a,cv2.COLOR_BGR2RGB)).save(I+n,quality=q,method=5)
a=proj(4096,1.1);sv(a,'atlas.webp',80);cv2.imwrite('p.jpg',cv2.resize(a,None,fx=.35,fy=.35,interpolation=cv2.INTER_AREA))
b=proj(8192,0)
for r in range(2):
    for c in range(4): sv(b[r*2130:(r+1)*2130,c*2048:(c+1)*2048],f'atlas-{r}{c}.webp',74)
