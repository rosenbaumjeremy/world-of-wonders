# Run from the repo root: python3 tools/build.py [sprites [id ...]] [bg]
# Needs gcc, numpy, opencv-python and playwright (chromium).
# renders sprites (each shape lit like clay), islands, decorations and backdrops into art/img
import os,re,sys,subprocess,io,numpy as np,cv2
from playwright.sync_api import sync_playwright as P
OUT='img/';os.makedirs('art',exist_ok=True)
for n in('scene','isle'):subprocess.run(['gcc','-O3','-march=native','-ffast-math','-fopenmp',f'tools/{n}.c','-o',f'art/{n}','-lm'],check=True)
which=sys.argv[1:] or ['sprites','bg']
src=open('index.html').read().replace("draw();\n}\n</script>","draw();globalThis.__w={art,W,fish,coral,rep};}\n</script>")
assert '__w=' in src; open('art/build.html','w').write(src)
CLAY='''(g)=>{const NS='http://www.w3.org/2000/svg',svg=g.ownerSVGElement;let n=0;const D=svg.querySelector('defs')||svg.insertBefore(document.createElementNS(NS,'defs'),svg.firstChild);
for(let e of g.querySelectorAll('path,circle,rect,ellipse,text')){if(e.closest('clipPath,defs'))continue;const cs=getComputedStyle(e),fill=cs.fill!=='none',sw=cs.stroke!=='none'?parseFloat(cs.strokeWidth):0;if(e.hasAttribute('transform')){const G=document.createElementNS(NS,'g');e.replaceWith(G);G.append(e);e=G}let b;try{b=e.getBBox()}catch(x){continue}
 const m=e.closest('.m')||e.ownerSVGElement,a=e.getCTM(),b0=g.getCTM(),k=Math.hypot(a.a,a.b)/Math.hypot(b0.a,b0.b);
 let t=fill?Math.min(b.width,b.height)+sw:sw;if(!fill&&sw<4.5)continue;if(t*k<8)continue;const s=Math.max(1.1,Math.min(8.5,t*k*(fill?.115:.2)))/k,id='c'+(svg.id||'')+(n++);
 const az=(a.a*a.d-a.b*a.c<0?304+Math.atan2(a.b,-a.a)*57.3:236-Math.atan2(a.b,a.a)*57.3);const pad=30/k,f=document.createElementNS(NS,'filter');f.id=id;for(const [p,v] of Object.entries({filterUnits:'userSpaceOnUse',x:b.x-sw-pad,y:b.y-sw-pad,width:b.width+2*sw+2*pad,height:b.height+2*sw+2*pad,'color-interpolation-filters':'sRGB'}))f.setAttribute(p,v);
 f.innerHTML=`<feGaussianBlur in="SourceAlpha" stdDeviation="${s}" result="b"/><feDiffuseLighting in="b" surfaceScale="${s*k*2.1}" diffuseConstant="1.22" lighting-color="#fff" result="d"><feDistantLight azimuth="${az}" elevation="54"/></feDiffuseLighting><feComposite in="SourceGraphic" in2="d" operator="arithmetic" k1="1.0" k2=".05" result="l"/><feSpecularLighting in="b" surfaceScale="${s*k*1.5}" specularConstant=".62" specularExponent="26" lighting-color="#fffaf0" result="p"><feDistantLight azimuth="${az}" elevation="50"/></feSpecularLighting><feComposite in="l" in2="p" operator="arithmetic" k2="1" k3=".55" result="q"/><feComposite in="q" in2="SourceAlpha" operator="in" result="r"/><feGaussianBlur in="SourceAlpha" stdDeviation="${2.4/k}" result="s"/><feOffset in="s" dx="${1.2/k}" dy="${2.6/k}" result="s2"/><feFlood flood-color="#0a1230" flood-opacity=".30"/><feComposite in2="s2" operator="in" result="s3"/><feMerge><feMergeNode in="s3"/><feMergeNode in="r"/></feMerge>`;
 D.appendChild(f);e.setAttribute('filter',`url(#${id})`)}}'''
