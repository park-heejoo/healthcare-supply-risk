'use strict';
const D=window.RESEARCH_DATA;
const regions=D.regions.filter(r=>!r.seoul), R=Object.fromEntries(D.regions.map(r=>[r.code,r])), P=Object.fromEntries(D.panel.map(r=>[`${r.code}/${r.year}`,r]));
const S=Object.fromEntries(D.scores.map(r=>[`${r.code}/${r.year}/${r.seed}`,r])), F=Object.fromEntries(D.forecast.map(r=>[r.code,r]));
const COLORS=['var(--region-1)','var(--region-2)','var(--region-3)'], YEARS=Array.from({length:18},(_,i)=>2008+i);
const SIDOS={부산:'부산광역시',대구:'대구광역시',인천:'인천광역시',광주:'광주광역시',대전:'대전광역시',울산:'울산광역시',세종:'세종특별자치시',경기:'경기도',강원:'강원특별자치도',충북:'충청북도',충남:'충청남도',전북:'전북특별자치도',전남:'전라남도',경북:'경상북도',경남:'경상남도',제주:'제주특별자치도'};
const locale = window.AtlasI18n, places = window.AtlasPlaces;
const t = locale.t, isEnglish = () => locale.lang === 'en';
const modeMetrics = {
 history: {n:'count',delta:'net',rate:'rate',percap:'percap'},
 evaluation: {outcome:'outcome',score:'score',rank:'rank'},
 distance: {distance:'distanceKm',deltaDistance:'distanceChange',worse:'worse'},
 forecast: {score:'forecastScore',rank:'forecastRank',priority:'priority'}
};
function metricOptions(mode) {
 return Object.entries(modeMetrics[mode]).map(([value,key]) => [value,t(key)]);
}
function mapTitle() {
 const key = modeMetrics[state.mode][state.metric];
 const titleKey = key === 'distanceKm' ? 'distanceTitle' : key + 'Title';
 return t(locale.has(titleKey) ? titleKey : key,{year:state.baseYear});
}
const state={selected:[],colors:{},mode:'history',years:{history:2021,evaluation:2021,distance:2021,forecast:2025},metric:'n',seed:42,baseYear:2011,chartView:'count',tab:'visual',sido:'',city:'',district:'',group:'all',priority:false,notice:'',view:[30,115,680,650],fullView:null,zoomed:false};
const $=s=>document.querySelector(s), esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=(n,k=0)=>n==null||!Number.isFinite(Number(n))?t('missing'):Number(n).toLocaleString(isEnglish()?'en-US':'ko-KR',{minimumFractionDigits:k,maximumFractionDigits:k});
const sign=(n,k=1)=>n==null?t('missing'):(n>0?'+':'')+fmt(n,k), year=()=>state.years[state.mode], koreanName=c=>`${SIDOS[R[c].sido]||R[c].sido} ${R[c].name}`,
 name=c=>isEnglish()?places.full(c):koreanName(c),
 localName=c=>isEnglish()?places.compact(c):R[c].name, row=(c,y=year())=>P[`${c}/${y}`], score=c=>S[`${c}/${year()}/${state.seed}`];
const pct=(a,b)=>a==null||b==null||b===0?null:(a/b-1)*100;
// Display precision only; stored values, scoring and choropleth classes are unchanged.
function metricText(code,withUnit=false){const value=metricValue(code),count=state.mode==='history'&&['n','delta'].includes(state.metric);return fmt(value,count||state.metric==='rank'?0:3)+(withUnit&&count&&value!=null?t('countSuffix'):'');}
function mapPinGeometry(code){
 const cache=mapPinGeometry.cache||(mapPinGeometry.cache=new Map());if(cache.has(code))return cache.get(code);
 const boundary=D.boundaries.find(b=>b.code===code);if(!boundary)return null;
 const rings=(boundary.path.match(/M[^Z]+Z/g)||[]).map(part=>{const nums=part.match(/-?\d+(?:\.\d+)?/g).map(Number);return Array.from({length:nums.length/2},(_,i)=>[nums[i*2],nums[i*2+1]]);}).filter(r=>r.length>=3);
 const area=ring=>Math.abs(ring.reduce((sum,p,i)=>{const q=ring[(i+1)%ring.length];return sum+p[0]*q[1]-q[0]*p[1];},0)/2);
 const largest=rings.reduce((best,r)=>!best||area(r)>area(best)?r:best,null);if(!largest)return null;
 const xs=largest.map(p=>p[0]),ys=largest.map(p=>p[1]),bounds=[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];
 let best=null;const candidates=[];
 const consider=(x,y)=>{const clearance=mapPointClearance([x,y],rings);if(clearance>0&&(!best||clearance>best.clearance))best={x,y,clearance};};
 // Horizontal intersections use the same even-odd topology as the rendered paths.
 // Candidate points are strictly inside; concave regions, islands and holes are respected.
 for(let j=1;j<32;j++){
  const y=bounds[1]+(bounds[3]-bounds[1])*j/32,intersections=[];
  for(const ring of rings)for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length];if((a[1]>y)!==(b[1]>y))intersections.push(a[0]+(y-a[1])*(b[0]-a[0])/(b[1]-a[1]));}
  intersections.sort((a,b)=>a-b);for(let i=0;i+1<intersections.length;i+=2){const x=(intersections[i]+intersections[i+1])/2;if(x>=bounds[0]&&x<=bounds[2])candidates.push({x,y,width:intersections[i+1]-intersections[i]});}
 }
 candidates.sort((a,b)=>b.width-a.width);for(const p of candidates.slice(0,24))consider(p.x,p.y);
 if(!best)return null;
 let step=Math.max(bounds[2]-bounds[0],bounds[3]-bounds[1])/8;
 for(let j=0;j<7;j++){const {x,y}=best;for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)consider(x+dx*step,y+dy*step);step/=2;}
 const result={...best,rings,bounds};cache.set(code,result);return result;
}
function mapPointClearance(point,rings){
 const [x,y]=point;let inside=false,minSquared=Infinity;
 for(const ring of rings)for(let i=0;i<ring.length;i++){
  const a=ring[i],b=ring[(i+1)%ring.length];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside;
  const dx=b[0]-a[0],dy=b[1]-a[1],length=dx*dx+dy*dy,t=length?Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/length)):0;
  minSquared=Math.min(minSquared,(x-a[0]-t*dx)**2+(y-a[1]-t*dy)**2);
 }
 return (inside?1:-1)*Math.sqrt(minSquared);
}
function selectionOutlines(){
 // Selection identity never changes the choropleth fill or the base boundary.
 return `<g id="map-selection-markers" pointer-events="none" aria-hidden="true">${state.selected.map(code=>{const p=mapPinGeometry(code),b=D.boundaries.find(b=>b.code===code);if(!p||!b)return '';const slot=COLORS.indexOf(state.colors[code])+1;return `<g class="map-selection" data-selection-code="${code}" data-color-slot="${slot}" style="--selection-map-color:var(--region-map-${slot},var(--region-${slot}))" pointer-events="none"><path class="selection-boundary-halo" d="${b.path}" fill="none" pointer-events="none"/><path class="selection-boundary" d="${b.path}" fill="none" pointer-events="none"/><g class="selection-marker" data-marker-code="${code}" data-anchor-x="${p.x}" data-anchor-y="${p.y}" transform="translate(${p.x} ${p.y})" pointer-events="none"><circle class="selection-marker-dot" cx="0" cy="0" r="5" pointer-events="none"/></g></g>`;}).join('')}</g>`;
}

