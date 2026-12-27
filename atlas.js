/* The World map tab. index.html loads this file (and atlas-data.js) the first time the tab is opened. */
window.Atlas=({st,save,calm,say,hush,canRead,EAR,spokenState})=>{
const D=window.ATLAS,{W,H,K}=D,$=q=>document.querySelector(q),dpr=Math.min(2,devicePixelRatio||1);
const COL=['#ff7a59','#ffc53d','#5bc46a','#3fb8e0','#a07be8','#ff7fb0','#2fbf9f'];
const MODES=[['c','Countries'],['s','US states'],['M','Mountains'],['L','Lakes'],['S','Seas and oceans'],['R','Rivers']];
const WORD={c:'country',s:'state',M:'mountain range',L:'lake',S:'sea or ocean',R:'river'};
const HOWTO={c:'Drag and zoom the map, then tap a country. Each one you visit gets coloured in!',s:'These are the 50 states of the USA. Tap one to visit it. Can you colour in all 50?',M:'Tap the red areas to meet the great mountain ranges. The little triangles are their highest peaks.',L:'Tap a lake to dive in. Zoom in to find the small ones.',S:'Tap any piece of blue. Every ocean and sea has its own story.',R:'Tap a thick blue line to follow a great river from its beginning to the sea.'};
st.seen=st.seen||{};st.home=st.home||'ISR';if(!MODES.some(m=>m[0]===st.mode))st.mode='c';

/* ---------- prepare the shapes ---------- */
const all={};
for(const o of [...D.c,...D.t,...D.s,...D.f]){
 all[o.id]=o;o.P=new Path2D(o.p);let A=0,x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
 for(const ring of o.p.split('M')){if(!ring)continue;const n=ring.match(/-?\d+/g);let x=+n[0],y=+n[1],a=0;const sx=x,sy=y;let px=x,py=y;
  if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
  for(let i=2;i<n.length;i+=2){x+=+n[i];y+=+n[i+1];a+=px*y-x*py;px=x;py=y;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  a+=px*sy-sx*py;A+=a/2}
 o.B=[x0/K,y0/K,x1/K,y1/K];o.A=Math.abs(A)/K/K}
D.c.forEach((c,i)=>c.i=i);D.t.forEach((c,i)=>c.i=D.c.length+i);D.s.forEach((s,i)=>s.i=i);
const set=k=>k==='c'?D.c:k==='s'?D.s:D.f.filter(f=>f.k===k),kind=o=>o.k&&o.k.length===1?o.k:o.id.startsWith('US-')?'s':o.t!==undefined&&D.t.includes(o)?'t':'c';
const real=D.c.filter(c=>c.id!=='ATA');
const base=new Image(),tiles=Array.from({length:8},()=>null),sphere=new Path2D(D.sphere),out=new Path2D(D.sphere),back=new Path2D(D.back),lakes=new Path2D(D.lakes),eq=new Path2D(D.eq);
out.rect(-W*K,-H*K*2,W*K*3,H*K*5);base.onload=()=>paint();base.src='img/atlas.webp';
const probe=document.createElement('canvas').getContext('2d');

/* ---------- page parts ---------- */
$('#vatlas').innerHTML=`<div class="awrap"><div class="chips" role="group" aria-label="What to explore">${MODES.map(([k,n])=>`<button data-k="${k}">${n}</button>`).join('')}</div>
<p id="ahow"></p>
<div class="agrid"><div class="amap"><canvas id="acan" tabindex="0" role="img" aria-label="Map of the world. Use the arrow keys to move and plus or minus to zoom. The full list is below the map."></canvas>
<div class="azoom"><button data-zoom="1" aria-label="Zoom in">+</button><button data-zoom="-1" aria-label="Zoom out">−</button><button data-zoom="0" aria-label="Show the whole world"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18"/></svg></button></div><p id="atip" role="status"></p></div>
<aside id="apanel" tabindex="-1"></aside></div>
<div class="atools"><div class="afind"><input id="aq" type="search" autocomplete="off" placeholder="Search: Japan, Paris, Nile…" aria-label="Search the map"><div id="ares"></div></div><button data-act="luck">Surprise me</button></div>
<div class="aplay"><h3>Play</h3><div class="row"><button data-play="find">Find it on the map</button><button data-play="flag">Whose flag is it?</button><button data-play="cap">Guess the capital</button></div></div>
<details class="alist"><summary></summary><div id="alist"></div></details></div>`;
const cv=$('#acan'),cx=cv.getContext('2d'),panel=$('#apanel');
let v={s:.2,x:0,y:0},cw=0,ch=0,sel=null,game=null,raf=0,anim=0,hover=null;

/* ---------- camera ---------- */
const minS=()=>Math.min(cw/W,ch/H)*.98,clamp=()=>{v.s=Math.max(minS(),Math.min(70,v.s));const w=W*v.s,h=H*v.s;
 v.x=w<=cw?(cw-w)/2:Math.min(cw*.3,Math.max(cw*.7-w,v.x));v.y=h<=ch?(ch-h)/2:Math.min(ch*.3,Math.max(ch*.7-h,v.y))};
const paint=()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;render()})};
const zoomAt=(f,px=cw/2,py=ch/2)=>{const s=Math.max(minS(),Math.min(70,v.s*f)),k=s/v.s;v.x=px-(px-v.x)*k;v.y=py-(py-v.y)*k;v.s=s;clamp();paint()};
const target=(b,pad=.72)=>{const w=Math.max(.6,b[2]-b[0]),h=Math.max(.6,b[3]-b[1]),s=Math.max(minS(),Math.min(44,cw*pad/w,ch*pad/h));return {s,cx:(b[0]+b[2])/2,cy:(b[1]+b[3])/2}};
function fly(t,ms=850){cancelAnimationFrame(anim);const a={s:v.s,cx:(cw/2-v.x)/v.s,cy:(ch/2-v.y)/v.s},put=(s,x,y)=>{v.s=s;v.x=cw/2-x*s;v.y=ch/2-y*s;clamp();render()};
 if(calm)return put(t.s,t.cx,t.cy);const t0=performance.now(),far=Math.hypot(t.cx-a.cx,t.cy-a.cy)*Math.min(a.s,t.s)/cw,dip=Math.min(1.3,far*.8);
 const step=n=>{const q=Math.min(1,(n-t0)/ms),e=q<.5?4*q*q*q:1-Math.pow(-2*q+2,3)/2,s=Math.exp(Math.log(a.s)*(1-e)+Math.log(t.s)*e-dip*Math.sin(Math.PI*e));put(Math.max(s,minS()),a.cx+(t.cx-a.cx)*e,a.cy+(t.cy-a.cy)*e);if(q<1)anim=requestAnimationFrame(step)};anim=requestAnimationFrame(step)}
