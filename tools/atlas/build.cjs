// Builds atlas-data.js. Run from a folder that has the npm packages and Natural Earth files listed in README.md:
//   node path/to/tools/atlas/build.cjs
const fs=require('fs'),path=require('path'),here=__dirname,out=path.join(here,'../..'),cwd=process.cwd();
const req=m=>require(require.resolve(m,{paths:[cwd]})),geo=f=>JSON.parse(fs.readFileSync(path.join(cwd,f)));
const tc=req('topojson-client'),ts=req('topojson-simplify'),{geoPath}=req('d3-geo'),{geoNaturalEarth1}=(()=>{try{return req('d3-geo')}catch(e){return {}}})();
const poly=(m=>m.default||m)(req('polylabel')),wc=req('world-countries'),T=f=>fs.readFileSync(path.join(here,f),'utf8').trim().split('\n').map(l=>l.split('#'));
const W=4096,H=2130,K=20,proj=geoNaturalEarth1().scale(748.7063821).translate([W/2,H/2]).precision(.25),gp=geoPath(proj);
const r1=v=>Math.round(v*10)/10,pt=(lon,lat)=>proj([lon,lat]).map(r1);

/* ---------- geometry helpers ---------- */
const ringsOf=g=>{const R=[];let c=null;gp.context({beginPath(){},moveTo(x,y){c=[[x,y]];R.push(c)},lineTo(x,y){c.push([x,y])},closePath(){c.closed=1},arc(){}})(g);gp.context(null);return R};
const rdp=(p,e)=>{if(p.length<3)return p;const k=new Uint8Array(p.length);k[0]=k[p.length-1]=1;const s=[[0,p.length-1]];while(s.length){const [a,b]=s.pop();let m=0,mi=0;const [x1,y1]=p[a],[x2,y2]=p[b],dx=x2-x1,dy=y2-y1,L=Math.hypot(dx,dy);for(let i=a+1;i<b;i++){const d=L?Math.abs(dy*(p[i][0]-x1)-dx*(p[i][1]-y1))/L:Math.hypot(p[i][0]-x1,p[i][1]-y1);if(d>m){m=d;mi=i}}if(m>e){k[mi]=1;s.push([a,mi],[mi,b])}}return p.filter((_,i)=>k[i])};
const area=p=>{let a=0;for(let i=0,j=p.length-1;i<p.length;j=i++)a+=(p[j][0]-p[i][0])*(p[j][1]+p[i][1]);return a/2};
const enc=R=>R.map(p=>{let x=0,y=0,s='',n=0;p.forEach(([a,b],i)=>{const X=Math.round(a*K),Y=Math.round(b*K);if(!i){s='M'+X+' '+Y+'l'}else{const dx=X-x,dy=Y-y;if(!dx&&!dy)return;s+=(n&&dx>=0?' ':'')+dx+(dy>=0?' ':'')+dy;n++}x=X;y=Y});return n<(p.closed?2:1)?'':s+(p.closed?'z':'')}).join('');
const box=p=>p.reduce((b,[x,y])=>[Math.min(b[0],x),Math.min(b[1],y),Math.max(b[2],x),Math.max(b[3],y)],[1e9,1e9,-1e9,-1e9]);
const main=(R,near=.35)=>{const L=R.map(p=>({p,a:Math.abs(area(p)),b:box(p)})).sort((a,b)=>p2(b)-p2(a));let B=[...L[0].b],go=true;const used=new Set([0]);while(go){go=false;const d=Math.hypot(B[2]-B[0],B[3]-B[1])*near;L.forEach((o,i)=>{if(used.has(i)||o.a<L[0].a*.002&&L[0].a>30)return;const g=Math.hypot(Math.max(0,o.b[0]-B[2],B[0]-o.b[2]),Math.max(0,o.b[1]-B[3],B[1]-o.b[3]));if(g<=d){used.add(i);B=[Math.min(B[0],o.b[0]),Math.min(B[1],o.b[1]),Math.max(B[2],o.b[2]),Math.max(B[3],o.b[3])];go=true}})}return B.map(r1)};
const p2=o=>o.a||Math.hypot(o.b[2]-o.b[0],o.b[3]-o.b[1]);
const lab=R=>{const p=[...R].sort((a,b)=>Math.abs(area(b))-Math.abs(area(a)))[0];const q=poly([p],.2);return [r1(q[0]),r1(q[1])]};
const shape=(g,e=0)=>{let R=ringsOf(g);if(e)R=R.map(p=>{const q=rdp(p,e);q.closed=p.closed;return q});return {R,p:enc(R)}};

