// Lightweight rubber-band feedback only for short, non-scrollable lists.
// Leave overflowing lists, horizontal gestures, sliders and native inputs alone.
export function installShortListBounce(root=document){
 const selector='#content,#nav,#queuePanel,.browse-panel,.mix-seed-scroll,.playlist-picker';
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const ignore='input,textarea,select,[contenteditable=true]';
 const releases=new WeakMap();let touch=null;
 function targetFor(e){if(reduce.matches||!e.target.closest||e.target.closest(ignore))return null;const node=e.target.closest(selector);if(!node||node.clientHeight<1||(!node.classList.contains('bounce-active')&&node.scrollHeight>node.clientHeight+2))return null;if(node.id==='content'&&node.querySelector('.library-browser,.mix-builder'))return null;return node}
 function displacement(node,delta){clearTimeout(releases.get(node));node.classList.remove('bounce-return');node.classList.add('bounce-active');node.style.setProperty('--short-bounce-y',`${Math.sign(delta)*Math.min(32,Math.abs(delta)*.23)}px`)}
 function release(node){if(!node)return;clearTimeout(releases.get(node));node.classList.add('bounce-return');node.style.setProperty('--short-bounce-y','0px');releases.set(node,setTimeout(()=>{node.classList.remove('bounce-active','bounce-return');node.style.removeProperty('--short-bounce-y')},420))}
 root.addEventListener('touchstart',e=>{if(touch)release(touch.node);touch=null;if(e.touches.length!==1)return;const node=targetFor(e);if(!node)return;const p=e.touches[0];touch={node,x:p.clientX,y:p.clientY,active:false}},{passive:true});
 root.addEventListener('touchmove',e=>{if(!touch)return;if(e.touches.length!==1||!touch.node.isConnected||reduce.matches){release(touch.node);touch=null;return}const p=e.touches[0],dx=p.clientX-touch.x,dy=p.clientY-touch.y;if(!touch.active){if(Math.abs(dx)>8&&Math.abs(dx)>Math.abs(dy)){touch=null;return}if(Math.abs(dy)<8)return;touch.active=true}if(e.cancelable)e.preventDefault();displacement(touch.node,dy)},{passive:false});
 const end=()=>{if(touch)release(touch.node);touch=null};root.addEventListener('touchend',end,{passive:true});root.addEventListener('touchcancel',end,{passive:true});
 root.addEventListener('wheel',e=>{if(e.ctrlKey||Math.abs(e.deltaX)>Math.abs(e.deltaY)||!e.deltaY)return;const node=targetFor(e);if(!node)return;if(e.cancelable)e.preventDefault();const previous=parseFloat(node.style.getPropertyValue('--short-bounce-y'))||0;const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?node.clientHeight:1);displacement(node,previous/.23-delta);releases.set(node,setTimeout(()=>release(node),85))},{passive:false});
}