const homeView=()=>({s:Math.max(minS(),Math.min(ch/H,cw/W*2.1)),cx:cw/W>ch/H*.9?W/2:2330,cy:H/2-40});
const US={b:[735,405,1370,755]};

/* ---------- drawing ---------- */
const halo=(t,x,y,fs,fill='#12233f',edge='#ffffffe6',it='')=>{cx.font=`${it} 800 ${fs}px Nunito,system-ui,sans-serif`;cx.lineWidth=fs*.28;cx.strokeStyle=edge;cx.strokeText(t,x,y);cx.fillStyle=fill;cx.fillText(t,x,y)};
const vis=b=>b[2]*v.s+v.x>-20&&b[0]*v.s+v.x<cw+20&&b[3]*v.s+v.y>-20&&b[1]*v.s+v.y<ch+20;
const tiny=o=>Math.max(o.b[2]-o.b[0],o.b[3]-o.b[1])*v.s<9;
function render(){
 if(!cw||$('#vatlas').hidden)return;const s=v.s,m=st.mode,unit=()=>cx.setTransform(dpr*s,0,0,dpr*s,dpr*v.x,dpr*v.y),fine=()=>cx.setTransform(dpr*s/K,0,0,dpr*s/K,dpr*v.x,dpr*v.y),px=n=>n*K/s;
 cx.setTransform(dpr,0,0,dpr,0,0);cx.fillStyle='#4a8fc8';cx.fillRect(0,0,cw,ch);unit();cx.imageSmoothingQuality='high';
 if(base.complete&&base.naturalWidth)cx.drawImage(base,0,0,W,H);
 if(s*dpr>1.5)for(let i=0;i<8;i++){const x=i%4*1024,y=(i>>2)*1065;if(!vis([x,y,x+1024,y+1065]))continue;let t=tiles[i];if(!t){t=tiles[i]=new Image();t.onload=()=>paint();t.src=`img/atlas-${i>>2}${i%4}.webp`}if(t.complete&&t.naturalWidth)cx.drawImage(t,x,y,1024.4,1065.4)}
 fine();cx.lineJoin=cx.lineCap='round';
 const line=(P,c,w)=>{cx.strokeStyle=c;cx.lineWidth=px(w);cx.stroke(P)},fill=(P,c)=>{cx.fillStyle=c;cx.fill(P)},on=o=>sel===o,seen=o=>st.seen[o.id];
 if(m==='S')for(const o of set('S'))if(vis(o.B)){fill(o.P,seen(o)?'#0f6fc455':'#ffffff14');line(o.P,'#ffffff8c',1)}
 cx.setLineDash([px(7),px(7)]);line(eq,'#ffffff8f',1.4);cx.setLineDash([]);
 const lands=[...D.c,...D.t].filter(o=>vis(o.B));
 for(const o of lands){if(m==='c'){if(seen(o))fill(o.P,(o.id==='ATA'?'#9fd4ff':COL[o.h??o.i%7])+'c4');else fill(o.P,'#fffdf626')}line(o.P,m==='c'?'#1b2f55b8':m==='s'?'#1b2f5566':'#ffffffa8',m==='c'?Math.min(1.6,.7+s*.06):.8)}
 if(m==='s')for(const o of D.s)if(vis(o.B)){fill(o.P,seen(o)?COL[o.h]+'cc':'#fffdf650');line(o.P,'#1b2f55c8',1.1)}
 if(m==='c'||m==='s'||m==='M')fill(lakes,'#8cc4ec');
 if(m==='R'){fill(lakes,'#8cc4ec');line(back,'#3f8fd6a0',Math.min(2,.6+s*.12))}
 if(m==='L'){fill(lakes,'#5fa9e0')}
 for(const o of m==='M'||m==='L'||m==='R'?set(m):[]){if(!vis(o.B))continue;
  if(m==='R'){line(o.P,'#ffffffd9',on(o)?9:5.4);line(o.P,seen(o)?'#0a3fae':'#1672dc',on(o)?6:3)}
  else if(m==='M'){fill(o.P,seen(o)?'#b3261ea6':'#e8432e70');line(o.P,seen(o)?'#7a120c':'#b3261e',1.2)}
  else{fill(o.P,seen(o)?'#0a3fae':'#1672dc');line(o.P,'#ffffff',1.4)}}
 if(game&&game.show){fill(game.show.P,game.show.k==='R'?'#0000':'#22b46ac0');line(game.show.P,'#0f7a44',4)}
 if(sel){if(kind(sel)!=='R')fill(sel.P,'#ffd23f59');if(kind(sel)!=='R'||m!=='R'){line(sel.P,'#12233f',5.5);line(sel.P,'#ffd23f',3)}}
 fill(out,'#0000');cx.fillStyle='#0c3157';cx.fill(out,'evenodd');line(sphere,'#bfe0f7',2);
 cx.setTransform(dpr,0,0,dpr,0,0);cx.textAlign='center';cx.textBaseline='middle';
 const X=p=>p[0]*s+v.x,Y=p=>p[1]*s+v.y,boxes=[],free=(x,y,w,h)=>{const b=[x-w/2,y-h/2,x+w/2,y+h/2];if(b[2]<0||b[0]>cw||b[3]<0||b[1]>ch)return false;if(boxes.some(a=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1]))return false;boxes.push(b);return true};
 const dots=m==='c'?lands.filter(o=>tiny(o)&&(s>.35||o.id==='VAT')):m==='s'?D.s.filter(o=>vis(o.B)&&tiny(o)):m==='L'?set('L').filter(o=>vis(o.B)&&tiny(o)):[];
 for(const o of dots){const r=Math.min(6.5,2.6+s*.7);cx.beginPath();cx.arc(X(o.l),Y(o.l),r,0,7);cx.fillStyle=on(o)?'#ffd23f':seen(o)?COL[o.h??3]:'#fff';cx.fill();cx.lineWidth=1.6;cx.strokeStyle='#12233f';cx.stroke()}
 if(game&&game.type==='find')return;
 if(m==='M')for(const o of set('M'))if(o.pk&&vis(o.B)){const x=X(o.pk),y=Y(o.pk),r=s>1.2||on(o)?7:4;cx.beginPath();cx.moveTo(x,y-r);cx.lineTo(x+r,y+r*.8);cx.lineTo(x-r,y+r*.8);cx.closePath();cx.fillStyle='#fff';cx.fill();cx.lineWidth=2;cx.strokeStyle='#6b140d';cx.stroke();if((s>2||on(o))&&free(x,y+17,cx.measureText(o.pk[2]).width+8,16))halo(o.pk[2],x,y+17,12)}
 const lab=m==='c'?lands.sort((a,b)=>(b.pop?1:0)-(a.pop?1:0)||b.a-a.a):m==='s'?D.s:set(m);
 if(sel&&!lab.includes(sel)&&vis(sel.B))lab.unshift(sel);
 for(const o of lab){if(!vis(o.B)&&!on(o))continue;const w=(o.b[2]-o.b[0])*s,h=(o.b[3]-o.b[1])*s,k=kind(o),n=o.n.replace(/ \(.*/,'');let fs;
  if(k==='c'||k==='t'||k==='s'){fs=Math.max(11,Math.min(23,Math.sqrt(w*h)*.105));cx.font=`800 ${fs}px Nunito,system-ui,sans-serif`;if(!on(o)&&cx.measureText(n).width>w*1.12&&s<(k==='s'?1.6:k==='t'?14:7.5))continue}
  else{fs=Math.max(12,Math.min(21,Math.sqrt(w*h)*(k==='R'?.05:.09)));if(!on(o)&&Math.max(w,h)<(k==='S'?64:k==='L'?16:34)&&s<6)continue}
  cx.font=`800 ${fs}px Nunito,system-ui,sans-serif`;const tw=cx.measureText(n).width+8,x=X(o.l),y=Y(o.l)+(tiny(o)?14:0);if(!on(o)&&!free(x,y,tw,fs*1.3))continue;
  if(k==='S')halo(n,x,y,fs,'#fff','#0b4a86d9','italic');else if(k==='R'||k==='L')halo(n,x,y,fs,'#0a3486','#ffffffeb','italic');else if(k==='M')halo(n,x,y,fs,'#6b140d');else halo(n,x,y,fs)}
 if((m==='c'||m==='s')&&!(game&&game.type==='cap'))for(const o of m==='c'?D.c:D.s)if(o.c&&(on(o)||s>(m==='c'?4.2:2.6))&&vis(o.b)&&!tiny(o)){const x=X(o.c),y=Y(o.c),n=o.cap.split(/ \(|, (?!D)/)[0];cx.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?3.2:7.5;cx.lineTo(x+r*Math.cos(a),y+r*Math.sin(a))}cx.closePath();cx.fillStyle='#e8432e';cx.fill();cx.lineWidth=1.6;cx.strokeStyle='#fff';cx.stroke();
  if(!/^(None|Ramallah is)/.test(n)&&(on(o)||free(x,y+15,n.length*7,14)))halo(n,x,y+16,12.5,'#8c1c10')}
 if(s<1.2&&m!=='s'){const y=Y([0,H/2])-9;halo('Equator',X([1330,0]),y,12,'#fff','#0b4a8699')}
}

