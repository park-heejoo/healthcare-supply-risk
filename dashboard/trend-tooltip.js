/* Sixth directive: one actual annual observation near the pointer.
 * Geometry is measured in screen CSS pixels, including the scaled app frame.
 * Interpolation is used ONLY for hit testing; never for displayed values.
 */
(function(){
 'use strict';
 const HIT_RADIUS=22,EDGE=12,OFFSET=14;
 const distance2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
 function segmentDistance2(p,a,b){
  const length=distance2(a,b);
  const t=length?Math.max(0,Math.min(1,((p.x-a.x)*(b.x-a.x)+(p.y-a.y)*(b.y-a.y))/length)):0;
  return distance2(p,{x:a.x+t*(b.x-a.x),y:a.y+t*(b.y-a.y)});
 }
 function nearestObservation(series,p,radius=HIT_RADIUS){
  let selected=null,best=radius*radius;
  for(const points of series){
   let lineDistance=Infinity,pointDistance=Infinity,observation=null;
   for(let i=0;i<points.length;i++){
    const point=points[i];
    const d=distance2(p,point);
    if(d<pointDistance){pointDistance=d;observation=point;}
    lineDistance=Math.min(lineDistance,d);
    // Do not invent a segment across an unobserved year.
    if(i&&point.year-points[i-1].year===1)lineDistance=Math.min(lineDistance,segmentDistance2(p,points[i-1],point));
   }
   // Exact ties keep the stable selection order, avoiding flicker.
   if(observation&&(lineDistance<best||(!selected&&lineDistance===best))){best=lineDistance;selected=observation;}
  }
  return selected;
 }
 function placeTooltip(pointer,size,bounds){
  const minX=bounds.left+EDGE,minY=bounds.top+EDGE;
  const maxX=Math.max(minX,bounds.right-EDGE-size.width),maxY=Math.max(minY,bounds.bottom-EDGE-size.height);
  let x=pointer.x+OFFSET,y=pointer.y+OFFSET;
  if(x>maxX)x=pointer.x-OFFSET-size.width;
  if(y>maxY)y=pointer.y-OFFSET-size.height;
  return {x:Math.max(minX,Math.min(maxX,x)),y:Math.max(minY,Math.min(maxY,y))};
 }
 window.MedicalTrendTooltip={nearestObservation,segmentDistance2,placeTooltip,HIT_RADIUS};
 if(window.__TEST__)return;
 const panel=document.querySelector('.result-panel'),scroll=document.querySelector('#result-scroll'),analysis=document.querySelector('#analysis');
 if(!panel||!scroll||!analysis)return;
 const tooltip=document.createElement('div');tooltip.id='trend-tooltip';tooltip.className='trend-tooltip';tooltip.setAttribute('role','tooltip');tooltip.hidden=true;panel.appendChild(tooltip);
 const cache=new WeakMap();let activeChart=null;
 function hide(){tooltip.hidden=true;activeChart=null;}
 function pointsFor(svg){
  if(!cache.has(svg)){
   const groups=new Map();
   for(const node of svg.querySelectorAll('circle[data-region-code][data-year][data-value]')){
    const value=Number(node.dataset.value),code=node.dataset.regionCode;
    if(node.dataset.value===''||!Number.isFinite(value))continue;
    if(!groups.has(code))groups.set(code,[]);
    groups.get(code).push({code,year:Number(node.dataset.year),value,text:node.dataset.tooltip,x:Number(node.getAttribute('cx')),y:Number(node.getAttribute('cy'))});
   }
   cache.set(svg,[...groups.values()]);
  }
  const m=svg.getScreenCTM();if(!m)return [];
  return cache.get(svg).map(points=>points.map(p=>({...p,x:m.a*p.x+m.c*p.y+m.e,y:m.b*p.x+m.d*p.y+m.f})));
 }
 function show(event){
  const svg=event.target.closest?.('.trend-chart');
  if(!svg||!analysis.contains(svg)||event.buttons){hide();return;}
  const pointer={x:event.clientX,y:event.clientY},observation=nearestObservation(pointsFor(svg),pointer);
  if(!observation){hide();return;}
  const r=panel.getBoundingClientRect(),s=scroll.getBoundingClientRect();
  const bounds={left:Math.max(r.left,s.left),right:Math.min(r.right,s.right),top:Math.max(r.top,s.top),bottom:Math.min(r.bottom,s.bottom)};
  const sx=r.width/panel.offsetWidth,sy=r.height/panel.offsetHeight;if(!sx||!sy)return;
  tooltip.style.maxWidth=Math.max(1,(bounds.right-bounds.left-EDGE*2)/sx)+'px';
  tooltip.textContent=observation.text;tooltip.hidden=false;
  tooltip.dataset.region=observation.code;tooltip.dataset.year=String(observation.year);tooltip.dataset.value=String(observation.value);
  const size=tooltip.getBoundingClientRect(),position=placeTooltip(pointer,size,bounds);
  tooltip.style.left=((position.x-r.left)/sx-panel.clientLeft)+'px';
  tooltip.style.top=((position.y-r.top)/sy-panel.clientTop)+'px';
  activeChart=svg;
 }
 document.addEventListener('pointermove',show,{passive:true});
 document.addEventListener('pointerout',event=>{if(activeChart&&!activeChart.contains(event.relatedTarget))hide();},{passive:true});
 document.addEventListener('pointerdown',hide,{passive:true});
 document.addEventListener('keydown',event=>{if(event.key==='Escape')hide();});
 document.addEventListener('scroll',hide,{capture:true,passive:true});
 document.addEventListener('medical:render',hide);
 document.addEventListener('atlas:language',()=>{hide();tooltip.textContent='';});
 document.addEventListener('design:change',hide);
 window.addEventListener('resize',hide);
 window.addEventListener('blur',hide);
 new MutationObserver(()=>{if(activeChart&&!activeChart.isConnected)hide();}).observe(analysis,{childList:true});
})();
