// Beams drawn as loose line pairs in metres: 6 x 4.7 m + 6 x 3.7 m = 50.4 m net of columns
import fs from 'fs';import assert from 'assert';import{createRequire}from'module';
import{parseDxf,analyse}from'../cad.js';
const Cl=createRequire(import.meta.url)('../lib/clipper.js');
const r=analyse(parseDxf(fs.readFileSync(new URL('./grid.dxf',import.meta.url),'utf8')),Cl),p=r.plans[0];
assert.equal(p.beams.length,12);assert.equal(p.cols,9);assert(Math.abs(p.beams.reduce((a,b)=>a+b.L,0)-50.4)<.001);
console.log('ok, 12 beams, 50.4 m');
