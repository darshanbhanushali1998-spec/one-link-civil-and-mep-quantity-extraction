/* Made-up schedules and layouts with known answers. */
import{createRequire}from'module';const rq=createRequire(import.meta.url),Cl=rq('../lib/clipper.js'),X=rq('exceljs');import{read,merge,book,ties}from'../sheet.js';
let bad=0;const ok=(c,m)=>{if(!c){bad++;console.log('FAIL',m)}},near=(a,b,m)=>ok(Math.abs(a-b)<1e-3*Math.max(1,b),`${m} ${a} not ${b}`);
const texts=[],polys=[],t=(s,x,y,r=0,h=200)=>texts.push({s,p:[x,y],h,r,l:'t'}),rect=(x,y,w,h)=>polys.push({l:'f',c:true,k:[],v:[[x-w/2,y-h/2],[x+w/2,y-h/2],[x+w/2,y+h/2],[x-w/2,y+h/2]]});
/* schedules */
[['F1',2000,1500,400,'T12@150 C/C','T10@150 C/C','--','--'],['F2',3000,3000,600,'T16@200','T16@200','T12@200','T12@200']].forEach((r,i)=>r.forEach((c,j)=>t(String(c),100000+j*2500,-i*900)));
const col=(n,x,a,b,bars,z,term)=>{t(n,x,50000);t(bars,x,50900);t(String(a),x,51700);t(String(b),x-900,52500,Math.PI/2);t('T8 @ 100',x-900,54800);t('T8 @ '+z,x+900,54800);if(term)t(term,x,58000)};
col('C1',100000,230,450,'4-T16 + 4-T12',200);col('C2',105000,300,300,'8-T12',150,'COLUMN TERMINATED AT PLINTH LVL');
/* layouts: 3 x 2 grid, the column plan is somewhere else in the file */
const X0=[0,5000,10000],Y0=[0,6000];Y0.forEach((y,j)=>{X0.forEach((x,i)=>{const f=i===1?'F2':'F1';t(f,x+200,y+300);rect(x,y,f==='F2'?3000:1500,f==='F2'?3000:2000);t((i===1?'C2 300×300':'C1 230x450'),x+30300,y+200)});for(const o of[0,30000]){t('AB'[j],o-4000,y);t('AB'[j],o+14000,y)}});X0.forEach((x,i)=>{for(const o of[0,30000]){t(String(i+1),o+x,-4000);t(String(i+1),o+x,10000)}});
const m=merge([read({texts,polys,lines:[],arcs:[]},[],Cl)]);
ok(m.fp?.length===6,'footings '+m.fp?.length);ok(m.cp?.length===6,'columns '+m.cp?.length);ok(m.cp?.every((c,i)=>c.f===(c.n==='C2'?'F2':'F1')),'column to footing');ok(m.fp?.every(f=>'AB'.includes(f.g)&&'123'.includes(f.v)),'grids');ok(m.col.C2?.term==='plinth','stops at plinth');ok(m.col.C1?.a===230&&m.col.C1?.b===450,'column size '+JSON.stringify(m.col.C1));
const r=book(X,m,{h1:2,h2:3,name:'T'}),a=Object.fromEntries(r.abstract.map(x=>[x.d,x.q]));
near(a['RCC in footings'],4*1.2+2*5.4,'footing concrete');near(a['Shuttering of footings'],4*7*.4+2*12*.6,'footing shuttering');near(a['PCC below footings'],4*2.2*1.7*.1+2*3.2*3.2*.1,'PCC');
near(a['RCC in columns'],4*.23*.45*4.6+2*.09*1.4,'column concrete');near(a['Shuttering of columns'],4*1.36*4.6+2*1.2*1.4,'column shuttering');
/* F1 by hand: along B 11 bars of 12 mm, 1.9+0.3-0.048; along L 14 bars of 10 mm, 1.4+0.3-0.04 */
const kg=d=>+(d*d/162.2).toFixed(3),f1=(Math.ceil(1.4/.15)+1)*(2.2-.048)*kg(12)+(Math.ceil(1.9/.15)+1)*(1.7-.04)*kg(10);near(r.w.getWorksheet('Footing BBS').getCell('W4').value.result,f1,'F1 steel');
ok(ties(600,230,10).rings.length===1&&ties(600,230,10).links.length===1,'10 bars');ok(ties(450,230,8).links.length===0,'8 bars');ok(ties(450,450,12).rings.length===2,'12 bars');
/* schedules in one file, layouts in another; a small footing carries the wrong mark; bars on a second line; a later table and a part plan */
{const S={texts:[],polys:[],lines:[],arcs:[]},P={texts:[],polys:[],lines:[],arcs:[]},p=(F,s,x,y,r=0,h=200)=>F.texts.push({s,p:[x,y],h,r,l:'t'}),bx=(x,y,w,h)=>P.polys.push({l:'f',c:true,k:[],v:[[x-w/2,y-h/2],[x+w/2,y-h/2],[x+w/2,y+h/2],[x-w/2,y+h/2]]});
 [['F1',2000,1500,400,'T12@150 C/C','T10@150 C/C'],['F2',2100,1400,325,'T10@150 C/C','T10@150 C/C'],['F9',9000,6000,450,'T12@100 C/C','T12@100 C/C']].forEach((r,i)=>r.forEach((c,j)=>p(S,String(c),j*2500,-i*900)));
 const beam=(k,y,mid,x=60000)=>[k,'230','450','2-T16','2-T16','2-T16','3-T16',mid,'3-T16','2L-T8@150 C/C','2L-T8@200 C/C','2L-T8@150 C/C'].forEach((c,j)=>p(S,c,x+j*1500,y));beam('PB1',0,'2-T16');p(S,'2-T12',60000+6*1500,-340);beam('PB2',-1100,'2-T16');beam('PB2',-40000,'2-T20',20000);beam('PB2a',-41100,'2-T16',20000);
 const Y=[0,6000,12000];Y.forEach((y,j)=>{[0,5000,10000].forEach((x,i)=>{const f=i===1?'F9':'F1';p(P,f,x-300,y+300);bx(x,y,f==='F9'?2100:2000,f==='F9'?1400:1500)});p(P,'A1-'+'ABC'[j],-4000,y);p(P,'A1-'+'ABC'[j],14000,y)});[0,5000,10000].forEach((x,i)=>{p(P,'A1-'+(i+1),x,-4000);p(P,'A1-'+(i+1),x,16000)});
 for(const o of[[S,P],[P,S]]){const m=merge(o.map(f=>read(f,[],Cl))),c={};m.fp?.forEach(f=>c[f.n]=(c[f.n]||0)+1);ok(c.F1===6&&c.F2===3&&!c.F9,'mark put right by the drawn size '+JSON.stringify(c));ok(m.warn.some(w=>/F9 drawn 2100x1400 = F2/.test(w)),'and said so');ok(m.fp?.every(f=>'ABC'.includes(f.g)&&'123'.includes(f.v)),'grids of the second file');
  ok(JSON.stringify(m.beam.PB1.top[0])==='[[3,16],[2,12]]'&&m.beam.PB1.top[2].length===1,'second line of a cell '+JSON.stringify(m.beam.PB1.top));ok(m.beam.PB2.top[1][0][1]===20,'later table first')}
 const run=(beams)=>({foot:{},col:{},beam:{},fp:null,cp:null,warn:[],runs:[{pre:'PB',grid:'A/(1-3)',b:230,D:[450],beams}]}),q=merge([run([{n:'PB2a',G:1.2,L:1},{n:'PB2',G:3,L:2.7}]),run([{n:'PB1',G:4,L:3.7},{n:'PB2',G:5,L:4.7},{n:'PB3',G:4,L:3.7}])]),l=Object.fromEntries(q.runs.flatMap(r=>r.beams).map(b=>[b.n,b.L]));ok(Object.keys(l).length===4&&l.PB2===2.7&&l.PB2a===1,'part plan '+JSON.stringify(l))}
await r.w.xlsx.writeBuffer();console.log(bad?bad+' failed':'ok, measurement sheet');process.exit(bad?1:0)
