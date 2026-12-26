/* CAD reader: opens a DWG or DXF, finds beam plans and measures them from the drawn geometry. All lengths are millimetres. */
import{read as readSheet}from'./sheet.js';
import{walls}from'./wall.js';
const dd=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]), mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
const UNIT={1:25.4,2:304.8,4:1,5:10,6:1000,14:100};

/* ---- DXF text -> the same shape the DWG reader gives ---- */
export function parseDxf(t){
 const a=t.split(/\r\n|\n|\r/),g=[];for(let i=0;i+1<a.length;i+=2)g.push([+a[i],a[i+1]]);
 const R=Math.PI/180,hdr={},blocks=[],ents=[],layers=[];let sec='',i=0;
 const take=()=>{const o=[];i++;while(i<g.length&&g[i][0]!==0)o.push(g[i++]);return o};
 const f=(o,c,d=0)=>{const x=o.find(p=>p[0]===c);return x?+x[1]:d},s=(o,c,d='')=>{const x=o.find(p=>p[0]===c);return x?x[1]:d};
 const pts=(o,cx,cy)=>{const v=[];for(const[c,x]of o){if(c===cx)v.push({x:+x,y:0,bulge:0});else if(c===cy&&v.length)v[v.length-1].y=+x;else if(c===42&&v.length)v[v.length-1].bulge=+x}return v};
 const P=(o,c)=>({x:f(o,c),y:f(o,c+10)});
 const ent=()=>{const type=g[i][1].trim(),o=take(),b={type,layer:s(o,8,'0'),paper:f(o,67)===1};
  if(type==='LINE')return{...b,startPoint:P(o,10),endPoint:P(o,11)};
  if(type==='ARC'||type==='CIRCLE')return{...b,center:P(o,10),radius:f(o,40),startAngle:f(o,50)*R,endAngle:f(o,51,360)*R};
  if(type==='LWPOLYLINE'){const n=o.findIndex(p=>p[0]===10);return{...b,flag:f(o,70),vertices:n<0?[]:pts(o.slice(n),10,20)}}
  if(type==='POLYLINE'){const v=[];while(i<g.length&&g[i][0]===0&&g[i][1].trim()==='VERTEX'){const q=take();v.push({x:f(q,10),y:f(q,20),bulge:f(q,42)})}if(g[i]?.[1].trim()==='SEQEND')take();return{...b,type:'LWPOLYLINE',flag:f(o,70),vertices:v}}
  if(type==='TEXT')return{...b,text:s(o,1),startPoint:P(o,10),endPoint:P(o,11),textHeight:f(o,40),rotation:f(o,50)*R,xScale:f(o,41,1),halign:f(o,72),valign:f(o,73)};
  if(type==='MTEXT')return{...b,text:o.filter(p=>p[0]===3||p[0]===1).map(p=>p[1]).join(''),insertionPoint:P(o,10),textHeight:f(o,40),extentsWidth:f(o,42),extentsHeight:f(o,43),attachmentPoint:f(o,71,1),direction:o.some(p=>p[0]===11)?P(o,11):{x:Math.cos(f(o,50)*R),y:Math.sin(f(o,50)*R)}};
  if(type==='INSERT'){if(f(o,66)===1)while(i<g.length&&g[i][0]===0&&g[i][1].trim()==='ATTRIB')take();return{...b,name:s(o,2),insertionPoint:P(o,10),xScale:f(o,41,1),yScale:f(o,42,1),rotation:f(o,50)*R,columnCount:f(o,70,1),rowCount:f(o,71,1),columnSpacing:f(o,44),rowSpacing:f(o,45)}}
  if(type==='DIMENSION')return{...b,name:s(o,2),text:s(o,1),measurement:f(o,42,0),dimensionType:f(o,70)};
  return b};
 while(i<g.length){const[c,v]=g[i],w=v.trim();
  if(c===0&&w==='SECTION'){sec=g[i+1]?.[1].trim();i+=2;continue}
  if(c===0&&w==='ENDSEC'){sec='';i++;continue}
  if(sec==='HEADER'){if(c===9&&w==='$INSUNITS')hdr.INSUNITS=+g[i+1][1];i++;continue}
  if(c!==0){i++;continue}
  if(sec==='TABLES'&&w==='LAYER'){const o=take();layers.push({name:s(o,2),off:f(o,62,7)<0,frozen:!!(f(o,70)&1)});continue}
  if(sec==='BLOCKS'&&w==='BLOCK'){const o=take(),b={name:s(o,2),basePoint:P(o,10),entities:[]};while(i<g.length&&!(g[i][0]===0&&g[i][1].trim()==='ENDBLK'))b.entities.push(ent());blocks.push(b);continue}
  if(sec==='ENTITIES'){const e=ent();if(!e.paper)ents.push(e);continue}
  i++}
 if(!ents.length)throw Error('empty');
 return{entities:ents,blocks,units:hdr.INSUNITS,layers}}

export function fromDwg(db){
 const bl=db.tables.BLOCK_RECORD.entries,ms=bl.find(b=>/^\*model_space$/i.test(b.name));
 return{entities:db.entities.filter(e=>!ms||e.ownerBlockRecordSoftId===ms.handle),blocks:bl,units:Number(db.header?.INSUNITS),layers:db.tables.LAYER.entries}}

