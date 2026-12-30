// Run after node 生成发布版.cjs to check both offline copies.
const assert = require('node:assert/strict');
const fs = require('node:fs');
global.window = {};
require('../data/countries.js');
require('../assets/world.js');
const labels = [...window.worldSVG.matchAll(/data-label="(\w+)"/g)].map(m=>m[1]);
assert.deepEqual(labels.sort(),window.countries.map(x=>x.id).sort());
let areas=0,places=0,empty=0;
for(const {id} of window.countries){
  const file='assets/regions/'+id+'.js';
  assert.equal(fs.readFileSync(file,'utf8'),fs.readFileSync('economic-atlas/dist/'+file,'utf8'));
  require('../'+file);
  const rows=window.atlasRegions;
  assert.ok(rows.length,id);
  for(const [name,,x,y,d,cities] of rows){
    assert.ok(name && Number.isFinite(x+y) && d.startsWith('M') && d.endsWith('Z'),id);
    areas++;
    if(!cities.length)empty++;
    for(const [city,,a,b,path] of cities){
      assert.ok(city && Number.isFinite(a+b),id+' '+name);
      if(path!=null){
        assert.ok(path.startsWith('M') && path.endsWith('Z'),city);
        assert.ok(Math.abs(a-x)<30000 && Math.abs(b-y)<30000,city);
      }
      places++;
    }
  }
  if(id==='CHN'){
    assert.equal(rows.length,34);
    const gd=rows.find(r=>r[0]==='广东省')[5];
    assert.equal(gd.length,21);
    assert.ok(gd.find(c=>c[0]==='深圳市')[4].length>100);
  }
}
console.log({labels:labels.length,areas,places,empty});