/* ---------- countries ---------- */
const topo=JSON.parse(JSON.stringify(req('world-atlas/countries-10m.json'))),G=topo.objects.countries.geometries;
const byNum=Object.fromEntries(wc.map(c=>[c.ccn3,c.cca3]));
const special={Kosovo:'UNK',Somaliland:'SOM','N. Cyprus':'CYP','Cyprus U.N. Buffer Zone':'CYP',Dhekelia:'CYP',Akrotiri:'CYP','USNB Guantanamo Bay':'CUB',Baikonur:'KAZ','Siachen Glacier':'IND','Indian Ocean Ter.':'AUS','Coral Sea Is.':'AUS','Clipperton I.':'FRA'};
const code=g=>special[g.properties.name]||(g.properties.name.startsWith('Ashmore')?'AUS':byNum[g.id]);
const small=new Set(wc.filter(c=>c.area<15000).map(c=>c.cca3));
const pre=ts.presimplify(topo,ts.sphericalTriangleArea);
const boost=(g,k)=>{const w=a=>Array.isArray(a)?a.forEach(w):pre.arcs[a<0?~a:a].forEach(p=>{if(isFinite(p[2]))p[2]*=k});w(g.arcs||[])};
pre.objects.countries.geometries.forEach(g=>{const c=code(g);if(small.has(c))boost(g,60);if(c==='ATA')boost(g,.12);if(c==='GRL'||c==='CAN')boost(g,.45)});
const st=ts.simplify(pre,1.3e-7),groups={};
for(const g of st.objects.countries.geometries){const c=code(g);if(!c)continue;(groups[c]=groups[c]||[]).push(g)}
// Crimea: the UN General Assembly counts it as part of Ukraine
{const ru=groups.RUS[0],keep=[];for(const a of ru.arcs){const f=tc.feature(st,{type:'Polygon',arcs:a}),r=f.geometry.coordinates[0],cx=r.reduce((s,p)=>s+p[0],0)/r.length,cy=r.reduce((s,p)=>s+p[1],0)/r.length;if(cx>32.4&&cx<36.7&&cy>44.3&&cy<46.3){groups.UKR.push({type:'Polygon',arcs:a});console.log('Crimea part moved')}else keep.push(a)}ru.arcs=keep}