def webp(a,p,q):cv2.imwrite(p,a,[cv2.IMWRITE_WEBP_QUALITY,q])
with P() as p:
    b=p.chromium.launch();g=b.new_page(viewport={'width':1900,'height':1400},device_scale_factor=1)
    g.goto('file://'+os.path.abspath('art/build.html')+'',wait_until='domcontentloaded');g.wait_for_timeout(900)
    g.add_style_tag(content='.bld{position:absolute;left:0;top:0;z-index:999;background:none}.bld *{animation:none!important}.bld .live{display:none}.bld .on .live{display:inline}html,body{background:transparent!important}body>*:not(.bld){opacity:0}')
    def shot(markup,vb,W,H,clay=True):
        g.evaluate('''([m,vb,W,H])=>{document.querySelectorAll('.bld').forEach(x=>x.remove());const d=document.createElement('div');d.className='bld';d.innerHTML=`<svg width="${W}" height="${H}" viewBox="${vb}" style="display:block"><g id="root">${m}</g></svg>`;document.body.append(d)}''',[markup,vb,W,H])
        if clay:g.evaluate('('+CLAY+')(document.querySelector("#root"))')
        r=g.screenshot(clip=dict(x=0,y=0,width=W,height=H),omit_background=True,animations='disabled');return cv2.imdecode(np.frombuffer(r,np.uint8),cv2.IMREAD_UNCHANGED)
    if 'sprites' in which:
        ids=[x for x in which if x not in('sprites','bg','icon')] or g.evaluate('__w.W.map(w=>w.id)')
        for i in ids:
            m=g.evaluate('i=>__w.art[i]',i)
            # fit: shrink the picture only when it spills out of its frame
            raw=shot(f'<g class="on">{m}</g>','-100 -100 400 380',400,380,False);ys,xs=np.where(raw[...,3]>20);x0,x1,y0,y1=xs.min()-100,xs.max()-100,ys.min()-100,ys.max()-100
            k=min(1,146/max(1,100-x0),146/max(1,x1-100),240/max(1,192-y0));T=f'translate({100*(1-k)} {192*(1-k)}) scale({k})'
            for on in(0,1):webp(shot(f'<g class="{"on" if on else ""}" transform="{T}">{m}</g>','-50 -50 300 270',600,540),f'{OUT}{i}-{on}.webp',84)
    if 'icon' in which:
        N=1024;g.set_viewport_size({'width':1100,'height':1100})
        a=cv2.imread('img/bg-world.webp')[900:1900,625:1625];a=cv2.resize(a,(N,N),interpolation=cv2.INTER_CUBIC).astype(np.float32)
        yy,xx=np.mgrid[0:N,0:N].astype(np.float32);d=np.hypot(xx-512,yy-520)/N;a+=np.exp(-(d/.36)**2)[...,None]*np.array([235,170,70],np.float32)*.8
        eye=lambda x:f'<ellipse cx="{x}" cy="110" rx="10" ry="12" fill="#14183a"/><circle cx="{x-3.4}" cy="105" r="4" fill="#fff"/><circle cx="{x+3.4}" cy="115" r="1.8" fill="#fff" opacity=".7"/>'
        ring='M22 132Q66 178 132 160T188 92';star='M186 34l8.5 18.5 20 2.500-14.800 13.800 3.900 19.900-17.600-9.900-17.600 9.900 3.900-19.900-14.800-13.800 20-2.500Z'
        m='''<defs><radialGradient id="io" cx=".34" cy=".26" r=".85"><stop offset="0" stop-color="#7fd6ff"/><stop offset=".5" stop-color="#2b95e6"/><stop offset="1" stop-color="#1257ad"/></radialGradient><radialGradient id="is" cx=".34" cy=".26" r=".8"><stop offset=".55" stop-color="#04123f" stop-opacity="0"/><stop offset="1" stop-color="#04123f" stop-opacity=".55"/></radialGradient><linearGradient id="ig" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a6e86a"/><stop offset="1" stop-color="#3fae5a"/></linearGradient><linearGradient id="iy" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="#fff2a0"/><stop offset=".5" stop-color="#ffd23f"/><stop offset="1" stop-color="#f09a1a"/></linearGradient><filter id="ib" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4"/></filter><filter id="id" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#04123f" flood-opacity=".5"/></filter><clipPath id="ci"><circle cx="100" cy="106" r="76"/></clipPath></defs>
<circle cx="100" cy="106" r="76" fill="url(#io)" filter="url(#id)"/><g clip-path="url(#ci)"><path d="M20 66q22-2 34 8 12 4 8 18-10 6-8 18 8 12 0 26-6 22-20 30L10 150ZM138 58q20-8 44 4l10 90-26 22q-14-8-10-26-14-10-6-24 2-14-10-22-14-24-2-44Z" fill="#0b3f86" opacity=".35" transform="translate(2 4)"/><path d="M20 66q22-2 34 8 12 4 8 18-10 6-8 18 8 12 0 26-6 22-20 30L10 150ZM138 58q20-8 44 4l10 90-26 22q-14-8-10-26-14-10-6-24 2-14-10-22-14-24-2-44Z" fill="url(#ig)"/><path d="M24 58Q60 18 100 22t76 34q-12 12-28 4t-28 6-32 4-28-4-36-8Z" fill="#0b3f86" opacity=".3" transform="translate(0 4)"/><path d="M24 58Q50 10 100 18t76 38q-12 12-28 4t-28 6-32 4-28-4-36-8Z" fill="#fff"/><circle cx="100" cy="106" r="76" fill="url(#is)"/><ellipse cx="66" cy="54" rx="26" ry="12" fill="#fff" opacity=".5" transform="rotate(-34 66 54)" filter="url(#ib)"/></g>
<ellipse cx="66" cy="126" rx="9" ry="6" fill="#ff8fae" opacity=".85"/><ellipse cx="134" cy="126" rx="9" ry="6" fill="#ff8fae" opacity=".85"/>'''+eye(82)+eye(118)+f'''<path d="M86 127q14 17 28 0Z" fill="#14183a" stroke="#14183a" stroke-width="4" stroke-linejoin="round"/><path d="M93 134q7-4 14 0-7 5-14 0Z" fill="#ff6b8a"/><g filter="url(#id)"><path d="{ring}" fill="none" stroke="#f09a1a" stroke-width="12" stroke-linecap="round"/><path d="{ring}" fill="none" stroke="#ffd23f" stroke-width="9" stroke-linecap="round" transform="translate(-.6 -1.200)"/><path d="{ring}" fill="none" stroke="#fff6c0" stroke-width="2.600" stroke-linecap="round" transform="translate(-1.500 -3)"/></g><g filter="url(#id)"><path d="{star}" fill="url(#iy)" stroke="#fff6c0" stroke-width="3" stroke-linejoin="round"/></g>'''
        i=shot(m,'-18 -18 250 250',N,N,False).astype(np.float32);k=i[...,3:]/255;a=np.clip(a*(1-k)+i[...,:3]*k,0,255).astype(np.uint8)
        for n,z in(('apple-touch-icon',180),('icon-192',192),('icon-512',512),('favicon',48)):cv2.imwrite(f'{n}.png',cv2.resize(a,(z,z),interpolation=cv2.INTER_AREA))
    if 'bg' in which:
        F="const {fish,coral,rep}=__w;"
        acacia=lambda x,y,k:f'<g transform="translate({x} {y}) scale({k})"><path d="M-4 0Q2-40-6-70L-34-104M-6-66L22-110" stroke="#5a3418" stroke-width="11" fill="none" stroke-linecap="round"/><ellipse cx="-36" cy="-112" rx="56" ry="17" fill="#7d8f2c"/><ellipse cx="26" cy="-120" rx="62" ry="18" fill="#93a636"/><ellipse cx="-6" cy="-132" rx="50" ry="15" fill="#a9b844"/></g>'
        deco=[g.evaluate("()=>{"+F+"return fish(420,1110,.8,'#ffb03b')+fish(480,1150,.6,'#ffb03b')+fish(690,1190,1,'#ff7a9c')+fish(-200,1100,1.1,'#ffd23f')+fish(1000,1120,1.2,'#ffb03b')+coral(50,1312,.9,'#ff7a6b')+coral(470,1310,.8,'#ffb03b')+coral(620,1315,1.1,'#f0609a')+coral(740,1306,.7,'#ff7a6b')+coral(-180,1306,1.2,'#ffb03b')+coral(980,1306,1.2,'#ff7a6b')}"),
          g.evaluate("()=>{"+F+"return fish(150,800,.8,'#ffb03b')+fish(690,820,.9,'#ff7a9c')+fish(-240,810,1.2,'#ffd23f')+fish(1050,815,1.2,'#ffb03b')+coral(60,900,.7,'#ff7a6b')+coral(-20,905,.9,'#f0609a')+coral(745,905,.7,'#f0609a')+coral(-200,900,1,'#ffb03b')+coral(1000,905,1,'#ff7a6b')}"),
          acacia(-160,700,1.1)+acacia(345,690,.75)+acacia(960,690,1.15)+acacia(-380,660,.7)+acacia(1180,650,.6)+g.evaluate("()=>{"+F+"return `<g stroke='#6f8f35' stroke-width='6' stroke-linecap='round'>`+rep(20,i=>`<path d='M${318+i*6} ${1062-i%3*8}q${i%2?6:-6}-30 ${i%2?12:-10}-${50+i%4*10}'/>`)+'</g>'}"),
          g.evaluate("()=>{"+F+"return `<g fill='#fff1da'>${rep(4,i=>`<rect x='${476+i*78}' y='410' width='24' height='234'/><rect x='${468+i*78}' y='400' width='40' height='14'/>`)}<rect x='448' y='640' width='312' height='16'/><path d='M452 402L604 336 756 402Z'/></g><g>${rep(5,i=>`<rect x='${-340+i*34}' y='${770-i*32}' width='${330-i*68}' height='33' fill='${i%2?'#b98d63':'#cda377'}'/>`)}<rect x='-200' y='638' width='50' height='165' fill='#8c6644'/></g><path d='M392 960Q372 900 392 876 420 890 420 960 560 1020 740 960q0-60 30-84 18 30-4 100-30 100-190 100T392 960Z' fill='#8a5230'/>${rep(5,i=>`<circle cx='${466+i*56}' cy='${1032+(i===2?8:i%4?6:0)}' r='21' fill='${i%2?'#e8432e':'#ffd23f'}'/><circle cx='${466+i*56}' cy='${1032+(i===2?8:i%4?6:0)}' r='7' fill='#d9dfea'/>`)}`}")]
        for l,n in enumerate(['world','geo','ani','his']):
            S=1.25;top=-1400 if l==0 else -2060;bot=1330 if l==0 else 1130
            import os
            if not os.path.exists(f'art/p{l}.ppm'):subprocess.run(['art/scene',str(l),f'art/p{l}.ppm',str(S)],check=True)
            a=cv2.imread(f'art/p{l}.ppm')
            y0=300 if l!=0 else 1000;h=min(1100,int((bot-y0)*S));g.set_viewport_size({'width':2250,'height':1400})
            d=shot(deco[l],f'-500 {y0} 1800 {h/S}',2250,h);k=d[...,3:]/255.;yy=int((y0-top)*S);a[yy:yy+h]=(a[yy:yy+h]*(1-k)+d[...,:3]*k).astype(np.uint8)[:a[yy:yy+h].shape[0]]
            webp(a,f'{OUT}bg-{n}.webp',80);t=a[:6].reshape(-1,3).mean(0);print(n,'#%02x%02x%02x'%(int(t[2]),int(t[1]),int(t[0])),a.shape)
            for q in(0,1):
                subprocess.run(['art/isle',str(l),str(q),'art/i.raw','640','560'],check=True);webp(np.fromfile('art/i.raw',np.uint8).reshape(560,640,4),f'{OUT}isle-{n}-{q}.webp',84)
    b.close()
