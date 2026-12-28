import{A02_ZONES}from './villageZoneTextureStages.js';
import{iso,megaDimensions}from './megaSpace.js';
import{validAppearance}from './renewalAppearanceState.js';
import{releaseA02}from './villageZoneTexturesA02.js';
const images=new Map(),base='assets/art/village-a03/';
export function eligibleA03(p,appearance){return p?.level===30&&megaDimensions[p.level-1]?.[0]===64&&megaDimensions[p.level-1]?.[1]===48&&validAppearance(appearance)&&['wall','window','floor'].every(slot=>appearance.selected[slot]==='brand');}
function image(file){let im=images.get(file);if(!im){im=new Image();im.decoding='async';im.onload=()=>document.dispatchEvent(new CustomEvent('mega-art-ready',{detail:{file:base+file}}));im.src=base+file;images.set(file,im);}return im.complete&&im.naturalWidth?im:null;}
export function paintA03Floor(c,p,appearance){if(!eligibleA03(p,appearance)){releaseA03();return false;}releaseA02();c.save();c.globalCompositeOperation='source-over';for(const z of A02_ZONES){const im=image(z.file);if(!im)continue;c.globalAlpha=z.id==='main'?.42:z.id==='garden'?.74:.58;const q=iso(z);c.drawImage(im,q.x-z.pivot[0],q.y-z.pivot[1]);}c.restore();return true;}
export function paintA03Ivy(c,p,appearance){if(!eligibleA03(p,appearance))return false;const im=image('ivy.webp');if(!im)return false;c.save();c.globalAlpha=.94;for(const side of [-1,1])for(let i=0;i<(side===1?8:6);i++){c.save();c.transform(side,.5,0,1,side*192*i,96*i-104);c.drawImage(im,0,0,192,42);c.restore();}c.restore();return true;}
export function releaseA03(){for(const im of images.values())im.src='';images.clear();}
export const a03Diagnostics=()=>({images:images.size,decodedPixels:[...images.values()].reduce((n,im)=>n+im.naturalWidth*im.naturalHeight,0),freeItemsAdded:0,eligibility:'valid owned L30 brand wall/window/floor only',layers:['non-colliding-zone-floor-finishes','back-wall-ivy-before-actors']});