/* ---------- finding what was tapped ---------- */
function hit(px,py,strict){const X=(px-v.x)/v.s,Y=(py-v.y)/v.s,m=st.mode;probe.setTransform(1,0,0,1,0,0);
 const inside=L=>L.find(o=>X>=o.B[0]&&X<=o.B[2]&&Y>=o.B[1]&&Y<=o.B[3]&&probe.isPointInPath(o.P,X*K,Y*K));
 const near=(L,r)=>{let best=null,d=r;for(const o of L)if(tiny(o)){const q=Math.hypot(o.l[0]*v.s+v.x-px,o.l[1]*v.s+v.y-py);if(q<d){d=q;best=o}}return best};
 const lands=[...D.c,...D.t];let r=null;
 if(m==='c')r=(!strict&&near(D.c,11))||inside(lands)||near(lands,20);
 else if(m==='s')r=near(D.s,12)||inside(D.s);
 else if(m==='R'){let d=1e9;for(const w of [8,20]){probe.lineWidth=w*K/v.s;probe.lineCap='round';for(const o of set('R'))if(vis(o.B)&&probe.isPointInStroke(o.P,X*K,Y*K)){const a=(o.b[2]-o.b[0])*(o.b[3]-o.b[1]);if(a<d){d=a;r=o}}if(r)break}}
 else{const L=set(m).slice().sort((a,b)=>a.A-b.A);r=near(L,m==='L'?18:0)||inside(L);if(!r&&m==='L'){let d=22;for(const o of L){const q=Math.hypot(o.l[0]*v.s+v.x-px,o.l[1]*v.s+v.y-py);if(q<d){d=q;r=o}}}}
 if(r||strict)return r;
 return inside(D.f.filter(f=>f.k==='L'))||inside(lands)||(probe.isPointInPath(sphere,X*K,Y*K)?inside(set('S').slice().sort((a,b)=>a.A-b.A)):null)}

