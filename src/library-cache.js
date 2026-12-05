import * as db from './storage.js';
import * as media from './media-cache.js';
export const LIBRARY_TTL=15*60*1000;
export const ART_LIMIT=media.ART_LIMIT;
const MAX_IMAGE=5*1048576, MEMORY_LIMIT=48*1048576;
const pending=new Map(), memory=new Map(), failed=new Map();let memoryBytes=0,active=0,waiting=[],epoch=0;
export const fresh=entry=>!!entry?.at&&Date.now()-entry.at<LIBRARY_TTL;
export async function scopeFor(client){const data=new TextEncoder().encode(JSON.stringify([client.serverId,client.token]));const digest=await crypto.subtle.digest('SHA-256',data);return Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('')}
export function invalidateArtwork(){epoch++;pending.clear();failed.clear();for(const x of memory.values())URL.revokeObjectURL(x.url);memory.clear();memoryBytes=0;media.reset()}
function schedule(fn,low){return new Promise((resolve,reject)=>{const job={fn,resolve,reject};if(low)waiting.push(job);else waiting.unshift(job);pump()})}
function pump(){while(active<4&&waiting.length){const job=waiting.shift();active++;Promise.resolve().then(job.fn).then(job.resolve,job.reject).finally(()=>{active--;pump()})}}
const keyFor=(scope,path)=>`art:${scope}:${path}`;
export function memoryArt(scope,path){const k=keyFor(scope,path),x=memory.get(k);if(x){memory.delete(k);memory.set(k,x)}return x?.url||''}
function remember(key,blob){const old=memory.get(key);if(old)return old.url;const url=URL.createObjectURL(blob);memory.set(key,{url,size:blob.size});memoryBytes+=blob.size;while(memoryBytes>MEMORY_LIMIT&&memory.size>1){const [k,x]=memory.entries().next().value;memory.delete(k);memoryBytes-=x.size;URL.revokeObjectURL(x.url)}return url}
// Prefetch uses the same persistent keys as on-demand artwork, but does not fill RAM.
export function artwork(client,scope,path,{prefetch=false,signal}={}){if(!scope||!path)return Promise.resolve(null);const key=keyFor(scope,path);if(!prefetch&&memory.has(key))return Promise.resolve({url:memoryArt(scope,path),saved:true});if(pending.has(key)){const run=epoch;return pending.get(key).then(x=>run!==epoch?null:x&&!prefetch?{...x,url:x.url||remember(key,x.blob)}:x)}if((failed.get(key)||0)>Date.now())return Promise.resolve(null);const run=epoch;const valid=()=>run===epoch&&!signal?.aborted;const task=(async()=>{if(!valid())return null;const hit=await db.get('artwork',key).catch(()=>null);if(!valid())return null;if(hit?.blob)return {blob:hit.blob,url:prefetch?'':remember(key,hit.blob),saved:true};return schedule(async()=>{if(!valid()||!navigator.onLine)return null;const response=await fetch(client.url(path),{headers:{'X-Plex-Token':client.token},credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:signal?AbortSignal.any([signal,AbortSignal.timeout(15000)]):AbortSignal.timeout(15000)});const blob=await media.boundedBlob(response,MAX_IMAGE);if(!blob.type.startsWith('image/')||!blob.size||!valid())return null;const saved=await media.put('artwork',key,blob,ART_LIMIT,valid,!prefetch).catch(()=>false);if(!valid())return null;return {blob,url:prefetch?'':remember(key,blob),saved}},prefetch)})().catch(e=>{if(valid()){failed.set(key,Date.now()+60000);if(failed.size>2000)failed.delete(failed.keys().next().value)}return null});pending.set(key,task);task.finally(()=>{if(pending.get(key)===task)pending.delete(key)}).catch(()=>{});return task}
export async function settleArtwork(){await media.settle()}
export async function artworkStats(){return media.stats('artwork')}