function positionMapPins(){
 const svg=$('.map-svg');if(!svg||typeof svg.getScreenCTM!=='function')return;
 const matrix=svg.getScreenCTM();if(!matrix)return;const pixelScale=Math.hypot(matrix.a,matrix.b);if(!pixelScale)return;
 const css=typeof getComputedStyle==='function'?getComputedStyle(document.documentElement):null;
 const setting=(key,fallback,min,max)=>{const n=css?parseFloat(css.getPropertyValue(key)):NaN;return Number.isFinite(n)?Math.max(min,Math.min(max,n)):fallback;};
 const diameter=setting('--map-marker-size',8,4,18),white=setting('--map-marker-outline-width',1.2,0,3),line=setting('--map-highlight-width',1.2,0,3),halo=setting('--map-highlight-halo-width',2,0,4);
 document.querySelectorAll('[data-selection-code]').forEach(el=>{
  const circle=el.querySelector('.selection-marker-dot');circle.setAttribute('r',diameter/(2*pixelScale));circle.style.strokeWidth=String(white/pixelScale);
  el.querySelector('.selection-boundary').style.strokeWidth=String(line/pixelScale);
  const helper=el.querySelector('.selection-boundary-halo');helper.style.strokeWidth=String(halo>0?(line+halo)/pixelScale:0);helper.style.display=halo>0?'':'none';
  el.dataset.pixelSize=String(diameter);
 });
 // Neither markers nor outlines are hit targets: the original geographic path
 // remains the only pointer target, including tiny and adjacent regions.
 positionMapPins.hitZones=[];
}

function mapLegendMarkup(s){
 const items=s.legend.map(([color,label,condition],i)=>{
  const detail=condition||label;
  return `<span class="legend-item" tabindex="0" aria-label="${esc(label+' · '+detail)}" aria-describedby="legend-tip-${i}"><i style="background:${color}"></i><span class="legend-label">${esc(label)}</span><span class="legend-tooltip" id="legend-tip-${i}" role="tooltip">${esc(detail)}</span></span>`;
 });
 // Long scales start the second line with the final interval, preserving its tooltip.
 const longScale=['rate','percap','distance','deltaDistance'].includes(state.metric);
 const last=longScale && items.length>1 ? items.pop() : '';
 const context=`<span class="legend-context"><i class="excluded-chip"></i>${t('excluded')}</span><span class="legend-context"><i class="missing-chip"></i>${t('missing')}</span>`;
 return `<div class="legend legend-primary legend-${s.kind}" data-metric="${esc(state.metric)}" data-count="${s.legend.length}">${items.join('')}<div class="legend-tail">${last}<div class="legend-notes">${context}</div></div></div>`;
}

function bindMapInteractions(s){
 const map=$('#map'),tip=$('.tooltip');
 const hide=()=>{tip.hidden=true;};
 const show=(code,event,element)=>{
  if(mapGesture&&mapGesture.dragging){hide();return;}
  const period=state.mode==='forecast'?t('forecastTipPeriod'):state.mode==='history'?t('year',{y:year()}):`${t("period",{y:year(),end:year()+3})}${state.mode==='evaluation'?' · seed '+state.seed:''}`;
  tip.innerHTML=`<strong class="map-tip-name">${esc(name(code))}</strong><span class="map-tip-period">${esc(period)}</span><span class="map-tip-value">${mapValueDescription(code,s).split('\n').map(line=>`<span class="map-tip-line">${esc(line)}</span>`).join('')}</span>`;tip.hidden=false;
  const bounds=map.getBoundingClientRect(),sx=bounds.width/(map.clientWidth||bounds.width),sy=bounds.height/(map.clientHeight||bounds.height),target=element&&typeof element.getBoundingClientRect==='function'?element.getBoundingClientRect():bounds;
  const px=event&&Number.isFinite(event.clientX)?event.clientX:target.left+target.width/2,py=event&&Number.isFinite(event.clientY)?event.clientY:target.top+target.height/2;
  const width=tip.offsetWidth||260,height=tip.offsetHeight||100,localX=(px-bounds.left)/sx,localY=(py-bounds.top)/sy;
  let x=localX+14,y=localY+14;
  if(x+width>map.clientWidth-8)x=localX-width-14;if(y+height>map.clientHeight-8)y=localY-height-14;
  tip.style.left=Math.max(8,Math.min(x,map.clientWidth-width-8))+'px';tip.style.top=Math.max(8,Math.min(y,map.clientHeight-height-8))+'px';
 };
 document.querySelectorAll('[data-map-code], [data-excluded-code]').forEach(el=>{
  const code=el.dataset.mapCode||el.dataset.excludedCode;
  if(el.dataset.mapCode){el.onclick=()=>{toggle(code);render();};el.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();el.onclick();}else if(e.key==='Escape')hide();};}
  el.onpointerenter=e=>show(code,e,el);el.onpointermove=e=>show(code,e,el);el.onpointerleave=hide;el.onfocus=e=>show(code,null,el);el.onblur=hide;
 });
 map.onpointermove=e=>{const target=e.target.closest('[data-map-code], [data-excluded-code]');if(target)show(target.dataset.mapCode||target.dataset.excludedCode,e,target);else hide();};map.onpointerleave=hide;bindMapNavigation();
}