/* ---------- words ---------- */
const num=n=>n.toLocaleString('en'),big=n=>n>=1e9?(n/1e9).toFixed(2).replace(/0$/,'')+' billion':n>=1e8?Math.round(n/1e6)+' million':n>=1e6?(n/1e6).toFixed(1).replace('.0','')+' million':n>=1e4?'about '+num(Math.round(n/1000)*1000):num(n);
const km=a=>a<10?a+' km²':num(a>5000?Math.round(a/100)*100:Math.round(a))+' km²';
const times=r=>r>=9.5?num(+r.toPrecision(2)):r>=1.95?String(Math.round(r*2)/2).replace('.5','½'):r.toFixed(1);
const flag=(o,w=132)=>{const s=kind(o)==='s',cols=s?10:16,rows=s?5:15+1,h=s?w/1.5:w*.75;return `<i class="flag" role="img" aria-label="Flag" style="width:${w}px;height:${h}px;background:url(img/atlas-${s?'states':'flags'}.webp) ${-(o.i%cols)*w}px ${-Math.floor(o.i/cols)*h}px/${cols*w}px ${rows*h}px"></i>`};
const go_=(id,t)=>`<button class="hop" data-id="${id}">${t||all[id].n}</button>`;
const dl=L=>`<dl>${L.filter(x=>x&&x[1]).map(([a,b])=>`<div><dt>${a}<span class="gap">: </span></dt><dd>${b.replace('<small>','<small><span class="gap">, </span>')}</dd></div>`).join('')}</dl>`;
const top_=(o,extra='')=>`<div class="ahead">${extra}<div><h2>${o.n}</h2>${canRead?`<button id="aread" data-act="read"></button>`:''}</div><button class="ax" data-act="close" aria-label="Close">✕</button></div><p id="amsg" role="status"></p>`;
const compare=(o,h)=>{if(!h||h===o||o.id==='ATA'&&!h)return '';const r=o.a/h.a,p=o.pop/h.pop;const size=r>=1.08?`${o.n} is about ${times(r)} times as big as ${h.n}.`:r<=.93?`${o.n} would fit into ${h.n} about ${times(1/r)} times.`:`${o.n} and ${h.n} are almost the same size.`;
 return size+(o.pop?p>=1.08?` It has about ${times(p)} times as many people.`:p<=.93?` ${h.n} has about ${times(1/p)} times as many people.`:' They have almost the same number of people.':'')};
const homes=()=>`<label class="ahome">Compare with <select id="ahome">${real.map(c=>`<option value="${c.id}"${c.id===st.home?' selected':''}>${c.n}</option>`).join('')}</select></label>`;
const govNow=o=>{const n=new Date();return o.next&&(n.getFullYear()>2027||n.getFullYear()===2027&&(n.getMonth()>0||n.getDate()>=20))};

