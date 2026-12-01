export const numericTokenPattern=/(?<![\p{L}\p{N}])\d+(?:[,\.]\d+)*(?:\s*\/\s*\d+)?(?:\s*(?:cm[²³]?|mm[²³]?|km[²³]?|m[²³]?|㎠|㎤|mL|kg|g|L|개|명|원|초|분|시간|배|도|%|°))(?![A-Za-z])|(?<![\p{L}\p{N}])\d+(?:[,\.]\d+)+(?![\p{L}\p{N}])/gu;
// Presentation only: retain the exact source text and all original math/SVG nodes.
export function enhanceReadability(root){if(!root)return;const doc=root.ownerDocument,w=doc.createTreeWalker(root,NodeFilter.SHOW_TEXT),nodes=[];while(w.nextNode())if(!w.currentNode.parentElement.closest('svg,math,.qb-number-unit,script,style'))nodes.push(w.currentNode);for(const t of nodes){const text=t.nodeValue,matches=[...text.matchAll(numericTokenPattern)];if(!matches.length)continue;const f=doc.createDocumentFragment();let at=0;for(const m of matches){f.append(doc.createTextNode(text.slice(at,m.index)));const s=doc.createElement('span');s.className='qb-number-unit';s.textContent=m[0];f.append(s);at=m.index+m[0].length}f.append(doc.createTextNode(text.slice(at)));t.replaceWith(f)}for(const table of root.querySelectorAll('table')){if(table.parentElement.classList.contains('qb-table-scroll'))continue;const wrap=doc.createElement('div');wrap.className='qb-table-scroll';wrap.tabIndex=0;wrap.setAttribute('role','region');wrap.setAttribute('aria-label','표가 넓으면 좌우로 이동해 보세요');table.before(wrap);wrap.append(table)}}
export function showDisplayHeld(panel, row, reason) {
  panel.dataset.internalDisplay='held';
  panel.dataset.internalDisplayQuestionId=row.questionId;
  panel.dataset.internalDisplayReason=String(reason);
  panel.querySelectorAll(':scope > h2,:scope > .question-diagram,:scope > .choices,:scope > .internal-qb-question,:scope > .feedback,:scope > .internal-display-held,#return-cafe').forEach(n=>n.remove());
  const alert=panel.ownerDocument.createElement('section');
  alert.className='internal-display-held';alert.setAttribute('role','alert');
  const title=panel.ownerDocument.createElement('h2');title.textContent='문제 그림을 확인하고 있어요';
  const message=panel.ownerDocument.createElement('p');message.textContent='이 문제의 그림을 안전하게 표시할 수 없어 잠시 멈췄어요. 기존 기록은 유지돼요. 선생님께 알려 주세요. [DISPLAY_HELD]';
  const back=panel.ownerDocument.createElement('button');back.id='internal-held-return';back.className='primary';back.textContent='카페로 돌아가기';
  back.onclick=()=>{const close=panel.querySelector('#close-problem');if(close)close.click();else panel.hidden=true;};
  alert.append(title,message,back);panel.append(alert);
}
if(typeof document!=='undefined'){const l=document.createElement('link');l.rel='stylesheet';l.href=new URL('./internal-readability.css',import.meta.url).href;document.head.append(l)}