function icon(kind){const paths={left:'M14 6l-6 6 6 6',right:'m10 6 6 6-6 6',search:'M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',download:'M12 3v12m-5-5 5 5 5-5M5 16v5h14v-5',close:'m6 6 12 12M6 18 18 6'};return `<svg class="ui-icon" data-icon="${kind}" aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[kind]}"/></svg>`;}
function hierarchy(r){const match=r.name.match(/^(.+시) (.+구)$/);return {sido:r.sido,city:match?match[1]:r.name,district:match?match[2]:''};}
function syncHierarchy(code){const h=hierarchy(R[code]);Object.assign(state,h);}
function toggle(code){if(!R[code]||R[code].seoul)return false;state.notice='';if(state.selected.includes(code)){state.selected=state.selected.filter(c=>c!==code);delete state.colors[code];}else{if(state.selected.length===3){state.notice=t('limit');return false;}state.colors[code]=COLORS.find(c=>!Object.values(state.colors).includes(c));state.selected.push(code);}syncHierarchy(code);return true;}
function changeMode(mode){const previous=year();if(state.mode!=='forecast'&&mode!=='forecast'&&(mode!=='evaluation'||[2021,2022].includes(previous)))state.years[mode]=previous;state.mode=mode;state.metric=Object.keys(modeMetrics[mode])[0];state.group='all';state.notice='';}
function preset(){state.selected=['33560','32070','35560'];state.colors=Object.fromEntries(state.selected.map((c,i)=>[c,COLORS[i]]));changeMode('evaluation');state.years.evaluation=2021;state.tab='visual';syncHierarchy('35560');}
function metricValue(code){const p=row(code),m=state.metric;if(state.mode==='history'){if(m==='n')return p.n;if(m==='delta')return row(code,year()-1)?p.n-row(code,year()-1).n:null;if(m==='rate')return pct(p.n,row(code,state.baseYear).n);return p.population>0?p.n/p.population*10000:null;}if(state.mode==='evaluation'){const s=score(code);return m==='outcome'?(s.actual?(s.selected?3:2):(s.selected?1:0)):s[m];}if(state.mode==='distance'){return m==='deltaDistance'?(p.deltaDistance==null?null:p.deltaDistance*1000):m==='worse'?(p.worse==null?null:Number(p.worse)):p.distance;}return F[code][m];}
function opts(vals,current){return vals.map(([v,t])=>`<option value="${esc(v)}" ${String(v)===String(current)?'selected':''}>${esc(t)}</option>`).join('');}
function resultColor(code,role='graph'){const slot=COLORS.indexOf(state.colors[code])+1;return slot?`var(--region-${role}-${slot}, ${state.colors[code]})`:'#60756f';}
function label(code){return `<span class="region-label" style="--color:${resultColor(code,'name')}">${esc(isEnglish()?places.compact(code):R[code].sido+' '+R[code].name)}</span>`;}
function table(headers,rows,options={}){
 const count=headers.length;
 const widths=options.widths||(count===2?[42,58]:count===3?[30,35,35]:count===4?[24,76/3,76/3,76/3]:Array.from({length:count},()=>100/count));
 const columns=widths.map(width=>`<col style="width:${width}%">`).join('');
 return `<div class="table-wrap"><table data-column-count="${count}"${options.className?` class="${esc(options.className)}"`:''}><colgroup>${columns}</colgroup><thead><tr>${headers.map(t=>`<th scope="col">${t}</th>`).join('')}</tr></thead><tbody>${rows.map((cells,i)=>`<tr${options.rowYears?` data-year="${options.rowYears[i]}"`:''}${options.highlightRow&&options.highlightRow(i)?' class="current-year-row" aria-current="date"':''}>${cells.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function risk(p){return p.risk==null?t('resultMissing'):t(p.risk?'yesRisk':'noRisk');}
function availableYears(){return state.mode==='forecast'?[2025]:state.mode==='evaluation'?[2021,2022]:YEARS;}
function stepYear(delta){const allowed=availableYears(),index=allowed.indexOf(year()),next=index+delta;if(next<0||next>=allowed.length)return false;state.years[state.mode]=allowed[next];return true;}
function controls(){const y=year(),allowed=availableYears(),index=allowed.indexOf(y),yearLabel=state.mode==='history'?t('obsYear'):state.mode==='evaluation'?t('evalYear'):state.mode==='distance'?t('distYear'):t('futureYear');
 $('#controls').innerHTML=`<div class="controls"><label>${t('mode')}<select id="mode">${opts(Object.keys(modeMetrics).map(m=>[m,t(m)]),state.mode)}</select></label><div><label class="year-label" for="year">${yearLabel}</label><div class="year-control"><button id="year-prev" aria-label="${t('previous')}" title="${t('previous')}" ${index===0?'disabled':''}>${icon('left')}</button><select id="year" ${state.mode==='forecast'?'disabled':''}>${opts(allowed.map(v=>[v,t('year',{y:v})]),y)}</select><button id="year-next" aria-label="${t('next')}" title="${t('next')}" ${index===allowed.length-1?'disabled':''}>${icon('right')}</button></div>${['evaluation','distance'].includes(state.mode)?`<p class="year-note">${t('yearOutcome',{y:y+3})}${y>2022?' · '+t('missing'):''}</p>`:''}</div><label>${t('mapMetric')}<select id="metric">${opts(metricOptions(state.mode),state.metric)}</select></label>${state.mode==='evaluation'?`<label>${t('runSeed')}<select id="seed">${opts([42,43,44].map(v=>[v,`seed ${v}`]),state.seed)}</select></label>`:''}${state.mode==='history'?`<label>${t('baseYear')}<select id="base-year">${opts(YEARS.map(v=>[v,t('year',{y:v})]),state.baseYear)}</select></label>`:''}<label class="searchbox"><span class="input-label">${icon('search')}${t('search')}</span><input id="search" type="search" placeholder="${t('languageSearch')}" autocomplete="off" aria-controls="search-results"><div id="search-results" class="search-results" hidden></div></label><details class="hierarchy"><summary>${t('browse')}</summary><div id="hierarchy"></div></details><button id="clear">${t('clear')}</button></div>`;
 $('#mode').onchange=e=>{changeMode(e.target.value);render();};$('#year').onchange=e=>{state.years[state.mode]=+e.target.value;render();};$('#year-prev').onclick=()=>{if(stepYear(-1))render();};$('#year-next').onclick=()=>{if(stepYear(1))render();};$('#metric').onchange=e=>{state.metric=e.target.value;render();};if($('#seed'))$('#seed').onchange=e=>{state.seed=+e.target.value;render();};if($('#base-year'))$('#base-year').onchange=e=>{state.baseYear=+e.target.value;render();};$('#clear').onclick=()=>{state.selected=[];state.colors={};state.notice='';render();};$('#search').oninput=e=>searchResults(e.target.value);$('#search').onfocus=e=>searchResults(e.target.value);$('#search').onkeydown=e=>{if(e.key==='Escape')$('#search-results').hidden=true;};renderHierarchy();}
function searchResults(query){const q=query.trim();const found=regions.filter(r=>places.matches(r.code,q));const box=$('#search-results');box.hidden=false;box.innerHTML=(q?found:regions.filter(r=>state.selected.includes(r.code))).slice(0,25).map(r=>`<button data-select="${r.code}" aria-pressed="${state.selected.includes(r.code)}">${state.selected.includes(r.code)?'✓ ':''}${esc(name(r.code))}</button>`).join('')||`<p>${t('searchHint')}</p>`;box.querySelectorAll('button').forEach(b=>b.onclick=()=>{const query=$('#search').value;toggle(b.dataset.select);render();$('#search').value=query;searchResults(query);$('#search').focus();});}
function renderHierarchy(){const list=regions.filter(r=>r.sido===state.sido),cities=[...new Set(list.map(r=>hierarchy(r).city))],districts=list.filter(r=>hierarchy(r).city===state.city&&hierarchy(r).district);$('#hierarchy').innerHTML=`<label>${t('province')}<select id="sido">${opts([['',t('choose')],...Object.entries(SIDOS).map(([key,value])=>[key,isEnglish()?(['세종','제주'].includes(key)?places.provinceShort(key):places.province(key)):value])],state.sido)}</select></label>${state.sido?`<label>${t('regionOption')}<select id="city">${opts([['',t('choose')],...cities.map(c=>[c,isEnglish()?places.city(c):c])],state.city)}</select></label>`:''}${districts.length?`<label>${t('ward')}<select id="district">${opts([['',t('chooseWard')],...districts.map(r=>{const d=hierarchy(r).district;return [d,isEnglish()?places.city(d):d]})],state.district)}</select></label>`:''}<span class="hint">${t('hierarchyHint')}</span>`;$('#sido').onchange=e=>{state.sido=e.target.value;state.city='';state.district='';renderHierarchy();};if($('#city'))$('#city').onchange=e=>{state.city=e.target.value;state.district='';const leaf=list.find(r=>hierarchy(r).city===state.city&&!hierarchy(r).district);if(leaf){toggle(leaf.code);refreshAfterHierarchy();}else renderHierarchy();};if($('#district'))$('#district').onchange=e=>{const leaf=districts.find(r=>hierarchy(r).district===e.target.value);if(leaf){toggle(leaf.code);refreshAfterHierarchy();}};}
function refreshAfterHierarchy(){render();$('.hierarchy').open=true;}
function scale(){
 const options={mode:state.mode,metric:state.metric,baseYear:state.baseYear,seed:state.seed,D,regions};
 const scale=window.MedicalDisplayScale.create(options);
 return isEnglish()?window.AtlasScaleEN(scale,options):scale;
}
function mapValueDescription(code){
 if(R[code].seoul)return t('excluded');
 const p=row(code),value=metricValue(code),valid=n=>n!=null&&Number.isFinite(Number(n));
 const valueText=(v,digits=0,unit='')=>valid(v)?fmt(v,digits)+unit:t('missing');
 const describe=(key,value)=>t(key,{value,year:state.baseYear});
 if(state.mode==='history'){
  if(state.metric==='n')return describe('mapCount',valueText(value,0,t('countSuffix')));
  if(state.metric==='delta')return describe('mapDelta',valid(value)?sign(value,0)+t('countSuffix'):t('missing'));
  if(state.metric==='rate')return describe('mapRate',valid(value)?sign(value,2)+'%':t('missing'));
  return describe('mapPerCap',valueText(value,2,t('countSuffix')));
 }
 if(state.mode==='distance'){
  if(state.metric==='distance')return describe('mapDistance',valueText(value,3,' km'));
  const delta=p?.deltaDistance==null?null:p.deltaDistance*1000;
  const change=describe('mapChange',valid(delta)?sign(delta,1)+' m':t('missing'));
  if(state.metric==='deltaDistance')return change;
  return change+(isEnglish()?'\n':' · ')+t(p?.worse==null?'unknownAccess':p.worse?'accessWorse':'accessOther');
 }
 const ev=state.mode==='evaluation',r=ev?score(code):F[code];
 const fields={rank:valueText(r?.rank,0,t('rankSuffix')),total:regions.length,value:valueText(r?.score,6)};
 if(state.metric==='score')return t(ev?'mapScore':'mapForecast',fields);
 if(state.metric==='rank')return t(ev?'mapRank':'mapForecastRank',fields);
 if(ev)return t('mapOutcome',{
  actual:t(r?.actual==null?'unknownRisk':r.actual?'yesRisk':'noRisk'),
  selection:t(r?.selected==null?'unknownSelection':r.selected?'selected':'unselected')
 });
 return describe('mapPriority',t(r?.priority==null?'missing':r.priority?'yes':'no'));
}

function localizeMapHeader(s){
 $('#map-title').textContent=mapTitle();$('#period').textContent=state.mode==='forecast'?t('forecastPeriod'):state.mode==='history'?t('year',{y:year()}):`${year()} → ${year()+3}`;
 $('#legend').innerHTML=mapLegendMarkup(s);
 if($('#scale-definition'))$('#scale-definition').textContent=t('mapLegend',{metric:mapTitle(),hint:s.hint});
}
// Keep the live SVG, its handlers and viewBox when only the locale changes.
function relabelMap(){
 localizeMapHeader(scale());
 const svg=$('.map-svg'), tip=$('#map-tooltip');
 svg.setAttribute('aria-label',t('mapLabel'));
 svg.querySelectorAll('[data-map-code],[data-excluded-code]').forEach(path=>{
  const code=path.dataset.mapCode||path.dataset.excludedCode;
  path.setAttribute('aria-label',name(code)+(path.dataset.excludedCode?' · '+t('excludedShort'):''));
 });
 tip.hidden=true;
 tip.replaceChildren();
 positionMapPins();
}
function renderMap(){
 const s=scale();
 localizeMapHeader(s);
 $('#map').innerHTML=`<svg class="map-svg" role="group" aria-label="${t('mapLabel')}" viewBox="${state.view.join(' ')}"><defs><pattern id="excluded-pattern" patternUnits="userSpaceOnUse" width="5" height="5" patternTransform="rotate(45)"><rect width="5" height="5" fill="#edf0eb"/><path d="M0 0V5" stroke="#bdc8b7" stroke-width="1"/></pattern><pattern id="missing-pattern" patternUnits="userSpaceOnUse" width="5" height="5"><rect width="5" height="5" fill="#f2f0e6"/><circle cx="2.5" cy="2.5" r=".7" fill="#a5b19a"/></pattern></defs><g id="map-boundaries">${D.boundaries.map(b=>`<path fill-rule="evenodd" d="${b.path}" fill="${R[b.code].seoul?'url(#excluded-pattern)':s.fill(metricValue(b.code))}" ${R[b.code].seoul?`data-excluded-code="${b.code}" aria-label="${esc(name(b.code))} · ${t("excludedShort")}"`:`data-map-code="${b.code}" role="button" tabindex="0" aria-label="${esc(name(b.code))}" aria-pressed="${state.selected.includes(b.code)}" aria-describedby="map-tooltip"`} class="map-region" data-data-fill="${R[b.code].seoul?'url(#excluded-pattern)':s.fill(metricValue(b.code))}"></path>`).join('')}</g>${selectionOutlines()}</svg><div class="tooltip" id="map-tooltip" role="tooltip" hidden></div>`;
 fitMap();bindMapInteractions(s);positionMapPins();
}
function facilityUnit(n){return isEnglish()?t(Math.abs(n)===1?'facility':'facilities'):t('countSuffix');}
function seriesDash(code){return ['', '9 4', '3 4'][COLORS.indexOf(state.colors[code])]||'';}
function legend(){return `<div class="series-legend">${state.selected.map(c=>`<span style="--color:${resultColor(c,'graph')};--name-color:${resultColor(c,'name')}" data-series="${COLORS.indexOf(state.colors[c])}"><i></i>${esc(localName(c))}</span>`).join('')}</div>`;}
// Fourth directive §11: one real-year projection and evenly spaced, unit-aware ticks.
// Display axes only; no research values, legend classifications or ranks are changed.
function trendAxis(values,integer=false){
 const finite=values.filter(v=>typeof v==='number'&&Number.isFinite(v));
 const dataLo=Math.min(0,...finite),dataHi=Math.max(0,...finite),span=dataHi-dataLo||1;
 const paddedLo=dataLo<0?dataLo-span*.08:0,paddedHi=dataHi>0?dataHi+span*.08:0;
 const raw=((paddedHi-paddedLo)||1)/5,order=10**Math.floor(Math.log10(raw)),fraction=raw/order;
 let step=([1,2,2.5,5,10].find(v=>v>=fraction)||10)*order;if(integer)step=Math.max(1,Math.ceil(step));
 const tidy=n=>Number(n.toPrecision(12));
 let lo=tidy(Math.floor(paddedLo/step)*step),hi=tidy(Math.ceil(paddedHi/step)*step);if(hi===lo)hi=tidy(lo+step);
 const ticks=Array.from({length:Math.round((hi-lo)/step)+1},(_,i)=>tidy(lo+i*step));
 let decimals=0;if(!integer)while(decimals<6&&Math.abs(step*10**decimals-Math.round(step*10**decimals))>1e-9)decimals++;
 return {lo,hi,step:tidy(step),ticks,decimals};
}
function trendYearTicks(years,width=513){
 // Fifth directive: labels are fixed; the 2008–2025 data domain is unchanged.
 return [2010,2015,2020,2025].filter(y=>y>=years[0]&&y<=years[years.length-1]);
}
function alignTrendLegend(){
 const svg=$('#analysis .trend-chart'),legend=$('#analysis .series-legend');if(!svg||!legend)return;
 const labels=[...svg.querySelectorAll('.y-tick')];if(!labels.length)return;
 const bounds=svg.getBoundingClientRect(),scale=bounds.width/(svg.clientWidth||bounds.width);if(!scale)return;
 const left=Math.min(...labels.map(el=>el.getBoundingClientRect().left));
 legend.style.setProperty('--trend-axis-label-inset',Math.max(0,(left-bounds.left)/scale)+'px');
}
function lines(){
 const series=state.selected.map(c=>({code:c,values:YEARS.map(y=>({year:y,v:state.chartView==='rate'?pct(row(c,y).n,row(c,state.baseYear).n):row(c,y).n}))}));
 const vals=series.flatMap(s=>s.values.map(v=>v.v)),axis=trendAxis(vals,state.chartView!=='rate');
 const W=720,H=300,L=65,T=18,B=43,start=YEARS[0],end=YEARS[YEARS.length-1];
 const x=y=>L+(y-start)/(end-start)*(W-L-18),py=v=>T+(axis.hi-v)/(axis.hi-axis.lo)*(H-T-B);
 const host=$('#analysis'),ticks=trendYearTicks(YEARS,host&&host.clientWidth?host.clientWidth:513);
 return `<div class="chart-options"><h3 class="chart-options-heading">${t('trends')}</h3><div class="chart-options-row"><select id="chart-view" aria-label="${t('trends')}">${opts([['count',t('observedCounts')],['rate',t('relative')]],state.chartView)}</select><span class="chart-unit">${state.chartView==='rate'?t('year',{y:state.baseYear})+' = 0%':t('unitCount')}</span></div></div>${legend()}<svg class="chart trend-chart" role="img" aria-label="${t('seriesLabel')}" viewBox="0 0 ${W} ${H}" data-y-step="${axis.step}" data-y-min="${axis.lo}" data-y-max="${axis.hi}">${axis.ticks.map(v=>`<line class="grid" x1="${L}" x2="${W-18}" y1="${py(v)}" y2="${py(v)}"/><text class="y-tick" data-value="${v}" x="${L-8}" y="${py(v)+5}" text-anchor="end">${fmt(v,axis.decimals)}</text>`).join('')}${axis.lo<0?`<line class="zero" x1="${L}" x2="${W-18}" y1="${py(0)}" y2="${py(0)}"/>`:''}${series.map(s=>`<polyline fill="none" stroke="${resultColor(s.code,'graph')}" stroke-width="3" stroke-dasharray="${seriesDash(s.code)}" points="${s.values.filter(v=>v.v!=null).map(v=>`${x(v.year)},${py(v.v)}`).join(' ')}"/>${s.values.filter(v=>v.v!=null).map(v=>`<circle data-year="${v.year}" data-value="${v.v}" cx="${x(v.year)}" cy="${py(v.v)}" r="${v.year===year()?5:2.5}" fill="${resultColor(s.code,'graph')}" data-region-code="${s.code}" data-tooltip="${esc(localName(s.code))} ${v.year}: ${fmt(v.v,state.chartView==='rate'?2:0)}${state.chartView==='rate'?'%':facilityUnit(v.v)}" aria-label="${esc(localName(s.code))} ${v.year}: ${fmt(v.v,state.chartView==='rate'?2:0)}${state.chartView==='rate'?'%':facilityUnit(v.v)}"></circle>`).join('')}`).join('')}${ticks.map(y=>`<text class="x-tick" data-year="${y}" x="${x(y)}" y="${H-12}" text-anchor="middle">${y}</text>`).join('')}</svg><p class="hint">${t('netWarning')}</p>`;
}
function distanceBarLayout(values,width=513,fontSize=13){
 const W=Math.max(320,Number(width)||513),font=Math.max(13,Math.min(17,Number(fontSize)||13)),gap=12,nameWidth=isEnglish()?Math.ceil(font*8.1):88;
 const numeric=values.filter(v=>typeof v==='number'&&Number.isFinite(v));
 const estimate=text=>Array.from(text).reduce((n,c)=>n+(/[0-9.,+−\- ]/.test(c)?font*.61:font),0);
 const valueWidth=Math.max(88,...numeric.map(v=>estimate(sign(v,1)+' m')+2),(isEnglish()?font*4.5:estimate(t('missing')))+2);
 const plotWidth=Math.max(1,W-nameWidth-valueWidth-gap*2),lo=Math.min(0,...numeric),hi=Math.max(0,...numeric),span=hi-lo;
 const scale=span>0?plotWidth/span:0,zero=span>0?-lo*scale:plotWidth/2;
 return {width:W,font,gap,nameWidth,valueWidth,plotWidth,zero,scale,lo,hi,left:0,right:plotWidth,hasNegative:numeric.some(v=>v<0),hasPositive:numeric.some(v=>v>0)};
}
function distanceBars(){
 const vals=state.selected.map(c=>({c,v:row(c).deltaDistance==null?null:row(c).deltaDistance*1000}));
 const host=$('#analysis'),width=host&&host.clientWidth?host.clientWidth:513;
 const frame=$('.app-frame'),frameWidth=frame&&frame.offsetWidth;
 const measuredScale=frameWidth&&typeof frame.getBoundingClientRect==='function'?frame.getBoundingClientRect().width/frameWidth:1;
 const frameScale=Number.isFinite(measuredScale)&&measuredScale>0?measuredScale:1;
 const font=Math.min(17,Math.max(13,12/frameScale)),g=distanceBarLayout(vals.map(x=>x.v),width,font),zeroPercent=g.zero/g.plotWidth*100;
 return `<section class="distance-chart-section"><h3 class="distance-heading">${t('barTitle')}</h3><div class="distance-chart distance-three-column" role="group" aria-label="${t('barTitle')}" style="--distance-name-width:${g.nameWidth}px;--distance-value-width:${g.valueWidth}px;--distance-gap:${g.gap}px;--distance-font:${g.font}px;--distance-zero:${zeroPercent}%" data-zero="${g.zero}" data-scale="${g.scale}" data-plot-width="${g.plotWidth}" data-has-negative="${g.hasNegative}" data-has-positive="${g.hasPositive}">${vals.map(({c,v})=>{const end=v==null?g.zero:g.zero+v*g.scale;return `<div class="distance-row" data-code="${c}"><span class="distance-region" style="color:${resultColor(c,'name')}">${esc(localName(c)).replace(' ','<br>')}</span><div class="distance-track" aria-hidden="true"><svg viewBox="0 0 ${g.plotWidth} 16" preserveAspectRatio="none">${v==null?'':`<rect class="distance-bar" data-value="${v}" x="${Math.min(g.zero,end)}" y="0" width="${Math.abs(v)*g.scale}" height="16" rx="2" fill="${resultColor(c,'graph')}"/>`}</svg></div><span class="distance-value">${v==null?t('missing'):sign(v,1)+' m'}</span></div>`;}).join('')}<div class="distance-axis-row" aria-hidden="true"><div class="distance-axis"><span class="distance-origin-label" style="left:${zeroPercent}%">0 m</span></div></div></div></section>`;
}
function numericGroup(value){return `<span class="numeric-group">${esc(value)}</span>`;}
function distanceSupplyTable(){return `<div class="distance-supply-table">${compareTable([[t('countDiff'),c=>numericGroup(`${row(c).n} → ${fmt(row(c).n3)}${row(c).n3==null?'':t('countSuffix')}`)],[t('supplyRate'),c=>numericGroup(row(c).n3==null?t('missing'):sign(pct(row(c).n3,row(c).n),2)+'%')],[t('supplyRisk'),c=>`<span class="status ${row(c).risk?'risk':''}">${risk(row(c))}</span>`]])}</div>`;}
function yearDetailTable(){return `<div class="year-detail-table">${table([t('yearLabel'),...state.selected.map(label)],YEARS.map(y=>[numericGroup(t('year',{y})),...state.selected.map(c=>numericGroup(fmt(row(c,y).n)+t('countSuffix')))]),{className:'history-year-table',rowYears:YEARS,highlightRow:i=>YEARS[i]===year()})}</div>`;}
function compareTable(metrics){return table([t('metric'),...state.selected.map(label)],metrics.map(([title,value])=>[title,...state.selected.map(value)]),{className:'comparison-table'});}
function distanceTable(){return `<div class="distance-comparison-table">${compareTable([[t('distanceBase'),c=>numericGroup(fmt(row(c).distance,3)+' km')],[t('distanceAfter'),c=>numericGroup(row(c).futureDistance==null?t('missing'):fmt(row(c).futureDistance,3)+' km')],[t('distanceDiff'),c=>numericGroup(row(c).deltaDistance==null?t('missing'):sign(row(c).deltaDistance*1000,1)+' m')],[t('distanceRate'),c=>numericGroup(pct(row(c).futureDistance,row(c).distance)==null?t('missing'):sign(pct(row(c).futureDistance,row(c).distance),2)+'%')],[t('access'),c=>row(c).worse==null?t('missing'):row(c).worse?t('met'):t('unmet')]])}</div>`;}
function supplyTable(){return `<div class="supply-table">${table([t('region'),t('yearCount',{y:year()}),t('annualNet'),t('versus',{y:state.baseYear}),t('tenK')],state.selected.map(c=>{const p=row(c),prev=row(c,year()-1);return [label(c),numericGroup(fmt(p.n)+t('countSuffix')),numericGroup(prev?sign(p.n-prev.n,0)+t('countSuffix'):t('noPrior')),numericGroup(sign(pct(p.n,row(c,state.baseYear).n),2)+'%'),numericGroup(fmt(p.population>0?p.n/p.population*10000:null,2)+t('countSuffix'))];}),{widths:isEnglish()?[27,15,20,20,18]:[24,19,18,20,19],className:'supply-summary-table'})}</div>`;}
function evaluationTable(){return compareTable([[t('scoreTable'),c=>numericGroup(fmt(score(c).score,6))],[t('rank'),c=>numericGroup(score(c).rank+' / 227')],[t('top23'),c=>score(c).selected?t('selected'):t('unselected')],[t('actualCount'),c=>numericGroup(row(c).n+' → '+fmt(row(c).n3)+(row(c).n3==null?'':t('countSuffix')))],[t('supplyRate'),c=>numericGroup(sign(pct(row(c).n3,row(c).n),2)+'%')],[t('actualRisk'),c=>`<span class="status ${row(c).risk?'risk':''}">${risk(row(c))}</span>`]]);}
function seedTable(){return `<div class="seed-table">${compareTable([...[42,43,44].map(s=>['seed '+s,c=>{const r=S[`${c}/${year()}/${s}`];return `<span class="seed-cell"><span class="seed-rank numeric-group">${r.rank}${t('rankSuffix')}${r.selected?` <span class="seed-selected" role="img" aria-label="${t('checkMark')}" title="${t('checkMark')}">✓</span>`:''}</span><span class="seed-score numeric-group">${fmt(r.score,6)}</span></span>`;}]),[t('selectedTimes'),c=>numericGroup([42,43,44].filter(s=>S[`${c}/${year()}/${s}`].selected).length+' / 3')]])}</div>`;}
function caseNote(){return '';}
function renderAnalysis(){
 const el=$('#analysis');$('#workspace').classList.toggle('has-selection',state.selected.length>0);
 if(!state.selected.length){el.hidden=false;const explanation=t('intro_'+state.mode);el.innerHTML=`<div class="empty-analysis"><h2>${t('intro')}</h2><p class="empty-intro">${t('guidance')}</p><div class="empty-paths"><div><b>${t('single')}</b><span>${t('singleNote')}</span></div><div><b>${t('multi')}</b><span>${t('multiNote')}</span></div></div><div class="definition mode-explanation"><h3>${t(state.mode)}</h3><p>${explanation}</p></div></div>`;return;}
 el.hidden=false;let body='';
 if(state.mode==='history'){body=supplyTable()+(state.tab==='visual'?lines():yearDetailTable());}
 if(state.mode==='evaluation'){body=`<p class="definition evaluation-note">${t('evalWarning')}</p>${evaluationTable()}${state.tab==='visual'?distanceBars():''}<section class="seed-results-section"><h3 class="seed-heading">${t('seedResults')}</h3>${seedTable()}</section>`;}
 if(state.mode==='distance'){body=`${state.tab==='visual'?distanceBars():''}${distanceTable()}${distanceSupplyTable()}<p class="hint distance-note">${t('distanceWarning')}</p>`;}
 if(state.mode==='forecast'){body=`<p class="definition forecast-note">${t('unobserved')}</p><div class="forecast-table">${table([t('region'),t('score2028'),t('rank'),t('priorityTable'),t('count2025')],state.selected.map(c=>{const r=F[c];return [label(c),numericGroup(fmt(r.score,6)),numericGroup(r.rank+' / 227'),r.priority?t('yes'):t('no'),numericGroup(row(c,2025).n+t('countSuffix'))];}),isEnglish()?{widths:[27,19,19,19,16]}:{})}</div><p class="definition forecast-score-note">${t('forecastWarning')}</p>`;}
 const c=state.selected[0],p=row(c);const summary=state.selected.length===1&&state.mode==='history'?`<div class="metric-strip single-summary"><div class="metric-summary-cell"><small>${t('summaryCount',{y:year()})}</small><div class="metric-number"><strong>${fmt(p.n)}</strong><em>${t('countSuffix')}</em></div></div><div class="metric-summary-cell"><small>${t('summaryNet')}</small><div class="metric-number"><strong>${row(c,year()-1)?sign(p.n-row(c,year()-1).n,0):'—'}</strong><em>${t('countSuffix')}</em></div></div></div>`:'';
 // Forecast has identical visual/data content. The other modes contain a graph
 // or a historical table that is distinct, so both remain accessible.
 const hasDistinctTabs=state.mode!=='forecast';
 const tabs=hasDistinctTabs?`<div class="tabs" role="tablist"><button data-tab="visual" role="tab" aria-selected="${state.tab==='visual'}" class="${state.tab==='visual'?'active':''}">${t('visual')}</button><button data-tab="data" role="tab" aria-selected="${state.tab==='data'}" class="${state.tab==='data'?'active':''}">${t('data')}</button></div>`:'';
 el.innerHTML=`<div class="analysis-title"><h2>${state.selected.length===1?t('oneRegion'):t('compare')}</h2></div>${tabs}${summary}${body}<button class="download" id="download-selected">${icon('download')}${t('download')}</button>`;
 el.dataset.mode=state.mode;el.dataset.distinctTabs=String(hasDistinctTabs);
 el.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{state.tab=b.dataset.tab;renderAnalysis();});if($('#chart-view'))$('#chart-view').onchange=e=>{state.chartView=e.target.value;renderAnalysis();};$('#download-selected').onclick=()=>download(state.selected);
 requestAnimationFrame(alignTrendLegend);
}
function renderSelection(){$('#selection').innerHTML=`<div class="selection">${state.selected.length?state.selected.map(c=>`<button class="tag" data-color-slot="${COLORS.indexOf(state.colors[c])+1}" style="--color:${state.colors[c]}" data-remove="${c}" aria-label="${esc(t('remove',{name:name(c)}))}"><i class="chip-dot" aria-hidden="true"></i><span>${esc(isEnglish()?places.compact(c):name(c))}</span>${icon('close')}</button>`).join(''):''}</div>`;document.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{toggle(b.dataset.remove);render();});$('#notice').textContent=state.notice;}
function nationalRows(){return regions.filter(r=>(state.group==='all'||r.gun===(state.group==='gun'))&&(state.mode!=='forecast'||!state.priority||F[r.code].priority)).map(r=>r.code).sort((a,b)=>state.mode==='evaluation'?score(a).rank-score(b).rank:state.mode==='forecast'?F[a].rank-F[b].rank:koreanName(a).localeCompare(koreanName(b),'ko'));}
// The body clip tracks the scrollport, so rounded sticky-header corners reveal
// the panel material, never row text. The header itself keeps all four radii.
function bindStickyTables(){
 document.querySelectorAll('#national-content .table-wrap').forEach(wrap=>{
  const update=()=>wrap.style.setProperty('--table-body-clip-top',Math.max(0,wrap.scrollTop)+'px');
  if(typeof wrap.addEventListener==='function'){wrap.addEventListener('scroll',update,{passive:true});update();}
 });
}
function renderNational(){
 const codes=nationalRows();let rows,heads,widths;
 const pick=c=>`<button data-national="${c}" aria-pressed="${state.selected.includes(c)}">${state.selected.includes(c)?'✓ ':''}${esc(name(c))}</button>`;
 const scoreHeading=`<span class="score-heading" tabindex="0" aria-describedby="national-score-help" title="${t('precision')}">${t('scoreShort')}<span class="score-tooltip" id="national-score-help" role="tooltip">${t('precision')}</span></span>`;
 if(state.mode==='evaluation'){heads=[t('rankShort'),t('region'),scoreHeading,t('observed'),t('top')];widths=[12,41,15,17,15];rows=codes.map(c=>{const s=score(c);return [s.rank,pick(c),fmt(s.score,2),t(s.actual?'yesRisk':'noRisk'),s.selected?t('selected'):t('unselected')];});}
 else if(state.mode==='forecast'){heads=[t('rankShort'),t('region'),scoreHeading,t('prioritized')];widths=[12,52,17,19];rows=codes.map(c=>{const s=F[c];return [s.rank,pick(c),fmt(s.score,2),s.priority?t('yes'):t('no')];});}
 else{heads=[t('region'),t(modeMetrics[state.mode][state.metric])];widths=[58,42];rows=codes.map(c=>[pick(c),metricText(c)]);}
 const ev=state.mode==='evaluation',all=ev?D.scores.filter(s=>s.year===year()&&s.seed===state.seed):[];
 const groupStats=ev?`<div class="group-summary">${table([t('type'),t('observed'),t('topSelection'),t('detected')],[[t('counties'),true],[t('others'),false]].map(([t,g])=>{const ss=all.filter(s=>R[s.code].gun===g);return [t,ss.filter(s=>s.actual).length,ss.filter(s=>s.selected).length,ss.filter(s=>s.selected&&s.actual).length];}),{widths:[19,27,29,25],className:'group-summary-table'})}</div>`:'';
 const multiple=state.mode==='forecast';
 const groupSelect=`<select id="group" aria-label="${t('regionType')}">${opts([['all',t('allRegions')],['gun',t('counties')],['city',t('others')]],state.group)}</select>`;
 $('#national-content').innerHTML=`<div class="national-filters ${multiple?'multiple-filters':'single-filter'}">${multiple?`<label><span class="filter-label">${t('regionType')}</span>${groupSelect}</label><label><span class="filter-label">${t('scopeFilter')}</span><select id="priority" aria-label="${t('scopeFilter')}">${opts([['all',t('all')],['yes',t('priorityOnly')]],state.priority?'yes':'all')}</select></label>`:groupSelect}<button id="download-all">${icon('download')}${t('allCsv')}</button></div>${groupStats}<div class="national-table" data-table-mode="${state.mode}">${table(heads,rows,{widths,className:'national-ranking-table'})}</div>`;
 bindStickyTables();$('#group').onchange=e=>{state.group=e.target.value;renderNational();};if($('#priority'))$('#priority').onchange=e=>{state.priority=e.target.value==='yes';renderNational();};$('#download-all').onclick=()=>download(codes);document.querySelectorAll('[data-national]').forEach(b=>b.onclick=()=>{toggle(b.dataset.national);render();});
}
function download(codes){const records=codes.map(c=>({region_code:c,region:name(c),mode:state.mode,year:year(),...row(c),...(state.mode==='evaluation'?score(c):{}),...(state.mode==='forecast'?{...F[c],actual_2028:null,supply_2028:null}:{} )}));const keys=Object.keys(records[0]||{}),csv='\ufeff'+[keys.join(','),...records.map(r=>keys.map(k=>'"'+String(r[k]??'').replaceAll('"','""')+'"').join(','))].join('\n'),a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.download=`medical_${state.mode}_${year()}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}
function render(options={}){
 controls();
 renderSelection();
 if(options.languageOnly)relabelMap();else renderMap();
 renderAnalysis();
 renderNational();
 if(!options.languageOnly)$('#result-scroll').scrollTop=0;
 document.dispatchEvent(new Event('medical:render'));
 requestAnimationFrame(measureMap);
}
function measureMap(){positionMapPins();const el=$('#map-boundaries'),map=$('#map');if(!el||!map)return;const b=el.getBoundingClientRect(),c=map.getBoundingClientRect(),rect=node=>{if(!node)return null;const r=node.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height};};map.dataset.layout=JSON.stringify({bounds:rect(el),container:rect(map),viewport:{width:innerWidth,height:innerHeight},full:!state.zoomed,visible:b.left>=c.left-1&&b.top>=c.top-1&&b.right<=c.right+1&&b.bottom<=c.bottom+1,withinViewport:b.left>=-1&&b.top>=-1&&b.right<=innerWidth+1&&b.bottom<=innerHeight+1,pageOverflow:{horizontal:document.documentElement.scrollWidth>innerWidth+1,vertical:document.documentElement.scrollHeight>innerHeight+1},headings:{settings:rect($('.settings-heading h2')),map:rect($('#map-title')),results:rect($('.empty-analysis h2')||$('.analysis-title h2'))}});}
function fitMap(){const svg=$('.map-svg');if(!state.fullView){const b=$('#map-boundaries').getBBox(),pad=10,linearScale=.90,w=(b.width+pad*2)/linearScale,h=(b.height+pad*2)/linearScale;state.fullView=[b.x+b.width/2-w/2,b.y+b.height/2-h/2,w,h];}if(!state.zoomed)state.view=[...state.fullView];svg.setAttribute('viewBox',state.view.join(' '));svg.setAttribute('preserveAspectRatio','xMidYMid meet');svg.dataset.fullView=state.fullView.join(' ');svg.dataset.nationwideScale='0.90';svg.dataset.nationalView=String(!state.zoomed);}
// Navigation changes only the SVG camera. Geographic paths, hit targets and
// selection overlays share its viewBox; research values never enter this code.
let mapGesture=null,mapSuppressClick=false;
function navigationGeometry(){
 if(navigationGeometry.cache)return navigationGeometry.cache;
 return navigationGeometry.cache=D.boundaries.map(b=>{
  const rings=(b.path.match(/M[^Z]+Z/g)||[]).map(part=>{const n=part.match(/-?\d+(?:\.\d+)?/g).map(Number);return Array.from({length:n.length/2},(_,i)=>[n[i*2],n[i*2+1]]);});
  const points=rings.flat(),xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  return {rings,bounds:[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]};
 });
}
function segmentIntersectsView(a,b,view){
 const [x,y,w,h]=view,dx=b[0]-a[0],dy=b[1]-a[1];let lo=0,hi=1;
 for(const [p,q] of [[-dx,a[0]-x],[dx,x+w-a[0]],[-dy,a[1]-y],[dy,y+h-a[1]]]){
  if(p===0){if(q<0)return false;continue;}const t=q/p;if(p<0)lo=Math.max(lo,t);else hi=Math.min(hi,t);if(lo>hi)return false;
 }return true;
}
function mapViewHasLand(view){
 const [x,y,w,h]=view;
 for(const g of navigationGeometry()){
  const b=g.bounds;if(b[2]<x||b[0]>x+w||b[3]<y||b[1]>y+h)continue;
  for(const ring of g.rings)for(let i=0;i<ring.length;i++)if(segmentIntersectsView(ring[i],ring[(i+1)%ring.length],view))return true;
  if(mapPointClearance([x+w/2,y+h/2],g.rings)>=0)return true;
 }return false;
}
function clampMapView(candidate,full=state.fullView,previous=state.view){
 const [fx,fy,fw,fh]=full,w=Math.max(150,Math.min(fw,candidate[2])),h=w*fh/fw;
 const keepX=Math.min(fw,w)*.2,keepY=Math.min(fh,h)*.2;
 const bounded=[Math.max(fx+keepX-w,Math.min(fx+fw-keepX,candidate[0])),Math.max(fy+keepY-h,Math.min(fy+fh-keepY,candidate[1])),w,h];
 if(mapViewHasLand(bounded))return bounded;
 // Bounds alone can leave an empty ocean corner. Stop at the last camera on
// the drag/zoom path that still contains an actual boundary or land interior.
 let good=previous.slice(),lo=0,hi=1;
 for(let i=0;i<16;i++){const t=(lo+hi)/2,v=previous.map((n,j)=>n+(bounded[j]-n)*t);if(mapViewHasLand(v)){good=v;lo=t;}else hi=t;}
 return good;
}
function updateMapView(candidate){
 state.view=clampMapView(candidate);state.zoomed=state.view.some((v,i)=>Math.abs(v-state.fullView[i])>1e-7);
 const svg=$('.map-svg');svg.setAttribute('viewBox',state.view.join(' '));svg.dataset.nationalView=String(!state.zoomed);positionMapPins();requestAnimationFrame(measureMap);
}
function zoomView(view,factor,anchor,full){
 const [x,y,w,h]=view,nw=Math.max(150,Math.min(full[2],w*factor)),ratio=nw/w;
 return [anchor.x-(anchor.x-x)*ratio,anchor.y-(anchor.y-y)*ratio,nw,h*ratio];
}
function zoom(factor,anchor){
 const [x,y,w,h]=state.view;updateMapView(zoomView(state.view,factor,anchor||{x:x+w/2,y:y+h/2},state.fullView||state.view));
 const tip=$('.tooltip');if(tip)tip.hidden=true;
}
function bindMapNavigation(){
 const map=$('#map');if(map._navigationBound)return;map._navigationBound=true;
 const point=(e,matrix)=>{const p=$('.map-svg').createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(matrix);};
 const hide=()=>{const t=$('.tooltip');if(t)t.hidden=true;};
 map.addEventListener('pointerdown',e=>{
  if(e.button!==0||e.isPrimary===false)return;
  mapSuppressClick=false;const matrix=$('.map-svg').getScreenCTM()?.inverse();if(!matrix)return;
  mapGesture={id:e.pointerId,x:e.clientX,y:e.clientY,point:point(e,matrix),matrix,view:state.view.slice(),dragging:false};
 },true);
 map.addEventListener('pointermove',e=>{
  if(!mapGesture||e.pointerId!==mapGesture.id)return;
  const g=mapGesture;if(!g.dragging&&Math.hypot(e.clientX-g.x,e.clientY-g.y)<5)return;
  if(!g.dragging){g.dragging=true;map.setPointerCapture(e.pointerId);map.classList.add('is-dragging');}
  e.preventDefault();e.stopImmediatePropagation();hide();const p=point(e,g.matrix);
  updateMapView([g.view[0]-(p.x-g.point.x),g.view[1]-(p.y-g.point.y),g.view[2],g.view[3]]);
 },true);
 const finish=e=>{
  if(!mapGesture||e.pointerId!==mapGesture.id)return;
  mapSuppressClick=mapGesture.dragging;mapGesture=null;map.classList.remove('is-dragging');
  if(map.hasPointerCapture(e.pointerId))map.releasePointerCapture(e.pointerId);
 };
 map.addEventListener('pointerup',finish,true);map.addEventListener('pointercancel',finish,true);map.addEventListener('lostpointercapture',finish,true);
 map.addEventListener('click',e=>{if(mapSuppressClick&&e.detail!==0){e.preventDefault();e.stopImmediatePropagation();mapSuppressClick=false;}},true);
 map.addEventListener('wheel',e=>{
  e.preventDefault();if(mapGesture)return;const svg=$('.map-svg'),matrix=svg.getScreenCTM()?.inverse();if(!matrix)return;
  const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?map.clientHeight:1),factor=Math.exp(Math.max(-.3,Math.min(.3,delta*.0015)));
  zoom(factor,point(e,matrix));
 },{passive:false});
}
window.MedicalExplorer={state,toggle,changeMode,preset,hierarchy,metricValue,row,score,regions,render,availableYears,stepYear};
function syncSettingsToggle(){const w=$('#workspace'),narrow=window.matchMedia('(max-width:1150px)').matches,open=narrow?w.classList.contains('settings-open'):!w.classList.contains('settings-collapsed');$('#settings-toggle').setAttribute('aria-expanded',String(open));$('#settings-toggle').setAttribute('aria-label',t(open?'collapse':'expand'));}
if(!window.__TEST__){$('#settings-toggle').onclick=()=>{const w=$('#workspace');w.classList.toggle(window.matchMedia('(max-width:1150px)').matches?'settings-open':'settings-collapsed');syncSettingsToggle();};window.matchMedia('(max-width:1150px)').addEventListener('change',syncSettingsToggle);syncSettingsToggle();$('#examples').onclick=()=>{preset();render();};$('#zoom-in').onclick=()=>zoom(.72);$('#zoom-out').onclick=()=>zoom(1/.72);$('#zoom-reset').onclick=()=>{state.zoomed=false;renderMap();};document.addEventListener('click',e=>{if(!e.target.closest('.searchbox, .language-switch')&&$('#search-results'))$('#search-results').hidden=true;});render();}

if(!window.__TEST__){let designFrame;document.addEventListener('design:change',()=>{cancelAnimationFrame(designFrame);designFrame=requestAnimationFrame(()=>{renderMap();requestAnimationFrame(measureMap);});});new ResizeObserver(()=>requestAnimationFrame(measureMap)).observe($('#map'));}
// Preview-only marker geometry edits do not rerender or reset analysis scroll/focus.
if(!window.__TEST__)document.addEventListener('medical:stylechange',positionMapPins);
if(!window.__TEST__){document.fonts.ready.then(alignTrendLegend);new ResizeObserver(()=>requestAnimationFrame(alignTrendLegend)).observe($('#analysis'));document.addEventListener('design:change',()=>requestAnimationFrame(alignTrendLegend));}

if(!window.__TEST__) document.documentElement.classList.add('atlas-ready');
