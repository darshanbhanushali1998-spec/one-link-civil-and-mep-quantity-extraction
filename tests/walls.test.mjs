/* A made-up room: pale filled walls, columns, a door, two windows, two doors side by side, with known lengths. */
import{createRequire}from'module';const rq=createRequire(import.meta.url),Cl=rq('../lib/clipper.js'),X=rq('exceljs');import{walls}from'../wall.js';import{merge,book}from'../sheet.js';
let bad=0;const near=(a,b,m)=>{if(!(Math.abs(a-b)<2e-3*Math.max(1,b))){bad++;console.log('FAIL',m,a,'not',b)}};
const tint=[],texts=[],r=(k,x,y,X,Y)=>tint.push({k,v:[[x,y],[X,y],[X,Y],[x,Y]]}),b='233,224,210',c='200,200,255',t=(s,x,y)=>texts.push({s,p:[x-300,y],h:200,w:600,r:0});
/* outside 10.0 x 6.0 m, 230 walls, 300 x 230 columns at the corners */
for(const x of[0,9700])for(const y of[0,5770])r(c,x,y,x+300,y+230);
r(b,300,0,4000,230);r(b,5000,0,9700,230);t('D1',4500,900);t('W1000xH2100',4500,600);t('SILL0',4500,300);
r(b,300,5770,2000,6000);r(b,2600,5770,7000,6000);r(b,7600,5770,9700,6000);for(const[x,n]of[[2300,1],[7300,2]]){t('W'+n,x,5400);t('W600XH900',x,5100);t('SILL 900',x,4800)}
r(b,0,230,230,5770);r(b,9770,230,10000,5770);
/* 115 partition with a double gap for two 800 doors */
r(b,5000,230,5115,1500);r(b,5000,3100,5115,5770);t('D2',5600,2000);t('W800xH2100',5600,1900);t('D3',5600,2800);t('W800xH2100',5600,2700);
for(const[k,x]of[['1',115],['2',9885]]){t(k,x,-3000);t(k,x,9000)}for(const[k,y]of[['A',5885],['B',115]]){t(k,-3000,y);t(k,13000,y)}
const w=walls({texts,tint},Cl),L=Object.fromEntries(w.lines.map(l=>[l.grid+' '+l.t,l]));
near(w.lines.length,5,'walls');near(L['B/(1-2) 230'].eff,9.4,'front');near(L['A/(1-2) 230'].eff,9.4,'back');near(w.lines.filter(l=>l.t===115)[0].eff,5.54,'partition');near(w.unused.length,0,'openings left');near(w.lines.flatMap(l=>l.op).length,5,'openings');
const a=Object.fromEntries(book(X,merge([{foot:{},col:{},beam:{},runs:[],warn:[],walls:w}]),{hw:3,name:'T'}).abstract.map(x=>[x.d,x.q]));
const ln=.15*(1.6*.23+4*1.2*.23+2*1.4*.115);near(a['RCC in lintels'],ln,'lintels');
near(a.Masonry,3*.23*(18.8+2*5.54)+3*.115*5.54-(1*2.1*.23+2*.6*.9*.23+2*.8*2.1*.115)-ln,'masonry');
console.log(bad?bad+' failed':'ok, walls and openings');process.exit(bad?1:0)