/* ---- place every block, convert to mm ---- */
const clean=t=>String(t??'').replace(/\\[pPfFHhWwQqTtAaCcKkLlOo](?:[^;\\{}]*;)?/g,m=>/^\\P$/.test(m)||m[1]==='P'?' '+m.slice(2):'').replace(/\\S([^;]*);/g,'$1').replace(/%%[uUoO]/g,'').replace(/%%[cC]/g,'Ø').replace(/%%[dD]/g,'°').replace(/%%[pP]/g,'±').replace(/[{}]/g,'').replace(/\s+/g,' ').trim();
export function flatten(d){
 const u=UNIT[d.units]||1,B=new Map(d.blocks.map(b=>[b.name,b])),off=new Set(d.layers.filter(l=>l.off||l.frozen).map(l=>l.name));
 const o={polys:[],lines:[],arcs:[],texts:[],hatch:[],dims:[],count:new Map,off:0,unitKnown:!!UNIT[d.units]};let n=0;
 const ap=(M,p)=>[M[0]*p.x+M[1]*p.y+M[2],M[3]*p.x+M[4]*p.y+M[5]];
 const walk=(es,M,lay,dep,dim)=>{for(const e of es){if(++n>3e6)throw Error('big');const l=e.layer==='0'&&lay?lay:e.layer,t=e.type;if(off.has(e.layer)){o.off++;continue}
  if(t==='LINE')o.lines.push({l,a:ap(M,e.startPoint),b:ap(M,e.endPoint),dim});
  else if(t==='LWPOLYLINE'||t==='POLYLINE2D'){const s=M[0]*M[4]-M[1]*M[3]>0?1:-1,v=(e.vertices||[]).map(p=>ap(M,p));if(v.length>1){let c=!!(e.flag&1)||!!(e.flag&512);if(v.length>3&&dd(v[0],v[v.length-1])<.01){v.pop();c=true}o.polys.push({l,v,k:e.vertices.map(p=>s*(p.bulge||0)),c,dim})}}
  else if(t==='ARC'||t==='CIRCLE'){let a=e.startAngle||0,z=t==='CIRCLE'?a+2*Math.PI:e.endAngle;while(z<=a)z+=2*Math.PI;const m=Math.max(12,Math.ceil((z-a)*20)),p=[];for(let j=0;j<=m;j++){const q=a+(z-a)*j/m;p.push(ap(M,{x:e.center.x+e.radius*Math.cos(q),y:e.center.y+e.radius*Math.sin(q)}))}o.arcs.push({l,p,c:ap(M,e.center),r:e.radius*Math.hypot(M[0],M[3]),full:t==='CIRCLE',len:e.radius*Math.hypot(M[0],M[3])*(z-a),dim})}
  else if(t==='TEXT'||t==='MTEXT'){const s=clean(e.text);if(!s)continue;const k=Math.hypot(M[0],M[3]),h=(e.textHeight||1)*k;let r,p,w;
   if(t==='TEXT'){r=(e.rotation||0)+Math.atan2(M[3],M[0]);w=s.length*h*.62*(e.xScale||1);const j=e.halign||0,al=(j||e.valign)&&(e.endPoint?.x||e.endPoint?.y),q=ap(M,al?e.endPoint:e.startPoint),dx=!al||!j?w/2:j===2?-w/2:0,dy=al&&(e.valign===2||j===4)?0:al&&e.valign===3?-h/2:h/2;p=[q[0]+dx*Math.cos(r)-dy*Math.sin(r),q[1]+dx*Math.sin(r)+dy*Math.cos(r)]}
   else{const v=e.direction||{x:1,y:0};r=Math.atan2(M[3]*v.x+M[4]*v.y,M[0]*v.x+M[1]*v.y);const q=ap(M,e.insertionPoint),A=(e.attachmentPoint||1)-1,ll=String(e.text).split(/\\P/).length;w=(e.extentsWidth||s.length*(e.textHeight||1)*.6/ll)*k;const H=(e.extentsHeight||ll*(e.textHeight||1)*1.6)*k,dx=[w/2,0,-w/2][A%3],dy=[-H/2,0,H/2][A/3|0];p=[q[0]+dx*Math.cos(r)-dy*Math.sin(r),q[1]+dx*Math.sin(r)+dy*Math.cos(r)]}
   o.texts.push({l,s,p,r,h,w,dim})}
  else if(t==='HATCH')for(const b of e.boundaryPaths||[]){if(b.vertices?.length>2)o.hatch.push({l,pat:e.patternName,v:b.vertices.map(p=>ap(M,p)),k:b.vertices.map(p=>p.bulge||0),id:e})}
  else if(t==='INSERT'){const b=B.get(e.name);if(!b||dep>7)continue;const nc=Math.min(e.columnCount||1,500),nr=Math.min(e.rowCount||1,500),q=e.insertionPoint,s=Math.sin(e.rotation||0),c=Math.cos(e.rotation||0),x=e.xScale||1,y=e.yScale||1,bp=b.basePoint||{x:0,y:0};
   for(let i=0;i<nc;i++)for(let j=0;j<nr;j++){const ox=i*(e.columnSpacing||0),oy=j*(e.rowSpacing||0),m=[c*x,-s*y,q.x+c*ox-s*oy-(c*x*bp.x-s*y*bp.y),s*x,c*y,q.y+s*ox+c*oy-(s*x*bp.x+c*y*bp.y)];
    const T=[M[0]*m[0]+M[1]*m[3],M[0]*m[1]+M[1]*m[4],M[0]*m[2]+M[1]*m[5]+M[2],M[3]*m[0]+M[4]*m[3],M[3]*m[1]+M[4]*m[4],M[3]*m[2]+M[4]*m[5]+M[5]];
    if(!/^\*D/.test(e.name)){const K=l+'\u0001'+e.name;if(!o.count.has(K))o.count.set(K,{l,name:e.name,n:0,dep});o.count.get(K).n++}
    walk(b.entities||[],T,l,dep+1,dim)}}
  else if(t==='DIMENSION'){const tx=clean(e.text).replace(/[, ]/g,'');if(/^\d{3,6}$/.test(tx)&&e.measurement>0&&Math.abs(+tx-e.measurement*u)>1.5)o.dims.push({t:+tx,m:e.measurement*u,p:ap(M,e.definitionPoint||{x:0,y:0})});const b=B.get(e.name);if(b&&dep<7)walk(b.entities||[],M,l,dep+1,true)}
 }};
 walk(d.entities,[u,0,0,0,u,0],'',0,false);
 return o}

