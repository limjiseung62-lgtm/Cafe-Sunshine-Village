import { newTutorialPause, beginTutorialPause, endTutorialPause } from './tutorialPause.js';
import { confirmDurableUiSave } from './confirmDurableUiSave.js';
import { activeMini } from './miniGames.js';
import { liveManagementOpen } from './liveManagement.js';
let current, flush, lease=null, busy=false;
export const storyOverlayPaused=g=>!!g?.tutorialPause?.active?.reasons.includes('story-reading');
export function beginStoryOverlay(g,save){current=g;flush=save;lease=null;}
const clearUi=()=>!document.querySelector('dialog[open]')&&!liveManagementOpen&&document.getElementById('investment-panel')?.hidden!==false&&document.getElementById('problem-panel')?.hidden!==false;
export async function storyOverlayAction(g,save,action,token){
 if(!g||g.mode!=='CAFE_GROWTH'||g.status!=='RUNNING'||g.remainingSeconds<=0)return {ok:false,reason:'not-running'};
 if(action==='pause'){
  if(!clearUi()||activeMini(g)||g.tutorialPause?.active?.reasons.some(r=>r!=='story-reading'))return {ok:false,reason:'native-ui-busy'};
  if(lease&&lease!==token)return {ok:false,reason:'another-story'};
  const before=structuredClone(g.tutorialPause);g.tutorialPause??=newTutorialPause();
  if(!storyOverlayPaused(g)&&!beginTutorialPause(g.tutorialPause,'story-reading'))return {ok:false,reason:'pause-limit'};
  if(!await confirmDurableUiSave(save)){g.tutorialPause=before;if(storyOverlayPaused(g))lease=token;return {ok:false,reason:'save-failed',paused:storyOverlayPaused(g)};}
  lease=token;return {ok:true,paused:true};
 }
 if(action==='resume'){
  if(lease!==token)return {ok:false,reason:'wrong-story',paused:storyOverlayPaused(g)};
  const before=structuredClone(g.tutorialPause);endTutorialPause(g.tutorialPause,'story-reading');
  if(!await confirmDurableUiSave(save)){g.tutorialPause=before;return {ok:false,reason:'save-failed'};}
  lease=null;return {ok:true,paused:false};
 }
 return {ok:false,reason:'unknown-action'};
}
addEventListener('message',async e=>{
 const m=e.data;if(e.source!==parent||e.origin!==location.origin||m?.type!=='sunshine-story-pause/1'||typeof m.id!=='string'||m.id.length>80||typeof m.token!=='string'||m.token.length>80)return;
 if(busy){parent.postMessage({type:'sunshine-story-pause-result/1',id:m.id,ok:false,reason:'busy'},location.origin);return;}
 busy=true;let result;try{result=await storyOverlayAction(current,flush,m.action,m.token)}catch{result={ok:false,reason:'save-failed'}}finally{busy=false}
 parent.postMessage({type:'sunshine-story-pause-result/1',id:m.id,...result},location.origin);
});
