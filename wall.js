/* Block walls on an architectural plan: strips filled with one colour, columns filled with another, openings from their size labels. */
const med=a=>[...a].sort((x,y)=>x-y)[a.length>>1],R=(x,n=3)=>+(+x).toFixed(n);
const box=v=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const[x,y]of v){if(x<a)a=x;if(x>c)c=x;if(y<b)b=y;if(y>d)d=y}return[a,b,c,d]};
function union(fs,Cl){const K=10,c=new Cl.Clipper,o=new Cl.Paths;for(const f of fs){const p=f.v.map(([x,y])=>({X:Math.round(x*K),Y:Math.round(y*K)}));if(Cl.Clipper.Area(p)<0)p.reverse();c.AddPath(p,Cl.PolyType.ptSubject,true)}c.Execute(Cl.ClipType.ctUnion,o,Cl.PolyFillType.pftNonZero,Cl.PolyFillType.pftNonZero);const s=o.map(p=>({h:Cl.Clipper.Area(p)<0,v:p.map(q=>[q.X/K,q.Y/K])}));const out=s.filter(p=>!p.h).map(p=>({v:p.v,b:box(p.v),holes:[]}));for(const h of s.filter(p=>p.h)){const b=box(h.v),q=out.filter(p=>p.b[0]<=b[0]&&p.b[1]<=b[1]&&p.b[2]>=b[2]&&p.b[3]>=b[3]&&pip(h.v[0],p.v)).sort((a,z)=>(a.b[2]-a.b[0])*(a.b[3]-a.b[1])-(z.b[2]-z.b[0])*(z.b[3]-z.b[1]))[0];if(q)q.holes.push(h.v)}return out}
const pip=(p,v)=>{let k=false;for(let i=0,j=v.length-1;i<v.length;j=i++)if((v[i][1]>p[1])!==(v[j][1]>p[1])&&p[0]<(v[j][0]-v[i][0])*(p[1]-v[i][1])/(v[j][1]-v[i][1])+v[i][0])k=!k;return k};
const inside=(p,g)=>p[0]>=g.b[0]&&p[0]<=g.b[2]&&p[1]>=g.b[1]&&p[1]<=g.b[3]&&pip(p,g.v)&&!g.holes.some(h=>pip(p,h));
/* cut a right-angled shape into the longest possible rectangles */
function rects(g){const snap=k=>{const v=[...new Set([g.v,...g.holes].flat().map(p=>p[k]))].sort((a,b)=>a-b),o=[];for(const x of v)if(!o.length||x-o[o.length-1]>6)o.push(x);return o},xs=snap(0),ys=snap(1),nx=xs.length-1,ny=ys.length-1;if(nx<1||ny<1||nx*ny>4e4)return[];
 const C=new Set;for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)if(inside([(xs[i]+xs[i+1])/2,(ys[j]+ys[j+1])/2],g))C.add(i*1e3+j);const out=[];
 while(C.size){let best=null;for(const c of C){const i=c/1e3|0,j=c%1e3;for(const f of[0,1]){let a=i,b=i,d=j,e=j;const col=x=>{for(let y=d;y<=e;y++)if(!C.has(x*1e3+y))return false;return x>=0&&x<nx},row=y=>{for(let x=a;x<=b;x++)if(!C.has(x*1e3+y))return false;return y>=0&&y<ny};for(const k of f?[1,0]:[0,1])if(k){while(row(d-1))d--;while(row(e+1))e++}else{while(a>0&&col(a-1))a--;while(col(b+1))b++}
   const r=[xs[a],ys[d],xs[b+1],ys[e+1]],L=Math.max(r[2]-r[0],r[3]-r[1]);if(!best||L>best.L)best={L,r,a,b,d,e}}}
  out.push(best.r);for(let x=best.a;x<=best.b;x++)for(let y=best.d;y<=best.e;y++)C.delete(x*1e3+y)}
 return out.filter(r=>(r[2]-r[0])*(r[3]-r[1])>2000)}

