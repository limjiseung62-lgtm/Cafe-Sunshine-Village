import{providerForScope}from'https://school-quest-cplus.pages.dev/student-sdk/master-completion-01-candidate/common/src/provider-launch.mjs';
// @ts-nocheck
import { QB3_CONTINUITY_PIN, INSTALLED_CONTINUITY_PIN } from './commonContinuity.js';
import { isQB3Launch,mathProviderForScope,knownMathManifest } from '../qb3/bridge.mjs';
import { portalURL } from './sq-learning/portal-url.mjs';
import { decodeLaunch, validateLaunch } from './sq-learning/launch.mjs';
import { nativeChoices, checkResume, checkStart, sameChoices } from './sq-learning/cafe-policy.mjs';
import { loadReceiverCatalog } from './sq-learning/receiver-catalog.mjs?receiver=20261123-CPLUS-638-1';
import { loadCommonRuntime } from './commonBankLoader.js';
let launch = null, catalog = null, choices = null, nativeCatalog = null, unit = null, lease = false, releaseLease = null, lastError = '', preflight = null, lastProbe = 0, lastProbeState = '';
let historical = false;
// Fragment edits must revalidate. Page teardown uses v3's native checkpoint handlers.
addEventListener('hashchange', () => { if (launch || location.hash.startsWith('#sq'))
    location.reload(); });
const key = () => 'sq-cafe-launch/' + launch.launchId;
const continuous = () => launch?.subject === 'math' && (knownMathManifest(launch?.manifestSHA256) || launch?.manifestSHA256 === QB3_CONTINUITY_PIN || (globalThis.__QB3_MODE === 'all-grades-installed' && launch?.manifestSHA256 === INSTALLED_CONTINUITY_PIN));
const journal = () => { const raw = localStorage.getItem(key()); return raw ? JSON.parse(raw) : null; };
export function manualReturn() { if(parent!==window&&parent.location.origin===location.origin&&parent.location.hash.startsWith('#sq'))parent.location.replace(parent.location.pathname+parent.location.search);else location.replace(location.pathname + location.search); }
function banner(error = '') {
    let box = document.getElementById('sq-cafe-summary');
    if (!box) {
        box = document.createElement('aside');
        box.id = 'sq-cafe-summary';
        box.setAttribute('aria-label', 'School Quest 학습 설정');
        document.body.prepend(box);
    }
    box.replaceChildren();
    const title = document.createElement('strong'), p = document.createElement('p'), button = document.createElement('button'), back = document.createElement('a');
    title.textContent = error ? '학습 설정을 적용하지 않았어요' : 'School Quest × 내 카페 · 공통 문제은행';
    p.textContent = error || `${unit.grade}학년 · ${({ 'math': '수학', 'science': '과학', 'korean-literacy': '국어', 'social-studies': '사회' }[launch.subject])} · ${unit.semester}학기 · ${unit.title??unit.label} · ${launch.scopes[0].learningObjectiveIds.length}개 학습목표`;
    p.setAttribute('role', error ? 'alert' : 'status');
    button.textContent = '기존 수동 선택으로 돌아가기';
    button.onclick = manualReturn;
    back.textContent = '포털에서 학습 변경';
    back.href = portalURL();
    if(parent!==window)back.onclick=event=>{event.preventDefault();parent.postMessage({type:'sunshine-portal-return/1'},location.origin);};
    box.append(title, p, button, back);
    if (error)
        box.dataset.error = 'true';
    else
        delete box.dataset.error;
}
function reject(error) { lastError = error instanceof Error ? error.message : String(error); banner(lastError); throw Error(lastError); }
async function acquire() { if (!navigator.locks)
    throw Error('이 브라우저는 중복 실행 잠금을 지원하지 않아요. 수동 선택으로 이용해 주세요.'); await new Promise((resolve, reject) => { navigator.locks.request('sq-cafe-active/' + launch.launchId, { ifAvailable: true }, async (lock) => { if (!lock) {
    reject(Error('같은 링크가 다른 탭에서 실행 중이에요. 기존 탭으로 돌아가 주세요.'));
    return;
} lease = true; resolve(); await new Promise(r => releaseLease = r); lease = false; }).catch(reject); }); }
addEventListener('pagehide', () => { releaseLease?.(); releaseLease = null; lease = false; });
addEventListener('pageshow', event => { if (event.persisted && launch)
    void acquire().catch(reject); });
