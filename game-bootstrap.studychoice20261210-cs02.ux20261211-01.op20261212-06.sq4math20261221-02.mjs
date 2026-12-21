// Optional presentation starts independently; its failure cannot block native startup.
void import('./loading-help/native-entry.mjs').catch(()=>{});
import{assertOperatingBinding}from'./qb3/bridge.mjs';
if(!document.querySelector('link[rel=icon]')){const icon=document.createElement('link');icon.rel='icon';icon.href='data:,';document.head.append(icon)}
import{RELEASE,releaseEnvironment}from'./release-config.mjs';
const environment=releaseEnvironment(location.href);await assertOperatingBinding();globalThis.__QB3_MODE='all-grades-installed';
import{storageFailure}from'./storage-errors.mjs?v=20261119-3';
import{installStorage}from'./storage-init.mjs?v=20261119-3';import{recoverJournal}from'./transactions.mjs?v=20261119-3';
if(parent===window){location.replace(new URL('./study-choice-uxrelease20261212-06.sq4math20261221-02.html',import.meta.url));}else try{await installStorage();recoverJournal(localStorage);await globalThis.__SUNSHINE_STORAGE_FLUSH();await import('./game/v30CommonEntry.sq4math20261221-02.js?storageBuild=20261119-3');await import('./game/mobilePlay.mjs?v=20261119-3');await import('./src/rc2-bridge.mjs');await import('./native-backup-bridge.mjs?v=20261119-3')}catch(e){const p=document.createElement('p');p.textContent='테스트 카페를 안전하게 열지 못했어요. 기존 저장은 유지돼요. '+(['QuotaExceededError','SecurityError','NotAllowedError'].includes(e.name)||e.code?.startsWith?.('SUNSHINE_')?storageFailure(e).message:e.message);document.body.append(p)}

const releaseBanner=document.querySelector('.mega-candidate-banner');if(releaseBanner)releaseBanner.hidden=true;const sqUXCafeStyle=document.createElement('style');sqUXCafeStyle.textContent='.mega-diagnostics{display:none!important}';document.head.append(sqUXCafeStyle);

if(typeof document.getElementById('new-growth')?.onclick==='function')try{dispatchEvent(new CustomEvent('schoolquest:display-loading',{detail:{state:'ready',phase:'startup'}}))}catch{}
