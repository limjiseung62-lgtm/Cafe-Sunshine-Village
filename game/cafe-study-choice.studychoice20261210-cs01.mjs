import{canonical,chooseStudy}from'./study-choice.mjs';
const copy=x=>structuredClone(x),fail=()=>{throw Error('보관한 학습 세션 연결이 달라요. 카페와 기존 기록은 유지돼요.');};
function capture(flow,row){
  return{...copy(row),current:flow.current?{...copy(flow.current),answered:!!flow.answered}:null,answered:!!flow.answered,pendingTwins:copy(flow.pendingTwins)};
}
function init(flow){
  if(flow.studySelections)return flow.studySelections;
  const id='STUDY-'+flow.learningRecordId;
  return flow.studySelections={schema:'cafe-study-selections/1',activeId:id,rows:[{
    id,label:'이전에 하던 학습',sessionIds:flow.sessions.map(s=>s.id),
    current:copy(flow.current),answered:!!flow.answered,pendingTwins:copy(flow.pendingTwins)
  }]};
}
export function snapshotCafeStudies(flow){
  const state=init(flow);
  return{...copy(state),rows:state.rows.map(r=>r.id===state.activeId?capture(flow,r):copy(r))};
}
export function ownsCafeStudySession(flow,id){
  return init(flow).rows.find(r=>r.id===flow.studySelections.activeId).sessionIds.includes(id);
}
export function registerCafeStudySession(flow,id){
  const row=init(flow).rows.find(r=>r.id===flow.studySelections.activeId);
  if(!row.sessionIds.includes(id))row.sessionIds.push(id);
}
export async function restoreCafeStudies(flow,state){
  if(state===undefined){init(flow);return;}
  if(!state||state.schema!=='cafe-study-selections/1'||!Array.isArray(state.rows)||!state.rows.length||state.rows.length>100||new Set(state.rows.map(r=>r.id)).size!==state.rows.length||!state.rows.some(r=>r.id===state.activeId))fail();
  const used=new Set(),sources=new Map();
  for(const[sourceId,s]of flow.sources)sources.set(sourceId,await flow.loaded.module.decode(await s.engine.serialize()));
  for(const row of state.rows){
    if(typeof row.id!=='string'||!row.id.startsWith('STUDY-')||typeof row.answered!=='boolean'||!Array.isArray(row.sessionIds)||!Array.isArray(row.pendingTwins))fail();
    for(const id of row.sessionIds){if(used.has(id)||!flow.sessions.some(s=>s.id===id))fail();used.add(id);}
    for(const pending of row.pendingTwins)if(!row.sessionIds.includes(pending.sessionId)||!flow.sessions.some(s=>s.id===pending.sessionId&&s.sourceId===pending.sourceId))fail();
    if(row.current){
      const current=row.current,raw=sources.get(current.sourceId),d=raw?.deliveries.find(d=>d.id===current.delivery?.id);
      if(!d||d.ownerId!==current.sessionId||d.role!==current.delivery.role||canonical(d.ref)!==canonical(current.delivery.questionRef)||!!d.answeredAttemptId!==row.answered)fail();
      // Review deliveries belong to their original challenge; normal questions to the selected session.
      if(!['challenge','review-challenge'].includes(d.role)&&(!row.sessionIds.includes(current.sessionId)||!flow.sessions.some(s=>s.id===current.sessionId&&s.sourceId===current.sourceId)))fail();
      flow.sources.get(current.sourceId).bank.getQuestion(d.ref);
    }
  }
  if(flow.sessions.some(s=>!used.has(s.id)))fail();
  const active=state.rows.find(r=>r.id===state.activeId);
  if(canonical(active.current)!==canonical(flow.current)||active.answered!==!!flow.answered||canonical(active.pendingTwins)!==canonical(flow.pendingTwins))fail();
  flow.studySelections=copy(state);
}
export async function chooseCafeStudy(flow){
  const state=snapshotCafeStudies(flow),rows=state.rows.filter(r=>r.current||r.sessionIds.length);
  if(!rows.length)return;
  const choice=await chooseStudy({gameLabel:'다시, 햇살마을',scopeLabel:flow.choices.map(c=>c.unitLabel??c.unitId).join(' · '),sessionOnly:true,records:rows.map(r=>({
    id:r.id,label:r.label??'저장된 학습 · '+r.id.slice(-8),
    detail:r.current&&!r.answered?'미답 문제부터 이어가요.':'이전 풀이·오답노트와 함께 이어가요.',row:r
  }))});
  if(flow.answering)throw Error('답안 저장이 끝난 뒤 학습을 선택해 주세요.');
  flow.studySelections=state;
  if(choice.kind==='resume'){
    const row=state.rows.find(r=>r.id===choice.record.id);
    if(!row)fail();
    state.activeId=row.id;flow.current=copy(row.current);flow.answered=row.answered;flow.pendingTwins=copy(row.pendingTwins);
  }else{
    if(state.rows.length>=100)throw Error('학습 세션이 많아요. 기존 기록을 보존하고 JSON으로 먼저 백업해 주세요.');
    const row={id:'STUDY-'+crypto.randomUUID(),label:'새로 시작한 학습 '+(state.rows.length+1),createdAt:new Date().toISOString(),sessionIds:[],current:null,answered:false,pendingTwins:[]};
    state.rows.push(row);state.activeId=row.id;flow.current=null;flow.answered=false;flow.pendingTwins=[];
  }
}