const bulged=(v,k,c=true)=>{const o=[],n=v.length;for(let i=0;i<(c?n:n-1);i++){const p=v[i],q=v[(i+1)%n],b=k[i]||0;o.push(p);const L=dd(p,q);if(Math.abs(b)>1e-9&&L>1e-6){const th=4*Math.atan(b),r=L/2/Math.sin(th/2),h=r*Math.cos(th/2),ux=(q[0]-p[0])/L,uy=(q[1]-p[1])/L,cx=(p[0]+q[0])/2-uy*h,cy=(p[1]+q[1])/2+ux*h,a=Math.atan2(p[1]-cy,p[0]-cx),m=Math.max(8,Math.ceil(Math.abs(th)*40));for(let j=1;j<m;j++)o.push([cx+Math.abs(r)*Math.cos(a+th*j/m),cy+Math.abs(r)*Math.sin(a+th*j/m)])}}if(!c)o.push(v[n-1]);return o};
const areaOf=v=>{let a=0;v.forEach((p,i)=>{const q=v[(i+1)%v.length];a+=p[0]*q[1]-q[0]*p[1]});return Math.abs(a)/2};
const lenOf=v=>{let a=0;for(let i=1;i<v.length;i++)a+=dd(v[i-1],v[i]);return a};

/* ---- labels such as PB12-230x450, or a mark with the size on the next line ---- */
const SZ='(\\d{2,4})\\s*[xX×*]\\s*(\\d{2,4}(?:\\s*/\\s*\\d{2,4})?)',MK='([A-Z]{0,4}B[A-Z]{0,2}\\s?-?\\d+[A-Za-z]?)';
const L1=new RegExp(`^${MK}\\s*[-–:,=(\\s]*\\s*${SZ}\\s*\\)?(?:\\s*(?:mm|\\(.*\\)))?$`),L2=new RegExp(`^\\(?${SZ}\\s*\\)?$`),L3=new RegExp(`^${MK}\\s*[-–:]?$`);
function labels(F){
 const out=[],mk=[],sz=[];for(const t of F.texts){if(t.dim)continue;let m;const ts=t.s.replace(/^[?\s]+(?=[A-Z]{0,4}B)/,'');if(m=L1.exec(ts))out.push({n:m[1].replace(/\s/g,''),b:+m[2],D:m[3].split('/').map(Number),p:t.p,r:t.r,h:t.h});else if(m=L3.exec(t.s))mk.push({n:m[1].replace(/\s/g,''),t});else if(m=L2.exec(t.s))sz.push({b:+m[1],D:m[2].split('/').map(Number),t})}
 for(const z of sz){let b=null;for(const k of mk){const q=dd(k.t.p,z.t.p);if(!k.used&&Math.abs(Math.sin(k.t.r-z.t.r))<.05&&q<z.t.h*3+Math.min(z.t.w,k.t.w)*.5&&(!b||q<b.q))b={q,k}}if(b){b.k.used=true;out.push({n:b.k.n,b:z.b,D:z.D,p:mid(b.k.t.p,z.t.p),r:z.t.r,h:z.t.h})}}
 return{lab:out.filter(l=>l.b>=75&&l.b<=1500&&Math.max(...l.D)>=100&&Math.max(...l.D)<=3000),marks:mk.map(k=>k.n)}}
function groups(lab){ /* separate plans that sit apart in the same file */
 const g=lab.map((_,i)=>i),root=i=>{while(g[i]!==i)i=g[i]=g[g[i]];return i},G=9000,cell=new Map;
 lab.forEach((l,i)=>{const cx=Math.floor(l.p[0]/G),cy=Math.floor(l.p[1]/G);for(let x=cx-1;x<=cx+1;x++)for(let y=cy-1;y<=cy+1;y++)for(const j of cell.get(x+','+y)||[])if(dd(lab[j].p,l.p)<G)g[root(i)]=root(j);const k=cx+','+cy;cell.has(k)?cell.get(k).push(i):cell.set(k,[i])});
 const m=new Map;lab.forEach((l,i)=>{const r=root(i);m.has(r)?m.get(r).push(l):m.set(r,[l])});return[...m.values()]}

