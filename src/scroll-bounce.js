// Rubber-band feedback for short lists only. Wheel events are never canceled.
// A single frame loop follows touch or wheel input and always settles at zero.
export function installShortListBounce(root=document){
 const selector='#content,#nav,#queuePanel,.browse-panel,.mix-seed-scroll,.playlist-picker';
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const ignore='input,textarea,select,[contenteditable=true]';
 const states=new Map();let touch=null,frame=0,last=0;
 const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
 const rubber=d=>Math.sign(d)*48*(1-Math.exp(-Math.abs(d)/115));
 function clean(node){states.delete(node);node.classList.remove('bounce-active','bounce-return');node.style.removeProperty('--short-bounce-y')}
 function reset(){touch=null;for(const node of states.keys())clean(node);if(frame)cancelAnimationFrame(frame);frame=0;last=0}
 function short(node){const s=states.get(node);return node.isConnected&&node.clientHeight>0&&node.scrollHeight<=node.clientHeight+Math.ceil(Math.max(0,s?.position||0))+2}
 function targetFor(e){if(reduce.matches||!e.target.closest||e.target.closest(ignore))return null;const node=e.target.closest(selector);if(!node)return null;if(node.id==='content'&&node.querySelector('.library-browser,.mix-builder'))return null;if(!short(node)){if(states.has(node))clean(node);return null}return node}
 function get(node){let s=states.get(node);if(!s){s={position:0,target:0,velocity:0,held:false,wheelUntil:0};states.set(node,s);node.classList.add('bounce-active')}return s}
 function schedule(){if(!frame){last=performance.now();frame=requestAnimationFrame(tick)}}
 function tick(now){frame=0;const dt=clamp((now-last)/1000,0,.05);last=now;if(reduce.matches){reset();return}
  for(const [node,s] of states){
   if(!short(node)){clean(node);if(touch?.node===node)touch=null;continue}
   if(!s.held&&now>=s.wheelUntil)s.target=0;
   // Integrate the spring in small steps, independent of refresh rate.
   const count=Math.max(1,Math.ceil(dt/.008)),h=dt/count;
   for(let i=0;i<count;i++){const k=s.held?235:125,damping=s.held?30:21;s.velocity+=(k*(s.target-s.position)-damping*s.velocity)*h;s.position+=s.velocity*h}
   s.position=clamp(s.position,-48,48);
   if(!s.held&&s.target===0&&Math.abs(s.position)<.15&&Math.abs(s.velocity)<1.5){clean(node);continue}
   node.style.setProperty('--short-bounce-y',`${s.position.toFixed(2)}px`);
  }
  if(states.size)frame=requestAnimationFrame(tick);else last=0;
 }
 function release(node){const s=states.get(node);if(!s)return;s.held=false;s.target=0;s.wheelUntil=0;schedule()}
 root.addEventListener('touchstart',e=>{if(touch)release(touch.node);touch=null;if(e.touches.length!==1)return;const node=targetFor(e);if(!node)return;const p=e.touches[0];touch={node,x:p.clientX,y:p.clientY,active:false}},{passive:true});
 root.addEventListener('touchmove',e=>{if(!touch)return;const {node}=touch;if(e.touches.length!==1||reduce.matches||!short(node)){release(node);touch=null;return}const p=e.touches[0],dx=p.clientX-touch.x,dy=p.clientY-touch.y;if(!touch.active){if(Math.abs(dx)>8&&Math.abs(dx)>Math.abs(dy)){touch=null;return}if(Math.abs(dy)<8)return;touch.active=true}if(e.cancelable)e.preventDefault();const s=get(node);s.held=true;s.target=rubber(dy);schedule()},{passive:false});
 const end=()=>{if(touch)release(touch.node);touch=null};root.addEventListener('touchend',end,{passive:true});root.addEventListener('touchcancel',end,{passive:true});
 root.addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||Math.abs(e.deltaX)>Math.abs(e.deltaY)||!e.deltaY)return;const node=targetFor(e);if(!node)return;const s=get(node);if(s.held)return;const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?node.clientHeight:1);const impulse=clamp(-delta*.42,-30,30);s.target=clamp(s.target*.65+impulse,-48,48);s.wheelUntil=performance.now()+85;schedule()},{passive:true});
 // Never leave a displaced list after focus loss, backgrounding or a view change.
 root.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch')reset()},{passive:true,capture:true});
 window.addEventListener('blur',reset);window.addEventListener('pagehide',reset);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)reset()});
 reduce.addEventListener?.('change',()=>{if(reduce.matches)reset()});
}
