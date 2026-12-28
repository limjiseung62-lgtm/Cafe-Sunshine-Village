import{paintA03Ivy}from './villageA03.js';
import{A01_STAGES}from './villageLayerStages.js';
import{megaDimensions,iso,megaEntrances,toTile}from './megaSpace.js';
let current=null,street=null,failedKey=null;const base='assets/art/village-a01/';
export const a01Metrics={requests:0,evictions:0};
const complete=im=>im?.complete&&im.naturalWidth>0;
function image(name){const im=new Image();im.decoding='async';im.onerror=()=>{im._a01Failed=true;document.dispatchEvent(new CustomEvent('mega-art-ready',{detail:{file:base+name}}));};im.onload=()=>document.dispatchEvent(new CustomEvent('mega-art-ready',{detail:{file:base+name}}));im.src=base+name;a01Metrics.requests++;return im;}
function config(p,appearance){const stage=A01_STAGES.find(s=>s.L===p.level),dimensions=megaDimensions[p.level-1],v=appearance?.selected;if(!stage||!v||stage.w!==dimensions[0]||stage.h!==dimensions[1]||!['wood','glass','brand'].includes(v.window)||v.wall!==v.window)return null;const kind=v.window==='wood'?'wood':'arch';return{key:p.level+'/'+kind,stage,kind};}
export function a01Candidate(p,appearance){const c=config(p,appearance);return!!c&&failedKey!==c.key;}
export function a01Layers(p,appearance){const c=config(p,appearance);if(!c){releaseA01(false);return null;}if(failedKey===c.key)return null;if(current?.key!==c.key){if(current){for(const im of Object.values(current.images))im.src='';a01Metrics.evictions++;}failedKey=null;const images=Object.fromEntries(['streetView','ground','front',c.kind].map(k=>[k,image('L'+p.level+'-'+k+'.webp')]));current={...c,images};}street??=image('street.webp');if(street._a01Failed||Object.values(current.images).some(im=>im._a01Failed)){failedKey=c.key;releaseA01(false);return null;}if(!complete(street)||!Object.values(current.images).every(complete))return null;return current;}

export function paintA01Street(c,W,H){if(!complete(street))return;const scale=Math.max(W/street.naturalWidth,H/street.naturalHeight),w=street.naturalWidth*scale,h=street.naturalHeight*scale;c.drawImage(street,(W-w)/2,(H-h)/2,w,h);}
function layer(c,set,key){const b=set.stage.bounds;const im=set.images[key];c.drawImage(im,b.x,b.y,b.w,b.h);}
export function paintA01Back(c,set,p=null,appearance=null){layer(c,set,'streetView');layer(c,set,set.kind);paintA03Ivy(c,p,appearance);}
export function maskA01Floor(c,set){c.save();c.globalCompositeOperation='destination-in';layer(c,set,'ground');c.restore();}
export function paintA01Front(c,set,p){const b=set.stage.bounds;c.save();c.beginPath();c.rect(b.x,b.y,b.w,b.h);for(const port of megaEntrances(p)){const q=iso(toTile(port.inside));c.moveTo(q.x+42,q.y);c.arc(q.x,q.y,42,0,Math.PI*2);}c.clip('evenodd');layer(c,set,'front');c.restore();}
export function releaseA01(resetFailure=true){if(resetFailure)failedKey=null;if(current)for(const im of Object.values(current.images))im.src='';current=null;if(street)street.src='';street=null;}
export function a01Diagnostics(){return{stage:current?.stage.L??null,kind:current?.kind??null,stageBundles:current?1:0,limit:1,images:(current?Object.values(current.images).length:0)+(street?1:0),decodedPixels:(current?Object.values(current.images):[]).reduce((n,im)=>n+im.naturalWidth*im.naturalHeight,0)+(street?.naturalWidth??0)*(street?.naturalHeight??0),...a01Metrics};}
