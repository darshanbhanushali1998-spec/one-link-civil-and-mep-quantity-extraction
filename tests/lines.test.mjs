/* A made-up beam plan as PDF, with real text and with letters drawn as lines. Known answer: 6 bays of 5000 between 400 columns, 230x450, plus 4 cross beams of 4000. */
import{createRequire}from'module';import fs from'fs';const rq=createRequire(import.meta.url),pdfjs=rq('pdfjs-dist/legacy/build/pdf.js');
globalThis.document??={};const V=await import('../pdfvec.js'),A=await import('../cad.js'),Cl=rq('../lib/clipper.js');
const mm=72/25.4,S=100; /* paper mm, y up */
function make({text,skip=[],rot=0}){let o='0.3 w\n';const P=(x,y)=>`${(x*mm).toFixed(3)} ${(y*mm).toFixed(3)}`,
 ln=(a,b,c,d)=>o+=`${P(a,b)} m ${P(c,d)} l S\n`,rc=(x,y,w,h)=>o+=`${P(x,y)} m ${P(x+w,y)} l ${P(x+w,y+h)} l ${P(x,y+h)} l h f\n`,
 say=(s,x,y,v)=>{if(text){const c=v?`0 1 -1 0`:`1 0 0 1`;o+=`BT /F1 ${2.5*mm/.72} Tf ${c} ${P(x,y)} Tm (${s}) Tj ET\n`;return}let k=0;for(const ch of s){if(ch==='-'){const q=[[k+.4,1.2],[k+1.3,1.2]].map(([a,b])=>v?P(x-b,y+a):P(x+a,y+b));o+=`${q[0]} m ${q[1]} l S\n`;k+=2;continue}const g=V.FONT.find(f=>f[0]===ch);for(const l of g[1])o+=l.map(([a,b],i)=>{a=k+a*2.5;b*=2.5;return(v?P(x-b,y+a):P(x+a,y+b))+(i?' l':' m')}).join(' ')+' S\n';k+=Math.max(...g[1].flat().map(p=>p[0]))*2.5+.6}};
 const X=[40,90,140,190],Y=[60,100],h=1.15;for(const x of X)for(const y of Y)rc(x-2,y-2,4,4);
 let n=1;for(const y of Y){ln(X[0],y-h,X[3],y-h);ln(X[0],y+h,X[3],y+h);for(let i=0;i<3;i++,n++)if(!skip.includes(n))say(`PB${n}-230x450`,X[i]+14,y+2.2)}
 for(const x of X){ln(x-h,Y[0],x-h,Y[1]);ln(x+h,Y[0],x+h,Y[1]);say(`PB${n++}-230x450`,x-2.2,Y[0]+10,1)}
 for(let i=0;i<3;i++){ln(X[i],45,X[i+1],45);say('5000',X[i]+22,45.8)}ln(30,Y[0],30,Y[1]);say('4000',29.2,77,1);
 const ob=['<</Type/Catalog/Pages 2 0 R>>','<</Type/Pages/Kids[3 0 R]/Count 1>>',`<</Type/Page/Parent 2 0 R/Rotate ${rot}/MediaBox[0 0 ${240*mm} ${150*mm}]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>`,`<</Length ${o.length}>>stream\n${o}\nendstream`,'<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>'];
 let s='%PDF-1.4\n',at=[];ob.forEach((b,i)=>{at.push(s.length);s+=`${i+1} 0 obj${b}endobj\n`});const x=s.length;return s+`xref\n0 6\n0000000000 65535 f \n${at.map(a=>String(a).padStart(10,'0')+' 00000 n \n').join('')}trailer<</Size 6/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`}
/* same as pdfSource.items in app.js */
async function items(page){const m=.3527777,v=page.getViewport({scale:1}),t=await page.getTextContent(),out=[];for(const i of t.items){if(!i.str?.trim())continue;const T=pdfjs.Util.transform(v.transform,i.transform),h=Math.hypot(T[2],T[3])*m*.72,w=i.width*m,a=Math.atan2(-T[1],T[0]),x=T[4]*m+w/2*Math.cos(a)-h/2*Math.sin(a),y=T[5]*m-w/2*Math.sin(a)-h/2*Math.cos(a);out.push({s:i.str.trim(),x,y,r:a,h,w})}return out}
let bad=0;const ok=(c,m)=>{if(!c){bad++;console.log('FAIL',m)}};
for(const c of[{text:1},{text:0},{text:1,rot:270},{text:0,rot:90},{text:1,skip:[2]}]){
 const src=make(c);if(process.env.OUT&&!c.rot&&!c.skip)fs.writeFileSync(process.env.OUT+(c.text?'text':'drawn')+'.pdf',src);
 const page=await(await pdfjs.getDocument({data:new TextEncoder().encode(src),verbosity:0}).promise).getPage(1),sh=V.toShapes(await V.extract(page,pdfjs.OPS),await items(page)),r=A.analysePdf(sh,V,Cl),p=r.plans[0],nm=JSON.stringify(c);
 ok(r.scale&&Math.abs(r.scale.k-S)<.3,nm+' scale '+r.scale?.k);ok(p,nm+' no plan, labels '+r.labels);if(!p)continue;
 const L=p.beams.reduce((a,b)=>a+b.L,0),want=6*4.6+4*3.6;ok(p.beams.length===(c.skip?9:10),nm+' beams '+p.beams.length);ok(Math.abs(L-want)<.1,nm+' length '+L+' not '+want);ok(!!p.wide.length===!!c.skip,nm+' wide '+p.wide)}
console.log(bad?bad+' failed':'ok, lines in PDF: 42.0 m in every case');process.exit(bad?1:0)
