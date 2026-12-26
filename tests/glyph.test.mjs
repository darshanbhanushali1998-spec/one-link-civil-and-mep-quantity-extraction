/* Words drawn as filled outlines, built from the stored letter shapes at another size and place. */
import{TPL,filledWords}from'../glyph.js';let bad=0;const ok=(c,m)=>{if(!c){bad++;console.log('FAIL',m)}};
const fills=[],pre={},put=(word,x,y,h,up)=>{for(const c of word){if(c===' '){x+=h*.5;continue}if(c==='-'){add([[x,y+h*.5],[x+h*.32,y+h*.5],[x+h*.32,y+h*.6],[x,y+h*.6]],up);x+=h*.45;continue}const t=TPL.find(t=>t.c===c),w=h*t.a;for(let j=0;j<14;j++)for(let i=0;i<10;i++)if(t.s[j*10+i]>1){const a=x+i*w/10,b=y+j*h/14;add([[a,b],[a+w/10,b],[a+w/10,b+h/14],[a,b+h/14]],up)}x+=w+h*.16}};
const add=(v,up)=>fills.push({k:'0,0,0',p:[{v:up?v.map(([a,b])=>[300+b,200-a]):v}]});
put('PB27',10,10,2.4);put('2-T16',40,10,2.4);put('T8@150',70,10,2.6);put('C15',10,30,3);put('F24',40,30,3);put('A1-V',70,30,2.8);put('1500',10,60,2.5,1);
fills.push({k:'0,0,0',p:[{v:[[0,31.5],[100,31.5],[100,31.58],[0,31.58]]}]});for(let x=0;x<100;x+=6)fills.push({k:'0,0,0',p:[{v:[[x,31.8],[x+4,31.8],[x+4,31.88],[x,31.88]]}]});
const w=filledWords(fills),has=s=>w.some(q=>q.s===s);for(const s of['PB27','2-T16','T8@150','C15','F24','A1-V','1500'])ok(has(s),s+' in '+w.map(q=>q.s).join(' | '));ok(w.find(q=>q.s==='1500')?.r>1,'turned word');
console.log(bad?bad+' failed':'ok, outline letters');process.exit(bad?1:0)