/* ---- outlines ---- */
function outlines(F,w,box){
 const tol=F.tol||2.5,ok=x=>[...w].sort((a,b)=>Math.abs(a-x)-Math.abs(b-x)).find(b=>Math.abs(b-x)<tol),in_=p=>p[0]>box[0]&&p[1]>box[1]&&p[0]<box[2]&&p[1]<box[3],S=[],C=[],seg=[];
 const add=(l,p,q,b)=>{if(dd(p,q)<2*b)return;const m=mid(p,q);if(!S.some(s=>s.l===l&&Math.abs(s.b-b)<1&&dd(mid(s.p,s.q),m)<3&&Math.abs(s.L-dd(p,q))<5))S.push({l,p,q,b,L:dd(p,q)})};
 for(const o of F.polys){if(o.dim||!in_(o.v[0]))continue;const v=o.v,cur=o.k.some(k=>Math.abs(k)>1e-6);
  if(v.length===4&&!cur){const e=[0,1,2,3].map(i=>dd(v[i],v[(i+1)%4])),i=e[0]>=e[1]?0:1,sq=Math.abs(e[i]-e[i+2])<2&&Math.abs(e[(i+1)%4]-e[(i+3)%4])<2,b=ok(e[(i+1)%4]);if(o.c&&sq&&b){add(o.l,mid(v[i],v[(i+3)%4]),mid(v[i+1],v[(i+2)%4]),b);continue}}
  if(!cur)for(let i=0;i<(o.c?v.length:v.length-1);i++)seg.push([o.l,v[i],v[(i+1)%v.length]])}
 for(const o of F.lines)if(!o.dim&&in_(o.a))seg.push([o.l,o.a,o.b]);
 const m=new Map;for(const[l,a,b]of seg){const L=dd(a,b);if(L<100)continue;let t=Math.atan2(b[1]-a[1],b[0]-a[0]);if(t<-1e-4)t+=Math.PI;if(t>Math.PI-1e-3)t=0;if(t<0)t=0;const T=Math.round(t*500)/500,k=l+'\u0001'+T;if(!m.has(k))m.set(k,{l,c:Math.cos(t),s:Math.sin(t),v:[]});const g=m.get(k),pa=a[0]*g.c+a[1]*g.s,pb=b[0]*g.c+b[1]*g.s,o=-a[0]*g.s+a[1]*g.c;g.v.push({o,a:Math.min(pa,pb),b:Math.max(pa,pb)})}
 for(const g of m.values()){g.v.sort((x,y)=>x.o-y.o||x.a-y.a);const r=[];for(let i=0;i<g.v.length;){let j=i;while(j<g.v.length&&g.v[j].o-g.v[i].o<(F.tol?F.tol*.6:1))j++;const v=g.v.slice(i,j).sort((x,y)=>x.a-y.a);let c={...v[0]};for(const z of v.slice(1)){if(z.a<=c.b+1000)c.b=Math.max(c.b,z.b);else{r.push(c);c={...z}}}r.push(c);i=j}
  const mx=Math.max(...w)+3;if(r.length>6000)continue;
  for(let i=0;i<r.length;i++)for(let j=i+1;j<r.length&&r[j].o-r[i].o<mx;j++){const b=ok(r[j].o-r[i].o);if(!b)continue;let a=Math.max(r[i].a,r[j].a),z=Math.min(r[i].b,r[j].b);if(z-a<2*b)continue;const a0=Math.min(r[i].a,r[j].a),z0=Math.max(r[i].b,r[j].b);if(a-a0<b+30)a=a0;if(z0-z<b+30)z=z0;const o=(r[i].o+r[j].o)/2,f=t=>[t*g.c-o*g.s,t*g.s+o*g.c];add(g.l,f(a),f(z),b)}}
 const A=F.arcs.filter(o=>!o.dim&&!o.full&&in_(o.p[0]));for(let i=0;i<A.length;i++)for(let j=0;j<A.length;j++){const a=A[i],z=A[j];if(a.l!==z.l||z.r<=a.r||dd(a.c,z.c)>Math.max(5,tol*4))continue;const b=ok(z.r-a.r);if(!b)continue;let P=a.p,Q=z.p;if(dd(P[0],Q[0])>b*1.5&&dd(P[0],Q[Q.length-1])<b*1.5)Q=[...Q].reverse();if(dd(P[0],Q[0])>b*1.5)continue;if(P.length!==Q.length||F.tol){const on=o=>{let a=Math.atan2(o.p[0][1]-o.c[1],o.p[0][0]-o.c[0]);const f=p=>{let d=Math.atan2(p[1]-o.c[1],p[0]-o.c[0])-a;while(d<-1e-6)d+=2*Math.PI;return d},m=f(o.p[o.p.length>>1]);let e=f(o.p[o.p.length-1]);if(m>e)e-=2*Math.PI;return Array.from({length:41},(_,i)=>[o.c[0]+o.r*Math.cos(a+e*i/40),o.c[1]+o.r*Math.sin(a+e*i/40)])};if(F.tol){P=on(a);Q=on(z);if(dd(P[0],Q[0])>b*1.5)Q.reverse()}else{const rs=v=>{const L=lenOf(v),o=[];let i=1,s=0;for(let n=0;n<=40;n++){const t=L*n/40;while(i<v.length-1&&s+dd(v[i-1],v[i])<t){s+=dd(v[i-1],v[i]);i++}const d=dd(v[i-1],v[i])||1,u=Math.min(1,(t-s)/d);o.push([v[i-1][0]+(v[i][0]-v[i-1][0])*u,v[i-1][1]+(v[i][1]-v[i-1][1])*u])}return o};P=rs(P);Q=rs(Q)}}const cl=P.map((p,k)=>mid(p,Q[k]));C.push({l:a.l,b,cl,L:lenOf(cl),g:[...P,...[...Q].reverse()]})}
 return{S,C}}

