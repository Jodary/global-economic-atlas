// Run after the static build. Check source coverage, missing cells, and map joins.
const fs=require('node:fs');
const assert=require('node:assert/strict');
global.window={};
require('../data/countries.js');
require('../data/研究档案.js');
require('../data/regional.js');
const {groups,years}=window.regional;
const read=f=>fs.readFileSync(f,'utf8');
const dist='economic-atlas/dist/';
const snapshot=window.regional;
require('../'+dist+'data/regional.js');
assert.deepEqual(window.regional.groups,groups.map(({parent,rows})=>({
  parent,rows:rows.map(({values,...area})=>area)
})));
const published={};
require('../'+dist+'data/countries.js');
for(const c of window.countries)published[c.id]=c.path;
assert.deepEqual(years,window.wdi.years);
const ids=new Set(), counts={}, missing={};
const official={CHN:'www.stats.gov.cn',USA:'apps.bea.gov',DEU:'www.statistikportal.de',
  CAN:'www150.statcan.gc.ca',JPN:'www.esri.cao.go.jp',BRA:'ftp.ibge.gov.br',MYS:'open.dosm.gov.my',
  UZB:'siat.stat.uz',KAZ:'stat.gov.kz',KGZ:'stat.gov.kg',GEO:'geostat.ge',ZAF:'www.statssa.gov.za'};
