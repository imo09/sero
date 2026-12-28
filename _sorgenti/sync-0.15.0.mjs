// Aggancia sincro-0.15.0.js al compilato della 0.14.1 (i sorgenti JSX non sono nella repo) e scrive sero-0.15.0.js e index.html.
// Uso, dalla cartella della repo: node _sorgenti/sync-0.15.0.mjs
import fs from 'node:fs';
let s = fs.readFileSync('sero-0.14.1.js', 'utf8');
const r = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(n + ' volte: ' + a.slice(0, 90)); s = s.replace(a, () => b); };
r('Mh="0.14.1"', 'Mh="0.15.0"');
// stile dell'icona
r('*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}', '*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}\n.c-giro .gira{transform-origin:12px 12px;animation:sincro 1.1s linear infinite}\n@keyframes sincro{to{transform:rotate(360deg)}}\n@media (prefers-reduced-motion: reduce){.c-giro .gira{animation:none}}');
// componenti: icona in alto e sezione nelle Impostazioni
r('_s=({left:e,right:a,onHome:t,onSettings:l})=>', `SyA=()=>{let[,n]=(0,T.useState)(0);(0,T.useEffect)(()=>window.SeroSync.ascolta(()=>n(x=>x+1)),[])},
SyI=()=>{SyA();let Y=window.SeroSync;if(!Y.possibile())return null;let[st,fr]=Y.stato(),et=Y.testo("t")+": "+fr;return(0,i.jsx)("button",{className:"sincro",onClick:()=>Y.tocca(),title:et,"aria-label":et,style:{minWidth:44,minHeight:44,display:"flex",alignItems:"center",justifyContent:"center",borderRadius:13,color:c.dim},children:(0,i.jsxs)("svg",{className:"c-"+st,width:24,height:24,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.9,strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":true,children:[(0,i.jsx)("path",{className:"gira",d:"M4.5 9.3A8 8 0 0 1 18.9 8M19 3.8V8h-4.2M19.5 14.7A8 8 0 0 1 5.1 16M5 20.2V16h4.2"}),(0,i.jsx)("circle",{cx:18.5,cy:18.5,r:st==="attesa"?3.6:5.2,fill:st==="attesa"?"none":st==="errore"?c.over:"currentColor",strokeWidth:st==="attesa"?1.8:0}),(0,i.jsx)("path",{d:Y.segni[st],stroke:st==="errore"?"#fff":SyF(),strokeWidth:1.7})]})})},
SyF=()=>c.card,
SyS=()=>{SyA();let Y=window.SeroSync;if(!Y.possibile())return null;let k=Y.collegato(),[st,fr]=Y.stato();return(0,i.jsxs)("div",{id:"sincro",children:[(0,i.jsx)(_,{style:{margin:"18px 0 8px"},children:Y.testo("t")}),(0,i.jsxs)(Me,{children:[(k||st==="errore")&&(0,i.jsx)("div",{style:{fontSize:14,fontWeight:500,color:c.ink,marginBottom:6},children:"Dropbox: "+fr}),(0,i.jsx)(_,{children:Y.testo(k?"icona":"nota")}),(0,i.jsx)("div",{style:{display:"flex",gap:6,marginTop:12},children:k?[(0,i.jsx)(ha,{active:true,onClick:()=>Y.tocca(),style:{flex:1,justifyContent:"center",minHeight:44},children:Y.testo("ora")},"o"),(0,i.jsx)(ha,{onClick:()=>Y.scollega(),style:{flex:1,justifyContent:"center",minHeight:44},children:Y.testo("scollega")},"s")]:(0,i.jsx)(ha,{active:true,onClick:()=>Y.collega(),style:{flex:1,justifyContent:"center",minHeight:44},children:Y.testo("collega")})})]})]})},
_s=({left:e,right:a,onHome:t,onSettings:l})=>`);
r('children:(0,i.jsx)(wt,{size:20,color:c.dim})}),(0,i.jsx)(zh,{onClick:l,', 'children:(0,i.jsx)(wt,{size:20,color:c.dim})}),(0,i.jsx)(SyI,{}),(0,i.jsx)(zh,{onClick:l,');
// Impostazioni: dopo le unità di misura
r('children:f},f))})]})]}),(0,i.jsx)(Me,{style:{marginTop:18,padding:8},children:(0,i.jsxs)("button",{onClick:()=>Qs(!0)', 'children:f},f))})]})]}),(0,i.jsx)(SyS,{}),(0,i.jsx)(Me,{style:{marginTop:18,padding:8},children:(0,i.jsxs)("button",{onClick:()=>Qs(!0)');
// ogni salvataggio segnala cosa è cambiato
r('hintOff:v,screen:e==="splash"?dr.current:e}),300)', 'hintOff:v,screen:e==="splash"?dr.current:e}),window.SeroSync.traccia(SyR.current)},300)');
r('Vi.current=setTimeout(()=>w0({lang:t', 'Vi.current=setTimeout(()=>{w0({lang:t');
// avvisi: un po\' più lunghi quando servono, e a capo sugli schermi stretti
r('let Ho=f=>{ur(f),clearTimeout(or.current),or.current=setTimeout(()=>ur(null),1800)}', 'let Ho=(f,r)=>{ur(f),clearTimeout(or.current),or.current=setTimeout(()=>ur(null),r||1800)}');
r('fontWeight:500,zIndex:60,whiteSpace:"nowrap"', 'fontWeight:500,zIndex:60,width:"max-content",maxWidth:"calc(100vw - 32px)"');
r('children:[(0,i.jsx)(et,{color:c.amber,size:7}),lr]', 'role:"status",children:[(0,i.jsx)(et,{color:c.amber,size:7}),lr]');
// la forma di una lista aperta, usata anche quando arriva da Dropbox
r('TL=f=>{p({id:f.id', 'MT=f=>({id:f.id');
r('id:r.id||Le(),done:!!r.done}))}),Cr(),a("create")}', 'id:r.id||Le(),done:!!r.done}))}),TL=f=>{p(MT(f)),Cr(),a("create")}');
r('DL=()=>{let f=s&&s.id;', `SyR=(0,T.useRef)(null);SyR.current={lang:t,units:D,trip:s,saved:S,customItems:h};(0,T.useEffect)(()=>{window.SeroSync.monta({leggi:()=>SyR.current,dici:f=>Ho(f,3600),apri:()=>{q(!0),setTimeout(()=>{let f=document.getElementById("sincro");f&&f.scrollIntoView({block:"center"})},80)},converti:(f,r,C)=>{let b=r==="kg"?su:1/su,V=Da=>{let X=Ta(Da);return X?fl(X*b,SyR.current.lang,1):Da};return{...f,bags:(f.bags||[]).map(Da=>({...Da,tara:V(Da.tara),limit:V(Da.limit)}))}},applica:f=>{SyR.current={...SyR.current,saved:f.saved,customItems:f.customItems},y(f.saved),x(f.customItems),f.trip!==void 0&&(SyR.current.trip=f.trip,p(f.trip&&MT(f.trip)),f.trip||a(r=>r==="splash"?(dr.current="start",r):"start"))}})},[]);let DL=()=>{let f=s&&s.id;`);
s = s.replace(',SyR=(0,T.useRef)(null);SyR.current=', ';let SyR=(0,T.useRef)(null);SyR.current=');
fs.writeFileSync('sero-0.15.0.js', s);
fs.writeFileSync('index.html', fs.readFileSync('index.html', 'utf8').replace(/ {2}<script src="\.\/sero-0\.14\.1\.js"><\/script>/, '  <script src="./sincro-0.15.0.js"></script>\n  <script src="./sero-0.15.0.js"></script>'));
console.log('sero-0.15.0.js', s.length);
