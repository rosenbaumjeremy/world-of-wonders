/* The Famous people tab. index.html loads this file (and people-data.js) the first time the tab is opened. */
window.People=({st,save,calm,say,hush,canRead,spokenState,toMap})=>{
const {groups,list}=window.PEOPLE,$=q=>document.querySelector(q),dlg=$('#pdlg'),body=$('#pbody'),bar=$('#pbar');
const LAND={ITA:'Italy',GBR:'the United Kingdom',POL:'Poland',DEU:'Germany',TZA:'Tanzania',FRA:'France',USA:'the USA',MAR:'Morocco',IRL:'Ireland',AUT:'Austria',NLD:'the Netherlands',MEX:'Mexico',BRA:'Brazil',ISR:'Israel',IND:'India',ZAF:'South Africa',PAK:'Pakistan'};
st.met=st.met||{};let cur=null,game=null;
/* from and to: the years somebody lived, as numbers */
list.forEach(p=>{const y=p.y.match(/\d+/g).map(Number),bce=/BCE/.test(p.y);p.from=bce?-y[0]:y[0];p.to=bce?-y[1]:y[1]||new Date().getFullYear()});
const pic=p=>`<span class="ppic" style="--b:${p.bg};--x:${p.i%6*20}%;--y:${Math.floor(p.i/6)*25}%"><i></i></span>`;
const mix=a=>a.map(x=>[Math.random(),x]).sort((p,q)=>p[0]-q[0]).map(x=>x[1]);
function draw(){$('#vpeople').innerHTML=`<div class="pwrap"><div class="phead"><p>Thirty people who were curious, brave or stubborn enough to change something. Tap one to hear the story. Can you guess whose thing is in each picture?</p><button data-game="1">Play “Who am I?”</button></div>${groups.map(([g,n])=>`<section><h2>${n}</h2><div class="pgrid" style="margin-top:12px">${list.filter(p=>p.g===g).map(p=>`<button class="pcard" data-p="${p.id}">${pic(p)}${st.met[p.id]?'<small class="met" style="color:#fff">Met</small>':''}<span><b>${p.n}</b><small>${p.y}</small><em>${p.tease}</em></span></button>`).join('')}</div></section>`).join('')}</div>`}
/* people whose lives overlapped by at least ten years, the closest in age first */
const together=p=>list.filter(q=>q!==p&&Math.min(p.to,q.to)-Math.max(p.from,q.from)>=10).sort((a,b)=>Math.abs(a.from-p.from)-Math.abs(b.from-p.from)).slice(0,5);
const up=()=>{if(!dlg.open)dlg.showModal();dlg.scrollTop=0};
const hero=(p,q)=>$('#phero').innerHTML=(p?pic(p):`<span class="ppic ask" style="--b:#7a3f9d"><b style="font:400 96px/1 'Lilita One',sans-serif;color:#fff">?</b></span>`)+'<button class="pshut" data-shut="1">Back</button>';
function show(id){const p=list.find(x=>x.id===id),t=together(p),nx=list[(p.i+1)%list.length];hush(true);game=null;cur=p;st.met[id]=1;save();hero(p);
 bar.innerHTML=canRead?'<button id="pread" data-read="1"></button><p id="pmsg" role="status"></p>':'';spokenState();
 body.innerHTML=`<div><h2 id="pname" tabindex="-1">${p.n}</h2><p class="pjob">${p.job}, ${p.y}</p></div>
<section><h3>As a child</h3><p>${p.kid}</p></section>
<section><h3>The story</h3>${p.s.map(x=>`<p>${x}</p>`).join('')}</section>
<section><h3>A life in dates</h3><ol class="pline">${p.dates.map(([a,b])=>`<li><b>${a}<span class="gap">: </span></b>${b}</li>`).join('')}</ol></section>
<section class="pfact"><h3>Did you know?</h3><p>${p.fact}</p></section>
<section class="pthink"><h3>Think about it</h3><p>${p.think}</p></section>
<section class="quiz"><h3>Quick quiz</h3><p>${p.zq}</p><div class="opts">${p.zo.map((o,i)=>`<button data-z="${i}">${o}</button>`).join('')}</div><p class="zs" id="pz" aria-live="polite"></p></section>
${t.length?`<section><h3>Alive at the same time</h3><div class="hops">${t.map(q=>`<button class="hop" data-p="${q.id}">${q.n}</button>`).join('')}</div></section>`:'<section><h3>Alive at the same time</h3><p>Nobody else in this collection! All the others were born much later or lived much earlier.</p></section>'}
<div class="row"><button data-map="${p.c}">See ${LAND[p.c]} on the map</button><button data-p="${nx.id}">Next: ${nx.n}</button></div>`;
 up();$('#pname').focus({preventScroll:true});if(st.auto&&canRead)read()}
const read=()=>say([...body.querySelectorAll('h2,h3,section>p:not(.zs),.pjob,.pline li,.quiz .opts button')]);
/* the guessing game */
function play(){hush(true);cur=null;game={L:mix(list).slice(0,8),i:0,ok:0};turn()}
function turn(){const g=game;bar.innerHTML='';
 if(g.i>=g.L.length){hero(null);body.innerHTML=`<h2 id="pname" tabindex="-1">${g.ok} out of ${g.L.length}!</h2><p>${g.ok>=7?'Incredible! You know these people like old friends.':g.ok>=4?'Very good! Read a few more stories and try again.':'Many of them are still strangers. Go and meet them, and then play again.'}</p><div class="row"><button data-game="1">Play again</button><button data-shut="1">Back to everyone</button></div>`;up();$('#pname').focus({preventScroll:true});return}
 const p=g.L[g.i];g.miss=0;g.n=1;g.done=0;hero(null);const same=mix(list.filter(q=>q!==p&&q.g===p.g)).slice(0,2),rest=mix(list.filter(q=>q!==p&&!same.includes(q))).slice(0,1);
 g.clues=[p.tease,`${p.id==='malala'?'Born in 1997, and still alive':p.id==='archimedes'?'Lived more than 2,200 years ago':'Lived '+p.y.replace('–',' to ').replace('to vanished','until vanishing in').replace(/^/,'from ')}.`,`People could say: ${p.job[0].toLowerCase()+p.job.slice(1)}.`];
 body.innerHTML=`<p class="pjob">Round ${g.i+1} of ${g.L.length}, ${g.ok} right so far</p><h2 id="pname" tabindex="-1">Who am I?</h2><div id="pclues" style="display:grid;gap:10px" aria-live="polite"></div><div class="opts">${mix([p,...same,...rest]).map(q=>`<button data-who="${q.id}">${q.n}</button>`).join('')}</div><p id="pz" class="zs" aria-live="polite"></p><div class="row" id="pnext"><button data-clue="1">Another clue</button></div>`;clues();up();$('#pname').focus({preventScroll:true})}
const clues=()=>{const g=game;$('#pclues').innerHTML=g.clues.slice(0,g.n).map(c=>`<p class="pclue">${c}</p>`).join('');const b=body.querySelector('[data-clue]');if(b&&g.n>=3)b.remove()};
function guess(b){const g=game,p=g.L[g.i];if(g.done)return;b.disabled=true;if(b.dataset.who!==p.id){g.miss++;b.classList.add('nope');b.style.opacity=.5;$('#pz').textContent='Not this one. Try again!';if(g.n<3){g.n++;clues()}return}
 g.done=1;if(!g.miss)g.ok++;b.style.cssText='background:#1f7d54;color:#fff';body.querySelectorAll('[data-who]').forEach(x=>x.disabled=true);hero(p);$('#pz').textContent=g.miss?`Yes, it’s ${p.n}!`:`Yes, first try! It’s ${p.n}.`;$('#pnext').innerHTML=`<button data-turn="1">${g.i+1<g.L.length?'Next':'See my score'}</button><button class="hop" data-p="${p.id}">Read the story</button>`;$('#pnext button').focus({preventScroll:true})}
const shut=()=>{hush(true);if(dlg.open)dlg.close()};
$('#vpeople').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.game)play();else if(b.dataset.p)show(b.dataset.p)});
dlg.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return e.target===dlg&&shut();const d=b.dataset;
 if(d.shut)shut();else if(d.game)play();else if(d.turn){game.i++;turn()}else if(d.clue){game.n++;clues()}else if(d.who)guess(b);else if(d.p)show(d.p);else if(d.read)say(null,read);
 else if(d.map){shut();toMap(d.map)}
 else if(d.z){const ok=+d.z===cur.zi;b.disabled=true;b.classList.add(ok?'yes':'nope');$('#pz').textContent=ok?'Correct! You were paying attention.':'Not this one. Have another go.';if(ok)[...b.parentNode.children].forEach(x=>x.disabled=true)}});
dlg.addEventListener('close',()=>{hush(true);const id=cur&&cur.id;game=null;draw();const b=id&&$(`#vpeople [data-p=${id}]`);if(b&&!$('#vpeople').hidden)b.focus({preventScroll:true})});
draw();
return {open:draw,reset(){st.met={};draw()}};
};
