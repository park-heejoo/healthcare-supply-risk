/* Medical Supply Design Editor — presentation-only, bounded component registry. */
(function () {
  'use strict';
  const VERSION = 1, STORAGE = 'medical-supply-design-v1';
  const clone = value => JSON.parse(JSON.stringify(value));
  // Identification colors only. History selected regions use these fills; data classes stay unchanged.
  // Figma experiment colors verified from Design v3 vectors 24:2303 / 2322 / 2341.
  // The harmony option follows the corresponding Figma tag and table text colors.
  const REGION_KEYS = ['region-1','region-2','region-3'];
  const REGION_PALETTES = (typeof window!=='undefined' && window.MedicalRegionPalettes) || [
    {id:'a',name:'A · 블루 / 코럴 / 바이올렛 (추천)',description:'Figma 계열 · 세 지역의 대비',colors:['#496d91','#9e564f','#745990']},
    {id:'b',name:'B · 오션 블루 / 로즈 / 슬레이트',description:'차분한 냉색',colors:['#3b6d8d','#98536e','#70638f']},
    {id:'c',name:'C · 인디고 / 코럴 / 모브',description:'자주색 중심',colors:['#4b6390','#9b554f','#855978']}
  ];
  const defs = [
    ['background','배경과 소재',[
      ['bg-base','전체 배경','color','#ffffff'],['bg-sage','세이지 색상','color','#a5c49a'],['bg-sky','하늘색','color','#bdd8e4'],['bg-sand','샌드 색상','color','#e5d2b9'],
      ['gradient-strength','배경 색상 강도','number',1,0,1,.01,''],['frame-alpha','외부 프레임 불투명도','number',.32,.1,1,.01,''],['panel-alpha','내부 패널 불투명도','number',.76,.6,1,.01,''],['blur','배경 블러','number',36,0,48,1,'px'],['shadow-strength','그림자 강도','number',.06,0,.2,.01,'']
    ]],
    ['color','주요 색상',[
      ['primary','메인 색상','color','#709c85'],['accent','보조 색상','color','#bdd8e4'],
      ['map-1','지도 순차색 1 · 낮음','color','#e5f0de'],['map-2','지도 순차색 2','color','#c6dfb9'],['map-3','지도 순차색 3','color','#9ec78f'],['map-4','지도 순차색 4','color','#609d69'],['map-5','지도 순차색 5 · 높음','color','#286c49']
    ]],
    ['selection','지역 선택 색상',[
      ['region-1','지역 식별색 1','color','#496d91'],['region-2','지역 식별색 2','color','#9e564f'],['region-3','지역 식별색 3','color','#745990']
    ]],
    ['layout','모서리와 공간',[
      ['frame-radius','외부 프레임 모서리','number',34,0,48,1,'px'],['panel-radius','콘텐츠 패널 모서리','number',26,0,40,1,'px'],['control-radius','입력창·버튼 모서리','number',16,0,24,1,'px'],['border-color','테두리 색상','color','#ffffff'],['border-width','테두리 두께','number',1,0,3,.5,'px'],['panel-gap','패널 간 간격','number',22,8,30,1,'px'],['panel-padding','패널 내부 여백','number',28,12,36,1,'px'],['col-left','왼쪽 너비 비중','number',29,14,50,.1,'fr'],['col-map','지도 너비 비중','number',74,30,100,.1,'fr'],['col-result','결과 너비 비중','number',58.1,30,100,.1,'fr']
    ]],
    ['type','타이포그래피',[
      ['font-size','전체 글자 크기','number',18,13,19,.5,'px'],['font-weight','기본 글자 굵기','number',400,300,600,100,''],['line-height','줄 간격','number',1.5,1.2,1.9,.05,''],['letter-spacing','자간','number',-.2,-.6,.8,.1,'px']
    ]],
    ['icons','아이콘',[
      ['icon-size','아이콘 크기','number',18,12,28,1,'px'],['icon-stroke','아이콘 선 두께','number',1.7,1,3,.1,''],['icon-color','아이콘 색상','color','#454b45'],['icon-bg','아이콘 배경색','color','#ffffff']
    ]]
  ];
  const GLOBAL = Object.fromEntries(defs.flatMap(g => g[2]).map(a => [a[0],{id:a[0],label:a[1],type:a[2],default:a[3],min:a[4],max:a[5],step:a[6],unit:a[7]||''}]));
  const field = (id,label,type,value,min,max,step,unit='') => ({id,label,type,default:value,min,max,step,unit});
  const textFields = [field('fontSize','글자 크기','number',16,11,36,.5,'px'),field('fontWeight','글자 굵기','number',400,300,600,100),field('lineHeight','줄 간격','number',1.5,1.1,2,.05),field('letterSpacing','자간','number',-.2,-.8,1.5,.1,'px'),field('color','글자 색상','color','#303831')];
  const panelFields = [field('background','배경색','color','#ffffff'),field('alpha','배경 불투명도','number',.84,0,1,.01),field('radius','모서리','number',24,0,40,1,'px'),field('padding','내부 여백','number',24,0,40,1,'px'),field('borderColor','테두리 색상','color','#ffffff'),field('borderWidth','테두리 두께','number',1,0,4,.5,'px'),field('shadow','그림자 강도','number',.04,0,.2,.01)];
  const types = {
    text:textFields,
    panel:panelFields,
    control:[...textFields,...panelFields.filter(f=>f.id!=='shadow')],
    tag:[...textFields,...panelFields.filter(f=>['background','alpha','radius','padding'].includes(f.id))],
    icon:[field('size','아이콘 크기','number',18,12,30,1,'px'),field('color','선 색상','color','#526358'),field('stroke','선 두께','number',1.7,.8,3,.1),field('background','배경색','color','#edf2ec'),field('alpha','배경 불투명도','number',0,0,1,.05),field('hidden','아이콘 숨기기','boolean',false)],
    chart:[field('background','배경색','color','#ffffff'),field('alpha','배경 불투명도','number',0,0,1,.01),field('radius','모서리','number',16,0,32,1,'px'),field('borderColor','테두리 색상','color','#e1e7df'),field('borderWidth','테두리 두께','number',0,0,3,.5,'px')]
  };
  // Selectors are fixed in code. Imported JSON cannot add selectors or executable CSS.
  const registry = [
    ['settings-panel','분석 설정 패널','.settings-panel','panel'],['map-panel','지도 패널','.map-panel','panel'],['result-panel','결과 패널','.result-panel','panel'],['map-container','지도 컨테이너','#map','chart'],['legend','지도 범례','#legend','panel'],['chart','분석 그래프','.chart','chart'],['numbers','핵심 수치 카드','.metric-strip, .stat-strip, .stat-cell, .metric-summary','panel'],
    ['settings-title','분석 설정 제목','.settings-heading h2','text'],['map-title','지도 제목','#map-title','text'],['period','지도 기준연도','#period','text'],['result-title','결과 제목','.analysis-title h2, .empty-analysis h2','text'],['description','연구 설명 문구','.definition, .sidebar-note','text'],['hint','보조 안내 문구','.hint, .year-note','text'],
    ['mode','분석 모드 선택','#mode','control'],['year','연도 선택','#year','control'],['metric','지도 지표 선택','#metric','control'],['search','지역 검색창','#search','control'],['base-year','공통 기준연도','#base-year','control'],['seed','seed 선택','#seed','control'],['hierarchy','계층형 드롭다운','#sido, #city, #district','control'],['chart-view','차트 보기 선택','#chart-view','control'],
    ['examples','연구 대표 사례 버튼','#examples','control'],['clear','선택 초기화 버튼','#clear','control'],['year-buttons','이전·다음 연도 버튼','#year-prev, #year-next','control'],['zoom-buttons','지도 조작 버튼','#zoom-in, #zoom-out, #zoom-reset','control'],['downloads','CSV 다운로드 버튼','.download, #download-all','control'],['tabs','분석 탭 버튼','.tabs button','control'],['tags','선택 지역 태그','.tag','tag'],['icons','기능 아이콘','.ui-icon, .icon','icon']
  ].map(([id,label,selector,type])=>({id,label,selector,type}));
  const COMPONENTS=Object.fromEntries(registry.map(r=>[r.id,r]));
  const defaults=()=>({version:VERSION,global:Object.fromEntries(Object.values(GLOBAL).map(d=>[d.id,d.default])),components:{}});
  function validValue(value,def){if(def.type==='color')return typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value);if(def.type==='boolean')return typeof value==='boolean';return typeof value==='number'&&Number.isFinite(value)&&value>=def.min&&value<=def.max;}
  function validate(raw){
    if(!raw||typeof raw!=='object'||Array.isArray(raw)||raw.version!==VERSION)throw Error('지원하는 디자인 JSON 형식(version: 1)이 아닙니다.');
    if(Object.keys(raw).some(k=>!['version','global','components','name','savedAt'].includes(k)))throw Error('허용되지 않은 최상위 설정이 있습니다.');
    const next=defaults();
    if(!raw.global||typeof raw.global!=='object'||Array.isArray(raw.global)||!raw.components||typeof raw.components!=='object'||Array.isArray(raw.components))throw Error('global / components 설정이 필요합니다.');
    for(const [key,value] of Object.entries(raw.global)){const d=GLOBAL[key];if(!d||!validValue(value,d))throw Error('잘못된 전체 디자인 속성: '+key);next.global[key]=value;}
    for(const [id,values] of Object.entries(raw.components)){
      if(!COMPONENTS[id]||!values||typeof values!=='object'||Array.isArray(values))throw Error('지원하지 않는 컴포넌트: '+id);
      const ds=Object.fromEntries(types[COMPONENTS[id].type].map(d=>[d.id,d]));next.components[id]={};
      for(const [key,value]of Object.entries(values)){if(!ds[key]||!validValue(value,ds[key]))throw Error('잘못된 개별 속성: '+id+'.'+key);next.components[id][key]=value;}
    }
    return next;
  }
  function withRegionPalette(raw,id){
    const palette=REGION_PALETTES.find(p=>p.id===id);
    if(!palette)throw Error('지원하지 않는 지역 색상 세트입니다.');
    const next=validate(raw);
    REGION_KEYS.forEach((key,i)=>{next.global[key]=palette.colors[i];});
    return next;
  }
  function matchingRegionPalette(values){return REGION_PALETTES.find(p=>REGION_KEYS.every((key,i)=>String(values[key]||'').toLowerCase()===p.colors[i]))?.id||'custom';}
  const api={defaults,validate,globalSchema:GLOBAL,components:registry,regionPalettes:clone(REGION_PALETTES),withRegionPalette};
  if(typeof window!=='undefined')window.MedicalDesignSchema=api;
  if(typeof window==='undefined'||window.__EDITOR_TEST__)return;
  // The final public design opens without editor controls; opt in with ?design=1.
  if(typeof location!=='undefined'&&new URLSearchParams(location.search).get('design')!=='1')return;
  const $=s=>document.querySelector(s), esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const localize=node=>window.AtlasEditorI18n?.localize(node);
  let design=defaults(), history=[clone(design)], position=0, open=false,picking=false,scope='global',selected='settings-panel',activeGroup='background',hovered=null,presentation=false;
  const style=document.createElement('style');style.id='medical-component-design';document.head.append(style);
  function rgb(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)).join(',');}
  function cssFor(id,values){
    const c=COMPONENTS[id],decl=[];
    const props={fontSize:'font-size',fontWeight:'font-weight',lineHeight:'line-height',letterSpacing:'letter-spacing',color:'color',radius:'border-radius',padding:'padding',borderColor:'border-color',borderWidth:'border-width'};
    for(const [key,prop] of Object.entries(props))if(values[key]!==undefined){const d=types[c.type].find(f=>f.id===key);decl.push(`${prop}:${values[key]}${d.unit||''} !important`);}
    if(values.background!==undefined||values.alpha!==undefined){const fs=types[c.type],bg=values.background??computedValue(fs.find(d=>d.id==='background'),c),alpha=values.alpha??computedValue(fs.find(d=>d.id==='alpha'),c);decl.push(`background-color:rgba(${rgb(bg)},${alpha}) !important`);}
    if(c.type==='icon'&&values.color!==undefined)decl.push(`stroke:${values.color} !important`);
    if(values.borderWidth!==undefined)decl.push('border-style:solid !important');
    if(values.shadow!==undefined)decl.push(`box-shadow:0 10px 28px rgba(43,62,49,${values.shadow}) !important`);
    if(values.size!==undefined)decl.push(`width:${values.size}px !important;height:${values.size}px !important`);
    if(values.stroke!==undefined)decl.push(`stroke-width:${values.stroke} !important`);
    if(values.hidden!==undefined)decl.push(`display:${values.hidden?'none':'inline-block'} !important`);
    return `${c.selector}{${decl.join(';')}}`;
  }
  function apply(announce=true){
    for(const [key,value] of Object.entries(design.global)){if(value===GLOBAL[key].default)document.documentElement.style.removeProperty('--'+key);else document.documentElement.style.setProperty('--'+key,value+GLOBAL[key].unit);}
    if(design.global['icon-bg']===GLOBAL['icon-bg'].default)document.documentElement.style.removeProperty('--icon-bg-strength');else document.documentElement.style.setProperty('--icon-bg-strength','100%');
    // Clear old component rules before reading fallback values; resets then use the responsive base theme.
    style.textContent='';
    style.textContent=Object.entries(design.components).map(([id,v])=>cssFor(id,v)).join('\n');
    if(announce)document.dispatchEvent(new CustomEvent('design:change',{detail:{global:clone(design.global)}}));
    syncUndo();
  }
  function commit(next){const safe=validate(next);if(JSON.stringify(design)===JSON.stringify(safe))return;design=safe;history=history.slice(0,position+1);history.push(clone(design));if(history.length>80)history.shift();position=history.length-1;apply();}
  function undo(){if(position>0){design=clone(history[--position]);apply();renderFields();status('이전 디자인으로 되돌렸습니다.');}}
  function redo(){if(position<history.length-1){design=clone(history[++position]);apply();renderFields();status('변경 사항을 다시 적용했습니다.');}}
  function syncUndo(){const a=$('#de-undo'),b=$('#de-redo');if(a)a.disabled=position===0;if(b)b.disabled=position===history.length-1;}
  function status(text){const node=$('#de-status');if(node){node.textContent=text;localize(node);}}
  function computedValue(def,component){
    const node=$(component.selector);if(!node)return def.default;
    const s=getComputedStyle(node),key=def.id;
    if(key==='hidden')return s.display==='none';
    if(key==='shadow')return def.default;
    if(key==='alpha'){const m=s.backgroundColor.match(/rgba\([^,]+,[^,]+,[^,]+,\s*([\d.]+)\)/);return m?+m[1]:1;}
    const raw=key==='background'?s.backgroundColor:key==='radius'?s.borderRadius:key==='borderWidth'?s.borderTopWidth:key==='borderColor'?s.borderTopColor:key==='size'?s.width:key==='stroke'?s.strokeWidth:s[key];
    if(def.type==='color'){if(/^#[0-9a-f]{6}$/i.test(raw))return raw;const m=raw&&raw.match(/[\d.]+/g);return m&&m.length>=3?'#'+m.slice(0,3).map(x=>Math.round(+x).toString(16).padStart(2,'0')).join(''):def.default;}
    let n=parseFloat(raw);if(key==='lineHeight'&&raw?.endsWith('px'))n/=parseFloat(s.fontSize);return Number.isFinite(n)?Math.max(def.min,Math.min(def.max,Math.round(n*100)/100)):def.default;
  }
  function readField(def){if(scope!=='global')return design.components[selected]?.[def.id]??computedValue(def,COMPONENTS[selected]);if(design.global[def.id]!==def.default)return design.global[def.id];const raw=getComputedStyle(document.documentElement).getPropertyValue('--'+def.id).trim();const value=def.type==='color'?raw:parseFloat(raw);return validValue(value,def)?value:def.default;}
  function propertyRow(def){const value=readField(def),reset=scope==='global'?design.global[def.id]!==def.default:design.components[selected]?.[def.id]!==undefined;return `<div class="de-field" data-field="${def.id}"><div class="de-field-label"><label for="de-v-${def.id}">${def.label}</label><button type="button" class="de-property-reset" data-reset="${def.id}" aria-label="${def.label} 초기화" ${!reset?'disabled':''}>↺</button></div>${def.type==='color'?`<div class="de-color-value"><input type="color" id="de-v-${def.id}" data-key="${def.id}" value="${value}"><input aria-label="${def.label} 색상값" class="de-hex" data-hex="${def.id}" value="${value}" maxlength="7" pattern="#[0-9a-fA-F]{6}"></div>`:def.type==='boolean'?`<label class="de-check"><input type="checkbox" id="de-v-${def.id}" data-key="${def.id}" ${value?'checked':''}> 숨기기</label>`:`<div class="de-number-value"><input type="range" id="de-v-${def.id}" data-key="${def.id}" min="${def.min}" max="${def.max}" step="${def.step}" value="${value}"><input type="number" aria-label="${def.label} 값" data-number="${def.id}" min="${def.min}" max="${def.max}" step="${def.step}" value="${value}"><span>${def.unit==='fr'?'비중':def.unit||''}</span></div>`}</div>`;}
  function paletteControls(){return `<section class="de-region-palettes" aria-label="지역 선택 색상 세트"><p class="de-note">세 색상 세트를 같은 화면에서 비교해 보세요. 최종 색상은 아직 확정하지 않았으며 기본은 기존 색상입니다.</p><div class="de-palette-list">${REGION_PALETTES.map(p=>`<button type="button" class="de-palette-option" data-region-palette="${p.id}" aria-pressed="false"><span class="de-palette-name">${p.name}</span><span class="de-palette-swatches" aria-hidden="true">${p.colors.map(color=>`<i style="--palette-color:${color}"></i>`).join('')}</span><span class="de-palette-description">${p.description}</span><span class="de-palette-values">${p.colors.map(color=>color.toUpperCase()).join(' · ')}</span></button>`).join('')}</div><p id="de-palette-state" class="de-note" aria-live="polite"></p><p class="de-note">지도 테두리·지역 태그·표·차트의 식별색에 함께 적용합니다. 지도 면 색상과 연구 수치는 바꾸지 않습니다. 아래에서 각 색상을 직접 조정할 수도 있습니다.</p></section>`;}
  function syncRegionPaletteState(){
    if(scope!=='global'||activeGroup!=='selection')return;
    const values=Object.fromEntries(REGION_KEYS.map(key=>[key,readField(GLOBAL[key])])),id=matchingRegionPalette(values);
    document.querySelectorAll('[data-region-palette]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.regionPalette===id)));
    const label=$('#de-palette-state');if(label)label.textContent=id==='custom'?'현재 적용: 사용자 지정 색상':'현재 적용: '+REGION_PALETTES.find(p=>p.id===id).name;localize(label);
  }
  function setRegionPalette(id){
    const next=withRegionPalette(design,id);commit(next);renderFields();
    status(REGION_PALETTES.find(p=>p.id===id).name+'을 미리보기로 적용했습니다. 실행 취소로 이전 색상과 비교할 수 있습니다.');
  }
  function renderFields(){
    if(!$('#de-fields'))return;
    $('#de-global-groups').hidden=scope!=='global';$('#de-component-tools').hidden=scope!=='component';
    document.querySelectorAll('[data-scope]').forEach(b=>{b.classList.toggle('active',b.dataset.scope===scope);b.setAttribute('aria-pressed',String(b.dataset.scope===scope));});
    const fs=scope==='global'?defs.find(g=>g[0]===activeGroup)[2].map(a=>GLOBAL[a[0]]):types[COMPONENTS[selected].type];
    $('#de-fields').innerHTML=(scope==='global'&&activeGroup==='selection'?paletteControls():'')+fs.map(propertyRow).join('');
    $('#de-fields').querySelectorAll('[data-region-palette]').forEach(button=>button.addEventListener('click',()=>setRegionPalette(button.dataset.regionPalette)));
    syncRegionPaletteState();
    $('#de-component').value=selected;
    $('#de-scope-note').textContent=scope==='global'?'공통 스타일을 조절합니다. 초기값은 화면 크기에 맞춰 적용되며 연구 데이터에는 영향을 주지 않습니다.':`${COMPONENTS[selected].label}에만 적용합니다. 개별 설정은 공통 스타일보다 우선합니다.`;
    const existing=$(COMPONENTS[selected].selector);$('#de-component-state').textContent=existing?'현재 화면에 표시된 요소입니다.':'현재 화면에는 없습니다. 설정은 해당 요소가 나타날 때 적용됩니다.';
    $('#de-fields').querySelectorAll('[data-key]').forEach(input=>input.addEventListener('input',()=>updateField(input.dataset.key,input.type==='checkbox'?input.checked:input.type==='color'?input.value:+input.value)));
    $('#de-fields').querySelectorAll('[data-number]').forEach(input=>{input.addEventListener('input',()=>{const d=fs.find(f=>f.id===input.dataset.number),value=Number(input.value);if(input.value.trim()!==''&&!input.validity?.badInput&&validValue(value,d))updateField(input.dataset.number,value);});input.addEventListener('change',()=>updateField(input.dataset.number,input.value.trim()===''?NaN:Number(input.value)));});
    $('#de-fields').querySelectorAll('[data-hex]').forEach(input=>{input.addEventListener('input',()=>{if(/^#[0-9a-f]{6}$/i.test(input.value))updateField(input.dataset.hex,input.value.toLowerCase());});input.addEventListener('change',()=>{if(/^#[0-9a-f]{6}$/i.test(input.value))updateField(input.dataset.hex,input.value.toLowerCase());else{status('색상은 #RRGGBB 형식으로 입력하세요.');renderFields();}});});
    $('#de-fields').querySelectorAll('[data-reset]').forEach(b=>b.addEventListener('click',()=>{const next=clone(design),key=b.dataset.reset;if(scope==='global')next.global[key]=GLOBAL[key].default;else{delete next.components[selected]?.[key];if(next.components[selected]&&!Object.keys(next.components[selected]).length)delete next.components[selected];}commit(next);renderFields();status('해당 속성을 초기화했습니다.');}));
    localize($('#de-fields'));localize($('#de-scope-note'));localize($('#de-component-state'));
    syncUndo();
  }
  function updateField(key,value){const def=scope==='global'?GLOBAL[key]:types[COMPONENTS[selected].type].find(d=>d.id===key);if(!validValue(value,def)){status('허용 범위 안의 값을 입력하세요.');renderFields();return;}
    editProperty(scope==='global'?null:selected,key,value);const row=$(`#de-fields [data-field="${key}"]`);if(row){row.querySelectorAll('input:not([type=checkbox])').forEach(i=>{if(document.activeElement!==i)i.value=value;});row.querySelector('[data-reset]').disabled=false;}syncRegionPaletteState();status('실시간 미리보기에 적용했습니다.');
  }
  function editProperty(componentId,key,value){
    const component=componentId?COMPONENTS[componentId]:null;
    if(componentId&&!Object.hasOwn(COMPONENTS,componentId))throw Error('지원하지 않는 컴포넌트입니다.');
    const def=component?types[component.type].find(d=>d.id===key):GLOBAL[key];
    if(!def||!validValue(value,def))throw Error('잘못된 디자인 속성입니다.');
    const next=clone(design);
    if(!component)next.global[key]=value;
    else{next.components[componentId]||={};const values=next.components[componentId];
      if(key==='background'&&values.alpha===undefined)values.alpha=computedValue(types[component.type].find(d=>d.id==='alpha'),component);
      if(key==='alpha'&&values.background===undefined)values.background=computedValue(types[component.type].find(d=>d.id==='background'),component);
      values[key]=value;
    }
    commit(next);
  }
  function chooseComponent(id){selected=id;scope='component';setPicking(false);renderFields();status(COMPONENTS[id].label+' 선택됨');highlight($(COMPONENTS[id].selector));setTimeout(()=>highlight(null),1200);}
  function findComponent(target){
    if(!(target instanceof Element))return null;
    let el=target;
    while(el&&el!==document.body){const matches=registry.filter(r=>el.matches(r.selector));if(matches.length)return {entry:matches[matches.length-1],el};el=el.parentElement;}
    return null;
  }
  function highlight(node){if(hovered)hovered.classList.remove('de-selected-element');hovered=node;if(hovered)hovered.classList.add('de-selected-element');}
  function setPicking(value){picking=value;document.body.classList.toggle('de-picking',value);const b=$('#de-pick');if(b){b.classList.toggle('active',value);b.textContent=value?'선택 중 · 화면의 요소를 클릭하세요':'화면에서 요소 선택';b.setAttribute('aria-pressed',String(value));localize(b);}if(!value)highlight(null);}
  function setOpen(value){open=value;$('#design-editor').hidden=!open;$('#design-edit-trigger').setAttribute('aria-expanded',String(open));if(!open){setPicking(false);$('#design-edit-trigger').focus();}else{renderFields();$('#de-close').focus();}}
  function setPresentation(value){presentation=value;if(value)setOpen(false);document.body.classList.toggle('presentation-mode',value);$('#design-tools').hidden=value;if(value)document.documentElement.requestFullscreen?.().catch(()=>{});else if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});}
  function exportJSON(){const payload=JSON.stringify({...design,name:window.AtlasEditorI18n?.translate('의료공급 디자인')||'의료공급 디자인',savedAt:new Date().toISOString()},null,2);$('#de-json').value=payload;$('#de-transfer').open=true;status('JSON을 준비했습니다. 복사하거나 파일로 내려받을 수 있습니다.');return payload;}
  function downloadJSON(){const payload=exportJSON(),url=URL.createObjectURL(new Blob([payload],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='medical-design-settings.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  function importText(text){if(text.length>150000)throw Error('설정 파일이 너무 큽니다. 150KB 이하만 지원합니다.');const next=validate(JSON.parse(text));commit(next);renderFields();status('검증된 디자인 설정을 불러왔습니다.');}
  function save(){try{localStorage.setItem(STORAGE,JSON.stringify(design));status('현재 브라우저에 디자인을 저장했습니다. 다른 기기로 옮길 때는 JSON을 내보내세요.');}catch(e){status('이 환경에서는 브라우저 저장이 제한됩니다. JSON 내보내기를 사용하세요.');}}
  function loadSaved(){try{const str=localStorage.getItem(STORAGE);if(!str){status('이 브라우저에 저장된 디자인이 없습니다.');return;}importText(str);}catch(e){status('불러오기 실패: '+e.message);}}
  function install(){
    let host=$('#design-tools');if(!host){host=document.createElement('div');host.id='design-tools';($('#design-actions')||document.body).append(host);}
    host.innerHTML='<button id="design-edit-trigger" type="button" aria-controls="design-editor" aria-expanded="false">디자인 편집</button><button id="design-present" type="button" title="편집 기능을 숨깁니다. Esc로 돌아옵니다.">발표 모드</button>';
    const panel=document.createElement('aside');panel.id='design-editor';panel.hidden=true;panel.setAttribute('aria-label','디자인 편집기');panel.innerHTML=`
      <div class="de-head"><div><span class="de-eyebrow">DESIGN EDITOR</span><h2>화면 디자인 조절</h2></div><button id="de-close" aria-label="디자인 편집기 닫기" type="button">×</button></div>
      <div class="de-toolbar"><button id="de-undo" type="button">↶ 실행 취소</button><button id="de-redo" type="button">↷ 다시 실행</button></div>
      <div class="de-scope"><button type="button" data-scope="global" class="active">전체 스타일</button><button type="button" data-scope="component">개별 요소</button></div>
      <p id="de-scope-note" class="de-note"></p>
      <div id="de-global-groups"><label for="de-group">설정 범주</label><select id="de-group">${defs.map(g=>`<option value="${g[0]}">${g[1]}</option>`).join('')}</select></div>
      <div id="de-component-tools" hidden><button id="de-pick" type="button" aria-pressed="false">화면에서 요소 선택</button><label for="de-component">선택한 컴포넌트</label><select id="de-component">${registry.map(r=>`<option value="${r.id}">${r.label}</option>`).join('')}</select><p id="de-component-state" class="de-note"></p><button id="de-reset-component" type="button">이 요소의 개별 설정 초기화</button></div>
      <div class="de-scroll"><div id="de-fields"></div>
      <details id="de-transfer"><summary>디자인 저장 · JSON 이동</summary><p class="de-note">저장은 이 브라우저에만 적용됩니다. 다른 기기에서는 JSON 파일을 가져오세요.</p><div class="de-button-grid"><button id="de-save" type="button">현재 디자인 저장</button><button id="de-load" type="button">저장 디자인 불러오기</button><button id="de-export" type="button">JSON 내보내기</button><button id="de-download" type="button">JSON 파일 다운로드</button></div><label class="de-file-label">JSON 파일 가져오기<input id="de-file" type="file" accept=".json,application/json"></label><label for="de-json">디자인 JSON</label><textarea id="de-json" rows="7" spellcheck="false" placeholder="내보낸 설정이 여기에 표시됩니다. JSON을 붙여넣어 가져올 수도 있습니다."></textarea><div class="de-button-grid"><button id="de-import" type="button">입력 JSON 적용</button><button id="de-copy" type="button">JSON 복사</button></div></details>
      <details class="de-help"><summary>사용 방법 · 지원 범위</summary><p>전체 스타일에서 공통 속성을 조절하세요. 개별 요소에서는 화면 선택을 켠 뒤 원하는 요소를 클릭하세요. 요소의 내용이나 연구 수치는 수정하지 않습니다.</p><p>선택 지역 색상은 전체 스타일의 ‘지역 선택 색상’에서 세 세트를 비교하거나 직접 조절할 수 있습니다. 지도 테두리·태그·표·차트에 함께 적용되며, 기본은 기존 차분한 색상입니다. 지도는 연속형 순차 팔레트만 수정하며, 범주형 판정과 발산형 의미는 유지됩니다.</p><p>개별 요소를 지정하면 해당 컴포넌트 유형의 모든 인스턴스에 적용됩니다. 아이콘 모양 교체와 임의 DOM 편집은 지원하지 않습니다. 발표 모드 종료는 Esc입니다.</p></details>
      <button id="de-reset-all" class="de-reset-all" type="button">전체 디자인을 초기값으로</button></div>
      <div id="de-status" role="status" aria-live="polite">디자인 변경은 현재 브라우저 화면에만 적용됩니다.</div>`;
    document.body.append(panel);
    // Reuse all existing form elements, including input values, undo history and focus.
    const localizeEditor=()=>{localize(host);localize(panel);};
    localizeEditor();
    document.addEventListener('atlas:language',localizeEditor);
    $('#design-edit-trigger').onclick=()=>setOpen(!open);$('#design-present').onclick=()=>setPresentation(true);$('#de-close').onclick=()=>setOpen(false);$('#de-undo').onclick=undo;$('#de-redo').onclick=redo;
    panel.querySelectorAll('[data-scope]').forEach(b=>b.onclick=()=>{scope=b.dataset.scope;setPicking(false);renderFields();});$('#de-group').onchange=e=>{activeGroup=e.target.value;renderFields();};$('#de-component').onchange=e=>chooseComponent(e.target.value);$('#de-pick').onclick=()=>setPicking(!picking);
    $('#de-reset-component').onclick=()=>{const next=clone(design);delete next.components[selected];commit(next);renderFields();status('이 요소의 개별 설정을 초기화했습니다.');};
    $('#de-save').onclick=save;$('#de-load').onclick=loadSaved;$('#de-export').onclick=exportJSON;$('#de-download').onclick=downloadJSON;
    $('#de-import').onclick=()=>{try{importText($('#de-json').value);}catch(e){status('가져오기 실패: '+e.message);}};
    $('#de-file').onchange=async e=>{try{const f=e.target.files[0];if(!f)return;if(f.size>150000)throw Error('설정 파일은 150KB 이하여야 합니다.');const text=await f.text();importText(text);$('#de-json').value=text;}catch(err){status('가져오기 실패: '+err.message);}finally{e.target.value='';}};
    $('#de-copy').onclick=async()=>{const text=$('#de-json').value||exportJSON();try{await navigator.clipboard.writeText(text);status('디자인 JSON을 복사했습니다.');}catch(e){$('#de-json').focus();$('#de-json').select();status('JSON을 선택했습니다. Ctrl+C로 복사하세요.');}};
    $('#de-reset-all').onclick=()=>{commit(defaults());renderFields();status('전체 디자인을 초기화했습니다. 실행 취소로 복원할 수 있습니다.');};
    document.addEventListener('pointerover',e=>{if(!picking||e.target.closest('#design-editor, #design-tools, #design-actions'))return;const found=findComponent(e.target);highlight(found?.el||null);},true);
    document.addEventListener('click',e=>{if(!picking||e.target.closest('#design-editor, #design-tools, #design-actions'))return;e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();const found=findComponent(e.target);if(found)chooseComponent(found.entry.id);else status('이 요소는 직접 편집하지 않습니다. 컴포넌트 목록에서 선택하세요.');},true);
    document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(presentation){setPresentation(false);return;}if(picking){setPicking(false);return;}if(open)setOpen(false);}if(open&&(e.ctrlKey||e.metaKey)&&!e.target.matches('input, textarea, select')){if(e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?redo():undo();}else if(e.key.toLowerCase()==='y'){e.preventDefault();redo();}}});
    document.addEventListener('fullscreenchange',()=>{if(presentation&&!document.fullscreenElement)setPresentation(false);});
    document.addEventListener('medical:render',()=>{if(picking)highlight(null);if(open&&scope==='component'){const n=$('#de-component-state');if(n)n.textContent=$(COMPONENTS[selected].selector)?'현재 화면에 표시된 요소입니다.':'현재 화면에는 없습니다. 해당 요소가 나타날 때 적용됩니다.';localize(n);}});
    // Deliberately do not auto-load: every first visit starts from the reviewed design.
    apply(false);renderFields();
  }
  window.MedicalDesignEditor={getSettings:()=>clone(design),validate,setRegionPalette,getRegionPalette:()=>matchingRegionPalette(design.global),setGlobalProperty:(key,value)=>editProperty(null,key,value),setComponentProperty:(id,key,value)=>editProperty(id,key,value),open:()=>setOpen(true),close:()=>setOpen(false),undo,redo,reset:()=>{commit(defaults());renderFields();},importSettings:raw=>{commit(validate(raw));renderFields();},exportSettings:()=>JSON.stringify(design,null,2),presentation:setPresentation,save,load:loadSaved};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
})();
