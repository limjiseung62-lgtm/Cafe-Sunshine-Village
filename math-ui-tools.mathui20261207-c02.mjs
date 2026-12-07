export{needsAnswerResume}from'./simple-learning-view.mathui20261207-c02.mjs';
import{createChoiceOrderer}from'./simple-learning-view.mathui20261207-c02.mjs';
import{mathText}from'./math-text.mathui20261207-c02.mjs';
const order=createChoiceOrderer(),seen=new WeakMap();let active=null,styleLoaded=false;
function ensureStyle(){if(styleLoaded)return;const link=document.createElement('link');link.rel='stylesheet';link.href=new URL('./simple-learning-view.mathui20261207-c02.css',import.meta.url).href;document.head.append(link);styleLoaded=true;}
// Clone the view only. Original refs, assessments, choices, hashes and engine state remain untouched.
export function display(q,deliveryId,subject){if(subject!=='math'||!q?.render?.choices||!deliveryId)return q;if(typeof document!=='undefined')ensureStyle();return{...q,render:{...q.render,choices:order(deliveryId,q.render.choices)}};}
export function displayChoices(choices,deliveryId,subject){if(subject!=='math')return choices;if(typeof document!=='undefined')ensureStyle();return order(deliveryId,choices);}
// The original renderer still returns the original canonical choiceId. Short/multiple inputs keep Submit.
export function bindAuto(controller,submit,subject,onError=()=>{}){
 if(subject!=='math')return false;const root=controller?.element?.shadowRoot??controller?.shadowRoot;
 if(!root)return false;const inputs=[...root.querySelectorAll('input[type=radio]')];if(!inputs.length||inputs.some(x=>x.disabled)||root.querySelector('input[type=checkbox]'))return false;
 let busy=false;const unlock=()=>{inputs.forEach(x=>x.disabled=false);busy=false;};const onChange=()=>{if(busy)return;let response;try{response=typeof controller.response==='function'?controller.response():controller.response;}catch(e){onError(e);return;}if(typeof response!=='string'||!response)return;busy=true;inputs.forEach(x=>x.disabled=true);Promise.resolve().then(()=>submit(response)).then(result=>{const state=result?.result?.status??result?.status;if(result===null||state==='invalid'||String(state).toUpperCase()==='HELD'||state==='cancelled'||state==='error'){unlock();if(String(state).toUpperCase()==='HELD')onError(Error('학습 연결을 확인하지 못했어요. 기록을 유지하고 다시 시도해 주세요.'));}}).catch(e=>{unlock();onError(e);});};
 root.addEventListener('change',onChange);return()=>root.removeEventListener('change',onChange);
}
export function dismiss(owner){if(active?.owner===owner){active.dialog.close();active.dialog.remove();active=null;}}
// A native transaction may expose feedback before persist resolves. Only its successful return is usable.
export async function submitConfirmed(service,submit,response){const id=service.current?.id;const committed=await submit(response);return committed&&committed===service.feedback&&committed.delivery?.id===id&&['correct','incorrect'].includes(committed.result?.status)?committed:null;}
// Call only after the host's original atomic answer/game commit succeeds. No grading/reward API here.
export function feedback(result,{subject,delivery,owner,saved=false,pending=false,onContinue=()=>{},onCancel,continueLabel,twinAvailable=true}={}){
 if(subject!=='math')return null;
 if((!saved&&!pending)||!owner||!delivery?.id||!['correct','incorrect'].includes(result?.status))throw Error('수학 결과의 저장 상태를 확인해 주세요.');
 const key=delivery.id+(pending?':pending':':saved');let ids=seen.get(owner);if(!ids){ids=new Set();seen.set(owner,ids);}if(ids.has(key))return null;ids.add(key);if(ids.size>64)ids.delete(ids.values().next().value);
 if(active){active.dialog.close();active.dialog.remove();active=null;}ensureStyle();
 const make=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;},dialog=make('dialog'),heading=make('h2'),body=make('p',result.explanation??''),message=make('p'),error=make('p'),button=make('button');
 body.innerHTML=mathText(result.explanation??'');
 const registered=saved&&delivery.role==='instant-twin'&&result.status==='incorrect'&&result.noteAction==='needsReview'&&!!result.reviewEntryId;
 heading.textContent=result.status==='correct'?'정답!':registered?'오답노트 등록!':'다시 생각해 봐요';
 if(pending)message.textContent='해설을 확인하고 계속하기를 누르면 기록을 저장해요. 닫으면 기존 중단 정책이 적용돼요.';
 else if(registered)message.textContent='다른 문제를 풀어보세요!';
 else if(result.status==='incorrect'&&delivery.role==='base')message.textContent=twinAvailable?'같은 개념의 쌍둥이 문제로 이어가요.':'승인된 쌍둥이 문제가 부족해요. 기록을 유지하고 학습 범위를 확인해 주세요.';
 button.textContent=continueLabel??(result.status==='incorrect'&&delivery.role==='base'&&twinAvailable?'쌍둥이 문제 풀기':'계속하기');button.type='button';
 heading.id='sq-math-result-'+crypto.randomUUID();dialog.setAttribute('aria-labelledby',heading.id);dialog.className='simple-learning sl-feedback';dialog.dataset.kind=result.status==='correct'?'correct':registered?'review':'incorrect';error.setAttribute('role','alert');dialog.append(heading,body,message,error,button);document.body.append(dialog);active={owner,dialog};
 let busy=false;button.onclick=async()=>{if(busy)return;busy=true;button.disabled=true;try{await onContinue();if(active?.dialog===dialog)active=null;if(dialog.isConnected){dialog.close();dialog.remove();}}catch(e){error.textContent=e?.message??'기록을 확인해 주세요.';busy=false;button.disabled=false;button.focus();}};
 const cancel=async()=>{if(busy||!pending||typeof onCancel!=='function')return;busy=true;button.disabled=true;try{await onCancel();if(active?.dialog===dialog)active=null;if(dialog.isConnected){dialog.close();dialog.remove();}}catch(e){error.textContent=e?.message??'기록을 확인해 주세요.';busy=false;button.disabled=false;}};
 if(pending&&typeof onCancel==='function'){const back=make('button','닫고 게임으로');back.type='button';back.onclick=cancel;dialog.append(back);}
 dialog.addEventListener('cancel',e=>{e.preventDefault();void cancel();});dialog.showModal();button.focus();return dialog;
}
