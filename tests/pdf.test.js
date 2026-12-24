const {chromium}=require('playwright'),fs=require('fs'),http=require('http');const N=__dirname+'/node_modules/',D=__dirname+'/../';
http.createServer((q,r)=>{const f=D+(q.url==='/'?'index.html':q.url.slice(1).split('?')[0]);if(!fs.existsSync(f))return r.writeHead(404).end();r.setHeader('content-type',f.endsWith('js')?'text/javascript':'text/html');r.end(fs.readFileSync(f))}).listen(8123);
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:1280,height:860}});
p.on('pageerror',e=>console.log('PAGEERR',e.message));p.on('console',m=>m.type()=='error'&&console.log('ERR',m.text()));
await p.route('**/cdnjs.cloudflare.com/**',r=>{const u=r.request().url();r.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:fs.readFileSync(u.includes('worker')?N+'pdfjs-dist/build/pdf.worker.min.js':u.includes('exceljs')?N+'exceljs/dist/exceljs.min.js':N+'pdfjs-dist/build/pdf.min.js')})});
await p.route('**/fonts.googleapis.com/**',r=>r.fulfill({contentType:'text/css',body:''}));
await p.addInitScript(()=>{const store=self.__store={};const C=path=>({doc:i=>Dc(path+'/'+i),orderBy(){return this},limit(){return this},async get(){const docs=Object.keys(store).filter(k=>k.startsWith(path+'/')&&!k.slice(path.length+1).includes('/')).map(k=>({id:k.split('/').pop(),data:()=>store[k]}));return{docs,size:docs.length}}});const Dc=path=>({async set(v){JSON.stringify(v,(k,x)=>{if(x===undefined)throw Error('undef '+k);return x});store[path]=JSON.parse(JSON.stringify(v))},async get(){return{exists:path in store,data:()=>store[path]}},async delete(){delete store[path]},collection:n=>C(path+'/'+n)});
 self.__calls=[];const sample=async(pr,o)=>{const n0=self.__n=(self.__n||0)+1;__calls.push({len:pr.length,imgs:o.images?.length,pr,b:o.images?await Promise.all(o.images.map(async x=>{const i=await createImageBitmap(x);return[i.width,i.height,x.size]})):0});await new Promise(r=>setTimeout(r,300));
  const first=n0===1;let t;
  if(pr.startsWith('You are checking'))t='{"id":2,"set":{"d":0.4},"why":"from <b>schedule</b>"}\n{"id":3,"drop":"same as row 1"}\n{"query":"No <img src=x onerror=alert(1)> DPC"}\n{"end":1}';
  else{t='{"t":"sheet","no":"S-101","title":"Foundation plan","scale":50,"typical":2}\n{"t":"row","trade":"civil","sec":"Concrete","desc":"RCC M25 in footings","unit":"m3","nos":6,"l":1.5,"b":1.5,"d":0.4,"f":null,"loc":"F1","how":"read","basis":"schedule"}\n{"t":"row","trade":"civil","sec":"Concrete","desc":"RCC M25 <b>x</b>","unit":"m3","nos":6,"l":1.5,"b":1.5,"d":null,"f":null,"loc":"F1","how":"read","basis":"schedule"}\n{"t":"row","trade":"civil","sec":"Concrete","desc":"RCC M25 in footings","unit":"m3","nos":6,"l":1.5,"b":1.5,"d":0.4,"loc":"dup","how":"read"}\n{"t":"row","trade":"civil","sec":"Reinforcement","desc":"Rebar 12 mm Fe500","unit":"kg","nos":120,"l":1.4,"b":null,"d":null,"f":0.888,"loc":"F1","how":"counted"}\n{"t":"row","trade":"fab","sec":"Plates","desc":"Base plate 20 mm","unit":"kg","nos":4,"l":0.4,"b":0.4,"d":null,"f":157,"loc":"BP1","how":"scaled"}\n{"t":"que';if(!first)t+='ry","text":"Slab?"}\n{"t":"end"}'}
  o.onText({text:t.slice(0,300),delta:''});return{text:t,truncated:first}};
 sample.limits=async()=>({images:{maxCount:+(self.__max||20)}});
 self.claude={use:async n=>({sample,db:{collection:C},user:{id:async()=>'u1'},downloads:{save:async r=>{self.__file={n:r.filename,d:Array.from(new Uint8Array(await r.data.arrayBuffer()))}}}})[n]||null}});
await p.goto('http://localhost:8123/');await p.waitForTimeout(500);await p.screenshot({path:'1.png'});
await p.setInputFiles('#file',__dirname+'/a1.pdf');await p.waitForSelector('.sh img');await p.waitForTimeout(500);
await p.click('#run');await p.waitForFunction(()=>/measured/.test(document.getElementById('rmsg').textContent),{timeout:60000});
console.log(await p.textContent('#rmsg'));
const c=await p.evaluate(()=>__calls.map(c=>[c.len,c.imgs,JSON.stringify(c.b).slice(0,160)]));console.log(c);
console.log(await p.evaluate(()=>__calls[0].pr.split('TEXT ON THIS SHEET')[1].slice(0,300)));
console.log(await p.evaluate(()=>[...document.querySelectorAll('#out tr')].map(r=>r.innerText.replace(/\s+/g,' ')).join('\n')));
await p.fill('#rate-0','5000');await p.press('#rate-0','Tab');console.log('tot',await p.textContent('#tot'));
await p.selectOption('#units','i');console.log('imp',await p.inputValue('#rate-0'),await p.textContent('#tot'));await p.selectOption('#units','m');
await p.click('#xls');await p.waitForFunction(()=>self.__file,{timeout:20000});const f=await p.evaluate(()=>__file);fs.writeFileSync('o.xlsx',Buffer.from(f.d));console.log(f.n);
await p.screenshot({path:'2.png',fullPage:true});
await p.click('[data-t=mb]');await p.screenshot({path:'3.png',fullPage:true});
await p.click('[data-t=qs]');console.log(await p.textContent('#out'));
await p.click('[data-a=open]');await p.waitForTimeout(800);
// 100mm on paper at 1:50 = 5 m
await p.click('[data-m=len]');const bx=await p.locator('#board').boundingBox();const k=bx.width/841;await p.mouse.click(bx.x+100*k,bx.y+100*k);await p.mouse.click(bx.x+200*k,bx.y+100*k);console.log('len',await p.textContent('#vr'));
await p.fill('#mdesc','Pipe');await p.screenshot({path:'4.png'});await p.click('#mgo');await p.click('#vx');
await p.waitForTimeout(1500);console.log(await p.textContent('#saved'),Object.keys(await p.evaluate(()=>__store)));
const pid=await p.evaluate(()=>Object.keys(__store)[1].split('/')[3]);await p.click('#pnew');await p.waitForTimeout(300);await p.selectOption('#plist',{index:1});await p.waitForTimeout(500);console.log('reopened rows',await p.textContent('#tab-mb'));
await p.click('#pnew');await p.click('#demo');await p.waitForSelector('.sh img');
for(const w of[400]){await p.setViewportSize({width:w,height:850});console.log('ovf',await p.evaluate(()=>document.documentElement.scrollWidth));}
await p.selectOption('#plist',{index:1}).catch(()=>{});await p.waitForTimeout(800);await p.click('[data-t=mb]').catch(()=>{});await p.emulateMedia({colorScheme:'dark'});await p.screenshot({path:'5.png',fullPage:true});console.log('ovf',await p.evaluate(()=>document.documentElement.scrollWidth));
await b.close();process.exit()})().catch(e=>{console.log(e);process.exit(1)})
