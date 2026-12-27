# Renders img/people.webp (6 x 5 pictures). Run from the repo root: python3 tools/people/build.py
import re,cv2,numpy as np,json
from playwright.sync_api import sync_playwright as P
clay=re.search(r"CLAY='''(.*?)'''",open('tools/build.py').read(),re.S).group(1)
ids=re.findall(r"^\['([a-z]+)','",open('people-data.js',encoding='utf8').read(),re.M);assert len(ids)==30
N=420;S=np.zeros((5*N,6*N,4),np.uint8)
with P() as p:
    g=p.chromium.launch().new_page(viewport={'width':N,'height':N});g.set_content('<style>body{margin:0;background:transparent}</style><div id="d"></div>');g.add_script_tag(path='tools/people/art.js')
    for i,k in enumerate(ids):
        def shot(T,c):
            g.evaluate('([k,N,T])=>{d.innerHTML=`<svg width="${N}" height="${N}" viewBox="-40 -40 280 280" style="display:block"><g id="root" transform="${T}">${ART[k]}</g></svg>`}',[k,N,T])
            if c:g.evaluate('('+clay+')(document.querySelector("#root"))')
            return cv2.imdecode(np.frombuffer(g.screenshot(omit_background=True),np.uint8),cv2.IMREAD_UNCHANGED)
        a=shot('',0);ys,xs=np.where(a[...,3]>90);u=280/N;x0,x1,y0,y1=xs.min()*u-40,xs.max()*u-40,ys.min()*u-40,ys.max()*u-40
        z=min(1.25,218/(x1-x0),218/(y1-y0));S[i//6*N:(i//6+1)*N,i%6*N:(i%6+1)*N]=shot(f'translate(100 100) scale({z}) translate({-(x0+x1)/2} {-(y0+y1)/2})',1)
cv2.imwrite('img/people.webp',S,[cv2.IMWRITE_WEBP_QUALITY,84])
b=np.full((5*N,6*N,3),(110,80,60),np.uint8);k=S[...,3:]/255;cv2.imwrite('/tmp/people.jpg',cv2.resize((b*(1-k)+S[...,:3]*k).astype(np.uint8),(1500,1250),interpolation=cv2.INTER_AREA))
