// Presentation only. The host's original engine owns grading, twins, durable saving and rewards.
import{mathText}from'./math-text.mathui20261207-c02.mjs';
function seededRandom(deliveryId){let n=2166136261;for(const c of 'sq-math-choice-order-v1:'+deliveryId)n=Math.imul(n^c.codePointAt(0),16777619)>>>0;n||=2654435769;return()=>{n^=n<<13;n^=n>>>17;n^=n<<5;return(n>>>0)/4294967296;};}
export function createChoiceOrderer(randomForDelivery=seededRandom){
 const cache=new Map();
 return(deliveryId,choices)=>{
  if(cache.has(deliveryId))return cache.get(deliveryId).map(x=>({...x}));
  if(!Array.isArray(choices)||new Set(choices.map(x=>x.id)).size!==choices.length)throw Error('INVALID_CHOICE_IDS');
  const out=choices.map(x=>({...x})),random=randomForDelivery(deliveryId);
  for(let i=out.length-1;i>0;i--){const value=random();if(!(value>=0&&value<1))throw Error('INVALID_RANDOM');const j=Math.floor(value*(i+1));[out[i],out[j]]=[out[j],out[i]];}
  cache.set(deliveryId,out);if(cache.size>64)cache.delete(cache.keys().next().value);
  return out.map(x=>({...x}));
 };
}
export function needsAnswerResume(row){if(row?.activeScope?.subject!=='math'||!row.current||row.answered!==true)return false;const accepted=row.acceptedResults?.find(a=>a.deliveryId===row.current.id);return accepted?.status==='incorrect'||(['challenge','review-challenge'].includes(row.current.role)&&accepted?.status==='correct');}
export function mountSimpleLearningView(root,ports,{order=createChoiceOrderer(),closeLabel='게임으로 돌아가기'}={}){
 const doc=root.ownerDocument;let current=null,busy=false,disposed=false,continuation=null,started=0;
 const el=(tag,text)=>{const e=doc.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
 root.replaceChildren();root.classList.add('simple-learning');
 const top=el('header'),title=el('strong','문제 풀기'),close=el('button',closeLabel);close.type='button';top.append(title,close);
 const status=el('p','문제를 준비하고 있어요.');status.className='sl-status';status.setAttribute('role','status');
 const question=el('h2'),figure=el('div'),choices=el('div'),tools=el('details'),summary=el('summary','학습 범위·기록');
 figure.className='sl-figure';choices.className='sl-choices';tools.append(summary);ports.mountTools?.(tools);
 const dialog=el('dialog'),feedback=el('h2'),explanation=el('p'),notice=el('p'),action=el('button');feedback.id='sl-feedback-'+crypto.randomUUID();dialog.setAttribute('aria-labelledby',feedback.id);dialog.className='sl-feedback';notice.setAttribute('role','alert');action.type='button';dialog.append(feedback,explanation,notice,action);root.append(top,status,question,figure,choices,tools,dialog);
 const setBusy=v=>{busy=v;root.setAttribute('aria-busy',String(v));close.disabled=v;action.disabled=v;choices.querySelectorAll('button').forEach(x=>x.disabled=v||current?.answered===true);if(!v&&dialog.open)action.focus();};
 function fail(e){const text=e?.message||'연결을 확인해 주세요. 기존 기록은 유지돼요.';status.textContent=text;if(dialog.open)notice.textContent=text;}
 async function run(fn){if(busy||disposed)return;setBusy(true);try{return await fn();}catch(e){if(!disposed)fail(e);}finally{if(!disposed)setBusy(false);}}
 function hideFeedback(){continuation=null;if(dialog.open)dialog.close();}
 function showFeedback(heading,body,label,fn,kind){feedback.textContent=heading;explanation.innerHTML=mathText(body??'');notice.textContent='';action.textContent=label;dialog.dataset.kind=kind;continuation=fn;if(!dialog.open)dialog.showModal();action.focus();}
 function renderSVG(svg){if(!svg){figure.replaceChildren();return;}if(typeof svg!=='string'||svg.length>60000)throw Error('문제 도형의 형식을 확인해 주세요.');if(/<(?:script|foreignObject|image)\b|\son\w+\s*=|(?:href|src)\s*=|@import|url\((?!#)/i.test(svg))throw Error('문제 도형을 안전하게 표시하지 못했어요.');const markup=/\bxmlns\s*=/.test(svg)?svg:svg.replace('<svg','<svg xmlns="http://www.w3.org/2000/svg"');const parsed=new DOMParser().parseFromString(markup,'image/svg+xml');if(parsed.documentElement.nodeName!=='svg'||parsed.documentElement.namespaceURI!=='http://www.w3.org/2000/svg'||parsed.querySelector('parsererror,script,foreignObject,iframe')||[...parsed.querySelectorAll('*')].some(e=>[...e.attributes].some(a=>/^on/i.test(a.name)||/href|src/i.test(a.name))))throw Error('문제 도형을 안전하게 표시하지 못했어요.');figure.replaceChildren(doc.importNode(parsed.documentElement,true));}
 function show(value){
  if(disposed)return;
  if(value?.status==='completed'){current=null;question.textContent='정해진 복습을 마쳤어요.';status.textContent='학습 기록에서 복습 결과를 확인할 수 있어요.';figure.replaceChildren();choices.replaceChildren();return;}
  if(value?.status!=='question'){status.textContent=value?.capacityStatus==='CAPACITY-LIMITED'?'준비된 다른 문제가 부족해요. 학습 범위를 확인해 주세요.':'문제를 준비하지 못했어요. 기존 기록은 유지돼요.';return;}
  const render=value.question?.render??value.delivery?.render;if(!render||!value.delivery?.id)throw Error('문제 표시 정보를 확인해 주세요.');
  renderSVG(render.svg);current=value;started=performance.now();title.textContent=['instant-twin','twin'].includes(value.delivery.role)?'쌍둥이 문제':'문제 풀기';question.innerHTML=mathText(render.text);choices.replaceChildren();
  for(const [i,c]of order(value.delivery.id,render.choices).entries()){
   const b=el('button'),number=el('span',String(i+1)),text=el('span');text.innerHTML=mathText((c.text??c.label??'')+(c.unit?' '+c.unit:''));b.type='button';b.dataset.choice=c.id;b.disabled=value.answered===true;b.append(number,text);b.onclick=()=>run(()=>answer(c.id));choices.append(b);
  }
  status.textContent=value.redisplay?'풀던 문제를 이어서 풀어요.':'보기를 골라 주세요.';
  if(value.answered&&value.acceptedResult){if(value.acceptedResult.persisted!==true)throw Error('저장한 답의 검증 상태를 확인해 주세요.');renderFeedback(value.delivery,value.acceptedResult);}
 }
 async function advance(method){hideFeedback();const next=await ports[method]();if(!disposed)show(next);}
 async function answer(response){
  if(!current||current.answered)return;const delivery=current.delivery;
  // This port must resolve only after the host's existing atomic save has succeeded.
  const result=await ports.submit({deliveryId:delivery.id,response,seconds:Math.max(0,(performance.now()-started)/1000)});
  if(disposed)return;
  if(result?.persisted!==true||!['correct','incorrect'].includes(result?.status)){fail(Error(result?.reason??'답을 저장하지 못했어요. 다시 확인해 주세요.'));return;}
  renderFeedback(delivery,result);
 }
 function renderFeedback(delivery,result){
  current.answered=true;choices.querySelectorAll('button').forEach(b=>b.disabled=true);
  const next=async method=>{await ports.finishFeedback?.(delivery,result);await advance(method);};
  const review=['challenge','review-challenge'].includes(delivery.role);
  if(review&&typeof ports.nextReview!=='function')throw Error('기존 독립 복습 연결을 확인해 주세요.');
  if(result.status==='correct')showFeedback('정답!',result.explanation,review?'복습 이어가기':'다음 문제',()=>next(review?'nextReview':'next'),'correct');
  else if(review)showFeedback('다시 살펴봐요',result.explanation,'복습 목록으로',async()=>{await ports.finishFeedback?.(delivery,result);if(typeof ports.reviewList!=='function')throw Error('기존 복습 목록 연결을 확인해 주세요.');await ports.reviewList();hideFeedback();},'incorrect');
  else if(delivery.role==='base')showFeedback('다시 생각해 봐요',result.explanation,'쌍둥이 문제 풀기',()=>next('retry'),'incorrect');
  else if(result.noteAction==='needsReview'&&result.reviewEntryId&&result.persisted===true)showFeedback('오답노트 등록!',`${result.explanation??''}\n\n다른 문제를 풀어보세요!`,'다른 문제 풀기',()=>next('next'),'review');
  else showFeedback('다시 살펴봐요',result.explanation,'다음 문제',()=>next('next'),'incorrect');
 }
 action.onclick=()=>run(async()=>{const fn=continuation;if(fn)await fn();});dialog.addEventListener('cancel',e=>e.preventDefault());
 close.onclick=()=>run(async()=>{await ports.close?.();hideFeedback();});
 return Object.freeze({start:()=>run(async()=>show(await ports.first())),show,dispose(){disposed=true;hideFeedback();root.replaceChildren();}});
}
