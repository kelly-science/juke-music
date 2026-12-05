// Juke's own mix generator, using Plex sonic results where available.
export const MAX_SEEDS=12;
export const builderViews=['Artist Mix Builder','Album Mix Builder','Saved Mixes'];
export const groupKey=(t,kind)=>kind==='album'?JSON.stringify([t.artist,t.album]):String(t.artist);
export function groupLibrary(tracks,kind){const map=new Map();for(const t of tracks){if(!t?.id||!(t.duration>0))continue;const key=groupKey(t,kind);let g=map.get(key);if(!g){g={key,title:kind==='album'?t.album:t.artist,subtitle:kind==='album'?t.artist:'',track:t,tracks:[]};map.set(key,g)}g.tracks.push(t)}return map}
function weightedOrder(items,favorites,random){return items.map(t=>{const weight=favorites?1+Math.max(0,Math.min(5,Number(t.rating)||0))*.65+Math.log1p(Math.max(0,Number(t.plays)||0))*.3:1;return {t,k:-Math.log(Math.max(Number.MIN_VALUE,random()))/weight}}).sort((a,b)=>a.k-b.k).map(x=>x.t)}
// Round-robin seed groups, with an explicit target share of related music.
export function assembleMix(seedGroups,related,minutes,discovery=0,favorites=false,random=Math.random,avoidId=''){
 const used=new Set(),poolIds=new Set(),pools=seedGroups.map(g=>weightedOrder(g.tracks.filter(t=>{const k=String(t.id);if(poolIds.has(k))return false;poolIds.add(k);return true}),favorites,random)).filter(a=>a.length);
 const extra=weightedOrder(related.filter(t=>{const k=String(t.id);if(poolIds.has(k))return false;poolIds.add(k);return true}),favorites,random);const out=[];let total=0,seedIndex=Math.floor(random()*Math.max(1,pools.length)),relatedCount=0;const target=Math.max(1,Number(minutes)||120)*60,ratio=Math.max(0,Math.min(0.6,Number(discovery)/100||0));
 while(total<target&&out.length<500){let t;const wants=extra.length&&out.length>0&&relatedCount/(out.length+1)<ratio;const hasSeeds=pools.some(p=>p.length);if(wants||(!hasSeeds&&ratio>0&&extra.length)){t=extra.shift();relatedCount++}else if(hasSeeds){for(let j=0;j<pools.length;j++){const p=pools[(seedIndex++)%pools.length];if(p.length){t=p.shift();break}}}if(!t)break;if(used.has(String(t.id)))continue;used.add(String(t.id));out.push(t);total+=Number(t.duration)||0;}
 if(out.length>1&&String(out[0].id)===String(avoidId)){const t=out.shift();out.push(t)}return out;
}
export async function discoverRelated(client,kind,groups,library,discovery,signal){if(!client||!discovery)return {tracks:[],failed:0,requests:0};const byTrack=new Map(library.map(t=>[String(t.id),t])),byGroup=groupLibrary(library,kind),seedKeys=new Set(groups.map(g=>g.key)),seedIds=new Set(groups.flatMap(g=>g.tracks.map(t=>String(t.id)))),byMeta=new Map();for(const [key,g] of byGroup){for(const t of g.tracks){const id=kind==='album'?t.albumId:t.artistId;if(id)byMeta.set(String(id),key)}}const related=new Map();let failed=0,requests=0;
 const add=t=>{if(t&&!seedIds.has(String(t.id))&&!seedKeys.has(groupKey(t,kind)))related.set(String(t.id),t)};
 // Two concurrent requests maximum. Old metadata caches lack parent IDs;
 // use a representative track's nearest results without forcing a full resync.
 for(let i=0;i<groups.length;i+=2){if(signal?.aborted)throw Error('Canceled');await Promise.all(groups.slice(i,i+2).map(async g=>{const t=g.tracks.find(t=>kind==='album'?t.albumId:t.artistId)||g.track;const metaId=kind==='album'?t.albumId:t.artistId;try{requests++;const rows=await client.nearest(metaId||t.id,{limit:30,maxDistance:discovery>=50?.45:.25,signal});for(const r of rows){if(r.type==='track'){add(byTrack.get(String(r.ratingKey)));continue}if(r.type!==kind)continue;let key=byMeta.get(String(r.ratingKey));if(!key)key=kind==='album'?JSON.stringify([r.parentTitle,r.title]):r.title;const group=byGroup.get(key);if(group)for(const song of group.tracks)add(song)}}catch(e){if(signal?.aborted)throw e;failed++}}))}
 return {tracks:[...related.values()],failed,requests};
}
