import{paintA03Floor}from './villageA03.js';
import{paintA02ZoneTextures}from './villageZoneTexturesA02.js';
import { iso, megaDimensions } from './megaSpace.js';
import { megaZones } from './megaZones.js';
const palettes = {
 wood: { base:'#c6a077', line:'#a38362', border:'#f0ddb6', zones:['#c9aa7d','#8fa8a0','#d4b0a7','#9e788f','#9cab7c','#bb9271'] },
 brick:{base:'#bb967c',line:'#9c7961',border:'#ebd4b6',zones:['#c29b7e','#929d97','#cca9a0','#a47c8d','#9daa86','#bd8c72']},
 glass:{base:'#d2cfc0',line:'#b0b7ad',border:'#f4efdc',zones:['#d9cbb0','#91aaa3','#d6b9b2','#a798b8','#9eb59e','#c4baa1']},
 brand:{base:'#c8b88e',line:'#ab976c',border:'#f9e9bc',zones:['#d5bf90','#829c98','#cfa99b','#8c6884','#8da47c','#b38b68']}
};
/** Pure paint: no mutation, collision rectangles, seats, rewards or saved appearance changes. */
export function paintVillageFloor(c,p,appearance,zoneFinishes={}){
 const [w,h]=megaDimensions[p.level-1],a=palettes[appearance?.selected.floor]??palettes.wood;
 const poly=(pts,fill,stroke,width=1)=>{c.beginPath();pts.forEach((v,i)=>{let q=iso(v);i?c.lineTo(q.x,q.y):c.moveTo(q.x,q.y)});c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}};
 const box=(x,y,W,H,fill,line,width)=>poly([{x,y},{x:x+W,y},{x:x+W,y:y+H},{x,y:y+H}],fill,line,width);
 box(0,0,w,h,a.base);
 // Long staggered oak boards instead of a high-contrast checkerboard.
 for(let y=0;y<h;y++)for(let x=-(y%2)*2;x<w;x+=4){const X=Math.max(0,x),end=Math.min(w,x+4);if(end>X)box(X,y,end-X,1,(x+y)%3===0?'#ffffff0a':null,a.line,.45)}
 box(.18,.18,w-.36,h-.36,null,a.border,2);
 box(.5,.5,w-1,h-1,null,'#6c573d55',.8);
 for(const [i,z] of megaZones(p).entries()){
  const finish=zoneFinishes?.[z.id]??'A', colors={A:a.zones[i],B:['#ead29a','#a1c1b8','#e5bdba','#b7a1c7','#a6c597','#e3bb88'][i],C:['#bd956d','#6d908a','#b78e92','#765774','#7f9b73','#a47758'][i]};
  box(z.x,z.y,z.w,z.h,colors[finish]??colors.A,a.border,2);
  box(z.x+.25,z.y+.25,z.w-.5,z.h-.5,null,'#f9eccc88',.7);
  // Each zone has a quiet distinct finish; all routes remain walkable.
  c.save(); const garden=['garden','terrace'].includes(z.id), kitchen=['kitchen','bakery'].includes(z.id);
  if(garden){for(let y=z.y+.7;y<z.y+z.h-.4;y+=1.2)box(z.x+.4,y,z.w-.8,.025,'#4d70454d')}
  else if(kitchen){for(let y=z.y+1;y<z.y+z.h;y+=2)for(let x=z.x+1;x<z.x+z.w;x+=2)box(x-.12,y-.12,.24,.24,'#f4e5c252')}
  else {for(let x=z.x+1;x<z.x+z.w;x+=3)box(x,z.y+.4,.025,z.h-.8,'#fff1cd30')}
  c.restore();
 }
 if(!paintA03Floor(c,p,appearance))paintA02ZoneTextures(c,p);
 // Service work zones follow existing fixed fixtures, never introduce new obstacles.
 if(p.level<20){box(.18,.18,1.55,Math.min(4.7,h-.36),'#91a39a','#e7d7b6');if(p.level>=4&&!p.starterKitchenOnly){let x=(p.kitchenAnchorWidth??w)-5;box(x,.18,4,1.35,'#a3aaa0','#e7d7b6')}}
 box(0,h,w,.22,'#926c49');box(w,0,.22,h+.22,'#77563b');
}

export const validZoneFinishes=v=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.entries(v).length<=9&&Object.entries(v).every(([k,t])=>['main','kitchen','bakery','dessert','vip','garden','terrace','event'].includes(k)&&['A','B','C'].includes(t));
