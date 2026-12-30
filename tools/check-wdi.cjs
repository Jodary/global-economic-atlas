// Offline checks for both the repository and the Netlify build.
const assert = require('node:assert/strict');
global.window = {};
require('../data/countries.js');
const {countries,wdi} = window;
global.window = {};
require('../economic-atlas/dist/data/countries.js');
assert.deepEqual(window.wdi,wdi);
assert.deepEqual(window.countries.map(({path,...rest})=>rest),countries);
const {fields,years,defaultYear}=wdi;
assert.equal(countries.length,195);
assert.equal(new Set(countries.map(x=>x.id)).size,countries.length);
assert.equal(defaultYear,years.at(-1),'默认年份应为快照中的最新年份');
assert.ok(years.every((y,i)=>Number.isInteger(y)&&y===years[0]+i));
assert.equal(new Set(fields.map(f=>f[0])).size,fields.length);
assert.equal(new Set(fields.map(f=>f[1])).size,fields.length);
const counts=years.map(()=>0), discrepancies=new Set();
for(const {id,series} of countries){
  assert.deepEqual(Object.keys(series),fields.map(f=>f[0]),id);
  for(const [key] of fields){
    assert.equal(series[key].length,years.length,id+' '+key);
    series[key].forEach((v,i)=>{
      if(v===null)return;
      const where=[id,key,years[i]].join(' ');
      assert.ok(Number.isFinite(v),where);
      if(['pop','gdp','perCapita','ppp','life'].includes(key))assert.ok(v>0,where);
      if(['urban','unemployment'].includes(key))assert.ok(v>=0&&v<=100,where);
      counts[i]++;
    });
  }
  years.forEach((_,i)=>{
    const {gdp,pop,perCapita}=series;
    if(gdp[i]&&pop[i]&&perCapita[i]&&Math.abs(gdp[i]/pop[i]/perCapita[i]-1)>0.0001)discrepancies.add(id);
  });
}
for(const [key] of fields)assert.ok(countries.some(x=>x.series[key].some(Number.isFinite)),key);
console.log('WDI',wdi.version,'各年有效值',Object.fromEntries(years.map((y,i)=>[y,counts[i]])),
  '总计',counts.reduce((a,b)=>a+b),'人均值与总量除以人口相差超过 0.01%',Array.from(discrepancies));