/* ---- measure one plan ---- */
export function measure(F,lab,Cl){
 const pad=3000,xs=lab.map(l=>l.p[0]),ys=lab.map(l=>l.p[1]),box=[Math.min(...xs)-pad,Math.min(...ys)-pad,Math.max(...xs)+pad,Math.max(...ys)+pad];
 let{S,C}=outlines(F,new Set(lab.map(l=>l.b)),box);
 const dir=s=>[(s.q[0]-s.p[0])/s.L,(s.q[1]-s.p[1])/s.L];S.forEach(s=>{s.u=dir(s)});
 const loc=(s,p)=>{const x=p[0]-s.p[0],y=p[1]-s.p[1];return[x*s.u[0]+y*s.u[1],x*s.u[1]-y*s.u[0]]};
 const best=(l,S,C)=>{let b=null;for(const s of S){if(Math.abs(s.b-l.b)>2.5||Math.abs(s.u[0]*Math.sin(l.r)-s.u[1]*Math.cos(l.r))>.1)continue;const[t,o]=loc(s,l.p),d=Math.abs(o)+3*Math.max(0,-t,t-s.L);if(d<Math.max(800,l.h*3.5+l.b)&&(!b||d<b.d))b={d,s,t}}
  if(!b)for(const c of C){if(Math.abs(c.b-l.b)>2.5)continue;const d=Math.min(...c.cl.map(p=>dd(p,l.p)));if(d<1500&&(!b||d<b.d))b={d,c}}return b};
 const vote={};for(const l of lab){const b=best(l,S,C),k=(b?.s||b?.c)?.l;if(k!==undefined)vote[k]=(vote[k]||0)+1}
 const top=Math.max(0,...Object.values(vote)),keep=new Set(Object.keys(vote).filter(k=>vote[k]>=top*.2));S=S.filter(s=>keep.has(s.l));C=C.filter(s=>keep.has(s.l));
 /* columns */
 const col=/(^|[^a-z])(col|cols|column|columns|clm)([^a-z]|$)|^col/i,cols=[];const inb=v=>v[0][0]>box[0]&&v[0][0]<box[2]&&v[0][1]>box[1]&&v[0][1]<box[3];
 for(const o of F.polys)if(!o.dim&&col.test(o.l)&&inb(o.v)&&(o.c||o.v.length===4)){const v=bulged(o.v,o.k),a=areaOf(v);if(a>15e3&&a<6e6)cols.push(v)}
 for(const v of F.solid||[])if(inb(v))cols.push(v);
 for(const o of F.arcs)if(o.full&&!o.dim&&col.test(o.l)&&inb(o.p)&&o.r>75)cols.push(o.p.slice(0,-1));
 const bb=v=>{let r=[1/0,1/0,-1/0,-1/0];for(const p of v){r[0]=Math.min(r[0],p[0]);r[1]=Math.min(r[1],p[1]);r[2]=Math.max(r[2],p[0]);r[3]=Math.max(r[3],p[1])}return r},hit=(a,b)=>a[0]<=b[2]&&b[0]<=a[2]&&a[1]<=b[3]&&b[1]<=a[3];
 const K=100,O=[box[0],box[1]],toC=v=>v.map(p=>({X:Math.round((p[0]-O[0])*K),Y:Math.round((p[1]-O[1])*K)})),ori=p=>{if(Cl.Clipper.Area(p)<0)p.reverse();return p};
 const op=(kind,a,b)=>{const c=new Cl.Clipper,r=new Cl.Paths,N=Cl.PolyFillType.pftNonZero;c.AddPaths(a,Cl.PolyType.ptSubject,true);if(b.length)c.AddPaths(b,Cl.PolyType.ptClip,true);c.Execute(kind,r,N,N);return r},DIF=Cl.ClipType.ctDifference,INT=Cl.ClipType.ctIntersection,UNI=Cl.ClipType.ctUnion,ar=r=>r.reduce((a,p)=>a+Cl.Clipper.Area(p),0)/K/K;
 const rect=(s,a,b,e=0)=>{const h=s.b/2+e,f=(t,o)=>[s.p[0]+s.u[0]*t-s.u[1]*o,s.p[1]+s.u[1]*t+s.u[0]*o];return[f(a,-h),f(b,-h),f(b,h),f(a,h)]};
 const CO=cols.map(v=>({c:ori(toC(v)),bb:bb(v)}));S.forEach(s=>{s.g=rect(s,0,s.L);s.bb=bb(s.g);s.c=ori(toC(s.g));s.lab=[]});C.forEach(c=>{c.bb=bb(c.g);c.c=ori(toC(c.g))});
 const spans=(s,list)=>{const o=[];for(const g of list){if(!hit(g.bb,s.bb))continue;const x=op(INT,[g.c],[s.c]);if(ar(x)<2000)continue;const t=x.flat().map(p=>loc(s,[p.X/K+O[0],p.Y/K+O[1]])[0]);o.push([Math.min(...t),Math.max(...t)])}return o.sort((a,b)=>a[0]-b[0])};
 for(const s of S){s.cs=spans(s,CO);s.bs=spans(s,[...S.filter(x=>x!==s),...C]).filter(x=>x[1]-x[0]<1000);
  s.seg=[];let a=0;for(const c of[...s.cs,[s.L,s.L]]){if(c[0]-a>500)s.seg.push({s,a,b:c[0],n:[]});a=Math.max(a,c[1])}}
 const lost=[];for(const l of lab){const b=best(l,S,C);if(!b){lost.push(l);continue}if(b.c){if(b.c.lab)lost.push(l);else b.c.lab=l;continue}l.t=b.t;b.s.lab.push(l);l.s=b.s;const g=b.s.seg.find(g=>b.t>=g.a-300&&b.t<=g.b+300);if(g){g.n.push(l);l.g=g}}
 /* a label written across a short beam: move it to the empty beam next to it */
 const free=S.flatMap(s=>s.seg).filter(g=>!g.n.length),cand=[];for(const l of lab)if(lost.includes(l)||l.g&&l.g.n.length>1)for(const g of free){if(Math.abs(g.s.b-l.b)>2.5)continue;const t0=loc(g.s,l.p)[0],t=Math.max(g.a,Math.min(g.b,t0)),d=dd(l.p,[g.s.p[0]+g.s.u[0]*t,g.s.p[1]+g.s.u[1]*t]);if(d<1200)cand.push({d,l,g,t:(g.a+g.b)/2})}
 cand.sort((a,b)=>a.d-b.d);let moved=0;for(const{l,g,t}of cand){if(g.n.length||l.mv||l.g&&l.g.n.length<2)continue;if(l.g){l.g.n.splice(l.g.n.indexOf(l),1);l.s.lab.splice(l.s.lab.indexOf(l),1)}else lost.splice(lost.indexOf(l),1);l.mv=1;moved++;l.t=t;l.s=g.s;l.g=g;g.n.push(l);g.s.lab.push(l)}
 const P=[],odd=[];
 for(const s of S){const L=s.lab.sort((a,b)=>a.t-b.t);if(!L.length)continue;const dv=[0];for(let i=0;i+1<L.length;i++){const a=L[i].t,b=L[i+1].t,m=(a+b)/2,mc=c=>(c[0]+c[1])/2,f=x=>x.filter(c=>mc(c)>a-250&&mc(c)<b+250);let c=f(s.cs);if(!c.length)c=f(s.bs);if(!c.length){odd.push(L[i].n+', '+L[i+1].n);dv.push(m)}else dv.push(mc(c.reduce((x,y)=>Math.abs(mc(y)-m)<Math.abs(mc(x)-m)?y:x)))}dv.push(s.L);L.forEach((l,i)=>P.push({l,s,g:rect(s,dv[i],dv[i+1]),L:s.L}))}
 for(const c of C)if(c.lab)P.push({l:c.lab,g:c.g,L:0,s:c});
 /* marks that are normally unique but appear again in a section or detail: keep the longest */
 const cnt=new Map;for(const p of P)cnt.set(p.l.n,(cnt.get(p.l.n)||0)+1);const rep=[];if(P.length>9&&cnt.size>=P.length*.9){const ln=p=>dd(p.g[0],p.g[1]),mx=new Map;for(const p of P)if(p.L&&(!mx.has(p.l.n)||ln(p)>ln(mx.get(p.l.n))))mx.set(p.l.n,p);for(let i=P.length-1;i>=0;i--){const p=P[i];if(cnt.get(p.l.n)>1&&p.L&&mx.get(p.l.n)!==p){rep.push(p.l.n);P.splice(i,1)}}}
 P.sort((a,b)=>Math.max(...b.l.D)-Math.max(...a.l.D)||b.L-a.L);const done=[],cc=CO;
 for(const p of P){const B=bb(p.g),clip=[...cc,...done].filter(x=>hit(x.bb,B)).map(x=>x.c),c=ori(toC(p.g)),r=op(DIF,[c],clip);p.net=ar(r);done.push({c,bb:B})}
 const empty=S.filter(s=>!s.lab.length&&s.L>500&&ar(op(DIF,[s.c],done.filter(x=>hit(x.bb,s.bb)).map(x=>x.c)))>s.L*s.b*.5).concat(C.filter(c=>!c.lab)),eL=empty.reduce((a,s)=>a+s.L,0)/1000;
 const all=ar(op(DIF,op(UNI,P.map(p=>ori(toC(p.g))),[]),CO.map(c=>c.c))),sum=P.reduce((a,p)=>a+p.net,0);
 const px=n=>n.replace(/\d.*/,'').replace(/-$/,''),pc={};for(const l of lab)pc[px(l.n)]=(pc[px(l.n)]||0)+1;const main=n=>pc[px(n)]>=lab.length*.05;
 const wide=[];for(const s of S)if(s.seg)for(const p of P)if(p.s===s){const t=loc(s,mid(p.g[0],p.g[2]))[0],h=dd(p.g[0],p.g[1])/2,c=s.seg.filter(g=>g.b-g.a>2000&&Math.abs((g.a+g.b)/2-t)<h);if(c.length>1)wide.push(p.l.n)}
 const got=new Set(P.map(p=>p.l.n)),miss=lost.filter(l=>!got.has(l.n)&&main(l.n));
 return{box,pre:Object.keys(pc).filter(k=>pc[k]>=lab.length*.05),beams:P.map(p=>({n:p.l.n,b:p.l.b,D:p.l.D,L:p.net/p.l.b/1000,x:p.l.p[0],y:p.l.p[1],G:Math.max(S.includes(p.s)?dd(p.g[0],p.g[1]):0,p.net/p.l.b),run:S.includes(p.s)?S.indexOf(p.s):'c'+C.indexOf(p.s),seq:Array.isArray(p.s.lab)?p.s.lab.indexOf(p.l):0,dir:p.s.u||[.7,.7],p0:mid(p.g[0],p.g[3]),p1:mid(p.g[1],p.g[2])})).sort((a,b)=>a.n.localeCompare(b.n,undefined,{numeric:true})),miss:miss.map(l=>l.n),labels:P.length+miss.length,odd,moved,rep,wide,cols:cols.length,empty:empty.length,emptyL:eL,check:[sum/1e6,all/1e6],layers:[...keep]}}