const mapParts=require('./region-map-parts.json');
const euro=require('./eurostat-regions.json');
const oecd=require('./oecd-regions.json');
for(const parent of Object.keys(oecd))official[parent]='data-explorer.oecd.org';
for(const parent of Object.keys(euro))official[parent]='ec.europa.eu';
assert.deepEqual(new Set(groups.map(g=>g.parent)),new Set(Object.keys(official)));
function absent(parent,id,y,k,g){
  if(parent==='CHN')return (id==='CN-TW'&&[1,3].includes(k))||
    (g.rows.length===31&&y===2018&&k>=13&&k<=21);
  if(parent==='USA')return id==='US-DC'&&y===2021&&k===7;
  if(parent==='JPN')return y>2023;
  if(parent==='BRA')return y>2024;
  if(parent==='ZAF')return y<2019;
  if(parent==='KGZ')return y<2020||y>2024;
  if(parent==='KAZ'){
    if(['KZ-10','KZ-33','KZ-62'].includes(id))return y<(k===2?2022:2021);
    return k===2&&y<2018&&['KZ-61','KZ-79'].includes(id);
  }
  if(parent==='GBR')return y>(k===10?2021:2023);
  if(parent==='MYS')return k!==2&&((id==='MY-16'&&(y<2023||(y===2023&&k===5)))||
    (k===1&&['MY-14','MY-15','MY-16'].includes(id)));
  if(oecd[parent]){
    if(k===2)return y>({MEX:2025,PER:2025}[parent]??(id==='KR054'?2023:2024));
    if(k===10){
      if(parent==='COL')return y>2022||['CO81','CO85','CO86','CO88','CO91','CO94','CO95','CO97','CO99'].includes(id);
      return y>(['AUS','KOR'].includes(parent)?2023:2024)||(id==='KR054'&&y===2016);
    }
    return y>(['KOR','NZL'].includes(parent)?2022:2023);
  }
  if(!euro[parent])return false;
  const field=g.fields[k];
  if(field.startsWith('1 月 1 日人口'))return parent==='SRB'&&y===2016;
  if(parent==='LVA')return y>2023;
  if(parent==='NOR')return y>2021||
    (k===6&&['NO02','NO08','NO09'].includes(id))||
    (k===7&&!['NO06','NO0A'].includes(id));
  if(parent==='IRL'&&[0,2,4,6,7].includes(k)){
    if(['IE051','IE053'].includes(id)&&y<2018)return true;
    if(['IE062','IE063'].includes(id)&&y===2018)return true;
  }
  if(parent==='PRT'&&field.startsWith('其中制造业'))return y>2023;
  if(parent==='MKD'&&field.startsWith('境内就业'))return y>2023;
  if(id==='ITG2')return y>(field.startsWith('其中制造业')?2023:2024);
  if(['ITA','SRB'].includes(parent))return y>2023;
  if(parent==='CHE')return y>(k>3?2021:2022);
  if(parent==='ESP')return y>2023||(id.includes('-')&&field.startsWith('人均'));
  if(parent==='ALB')return y>(field.startsWith('人均')?2022:2023);
  if(parent==='ROU'&&field.startsWith('其中制造业'))return y>2023;
  if(parent==='BGR'&&field.startsWith('境内就业'))return y>2023;
  if(['NLD','POL'].includes(parent)&&field.includes('增加值')&&!field.startsWith('总'))return y>2023;
  return y>2024;
}
let values=0,zeros=0;
for(const parent of Object.keys(official)){
  require('../assets/regions/'+parent+'.js');
  const areas=window.atlasRegions;
  const names=new Set();
  const joined=new Set();
  require('../'+dist+'data/regional/'+parent+'.js');
  assert.deepEqual(window.regional,{...snapshot,groups:groups.filter(g=>g.parent===parent)});
  assert.ok(read(dist+published[parent]).includes('data/regional/'+parent+'.js'),parent);
  const country=window.countries.find(x=>x.id===parent);
  assert.ok(read(country.region+'/'+country.name+'.html').includes('data/regional.js'),parent);
  counts[parent]=0;
  missing[parent]=0;
  for(const g of groups.filter(g=>g.parent===parent)){
    assert.equal(g.fields.length,new Set(g.fields).size);
    for(const year of years){
      const refs=Array.isArray(g.sources)?g.sources:g.sources[year];
      assert.ok(refs.length);
      for(const [label,href] of refs){
        assert.ok(label);
        assert.equal(new URL(href).origin,'https://'+official[parent]);
      }
    }
    for(const {name,id,en,mapNames,values:series} of g.rows){
      assert.ok(!ids.has(id)&&!names.has(name),id);
      ids.add(id);
      names.add(name);
      const parts=areas.filter(a=>(mapNames||[name]).includes(a[0]));
      if(id in mapParts)assert.deepEqual(mapNames,mapParts[id],id);
      const aliases=mapNames||[name];
      assert.deepEqual(new Set(parts.map(a=>a[0])),new Set(aliases),id);
      const duplicates={IE042:1,IE051:2,IE052:1,IE053:1,PE15:1};
      assert.equal(parts.length,aliases.length+(duplicates[id]||0),id);
      for(const part of parts){
        assert.ok(!joined.has(part),name);
        joined.add(part);
      }
      if(en)assert.equal(en,id==='US-DC'?'District of Columbia':parts[0][1]);
      if(window.profiles[id])assert.equal(window.profiles[id].name,name);
      assert.equal(series.length,years.length);
      counts[parent]++;
      series.forEach((r,i)=>{
        const y=years[i], where=id+' '+y;
        assert.equal(r.length,g.fields.length,where);
        if(!absent(parent,id,y,0,g))assert.ok(r[0]>0,where);
        if(!absent(parent,id,y,2,g)&&r.length>2)assert.ok(r[2]>0,where);
        r.forEach((v,k)=>{
          const blank=absent(parent,id,y,k,g);
          if(blank){assert.equal(v,null,where+' '+g.fields[k]);missing[parent]++}
          else{assert.ok(Number.isFinite(v),where+' '+g.fields[k]);values++;if(v===0)zeros++}
        });
        const sum=(a,b)=>r.slice(a,b).reduce((n,v)=>n+v,0);
        if(parent==='GEO'){
          assert.ok(Math.abs(r[0]-r[1]-r[3]+r[4])<0.0021,where);
          assert.ok(Math.abs(r[1]-sum(5))<0.011,where);
        }
        if(parent==='ZAF'&&r[0]){
          const national=[5841974,5800582,6474198,6990436,7361296,7704237,8043824][y-2019];
          const real=[7019826,6543670,6840301,6990436,7032661,7064920,7131762][y-2019];
          assert.ok(Math.abs(r[0]/national*100-r[3])<=0.051,where);
          for(const [col,total] of [[0,national],[2,real]])
            assert.ok(Math.abs(g.rows.reduce((s,a)=>s+a.values[i][col],0)-total)<=1,where);
          if(y>2019)assert.ok(Math.abs((r[2]/series[i-1][2]-1)*100-r[1])<0.051,where);
        }
        if(oecd[parent]&&r[0]){
          assert.ok(Math.abs(r[0]*1e6/r[2]-r[3])<=0.051,where);
          assert.ok(Math.abs(r[4]*1e6/r[2]-r[5])<=0.051,where);
          if(i)assert.ok(Math.abs((r[4]/series[i-1][4]-1)*100-r[1])<0.00051,where);
        }
        if(parent==='MYS'&&r[0]){
          assert.ok(Math.abs(r[0]-sum(3))<4,where);
          if(i&&r[1]!=null)assert.ok(Math.abs((r[0]/series[i-1][0]-1)*100-r[1])<0.051,where);
        }
        if(parent==='CHN'&&g.rows.length===31){
          assert.ok(Math.abs(r[0]-sum(10,13))<0.11,where);
          assert.ok(Math.abs(sum(7,10)-100)<0.11,where);
          if(y!==2018)assert.ok(Math.abs(r[0]-sum(13,22))<0.31,where);
        }
        if(parent==='USA'&&!r.includes(null))assert.ok(Math.abs(r[0]-sum(6))<0.41,where);
        if(parent==='CAN'){
          assert.ok(Math.abs(r[0]-r[4]-r[7]-r[9]-r[10]+r[13]-r[16])<=2,where);
          assert.ok(Math.abs(r[10]-sum(11,13))<=1&&Math.abs(r[13]-sum(14,16))<=1,where);
        }
        if(parent==='JPN'&&r[0])assert.ok(Math.abs(r[3]-r[4]*1000/r[2])<0.51,where);
        if(parent==='BRA'&&r[0])assert.ok(Math.abs(r[4]+r[5]+r[10]-100)<0.002,where);
        const k=g.fields.indexOf('总增加值 / 百万欧元');
        if(k>=0&&r[k]!=null&&[1,2,4,5,6,7].every(j=>r[k+j]!=null)){
          const sectors=[1,2,4,5,6,7].reduce((s,j)=>s+r[k+j],0);
          // Italian province totals and sectors are published separately in whole millions.
          const tolerance=parent==='ITA'&&id!=='ITG2'?5:parent==='AUT'?2.01:0.26;
          assert.ok(Math.abs(r[k]-sectors)<=tolerance,where);
        }
        if(parent==='DEU')assert.ok(Math.abs(r[5]-r[6]-r[7]-r[10])<0.01,where);
      });
    }
  }
  const excluded={NLD:3,HUN:23,GRC:1,SRB:30,AUS:3,NZL:8,NOR:2,LVA:119,PRT:17,KAZ:4,KGZ:1,GEO:1};
  assert.equal(joined.size,areas.length-(excluded[parent]||0),parent);
  for(const [key,name] of Object.entries(euro[parent]||oecd[parent]||{})){
    assert.ok(window.regional.groups.some(g=>g.rows.some(r=>r.id===key.replaceAll('+','-')&&r.name===name)),key);
  }
}
assert.deepEqual(counts,{CHN:34,USA:51,DEU:16,CAN:13,JPN:47,BRA:27,AUT:9,BEL:11,CZE:14,
  DNK:5,SWE:21,SVK:8,ROU:42,BGR:28,HRV:21,LTU:10,CHE:26,TUR:81,ALB:12,FRA:101,ESP:52,
  NLD:12,FIN:18,HUN:20,POL:16,ITA:103,GRC:13,SRB:25,AUS:8,NZL:14,KOR:17,COL:33,
  CHL:16,MEX:32,PER:25,MYS:16,GBR:12,NOR:6,IRL:8,EST:5,MLT:2,MKD:8,SVN:12,PRT:9,
  LVA:5,KAZ:20,UZB:14,GEO:11,KGZ:9,ZAF:9});
assert.ok(read(dist+'asia/cn-gd.html').includes('data/regional/CHN.js'));
for(const path of ['index.html','countries.html']){
  assert.ok(read(dist+path).includes('data/regional.js'),path);
}
console.log({counts,missing,years:years.length,values,zeros});
