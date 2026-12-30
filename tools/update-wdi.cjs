// Run from the repository root with Node 24 and curl. Only write after all series pass.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const {execFile} = require('node:child_process');
const run = require('node:util').promisify(execFile);
global.window = {};
require('../data/countries.js');
const years = Array.from({length:10}, (_,i)=>2016+i);
const defaultYear = years.at(-1);
// key, WDI series, Chinese name, unit, section
const fields = [
  ['gdp','NY.GDP.MKTP.CD','GDP','现价美元','经济规模'],
  ['growth','NY.GDP.MKTP.KD.ZG','实际 GDP 增速','%','经济规模'],
  ['perCapita','NY.GDP.PCAP.CD','人均 GDP','现价美元','经济规模'],
  ['ppp','NY.GDP.PCAP.PP.CD','人均 GDP（购买力平价）','现价国际元','经济规模'],
  ['inflation','FP.CPI.TOTL.ZG','居民消费价格涨幅','%','物价与就业'],
  ['unemployment','SL.UEM.TOTL.ZS','失业率（ILO 模型估计）','%','物价与就业'],
  ['pop','SP.POP.TOTL','总人口','人','人口与发展'],
  ['popGrowth','SP.POP.GROW','人口增速','%','人口与发展'],
  ['urban','SP.URB.TOTL.IN.ZS','城镇人口占比','%','人口与发展'],
  ['life','SP.DYN.LE00.IN','出生时预期寿命','岁','人口与发展'],
  ['agri','NV.AGR.TOTL.ZS','农林牧渔业','占 GDP %','产业增加值'],
  ['industry','NV.IND.TOTL.ZS','工业（含建筑业）','占 GDP %','产业增加值'],
  ['manufacturing','NV.IND.MANF.ZS','其中，制造业','占 GDP %','产业增加值'],
  ['services','NV.SRV.TOTL.ZS','服务业','占 GDP %','产业增加值'],
  ['exports','NE.EXP.GNFS.CD','货物和服务出口','现价美元','贸易与投资'],
  ['imports','NE.IMP.GNFS.CD','货物和服务进口','现价美元','贸易与投资'],
  ['trade','NE.TRD.GNFS.ZS','进出口总额','占 GDP %','贸易与投资'],
  ['investment','NE.GDI.TOTL.ZS','资本形成总额','占 GDP %','贸易与投资'],
  ['fdi','BX.KLT.DINV.WD.GD.ZS','外商直接投资净流入','占 GDP %','贸易与投资'],
  ['account','BN.CAB.XOKA.GD.ZS','经常账户余额','占 GDP %','贸易与投资']
];
const countries = window.countries.map(({id,name,region,en,iso})=>({id,name,region,en,iso,series:{}}));
const index = new Map(countries.map(c=>[c.id,c]));
assert.equal(index.size,195);
assert.equal(countries.length,index.size);
const versions = new Set();
async function download([key,code]) {
  const url = 'https://api.worldbank.org/v2/country/all/indicator/'+code+
    '?format=json&date='+years[0]+':'+years.at(-1)+'&per_page=5000&source=2';
  const {stdout} = await run(process.platform==='win32'?'curl.exe':'curl',
    ['-fsSL','--max-time','60','--retry','3',url],{maxBuffer:8e6,windowsHide:true});
  const [meta,rows] = JSON.parse(stdout.replace(/^\uFEFF/,''));
  assert.equal(meta.sourceid,'2');
  assert.equal(meta.pages,1);
  assert.equal(rows.length,meta.total);
  assert.match(meta.lastupdated,/^\d{4}-\d{2}-\d{2}$/);
  versions.add(meta.lastupdated);
  const seen = new Set(), values = [], counts = years.map(()=>0);
  for(const c of countries)c.series[key]=years.map(()=>null);
  for(const r of rows){
    assert.equal(r.indicator.id,code);
    const id=r.countryiso3code, i=years.indexOf(+r.date), v=r.value;
    if(!id){if(i===0 && key==='gdp')console.log('跳过无三字码的条目',r.country);continue}
    assert.ok(i>=0 && !seen.has(id+i),code+' '+id+' '+r.date);
    seen.add(id+i);
    if(!index.has(id))continue;
    if(v!==null){
      assert.ok(Number.isFinite(v));
      counts[i]++;
      values.push(v);
      index.get(id).series[key][i]=v;
    }
  }
  for(const c of countries)if(c.id!=='VAT')years.forEach((_,i)=>assert.ok(seen.has(c.id+i),c.id+' '+key));
  assert.ok(values.length>0);
  const matched = countries.reduce((n,c)=>n+years.filter((_,i)=>seen.has(c.id+i)).length,0);
  console.log(key,'匹配',matched,'名录独有',countries.length*years.length-matched,'来源独有',rows.length-matched,
    '各年有值',counts.join('/'),'范围',Math.min(...values),Math.max(...values));
}
async function update(){
  for(let i=0;i<fields.length;i+=4)await Promise.all(fields.slice(i,i+4).map(download));
  assert.equal(versions.size,1,'WDI 版本不一致，请重新下载');
  const wdi={years,defaultYear,version:[...versions][0],fields};
  for(const c of countries)c.series=Object.fromEntries(fields.map(([k])=>[k,c.series[k]]));
  const data='window.wdi='+JSON.stringify(wdi)+';\nwindow.countries=[\n'+countries.map(c=>JSON.stringify(c)).join(',\n')+'\n];\n';
  console.log('WDI',wdi.version);
  fs.writeFileSync('data/countries.js',data);
}
update().catch(err=>{console.error(err);process.exitCode=1});