/* ---- inventory of everything else, for Claude to name ---- */
function inventory(F){
 const m=new Map,get=l=>{if(!m.has(l))m.set(l,{layer:l,len:0,runs:0,area:0,shapes:0,hatch:0});return m.get(l)};
 for(const o of F.lines)if(!o.dim){const g=get(o.l);g.len+=dd(o.a,o.b);g.runs++}
 for(const o of F.arcs)if(!o.dim){const g=get(o.l);g.len+=o.len;g.runs++}
 for(const o of F.polys)if(!o.dim){const v=bulged(o.v,o.k,o.c),g=get(o.l);if(o.c){g.area+=areaOf(v);g.shapes++;g.len+=lenOf(v)+dd(v[0],v[v.length-1])}else{g.len+=lenOf(v);g.runs++}}
 return{layers:[...m.values()].filter(x=>x.len>100).map((x,i)=>({id:'L'+(i+1),layer:x.layer,len:x.len/1000,runs:x.runs,area:x.area/1e6,shapes:x.shapes})),blocks:[...F.count.values()].filter(b=>!/^\*/.test(b.name)||b.n>1).sort((a,b)=>b.n-a.n).slice(0,400).map((b,i)=>({id:'B'+(i+1),name:b.name,layer:b.l,n:b.n}))}}

