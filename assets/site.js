'use strict';
const {page,base}=document.body.dataset;
const $=q=>document.querySelector(q), $$=q=>[...document.querySelectorAll(q)];
const regions=['亚洲','欧洲','非洲','北美洲','南美洲','大洋洲'];
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const db=new Map(countries.map(x=>[x.id,{...x,path:x.region+'/'+x.name+'.html',...profiles[x.id]}]));
for(const [id,x] of Object.entries(profiles)) if(x.parent)db.set(id,{id,...x});
const regionalGroups=window.regional?.groups||[];
for(const {parent,rows} of regionalGroups)for(const {id,name,en,mapNames} of rows){
 if(!db.has(id))db.set(id,{id,name,en,mapNames,parent,path:db.get(parent).path+'?area='+id});
}
const covers=(area,name)=>area.mapNames?area.mapNames.includes(name):area.name===name;
const regionalCountries=new Set(regionalGroups.map(g=>g.parent));
const query=new URLSearchParams(location.search);
const area=db.get(query.get('area'));
const detailID=area?.parent===page?area.id:page;
const all=countries.map(x=>db.get(x.id));
if(page==='map')for(const {code,parent,name,part} of Object.values(window.chinaCities||{})){
 if(![...db.values()].some(y=>y.parent===parent&&y.name===name)){
   const id='city-'+code;
   db.set(id,{id,parent,name,path:db.get('CHN').path+'?part='+part+'&town='+encodeURIComponent(name)});
 }
}
const childrenByParent=new Map();
for(const x of db.values())if(x.parent){
 if(!childrenByParent.has(x.parent))childrenByParent.set(x.parent,[]);
 childrenByParent.get(x.parent).push(x);
}
const children=x=>childrenByParent.get(x.id)||[];
const yearPath=x=>x.path+(x.path.includes('?')?'&':'?')+'year='+year;
const link=(x,txt=esc(x.name))=>`<a href="${esc(base+yearPath(x))}">${txt}</a>`;
const source=(name,url)=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(name)}</a>`;
const priority=x=>focusList.includes(x.id);
const tags=x=>(x.sectors||[]).map(s=>s[0]);
const companies=x=>(x.firms||[]).map(id=>firms[id]);
const matches=(x,q)=>[x.name,x.en,x.id,x.iso,x.region,...tags(x),...companies(x).flatMap(f=>f.slice(0,4)),...children(x).map(y=>y.name)].join(' ').toLowerCase().includes(q.toLowerCase());
const digits=(n,d=2)=>n.toLocaleString('zh-CN',{maximumFractionDigits:d});
const usd=n=>n==null?'—':n>=1e12?digits(n/1e12)+' 万亿':n>=1e8?digits(n/1e8)+' 亿':digits(n/1e4)+' 万';
const percent=n=>n==null?'—':digits(n,2)+'%';
const pop=n=>n==null?'—':n>=1e8?digits(n/1e8)+' 亿':n>=1e4?digits(n/1e4)+' 万':digits(n);
const {years,fields,defaultYear,version}=wdi;
const byKey=Object.fromEntries(fields.map(f=>[f[0],f]));
const groups=[...new Set(fields.map(f=>f[4]))];
const period=years[0]+'–'+years.at(-1);
const requestedYear=Number(new URLSearchParams(location.search).get('year'));
let year=years.includes(requestedYear)?requestedYear:defaultYear;
function setYear(value){
 year=value;
 for(const x of all)for(const [k] of fields)x[k]=x.series[k][years.indexOf(year)];
}
setYear(year);
function yearChoice(id='year',label='数据年份'){
 return `<label class="year">${label} <select aria-label="${label}" id="${id}">${years.slice().reverse().map(y=>`<option ${year===y?'selected':''} value="${y}">${y} 年</option>`).join('')}</select></label>`;
}
function syncLinks(){
 for(const a of $$('a[href]')){
   if(!/^[^:#?]+\.html(?:[?#]|$)/.test(a.getAttribute('href')))continue;
   const href=a.getAttribute('href');
   const url=new URL(a.href);
   url.searchParams.set('year',year);
   a.setAttribute('href',href.split(/[?#]/)[0]+url.search+url.hash);
 }
}
function watchYear(render){
 $('#year').onchange=e=>{
   setYear(Number(e.target.value));
   if(location.protocol.startsWith('http')){
     const url=new URL(location.href);
     url.searchParams.set('year',year);
     history.replaceState(null,'',url);
   }
   render();
   syncLinks();
 };
}
const metrics={
 gdp:['GDP 总量',usd,[1e10,1e11,5e11,2e12],['< 100 亿','100 亿','1,000 亿','5,000 亿','2 万亿以上'],'美元'],
 perCapita:['人均 GDP',n=>n==null?'—':digits(n,0),[2000,5000,15000,40000],['< 2,000','2,000','5,000','15,000','40,000 以上'],'美元'],
 growth:['实际增速',percent,[0,2,4,6],['< 0%','0%','2%','4%','6% 以上'],''],
 pop:['人口',pop,[1e6,1e7,5e7,1e8],['< 100 万','100 万','1,000 万','5,000 万','1 亿以上'],'人'],
 industry:['工业占比',percent,[15,25,35,45],['< 15%','15%','25%','35%','45% 以上'],'']
};
const fieldLabel=([,,label,unit])=>label+(unit==='%'?'':' / '+unit);
const indicatorURL=(k,x)=>'https://data.worldbank.org/indicator/'+byKey[k][1]+(x?'?locations='+x.iso:'');
const sources=x=>fields.map(f=>source(fieldLabel(f),indicatorURL(f[0],x))).join('　');
function format(k,n){
 if(n==null)return '—';
 if(k==='pop')return pop(n);
 if(['gdp','exports','imports'].includes(k))return usd(n);
 return byKey[k][3].includes('%')?percent(n):digits(n);
}
const suspect=(k,n)=>n!=null&&((k==='life'&&n<45)||(k==='investment'&&n<0));
function valueCell(x,k,y=year){
 const n=x.series[k][years.indexOf(y)];
 const flag=suspect(k,n);
 return format(k,n)+(flag?' <span class="flag" title="原始值异常，待核实">待核实</span>':'');
}
const methods='金额按现价美元计，购买力平价指标按现价国际元计。人均 GDP 直接采用世界银行公布值。实际 GDP 增速按不变价计算。制造业已计入工业，三大产业增加值占比之和可能不等于 100%。进出口包括货物和服务。失业率采用国际劳工组织模型估计。';
const gaps='「—」表示当年缺数。预期寿命低于 45 岁或资本形成总额为负时，保留原值并标注待核实。';
const nav=[['map','index.html','世界地图'],['summary','汇总.html','国家汇总'],['industries','产业.html','产业名录'],['companies','企业.html','重点企业'],['compare','对比.html','国家对比'],['plan','编制计划.html','编制计划']];
const logo='<svg width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="16" cy="16" r="14"/><ellipse cx="16" cy="16" rx="7" ry="14"/><path d="M2 16h28M5 8q11 5 22 0M5 24q11-5 22 0"/><circle cx="22" cy="10" r="3.6" fill="#df9144" stroke="white"/></svg>';
document.body.innerHTML=`<header><div class="wrap"><a class="brand" href="${base}index.html">${logo}全球经济发展名录</a><nav>${nav.map(([id,path,title])=>`<a class="${page===id?'active':''}" href="${base+path}">${title}</a>`).join('')}</nav></div></header><main class="wrap"></main><footer class="wrap">全球经济发展名录　/　${period} 年跨国数据 · 世界银行 WDI　<a href="${base}编制计划.html#sources">数据来源与范围</a></footer>`;
const main=$('main');
function searchBox(){return `<label class="search"><svg viewBox="0 0 24 24" width="18" stroke="currentColor" stroke-width="2" fill="none"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg><input type="search" aria-label="搜索国家、省市、产业或企业" placeholder="搜索国家、省市、产业或企业"></label>`}
function filters(){return `<div class="regions">${['全球',...regions].map((r,i)=>`<button class="${i?'':'on'}" data-r="${r}">${r}</button>`).join('')}</div>`}
const compare=key=>(a,b)=>(b[key]??-Infinity)-(a[key]??-Infinity)||a.name.localeCompare(b.name,'zh');
// Place names in screen pixels, independent of the map projection and zoom.
function nameLayout(width,height,size,boxes=[]){
 const ctx=document.createElement('canvas').getContext('2d');
 ctx.font='600 '+size+'px '+getComputedStyle(document.body).fontFamily;
 return (name,x,y,offset=false,far=false)=>{
  if(x<0||x>width||y<0||y>height)return;
  const w=ctx.measureText(name).width/2+4,h=size*.65+2;
  const options=[[0,0],[w+5,0],[-w-5,0],[0,-h-5],[0,h+5]];
  if(far)for(let i of [-1,1])for(let j of [1,-1])options.push([i*(w+6),j*(2*h+3)],[0,j*(3*h+4)]);
  for(const [dx,dy] of options.slice(offset?1:0,far?undefined:offset?5:1)){
   const a=x+dx,b=y+dy;
   if(a<w||a>width-w||b<h||b>height-h||boxes.some(([l,t,r,d])=>a+w>l&&a-w<r&&b+h>t&&b-h<d))continue;
   boxes.push([a-w,b-h,a+w,b+h]);
   return [a,b];
  }
 };
}
function mapPage(){
 main.innerHTML=`<section class="intro welcome"><div><h1>世界经济地图</h1><p>探索 ${all.length} 个国家的十年变化，从一个国家走进它的城市。</p></div>
 <div class="mapOptions">${yearChoice()}<div class="switch">${Object.entries(metrics).map(([k,[label]])=>`<button class="${k==='gdp'?'on':''}" data-key="${k}">${label}</button>`).join('')}</div></div></section>
 <section class="layout"><article class="atlas">${filters()}<div id="viewport">${worldSVG}<div class="controls"><button aria-label="放大" title="放大">+</button><button aria-label="缩小" title="缩小">−</button><button aria-label="复位" title="复位">⟲</button></div><div id="tip" hidden></div></div><div id="legend"></div></article>
 <aside>${searchBox()}<div class="listHead"></div><div id="list"></div></aside></section>
 <section class="trail"><div><b>从中国出发</b><small>看看广东 21 市的经济与人口</small></div><div>${['CHN','CN-GD','CN-GD-SZ'].map(k=>link(db.get(k))).join(' <span>›</span> ')} </div><a class="more" href="汇总.html">浏览全部 ${all.length} 国</a></section>`;
 const svg=$('#viewport svg'),plane=$('#plane'),tip=$('#tip'),pieces=$$('.land [data-id]'),labels=$$('[data-label]');
 const dots=new Map($$('.land circle').map(p=>[p.dataset.id,p]));
 const names=labels.map(l=>{
   const id=l.dataset.label;
   l.dataset.id=id;
   return {l,id,x:+l.getAttribute('x'),y:+l.getAttribute('y'),min:+l.dataset.scale};
 });
 const leaders=document.createElementNS(svg.namespaceURI,'path');
 leaders.setAttribute('class','leaders');
 plane.insertBefore(leaders,svg.querySelector('.labels'));
 const palette=['#d4e6dc','#a6cfc2','#6eaf9f','#34887e','#125753'];
 let region='全球',key='gdp',z=1,tx=0,ty=0,drag=null,active='';
 function bucket(x){return x[key]==null?-1:metrics[key][2].filter(n=>x[key]>=n).length}
 function paint(){
   const [name,format,_,ticks,unit]=metrics[key];
   const colors=key==='growth'?['#d89a70',...palette.slice(1)]:palette;
   for(const p of pieces){let x=db.get(p.dataset.id);p.style.fill=colors[bucket(x)]||'#c7cdd0';p.style.opacity=region==='全球'||region===x.region?1:0.24}
   $('#legend').innerHTML=`<b>${name}${unit?' / '+unit:' / %'}</b>${ticks.map((t,i)=>`<span><i style="background:${colors[i]}"></i>${t}${i>0&&i<4?' 起':''}</span>`).join('')}<span><i style="background:#c7cdd0"></i>缺数</span>`;
   listing();
 }
 function listing(){
   const q=$('input').value.trim();
   const results=[...db.values()].filter(x=>(region==='全球'||x.region===region||(!x.region&&region===ancestor(x).region))&&(!x.parent||q)&&(!q||matches(x,q))).sort(compare(key));
   if(q)results.sort((a,b)=>Number(b.name.startsWith(q))-Number(a.name.startsWith(q)));
   $('.listHead').innerHTML=`<b>${q?'匹配结果':region+' · 国家'} ${results.length}</b><span>${metrics[key][0]}${metrics[key][4]?' / '+metrics[key][4]:''} ↓</span>`;
   $('#list').innerHTML=results.map((x,i)=>`<a data-id="${x.id}" href="${esc(yearPath(x))}"><small>${x[key]==null?'—':String(i+1).padStart(2,'0')}</small><strong>${esc(x.name)}</strong><span>${x.parent?esc(db.get(x.parent).name)+' ›':metrics[key][1](x[key])}</span></a>`).join('')||'<p>没有匹配项，请切换到全球或更换关键词。</p>';
   $('#list').scrollTop=0;
 }
 function position(){
   tx=Math.max(1200*(1-z),Math.min(0,tx));ty=Math.max(555*(1-z),Math.min(0,ty));
   plane.setAttribute('transform',`translate(${tx} ${ty}) scale(${z})`);
   const {width,height}=svg.getBoundingClientRect(),s=Math.min(width/1200,height/555);
   if(!s)return;
   const size=width<550?12:Math.min(16,12+Math.log2(z));
   const ox=(width-s*1200)/2,oy=(height-s*555)/2,k=s*z;
   const reserved=[];
   if(z>=4)for(const p of names){
     if(!dots.has(p.id))continue;
     const a=ox+(p.x*z+tx)*s,b=oy+(p.y*z+ty)*s;
     reserved.push([a-4,b-4,a+4,b+4]);
   }
   const place=nameLayout(width,height,size,reserved),lines=[];
   for(const {l,id,x,y,min} of names){
     const a=ox+(x*z+tx)*s,b=oy+(y*z+ty)*s;
     const dot=dots.has(id);
     const threshold=min===5?4:min>=3?min*.76:min;
     const pos=z>=threshold&&(region==='全球'||db.get(id).region===region)&&place(l.textContent,a,b,dot,z>=4);
     l.style.display=pos?'':'none';
     if(!pos)continue;
     const u=x+(pos[0]-a)/k,v=y+(pos[1]-b)/k;
     l.setAttribute('x',u);l.setAttribute('y',v);
     if(u!==x||v!==y)lines.push('M'+x+','+y+'L'+u+','+v);
   }
   svg.querySelector('.labels').style.fontSize=size/k+'px';
   leaders.setAttribute('d',lines.join(''));
   for(const c of dots.values())c.setAttribute('r',Math.min(5,2+z*.6)/k);
   tip.hidden=true;
 }
 function zoom(f,x=600,y=277){let n=Math.min(64,Math.max(1,z*f));tx=x-(x-tx)*n/z;ty=y-(y-ty)*n/z;z=n;position()}
 new ResizeObserver(position).observe(svg);
 const points={'全球':[1,600,278],'亚洲':[2,890,229],'非洲':[2,662,311],'北美洲':[1.85,252,174],'南美洲':[2,405,389],'欧洲':[4,648,130],'大洋洲':[2.15,1050,408]};
 function go(r){
   region=r;let [k,x,y]=points[r];z=k;tx=600-x*k;ty=277-y*k;position();
   $$('[data-r]').forEach(b=>b.classList.toggle('on',b.dataset.r===r));paint()
 }
 $$('[data-r]').forEach(b=>b.onclick=()=>go(b.dataset.r));
 $$('[data-key]').forEach(b=>b.onclick=()=>{key=b.dataset.key;$('.switch .on').classList.remove('on');b.classList.add('on');paint()});
 $$('.controls button').forEach((b,i)=>b.onclick=()=>i===2?go('全球'):zoom(i?1/1.55:1.55));
 $('input').oninput=listing;
 $('input').onkeydown=e=>{if(e.key==='Enter')$('#list a')?.click()};
 function highlight(id){
  if(id!==active){for(const p of pieces)p.classList.toggle('hot',p.dataset.id===id);active=id}
  tip.hidden=true;
 }
 $('#list').onpointerover=e=>highlight(e.target.closest('a')?.dataset.id);
 $('#list').onpointerleave=()=>highlight('');
 const coords=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
 svg.onwheel=e=>{e.preventDefault();let {x,y}=coords(e);zoom(e.deltaY>0?0.8:1.25,x,y)};
 svg.onpointerdown=e=>{if(e.button!==0||drag)return;svg.setPointerCapture(e.pointerId);drag={p:coords(e),id:e.target.dataset.id,tx,ty,ptr:e.pointerId,moved:false};tip.hidden=true};
 svg.onpointermove=e=>{
  if(drag){
    if(e.pointerId!==drag.ptr)return;
    const p=coords(e),dx=p.x-drag.p.x,dy=p.y-drag.p.y;
    if(Math.hypot(dx,dy)>5)drag.moved=true;
    if(drag.moved){tx=drag.tx+dx;ty=drag.ty+dy;position()}return
  }
  const id=e.target.dataset.id;highlight(id);
  if(!id||e.pointerType==='touch')return;
  const x=db.get(id),rect=$('#viewport').getBoundingClientRect();
  tip.innerHTML=`<b>${esc(x.name)}</b>　${x.id}<br>${metrics[key][0]}　${x[key]==null?'暂无数据':metrics[key][1](x[key])+metrics[key][4]}`;
  tip.hidden=false;tip.style.left=Math.min(rect.width-tip.offsetWidth-6,e.clientX-rect.left+12)+'px';tip.style.top=Math.max(0,e.clientY-rect.top-tip.offsetHeight-10)+'px'
 };
 svg.onpointerup=e=>{if(drag?.ptr!==e.pointerId)return;const {id,moved}=drag;drag=null;if(id&&!moved)location.href=db.get(id).path+'?year='+year};
 svg.onpointercancel=()=>{drag=null}; svg.onpointerleave=()=>highlight('');
 watchYear(()=>{tip.hidden=true;paint()});
 const r=decodeURIComponent(location.hash.slice(1));go(regions.includes(r)?r:'全球')
}
function ancestor(x){while(x.parent)x=db.get(x.parent);return x}

function exportData(data){
 const header=['国家','三字码','大洲','年度',...fields.map(f=>f[2]+'（'+f[3]+'）'),'待核实指标','来源','数据版本'];
 const rows=data.flatMap(x=>years.map((y,i)=>[x.name,x.id,x.region,y,...fields.map(([k])=>x.series[k][i]),
    fields.filter(([k])=>suspect(k,x.series[k][i])).map(f=>f[2]).join('、'),'世界银行 WDI',version]));
 downloadCSV([header,...rows],'国家宏观数据-'+period+'.csv');
}
function downloadCSV(lines,filename){
 const csv=lines.map(row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n');
 const url=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
 const a=document.createElement('a');
 a.download=filename;a.href=url;a.click();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function summaryPage(){
 const views={'常用指标':['gdp','growth','perCapita','pop','industry']};
 for(const g of groups)views[g]=fields.filter(f=>f[4]===g).map(f=>f[0]);
 main.innerHTML=`<section class="intro"><div><div class="kicker">COUNTRY DIRECTORY　 /　 ${period}</div><h1>国家汇总</h1><p id="scope"></p></div>${searchBox()}</section>
 <section class="sheet"><div class="toolbar">${filters()}<select id="scopeFilter" aria-label="研究范围"><option>全部档案</option><option>拟重点研究</option><option>已有产业资料</option><option>待补产业</option><option>已有省州数据</option></select></div>
 <div class="dataOptions">${yearChoice()}<select aria-label="指标分组" id="group">${Object.keys(views).map(g=>'<option>'+g+'</option>').join('')}</select><button id="download">下载筛选国家的十年数据 ↓ CSV</button></div>
 <div class="scroll"><table><thead></thead><tbody></tbody></table></div><p id="count"></p></section>`;
 let region='全球',key='gdp',direction=-1;
 function render(){
  const q=$('input').value.trim(),i=$('#scopeFilter').selectedIndex;
  const data=all.filter(x=>(region==='全球'||x.region===region)&&[true,priority(x),x.sectors?.length,!x.sectors?.length,regionalCountries.has(x.id)][i]&&(!q||matches(x,q)||[...db.values()].some(y=>y.parent&&ancestor(y).id===x.id&&matches(y,q))));
  const columns=views[$('#group').value];
  const labels={industry:'工业占比（含建筑业）',manufacturing:'其中，制造业占比',agri:'农林牧渔业占比',services:'服务业占比'};
  const headers=[['name','国家'],['region','大洲'],...columns.map(k=>[k,labels[k]||fieldLabel(byKey[k])])];
  $('#scope').textContent=year+' 年 · '+all.length+' 个国家，'+all.filter(x=>x.gdp!=null).length+' 个有 GDP 数据，'+all.filter(x=>x.sectors?.length).length+' 个有产业资料，'+regionalCountries.size+' 个有省州数据';
  $('thead').innerHTML='<tr>'+headers.map(([k,t])=>`<th><button data-sort="${k}">${t}</button></th>`).join('')+'<th>产业 / 企业</th><th>档案进度</th></tr>';
  data.sort((a,b)=>a[key]==null?b[key]==null?0:1:b[key]==null?-1:direction*(typeof a[key]==='string'?a[key].localeCompare(b[key],'zh'):a[key]-b[key]));
  $$('[data-sort]').forEach(b=>{
    b.dataset.arrow=b.dataset.sort===key?direction<0?' ↓':' ↑':' ↕';
    b.onclick=()=>{direction=key===b.dataset.sort?-direction:['name','region'].includes(b.dataset.sort)?1:-1;key=b.dataset.sort;render()};
  });
  $('tbody').innerHTML=data.map(x=>`<tr><td>${link(x)}${priority(x)?'<em>重点</em>':''}</td><td>${x.region}</td>${columns.map(k=>'<td>'+valueCell(x,k)+'</td>').join('')}<td class="research">${x.sectors?esc(tags(x).join('、'))+'<br><small>'+esc(companies(x).map(y=>y[0]).join('、'))+'</small>':'—'}</td><td>${esc(x.status||'待补产业')}${regionalCountries.has(x.id)?`<br><a href="${esc(base+yearPath(x))}#regional">省州数据</a>`:''}</td></tr>`).join('')||`<tr><td colspan="${headers.length+2}">没有匹配国家，请修改筛选条件。</td></tr>`;
  $('#count').textContent='共 '+data.length+' 个国家。产业占比以 GDP 为分母。'+gaps;
  $('#download').disabled=!data.length;
  $('#download').onclick=()=>exportData(data);
  $('.scroll').scrollTop=0;
 }
 $$('[data-r]').forEach(b=>b.onclick=()=>{$('.regions .on').classList.remove('on');b.classList.add('on');region=b.dataset.r;render()});
 $('#group').onchange=()=>{key=views[$('#group').value][0];direction=-1;$('.scroll').scrollLeft=0;render()};
 $('input').oninput=render;$('#scopeFilter').onchange=render;watchYear(render);render();
}
function economics(x){
 const lead=['gdp','perCapita','growth','pop','inflation','unemployment'];
 const panel=$('#economics');
 panel.innerHTML=`

 <div class="trendHead"><h2>${period} 年走势</h2><select id="trendKey" aria-label="趋势指标">${fields.map(f=>`<option value="${f[0]}">${fieldLabel(f)}</option>`).join('')}</select></div>
 <small>点击年份查看当年概况。缺失年份不连线，窄屏可左右滑动。</small>
 <div id="trend"></div><div id="structure"></div>
 <small>${methods}${gaps}</small>
 <details><summary>世界银行 WDI · 指标来源（${version}）</summary>${sources(x)}</details>`;
 function trend(){
  const k=$('#trendKey').value, series=x.series[k], valid=series.filter(n=>n!=null);
  if(!valid.length){
    $('#trend').innerHTML='<p>该指标在所列年份均无数据。</p>';return;
  }
  const lo=Math.min(...valid),hi=Math.max(...valid);
  const px=i=>i*84+42,py=n=>hi===lo?63:111-(n-lo)/(hi-lo)*96;
  const path=series.map((n,i)=>n==null?'':(series[i-1]==null?'M':'L')+px(i)+' '+py(n)).join(' ');
  const dots=series.map((n,i)=>n==null?'':`<circle cx="${px(i)}" cy="${py(n)}" r="4" fill="${years[i]===year?'#be681f':'#11655d'}"><title>${years[i]} · ${format(k,n)}</title></circle>`).join('');
  const zero=lo<0&&hi>0?`<path stroke="#98adaa" stroke-dasharray="4 4" d="M0 ${py(0)}h840"/>`:'';
  $('#trend').innerHTML=`<div class="chart"><svg viewBox="0 0 840 126" aria-hidden="true">
    <rect x="${px(years.indexOf(year))-42}" width="84" height="126" fill="#faf0dd"/>
    ${zero}<path fill="none" stroke="#11655d" stroke-width="2.6" d="${path}"/>${dots}</svg>
    <div class="points">${years.map(y=>`<button data-year="${y}" aria-pressed="${year===y}">${y}<b>${valueCell(x,k,y)}</b></button>`).join('')}</div></div>`;
  const graph=$('#trend');
  graph.scrollLeft=graph.scrollWidth*(years.indexOf(year)+0.5)/years.length-graph.clientWidth/2;
  $$('.points button').forEach(b=>b.onclick=()=>{$('#year').value=b.dataset.year;$('#year').dispatchEvent(new Event('change'))});
 }
 function render(){
  const count=fields.filter(([k])=>x[k]!=null).length;
  const differs=x.gdp&&x.pop&&x.perCapita&&Math.abs(x.gdp/x.pop/x.perCapita-1)>0.0001;
  $('#snapshot').innerHTML=`<small>世界银行 WDI　·　${year} 年有 ${count} / ${fields.length} 项数据</small>
   ${differs?'<p class="note">本年人均 GDP 采用世界银行公布值，与本页 GDP 除以总人口的结果不同。</p>':''}
   ${count?'':'<p>世界银行在所选年份没有该国的指标记录。</p>'}
   <div class="stats">${lead.map(k=>`<div>${fieldLabel(byKey[k])}<b>${valueCell(x,k)}</b></div>`).join('')}</div>`;
  $('#structure').innerHTML=`<h3>行业增加值占 GDP 比重</h3>
   ${fields.filter(f=>f[4]==='产业增加值').map(([k,,label])=>`<div class="bar ${k==='manufacturing'?'subset':''}"><span>${label}</span><div><i style="width:${Math.min(100,x[k]??0)}%"></i></div><b>${valueCell(x,k)}</b></div>`).join('')}
   <div class="extra">${['经济规模','人口与发展','贸易与投资'].map(g=>`<div><h3>${g==='经济规模'?'购买力平价':g}</h3>${fields.filter(f=>f[4]===g&&!lead.includes(f[0])).map(f=>`<div class="reading"><span>${fieldLabel(f)}</span><b>${valueCell(x,f[0])}</b></div>`).join('')}</div>`).join('')}</div>`;
  trend();
 }
 $('#trendKey').onchange=trend;
 watchYear(render);render();
}
// Regional tables keep each publisher's units, release and definition of population.
function regionalPanel(x,groups){
 const panel=$('#regional');
 const local=!!x.parent;
 const data=window.regional;
 const refs=(g,y)=>Array.isArray(g.sources)?g.sources:g.sources[y]||[];
 const records=g=>local?g.rows.filter(r=>r.id===x.id):g.rows.slice();
 const value=n=>n==null?'—':digits(n,3);
 const values=(r,y)=>r.values[data.years.indexOf(y)]||[];
 const sort=groups.map(()=>({key:0,dir:-1}));
 panel.innerHTML=`<div class="subhead"><h2>${local?'历年地区数据':'省州经济数据'}</h2>
   ${local?'':yearChoice('regionYear','省州数据年份')}</div>
   <div class="regionTools"><small>${local?'点击年份切换概况':'点击地区名查看历年数据，点击列名排序'}。缺数显示「—」，CSV 留空。</small>
   <button id="regionCSV">下载${data.years[0]}–${data.years.at(-1)} 年 CSV ↓</button></div>
   ${groups.map((g,i)=>`<div class="regionGroup" data-group="${i}"></div>`).join('')}`;
 function draw(g,i){
   const el=panel.querySelector('[data-group="'+i+'"]');
   const {key,dir}=sort[i];
   const rows=records(g);
   const available=data.years.filter(y=>rows.some(r=>values(r,y)[0]!=null));
   const nearest=available.slice().reverse().sort((a,b)=>Math.abs(year-a)-Math.abs(year-b))[0];
   const notice=nearest&&year!==nearest?`<p class="yearNotice">${year} 年暂无地区 GDP。<button data-period="${nearest}">切换到 ${nearest} 年查看 →</button></p>`:'';
   const sortable=!local&&rows.length>1;
   const read=r=>key<0?r.name:values(r,year)[key];
   if(sortable)rows.sort((a,b)=>{
     const u=read(a),v=read(b);
     if(u==null||v==null)return Number(u==null)-Number(v==null);
     return dir*(key<0?u.localeCompare(v,'zh'):u-v);
   });
   const columns=[local?'年份':'地区',...g.fields];
   const head=columns.map((title,j)=>{
     if(!sortable)return '<th>'+esc(title)+'</th>';
     const active=j-1===key;
     return `<th aria-sort="${active?(dir>0?'ascending':'descending'):'none'}"><button data-col="${j-1}">${esc(title)} ${active?(dir>0?'↑':'↓'):'↕'}</button></th>`;
   }).join('');
   function row(r,y){
     const first=local?`<button data-period="${y}">${y}</button>`:link(db.get(r.id));
     return `<tr class="${local&&year===y?'selected':''}"><td>${first}</td>${g.fields.map((_,k)=>'<td>'+value(values(r,y)[k])+'</td>').join('')}</tr>`;
   }
   const body=local?data.years.slice().reverse().map(y=>row(rows[0],y)).join(''):rows.map(r=>row(r,year)).join('');
   if(local)$('#snapshot').innerHTML=notice+statCards(g.fields.slice(0,3),values(rows[0],year));
   const snapshot=local?`
     <div class="regionReadings">${g.fields.slice(3).map((title,k)=>`<div class="reading"><span>${esc(title)}</span><b>${value(values(rows[0],year)[k+3])}</b></div>`).join('')}</div>