function show(o,opt={}){hush(true);
 if(game)game=null;sel=o;const k=kind(o);let h;
 if(k==='c'||k==='t'||k==='s')st.seen[o.id]=1;else st.seen[o.id]=1;save();
 if(k==='c'){const ice=o.id==='ATA',hm=all[st.home];
  h=top_(o,flag(o))+dl([['Capital',o.cap],!ice&&['People',`${big(o.pop)}<small>number ${o.rp} of ${real.length} in the world</small>`],['Size',`${km(o.a)}<small>${ice?'':`number ${o.ra} of ${real.length}`}</small>`],...o.d.map(([a,b])=>[a,b]),['Languages',o.lang],['Money',o.cur],['Continent',o.k]])
  +`<section><h3>Did you know?</h3><p>${o.t}</p></section>`+(o.id==='USA'?'<button data-act="states">Explore the 50 states</button>':'')
  +`<section><h3>Side by side</h3>${o===hm?'<p>This is your home country on the map. Choose another one to compare the others with.</p>':`<canvas id="aside" height="190" role="img" aria-label="${o.n} and ${hm.n} drawn at the same scale"></canvas><p>${compare(o,hm)}</p>`}${homes()}</section>`
  +(o.nb.length?`<section><h3>Neighbours</h3><div class="hops">${o.nb.map(n=>go_(n)).join('')}</div></section>`:ice?'':`<section><h3>Neighbours</h3><p>None! ${o.n} has the sea on every side.</p></section>`)
  +(o.d.length>1&&!ice?'<details><summary>But why two leaders?</summary><p>In many countries, one person stands for the whole country, such as a king, a queen or a president. Another, often a prime minister, runs the government every day. In other countries, one person does both jobs.</p></details>':'')
  +(o.note?`<p class="fine">${o.note}</p>`:'')+(ice?'':`<p class="fine">Leaders as of ${D.asof}. They can change, so check the news!</p>`)}
 else if(k==='t'){const w=all[o.o];h=top_(o,flag(o))+dl([['What is it?',w?'A territory, not a country of its own':'A disputed territory'],w&&['Belongs to',go_(w.id)],o.pop&&['People',big(o.pop)],o.a&&['Size',km(o.a)]])+(o.t?`<section><h3>Did you know?</h3><p>${o.t}</p></section>`:'')+(o.note?`<p class="fine">${o.note}</p>`:'')}
 else if(k==='s'){const n=govNow(o),hm=all[st.home];h=top_(o,flag(o,144))+dl([['Capital',o.cap],['Nickname',o.nick],['People',`${big(o.pop)}<small>number ${o.rp} of 50</small>`],['Size',`${km(o.a)}<small>number ${o.ra} of 50</small>`],['Governor',n?o.next:o.gov+(o.next?`<small>${o.next} takes over in January 2027</small>`:'')]])
  +`<section><h3>Did you know?</h3><p>${o.t}</p></section><section><h3>Side by side</h3><canvas id="aside" height="190" role="img" aria-label="${o.n} and ${hm.n} drawn at the same scale"></canvas><p>${compare(o,hm)}</p>${homes()}</section>`+(o.nb.length?`<section><h3>Next door</h3><div class="hops">${o.nb.map(x=>go_(x)).join('')}</div></section>`:'<section><h3>Next door</h3><p>No other state touches it.</p></section>')+`<details><summary>But what is a governor?</summary><p>The USA is made of 50 states. Each one has its own government, with a governor as its leader, and can make many of its own laws. The president leads the whole country.</p></details>`+(n?'':`<p class="fine">Governors as of ${D.asof}.</p>`)}
 else{h=top_(o)+dl(o.d)+`<section><h3>Did you know?</h3><p>${o.t}</p></section>`;const L=set(k),i=L.indexOf(o);h+=`<button data-id="${L[(i+1)%L.length].id}">Next: ${L[(i+1)%L.length].n}</button>`}
 panel.innerHTML=h;panel.scrollTop=0;spokenState();twins(o);list();
 const mode=k==='t'?'c':k;if(st.mode!==mode&&opt.mode!==0){st.mode=mode;save();chips()}
 if(opt.fly!==0){const t=target(o.b,k==='c'||k==='s'||k==='t'?.5:.72);if(k==='c'||k==='t')t.s=Math.min(t.s,Math.max(5.5,300/Math.max(o.b[2]-o.b[0],o.b[3]-o.b[1],20)));fly(t)}else paint();
 if(opt.scroll!==0&&innerWidth<900){const r=panel.getBoundingClientRect();if(r.top>innerHeight*.72)scrollTo({top:scrollY+$('.amap').getBoundingClientRect().top-10,behavior:calm?'auto':'smooth'})}
 if(st.auto&&canRead)readPanel()}
const readPanel=()=>say([...panel.querySelectorAll('h2,h3,dl>div,section>p,summary,details p')]);