export async function attachExternal(c) {
    nativeCatalog = c;
    if (!location.hash.startsWith('#sq'))
        return;
    try {
        catalog = await loadReceiverCatalog(location);
        launch = decodeLaunch(location, catalog);
        if (!launch)
            return;
        if (launch.gameId !== 'cafe')
            throw Error('다른 게임용 학습 링크예요.');
        const version = await (await fetch('version.json', { cache: 'no-store' })).json();
        if (!['3.0.0-mega-rc.1', '3.1.0-renewal-rc.1', '3.1.0-renewal-rc.2', '3.2.0-growth-only-rc.1'].includes(version.version))
            throw Error('Cafe v3.0 실행 버전과 Pilot 기준 버전이 달라요.');
        const s = launch.scopes[0];
        const receiverProvider = providerForScope(catalog,launch.subject,s,launch.gameId);
        const installed48 = isQB3Launch() && launch.releaseRef === receiverProvider.releaseRef && launch.manifestSHA256 === receiverProvider.manifestSHA256;
        if(launch.subject==='math'&&s.grade===4&&launch.manifestSHA256!=='1e4acf80c8fb806b3b53339eca14252f4b6cace0c88c065d78e32b1545ce0f0e'&&!installed48)throw Error('이 카페의 수학 4학년은 새 운영팩의 승인된 학습목표 선택이 필요해요. 이전 목표를 임의로 바꾸지 않았어요.');
        unit = catalog.units.find(u => u.subject === launch.subject && u.sourceId === s.sourceId && u.id === s.unitId);
        choices = nativeChoices(launch, catalog);
        await acquire();
        const original = c.prepareResume.bind(c);
        c.prepareResume = value => { if (historical) {
            original(value);
            return;
        } if (externalStudyChangeRequested(value)) {
            original();
            c.setChoices(launch.subject, choices);
            return;
        } try {
            if (value && !value.learning?.session?.common)
                throw Error('공통 문제은행 연결 전의 저장은 외부 학습 설정으로 덮어쓸 수 없어요.');
            checkResume(launch, choices, value?.learning?.session?.common, journal());
            original(value);
            c.setChoices(launch.subject, choices);
        }
        catch (error) {
            reject(error);
        } };
        c.setChoices(launch.subject, choices);
        banner();
    }
    catch (error) {
        reject(error);
    }
}
export function applyExternalPicker(select) { if (!launch || lastError)
    return; nativeCatalog.setChoices(launch.subject, choices); select.value = nativeCatalog.subjects.find(s => s.subject === launch.subject).packId; select.dispatchEvent(new Event('change')); select.parentElement.querySelector('.cafe-study-picker')?.setAttribute('hidden', ''); select.hidden = true; const title = document.getElementById('study-title'); if (title)
    title.textContent = '포털에서 선택한 학습 · ' + (unit.title??unit.label); }
