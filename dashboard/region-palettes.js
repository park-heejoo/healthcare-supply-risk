/* Region identification only: independent of data classes and their legend. */
(function () {
  'use strict';
  const palettes = [
    {id:'a',name:'A · 같은 색조 · 대비 보완 (추천)',description:'Figma 칩과 같은 블루·코럴·바이올렛, 핀과 그래프 대비 보완',colors:['#496d91','#9e564f','#745990']},
    {id:'b',name:'B · Figma 칩과 동일 색',description:'칩 글자색과 동일한 핀·표·그래프',colors:['#496d91','#af665c','#816a99']},
    {id:'c',name:'C · 같은 색조 · 높은 대비',description:'핀·그래프 명도를 더 낮춘 발표용 비교 후보',colors:['#365b80','#924b43','#654e7c']}
  ];
  window.MedicalRegionPalettes = palettes;
  function applyPalette(id,notify){
    const selected=palettes.find(p=>p.id===id);
    if(!selected)return;
    selected.colors.forEach((color,i)=>document.documentElement.style.setProperty('--region-'+(i+1),color));
    document.documentElement.dataset.regionPalette=selected.id;
    if(notify)document.dispatchEvent(new CustomEvent('design:change'));
  }
  const id=new URLSearchParams(location.search).get('palette')||'a';
  applyPalette(palettes.some(p=>p.id===id)?id:'a',false);
  // Preview-only control channel: accept a known palette from the parent frame.
  // No research state, data values, or general CSS can be sent or modified.
  window.addEventListener('message',event=>{
    if(event.source!==window.parent||!event.data||event.data.type!=='medical:palette'||!['a','b','c'].includes(event.data.id))return;
    applyPalette(event.data.id,true);
  });
})();
