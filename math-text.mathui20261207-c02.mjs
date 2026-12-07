// Exact pure text formatter reused from the installed common/question-renderer.mjs.
// The QBQuestion custom-element registration is deliberately not copied or executed here.
export const escapeText=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function mathText(text){return escapeText(text).replace(/(?<![\d/])(\d+)\/(\d+)(?![\d/])/g,(_,a,b)=>`<math aria-label="${b}분의 ${a}"><mfrac><mn>${a}</mn><mn>${b}</mn></mfrac></math>`);}
