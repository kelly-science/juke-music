// Deterministic, small-image palette extraction. No DOM, network, or dependencies.
const linear=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4};
const luminance=c=>.2126*linear(c[0])+.7152*linear(c[1])+.0722*linear(c[2]);
export const contrastRatio=(a,b)=>{const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
export const mixRGB=(a,b,w)=>a.map((v,i)=>Math.round(v*(1-w)+b[i]*w));
export function ensureContrast(color,backgrounds,target,goal){
  const passes=c=>backgrounds.every(b=>contrastRatio(c,b)>=target);
  if(passes(color))return color;
  if(!passes(goal))return goal;
  let lo=0,hi=1;for(let i=0;i<10;i++){const mid=(lo+hi)/2;if(passes(mixRGB(color,goal,mid)))hi=mid;else lo=mid}
  const result=mixRGB(color,goal,hi);return passes(result)?result:goal;
}
function lab(c){
  const [r,g,b]=c.map(linear);
  const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);
  return [.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s];
}
const dist=(a,b)=>(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2;
const chroma=c=>Math.hypot(c[1],c[2]);
// Only discard a narrow, nearly uniform black/white frame if a sharp transition
// occurs on the next full ring. Ambiguous or colored borders remain eligible.
function frameInset(pixels,w,h){
  const ring=d=>{const a=[];for(let y=d;y<h-d;y++)for(let x=d;x<w-d;x++)if(x===d||y===d||x===w-d-1||y===h-d-1)a.push(pixels[y*w+x]);return a};
  const first=ring(0).filter(Boolean);if(first.length<2*(w+h-2)*.95)return 0;
  const mean=[0,1,2].map(j=>first.reduce((s,p)=>s+p.rgb[j],0)/first.length);
  if(Math.max(...mean)-Math.min(...mean)>12||!(Math.max(...mean)<45||Math.min(...mean)>218))return 0;
  const same=p=>p&&Math.max(...p.rgb.map((v,j)=>Math.abs(v-mean[j])))<=18;
  const limit=Math.floor(Math.min(w,h)*.10);
  for(let d=0;d<=limit;d++){
    const r=ring(d),fraction=r.filter(same).length/r.length;
    if(fraction>=.94)continue;
    return d>0&&fraction<=.30?d:0;
  }
  return 0;
}
// Aggregate nearby perceptual colors first, then merge neighboring bins into
// representative clusters. Work is bounded by the 48x48 input and 32 clusters.
function clusters(samples){
  const bins=new Map();let total=0;
  for(const {p,weight} of samples){const k=p.lab.map(v=>Math.round(v/.035)).join(',');let b=bins.get(k);if(!b){b={weight:0,lab:[0,0,0],rgb:[0,0,0]};bins.set(k,b)}b.weight+=weight;total+=weight;for(let j=0;j<3;j++){b.lab[j]+=p.lab[j]*weight;b.rgb[j]+=p.rgb[j]*weight}}
  let rest=[...bins.values()].map(b=>({weight:b.weight,lab:b.lab.map(v=>v/b.weight),rgb:b.rgb.map(v=>v/b.weight)})).sort((a,b)=>b.weight-a.weight),out=[];
  while(rest.length&&out.length<32){const seed=rest[0],group=[],next=[];for(const b of rest)(dist(b.lab,seed.lab)<=.075**2?group:next).push(b);const weight=group.reduce((s,b)=>s+b.weight,0),avg=k=>[0,1,2].map(j=>group.reduce((s,b)=>s+b[k][j]*b.weight,0)/weight);out.push({weight,share:weight/total,lab:avg('lab'),rgb:avg('rgb').map(Math.round)});rest=next}
  return out.sort((a,b)=>b.weight-a.weight);
}
export function paletteFromPixels(data,w,h){
  if(!w||!h||data.length!==w*h*4)return null;
  const pixels=Array.from({length:w*h},(_,i)=>{const a=data[i*4+3]/255;if(a<.5)return null;const rgb=[data[i*4],data[i*4+1],data[i*4+2]];return {rgb,lab:lab(rgb),a}});
  const inset=frameInset(pixels,w,h),band=Math.max(1,Math.round(Math.min(w-2*inset,h-2*inset)*.18));const whole=[],edge=[];
  for(let y=inset;y<h-inset;y++)for(let x=inset;x<w-inset;x++){
    const p=pixels[y*w+x];if(!p)continue;whole.push({p,weight:p.a});
    const d=Math.min(x-inset,y-inset,w-inset-1-x,h-inset-1-y);
    if(d<band)edge.push({p,weight:p.a*(1+.75*(1-d/band))});
  }
  const all=clusters(whole);if(!all.length)return null;
  const perimeter=clusters(edge),dominant=all[0];
  const background=perimeter[0]||dominant;
  const chromaticDistance=c=>Math.hypot(c.lab[1]-background.lab[1],c.lab[2]-background.lab[2]);
  // An accent should be visibly different from the glass tint, not merely
  // the largest hue in the image. Coverage prevents tiny logos winning.
  // Allow smaller coherent regions (>= 3.5%); prioritize hue/chroma separation.
  const distinct=all.filter(c=>c.share>=.035&&chroma(c.lab)>=.055&&chromaticDistance(c)>=.055&&dist(c.lab,background.lab)>=.085**2);
  const score=c=>Math.sqrt(c.share)*(0.45+Math.min(.30,chroma(c.lab))*3)*(0.40+Math.min(.35,chromaticDistance(c))*4);
  distinct.sort((a,b)=>score(b)-score(a));
  const colorful=all.filter(c=>c.share>=.055&&chroma(c.lab)>=.045);
  colorful.sort((a,b)=>score(b)-score(a));
  // Truly monochromatic artwork stays faithful to its own palette. A
  // luminance-distinct neutral is useful when no chromatic accent exists.
  const tonal=all.filter(c=>c.share>=.08&&Math.abs(c.lab[0]-background.lab[0])>=.20).sort((a,b)=>b.share-a.share);
  return {accent:(distinct[0]||colorful[0]||tonal[0]||dominant).rgb,glass:background.rgb};
}
