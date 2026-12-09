import{deploymentLocalStorage as storage,deploymentPrefix}from'./deploymentStorage.js';
import{CommonCafeFlow}from'./commonCafeFlow.js';
import{loadCommonRuntime}from'./commonBankLoader.js';
import{canonical,setValues,chooseStudy}from'./study-choice.mjs';
const KEY='study-choice-archives-v1',copy=x=>structuredClone(x);
async function hash(text){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text)))].map(x=>x.toString(16).padStart(2,'0')).join('');}
function empty(){return{schema:'cafe-study-archives/1',entries:[]};}
export function rawCafeStudyArchive(){return storage.getItem(KEY);}
async function validateEntry(entry){
  if(!entry||typeof entry.raw!=='string'||entry.raw.length>4e6||entry.sha256!==await hash(entry.raw))throw Error('보관한 학습 원본 해시가 달라요.');
  const parsed=JSON.parse(entry.raw)?.body;
  if(!parsed||parsed.learningRecordId!==entry.id||!/^LR-[a-z0-9-]+$/i.test(entry.id))throw Error('보관한 학습 식별자가 달라요.');
  const loaded=await loadCommonRuntime(parsed.subject,parsed.choices,{manifestSHA256:parsed.manifestSHA256,checkpoint:parsed});
  const checkpoint=await loaded.module.decode(entry.raw),flow=new CommonCafeFlow(loaded,checkpoint.choices,checkpoint);
  await flow.restore(checkpoint);
  return{entry,checkpoint,loaded};
}
export async function decodeCafeStudyArchive(raw,{verifyNative=false}={}){
  if(raw===null||raw===undefined)return empty();
  if(typeof raw!=='string'||raw.length>24e6)throw Error('학습 보관본 크기를 확인해 주세요. 기존 기록은 유지돼요.');
  const value=JSON.parse(raw);
  if(value?.schema!=='cafe-study-archives/1'||!Array.isArray(value.entries)||value.entries.length>300||new Set(value.entries.map(e=>e.sha256)).size!==value.entries.length)throw Error('학습 보관본 목록이 달라요.');
  for(const entry of value.entries){
    if(typeof entry?.raw!=='string'||entry.raw.length>4e6||entry.sha256!==await hash(entry.raw)||JSON.parse(entry.raw)?.body?.learningRecordId!==entry.id)throw Error('학습 보관본의 원본 해시·식별자가 달라요.');
    if(verifyNative)await validateEntry(entry);
  }
  return value;
}
function identity(loaded,checkpoint){
  const flow=new CommonCafeFlow(loaded,checkpoint.choices,checkpoint);
  return canonical({subject:loaded.subject,manifestSHA256:loaded.manifestSHA256,scopes:checkpoint.choices.map(c=>{
    const scope=flow.selectedScope(c);return{sourceId:c.semesterKey,selectionMode:c.selectionMode??null,...scope,skillIds:setValues(scope.skillIds),levels:setValues(scope.levels)};
  }).sort((a,b)=>canonical(a).localeCompare(canonical(b)))});
}
export async function sameCafeStudy(checkpoint,setup){
  if(!checkpoint||!setup||checkpoint.subject!==setup.subject)return false;
  const units=xs=>xs.map(x=>x.semesterKey+':'+x.unitId).sort();
  if(canonical(units(checkpoint.choices))!==canonical(units(setup.choices)))return false;
  const loaded=await loadCommonRuntime(setup.subject,setup.choices);
  if(checkpoint.manifestSHA256!==loaded.manifestSHA256)return false;
  return identity(loaded,checkpoint)===identity(loaded,{choices:setup.choices});
}
export async function chooseArchivedCafeStudy(setup,legacyEntries=[]){
  const raw=rawCafeStudyArchive(),archive=await decodeCafeStudyArchive(raw),all=[...archive.entries];
  for(const row of legacyEntries){
    const body=JSON.parse(row.raw)?.body;
    if(body?.learningRecordId&&!all.some(e=>e.raw===row.raw))all.push({id:body.learningRecordId,raw:row.raw,sha256:await hash(row.raw)});
  }
  const latest=new Map();for(const entry of all)latest.set(entry.id,entry);
  const matches=[];
  for(const entry of latest.values()){
    const {checkpoint}=await validateEntry(entry);
    if(await sameCafeStudy(checkpoint,setup))matches.push({id:entry.id,checkpoint,raw:entry.raw,archiveRaw:raw,label:'보관한 학습 · '+entry.id.slice(-8),detail:checkpoint.current&&!checkpoint.current.answered?'이전에 풀던 미답 문제부터 이어가요.':'이전 풀이·오답노트를 이어가요.'});
  }
  const choice=await chooseStudy({records:matches,gameLabel:'다시, 햇살마을',scopeLabel:setup.choices.map(c=>c.unitLabel??c.unitId).join(' · ')});
  if(choice.kind==='fresh')return null;
  if(rawCafeStudyArchive()!==raw)throw Error('다른 창에서 보관한 기록이 바뀌었어요. 다시 선택해 주세요.');
  return copy(choice.record.checkpoint);
}
export async function prepareCafeArchive(checkpoint){
  const oldRaw=rawCafeStudyArchive(),value=await decodeCafeStudyArchive(oldRaw);
  if(checkpoint){
    const loaded=await loadCommonRuntime(checkpoint.subject,checkpoint.choices,{manifestSHA256:checkpoint.manifestSHA256,checkpoint});
    const raw=await loaded.module.encode(checkpoint),entry={id:checkpoint.learningRecordId,raw,sha256:await hash(raw)};
    await validateEntry(entry);
    if(!value.entries.some(e=>e.sha256===entry.sha256))value.entries.push(entry);
  }
  if(value.entries.length>300)throw Error('보관한 학습 기록이 많아요. 기존 기록을 유지했어요. JSON으로 먼저 백업해 주세요.');
  const nextRaw=JSON.stringify(value);
  if(new TextEncoder().encode(nextRaw).byteLength>24e6)throw Error('학습 보관 공간이 부족해요. 기록을 지우지 않고 현재 학습을 유지했어요.');
  return archiveCommit(oldRaw,nextRaw);
}
function archiveCommit(expected,written){
  return{async restore(operation){
    if(!navigator.locks)throw Error('안전한 기록 보존을 위해 최신 HTTPS 브라우저를 사용해 주세요.');
    return navigator.locks.request(deploymentPrefix()+'study-choice-archives',async()=>{
      if(rawCafeStudyArchive()!==expected)throw Error('다른 창에서 학습 보관본이 먼저 갱신됐어요. 기존 기록은 유지돼요.');
      try{
        storage.setItem(KEY,written);
        if(rawCafeStudyArchive()!==written)throw Error('학습 보관본 저장을 확인하지 못했어요.');
        const result=await operation();
        if(!result?.ok)throw Error(result?.message??'카페 기록 저장을 확인하지 못했어요.');
        return result;
      }catch(error){
        // Never roll game progress backwards here. The native repository owns its atomic write.
        if(rawCafeStudyArchive()===written){expected===null?storage.removeItem(KEY):storage.setItem(KEY,expected);}
        throw error;
      }
    });
  }};
}
export async function prepareCafeArchiveImport(incoming){
  if(incoming===null||incoming===undefined)return null;
  const candidate=await decodeCafeStudyArchive(incoming,{verifyNative:true}),expected=rawCafeStudyArchive(),existing=await decodeCafeStudyArchive(expected),merged=copy(existing);
  for(const entry of candidate.entries)if(!merged.entries.some(e=>e.sha256===entry.sha256))merged.entries.push(entry);
  if(merged.entries.length>300)throw Error('두 보관본을 합칠 저장 공간이 부족해요. 현재 기록을 지우지 않았어요.');
  const raw=JSON.stringify(merged);if(new TextEncoder().encode(raw).byteLength>24e6)throw Error('학습 보관본을 안전하게 저장할 공간이 부족해요.');
  return archiveCommit(expected,raw);
}
