// 从本地名录生成托管目录。仅发布下方清单中的公开文件。
const fs=require('node:fs'),path=require('node:path');
const out='economic-atlas/dist/';
const read=f=>fs.readFileSync(f,'utf8');
const put=(f,s)=>{fs.mkdirSync(path.dirname(out+f),{recursive:true});fs.writeFileSync(out+f,s)};
global.window={};require('./data/countries.js');require('./data/研究档案.js');
require('./data/regional.js');
require('./data/city-index.js');
const {countries,profiles,regional}=window;
// 首页和汇总只需要搜索索引。各国完整省州表仅随该国页面加载。
const byCountry=Map.groupBy(regional.groups,g=>g.parent);
const index=regional.groups.map(({parent,rows})=>({parent,rows:rows.map(({values,...area})=>area)}));
put('data/regional.js','window.regional='+JSON.stringify({groups:index})+';');
put('data/china-cities.js',read('data/china-cities.js'));
for(const [id,groups] of byCountry){
 put('data/regional/'+id+'.js','window.regional='+JSON.stringify({...regional,groups})+';');
}
function regionalPage(html,id){
 return html.replace('data/regional.js','data/regional/'+id+'.js');
}
const continents={'亚洲':'asia','欧洲':'europe','非洲':'africa','大洋洲':'oceania','南美洲':'south-america','北美洲':'north-america'};
const files={'汇总.html':'countries.html','编制计划.html':'about.html','产业.html':'industries.html','企业.html':'companies.html','对比.html':'compare.html','研究档案.js':'profiles.js'};
function names(s){for(const [a,b] of Object.entries(files))s=s.replaceAll(a,b);return s}
for(const x of countries)x.path=continents[x.region]+'/'+x.id.toLowerCase()+'.html';
for(const [id,x] of Object.entries(profiles))if(x.parent){
 const old=x.path;
 x.path=continents[old.split('/')[0]]+'/'+id.toLowerCase()+'.html';
 put(x.path,regionalPage(names(read(old).replaceAll('../'.repeat(old.split('/').length-1),'../')),x.parent));
}
for(const x of countries)put(x.path,regionalPage(names(read(x.region+'/'+x.name+'.html')),x.id));
for(const f of ['index.html','汇总.html','编制计划.html','产业.html','企业.html','对比.html'])put(names(f),names(read(f)));
put('data/countries.js','window.wdi='+JSON.stringify(window.wdi)+';\nwindow.countries='+JSON.stringify(countries)+';');
put('data/profiles.js',['focusList','firms','profiles','cityEconomy'].map(k=>'window.'+k+'='+JSON.stringify(window[k])+';').join('\n'));
for(const f of ['world.js','style.css','catalog.js'])put('assets/'+f,read('assets/'+f));
for(const x of countries){
 const f='assets/regions/'+x.id+'.js';
 put(f,read(f));
 put('data/places/'+x.id+'.js','window.atlasPlaces='+JSON.stringify({[x.id]:window.atlasPlaces[x.id]})+';');
}
let site=read('assets/site.js').replace(`path:x.region+'/'+x.name+'.html'`,'path:x.path')
 .replace("'data/city-index.js'","'data/places/'+root.id+'.js'")
 .replace('<a href="建设计划.md">打开维护手册</a>','')
 .replace(/<h2>01　校准样本[\s\S]*?<h2 id="sources">/,`<h2>收录进度</h2><p>本版提供 195 个国家的基本档案。产业与企业研究先从 \${link(db.get('CHN'))}、\${link(db.get('CN-GD'))} 和 \${link(db.get('CN-GD-SZ'))} 开始。其余国家按资料可得性展示经济指标。</p>
 <h2>选取标准</h2><p>行业权重优先参考增加值、出口或就业规模。仅有增速时将其作为观察线索。企业按主营业务和产业链分工选取，区分总部、研发中心与生产基地。</p><h2 id="sources">`)
 .replace('编制计划</h1><p>先完成可比较的国家档案，再逐层补充地方产业与企业。','关于名录</h1><p>跨国数据采用统一年度，各地研究样本按资料所属年份标注。')
 .replace('EDITORIAL GUIDE','ABOUT THE ATLAS').replace('查看录入标准','查看收录范围');
put('assets/site.js',names(site).replaceAll("'编制计划'","'关于名录'"));
put('about.html',read(out+'about.html').replace('编制计划','关于名录'));
console.log('发布目录',out,fs.readdirSync(out,{recursive:true}).filter(x=>x.endsWith('.html')).length,'页');