function picture(F,box){ /* thin lines for the viewer, relative to the box */
 const v=[],push=(a,b)=>{if(Math.max(a[0],b[0])<box[0]||Math.min(a[0],b[0])>box[2]||Math.max(a[1],b[1])<box[1]||Math.min(a[1],b[1])>box[3])return;v.push(a[0]-box[0],box[3]-a[1],b[0]-box[0],box[3]-b[1])};
 for(const o of F.lines)push(o.a,o.b);for(const o of F.arcs)for(let i=1;i<o.p.length;i++)push(o.p[i-1],o.p[i]);for(const o of F.polys){const p=bulged(o.v,o.k,o.c);for(let i=1;i<p.length;i++)push(p[i-1],p[i]);if(o.c)push(p[p.length-1],p[0])}
 return{seg:new Float32Array(v),texts:F.texts.filter(t=>t.p[0]>box[0]&&t.p[0]<box[2]&&t.p[1]>box[1]&&t.p[1]<box[3]).map(t=>({s:t.s,x:t.p[0]-box[0],y:box[3]-t.p[1],r:t.r,h:t.h,w:t.w})),w:box[2]-box[0],h:box[3]-box[1]}}

/* a PDF page: solid shapes are columns, pens stand in for layers */
function addWalls(r,o,Cl,k){try{const w=walls(o,Cl);if(w){const n=o.texts.map(t=>/^(?:scale\s*)?1\s*:\s*(\d{2,3})$/i.exec(t.s.trim())).filter(Boolean).map(m=>+m[1]);if(k&&n.length&&!n.some(v=>Math.abs(k/v-1)<.02))w.scale=[n[0],Math.round(k)]}if(w)(r.str??={foot:{},col:{},beam:{},fp:null,cp:null,runs:[],pcc:null,warn:[]}).walls=w}catch(e){console.warn('walls',e)}}
export function analysePdf(shapes,V,Cl,scale){
 const L0=labels(shapes),sc=scale?{k:scale,n:0,given:true}:V.findScale(shapes);
 if(!sc||L0.lab.length<3){let str=null;try{str=readSheet(V.scaled(shapes,sc?.k||100),[],Cl)}catch{}const r={plans:[],str,labels:L0.lab.length,scale:null};if(sc){addWalls(r,V.scaled(shapes,sc.k),Cl,sc.k);if(r.str?.walls)r.scale=sc}return r}
 const F=V.scaled(shapes,sc.k),K=10,c=new Cl.Clipper,out=new Cl.Paths,N=Cl.PolyFillType.pftNonZero,P=F.fills.map(f=>f.v.map(p=>({X:Math.round(p[0]*K),Y:Math.round(p[1]*K)}))).filter(p=>{const a=Math.abs(Cl.Clipper.Area(p))/K/K;return a>5e3&&a<6e6}).map(p=>Cl.Clipper.Area(p)<0?p.reverse():p);
 const off=new Cl.ClipperOffset;c.AddPaths(P,Cl.PolyType.ptSubject,true);c.Execute(Cl.ClipType.ctUnion,out,N,N);
 F.tol=Math.max(3,sc.k*.06);
 F.solid=out.filter(p=>{const a=Math.abs(Cl.Clipper.Area(p))/K/K;return a>15e3&&a<6e6}).map(p=>p.map(q=>[q.X/K,q.Y/K]));
 const r=analyse(null,Cl,F);r.scale=sc;r.labels=L0.lab.length;addWalls(r,V.scaled(shapes,sc.k),Cl,sc.k);return r}

