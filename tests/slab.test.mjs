/* A made-up floor: two panels between beams, one with an opening, and a cantilever with a drawn edge. */
import{createRequire}from'module';const X=createRequire(import.meta.url)('exceljs');import{slabs}from'../slab.js';import{merge,book}from'../sheet.js';
let bad=0;const near=(a,b,m)=>{if(!(Math.abs(a-b)<2e-3*Math.max(1,Math.abs(b)))){bad++;console.log('FAIL',m,a,'not',b)}};
const texts=[],polys=[],lines=[],t=(s,x,y)=>texts.push({s,p:[x,y],h:200,w:s.length*140,r:0,l:'t'}),bm=(n,x0,y0,x1,y1)=>{const v=x0===x1,h=115;polys.push({l:'b',c:true,k:[],v:v?[[x0-h,y0],[x0+h,y0],[x0+h,y1],[x0-h,y1]]:[[x0,y0-h],[x1,y0-h],[x1,y0+h],[x0,y0+h]]});return{n,b:230,D:[450],L:5,G:5,x:(x0+x1)/2,y:(y0+y1)/2,run:n,seq:0,dir:v?[0,1]:[1,0],p0:[x0,y0],p1:[x1,y1]}};
/* beams on x = 0, 4000, 10000 and y = 0, 5000 */
const beams=[bm('B1',0,0,4000,0),bm('B2',4000,0,10000,0),bm('B3',0,5000,4000,5000),bm('B4',4000,5000,10000,5000),bm('B5',0,0,0,5000),bm('B6',4000,0,4000,5000),bm('B7',10000,0,10000,5000)];
t('S1',2000,2500);t('S2',7000,2500);t('S3',10700,2500);lines.push({l:'x',a:[5000,1000],b:[6000,1800]},{l:'x',a:[5000,1800],b:[6000,1000]});
polys.push({l:'b',c:false,k:[],v:[[10115,-115],[11315,-115],[11315,5115],[10115,5115]]});
[['S1','150 MM','2-WAY','T10 @ 125','T10 @ 150','T8 @ 200'],['S2','175 MM','DOUBLE MAT','T12 @ 125','T10 @ 150','-'],['S3','250/150MM','CANT','REFER SECTION 4-4','-']].forEach((r,i)=>r.forEach((c,j)=>t(c,j*2500,-20000-i*700)));
const s=slabs({texts,polys,lines,arcs:[]},[{beams,box:[-3000,-3000,13000,8000]}],[]),p=Object.fromEntries(s.panels.map(q=>[q.n,q]));
if(s.panels.length!==3||s.lost.length){bad++;console.log('FAIL panels',s.panels.length,s.lost)}
near(p.S1.area,3.77*4.77,'S1 area');near(p.S2.area,5.77*4.77-.8,'S2 area less opening');near(p.S2.cut,.8,'opening');near(p.S3.area,1.2*5.23,'cantilever');near(p.S3.free,1.2+1.2+5.23,'open edge');near(p.S3.sup,5.23,'edge on beam');near(s.sch.S3.t,200,'average thickness');if(s.sch.S2.type!=='double'||s.sch.S1.d[1]!==200){bad++;console.log('FAIL schedule',s.sch)}
const part={foot:{},col:{},beam:{},fp:null,cp:null,runs:[],pcc:0,warn:[],slab:s},m=merge([part,part]),b=book(X,m,{name:'T'}),a=Object.fromEntries(b.abstract.map(x=>[x.d,x.q])),kg=d=>+(d*d/162.2).toFixed(3);
near(a['RCC in slabs'],3.77*4.77*.15+(5.77*4.77-.8)*.175+1.2*5.23*.2,'concrete, and the same sheet twice counts once');
near(a['Shuttering of slabs'],3.77*4.77-17.08*.15+5.77*4.77-.8+3.6*.175-21.08*.175+6.276+7.63*.2-5.23*.2,'shuttering');
const n=(l,q)=>Math.ceil(+(l/q).toFixed(6))+1,s1=(n(4.77,.125)*4.17+n(3.77,.15)*5.17)*kg(10),s2=2*((n(5.77,.125)*5.17-.8/.125)*kg(12)+(n(4.77,.15)*6.17-.8/.15)*kg(10));near(a['Steel in slabs']*1000,s1+s2,'steel');
if(b.part['Steel in slabs']!==1){bad++;console.log('FAIL cantilever steel not marked')}
console.log(bad?bad+' failed':'ok, slabs');process.exit(bad?1:0)
