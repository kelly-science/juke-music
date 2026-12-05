export function shuffled(items, random=Math.random){const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
// Each occurrence has its own object identity, including duplicate playlist tracks.
export function reorderUpcoming(queue,index,original,enabled,random=Math.random){const prefix=queue.slice(0,index+1),tail=queue.slice(index+1);const remaining=new Set(tail);return prefix.concat(enabled?shuffled(tail,random):original.filter(t=>remaining.has(t)))}
export function nextIndex(index,length,repeat,ended=false){if(!length)return -1;if(ended&&repeat==='one'&&index>=0)return index;if(index+1<length)return index+1;return repeat==='all'?0:-1}

// Played tracks remain in history, not the visible Up Next list.
export function upcomingEntries(queue,index){return queue.slice(Math.max(0,index+1))}
