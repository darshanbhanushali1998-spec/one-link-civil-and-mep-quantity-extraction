/* Slabs on a floor beam layout. A panel is the space between the drawn beams, columns and slab edges around a mark such as S4.
   Crossed boxes are openings. Input in mm, output in m and sqm. */
/* schedule: one row a mark with thickness, type and bars (short, long, distribution) */
export function schedule(texts,out){
 const M=texts.filter(t=>/^S\d{1,2}[a-z]?$/.test(t.s.trim())&&out(t.p)),r={};
 for(const m of M){const h=m.h||100,row=texts.filter(t=>t!==m&&Math.abs(t.p[1]-m.p[1])<h*.9&&t.p[0]>m.p[0]).sort((a,b)=>a.p[0]-b.p[0]);
  let s='';const c=[];let last=m.p[0]+(m.w||0)/2;for(const t of row){if(t.p[0]-(t.w||0)/2-last>h*26)break;last=t.p[0]+(t.w||0)/2;c.push(t.s.trim())}
  s=c.join(' ');const k=/(\d{2,3})(?:\s*\/\s*(\d{2,3}))?\s*MM/i.exec(s);if(!k)continue;const bars=[];for(const b of s.replace(k[0],'').matchAll(/(?:^|\s)[TY]\s*(\d{1,2})\s*@\s*(\d{2,3})|(?:^|\s)-(?=\s|$)/gi))bars.push(b[1]?[+b[1],+b[2]]:null);
  const type=/double/i.test(s)?'double':/cant/i.test(s)?'cant':/1\s*-?\s*way|one/i.test(s)?'1way':'2way';
  if(type==='1way'&&bars[1]&&!bars[2]){bars[2]=bars[1];bars[1]=null}
  if(!r[m.s.trim()])r[m.s.trim()]={t:k[2]?(+k[1]+ +k[2])/2:+k[1],tt:k[2]?k[1]+'/'+k[2]:k[1],type,s:bars[0]||null,l:bars[1]||null,d:bars[2]||null}}
 return r}
