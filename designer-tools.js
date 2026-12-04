(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.GarageTools=factory();})(typeof globalThis==='object'?globalThis:this,function(){
  'use strict';
  function planPoint(x,y,t){return{x:(x-t.x)/t.scale,y:(y-t.y)/t.scale};}
  function groundDelta(dx,dy,view){const scale=Math.max(.001,view.scale||1),c=Math.cos(view.yaw),s=Math.sin(view.yaw),a=dx/scale,b=dy/(scale*.48);return{x:c*a+s*b,y:-s*a+c*b};}
  // Invert the host wall's horizontal axis and vertical axis, rather than the floor.
  function wallDelta(dx,dy,view,wall){const scale=Math.max(.001,view.scale||1),horizontal=wall==='north'||wall==='south',c=Math.cos(view.yaw),s=Math.sin(view.yaw),u=horizontal?c:-s,v=(horizontal?s:c)*.48,offset=Math.abs(u)>.12?dx/(scale*u):0;return{offset,z:(v*offset-dy/scale)/.88};}
  function shortcut(e){const t=e.target||{};if(['INPUT','SELECT','TEXTAREA'].includes(t.tagName)||t.isContentEditable)return null;const k=e.key.toLowerCase(),mod=e.ctrlKey||e.metaKey;if(mod&&k==='z')return e.shiftKey?'redo':'undo';if(mod&&k==='y')return'redo';if(mod&&k==='s')return'save';if(k==='delete'||k==='backspace')return'delete';if(k==='escape')return'escape';if(k==='f')return'fit';if(k==='?')return'help';return null;}
  function inPolygon(p,pts){let inside=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const a=pts[i],b=pts[j];if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)inside=!inside;}return inside;}
  function store(storage,key,value){try{storage.setItem(key,value);return{ok:true};}catch(e){return{ok:false,error:e.message||'Browser storage is unavailable'};}}
  function escape(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
  return{planPoint,groundDelta,wallDelta,shortcut,inPolygon,store,escape};
});
