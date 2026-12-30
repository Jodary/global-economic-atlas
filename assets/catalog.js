'use strict';
function catalog(isFirm) {
 const areas=[...db.values()].filter(x=>x.sectors?.length);
 const groups=new Map();
 for(const x of areas) for(const [name,value,detail,n] of x.sectors) {
    if(!groups.has(name))groups.set(name,[]);
    groups.get(name).push({x,value,detail,n});
 }
 const items=isFirm?Object.entries(firms).map(([code,[name,en,sector,role,url]])=>{
   const locations=areas.filter(x=>x.firms.includes(code));
   return {search:[name,en,sector,role,...locations.map(x=>x.name)],html:`<article class="panel"><div class="subhead"><h2>${esc(name)}</h2><small>${esc(en)}</small></div><p>${esc(sector)} · ${esc(role)}</p><div class="pick">${locations.map(x=>link(x)).join('')}</div><div class="ref">${source('查阅企业资料',url)}</div></article>`}
 }):[...groups].map(([name,rows])=>({
   search:[name,...rows.map(({x})=>x.name)],
   html:`<article class="panel"><h2>${esc(name)}</h2>${rows.map(({x,value,detail,n})=>`<div class="sector"><h3>${link(x)} · ${x.year} 年 <span>${esc(value)}</span></h3><p>${esc(detail)} ${source('来源',x.sources[n-1][1])}</p></div>`).join('')}</article>`
 }));
 main.classList.add('narrow');
 main.innerHTML=`<section class="intro"><div><div class="kicker">${isFirm?'COMPANIES':'INDUSTRIES'}</div><h1>${isFirm?'重点企业':'产业名录'}</h1><p>${isFirm?'已收录 '+items.length+' 家企业。点击地区查看相关产业。':'按原始行业名称汇集各地指标。不同统计口径的数值不可直接比较。'}</p></div>${searchBox()}</section><div id="catalog"></div>`;
 const field=$('input');
 field.placeholder=isFirm?'搜索企业、业务或地区':'搜索产业或地区';
 field.setAttribute('aria-label',field.placeholder);
 function render(){
   const q=field.value.toLowerCase().trim();
   $('#catalog').innerHTML=items.filter(item=>item.search.join(' ').toLowerCase().includes(q)).map(item=>item.html).join('')||'<p class="panel">尚未收录匹配的资料。当前样本覆盖中国、广东和深圳。</p>';
 }
 field.oninput=render;render();
}
function comparison(){
 main.classList.add('narrow');
 const codes=new URLSearchParams(location.search);
 const slots=['a','b','c'];
 const choices=all.slice().sort((a,b)=>a.name.localeCompare(b.name,'zh')).map(x=>`<option value="${x.id}">${x.name}</option>`).join('');
 main.innerHTML=`<section class="intro"><div><div class="kicker">COUNTRY COMPARISON　 /　 ${period}</div><h1>国家对比</h1><p>选择三个国家，比较同一年度的 ${fields.length} 项宏观指标。</p></div>${yearChoice()}</section>
 <section class="sheet"><div class="scroll"><table><thead><tr><th>世界银行指标</th>${slots.map((k,i)=>`<th><select aria-label="国家 ${i+1}">${choices}</select></th>`).join('')}</tr></thead><tbody></tbody></table></div><p id="count">${methods}${gaps}</p></section>`;
 const selects=$$('thead select');
 function render(change){
   let selected=selects.map(s=>db.get(s.value));
   $('tbody').innerHTML=groups.map(g=>`<tr class="section"><td colspan="4">${g}</td></tr>`+
    fields.filter(f=>f[4]===g).map(f=>`<tr><td>${source(fieldLabel(f),indicatorURL(f[0]))}</td>${selected.map(x=>`<td>${valueCell(x,f[0])}</td>`).join('')}</tr>`).join('')).join('')+
    `<tr><td>国家档案</td>${selected.map(x=>`<td>${link(x)}</td>`).join('')}</tr>`;
   if(change&&location.protocol.startsWith('http'))history.replaceState(null,'','?year='+year+'&'+slots.map((k,i)=>k+'='+selected[i].id).join('&'));
 }
 selects.forEach((s,i)=>{const id=codes.get(slots[i]);s.value=all.some(x=>x.id===id)?id:['CHN','USA','DEU'][i];s.onchange=()=>render(true)});
 watchYear(()=>render(true));render(false);
}