const owner={GRL:'DNK',FRO:'DNK',ALA:'FIN',PRI:'USA',VIR:'USA',GUM:'USA',ASM:'USA',MNP:'USA',UMI:'USA',HKG:'CHN',MAC:'CHN',NCL:'FRA',PYF:'FRA',WLF:'FRA',SPM:'FRA',BLM:'FRA',MAF:'FRA',ATF:'FRA',ABW:'NLD',CUW:'NLD',SXM:'NLD',COK:'NZL',NIU:'NZL',TKL:'NZL',NFK:'AUS',HMD:'AUS',GIB:'GBR',BMU:'GBR',CYM:'GBR',TCA:'GBR',VGB:'GBR',AIA:'GBR',MSR:'GBR',SHN:'GBR',FLK:'GBR',SGS:'GBR',IOT:'GBR',PCN:'GBR',JEY:'GBR',GGY:'GBR',IMN:'GBR'};
const O=JSON.parse(fs.readFileSync(path.join(here,'facts.json'))),pop=O.pop;
const text=Object.fromEntries(T('countries.txt').map(([c,l,t])=>[c,{lead:l.split(';').map(x=>{const i=x.indexOf(':');return [x.slice(0,i),x.slice(i+1)]}),t}]));
const places=geo('ne_10m_populated_places_simple.json').features.map(f=>f.properties);
const strip=s=>s.normalize('NFD').replace(/[^A-Za-z]/g,'').toLowerCase();
const contOf=c=>O.cont[c.cca3]||(c.region==='Americas'?(c.subregion==='South America'?'South America':'North America'):c.region);
const C=[],Tt=[];let miss=[];
for(const [id,gs] of Object.entries(groups)){
 const c=wc.find(x=>x.cca3===id),{R,p}=shape(tc.merge(st,gs)),rec={id,n:O.name[id]||c.name.common,f:c.cca2.toLowerCase(),p,b:main(R),l:null,k:contOf(c),a:O.area[id]||c.area};
 if(id==='UNK')rec.f='xk';
 rec.l=O.label[id]?pt(...O.label[id]):lab(R);
 if(id==='KIR')rec.b=[...rec.l,...rec.l];
 if(text[id]){
  rec.t=text[id].t;rec.d=text[id].lead;if(id!=='ATA'){rec.pop=pop[id];if(!pop[id])miss.push('pop '+id)}
  rec.cap=O.cap[id]||c.capital[0]||'';rec.lang=O.lang[id]||Object.values(c.languages).join(', ');rec.cur=O.cur[id]||Object.values(c.currencies).map(x=>x.name.replace(/^./,m=>m.toUpperCase())).join(', ');
  rec.nb=(O.nb[id]||c.borders).filter(b=>text[b]);
  const nm=strip(rec.cap.split(/[(,]/)[0]),A3=id==='UNK'?'KOS':id==='PSE'?'PSX':id==='SSD'?'SDS':id;let q=O.capAt[id]?{longitude:O.capAt[id][0],latitude:O.capAt[id][1]}:places.find(x=>x.adm0_a3===A3&&(strip(x.name)===nm||strip(x.nameascii)===nm))||places.find(x=>x.adm0_a3===A3&&x.featurecla==='Admin-0 capital');
  if(q)rec.c=pt(q.longitude,q.latitude);else if(id!=='ATA')miss.push('cap '+id);
  if(O.note[id])rec.note=O.note[id];C.push(rec)}
 else{rec.o=owner[id]||'';rec.pop=pop[id]||0;rec.t=O.terr[id]||'';if(id==='ESH')rec.note=O.note.ESH;if(!rec.o&&id!=='ESH')miss.push('owner '+id);Tt.push(rec)}
}
for(const id in text)if(!groups[id])miss.push('shape '+id);
const rank=(k,s)=>[...C].filter(c=>c.id!=='ATA').sort((a,b)=>b[k]-a[k]).forEach((c,i)=>c[s]=i+1);rank('pop','rp');rank('a','ra');
// colours so that neighbours differ
C.sort((a,b)=>b.nb.length-a.nb.length);C.forEach((c,i)=>{const no=new Set(c.nb.map(n=>C.find(x=>x.id===n)?.h));let h=i%7,k=0;while(no.has(h)&&k++<7)h=(h+1)%7;c.h=h});

/* ---------- US states ---------- */
const us=JSON.parse(JSON.stringify(req('us-atlas/states-10m.json'))),up=ts.simplify(ts.presimplify(us,ts.sphericalTriangleArea),2.4e-8),abbr=O.abbr,S=[];
const stx=Object.fromEntries(T('states.txt').map(x=>[x[0],x]));
const usg=Object.fromEntries(us.objects.states.geometries.map(g=>[g.properties.name,g]));
const arcs=g=>{const s=new Set(),w=a=>Array.isArray(a)?a.forEach(w):s.add(a<0?~a:a);w(g.arcs);return s};
for(const g of up.objects.states.geometries){const n=g.properties.name,id=abbr[n];if(!id)continue;const {R,p}=shape(tc.feature(up,g)),x=stx[id],q=places.find(y=>y.adm0_a3==='USA'&&/capital/.test(y.featurecla)&&strip(y.name)===strip(x[1]))||places.find(y=>y.adm0_a3==='USA'&&y.adm1name===n&&/Admin-1 capital/.test(y.featurecla));
 if(!q)miss.push('state cap '+id);const A=arcs(g);
 S.push({id:'US-'+id,n,cap:x[1],nick:x[2],t:x[3],pop:O.spop[id],a:O.sarea[id],gov:O.gov[id],next:O.next[id],p,b:main(R),l:O.slabel[id]?pt(...O.slabel[id]):lab(R),c:q&&pt(q.longitude,q.latitude),nb:up.objects.states.geometries.filter(o=>o!==g&&abbr[o.properties.name]&&[...arcs(o)].some(a=>A.has(a))).map(o=>'US-'+abbr[o.properties.name])})}
for(const [k,s] of [['pop','rp'],['a','ra']])[...S].sort((a,b)=>b[k]-a[k]).forEach((c,i)=>c[s]=i+1);
S.forEach((c,i)=>{const no=new Set(c.nb.map(n=>S.find(x=>x.id===n)?.h));let h=i%7,k=0;while(no.has(h)&&k++<7)h=(h+1)%7;c.h=h});

/* ---------- mountains, lakes, seas, rivers ---------- */
const nm=f=>f.properties.NAME||f.properties.name||'',clean=f=>f.filter(x=>x.geometry);
const src={M:clean([...geo('ne_10m_geography_regions_polys.json').features]),L:clean(geo('ne_10m_lakes.json').features),S:clean(geo('ne_50m_geography_marine_polys.json').features),R:clean(geo('ne_10m_rivers_lake_centerlines.json').features)};
const mid=g=>{const f=[];const w=a=>typeof a[0]==='number'?f.push(a):a.forEach(w);w(g.coordinates);const xs=f.map(p=>p[0]);return (Math.min(...xs)+Math.max(...xs))/2};
// long straight edges in the sea outlines follow parallels, so add points along them (d3 would take the great circle)
const dense=c=>typeof c[0][0]==='number'?c.flatMap((q,i)=>{if(!i)return [q];const o=c[i-1],n=Math.ceil(Math.max(Math.abs(q[0]-o[0]),Math.abs(q[1]-o[1]))/2);return Array.from({length:n||1},(_,k)=>[o[0]+(q[0]-o[0])*(k+1)/(n||1),o[1]+(q[1]-o[1])*(k+1)/(n||1)])}):c.map(dense);
src.S.forEach(f=>f.geometry.coordinates=dense(f.geometry.coordinates));
const F=T('features.txt').map(([k,id,n,s,nums,t,pk])=>{let S_=src[k];if(s.startsWith('sea:')){S_=src.S;s=s.slice(4)}
 const fs_=s.split('+').flatMap(x=>{const [name,lon]=x.split('@'),r=S_.filter(f=>nm(f)===name&&(lon===undefined||Math.abs(mid(f.geometry)-lon)<9));if(!r.length)miss.push(`${id}: ${name}`);return r});
 if(id==='stlawrence')fs_.push({geometry:{type:'LineString',coordinates:[[-76.5,44.2],[-75.5,44.7],[-74.7,45],[-73.5,45.5],[-73.1,46.05],[-72.5,46.35],[-71.2,46.82],[-70.4,47.1]]}}); // missing in the source
 if(!fs_.length)return null;
 const {R,p}=shape({type:'GeometryCollection',geometries:fs_.map(f=>f.geometry)},{M:.35,L:.05,S:.35,R:.12}[k]);
 const rec={id:k+'-'+id,k,n,d:nums.split(';').map(x=>{const i=x.indexOf(':');return [x.slice(0,i),x.slice(i+1)]}),t,p,b:main(R,k==='R'?1:.35)};
 if(k==='R'){const L=[...R].sort((a,b)=>b.length-a.length)[0];rec.l=L[L.length>>1].map(r1)}else rec.l=O.flabel[id]?pt(...O.flabel[id]):lab(R);
 if(pk){const [la,lo,name]=pk.split(',');rec.pk=[...pt(+lo,+la),name]}return rec}).filter(Boolean);
const used=new Set(F.filter(f=>f.k==='R').flatMap(f=>f.p));
const back=shape({type:'GeometryCollection',geometries:src.R.filter(f=>f.properties.scalerank<=5).map(f=>f.geometry)},.25).p;
const lakes=shape({type:'GeometryCollection',geometries:src.L.filter(f=>f.properties.scalerank<=3||/Van|Geneva|Sevan|Nasser|Volta|Toba|Galilee|Titicaca|Kivu/.test(nm(f))).map(f=>f.geometry)},.08).p;
const sphere=enc(ringsOf({type:'Sphere'}));
const D={W,H,K,asof:'December 2026',sphere,back,lakes,c:C.sort((a,b)=>a.n.localeCompare(b.n)),t:Tt.sort((a,b)=>a.n.localeCompare(b.n)),s:S.sort((a,b)=>a.n.localeCompare(b.n)),f:F,eq:enc(ringsOf({type:'LineString',coordinates:[[-179.9,0],[-90,0],[0,0],[90,0],[179.9,0]]}))};
D.fl=[...D.c,...D.t].map(x=>x.f);
fs.writeFileSync(path.join(out,'atlas-data.js'),'/* Built by tools/atlas/build.cjs. Shapes: Natural Earth and US Census, simplified. */\nwindow.ATLAS={\n'+Object.entries(D).map(([k,v])=>JSON.stringify(k)+':'+(Array.isArray(v)&&typeof v[0]==='object'?'[\n'+v.map(x=>JSON.stringify(x)).join(',\n')+'\n]':JSON.stringify(v))).join(',\n')+'\n};\n');
const kb=x=>(JSON.stringify(x).length/1024|0)+'K';console.log('countries',D.c.length,kb(D.c),'terr',D.t.length,kb(D.t),'states',D.s.length,kb(D.s),'features',F.length,kb(F),'back',kb(back),'lakes',kb(lakes));console.log('missing:',miss.join(' | ')||'none');
F.filter(f=>f.k==='R'||f.k==='M').forEach(f=>{const w=f.b[2]-f.b[0],h=f.b[3]-f.b[1];process.stdout.write(`${f.n} ${w|0}x${h|0}; `)});