export function slabs(F,plans,solid){
 const res={sch:{},panels:[],lost:[]};const pl=plans.filter(p=>!p.copy&&p.beams.some(b=>/^(?!PB|GB|TB|LB|PLB)/.test(b.n))),P=pl[0];
 const inP=p=>pl.some(q=>p[0]>q.box[0]&&p[0]<q.box[2]&&p[1]>q.box[1]&&p[1]<q.box[3]);res.sch=schedule(F.texts,p=>!inP(p));
 if(!P)return Object.keys(res.sch).length?res:null;
 const L=F.texts.filter(t=>/^S\d{1,2}[a-z]?$/.test(t.s.trim())&&inP(t.p)).map(t=>({n:t.s.trim(),p:t.p}));if(!L.length)return Object.keys(res.sch).length?res:null;
 const bb=v=>[Math.min(...v.map(q=>q[0])),Math.min(...v.map(q=>q[1])),Math.max(...v.map(q=>q[0])),Math.max(...v.map(q=>q[1]))],ax=(a,b)=>Math.abs(a[0]-b[0])<6||Math.abs(a[1]-b[1])<6;
 const R=[];for(const b of P.beams){if(!b.p0)continue;const h=b.b/2,V=Math.abs(b.p0[0]-b.p1[0])<20,H=Math.abs(b.p0[1]-b.p1[1])<20;if(!V&&!H){res.skew=1;continue}const c=bb([b.p0,b.p1]);const e=Math.min(h,120);R.push(V?[c[0]-h,c[1]-e,c[2]+h,c[3]+e]:[c[0]-e,c[1]-h,c[2]+e,c[3]+h])}
 for(const v of [...(solid||[]),...F.polys.filter(o=>o.c&&/(^|[^a-z])(col|cols|column|columns|clm)([^a-z]|$)|^col/i.test(o.l)).map(o=>o.v)]){const c=bb(v);if(inP([c[0],c[1]]))R.push(c)}
 /* beams drawn as closed boxes but not labelled close the panel too */
 const pens={};for(const o of F.polys)if(o.c&&o.v.length===4){const c=bb(o.v),w=Math.min(c[2]-c[0],c[3]-c[1]),l=Math.max(c[2]-c[0],c[3]-c[1]);if(l>1500&&w>195&&w<620&&P.beams.some(b=>Math.abs(b.b-w)<3))pens[o.l]=(pens[o.l]||0)+1}
 const pen=Object.keys(pens).sort((a,b)=>pens[b]-pens[a])[0];
 /* slab edges: long open outlines made only of straight horizontal and vertical lines */
 const E=[];for(const o of F.polys)if(!o.c&&o.l===pen&&o.v.length>=3&&o.v.every(inP)&&o.v.every((p,i)=>!i||ax(p,o.v[i-1]))){const c=bb(o.v);if(Math.max(c[2]-c[0],c[3]-c[1])>3000)for(let i=1;i<o.v.length;i++)E.push([...bb([o.v[i-1],o.v[i]])])}
 for(const l of F.lines)if(l.l===pen&&inP(l.a)&&inP(l.b)&&ax(l.a,l.b)&&Math.hypot(l.a[0]-l.b[0],l.a[1]-l.b[1])>3000)E.push(bb([l.a,l.b]));
 /* openings: two crossing diagonals of one box */
 const D=[],X=[];for(const l of F.lines)if(inP(l.a)&&!ax(l.a,l.b)){const c=bb([l.a,l.b]);if(c[2]-c[0]>150&&c[3]-c[1]>150)D.push({c,s:Math.sign((l.b[0]-l.a[0])*(l.b[1]-l.a[1])),l})}
 const pair=new Set;for(let i=0;i<D.length;i++)for(let j=i+1;j<D.length;j++)if(D[i].s!==D[j].s&&D[i].c.every((v,k)=>Math.abs(v-D[j].c[k])<8)){pair.add(i);pair.add(j);const c=D[i].c;if((c[2]-c[0])*(c[3]-c[1])>1e5&&!X.some(x=>x.every((v,k)=>Math.abs(v-c[k])<8)))X.push(c)}
 const mitre=D.filter((d,i)=>!pair.has(i)&&d.c[2]-d.c[0]>800&&d.c[3]-d.c[1]>800).map(d=>d.c);
 /* grid of all the edges; edges within 10 mm are one line */
 const snap=k=>{const v=[...R,...E,...X,...mitre].flatMap(c=>[c[k],c[k+2]]).sort((a,b)=>a-b),o=[];for(const x of v)if(!o.length||x-o[o.length-1]>10)o.push(x);return[o[0]-1e3,...o,o[o.length-1]+1e3]},xs=snap(0),ys=snap(1),ix=(a,v)=>{let i=0,j=a.length-1;while(i<j){const m=(i+j)>>1;if(a[m]<v-10.01)i=m+1;else j=m}return i};
 const nx=xs.length-1,ny=ys.length-1,g=new Uint8Array(nx*ny),wv=new Set,wh=new Set,ea=(c,f)=>{const a=ix(xs,c[0]),b=ix(xs,c[2]),d=ix(ys,c[1]),e=ix(ys,c[3]);for(let y=d;y<e;y++)for(let x=a;x<b;x++)f(y*nx+x)};
 for(const c of X)ea(c,i=>{g[i]=2});for(const c of R)ea(c,i=>{g[i]=1});
 for(const c of E){const a=ix(xs,c[0]),b=ix(xs,c[2]),d=ix(ys,c[1]),e=ix(ys,c[3]);if(a===b)for(let y=d;y<e;y++)wv.add(y*nx+a);else for(let x=a;x<b;x++)wh.add(d*nx+x)}
 const at=p=>{const f=(a,v)=>{let i=0;while(i<a.length-2&&a[i+1]<v)i++;return i};return f(ys,p[1])*nx+f(xs,p[0])},w=i=>xs[i%nx+1]-xs[i%nx],h=i=>ys[(i/nx|0)+1]-ys[i/nx|0];
 const flood=(s,stop)=>{const seen=new Set([s]),q=[s];let out=false;while(q.length){const i=q.pop(),x=i%nx,y=i/nx|0;if(!x||!y||x===nx-1||y===ny-1){out=true;break}for(const[j,wl]of[[i-1,wv.has(i)],[i+1,wv.has(i+1)],[i-nx,wh.has(i)],[i+nx,wh.has(i+nx)]])if(!wl&&g[j]!==1&&!stop.has(j)&&!seen.has(j)){seen.add(j);q.push(j)}}return out?null:seen};
 let stop=new Set;const half=new Map;const one=l=>{const s=at(l.p);return g[s]===1?null:flood(s,stop)};
 for(const l of L)l.r=one(l);
 /* two marks in one space: a drawn mitre line divides them */
 for(const c of mitre){const inn=[];ea(c,i=>inn.push(i));const hit=L.filter(l=>l.r&&inn.some(i=>l.r.has(i)));if(new Set(hit.map(l=>l.n)).size>1&&inn.every(i=>g[i]===0)){inn.forEach(i=>stop.add(i));half.set(c,inn);hit.forEach(l=>{l.redo=1})}}
 for(const l of L)if(l.redo)l.r=one(l);
 const used=new Map,done=new Set;let pass=0;const measure=L=>{for(const l of L){if(!l.r){res.lost.push(l.n);continue}const k=Math.min(...l.r);const u=used.get(k);if(u){if(u.n!==l.n)res.lost.push(l.n+' and '+u.n+' in one space');continue}
  const cells=[...l.r],S=l.r;let area=0,cut=0,sup=0,free=0,ce=0,sx=0,sy=0,fx=0,fy=0,cx=0,cy=0,b=[1/0,1/0,-1/0,-1/0];
  for(const i of cells){const W=w(i),H=h(i);if(g[i]===2){cut+=W*H;continue}area+=W*H;const x=i%nx,y=i/nx|0;b=[Math.min(b[0],xs[x]),Math.min(b[1],ys[y]),Math.max(b[2],xs[x+1]),Math.max(b[3],ys[y+1])];
   for(const[j,len,v,wl]of[[i-1,H,1,wv.has(i)],[i+1,H,1,wv.has(i+1)],[i-nx,W,0,wh.has(i)],[i+nx,W,0,wh.has(i+nx)]]){if(stop.has(j))continue;if(g[j]===1){sup+=len;v?sx+=len:sy+=len}else if(wl){free+=len;v?fx+=len:fy+=len}else if(g[j]===2&&S.has(j)){ce+=len;v?cx+=len:cy+=len}}}
  for(const inn of half.values())if(inn.some(i=>[i-1,i+1,i-nx,i+nx].some(j=>S.has(j)))){const a=inn.reduce((a,i)=>a+w(i)*h(i),0)/2;area+=a;
    /* outer edges of the divided corner, half to each side */let e=0;for(const i of inn)for(const[j,len,wl]of[[i-1,h(i),wv.has(i)],[i+1,h(i),wv.has(i+1)],[i-nx,w(i),wh.has(i)],[i+nx,w(i),wh.has(i+nx)]])if(wl)e+=len;free+=e/2}
  const f=v=>+(v/1000).toFixed(3),ops=X.filter(c=>S.has(at([(c[0]+c[2])/2,(c[1]+c[3])/2]))&&c[0]>=b[0]-10&&c[2]<=b[2]+10&&c[1]>=b[1]-10&&c[3]<=b[3]+10).map(c=>{let t=0;const mx=(c[0]+c[2])/2,my=(c[1]+c[3])/2,B=(x,y)=>R.some(r=>x>=r[0]&&x<=r[2]&&y>=r[1]&&y<=r[3])?1:0,s=[B(c[0]-60,my),B(c[2]+60,my),B(mx,c[1]-60),B(mx,c[3]+60)];return{w:f(c[2]-c[0]),h:f(c[3]-c[1]),s}});
  const pn={n:l.n,at:l.p.map(Math.round),box:b.map(Math.round),area:+(area/1e6).toFixed(3),cut:+(cut/1e6).toFixed(3),X:f(b[2]-b[0]),Y:f(b[3]-b[1]),sup:f(sup),free:f(free),ce:f(ce),sx:f(sx),sy:f(sy),fx:f(fx),fy:f(fy),cx:f(cx),cy:f(cy),ops};
  if(l.as)pn.as=1;used.set(k,pn);res.panels.push(pn);S.forEach(i=>done.add(i))}
 /* a small strip closed by beams with openings in it but no mark of its own takes the nearest mark */
 if(!pass){pass=1;const ex=[];for(const c of X){const s=at([(c[0]+c[2])/2,(c[1]+c[3])/2]);if(g[s]!==2||done.has(s))continue;const r=flood(s,stop);if(!r)continue;r.forEach(i=>done.add(i));let a=0,x=0,y=0;for(const i of r)if(g[i]!==2){const q=w(i)*h(i);a+=q;x+=q*(xs[i%nx]+w(i)/2);y+=q*(ys[i/nx|0]+h(i)/2)}if(a<2e5||a>12e6)continue;const p=[x/a,y/a];const n=res.panels.filter(q=>res.sch[q.n]?.type!=='cant').map(q=>({q,d:Math.hypot(Math.max(q.box[0]-p[0],0,p[0]-q.box[2]),Math.max(q.box[1]-p[1],0,p[1]-q.box[3]))})).sort((a,b)=>a.d-b.d)[0];if(n&&n.d<2000)ex.push({n:n.q.n,p,r,as:1})}
  if(ex.length)measure(ex)}};measure(L);
 const tx=F.texts.map(t=>t.s).join(' | '),t1=/T\s?(\d{1,2}) DIAGONAL RODS/i.exec(tx),t2=/T\s?(\d{1,2}) RODS AT CENT(?:ER|RE)/i.exec(tx);if(t1&&t2)res.trim=[+t1[1],+t2[1]];
 return res}
