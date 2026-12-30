// Run after node 生成发布版.cjs to check both offline copies.
const assert = require('node:assert/strict');
const fs = require('node:fs');
global.window = {};
require('../data/countries.js');
require('../assets/world.js');
require('../data/city-index.js');
require('../data/china-cities.js');
require('../data/研究档案.js');
const placeData=window.atlasPlaces;
const published='economic-atlas/dist/';
assert.equal(fs.readFileSync(published+'data/china-cities.js','utf8'),fs.readFileSync('data/china-cities.js','utf8'));
let populationCount=0;
const labels = [...window.worldSVG.matchAll(/data-label="(\w+)"/g)].map(m=>m[1]);
assert.deepEqual(labels.sort(),window.countries.map(x=>x.id).sort());
let areas=0,places=0,empty=0;
for(const {id} of window.countries){
  const file='assets/regions/'+id+'.js';
  assert.equal(fs.readFileSync(file,'utf8'),fs.readFileSync('economic-atlas/dist/'+file,'utf8'));
  require('../'+file);
  const rows=window.atlasRegions;
  require('../'+published+'data/places/'+id+'.js');
  assert.deepEqual(window.atlasPlaces[id],placeData[id]);
  assert.equal(placeData[id].length,rows.length);
  assert.ok(rows.length,id);
  for(const [part,[name,,x,y,d,cities]] of rows.entries()){
    assert.equal(cities.length,placeData[id][part].length);
    assert.equal(new Set(cities.map(t=>t[0])).size,cities.length,id+' '+name);
    assert.ok(name && Number.isFinite(x+y) && d.startsWith('M') && d.endsWith('Z'),id);
    areas++;
    if(!cities.length)empty++;
    for(const [index,[city,,a,b,path]] of cities.entries()){
      const [lon,lat,pop]=placeData[id][part][index];
      assert.ok(Math.abs(lon)<=180&&Math.abs(lat)<=90,city);
      if(pop!==null){assert.ok(Number.isFinite(pop)&&pop>0);populationCount++}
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
    for(const [name] of gd)assert.equal(window.cityEconomy['CN-GD'].rows[name].length,5);
    for(const {part,code,name,values,census,source} of Object.values(window.chinaCities)){
      const index=rows[part][5].findIndex(t=>t[0]===name);
      assert.ok(index>=0,name);
      assert.equal(String(placeData[id][part][index][3]),code,name);
      assert.ok(census>0||values.some(Number.isFinite),name);
      assert.match(source[1],/^https?:\/\//);
    }
  }
}
const cities=Object.values(window.chinaCities);
console.log({labels:labels.length,areas,places,empty,populationCount,china:cities.length,gdp:cities.filter(c=>c.values?.[0]!=null).length});
