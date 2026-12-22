import {createRequire} from 'module';import fs from 'fs';const require=createRequire(import.meta.url);
globalThis.window={};eval(fs.readFileSync('../world-of-wonders/atlas-data.js','utf8'));const D=window.ATLAS;
const React=require('react'),{renderToStaticMarkup:r}=require('react-dom/server');
let h='';D.fl.forEach((f,i)=>{const p=`node_modules/flag-icons/flags/4x3/${f}.svg`;if(!fs.existsSync(p))console.log('no flag',f);h+=`<img style="left:${i%16*160}px;top:${(i>>4)*120}px" width=160 height=120 src="${p}">`});
fs.writeFileSync('fl.html',`<style>body{margin:0;background:#0000}img{position:absolute;object-fit:fill}</style>${h}`);
let u='';for(let i=0;i<D.s.length;i++){const s=D.s[i],code=s.id.slice(3),m=await import(`./uf/Flag${code}.mjs`);u+=`<div style="position:absolute;left:${i%10*180}px;top:${(i/10|0)*120}px;width:180px;height:120px;overflow:hidden">${r(React.createElement(m.default,{width:180,height:120,preserveAspectRatio:'none',style:{border:0,background:'none'}}))}</div>`}
fs.writeFileSync('us.html','<style>body{margin:0}</style>'+u);console.log(D.fl.length)