/* two shapes at the same scale, from their real areas */
function twins(o){const c=$('#aside'),h=all[st.home];if(!c||!h||h===o)return;const w=c.clientWidth||300;c.width=w*dpr;c.height=190*dpr;const g=c.getContext('2d'),kpu=x=>Math.sqrt(x.a/x.A),dim=x=>[(x.b[2]-x.b[0])*kpu(x),(x.b[3]-x.b[1])*kpu(x)];
 const [a,b]=o.a>=h.a?[o,h]:[h,o],A=dim(a),B=dim(b),side=B[0]>A[0]*.34||B[1]>A[1]*.5,q=side?Math.min((w-50)/(A[0]+B[0]),172/Math.max(A[1],B[1])):Math.min((w-20)/A[0],174/A[1]);
 const put=(x,d,cxx,cy,col,mn)=>{const sc=q*kpu(x)/K;g.save();g.setTransform(dpr,0,0,dpr,0,0);const W_=d[0]*q,H_=d[1]*q;if(Math.max(W_,H_)<mn){g.beginPath();g.arc(cxx,cy,mn/2,0,7);g.fillStyle=col;g.fill()}else{g.beginPath();g.rect(cxx-W_/2-1,cy-H_/2-1,W_+2,H_+2);g.clip();g.translate(cxx-W_/2,cy-H_/2);g.scale(sc,sc);g.translate(-x.b[0]*K,-x.b[1]*K);g.fillStyle=col;g.fill(x.P);g.lineWidth=1.2/sc;g.strokeStyle='#12233f';g.stroke(x.P)}g.restore()};
 const ca='#7cc7e8',cb='#e8432e',n=side?(w-(A[0]+B[0])*q)/3:0;if(side){put(a,A,n+A[0]*q/2,95,ca,4);put(b,B,2*n+A[0]*q+B[0]*q/2,95,cb,4)}else{put(a,A,w/2,95,ca,4);put(b,B,w/2,95,cb,4)}
 g.setTransform(dpr,0,0,dpr,0,0);g.font='800 14px Nunito,system-ui,sans-serif';g.lineWidth=4;g.strokeStyle='#fffdf6';g.textBaseline='top';const L=(t,x,al,col)=>{g.textAlign=al;g.strokeText(t,x,4);g.fillStyle=col;g.fillText(t,x,4)};L(a.n,4,'left','#1a6a92');L(b.n,w-4,'right','#b32a18')}

/* the first page: a passport */
function passport(){hush(true);sel=null;const m=st.mode,L=m==='c'?real:set(m),n=L.filter(o=>st.seen[o.id]).length;
 const bar=(t,L)=>{const d=L.filter(o=>st.seen[o.id]).length;return `<div class="abar"><span>${t}</span><b>${d} of ${L.length}</b><i><i style="width:${d/L.length*100}%"></i></i></div>`};
 panel.innerHTML=`<h2>${n?'My explorer’s passport':'Where will you go first?'}</h2><p>${n?`You have visited ${n===L.length?'every single '+WORD[m]+'. Amazing!':n+' '+(n===1?WORD[m]:{c:'countries',s:'states',M:'mountain ranges',L:'lakes',S:'seas and oceans',R:'rivers'}[m])+' so far.'}`:HOWTO[m]}</p>`+(m==='c'?['Africa','Asia','Europe','North America','South America','Oceania'].map(c=>bar(c,real.filter(o=>o.k===c))).join(''):bar(MODES.find(x=>x[0]===m)[1],L))+`<button data-act="luck">Take me somewhere</button>`;paint()}

