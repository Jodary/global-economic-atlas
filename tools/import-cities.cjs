// node tools/import-cities.cjs economic-atlas/raw/cities-open.json
// Source: https://chinaciv.ai/data/cities-open.json (ChinaCiv, chinaciv.ai, CC BY 4.0).
// Keep exact boundary matches only. Do not assign municipal totals to districts.
const fs=require('node:fs'), assert=require('node:assert/strict');
global.window={};
require('../data/regional.js');
require('../data/city-index.js');
require('../assets/regions/CHN.js');
const {meta,cities}=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
assert.equal(meta.license,'CC BY 4.0');
const byCode=new Map(cities.map(c=>[c.code,c]));
const provinces=window.regional.groups.filter(g=>g.parent==='CHN').flatMap(g=>g.rows);
const result={};
const fields=['gdp_yi','population_wan','gdp_per_capita_yuan','primary_yi','secondary_yi','tertiary_yi',
  'budget_revenue_yi','retail_yi','income_all_yuan','income_urban_yuan','income_rural_yuan'];
function ref(obj){
  assert.ok(['https:','http:'].includes(new URL(obj.source_url).protocol));
  return [obj.source,obj.source_url];
}
window.atlasRegions.forEach(([province,,,,,towns],part)=>{
  const parent=provinces.find(r=>r.name===province).id;
  towns.forEach(([name,,,,shape],index)=>{
    if(!shape)return;
    const code=String(window.atlasPlaces.CHN[part][index][3]);
    const c=byCode.get(code);
    if(!c)return;
    assert.equal(name,c.name_full);
    const {economy:e,population:p}=c;
    const record={code,part,parent,name};
    if(e){
      record.year=e.year;
      record.source=ref(e);
      record.preliminary=!!e.figures.gdp_yi?.preliminary;
      record.values=fields.map(k=>{
        const f=e.figures[k];
        if(!f)return null;
        assert.equal(f.year,e.year);assert.equal(f.source_url,e.source_url);
        assert.ok(Number.isFinite(f.value));
        return f.value;
      });
    }else{
      assert.equal(p.unit,'人');
      record.census=p.value;record.year=p.year;record.source=ref(p);
    }
    result[parent+':'+name]=record;
  });
});
const records=Object.values(result);
console.log({matched:records.length,gdp:records.filter(r=>r.values?.[0]!=null).length});
fs.writeFileSync('data/china-cities.js','// ChinaCiv, chinaciv.ai (CC BY 4.0) — https://chinaciv.ai/data/\nwindow.chinaCities='+JSON.stringify(result)+';\n');
