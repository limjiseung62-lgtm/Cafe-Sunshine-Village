/** Presentation acknowledgement only; reuses the existing native save and durable storage barrier. */
export async function confirmDurableUiSave(flush){try{const result=await flush();if(!(typeof result==='boolean'?result:result?.ok===true))return false;const durable=await globalThis.__SUNSHINE_STORAGE_FLUSH?.();return durable!==false&&durable?.ok!==false}catch{return false}}
