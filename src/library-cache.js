import * as db from './storage.js';
export const LIBRARY_TTL=15*60*1000;
export const ART_LIMIT=150*1024*1024;
const MAX_IMAGE=5*1024*1024;
const pending=new Map();let active=0,waiting=[],epoch=0,writeChain=Promise.resolve();
export const fresh=entry=>!!entry?.at&&Date.now()-entry.at<LIBRARY_TTL;
export async function scopeFor(client){const data=new TextEncoder().encode(JSON.stringify([client.serverId,client.token]));const digest=await crypto.subtle.digest('SHA-256',data);return Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('')}
export function invalidateArtwork(){epoch++;pending.clear()}
function schedule(fn){return new Promise((resolve,reject)=>{waiting.push({fn,resolve,reject});pump()})}
function pump(){while(active<4&&waiting.length){const job=waiting.shift();active++;Promise.resolve().then(job.fn).then(job.resolve,job.reject).finally(()=>{active--;pump()})}}
// Artwork keys contain only an opaque account/server scope and Plex resource path.
// Never persist a token-bearing URL or an opaque cross-origin response.
export function artwork(client,scope,path){if(!scope||!path)return Promise.resolve(null);const key=`art:${scope}:${path}`;if(pending.has(key))return pending.get(key);const run=epoch;const task=schedule(async()=>{if(run!==epoch)return null;const hit=await db.get('artwork',key).catch(()=>null);if(hit?.blob){return hit.blob}const response=await fetch(client.url(path),{headers:{'X-Plex-Token':client.token},credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)});if(!response.ok)throw Error('Artwork unavailable');const blob=await response.blob();if(!blob.type.startsWith('image/')||blob.size>MAX_IMAGE||!blob.size)return null;if(run!==epoch)return null;const write=writeChain.then(async()=>{if(run!==epoch)return;await db.put('artwork',key,{key,blob,size:blob.size,at:Date.now()});const entries=await db.all('artwork');let total=entries.reduce((sum,x)=>sum+x.size,0);if(total>ART_LIMIT){entries.sort((a,b)=>a.at-b.at);for(const entry of entries){if(total<=ART_LIMIT)break;await db.del('artwork',entry.key);total-=entry.size}}});writeChain=write.catch(()=>{});await write.catch(()=>{});return run===epoch?blob:null});pending.set(key,task);task.finally(()=>{if(pending.get(key)===task)pending.delete(key)}).catch(()=>{});return task}
export async function settleArtwork(){await writeChain}
export async function artworkStats(){const entries=await db.all('artwork');return {count:entries.length,bytes:entries.reduce((n,x)=>n+x.size,0)}}
