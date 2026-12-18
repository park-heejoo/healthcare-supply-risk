/* Preview-only selection styling. Bounded tokens; no research state or chip styling. */
(function () {
  'use strict';
  const VERSION = 1, STORAGE = 'medical-selection-preview-v4';
  const clone = value => JSON.parse(JSON.stringify(value));
  const PRESETS = [
    { id:'clear', name:'A · 맑은 블루·코럴·바이올렛 (확정)', note:'칩과 같은 색 계열. 지도는 밝게, 그래프와 지역명은 깊게 표시합니다.', regions:[
      {map:'#35A7FF',graph:'#1768B8',name:'#205683'},
      {map:'#F94144',graph:'#C62437',name:'#A72132'},
      {map:'#AB60F4',graph:'#7736C9',name:'#69319E'}
    ]},
    { id:'vivid', name:'B · 선명한 스카이·오렌지·퍼플', note:'푸른색·따뜻한색·보라색 대응을 유지하며 지도 밝기를 비교합니다.', regions:[
      {map:'#22B8F0',graph:'#087AA8',name:'#066488'},
      {map:'#FF7849',graph:'#C5481A',name:'#A33C18'},
      {map:'#CE62EC',graph:'#9634B6',name:'#7C2A96'}
    ]},
    { id:'cabana', name:'C · 시안·앰버·마젠타', note:'다른 색조를 비교하는 후보입니다. 고정 칩과의 대응은 지역명을 함께 확인하세요.', regions:[
      {map:'#00B7CF',graph:'#087F98',name:'#08667A'},
      {map:'#FFB627',graph:'#A86400',name:'#8D5400'},
      {map:'#E14BBA',graph:'#A42686',name:'#88206E'}
    ]}
  ];
  const MARKER = {size:{min:4,max:16,step:.5},outlineWidth:{min:0,max:3,step:.1},highlightWidth:{min:.3,max:3,step:.1}};
  const defaults = () => ({version:VERSION,regions:clone(PRESETS[0].regions),marker:{size:8,outlineWidth:1.2,highlightWidth:1.2,halo:true}});
  function objectWithKeys(value,keys,where){
    if(!value||typeof value!=='object'||Array.isArray(value))throw Error(where+' 형식이 올바르지 않습니다.');
    const actual=Object.keys(value);
    if(actual.length!==keys.length||actual.some(k=>!keys.includes(k)))throw Error(where+'에 지원하지 않는 속성이 있습니다.');
  }
  function validate(raw){
    objectWithKeys(raw,['version','regions','marker'],'설정');
    if(raw.version!==VERSION)throw Error('지원하지 않는 설정 버전입니다.');
    if(!Array.isArray(raw.regions)||raw.regions.length!==3)throw Error('세 지역의 색상 설정이 필요합니다.');
    const safe=defaults();
    raw.regions.forEach((region,i)=>{
      objectWithKeys(region,['map','graph','name'],'지역 '+(i+1));
      ['map','graph','name'].forEach(key=>{
        if(typeof region[key]!=='string'||!/^#[0-9a-f]{6}$/i.test(region[key]))throw Error('색상은 #RRGGBB 형식으로 입력하세요.');
        safe.regions[i][key]=region[key].toUpperCase();
      });
    });
    objectWithKeys(raw.marker,['size','outlineWidth','highlightWidth','halo'],'마커');
    for(const [key,range] of Object.entries(MARKER)){
      const value=raw.marker[key];
      if(typeof value!=='number'||!Number.isFinite(value)||value<range.min||value>range.max)throw Error('마커 수치가 허용 범위를 벗어났습니다.');
      safe.marker[key]=value;
    }
    if(typeof raw.marker.halo!=='boolean')throw Error('흰 보조선 값이 올바르지 않습니다.');
    safe.marker.halo=raw.marker.halo;
    return safe;
  }
  const api={defaults,validate,presets:clone(PRESETS),markerSchema:clone(MARKER)};
  if(typeof window!=='undefined')window.MedicalSelectionStyle=api;
  if(typeof window==='undefined'||window.__SELECTION_STYLE_TEST__)return;

  const localize=node=>window.AtlasEditorI18n?.localize(node);
  let current=defaults(),enabled=false,opened=false,loaded=false,lastFocus=null;
  const root=document.documentElement;
  const $=selector=>document.querySelector(selector);
  const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function status(message){const node=$('#selection-style-status');if(node){node.textContent=message;localize(node);}}
  function matchingPreset(){return PRESETS.find(p=>JSON.stringify(p.regions)===JSON.stringify(current.regions))?.id||'custom';}
  function apply(next,persist=true){
    current=validate(next);
    current.regions.forEach((r,i)=>['map','graph','name'].forEach(key=>root.style.setProperty('--region-'+key+'-'+(i+1),r[key])));
    root.style.setProperty('--map-marker-size',current.marker.size+'px');
    root.style.setProperty('--map-marker-outline-width',current.marker.outlineWidth+'px');
    root.style.setProperty('--map-highlight-width',current.marker.highlightWidth+'px');
    root.style.setProperty('--map-highlight-halo-width',current.marker.halo?'2px':'0px');
    if(persist&&enabled){try{localStorage.setItem(STORAGE,JSON.stringify(current));}catch(_){status('이 브라우저에서는 자동 저장할 수 없습니다. 설정을 내보내세요.');}}
    document.dispatchEvent(new CustomEvent('medical:stylechange',{detail:clone(current)}));
    syncFields();return clone(current);
  }
  function exportJSON(){return JSON.stringify(current,null,2);}
  function applyPreset(id){
    const preset=PRESETS.find(p=>p.id===id);if(!preset)throw Error('지원하지 않는 색상 후보입니다.');
    const next=clone(current);next.regions=clone(preset.regions);apply(next);status('색상 후보를 적용했습니다. 마커 크기와 칩 스타일은 유지됩니다.');
  }
  function reset(){apply(defaults());status('미리보기 초기 색상과 마커 설정으로 되돌렸습니다.');}
  function regionName(slot){
    const tag=document.querySelector('.tag[data-color-slot="'+slot+'"] span');
    const code=tag?.closest?.('[data-remove]')?.dataset.remove;
    if(code&&root.lang==='en'&&window.AtlasPlaces)return window.AtlasPlaces.full(code);
    return tag?tag.textContent:'지역 '+slot+' · 미선택';
  }
  function syncNames(){
    if(!enabled)return;
    for(let slot=1;slot<=3;slot++){const node=$('#selection-style-region-'+slot);if(node){node.textContent=regionName(slot);localize(node);}}
  }
  function syncFields(){
    if(!enabled)return;
    current.regions.forEach((r,i)=>['map','graph','name'].forEach(key=>{
      document.querySelectorAll('[data-style-slot="'+i+'"][data-style-kind="'+key+'"]').forEach(input=>{
        if(document.activeElement!==input)input.value=r[key];
        input.removeAttribute('aria-invalid');
      });
    }));
    for(const key of Object.keys(MARKER)){
      document.querySelectorAll('[data-style-marker="'+key+'"]').forEach(input=>{if(document.activeElement!==input)input.value=current.marker[key];});
      const value=$('#selection-style-'+key+'-value');if(value)value.textContent=current.marker[key]+' px';
    }
    const halo=$('#selection-style-halo');if(halo)halo.checked=current.marker.halo;
    const preset=$('#selection-style-preset');if(preset)preset.value=matchingPreset();
    const note=$('#selection-style-preset-note');if(note)note.textContent=PRESETS.find(p=>p.id===matchingPreset())?.note||'사용자 설정 · 선택 칩의 색상과 연구 데이터는 변경되지 않습니다.';
    localize(note);syncNames();
  }
  function close(){
    if(!enabled)return;opened=false;$('#selection-style-panel').hidden=true;
    $('#selection-style-toggle').setAttribute('aria-expanded','false');
    if(lastFocus&&document.contains(lastFocus))lastFocus.focus();
  }
  function open(){
    if(!enabled)enable();opened=true;lastFocus=document.activeElement;
    $('#selection-style-panel').hidden=false;$('#selection-style-toggle').setAttribute('aria-expanded','true');
    syncFields();$('#selection-style-close').focus();
  }
  function colorField(i,key,label){return `<div class="selection-style-color-row"><label for="ss-${i}-${key}-hex">${label}</label><input id="ss-${i}-${key}-picker" type="color" value="${current.regions[i][key]}" data-style-slot="${i}" data-style-kind="${key}" aria-label="지역 ${i+1} ${label} 색상 선택"><input id="ss-${i}-${key}-hex" type="text" inputmode="text" maxlength="7" spellcheck="false" value="${current.regions[i][key]}" data-style-slot="${i}" data-style-kind="${key}" aria-label="지역 ${i+1} ${label} HEX" pattern="#[0-9A-Fa-f]{6}"></div>`;}
  function create(){
    const container=document.createElement('div');container.id='selection-style-editor';
    container.innerHTML=`<button type="button" id="selection-style-toggle" aria-expanded="false" aria-controls="selection-style-panel">선택 표시 편집</button><aside id="selection-style-panel" hidden role="dialog" aria-modal="false" aria-labelledby="selection-style-title"><header><div><h2 id="selection-style-title">선택 표시 편집</h2><p>미리보기 전용 · 칩 디자인 고정</p></div><button id="selection-style-close" type="button" aria-label="선택 표시 편집 닫기">×</button></header><div class="selection-style-body"><label class="selection-style-preset-label" for="selection-style-preset">색상 후보</label><select id="selection-style-preset">${PRESETS.map(p=>`<option value="${p.id}">${escape(p.name)}</option>`).join('')}<option value="custom" disabled>사용자 설정</option></select><p id="selection-style-preset-note"></p>${current.regions.map((_,i)=>`<fieldset><legend><i class="selection-style-chip-dot" data-slot="${i+1}" aria-hidden="true"></i><span id="selection-style-region-${i+1}">${escape(regionName(i+1))}</span></legend>${colorField(i,'map','지도')}${colorField(i,'graph','그래프')}${colorField(i,'name','지역명')}</fieldset>`).join('')}<fieldset class="selection-style-marker-fields"><legend>지도 표시 크기</legend>${[['size','마커 지름'],['outlineWidth','마커 흰 외곽선'],['highlightWidth','행정구역 강조선']].map(([key,label])=>`<label for="selection-style-${key}"><span>${label}</span><output id="selection-style-${key}-value">${current.marker[key]} px</output></label><input id="selection-style-${key}" data-style-marker="${key}" type="range" min="${MARKER[key].min}" max="${MARKER[key].max}" step="${MARKER[key].step}" value="${current.marker[key]}">`).join('')}<label class="selection-style-checkbox"><input id="selection-style-halo" type="checkbox" checked>행정구역 경계의 흰 보조선</label></fieldset></div><footer><div class="selection-style-actions"><button type="button" id="selection-style-reset">초기화</button><button type="button" id="selection-style-copy">설정 복사</button><button type="button" id="selection-style-export">JSON 내보내기</button></div><p id="selection-style-status" role="status" aria-live="polite">A 색상은 확정되었습니다. 마커 세부 치수는 검토용입니다.</p><textarea id="selection-style-copy-fallback" readonly hidden aria-label="복사할 선택 표시 설정"></textarea></footer></aside>`;
    document.body.append(container);localize(container);
    $('#selection-style-toggle').onclick=()=>opened?close():open();
    $('#selection-style-close').onclick=close;
    $('#selection-style-panel').addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close();}});
    $('#selection-style-preset').onchange=e=>applyPreset(e.target.value);
    container.querySelectorAll('[data-style-slot]').forEach(input=>input.addEventListener('input',()=>{
      if(!/^#[0-9a-f]{6}$/i.test(input.value)){input.setAttribute('aria-invalid','true');status('색상은 #RRGGBB 형식의 6자리로 입력하세요.');return;}
      const next=clone(current);next.regions[Number(input.dataset.styleSlot)][input.dataset.styleKind]=input.value;apply(next);status('색상을 적용했습니다. 선택한 지역과 분석 상태는 유지됩니다.');
    }));
    container.querySelectorAll('[data-style-marker]').forEach(input=>input.addEventListener('input',()=>{
      const next=clone(current);next.marker[input.dataset.styleMarker]=Number(input.value);apply(next);status('지도 표시 크기를 적용했습니다.');
    }));
    $('#selection-style-halo').onchange=e=>{const next=clone(current);next.marker.halo=e.target.checked;apply(next);status('흰 보조선 설정을 적용했습니다.');};
    $('#selection-style-reset').onclick=reset;
    $('#selection-style-copy').onclick=async()=>{
      try{await navigator.clipboard.writeText(exportJSON());status('현재 설정을 복사했습니다.');}
      catch(_){const area=$('#selection-style-copy-fallback');area.hidden=false;area.value=exportJSON();area.focus();area.select();status('자동 복사가 제한되어 설정을 선택했습니다. Ctrl+C로 복사하거나 JSON을 내보내세요.');}
    };
    $('#selection-style-export').onclick=()=>{
      const url=URL.createObjectURL(new Blob([exportJSON()],{type:'application/json'})),a=document.createElement('a');
      a.href=url;a.download='Healthcare_Supply_Atlas_selection_style.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);status('현재 설정을 JSON 파일로 내보냈습니다.');
    };
  }
  function enable(){
    if(enabled)return;enabled=true;create();
    if(!loaded){loaded=true;try{const saved=localStorage.getItem(STORAGE);if(saved)current=validate(JSON.parse(saved));else{const previous=localStorage.getItem('medical-selection-preview-v1');if(previous)current.marker=validate(JSON.parse(previous)).marker;}}catch(_){status('저장된 설정을 읽지 못해 초기값을 사용합니다.');}}
    apply(current,false);document.addEventListener('medical:render',syncNames);
  }
  document.addEventListener?.('atlas:language',()=>{
    if(enabled){syncNames();localize($('#selection-style-editor'));}
  });
  function disable(){
    if(!enabled)return;close();$('#selection-style-editor').remove();enabled=false;document.removeEventListener('medical:render',syncNames);
  }
  Object.assign(api,{get:()=>clone(current),apply,applyPreset,reset,enable,disable,open,close,exportJSON,isEnabled:()=>enabled,isOpen:()=>opened});
  apply(current,false);
  const query=new URLSearchParams(location.search);
  if(query.get('review')==='1')enable();
  window.addEventListener('message',event=>{
    if(event.source!==window.parent||!event.data||event.data.type!=='medical:style-editor')return;
    if(event.data.enabled===true)enable();else if(event.data.enabled===false)disable();
    if(enabled&&typeof event.data.launcher==='boolean')$('#selection-style-toggle').hidden=!event.data.launcher;
    if(enabled&&event.data.open===true)open();
  });
})();
