import * as db from './storage.js';
import * as media from './media-cache.js';
const MAX=80*1048576;
export const key=(scope,t,quality)=>`queue:v1:${scope}:${t.id}:${quality}:${t.part||t.key||''}`;
export async function get(scope,t,quality){if(!scope)return null;return (await db.get('rollingAudio',key(scope,t,quality)).catch(()=>null))?.blob||null}
export async function download(client,t,quality,signal){const r=await client.fetchMedia(()=>client.stream(t,quality),{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:signal?AbortSignal.any([signal,AbortSignal.timeout(120000)]):AbortSignal.timeout(120000)});const blob=await media.boundedBlob(r,MAX);if(!blob.size||/^(text\/|application\/(json|xml))/i.test(blob.type))throw Error('Invalid audio response');return blob}
export async function fill(client,scope,t,quality,signal){const k=key(scope,t,quality);if(signal.aborted)return false;if(await get(scope,t,quality))return true;if(signal.aborted)return false;const blob=await download(client,t,quality,signal);return media.put('rollingAudio',k,blob,media.AUDIO_LIMIT,()=>!signal.aborted)}
