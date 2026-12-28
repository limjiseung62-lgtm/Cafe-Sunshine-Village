import{A02_ZONES}from './villageZoneTextureStages.js';
import{iso,megaDimensions}from './megaSpace.js';
const textures=new Map();
const get=file=>{let im=textures.get(file);if(!im){im=new Image();im.decoding='async';im.onload=()=>document.dispatchEvent(new CustomEvent('mega-art-ready',{detail:{file:'assets/art/village-a02/'+file}}));im.src='assets/art/village-a02/'+file;textures.set(file,im);}return im.complete&&im.naturalWidth?im:null;};
export function paintA02ZoneTextures(c,p){const [w,h]=megaDimensions[p.level-1];if(p.level!==30||w!==64||h!==48){releaseA02();return false;}let count=0;c.save();c.globalCompositeOperation='multiply';c.globalAlpha=.64;for(const z of A02_ZONES){const im=get(z.file);if(!im)continue;const q=iso(z);c.drawImage(im,q.x-z.pivot[0],q.y-z.pivot[1]);count++;}c.restore();return count;}
export function releaseA02(){for(const im of textures.values())im.src='';textures.clear();}
export const a02Diagnostics=()=>({images:textures.size,decodedPixels:[...textures.values()].reduce((n,im)=>n+im.naturalWidth*im.naturalHeight,0),proposedItemsRendered:0,reason:'42 proposal positions default OFF; existing paid furniture is rendered by original path only'});
