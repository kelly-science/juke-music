const DB='juke-music-v1';
let dbPromise;
function open(){return dbPromise??=new Promise((resolve,reject)=>{const r=indexedDB.open(DB,2);let blocked=false;r.onblocked=()=>{blocked=true;dbPromise=null;reject(Error('Local database is blocked by another tab.'))};r.onupgradeneeded=()=>{for(const s of ['metadata','audio','artwork'])if(!r.result.objectStoreNames.contains(s))r.result.createObjectStore(s)};r.onsuccess=()=>{if(blocked){r.result.close();return}r.result.onversionchange=()=>{r.result.close();dbPromise=null};resolve(r.result)};r.onerror=()=>{if(!blocked)dbPromise=null;reject(r.error)}})}
async function op(store,mode,fn){const db=await open();return new Promise((resolve,reject)=>{const tx=db.transaction(store,mode);const req=fn(tx.objectStore(store));tx.oncomplete=()=>resolve(req?.result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)})}
export const get=(s,k)=>op(s,'readonly',o=>o.get(k));
export const put=(s,k,v)=>op(s,'readwrite',o=>o.put(v,k));
export const del=(s,k)=>op(s,'readwrite',o=>o.delete(k));
export const keys=s=>op(s,'readonly',o=>o.getAllKeys());
export const all=s=>op(s,'readonly',o=>o.getAll());
export async function clearPlex(){for(const s of ['metadata','artwork','audio'])await op(s,'readwrite',o=>o.clear())}