export function walls(o,Cl){
 /* openings written on the plan */
 const T=o.texts.map(t=>({s:t.s.replace(/(\d\s*)[×X](?=\s*[H\d])/g,'$1x').trim(),x:t.p[0]+(Math.cos(t.r||0)*(t.w||0))/2,y:t.p[1]+(Math.sin(t.r||0)*(t.w||0))/2,h:t.h||200})),lab=[];
 for(const t of T){const m=/^W\s*(\d{3,4})\s*x\s*H\s*(\d{3,4})/i.exec(t.s)||(/^(\d{3,4})\s*x\s*(\d{3,4})$/.exec(t.s));if(!m)continue;const c=T.filter(u=>u!==t&&Math.abs(u.x-t.x)<2.5*t.h+400&&Math.abs(u.y-t.y)<4*t.h+100).sort((a,b)=>Math.hypot(a.x-t.x,a.y-t.y)-Math.hypot(b.x-t.x,b.y-t.y)),s=c.find(u=>/^SILL/i.test(u.s)),k=c.find(u=>/^(D|W|V|FD|SD|RS|KW)[\w\/.-]*\d$/i.test(u.s)&&!/x/.test(u.s));if(!/^W/i.test(t.s)&&!k)continue;const sl=s&&/(\d+)/.exec(s.s);lab.push({w:+m[1],h:+m[2],sill:sl?+sl[1]:null,mark:k?k.s:'',x:t.x,y:t.y})}
 if(lab.length<3)return null;
 const by=new Map;for(const f of o.tint){const k=f.k;by.has(k)?by.get(k).push(f):by.set(k,[f])}
 let A=null;const all=[];for(const[k,fs]of by){if(fs.length<4||fs.length>2e4)continue;const g=union(fs,Cl),rs=g.flatMap(rects),st=rs.filter(r=>{const a=Math.min(r[2]-r[0],r[3]-r[1]),b=Math.max(r[2]-r[0],r[3]-r[1]);return a>=90&&a<=420&&b>=2*a}),L=st.reduce((s,r)=>s+Math.max(r[2]-r[0],r[3]-r[1]),0),ar=rs.reduce((s,r)=>s+(r[2]-r[0])*(r[3]-r[1]),0),sa=st.reduce((s,r)=>s+(r[2]-r[0])*(r[3]-r[1]),0);all.push({k,g,rs,L,ok:ar&&sa/ar>.6,ar})}
 /* the wall colour is the one whose strips stop at the most opening labels */
 for(const c of all.filter(c=>c.ok&&c.L>1e4)){c.run=lines(c.rs,all.filter(z=>z!==c&&z.ar>1e5).flatMap(z=>z.g),Math.max(Math.max(...lab.map(l=>l.w))*1.15,2.06*med(lab.map(l=>l.h>=1900?l.w:0).filter(Boolean).concat(0))));let n=0;for(const r of c.run)n+=r.gap.length;c.hit=match(c.run,lab);if(!A||c.hit>A.hit||(c.hit===A.hit&&c.L>A.L))A=c}
 if(!A||A.hit<3)return null;match(A.run,lab,1);
 /* names from the grid */
 const G=[{},{}],pre={};const c=[];for(const t of T){const q=/^((?:[A-Z]{1,3}\d{0,2}-)?)([A-Z]{1,2}'?|\d{1,2})$/.exec(t.s);if(q){c.push({p:q[1],k:q[2],x:t.x,y:t.y});pre[q[1]]=(pre[q[1]]||0)+1}}const bp=Object.entries(pre).sort((a,b)=>b[1]-a[1])[0]?.[0];
 for(const t of c)if(t.p===bp||(bp&&t.p))(G[/\d/.test(t.k)?0:1][t.k]??=[]).push(t);
 const E=G.map(g=>Object.entries(g).filter(([,a])=>a.length>1)),sp=(e,k)=>e.length?Math.max(...e.map(([,a])=>med(a.map(t=>t[k]))))-Math.min(...e.map(([,a])=>med(a.map(t=>t[k])))):0,flip=sp(E[1],'x')>sp(E[1],'y'),gx=E[flip?1:0].map(([n,a])=>({n,v:med(a.map(t=>t.x))})),gy=E[flip?0:1].map(([n,a])=>({n,v:med(a.map(t=>t.y))})),nr=(l,v)=>l.reduce((a,b)=>Math.abs(b.v-v)<Math.abs(a.v-v)?b:a).n;
 const out=A.run.map(r=>{const[l,e]=r.ax?[gx,gy]:[gy,gx];let grid='';if(l.length>1&&e.length>1){const a=[nr(e,r.a),nr(e,r.b)].sort((x,y)=>x.localeCompare(y,undefined,{numeric:true}));grid=`${nr(l,r.c)}/(${a[0]}-${a[1]})`}const op=r.gap.filter(g=>g.o);return{grid,t:Math.round(r.t),net:R(r.net/1e3),span:R((r.b-r.a)/1e3),eff:R((r.net+op.reduce((s,g)=>s+g.w,0))/1e3),op:op.map(g=>({w:g.o.w,h:g.o.h,sill:g.o.sill,mark:g.o.mark,gap:Math.round(g.w)})),ax:r.ax,c:Math.round(r.c)}}).sort((a,b)=>a.ax-b.ax||(a.ax?a.c-b.c:b.c-a.c));
 return{lines:out,colour:A.k,labels:lab.length,unused:lab.filter(l=>!l.u).map(l=>({mark:l.mark,w:l.w,h:l.h,sill:l.sill})),blank:A.run.flatMap(r=>r.gap.filter(g=>!g.o&&!g.end&&g.w>300).map(g=>Math.round(g.w)))}}

function lines(rs,cols,big){const t0=med(rs.map(r=>Math.min(r[2]-r[0],r[3]-r[1])));const run=[],own=new Map;
 for(const ax of[0,1]){const P=[];for(const r of rs){const L=r[ax+2]-r[ax],t=r[3-ax]-r[1-ax];if(t>420||(L<t*1.02&&!(L<t&&Math.abs(t-t0)<15)))continue;P.push({a:r[ax],b:r[ax+2],c:(r[1-ax]+r[3-ax])/2,t,L,r})}P.sort((x,y)=>x.a-y.a);
  const ls=[];for(const p of P){const l=ls.find(l=>Math.abs(l[0].c-p.c)<45&&Math.abs(l[0].t-p.t)<30);l?l.push(p):ls.push([p])}
  for(const l of ls){let cur=null;for(const p of l){if(cur){const a=cur.p[cur.p.length-1].b,rem=free(ax,p.c,a,p.a);if(p.a-a<30||rem<big){cur.p.push(p);cur.gap.push({w:rem,x:(a+p.a)/2});continue}}cur={ax,t:p.t,c:p.c,p:[p],gap:[]};run.push(cur)}}}
 function free(ax,c,a,b){let n=0,k=0;for(let v=a+5;v<b;v+=10){k++;const q=ax?[c,v]:[v,c];if(!cols.some(g=>inside(q,g))&&!rs.some(r=>q[0]>r[0]&&q[0]<r[2]&&q[1]>r[1]&&q[1]<r[3]))n++}return n*10}
 /* a corner piece belongs to one wall only */
 for(const u of run){u.sc=u.p.reduce((s,p)=>s+p.L,0);for(const p of u.p){const z=own.get(p.r),s=(Math.abs(p.t-t0)<15?2e9:p.L>=2*p.t?1e9:0)+u.sc;if(!z||s>z.s)own.set(p.r,{s,u})}}
 for(const u of run){u.p=u.p.filter(p=>own.get(p.r).u===u);if(!u.p.length)continue;u.a=Math.min(...u.p.map(p=>p.a));u.b=Math.max(...u.p.map(p=>p.b));u.net=u.p.reduce((s,p)=>s+p.L,0);u.t=u.p.reduce((s,p)=>s+p.t*p.L,0)/u.net;u.gap=u.gap.filter(g=>g.x>u.a&&g.x<u.b&&g.w>60)}
 /* an opening between the end of a wall and the next column or cross wall */
 const solid=(ax,c,v)=>{const q=ax?[c,v]:[v,c];return cols.some(g=>inside(q,g))||rs.some(r=>q[0]>r[0]&&q[0]<r[2]&&q[1]>r[1]&&q[1]<r[3])};
 for(const u of run)if(u.p.length&&u.net>150)for(const d of[-1,1]){let v=d<0?u.a:u.b,e=v+d*5,n=0;while(solid(u.ax,u.c,e)&&n++<150)e+=d*10;const s=e;n=0;while(!solid(u.ax,u.c,e)&&n++*10<big)e+=d*10;if(n*10<big&&n>30)u.gap.push({w:Math.abs(e-s),x:(e+s)/2,end:1})}
 return run.filter(u=>u.p.length)}

function match(run,lab,keep){const C=[];run.forEach(r=>r.gap.forEach(g=>{if(g.w>300)lab.forEach((l,i)=>{if(Math.abs(l.w-g.w)>Math.max(60,l.w*.2))return;const p=r.ax?[r.c,g.x]:[g.x,r.c],d=Math.hypot(p[0]-l.x,p[1]-l.y);if(d<4500)C.push({d,g,i})})}));C.sort((a,b)=>a.d-b.d);const u=new Set,v=new Set;for(const c of C){if(u.has(c.i)||v.has(c.g))continue;u.add(c.i);v.add(c.g);if(keep){c.g.o=lab[c.i];lab[c.i].u=1}}
 /* two openings side by side */
 if(keep)run.forEach(r=>{for(const g of[...r.gap]){if(g.o||g.w<900)continue;const p=r.ax?[r.c,g.x]:[g.x,r.c],l=lab.filter(l=>!l.u&&Math.hypot(p[0]-l.x,p[1]-l.y)<4500).sort((a,b)=>Math.hypot(p[0]-a.x,p[1]-a.y)-Math.hypot(p[0]-b.x,p[1]-b.y));for(let i=0;i<l.length&&!g.o;i++)for(let j=0;j<i;j++)if(Math.abs(l[i].w+l[j].w-g.w)<g.w*.1){const w=g.w;g.o=l[i];l[i].u=1;l[j].u=1;g.w=w*l[i].w/(l[i].w+l[j].w);r.gap.push({w:w-g.w,x:g.x,o:l[j]});break}}});return u.size}
