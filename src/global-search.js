// Search the active library's cached metadata, never issue a request per keystroke.
const sortNames=new Intl.Collator(undefined,{numeric:true,sensitivity:'base'});
export const SEARCH_CATEGORIES=['Artists','Albums','Songs','Playlists'];
export function normalizeSearch(value){return String(value??'').normalize('NFKD').replace(/\p{M}/gu,'').toLocaleLowerCase().replace(/\s+/g,' ').trim()}
export function buildSearchIndex(tracks,playlists){
 const artists=new Map(),albums=new Map();
 const songs=tracks.map(t=>{const artist=String(t.artist||'Unknown Artist'),album=String(t.album||'Unknown Album');
  const ak=artist,bk=JSON.stringify([artist,album]);
  if(!artists.has(ak))artists.set(ak,{title:artist,track:t,count:0});artists.get(ak).count++;
  if(!albums.has(bk))albums.set(bk,{title:album,subtitle:artist,track:t,count:0});albums.get(bk).count++;
  return {title:t.title||'Unknown Song',subtitle:`${artist} · ${album}`,track:t,extra:t.genre||''};
 });
 const index={Artists:[...artists.values()].map(x=>({...x,subtitle:`${x.count} ${x.count===1?'song':'songs'}`})),Albums:[...albums.values()],Songs:songs,Playlists:playlists.map(p=>({title:p.title||'Untitled Playlist',subtitle:'Playlist',playlist:p}))};
 for(const category of SEARCH_CATEGORIES)index[category]=index[category].map(x=>({...x,name:normalizeSearch(x.title),text:normalizeSearch(category==='Artists'||category==='Playlists'?x.title:`${x.title} ${x.subtitle||''} ${x.extra||''}`)}));
 return index;
}
export function searchLibrary(index,query){const q=normalizeSearch(query),tokens=q.split(' ').filter(Boolean),result={};for(const category of SEARCH_CATEGORIES){result[category]=tokens.length?index[category].filter(x=>tokens.every(t=>x.text.includes(t))).map(x=>({x,rank:x.name===q?0:x.name.startsWith(q)?1:x.name.includes(q)?2:tokens.every(t=>x.name.includes(t))?3:4})).sort((a,b)=>a.rank-b.rank||sortNames.compare(a.x.name,b.x.name)).map(r=>r.x):[];}return result}
