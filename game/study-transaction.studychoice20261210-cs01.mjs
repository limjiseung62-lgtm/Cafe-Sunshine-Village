// Stages native codec writes. No save format, revision, grading or reward logic here.
// Existing readers see the same storage API; publication is all-or-rollback.
export function stageStudyStorage(raw){
  const expected=new Map(),writes=new Map();let live=false,closed=false;
  const read=k=>{k=String(k);if(live)return raw.getItem(k);if(writes.has(k))return writes.get(k);if(!expected.has(k))expected.set(k,raw.getItem(k));return expected.get(k);};
  const port={
    getItem:read,
    setItem(k,v){if(closed)throw Error('종료된 학습 선택이에요.');k=String(k);v=String(v);if(live)return raw.setItem(k,v);read(k);writes.set(k,v);},
    removeItem(k){if(closed)throw Error('종료된 학습 선택이에요.');k=String(k);if(live)return raw.removeItem(k);read(k);writes.set(k,null);},
    key:i=>raw.key(i),
    get length(){return raw.length;}
  };
  async function commit(lockName){
    if(closed||live)throw Error('학습 선택을 중복 저장하지 않았어요.');
    if(!globalThis.navigator?.locks)throw Error('기록을 안전하게 보존할 수 있는 최신 HTTPS 브라우저를 사용해 주세요.');
    return navigator.locks.request(lockName,()=>{
      for(const[k,v]of expected)if(raw.getItem(k)!==v)throw Error('다른 창에서 학습 기록이 바뀌었어요. 기존 기록은 그대로예요. 다시 선택해 주세요.');
      const applied=[];
      try{
        for(const[k,v]of writes){
          const before=raw.getItem(k);
          v===null?raw.removeItem(k):raw.setItem(k,v);applied.push([k,before,v]);
          if(raw.getItem(k)!==v)throw Error('학습 기록 저장을 확인하지 못했어요.');
        }
        live=true;expected.clear();writes.clear();return port;
      }catch(error){
        let rollbackFailed=false;
        for(const[k,before,written]of applied.reverse()){
          try{
            if(raw.getItem(k)!==written)throw Error('기록 동시 변경');
            before===null?raw.removeItem(k):raw.setItem(k,before);
          }catch{rollbackFailed=true;}
        }
        closed=true;
        if(rollbackFailed)throw Error('학습 선택 저장을 중단했어요. 기존 기록의 이전 백업은 보존돼요. JSON 파일을 보관하고 저장 공간을 확인해 주세요.',{cause:error});
        throw error;
      }
    });
  }
  return {port,commit,cancel(){if(!live)closed=true;},expect(k,v){if(read(k)!==v)throw Error('선택한 학습 기록이 바뀌었어요. 기존 기록을 유지했어요.');}};
}
