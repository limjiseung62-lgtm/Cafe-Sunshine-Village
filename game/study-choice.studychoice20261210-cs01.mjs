// Game-owned UI only. Callers provide native, codec-validated record handles.
// This module never reads storage, creates a record, changes a game or awards a reward.
export class StudyChoiceCancelled extends Error {
  constructor(){super('학습 선택을 취소했어요. 게임과 기존 기록은 그대로예요.');this.name='StudyChoiceCancelled';}
}
export function canonical(value){
  if(value===null||typeof value!=='object')return JSON.stringify(value);
  if(Array.isArray(value))return '['+value.map(canonical).join(',')+']';
  return '{'+Object.keys(value).sort().filter(k=>value[k]!==undefined).map(k=>JSON.stringify(k)+':'+canonical(value[k])).join(',')+'}';
}
export function setValues(values){
  if(!Array.isArray(values)||new Set(values).size!==values.length)throw Error('학습 범위의 중복 항목을 확인해 주세요. 기록은 유지돼요.');
  return [...values].sort((a,b)=>String(a).localeCompare(String(b)));
}
// A whitelist per native adapter supplies the exact identity fields; no unit aliases.
export const sameIdentity=(a,b)=>canonical(a)===canonical(b);
let active=null;
function labelDate(value){
  const d=new Date(value);
  return Number.isFinite(d.getTime())?new Intl.DateTimeFormat('ko-KR',{dateStyle:'medium',timeStyle:'short'}).format(d):'저장된 학습';
}
function style(doc){
  if(doc.querySelector('link[data-sq-study-choice]'))return;
  const link=doc.createElement('link');link.rel='stylesheet';link.href=new URL('./study-choice.studychoice20261210-cs01.css',import.meta.url).href;link.dataset.sqStudyChoice='1';doc.head.append(link);
}
export async function chooseStudy({records,scopeLabel='',gameLabel='',sessionOnly=false,notice='',document:doc=globalThis.document}){
  if(!Array.isArray(records))throw Error('학습 기록 목록을 확인하지 못했어요.');
  if(records.length===0)return Object.freeze({kind:'fresh'});
  if(records.some(r=>!r||typeof r.id!=='string'||!r.id)||new Set(records.map(r=>r.id)).size!==records.length)throw Error('학습 기록 식별자가 달라 기존 기록을 유지했어요.');
  if(active)throw Error('열려 있는 학습 선택창을 먼저 확인해 주세요.');
  style(doc);
  const dialog=doc.createElement('dialog');dialog.className='sq-study-choice';dialog.setAttribute('aria-label','학습 이어하기 또는 새로 시작');
  const form=doc.createElement('div'),title=doc.createElement('h2'),description=doc.createElement('p'),scope=doc.createElement('p'),list=doc.createElement('fieldset'),legend=doc.createElement('legend'),note=doc.createElement('p'),actions=doc.createElement('div');
  title.textContent='이 범위의 학습 기록이 있어요';
  description.textContent=gameLabel?gameLabel+'에서 어떻게 학습할까요?':'어떻게 학습할까요?';
  scope.textContent=scopeLabel;scope.className='sq-study-choice-scope';
  legend.textContent='이어할 학습 기록';list.append(legend);
  records.forEach((record,index)=>{
    const row=doc.createElement('label'),radio=doc.createElement('input'),body=doc.createElement('span'),name=doc.createElement('strong'),detail=doc.createElement('small');
    radio.type='radio';radio.name='sq-study-record';radio.value=String(index);radio.checked=index===0;
    name.textContent=record.label||labelDate(record.updatedAt??record.createdAt);
    detail.textContent=record.detail||'미답 문제·오답노트·학습 이력을 이어가요.';
    body.append(name,detail);row.append(radio,body);list.append(row);
  });
  note.className='sq-study-choice-note';
  note.textContent=notice||(sessionOnly?'새 학습은 같은 게임 기록에서 별도 학습 세션으로 시작해요. 게임 진행과 이전 학습·오답 기록은 유지돼요.':'새 학습을 시작해도 게임 진행과 이전 학습·미답 문제·오답노트는 삭제하지 않아요.');
  actions.className='sq-study-choice-actions';
  const resume=doc.createElement('button'),fresh=doc.createElement('button'),cancel=doc.createElement('button');
  for(const b of [resume,fresh,cancel])b.type='button';
  resume.textContent='선택한 기록 이어하기';resume.className='sq-study-choice-primary';
  fresh.textContent='새 학습 시작';cancel.textContent='취소';
  actions.append(resume,fresh,cancel);form.append(title,description,scope,list,note,actions);dialog.append(form);doc.body.append(dialog);
  const previous=doc.activeElement;
  return await new Promise((resolve,reject)=>{
    let finished=false;
    const end=(value,error)=>{
      if(finished)return;finished=true;active=null;
      dialog.close();dialog.remove();if(previous?.isConnected)previous.focus({preventScroll:true});
      error?reject(error):resolve(Object.freeze(value));
    };
    active=dialog;
    resume.onclick=()=>{const index=Number(dialog.querySelector('input:checked')?.value);if(!Number.isInteger(index)||!records[index])return;end({kind:'resume',record:records[index]});};
    fresh.onclick=()=>{const index=Number(dialog.querySelector('input:checked')?.value);end({kind:'fresh',record:records[index]});};
    cancel.onclick=()=>end(null,new StudyChoiceCancelled());
    dialog.addEventListener('cancel',e=>{e.preventDefault();e.stopPropagation();end(null,new StudyChoiceCancelled());});
    dialog.addEventListener('keydown',e=>{if(e.key==='Escape')e.stopPropagation();});
    dialog.showModal();resume.focus();
  });
}