export function analyse(d,Cl,F0){
 const F=F0||flatten(d),{lab,marks}=labels(F);
 /* no unit in the file: choose the one that fits the written beam sizes */
 let plans=groups(lab).filter(g=>g.length>=3).map(g=>measure(F,g,Cl)).filter(p=>p.beams.length>=3);
 plans.sort((a,b)=>b.beams.length-a.beams.length);
 plans.forEach((p,i)=>{const s=new Set(p.beams.map(b=>b.n));p.copy=plans.slice(0,i).some(q=>{const t=new Set(q.beams.map(b=>b.n));let c=0;for(const n of s)if(t.has(n))c++;return s.size>=3&&c>=s.size*.6&&[...s].some(n=>!/^\D*0?\d$/.test(n))})});
 const placed=new Set(lab.map(l=>l.n));for(const p of plans){const pre=new Set(p.pre);p.unplaced=p.copy?[]:[...new Set(marks)].filter(n=>pre.has(n.replace(/\d.*/,'').replace(/-$/,''))&&!placed.has(n)).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));p.dims=F.dims.filter(z=>z.p[0]>p.box[0]-5e3&&z.p[0]<p.box[2]+5e3&&z.p[1]>p.box[1]-5e3&&z.p[1]<p.box[3]+5e3).map(z=>[z.t,Math.round(z.m)]);p.pic=picture(F,p.box)}
 let bx=[1/0,1/0,-1/0,-1/0];const xs=[],ys=[];for(const o of F.lines){xs.push(o.a[0]);ys.push(o.a[1])}for(const o of F.polys){xs.push(o.v[0][0]);ys.push(o.v[0][1])}for(const o of F.texts){xs.push(o.p[0]);ys.push(o.p[1])}
 if(!xs.length)throw Error('empty');xs.sort((a,b)=>a-b);ys.sort((a,b)=>a-b);const q=(a,f)=>a[Math.floor((a.length-1)*f)],mx=(q(xs,.998)-q(xs,.002))*.03+500,my=(q(ys,.998)-q(ys,.002))*.03+500;bx=[q(xs,.002)-mx,q(ys,.002)-my,q(xs,.998)+mx,q(ys,.998)+my];
 let str=null;try{str=readSheet(F,plans,Cl)}catch(e){console.warn('schedules',e)}
 return{plans,str,inv:inventory(F),pic:picture(F,bx),unitKnown:F.unitKnown,notes:[...new Set(F.texts.filter(t=>!t.dim&&t.s.length>12).map(t=>t.s.slice(0,160)))].slice(0,250)}}

if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope)self.onmessage=async({data})=>{const say=t=>postMessage({t});try{
 await import('./lib/clipper.js');let d;
 if(data.pdf){say('Reading the drawn lines…');const V=await import('./pdfvec.js'),sh=V.toShapes(data.pdf,data.items),r=analysePdf(sh,V,self.ClipperLib,data.scale);postMessage({ok:{plans:r.plans.map(({pic,...p})=>p),scale:r.scale,labels:r.labels,str:r.str,texts:sh.texts.map(t=>({s:t.s,x:t.p[0],y:data.pdf.h-t.p[1]}))}});return}
 const head=new TextDecoder('latin1').decode(new Uint8Array(data.file,0,22));
 if(/^AC10/.test(head)){say('Loading the DWG reader…');const[{LibreDwg,createModule}]=await Promise.all([import('./lib/dist/libredwg-web.js')]);const m=await createModule({wasmBinary:data.wasm});const L=LibreDwg.createByWasmInstance(m);say('Reading the DWG…');const p=L.dwg_read_data(data.file,0);if(!p)throw Error('dwg');const db=L.convert(p);d=fromDwg(db)}
 else if(/^AutoCAD Binary/.test(head))throw Error('binary');
 else{say('Reading the DXF…');d=parseDxf(new TextDecoder().decode(data.file))}
 say('Measuring beams…');const r=analyse(d,self.ClipperLib);postMessage({ok:r},[r.pic.seg.buffer,...r.plans.map(p=>p.pic.seg.buffer)])
}catch(e){postMessage({err:String(e?.message||e)})}};