export async function preflightExternal(resume) {
    if (!launch)
        return;
    try {
        if (lastError)
            throw Error(lastError);
        validateLaunch(launch, catalog);
        if (!lease)
            throw Error('이 실행 링크의 탭 잠금이 해제됐어요. 새로고침 후 이어해 주세요.');
        checkStart(journal(), !!resume);
        checkResume(launch, choices, resume?.learning?.session?.common, journal());
        if (!preflight)
            preflight = (async () => { const loaded = await loadCommonRuntime(launch.subject, choices,{manifestSHA256:launch.manifestSHA256}); if (loaded.manifestSHA256 !== launch.manifestSHA256)
                throw Error('공급자 manifest가 일치하지 않아요.'); for (const c of choices) {
                const bank = loaded.runtime.createBank({ semesterKey: c.semesterKey, learningRecordId: 'SQ-CAFE-PREFLIGHT' }), scope = bank.defaultScope(c.unitId);
                for (const id of c.skillIds) {
                    const rows = typeof bank.getCandidateMetadata==='function'?bank.getCandidateMetadata({ ...scope, skillIds: [id], levels: c.levels }):bank.getCandidates({ ...scope, skillIds: [id], levels: c.levels });
                    if (!rows.length)
                        throw Error('선택한 학습목표에 공급 가능한 문항이 없어요.');
                }
            } })();
        await preflight;
        const select = document.getElementById('study-pack');
        if (select)
            applyExternalPicker(select);
    }
    catch (error) {
        reject(error);
    }
}
export async function runExternalStart(resuming, operation) { if (!launch)
    return operation(); try {
    return await navigator.locks.request('sq-cafe-start/' + launch.launchId, { ifAvailable: true }, async (lock) => { if (!lock)
        throw Error('게임을 시작하는 중이에요. 중복 실행하지 않았어요.'); checkStart(journal(), resuming); await operation(); });
}
catch (error) {
    reject(error);
} }
export function commitExternal(flow, game) { if (!launch)
    return; if (!flow)
    reject(Error('공통 문제은행 학습 세션이 생성되지 않았어요.')); const old = journal(); if (old?.recordId && old.recordId !== flow.learningRecordId)
    reject(Error('이 링크의 학습 기록이 변경됐어요.')); localStorage.setItem(key(), JSON.stringify({ status: game.status === 'CLOSED' && !continuous() ? 'completed' : 'started', recordId: flow.learningRecordId, gameSessionId: flow.gameSessionId, mode: game.mode, subject: launch.subject, manifestSHA256: launch.manifestSHA256, choices, startedAt: old?.startedAt ?? Date.now() })); }
export async function finalizeExternal(flow, game, flush) { if (!launch)
    return; if (!await flush())
    reject(Error('시작 상태를 저장하지 못했어요. 기존 저장을 보관하고 수동 선택으로 돌아가 주세요.')); commitExternal(flow, game); }
// Local, read-only QA metadata. No answer keys and no setters/control hooks are exposed.
export function observeExternalGame(game, flow) { if (!game)
    return; if (launch && flow && game.status === 'CLOSED' && !continuous()) {
    const j = journal();
    if (j && j.status !== 'completed')
        localStorage.setItem(key(), JSON.stringify({ ...j, status: 'completed' }));
} if (!new URLSearchParams(location.search).has('pilotQa') || (lastProbeState === game.status && performance.now() - lastProbe < 500))
    return; lastProbe = performance.now(); lastProbeState = game.status; let probe = document.getElementById('sq-cafe-qa'); if (!probe) {
    probe = document.createElement('pre');
    probe.id = 'sq-cafe-qa';
    probe.hidden = true;
    document.body.append(probe);
} const q = flow?.current ? flow.question() : null; probe.textContent = JSON.stringify({ mode: game.mode, status: game.status, money: game.money, stats: game.stats, stock: game.menus.map(m => ({ id: m.menuId, stock: m.stock, maxStock: m.maxStock })), workers: game.service?.workers, guests: game.guests.length, paidStaff: game.service?.paid, level: game.cafeLevel, subject: flow?.loaded.subject, choices: flow?.choices, recordId: flow?.learningRecordId, gameSessionId: flow?.gameSessionId, awards: flow?.awards, turn: flow?.turn, current: flow?.current ? { role: flow.current.delivery.role, questionId: q.questionId, metadata: q.metadata, answered: flow.answered } : null }); }
/** A new portal link may select a new study, but never another cafe. */
export function externalStudyChangeRequested(value) { if (launch && journal()?.recordId)
    return false; const old = value?.learning?.session?.common; return !!(launch && value && (!old || old.subject !== launch.subject || old.manifestSHA256 !== launch.manifestSHA256 || !sameChoices(old.choices, choices))); }
export async function loadHistoricalStudy(run,restoreSelection=null) { historical = true; try {
    nativeCatalog.prepareResume(run);
    return (await nativeCatalog.load(run.packId)).questions;
}
finally {
    historical = false;
    nativeCatalog.prepareResume();
    if(launch)nativeCatalog.setChoices(launch.subject, choices);
    else if(restoreSelection)nativeCatalog.setChoices(restoreSelection.subject,restoreSelection.choices);
} }