/* ---------- lists, search and chips ---------- */
const chips=()=>{document.querySelectorAll('.chips button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===st.mode));$('#ahow').textContent=HOWTO[st.mode];list()};
function list(){const m=st.mode,b=L=>`<div class="hops">${L.map(o=>`<button class="hop${st.seen[o.id]?' was':''}" data-id="${o.id}">${o.n}</button>`).join('')}</div>`;$('.alist summary').textContent={c:'All the countries',s:'All 50 states',M:'All the mountain ranges',L:'All the lakes',S:'All the seas and oceans',R:'All the rivers'}[m];
 $('#alist').innerHTML=m==='c'?['Africa','Asia','Europe','North America','South America','Oceania'].map(c=>`<h3>${c}</h3>${b(real.filter(o=>o.k===c))}`).join('')+`<h3>Antarctica</h3>${b([all.ATA])}<h3>Territories</h3>${b(D.t)}<p>There are 193 countries in the United Nations. We added Vatican City, Palestine, Kosovo and Taiwan, which makes 197. People don’t all agree on the list, or on every border.</p>`:b(set(m))}
const plain=t=>t.normalize('NFD').replace(/[\u0300-\u036f’'`]/g,'').toLowerCase();
const index=[...D.c,...D.t,...D.s,...D.f].map(o=>({o,n:plain(o.n),c:o.cap&&o.id!=='ATA'?plain(o.cap):''}));
function find(){const q=plain($('#aq').value.trim()),r=$('#ares');if(q.length<2){r.innerHTML='';return}
 const score=x=>x.n===q?0:x.n.startsWith(q)?1:x.n.includes(' '+q)?2:x.c.startsWith(q)?3:q.length>2&&x.n.includes(q)?4:9,L=index.map(x=>[score(x),x]).filter(x=>x[0]<9).sort((a,b)=>a[0]-b[0]).slice(0,7);
 r.innerHTML=L.length?L.map(([s,x])=>`<button data-id="${x.o.id}">${x.o.n}<small>${s===3?'its capital is '+x.o.cap.split(' (')[0]:{c:x.o.k||'',t:'territory',s:'US state',M:'mountains',L:'lake',S:'sea',R:'river'}[kind(x.o)]}</small></button>`).join(''):'<p>Nothing found. Try another spelling.</p>'}

/* ---------- games ---------- */
const mix=L=>{L=[...L];for(let i=L.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[L[i],L[j]]=[L[j],L[i]]}return L};
const pool=t=>t==='find'?(st.mode==='c'?real.filter(c=>c.a>110000):set(st.mode).filter(o=>st.mode!=='L'||o.A>1.5)):real.filter(c=>c.pop>2e6&&!(t==='cap'&&/\(|,|None|Ramallah/.test(c.cap)));
function play(t){hush(true);sel=null;if(t!=='find'&&st.mode!=='c'){st.mode='c';chips()}const L=mix(pool(t)).slice(0,8);game={type:t,L,i:0,ok:0,miss:0,show:null};fly(st.mode==='s'?target(US.b,.95):homeView());turn();if(innerWidth<900)scrollTo({top:scrollY+$('.amap').getBoundingClientRect().top-10,behavior:calm?'auto':'smooth'})}
function turn(){const g=game;g.show=null;g.miss=0;g.done=0;$('#atip').textContent='';
 if(g.i>=g.L.length){const n=g.ok,type=g.type;game=null;panel.innerHTML=`<h2>${n} out of ${g.L.length}!</h2><p>${n>=7?'World champion! You know your way around the planet.':n>=4?'Great work, explorer. Play again and beat your score.':'Every explorer gets lost at first. Visit a few places and try again.'}</p><button data-play="${type}">Play again</button><button class="hop" data-act="close">Back to my passport</button>`;paint();return}
 const o=g.L[g.i],head=`<p class="fine">Round ${g.i+1} of ${g.L.length}, ${g.ok} right so far</p>`;
 if(g.type==='find')panel.innerHTML=head+`<h2>Where is ${kind(o)==='c'||kind(o)==='s'?'':'the '}${o.n.replace(/^(Lake|Issyk|Tonl|Missouri$)/,m=>m)}?</h2><p id="gsay" aria-live="polite">Zoom in and tap the right ${WORD[st.mode]}.</p><div class="row"><button data-act="hint">Give me a hint</button><button class="hop" data-act="close">Stop playing</button></div>`;
 else{const same=pool(g.type).filter(c=>c!==o),near=mix(same.filter(c=>c.k===o.k)).slice(0,2),opts=mix([o,...near,...mix(same.filter(c=>!near.includes(c))).slice(0,3-near.length)]);
  panel.innerHTML=head+(g.type==='flag'?`<h2>Whose flag is it?</h2>${flag(o,220)}`:`<h2>What is the capital of ${o.n}?</h2>`)+`<div class="opts">${opts.map(c=>`<button data-ans="${c.id}">${g.type==='flag'?c.n:c.cap}</button>`).join('')}</div><p id="gsay" aria-live="polite"></p><button class="hop" data-act="close">Stop playing</button>`;if(g.type==='cap'){g.show=o;fly(target(o.b,.35))}}
 paint()}
const after=t=>{const g=game;g.done=1;$('#gsay').textContent=t;const b=document.createElement('button');b.dataset.act='turn';b.textContent=g.i+1<g.L.length?'Next':'See my score';$('#gsay').after(b);b.focus({preventScroll:true})};
function guess(o){const g=game,want=g.L[g.i];if(g.done)return;if(o===want){if(!g.miss)g.ok++;st.seen[want.id]=1;save();g.show=want;paint();$('#atip').textContent='Yes!';return after(g.miss?`You found ${want.n}!`:`Yes, first try! That’s ${want.n}.`)}
 g.miss++;if(g.miss>=3){g.show=want;fly(target(want.b,.4));$('#atip').textContent='Here it is!';return after(`Here it is. Now you know where ${want.n} is.`)}const t=o?`That’s ${o.n}. Try again!`:'Not there. Try again!';$('#gsay').textContent=t;$('#atip').textContent=t}
function answer(id,b){const g=game,o=g.L[g.i];if(g.done)return;if(id===o.id){if(!g.miss)g.ok++;b.classList.add('yes');panel.querySelectorAll('[data-ans]').forEach(x=>x.disabled=true);g.show=o;st.seen[o.id]=1;save();fly(target(o.b,.35));after(g.type==='flag'?`Yes, it’s the flag of ${o.n}! Look, it’s here on the map.`:`Yes, ${o.cap} is the capital of ${o.n}.`)}else{g.miss++;b.disabled=true;b.classList.add('nope');$('#gsay').textContent=g.type==='flag'?`No, ${all[id].n} has another one. Try again!`:`No, that’s the capital of ${all[id].n}. Try again!`}}

/* ---------- fingers, mouse and keys ---------- */
const pts=new Map();let moved=0,pinch=0,downAt=0;
const at=e=>{const r=cv.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
cv.addEventListener('pointerdown',e=>{cancelAnimationFrame(anim);try{cv.setPointerCapture(e.pointerId)}catch(x){}pts.set(e.pointerId,at(e));if(pts.size===1){moved=0;downAt=e.timeStamp}else moved=99;pinch=0});
cv.addEventListener('pointermove',e=>{const p=at(e),o=pts.get(e.pointerId);if(!o){if(e.pointerType==='mouse'&&!game){const h=hit(p[0],p[1]);if(h!==hover){hover=h;cv.style.cursor=h?'pointer':'grab';$('#atip').textContent=h?h.n:''}}return}
 if(pts.size===1){moved+=Math.hypot(p[0]-o[0],p[1]-o[1]);if(moved>6){v.x+=p[0]-o[0];v.y+=p[1]-o[1];clamp();paint()}pts.set(e.pointerId,p)}
 else{pts.set(e.pointerId,p);const [a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;if(pinch){v.x+=mx-pinch[1];v.y+=my-pinch[2];zoomAt(d/pinch[0],mx,my)}pinch=[d,mx,my]}});
const up=e=>{const p=pts.get(e.pointerId);if(!p)return;pts.delete(e.pointerId);pinch=0;if(e.type==='pointerup'&&moved<=6&&!pts.size&&e.timeStamp-downAt<900){if(game){if(game.type==='find')guess(hit(p[0],p[1],true));return}const o=hit(p[0],p[1]);if(o)show(o,{mode:0,fly:tiny(o)||kind(o)!=='S'&&Math.max(o.b[2]-o.b[0],o.b[3]-o.b[1])*v.s<60?1:0})}};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);cv.addEventListener('pointerleave',()=>{if(!game)$('#atip').textContent='';hover=null});
cv.addEventListener('wheel',e=>{e.preventDefault();cancelAnimationFrame(anim);const p=at(e);zoomAt(Math.exp(-Math.max(-60,Math.min(60,e.deltaY*(e.deltaMode?16:1)))*(e.ctrlKey?.012:.0045)),p[0],p[1])},{passive:false});
cv.addEventListener('keydown',e=>{const d={ArrowLeft:[60,0],ArrowRight:[-60,0],ArrowUp:[0,60],ArrowDown:[0,-60]}[e.key];if(d){v.x+=d[0];v.y+=d[1];clamp();paint();e.preventDefault()}else if(e.key==='+'||e.key==='=')zoomAt(1.4);else if(e.key==='-')zoomAt(1/1.4);else if(e.key==='Enter'){const o=hit(cw/2,ch/2);if(o&&!game)show(o,{mode:0,fly:0})}});
const mode=k=>{st.mode=k;save();game=null;chips();passport();fly(k==='s'?target(US.b,.95):homeView())};
const luck=()=>{const L=st.mode==='c'?real:set(st.mode),n=L.filter(o=>!st.seen[o.id]&&o!==sel);const P=n.length?n:L;show(P[Math.floor(Math.random()*P.length)])};
$('#vatlas').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.k)mode(d.k);else if(d.zoom!==undefined)+d.zoom?zoomAt(+d.zoom>0?1.7:1/1.7):fly({s:minS(),cx:W/2,cy:H/2});
 else if(d.ans)answer(d.ans,b);else if(d.play)play(d.play);
 else if(d.id){$('#aq').value='';$('#ares').innerHTML='';show(all[d.id]);if(!panel.contains(b))scrollTo({top:scrollY+$('.amap').getBoundingClientRect().top-10,behavior:calm?'auto':'smooth'});panel.focus({preventScroll:true})}
 else if(d.act==='close'){game=null;passport()}else if(d.act==='luck')luck();else if(d.act==='states')mode('s');else if(d.act==='turn'){game.i++;turn()}
 else if(d.act==='hint'){const o=game.L[game.i],b=o.b,w=Math.max(330,(b[2]-b[0])*3),h=w*.7,q=(Math.random()-.5)*w*.3;fly(target([b[0]-w/2+q,b[1]-h/2,b[2]+w/2+q,b[3]+h/2],1));$('#gsay').textContent='It’s somewhere in this part of the map.'}
 else if(d.act==='read')say(null,readPanel)});
$('#vatlas').addEventListener('change',e=>{if(e.target.id==='ahome'){st.home=e.target.value;save();if(sel){const y=panel.scrollTop;show(sel,{fly:0,scroll:0,mode:0});panel.scrollTop=y;$('#ahome').focus({preventScroll:true})}}});
$('#aq').addEventListener('input',find);$('#aq').addEventListener('keydown',e=>{if(e.key==='Enter'){const b=$('#ares button');if(b)b.click()}});
const size=()=>{const r=cv.getBoundingClientRect();if(!r.width)return false;const first=!cw,mid=first?null:[(cw/2-v.x)/v.s,(ch/2-v.y)/v.s];cw=r.width;ch=r.height;cv.width=Math.round(cw*dpr);cv.height=Math.round(ch*dpr);if(first){const t=st.mode==='s'?target(US.b,.95):homeView();v={s:t.s,x:cw/2-t.cx*t.s,y:ch/2-t.cy*t.s}}else{v.x=cw/2-mid[0]*v.s;v.y=ch/2-mid[1]*v.s}clamp();render();return true};
const ro=new ResizeObserver(()=>size());ro.observe(cv);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(paint);
chips();passport();
return {open(){size();paint()},go(id){if(!cw)size();if(all[id])show(all[id])},reset(){st.seen={};game=null;chips();passport()},view:()=>({...v,cw,ch}),all,hit,render};
};