`:`<h3>${esc(g.title)} · ${year} 年</h3>`;
   const left=el.querySelector('.scroll')?.scrollLeft||0;
   el.innerHTML=`${local?'':notice}${snapshot}<div class="scroll"><table aria-label="${esc(local?x.name:g.title)}经济数据"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>
     <p>${esc(g.notes)}</p><details><summary>${year} 年指标来源 · 核对日期 ${data.checked}</summary>
     ${refs(g,year).map(([label,url])=>source(label,url)).join('　')}</details>`;
   el.querySelector('.scroll').scrollLeft=left;
   el.querySelectorAll('[data-col]').forEach(b=>b.onclick=()=>{
     const next=Number(b.dataset.col);
     sort[i]={key:next,dir:next===key?-dir:next<0?1:-1};
     draw(g,i);
   });
   el.querySelectorAll('[data-period]').forEach(b=>b.onclick=()=>selectYear(b.dataset.period));
   if(local&&$('#snapshot [data-period]'))$('#snapshot [data-period]').onclick=()=>selectYear(nearest);
 }
 function selectYear(y){
   $('#year').value=y;
   $('#year').dispatchEvent(new Event('change'));
 }
 function render(){
   if(!local)$('#regionYear').value=year;
   groups.forEach(draw);
 }
 if(local)watchYear(render);
 else{
   $('#regionYear').onchange=e=>selectYear(e.target.value);
   $('#year').addEventListener('change',render);
 }
 $('#regionCSV').onclick=()=>{
   const labels=[...new Set(groups.flatMap(g=>g.fields))];
   const header=['国家代码','地区代码','地区','年度',...labels,'口径','官方原表','核对日期'];
   const rows=groups.flatMap(g=>records(g).flatMap(r=>data.years.map((y,i)=>{
     const cells=new Map(g.fields.map((label,k)=>[label,r.values[i][k]]));
     return [g.parent,r.id,r.name,y,...labels.map(k=>cells.get(k)),g.notes,
       refs(g,y).map(([label,url])=>label+' '+url).join(' | '),data.checked];
   })));
   downloadCSV([header,...rows],x.name+'-地区经济数据-'+data.years[0]+'-'+data.years.at(-1)+'.csv');
 };
 render();
}

function statCards(labels,values){
 return `<div class="stats">${labels.map((label,i)=>`<div>${esc(label)}<b>${values[i]==null?'—':digits(values[i],3)}</b></div>`).join('')}</div>`;
}
const cityRecord=x=>window.chinaCities?.[x.parent+':'+x.name];
function citySummary(x){
 const series=window.cityEconomy?.[x.parent], values=series?.rows[x.name];
 const city=cityRecord(x);
 const credit=`${source('ChinaCiv, chinaciv.ai','https://chinaciv.ai/data/')} 整理（${source('CC BY 4.0','https://creativecommons.org/licenses/by/4.0/')}），按行政区代码匹配并选取指标。`;
 const [lon,lat,population,code]=x.position||[];
 const locationInfo=lon==null?'':`<div class="placeFacts"><span>经度　${lon.toFixed(4)}°</span><span>纬度　${lat.toFixed(4)}°</span>${x.polygon?' <span>区划代码　'+code+'</span>':''}</div>`;
 if(values||city){
   const labels=['GDP / 亿元','常住人口 / 万人','人均 GDP / 元','第一产业增加值 / 亿元','第二产业增加值 / 亿元','第三产业增加值 / 亿元','一般公共预算收入 / 亿元','社会消费品零售总额 / 亿元','人均可支配收入 / 元','城镇居民人均可支配收入 / 元','农村居民人均可支配收入 / 元'];
   const indicators=labels.map((label,k)=>[label,city?.values?.[k]]).filter(([,v])=>v!=null);
   const facts=values?series.fields.map((label,i)=>[label,values[i]]):indicators.slice(0,3);
   if(city?.census)facts.push(['人口普查 / 人',city.census]);
   const extra=values?indicators.filter(([label])=>!labels.slice(0,3).includes(label)):indicators.slice(3);
   const date=values?series.year:city.year;
   return `<section class="panel overview"><div class="subhead"><h2>${city?.census?'人口概况':'城市经济概况'}</h2><small>${date} 年${city?.census?'':' · 人民币'}${!values&&city.preliminary?' · GDP 初步核算':''}</small></div>
    ${statCards(facts.map(f=>f[0]),facts.map(f=>f[1]))}
    <small>${source(...(values?series:city).source)}${values?'':'<br>'+credit}</small>
    ${city?.census?'<p>暂未收录城市经济数据。</p>':''}
    ${extra.length?`<h3>${city.year} 年 · 更多指标</h3><div class="regionReadings">${extra.map(([label,n])=>`<div class="reading"><span>${label}</span><b>${digits(n,3)}</b></div>`).join('')}</div>${values?`<small>${source(...city.source)}<br>${credit}</small>`:''}`:''}</section>`;
 }
 return `<section class="panel overview"><h2>${x.polygon?'市县':'城镇'}资料</h2>
   ${population?`<div class="stats"><div>参考人口 / 人<b>${digits(population,0)}</b></div></div>`:''}
   ${locationInfo}<p>暂未收录当地 GDP 等经济指标。</p>
   <small>${x.polygon?source('DataV · 行政区中心点','https://datav.aliyun.com/portal/school/atlas/area_selector'):
    (code?source('GeoNames · 地名记录','https://www.geonames.org/'+code+'/'):'Natural Earth')+
    (population?'（CC BY 4.0）· 人口为地名库参考值，统计年份不详，不代表所选年份或全市辖区人口。':' · 仅供定位。')}</small></section>`;
}
function loadData(path){
 return new Promise((resolve,reject)=>{
   const s=document.createElement('script');
   s.src=base+path;s.onload=resolve;s.onerror=reject;document.head.append(s);
 });
}
function regionEntry(root,row){
 const found=children(root).find(x=>x.part==null&&covers(x,row[0]));
 if(found)return found;
 const part=window.atlasRegions.indexOf(row);
 const id=root.id+'-part-'+part;
 if(!db.has(id))db.set(id,{id,parent:root.id,name:row[0],en:row[1],part,path:root.path+'?part='+part});
 return db.get(id);
}
function townEntry(root,place){
 const part=place.part, parent=regionEntry(root,window.atlasRegions[part]);
 const known=children(parent).find(x=>x.name===place[0]);
 if(known)return known;
 return {name:place[0],en:place[1],parent:parent.id,polygon:!!place[4],
   path:root.path+'?part='+part+'&town='+encodeURIComponent(place[0])};
}
async function openProfile(x){
 const root=ancestor(x);
 if(!query.has('part')||page!==root.id){detail(x);return}
 main.innerHTML='<p class="loading">正在打开地区资料…</p>';
 try{
   await loadData('assets/regions/'+root.id+'.js');
   const part=Number(query.get('part')),row=window.atlasRegions[part];
   if(!row||!Number.isInteger(part)){detail(root);return}
   const parent=regionEntry(root,row);
   const index=row[5].findIndex(p=>p[0]===query.get('town'));
   if(index<0){detail(parent);return}
   const place=row[5][index];
   place.part=part;
   const town=townEntry(root,place);
   if(!cityRecord(town)&&!window.cityEconomy?.[parent.id]?.rows[town.name]){
     await loadData('data/city-index.js').catch(()=>{});
     town.position=window.atlasPlaces?.[root.id]?.[part]?.[index];
   }
   detail(town);
 }catch(err){
   console.error(err);
   main.innerHTML=`<p class="loading">地区资料加载失败。${link(root,'返回'+esc(root.name))}</p>`;
 }
}
function detail(x){
 const groups=regionalGroups.filter(g=>x.parent?g.rows.some(r=>r.id===x.id):g.parent===x.id);
 if(x.parent)document.title=x.name+' · 全球经济发展名录';
 let crumbs=[],y=x;
 while(y.parent){y=db.get(y.parent);crumbs.unshift(link(y))}
 const sub=children(x),root=ancestor(x),town=x.parent&&x.parent!==root.id;
 const scope=town?db.get(x.parent):x;
 const mapRegion=!scope.parent||scope.mapNames?.length!==0;
 const statistics='<section class="panel" id="economics"></section>';
 const overview=town?citySummary(x):!x.parent||groups.length?
  `<section class="panel overview"><div class="subhead"><h2>${x.parent?'地区经济概况':'国家经济概况'}</h2>${yearChoice()}</div><div id="snapshot" aria-live="polite"></div></section>`:
  `<section class="panel overview"><h2>地区概况</h2><p>暂未收录该地区的经济统计。</p><div id="placeCoverage"></div></section>`;
 const study=x.sectors?`<section class="panel"><div class="subhead"><h2>支柱产业研究</h2><small>${x.year} 年 · ${esc(x.status)}</small></div><p>${esc(x.intro)} <a href="#s1">[1]</a></p>
 ${x.sectors.map(([name,value,desc,n])=>`<div class="sector"><h3>${esc(name)} <span>${esc(value)}</span></h3><p>${esc(desc)} <a href="#s${n}">[${n}]</a></p></div>`).join('')}
 <h2 class="company">重点企业</h2>${companies(x).map(([name,en,sector,role,url])=>`<div class="firm"><b>${source(name,url)} <small>${esc(en)}</small></b><span>${esc(sector)} · ${esc(role)}</span></div>`).join('')}
 <p class="note">${esc(x.note)}</p>
 <h3>资料来源</h3>${x.sources.map(([name,url],i)=>`<div class="ref" id="s${i+1}">[${i+1}] ${source(name,url)}</div>`).join('')}</section>`:
 '';
 main.classList.add('narrow');
 const actions=[mapRegion?`<a href="#countryMap">${town?'在地图上查看':x.parent?'查看城市':'探索地区'} ↓</a>`:'',
    groups.length?`<a href="#regional">${x.parent?'历年数据':sub.length+' 个地区数据'} ↓</a>`:'',
    !x.parent?'<a href="#economics">十年走势 ↓</a>':''].join('');
 main.innerHTML=`<div class="crumb"><a href="${base}index.html">世界地图</a>　/　<a href="${base}index.html#${root.region}">${root.region}</a>　/　${crumbs.map(c=>c+'　/　').join('')}${esc(x.name)}</div>
 <section class="intro profileHead"><div><div class="kicker">${town?'城市与区县':x.parent?'省州与地区':'国家'}${x.en?'　/　'+esc(x.en):''}</div><h1>${esc(x.name)}</h1></div>
 <div class="drill">${actions}</div></section>
 ${overview}${mapRegion?'<section id="countryMap" class="panel">正在载入地区地图…</section>':''}${groups.length?'<section class="panel" id="regional"></section>':''}${x.parent?'':statistics}${study}`;
 if(!x.parent)economics(x);
 if(groups.length)regionalPanel(x,groups);
 syncLinks();
 if(!mapRegion)return;
 function drawMap(){
   const rows=window.atlasRegions.filter((r,i)=>!scope.parent||(scope.part!=null?scope.part===i:covers(scope,r[0])));
   for(const r of rows){
     const part=window.atlasRegions.indexOf(r);
     for(const place of r[5])place.part=part;
   }
   if(!rows.length){$('#countryMap').remove();return}
   const combined=scope.parent&&rows.length>1?
     [[scope.name,scope.en||'',rows[0][2],rows[0][3],rows.map(r=>r[4]).join(''),rows.flatMap(r=>r[5])]]:rows;
   countryMap(root,combined,scope,town?x:null);
 }
 if(window.atlasRegions)drawMap();
 else loadData('assets/regions/'+root.id+'.js').then(drawMap,()=>$('#countryMap').textContent='无法加载地区地图。');
}
// Data rows contain the display name, alternate name, anchor x/y, SVG path and children.
// Point-only rows use the same coordinates as their parent boundary.
function countryMap(country,rows,profile,current){
 const host=$('#countryMap');
 const single=!!profile.parent;
 const units=rows.map((row,i)=>{
   const [name,en,x,y,d,places]=row;
   const archive=single?profile:regionEntry(country,row);
   const unit={name,en,x,y,d,i,archive};
   unit.places=places.map((place,j)=>{
     const [name,en,x,y,d]=place;
     return {name,en,x,y,d,i,j,archive:townEntry(country,place)};
   });
   return unit;
 });
 const scope=country.id==='CHN'?'省级地区':'地区';
 host.innerHTML=`<div class="mapHead"><h2>${current?link(profile,esc(profile.name)+' ›'):single?'城市与区县':'探索'+esc(country.name)}</h2><div class="mapCrumbs"></div></div>
 <div class="geoGrid"><div class="geoView">
 <svg aria-label="${esc(profile.name)}地区地图"><g class="shapes"></g><g class="markers"></g><g class="labels"></g></svg>
 <div class="controls"><button title="放大" aria-label="放大">+</button><button title="缩小" aria-label="缩小">−</button><button title="复位" aria-label="复位">⟲</button></div>
 <div class="hoverName" hidden></div></div>
 <div class="geoSide"><label class="search"><input type="search" aria-label="查找地区或城市" placeholder="查找地区或城市"></label>
 <div class="geoTitle"></div><div class="geoList"></div></div></div>
 <div class="geoStatus" aria-live="polite"></div>`;
 const svg=host.querySelector('svg'),shapes=svg.querySelector('.shapes'),markers=svg.querySelector('.markers'),labels=svg.querySelector('.labels');
 const search=host.querySelector('input'),list=host.querySelector('.geoList'),tip=host.querySelector('.hoverName');
 const palette=['#a9d5c5','#76b6a9','#c7e3d5','#8bc5bc','#b6d9d2'];
 const province=single?units[0]:null;
 const selected=current&&province.places.find(r=>r.archive.path===current.path);
 if($('#placeCoverage')){
   const places=province.places;
   $('#placeCoverage').innerHTML=places.length?
     `<small>地图收录 ${places.length} 个地点，点击查看资料</small><div class="pick">${places.slice(0,5).map(r=>link(r.archive)).join('')}</div>`:
     '<small>暂无下级地点，可返回国家页查看其他地区。</small>';
 }
 let items,points,box,w,h,k,tx,ty,min,drag,hover;
 const key=r=>r.j==null?'r'+r.i:'c'+r.i+'-'+r.j;
 const lookup=target=>{
   const tag=target.closest('[data-place]')?.dataset.place;
   if(!tag)return;
   const [i,j]=tag.slice(1).split('-');
   return j==null?units[i]:units[i].places[j];
 };
 const label=r=>esc(r.name);
 const shortName=r=>country.id==='CHN'&&r.j==null?r.name.replace(/(壮族|回族|维吾尔)?自治区$|特别行政区$|[省市]$/,''):r.name;
 const cityTable=window.cityEconomy?.[profile.id];
 const available=new Set(regionalGroups.flatMap(g=>g.rows.map(r=>r.id)));
 function badge(r){
   if(r.j==null)return available.has(r.archive.id)?'<small>经济数据</small>':`<small>${r.places.length} 个地点</small>`;
   const series=window.cityEconomy?.[r.archive.parent];
   const info=series?.rows[r.name];
   const city=cityRecord(r.archive);
   if(info)return `<small>${cityTable?digits(info[0])+' 亿':'经济数据'}</small>`;
   return city?`<small>${city.year} · ${city.census?'人口':'经济'}</small>`:'';
 }
 $('.mapCrumbs').innerHTML=cityTable?`${cityTable.year} 年 GDP · 人民币`:single?link(country,'返回'+esc(country.name)+' ›'):'地图颜色仅用于区分地区';
 $('.geoStatus').innerHTML=single?(cityTable?source(...cityTable.source):'城市点位仅用于定位，点选其他地点可切换资料。'):'选择地区查看当地资料，也可以按城市名搜索。';
 function listing(){
   const q=search.value.trim().toLowerCase();
   const match=r=>[r.name,r.en||''].some(v=>v.toLowerCase().includes(q));
   let results=province?items:[...items].sort((a,b)=>a.name.localeCompare(b.name,'zh'));
   if(q){
     results=units.flatMap(r=>[...(!single&&match(r)?[r]:[]),...r.places.filter(match)]);
     results.sort((a,b)=>Number(b.i===province?.i)-Number(a.i===province?.i));
   }
   $('.geoTitle').textContent=(q?'匹配结果':province?(points?'城市与城镇':'市 / 区县'):scope)+' · '+results.length;
   list.innerHTML=results.map(r=>`<button data-place="${key(r)}" ${r===selected?'class="chosen" aria-current="page"':''}>
     <span>${label(r)}${q&&r.j!=null&&!single?'<small>'+label(units[r.i])+'</small>':''}</span>
     ${badge(r)}<span aria-hidden="true">›</span></button>`).join('')||
     (q?'<p>未找到匹配地区</p>':'<p>暂未收录该地区的城市点位。</p>');
   const chosen=list.querySelector('.chosen');
   list.scrollTop=chosen&&!q?chosen.offsetTop-list.clientHeight/2:0;
 }
 function render(){
   items=province?province.places:units;
   points=!!province&&!items[0]?.d;
   const areas=points?[province]:items;
   shapes.innerHTML=areas.map((r,i)=>`<path d="${r.d}" fill="${points?'#b6dacc':palette[i%palette.length]}" ${points?'':`data-place="${key(r)}"`}/>`).join('');
   box=shapes.getBBox();
   if(!points)for(const p of shapes.children){
     const b=p.getBBox();
     lookup(p).span=Math.min(b.width,b.height);
     p.classList.toggle('chosen',lookup(p)===selected);
   }
   listing();fit();
 }
 function fit(){
   w=svg.clientWidth;h=svg.clientHeight;
   if(!w||!h)return;
   svg.setAttribute('viewBox',`0 0 ${w} ${h}`);
   min=Math.min((w-44)/box.width,(h-46)/box.height);
   let bounds=box;
   // Start on the mainland. Outlying areas remain reachable by zoom and list.
   if(!province&&['USA','FRA','PRT','ESP','NOR','NZL','AUS'].includes(country.id)){
     const core=[...shapes.children].filter(el=>{
       const r=lookup(el);
       return !/阿拉斯加|夏威夷|法属圭亚那|马提尼克|瓜德罗普|留尼汪|马约特|亚速尔|马德拉|加那利|查塔姆/.test(r.name);
     }).map(el=>el.getBBox());
     const x=Math.min(...core.map(b=>b.x)),y=Math.min(...core.map(b=>b.y));
     bounds={x,y,width:Math.max(...core.map(b=>b.x+b.width))-x,height:Math.max(...core.map(b=>b.y+b.height))-y};
   }
   k=Math.min((w-44)/bounds.width,(h-46)/bounds.height);
   tx=w/2-(bounds.x+bounds.width/2)*k;ty=h/2-(bounds.y+bounds.height/2)*k;

   draw();
 }
 function draw(){
   tip.hidden=true;
   const clamp=(t,start,length,size)=>Math.min(size*.78-start*k,Math.max(size*.22-(start+length)*k,t));
   tx=clamp(tx,box.x,box.width,w);ty=clamp(ty,box.y,box.height,h);
   shapes.setAttribute('transform',`translate(${tx} ${ty}) scale(${k})`);
   const size=w<440?12:13,boxes=[w<440?[0,h-40,110,h]:[0,h-122,50,h]];
   const place=nameLayout(w,h,size,boxes);
   const names=[],dots=[],occupied=[],later=[],lines=[];

   for(const r of selected?[selected,...items.filter(item=>item!==selected)]:items){
     const a=tx+r.x*k,b=ty+r.y*k;
     if(a<0||b<0||a>w||b>h)continue;

     const attrs=`data-place="${key(r)}" class="${r===selected?'chosen':''}"`;
     const dot=points||r.span*k<10;
     if(dot){
       if(occupied.some(([x,y])=>Math.hypot(x-a,y-b)<15)||boxes.some(([l,t,u,v])=>a>l-4&&a<u+4&&b>t-4&&b<v+4))continue;
       occupied.push([a,b]);
       boxes.push([a-4,b-4,a+4,b+4]);
       dots.push(`<circle ${attrs} cx="${a}" cy="${b}" r="${r===selected?6:4}"/>`);
     }
     const text=shortName(r),pos=place(text,a,b,dot);
     if(pos)names.push(`<text ${attrs} x="${pos[0]}" y="${pos[1]}">${esc(text)}</text>`);
     else if(!points&&items.length<=55)later.push({attrs,text,a,b});
   }
   for(const {attrs,text,a,b} of later){
     const pos=place(text,a,b,true,true);
     if(!pos)continue;
     lines.push('M'+a+','+b+'L'+pos[0]+','+pos[1]);
     names.push(`<text ${attrs} x="${pos[0]}" y="${pos[1]}">${esc(text)}</text>`);
   }
   markers.innerHTML='<path class="leaders" d="'+lines.join('')+'"/>'+dots.join('');
   labels.style.fontSize=size+'px';
   labels.innerHTML=names.join('');

 }
 function visit(r){
   if(r===selected){fit();return}
   location.href=base+yearPath(r.archive);
 }
 function zoom(f,x=w/2,y=h/2){
   const next=Math.min(min*256,Math.max(min,k*f));
   tx=x-(x-tx)*next/k;ty=y-(y-ty)*next/k;k=next;draw();
 }
 search.oninput=listing;
 search.onkeydown=e=>{if(e.key==='Enter')list.querySelector('button')?.click()};
 host.onclick=e=>{
   const b=e.target.closest('button');
   if(!b)return;
   if(lookup(b))visit(lookup(b));

 };
 host.querySelectorAll('.controls button').forEach((b,i)=>b.onclick=()=>i===2?fit():zoom(i?1/1.5:1.5));
 svg.onwheel=e=>{
   e.preventDefault();
   const rect=svg.getBoundingClientRect();
   zoom(e.deltaY>0?.8:1.25,e.clientX-rect.left,e.clientY-rect.top);
 };
 function highlight(r){
   if(r===hover)return;
   hover=r;
   for(const el of svg.querySelectorAll('.over'))el.classList.remove('over');
   if(r)for(const el of svg.querySelectorAll('[data-place="'+key(r)+'"]'))el.classList.add('over');
 }
 list.onpointerover=e=>highlight(lookup(e.target));
 list.onpointerleave=()=>highlight(null);
 svg.onpointerdown=e=>{
   if(e.button!==0||drag)return;
   drag={x:e.clientX,y:e.clientY,tx,ty,r:lookup(e.target),id:e.pointerId};
   svg.setPointerCapture(e.pointerId);tip.hidden=true;
 };
 svg.onpointermove=e=>{
   if(drag){
     if(e.pointerId!==drag.id)return;
     const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
     if(Math.hypot(dx,dy)>5)drag.moved=true;
     if(drag.moved){tx=drag.tx+dx;ty=drag.ty+dy;draw()}
     return;
   }
   const r=lookup(e.target);highlight(r);
   tip.hidden=!r||e.pointerType==='touch';
   if(tip.hidden)return;
   const rect=svg.getBoundingClientRect();
   tip.textContent=r.name;
   tip.style.left=Math.min(w-tip.offsetWidth-5,e.clientX-rect.left+10)+'px';
   tip.style.top=Math.max(0,e.clientY-rect.top-tip.offsetHeight-12)+'px';
 };
 svg.onpointerup=e=>{
   if(drag?.id!==e.pointerId)return;
   const {r,moved}=drag;drag=null;
   if(!moved&&r)visit(r);
 };
 svg.onpointercancel=()=>{drag=null};
 svg.onpointerleave=()=>{tip.hidden=true;highlight(null)};
 render();
 new ResizeObserver(fit).observe(svg);
}

function plan(){
 main.classList.add('narrow');
 main.innerHTML=`<section class="intro"><div><div class="kicker">EDITORIAL GUIDE</div><h1>编制计划</h1><p>先完成可比较的国家档案，再逐层补充地方产业与企业。</p></div><a href="建设计划.md">打开维护手册</a></section>
 <article class="panel guide">
 <h2>01　校准样本</h2><p>沿 ${link(db.get('CHN'))} ${link(db.get('CN-GD'))} ${link(db.get('CN-GD-SZ'))} 检查层级。再试写德国、巴西，分别检验制造业和资源型产业的证据是否充分。</p>
 <h2>02　分批完成国家基础档</h2><p>每批 5 国。每国选 2–4 个有证据的支柱产业、3–6 家代表企业，分别记录行业权重、企业业务、所在地、年份与出处。资料不足的国家保留缺项。按每周一批估算，195 国共需 39 批。</p>
 <h2>03　深化重点国家</h2><p>暂按经济规模、产业特色和区域覆盖选取以下国家，顺序可调整。</p><div class="pick">${focusList.map(id=>link(db.get(id))).join('')}</div>
 <p>每国选 5–8 条产业链，优先覆盖 10–20 家企业。补充上游原料、关键工序、下游市场、主要产区、出口依赖和近五年变化。每个核心结论至少有一项规模证据。</p>
 <h2>04　拓展省州和城市</h2><p>每个重点国家先选 2–3 个经济区或省州，每区挑选 1–2 个产业城市。分别标注企业总部、生产基地和研发中心。直辖市、城市国家可以跳过不适用的层级。</p>
 <h2>05　检查与更新</h2><p>每批核对来源、币种和单位，检查跨层级重复计数。每季度核对企业变动，每年统一刷新跨国数据并保留上一年快照。</p>
 <h2 id="sources">范围与数据来源</h2>
 <p>省州数据来自 ${source('中国国家统计局《中国统计年鉴》','https://www.stats.gov.cn/sj/ndsj/')}、${source('美国经济分析局','https://www.bea.gov/data/gdp/gdp-state')}、${source('德国各州国民经济核算工作组','https://www.statistikportal.de/de/vgrdl/ergebnisse-laenderebene/bruttoinlandsprodukt-bruttowertschoepfung')}、${source('加拿大统计局','https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=3610022201')}、${source('日本内阁府','https://www.esri.cao.go.jp/jp/sna/data/data_list/kenmin/files/contents/main_2023.html')}、${source('巴西地理统计局','https://ftp.ibge.gov.br/Contas_Regionais/2024/xls/')}、${source('马来西亚统计局','https://open.dosm.gov.my/data-catalogue/gdp_state_real_supply')}、${source('经合组织','https://data-explorer.oecd.org/vis?df[ag]=OECD.CFE.EDS&df[id]=DSD_REG_ECO%40DF_GDP&df[vs]=2.0')}和${source('欧盟统计局','https://ec.europa.eu/eurostat/databrowser/view/nama_10r_3gdp/default/table?lang=en')}。另收录 ${source('乌兹别克斯坦','https://siat.stat.uz/data/1299/?lang=en')}、${source('哈萨克斯坦','https://stat.gov.kz/en/industries/economy/national-accounts/dynamic-tables/')}、${source('吉尔吉斯斯坦（CC BY-NC-SA 4.0）','https://stat.gov.kg/en/opendata/category/29/')}、${source('格鲁吉亚','https://geostat.ge/media/85202/GDP.xlsx')}和${source('南非','https://www.statssa.gov.za/publications/P04412/P044122025.pdf')}的官方地区统计。在国家汇总中筛选「已有省州数据」可查看收录国家。各地可用年份、币种和指标以地区表为准。</p>
 <p>中国地级地区的公开统计由 ${source("ChinaCiv, chinaciv.ai","https://chinaciv.ai/data/")} 整理（${source("CC BY 4.0","https://creativecommons.org/licenses/by/4.0/")}）。本站按行政区代码和名称匹配并选取指标，城市页标注资料年份及出处。广东 21 市的 2025 年经济和人口数据取自 ${source(...cityEconomy['CN-GD'].source)}。部分城镇的参考人口来自 GeoNames（geonamescache 3.0.2），统计年份不详，不能作为所选年份的常住人口。</p>
 <p>国家页的地区边界与地名来自 ${source('Natural Earth 1:10m','https://www.naturalearthdata.com/downloads/10m-cultural-vectors/')}、${source('阿里云 DataV 地图选择器','https://datav.aliyun.com/portal/school/atlas/area_selector')}，城镇点位另参考 ${source('GeoNames','https://www.geonames.org/export/')}（${source('CC BY 4.0','https://creativecommons.org/licenses/by/4.0/')}）。数据按国家拆分，简化边界并整理中文名。各地行政层级和资料年份不同，部分区划沿用旧版，城市点位不代表完整辖区。地区颜色仅用于导航。</p>
 <p>首版采用联合国 193 个会员国与 2 个观察员国，教廷条目以梵蒂冈展示。按六个有人常住的大洲归档，中美洲与加勒比归北美洲，俄罗斯归欧洲，土耳其、塞浦路斯归亚洲。地图边界只用于导航，未单列的地区不单独统计。</p>
 <p>${source('会员国','https://www.un.org/en/about-us/member-states')}　${source('观察员国','https://www.un.org/en/about-us/non-member-states')}　${source('联合国 M49','https://unstats.un.org/unsd/methodology/m49/overview/')}</p>
 <p>世界银行 World Development Indicators，${period} 年数据，接口版本日期 ${version}。默认展示 ${defaultYear} 年。${methods}${gaps}按各来源统计范围展示，未加总其他地区数据。</p><p>${sources()}</p>
 <p>底图采用 ${source('Natural Earth','https://www.naturalearthdata.com/about/terms-of-use/')}（经 ${source('world-atlas 2.0.2','https://github.com/topojson/world-atlas')} 转换），Natural Earth I 投影。部分小国用圆点表示，放大后可分辨。国家索引和定位参考 ${source('world-countries 5.1.0','https://github.com/mledoze/countries')}（${source('ODbL 1.0','https://opendatacommons.org/licenses/odbl/1-0/')}），中文名称经本地化整理。世界银行指标遵循${source('原数据使用条款','https://www.worldbank.org/en/about/legal/terms-of-use-for-datasets')}。</p></article>`
}
if(page==='map')mapPage();else if(page==='summary')summaryPage();else if(page==='plan')plan();else if(page==='companies'||page==='industries')catalog(page==='companies');else if(page==='compare')comparison();else openProfile(db.get(detailID));
syncLinks();
