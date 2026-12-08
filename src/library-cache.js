import * as db from './storage.js';
import * as media from './media-cache.js';
import {coverPath} from './plex.js';
export const LIBRARY_TTL=15*60*1000;
export const ART_LIMIT=media.ART_LIMIT;
const MAX_IMAGE=1024*1024, MEMORY_LIMIT=48*1048576;
const pending=new Map(), memory=new Map(), failed=new Map();let memoryBytes=0,active=0,waiting=[],epoch=0;
export const fresh=entry=>!!entry?.at&&Date.now()-entry.at<LIBRARY_TTL;
export async function scopeFor(client){const data=new TextEncoder().encode(JSON.stringify([client.serverId,client.token]));const digest=await crypto.subtle.digest('SHA-256',data);return Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('')}
export function invalidateArtwork(){epoch++;pending.clear();failed.clear();for(const x of memory.values())URL.revokeObjectURL(x.url);memory.clear();memoryBytes=0;media.reset()}
function schedule(fn,low){return new Promise((resolve,reject)=>{const job={fn,resolve,reject};if(low)waiting.push(job);else waiting.unshift(job);pump()})}
function pump(){while(active<4&&waiting.length){const job=waiting.shift();active++;Promise.resolve().then(job.fn).then(job.resolve,job.reject).finally(()=>{active--;pump()})}}
export const artKey=(scope,path)=>`thumb256:v1:${scope}:${path}`;const keyFor=artKey;
export const playlistCoverKey=(scope,p)=>`playlist-cover:v2:${scope}:${JSON.stringify([p.id,p.updatedAt||0,p.poster||'',p.thumb||'',p.composite||'',p.art||'',p.coverRevision||0])}`;
export function memoryArt(scope,path,playlist=null){const k=playlist?playlistCoverKey(scope,playlist):keyFor(scope,path),x=memory.get(k);if(x){memory.delete(k);memory.set(k,x)}return x?.url||''}
function remember(key,blob){const old=memory.get(key);if(old)return old.url;const url=URL.createObjectURL(blob);memory.set(key,{url,size:blob.size});memoryBytes+=blob.size;while((memoryBytes>MEMORY_LIMIT||memory.size>256)&&memory.size>1){const [k,x]=memory.entries().next().value;memory.delete(k);memoryBytes-=x.size;URL.revokeObjectURL(x.url)}return url}
// The poster list exposes the selected uploaded image on supported Plex versions.
// Keep the original composite as a fallback; never change the server's artwork.
export async function fetchPlaylistCover(client,p,signal){
 const id=String(p.id);if(!/^\d+$/.test(id))throw Error('Invalid playlist ID');
 const seen=new Set();const compositePath=x=>/\/composite(?:\/|\?|$)|^\/:\/resources\//i.test(x);
 const tryPaths=async(paths)=>{for(const raw of paths){const path=coverPath(raw);if(!path||seen.has(path)||signal?.aborted)continue;seen.add(path);for(const direct of [false,true]){try{const opts={headers:{'X-Plex-Token':client.token},credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:signal?AbortSignal.any([signal,AbortSignal.timeout(7000)]):AbortSignal.timeout(7000)};const r=await client.fetchMedia(()=>direct?client.url(path):client.url('/photo/:/transcode',{url:path,width:256,height:256,minSize:1,upscale:0,format:'jpeg'}),opts);const blob=await media.boundedBlob(r,direct?5*1024*1024:MAX_IMAGE);if(blob.size&&blob.type.startsWith('image/'))return blob}catch(e){if(signal?.aborted)throw e}}}return null};
 // Explicit poster metadata is the cheapest authoritative route.
 const explicit=[p.poster,p.thumb].filter(x=>x&&!compositePath(x));let blob=await tryPaths(explicit);if(blob)return blob;
 // Some servers only advertise a composite in the playlist list.
 let selected=[];try{selected=await client.playlistPosters(id,signal)}catch(e){if(signal?.aborted)throw e}
 blob=await tryPaths(selected);if(blob)return blob;
 blob=await tryPaths([`/library/metadata/${id}/thumb`,p.composite,p.thumb,p.art,`/playlists/${id}/composite`]);if(blob)return blob;
 throw Error('Playlist cover unavailable');
}
// Prefetch uses the same persistent keys as on-demand artwork, but does not fill RAM.
export function artwork(client,scope,path,{prefetch=false,signal,playlist=null}={}){if(!scope||!path)return Promise.resolve(null);const key=playlist?playlistCoverKey(scope,playlist):keyFor(scope,path);if(!prefetch&&memory.has(key))return Promise.resolve({url:memoryArt(scope,path,playlist),saved:true});if(pending.has(key)){const run=epoch;return pending.get(key).then(x=>run!==epoch?null:x&&!prefetch?{...x,url:x.url||remember(key,x.blob)}:x)}if((failed.get(key)||0)>Date.now())return Promise.resolve(null);const run=epoch;const valid=()=>run===epoch&&!signal?.aborted;const task=(async()=>{if(!valid())return null;const hit=await db.get('artwork',key).catch(()=>null);if(!valid())return null;if(hit?.blob)return {blob:hit.blob,url:prefetch?'':remember(key,hit.blob),saved:true};if(playlist&&!navigator.onLine&&!prefetch){for(const path of [playlist.poster,playlist.thumb,playlist.composite,playlist.art].map(coverPath).filter(Boolean)){const old=await db.get('artwork',keyFor(scope,path)).catch(()=>null);if(valid()&&old?.blob)return {blob:old.blob,url:remember(key,old.blob),saved:false}}}if(!playlist&&!navigator.onLine&&!prefetch){const old=await db.get('artwork',`art:${scope}:${path}`).catch(()=>null);if(valid()&&old?.blob)return {blob:old.blob,url:remember(key,old.blob),saved:false}}return schedule(async()=>{if(!valid()||!navigator.onLine)return null;const blob=playlist?await fetchPlaylistCover(client,playlist,signal):await (async()=>{const response=await client.fetchMedia(()=>client.url('/photo/:/transcode',{url:path,width:256,height:256,minSize:1,upscale:0,format:'jpeg'}),{headers:{'X-Plex-Token':client.token},credentials:'omit',cache:'default',referrerPolicy:'no-referrer',signal:signal?AbortSignal.any([signal,AbortSignal.timeout(15000)]):AbortSignal.timeout(15000)});return media.boundedBlob(response,MAX_IMAGE)})();if(!blob.type.startsWith('image/')||!blob.size||!valid())return null;const saved=await media.put('artwork',key,blob,ART_LIMIT,valid,!prefetch).catch(()=>false);if(!valid())return null;return {blob,url:prefetch?'':remember(key,blob),saved}},prefetch)})().catch(e=>{if(valid()){failed.set(key,Date.now()+60000);if(failed.size>2000)failed.delete(failed.keys().next().value)}return null});pending.set(key,task);task.finally(()=>{if(pending.get(key)===task)pending.delete(key)}).catch(()=>{});return task}
export async function settleArtwork(){await media.settle()}
export async function artworkStats(){return media.stats('artwork')}
