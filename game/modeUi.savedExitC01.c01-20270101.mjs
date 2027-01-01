import{sameCafeStudy,chooseArchivedCafeStudy}from'./cafe-study-archive.mjs';
import{commonRecordEntries}from'./commonBackup.js';
import{storageFailure}from'../storage-errors.mjs?v=20261119-3';
import { sameContinuousStudy, isContinuousCheckpoint } from './commonContinuity.js';
import { externalStudyChangeRequested, loadHistoricalStudy } from './externalLaunch.js';
import { prepareGrowthStudySwitch } from './growthStudySwitch.js';
import { mountRecoveryStart, mountBackupControls, mountPlayingBackup, mountEndBackup } from './backupRecoveryUi.js';
import { applyExternalPicker, preflightExternal, runExternalStart } from './externalLaunch.js';
import { modernCityNavigation } from './growthNavigationPolicy.js';
import { mountLiveManagement } from './liveManagementUi.js';
import { commonTransactionOpen } from './commonLearningTransaction.js';
import { mountCafeStudyPicker } from './cafeStudyPicker.js';
import { megaSetupActions } from './megaEditor.js';
import { goalsHtml } from './progressiveGoals.js';
import { openProgressiveHub } from './progressiveHub.js';
import { alignMissionBusiness, unlocked, featureLevels } from './progressiveFeatures.js';
import { openProgressiveBusiness } from './progressiveEconomy.js';
import { createProgressiveGrowthSave } from './growthSave.js';
import { v26Deployment } from './progressiveFeatures.js';
import { organizeGrowthMenu } from './studentNavigation.js';
import { openManagementHub } from './managementHub.js';
import { chooseManagementStrategy } from './managementUi.js';
import { managementFor } from './managementState.js';
import { deploymentLocalStorage } from './deploymentStorage.js';
import { openCafePicker } from './cafePicker.js';
import { cafeNames } from './cafePortfolio.js';
import { openVillage } from './villageUi.js';
import { openLayoutEditor } from './layoutEditor.js';
import { rosterFor, syncRosterSave } from './staffRecruitment.js';
import { openCrewDialog } from './recruitUi.js';
import { ensureGrowthWriteLock, releaseGrowthWriteLock, supportsGrowthLock } from './growthWriteLock.js';
import { chooseLongMission, prepareLongState } from './longGrowthUi.js';
import { growthRuntime } from './growthRuntime.js';
import { createGrowthSave } from './growthSave.js';
import { GrowthSessionController } from './growthSession.js';
import { LocalSaveRepository, BrowserGrowthRepository, CandidateSaveRepository, growthStorageKey } from './saveRepository.js?storageBuild=20261119-3';
import { policyFor } from './sessionModes.js';
import { questionCatalog } from './questionPack.js';
import { escapeText } from './questionRenderer.js';
const e = (id) => document.getElementById(id);
const study = () => '<div id="study-content" class="study-content"><span>학습 내용</span><strong id="study-title">문제를 준비하고 있어요…</strong><select id="study-pack" aria-label="학습 내용" hidden></select></div><p id="pack-error" class="save-error" aria-live="polite"></p><button type="button" id="pack-retry" class="text-button pack-retry" hidden>다시 시도</button>';
export function browserSaveRepository() { try {
    if (location.pathname.includes('/v20-preview/'))
        return new CandidateSaveRepository(new BrowserGrowthRepository(deploymentLocalStorage, growthStorageKey + '.v20-local'), new CandidateSaveRepository(new LocalSaveRepository(deploymentLocalStorage, growthStorageKey + '.v19c-local'), new LocalSaveRepository(deploymentLocalStorage)));
    if (location.pathname.includes('/v19c-preview/'))
        return new CandidateSaveRepository(new BrowserGrowthRepository(deploymentLocalStorage, growthStorageKey + '.v19c-local'), new CandidateSaveRepository(new LocalSaveRepository(deploymentLocalStorage, growthStorageKey + '.v19b-local'), new CandidateSaveRepository(new LocalSaveRepository(deploymentLocalStorage, growthStorageKey + '.v19a-local'), new LocalSaveRepository(deploymentLocalStorage))));
    if (location.pathname.includes('/v19b-preview/'))
        return new CandidateSaveRepository(new BrowserGrowthRepository(deploymentLocalStorage, growthStorageKey + '.v19b-local'), new CandidateSaveRepository(new LocalSaveRepository(deploymentLocalStorage, growthStorageKey + '.v19a-local'), new LocalSaveRepository(deploymentLocalStorage)));
    if (location.pathname.includes('/v19a-preview/'))
        return new CandidateSaveRepository(new BrowserGrowthRepository(deploymentLocalStorage, growthStorageKey + '.v19a-local'), new LocalSaveRepository(deploymentLocalStorage));
    return new BrowserGrowthRepository(deploymentLocalStorage);
}
catch {
    return new LocalSaveRepository(null);
} }
export class ModeFlow {
    start;
    current;
    repository;
    augmentResults;
    beforeStart;
    endView;
    pendingMission = null;
    growthPackChoice;
    freshGrowth = false;
    pool;
    controller = null;
    savedUntil = 0;
    endedGame = null;
    busy = false;
    loadFailed = false;
    view = 0;
    constructor(start, current, repository = browserSaveRepository(), augmentResults = () => { }, beforeStart = async () => { }, endView = () => { }, savedExit = null) {
        this.start = start;
        this.current = current;
        this.repository = repository;
        this.augmentResults = augmentResults;
        this.beforeStart = beforeStart;
        this.endView = endView;
        this.savedExit = savedExit;
        this.showModes();
        addEventListener('beforeunload', event => { const game = this.current(); if (game?.status === 'RUNNING' && game.policy.protectActiveExit && document.body.dataset.classroomActive !== 'true') {
            event.preventDefault();
            event.returnValue = '';
        }
        else
            this.flush(); });
        addEventListener('pagehide', () => this.flush());
        addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden')
            this.flush(); });
    }
    setRepository(repo) { if (this.current()?.status === 'RUNNING')
        throw Error('Cannot change repository during a session'); this.repository = repo; this.showModes(); }
    card() { return document.querySelector('.welcome-card'); }
    showModes() { releaseGrowthWriteLock(); this.controller = null; this.endedGame = null; this.growthSetup(); }
    villageSetup() { if (modernCityNavigation()) {
        this.growthSetup(true);
        return;
    } if (v26Deployment()) {
        this.controller = null;
        this.endedGame = null;
        const read = this.repository.read();
        if (read.status === 'ready' && unlocked(read.save, 'village'))
            void openVillage(this.repository, () => this.growthSetup(true), () => this.growthSetup(true));
        else
            this.growthSetup();
        return;
    } this.controller = null; this.endedGame = null; void openVillage(this.repository, () => { const r = this.repository.read(); const fresh = !(r.status === 'ready' && r.save.campaign?.run && !r.save.campaign.run.closed); if (fresh)
        void openCafePicker(this.repository, () => this.growthSetup(true), () => this.villageSetup());
    else
        this.growthSetup(false); }, () => this.showModes()); }
    back() { const back = e('mode-back'); if (back) {
        back.hidden = true;
        back.onclick = () => this.showModes();
    } }
    controls(disabled) { this.card().querySelectorAll('[data-start]').forEach(b => b.disabled = disabled); }
    async populatePacks(retry = false) { const view = this.view; this.loadFailed = false; this.controls(true); e('pack-error').textContent = ''; e('pack-retry').hidden = true; try {
        if (retry)
            questionCatalog.reset();
        const growth = !!this.card().querySelector('#continue-growth,#new-growth,#reset-growth');
        const resumeRead = this.repository.read();
        questionCatalog.prepareResume(growth && !this.freshGrowth && resumeRead.status === 'ready' ? resumeRead.save.campaign?.run : undefined);
        const available = await questionCatalog.selectable(growth || v26Deployment() ? 'growth' : undefined), savedChoice = this.repository.read(), resumePack = growth && !this.freshGrowth && savedChoice.status === 'ready' ? savedChoice.save.campaign?.run?.packId : undefined;
        const list = available.filter(p => !document.querySelector('meta[name="cafe-deployment"]')?.getAttribute('content')?.startsWith('v30e-') || p.subject !== '국어' || p.approvedCommonSupply === true || p.packId === resumePack);
        if (view !== this.view)
            return;
        const select = e('study-pack');
        select.innerHTML = list.map(p => '<option value="' + escapeText(p.packId) + '">' + escapeText(p.title) + '</option>').join('');
        if (growth && list.some(p => p.packId === this.growthPackChoice))
            select.value = this.growthPackChoice;
        select.hidden = list.length === 1;
        const progress = document.getElementById('study-progress');
        if (progress) {
            const update = () => { if (growth) {
                this.growthPackChoice = select.value;
                const chosen = list.find(p => p.packId === select.value);
                e('study-title').textContent = chosen?.selectionLabel ?? chosen?.title ?? '학습 내용을 골라요';
            } const saved = this.repository.read(); const record = saved.status === 'ready' ? saved.save.campaign?.studies[select.value] : undefined; progress.textContent = record ? '이 학습 기록: 풀이 ' + record.attempted + ' · 정답 ' + record.correct + ' · 복습 성공 ' + record.reviewCorrect + ' · 다음 준비 수준 ' + record.level : '팩별 풀이 기록은 영업을 시작하면 함께 저장돼요.'; };
            select.onchange = update;
            update();
        }
        if (!growth)
            e('study-title').textContent = list.length === 1 ? (list[0].selectionLabel ?? list[0].title) : '오늘 배울 내용을 골라요';
        if (document.querySelector('meta[name="cafe-deployment"]')?.getAttribute('content')?.startsWith('v30e-'))
            mountCafeStudyPicker(select, list);
        applyExternalPicker(select);
        this.controls(false);
    }
    catch {
        if (view !== this.view)
            return;
        e('study-title').textContent = '학습 내용을 확인해 주세요.';
        this.packError();
    } if (view === this.view)
        e('pack-retry').onclick = () => { void this.populatePacks(true); }; }
    packError(error) { this.loadFailed = true; this.controls(true); const message = error instanceof Error ? error.message : ''; e('pack-error').textContent = /STORAGE_/.test(message)?message:/직원|손님|카페 상태|학습 기록 복원|공통 학습 백업/.test(message) ? '이어하기 정보를 복원하지 못했어요. 카페를 초기화하지 말고 JSON 백업을 보관해 주세요. · ' + message : '문제를 불러오지 못했어요. 기존 저장은 유지돼요. 연결을 확인하고 다시 시도해 주세요.'; e('pack-retry').hidden = false; }
    async problems(resume,preserveSelection=false) { await preflightExternal(resume); questionCatalog.prepareResume(preserveSelection?undefined:resume); const id = e('study-pack').value; if (!id || !(await questionCatalog.selectable(this.card().querySelector('#continue-growth,#new-growth,#reset-growth') || v26Deployment() ? 'growth' : undefined)).some(p => p.packId === id))
        throw Error('inactive pack'); return (await questionCatalog.load(id)).questions; }
    async begin(factory, pool, view, resuming = false) { return runExternalStart(resuming, async () => { if (!resuming)
        await this.beforeStart(); if (view !== this.view)
        return; await this.start(factory(), pool); }); }
    growthSetup(fresh = false) { if (v26Deployment()) {
        this.progressiveGrowthSetup(fresh);
        return;
    } this.freshGrowth = fresh; this.view++; this.busy = false; const loaded = this.repository.read(), ready = loaded.status === 'ready'; this.card().innerHTML = '<button id="mode-back" class="text-button">내 카페 시작 화면</button><h2>내 카페 키우기</h2><p>카페는 그대로, 오늘 공부할 내용은 매 영업마다 골라요.</p><p>' + policyFor('CAFE_GROWTH').sessionSeconds / 60 + '분 영업 · 이 브라우저에 저장돼요.</p>' + study() + '<p id="study-progress" class="hint" role="status"></p>' + (ready ? '<div class="save-preview">내 카페 ' + loaded.save.cafeLevel + '단계 · ' + loaded.save.money.toLocaleString() + '원<br>푼 문제 ' + loaded.save.cumulativeQuestionsAttempted + '개 · 영업 ' + loaded.save.completedSessions + '회</div><button id="continue-growth" class="primary" data-start disabled>15분 영업 시작</button><button id="reset-growth" class="text-button" data-start disabled>새로 시작</button>' : loaded.status === 'empty' ? '<button id="new-growth" class="primary" data-start disabled>새 카페 시작</button>' : '<p class="save-error">' + escapeText(loaded.message) + '</p><button id="reset-growth" class="primary" data-start disabled>새 카페 시작</button>'); this.back(); if (ready && loaded.save.portfolio) {
        const picker = document.createElement('button');
        picker.id = 'choose-operating-cafe';
        picker.className = 'secondary';
        picker.textContent = cafeNames[loaded.save.portfolio.activeCafeId] + ' · 운영 카페 바꾸기';
        picker.disabled = !!loaded.save.campaign?.run && !loaded.save.campaign.run.closed;
        picker.onclick = () => { void openCafePicker(this.repository, () => this.growthSetup(true), () => this.villageSetup()); };
        this.card().append(picker);
    } const town = document.createElement('button'); town.id = 'return-village'; town.className = 'secondary'; town.textContent = ready && loaded.save.campaign?.run && !loaded.save.campaign.run.closed ? '영업 종료 후 마을로 돌아갈 수 있어요' : '마을로 돌아가기'; town.disabled = ready && !!loaded.save.campaign?.run && !loaded.save.campaign.run.closed; town.onclick = () => this.villageSetup(); this.card().append(town); this.backupControls(); const crew = document.createElement('button'); crew.className = 'secondary'; crew.id = 'manage-crew'; crew.textContent = '직원 구인·근무 편성'; crew.onclick = () => { void openCrewDialog(this.repository, ready ? loaded.save : createGrowthSave(), () => this.growthSetup(fresh)); }; this.card().append(crew); const layout = document.createElement('button'); layout.id = 'decorate-cafe'; layout.className = 'secondary'; layout.textContent = '카페 꾸미기'; layout.onclick = () => { void openLayoutEditor(this.repository, ready ? loaded.save : createGrowthSave(), () => this.growthSetup(fresh)); }; this.card().append(layout); const hub = document.createElement('button'); hub.className = 'secondary'; hub.id = 'manage-hub'; hub.textContent = '경영실 · 리뷰·연구·교육·앨범'; hub.disabled = ready && !!loaded.save.campaign?.run && !loaded.save.campaign.run.closed; hub.onclick = () => { void openManagementHub(this.repository, ready ? loaded.save : createGrowthSave(), () => this.growthSetup(fresh)); }; this.card().append(hub); if (ready && loaded.save.campaign?.history?.length) {
        const details = document.createElement('details');
        const summary = document.createElement('summary');
        summary.textContent = '최근 영업 기록';
        details.append(summary);
        for (const h of loaded.save.campaign.history.slice(-5).reverse()) {
            const row = document.createElement('p');
            row.textContent = (h.cafeId ? cafeNames[h.cafeId] + ' · ' : '이전 영업 · ') + new Date(h.endedAt).toLocaleDateString('ko-KR') + ' · 카페 ' + h.levelBefore + ' → ' + h.levelAfter + '단계 · 매출 ' + h.revenue.toLocaleString() + '원';
            details.append(row);
        }
        this.card().append(details);
    } if (ready && loaded.save.campaign?.run?.closed && fresh) {
        const last = document.createElement('button');
        last.id = 'last-growth-result';
        last.className = 'secondary';
        last.textContent = '지난 영업 결과 다시 보기';
        last.onclick = () => this.growthSetup(false);
        this.card().append(last);
    } if (ready && loaded.save.campaign?.run && !fresh) {
        const next = document.createElement('button');
        next.id = 'next-growth';
        next.className = 'secondary';
        next.textContent = '새 15분 영업 · 학습 내용 선택';
        next.onclick = () => this.growthSetup(true);
        this.card().append(next);
        next.hidden = !loaded.save.campaign.run.closed;
    } void this.populatePacks(); if (ready && loaded.save.campaign?.run && !fresh) {
        const select = e('study-pack');
        const resume = loaded.save.campaign.run;
        void this.populatePacks().then(() => { select.value = resume.packId; select.dispatchEvent(new Event('change')); select.disabled = false; e('study-title').textContent = '이전 영업 복구 · 문제팩 변경은 다음 영업에서'; });
        e('continue-growth').textContent = resume.closed ? '지난 영업 결과 보기' : '중단한 15분 이어하기 · 종료 시각 유지';
    } if (ready)
        e('continue-growth').onclick = () => { void this.launchGrowth(loaded.save); }; e('new-growth')?.addEventListener('click', () => { void this.launchGrowth(createGrowthSave()); }); if (ready && loaded.save.portfolio) {
        const reset = e('reset-growth');
        reset.hidden = true;
    } e('reset-growth')?.addEventListener('click', () => this.confirm('지금까지 키운 카페가 초기화됩니다. 정말 새로 시작할까요?', () => { void this.launchGrowth(createGrowthSave(), true); })); organizeGrowthMenu(this.card(), tab => { void openManagementHub(this.repository, ready ? loaded.save : createGrowthSave(), () => this.growthSetup(fresh), tab); }, ready && !!loaded.save.campaign?.run && !loaded.save.campaign.run.closed); }
    progressiveGrowthSetup(fresh = false) {
        this.pendingMission = null;
        this.view++;
        this.busy = false;
        const read = this.repository.read();
        if (read.status !== 'ready' && read.status !== 'empty') {
            this.card().innerHTML = '<h2>기존 카페를 보호하고 있어요</h2><p>' + escapeText(read.message) + '</p>';
            mountRecoveryStart(this.card(), this.repository, () => this.growthSetup());
            return;
        }
        const ready = read.status === 'ready', save = ready ? read.save : createProgressiveGrowthSave();
        this.freshGrowth = fresh || !save.campaign?.run || !!save.campaign.run.closed;
        if (save.campaign?.run?.closed && isContinuousCheckpoint(save.campaign.run.learning.session.common))
            this.growthPackChoice = save.campaign.run.packId;
        const level = save.cafeLevel, next = Object.entries(featureLevels).find(([, n]) => n > level), nextName = { missions: '미션과 특별 손님', recruitment: '직원 구인', cake: '케이크 미니게임', decor: '카페 꾸미기', branch: '카페 성장 분기', reviews: '리뷰와 단골', research: '연구와 운영 전략', village: '마을 탐험과 투자', specialization: '카페 전문화', education: '직원 교육과 특별 영업', delivery: '배달과 축제', franchise: '자동 운영 지점', landmark: '랜드마크' };
        this.card().innerHTML = '<button id="mode-back">내 카페 시작 화면</button><h2>내 카페 키우기</h2><p>본점은 계속 성장하고, 공부는 매번 골라요.</p><p>지금: 카페 Lv.' + level + ' · ' + save.money.toLocaleString() + '원</p><p>다음 돈 목표: ' + (policyFor('CAFE_GROWTH').economy.cafes[level]?.expansionCost.toLocaleString() ?? '마을 투자와 자동 지점') + (level < 15 ? '원 모아 카페 확장' : '') + '</p><p>다음: ' + (next ? 'Lv.' + next[1] + ' ' + (nextName[next[0]] ?? next[0]) : '지점과 마을을 꾸준히 키워요') + '</p>' + study() + '<p id="study-progress" role="status"></p><button id="' + (ready ? 'continue-growth' : 'new-growth') + '" class="primary" data-start disabled>' + (!this.freshGrowth ? '중단한 영업 이어하기 · 종료 시각 유지' : '15분 영업 시작') + '</button><p class="hint">v2.6 전용 카페예요. 이전 버전 카페는 그대로 보관돼요.</p><div id="progressive-actions" class="progressive-grid"></div>';
        if (!ready)
            e('new-growth').textContent = '새 카페 시작';
        this.back();
        const actions = e('progressive-actions'), active = !!save.campaign?.run && !save.campaign.run.closed;
        megaSetupActions(actions, this.repository, save, () => this.growthSetup(true));
        const action = (id, label, run) => { const b = document.createElement('button'); b.id = id; b.textContent = label; b.disabled = active; b.onclick = run; actions.append(b); };
        if (unlocked(save, 'missions'))
            action('select-mission', '미션 선택 · 선택 사항', () => { void this.problems().then(pool => chooseLongMission(save, pool)).then(choice => { this.pendingMission = choice; if (choice)
                e('select-mission').textContent = '미션 준비 완료 ✓'; }); });
        if (unlocked(save, 'recruitment'))
            action('manage-crew', '직원 구인·교대', () => { void openCrewDialog(this.repository, save, () => this.growthSetup(true)); });
        if (unlocked(save, 'decor'))
            action('decorate-cafe', '카페 꾸미기', () => { void openLayoutEditor(this.repository, save, () => this.growthSetup(true)); });
        if (unlocked(save, 'reviews'))
            action('manage-hub', '경영실', () => { void openManagementHub(this.repository, save, () => this.growthSetup(true)); });
        if (unlocked(save, 'strategy'))
            action('select-strategy', '운영 전략 선택', () => { void (async () => { const strategy = await chooseManagementStrategy(save); if (strategy) {
                const n = structuredClone(save);
                managementFor(n).strategy = strategy;
                const w = this.repository.write(n, save);
                if (!w.ok)
                    e('pack-error').textContent = w.message;
                else
                    this.growthSetup(true);
            } })(); });
        if (!modernCityNavigation() && unlocked(save, 'village'))
            action('return-village', '마을 탐험', () => { void openVillage(this.repository, () => this.growthSetup(true), () => this.growthSetup(true)); });
        if (!modernCityNavigation() && unlocked(save, 'investment'))
            action('invest-village', '마을 투자·자동 지점', () => { void openProgressiveHub(this.repository, () => this.growthSetup(true)); });
        if (!modernCityNavigation() && save.v26 && unlocked(save, 'investment'))
            this.card().insertAdjacentHTML('beforeend', goalsHtml(save));
        const records = document.createElement('details');
        records.open = true;
        records.innerHTML = '<summary>내 카페 기록 · 저장과 불러오기</summary>';
        this.card().append(records);
        this.backupControls();
        records.append(this.card().querySelector('.growth-backup'));
        document.dispatchEvent(new CustomEvent('cafe-mode-view'));
        void this.populatePacks().then(() => { if (!this.freshGrowth && save.campaign?.run && !externalStudyChangeRequested(save.campaign.run)) {
            const select = e('study-pack');
            select.value = save.campaign.run.packId;
            select.disabled = false;
            select.dispatchEvent(new Event('change'));
        } });
        e(ready ? 'continue-growth' : 'new-growth').onclick = () => { if (externalStudyChangeRequested(save.campaign?.run)) {
            this.confirm('카페·현금·가구·직원은 그대로 두고, 이전 학습 기록을 보관한 뒤 포털에서 고른 새 학습으로 이어갈까요?', () => { void this.launchGrowth(save); });
        }
        else
            void this.launchGrowth(save); };
        if (externalStudyChangeRequested(save.campaign?.run))
            e(ready ? 'continue-growth' : 'new-growth').textContent = '학습 범위 바꾸고 카페 이어하기';
    }
    async launchGrowth(save, replace = false) { if (this.busy)
        return; this.busy = true; this.controls(true); const view = this.view; try {
        if (supportsGrowthLock() && !await ensureGrowthWriteLock()) {
            e('pack-error').textContent = '다른 창에서 카페를 운영하고 있어요. 그 창을 닫거나 카페 시작 화면으로 돌아가 주세요.';
            return;
        }
        if (!supportsGrowthLock() && save.roster) {
            e('pack-error').textContent = '직원 저장 보호를 위해 최신 브라우저의 HTTPS 또는 localhost로 접속해 주세요.';
            return;
        }
        const current = this.repository.read();
        if (!replace && current.status === 'ready')
            save = current.save;
        const priorRun=save.campaign?.run,externalChange=externalStudyChangeRequested(priorRun);
        const pool=await this.problems(externalChange?undefined:priorRun,true),setup=pool?.[0]?.commonChoice;
        const changing=!this.freshGrowth&&!!priorRun&&!priorRun.closed&&setup&&!await sameCafeStudy(priorRun.learning?.session?.common,setup);
        if(changing){
            const resumed=await chooseArchivedCafeStudy(setup,commonRecordEntries());
            const oldPool=await loadHistoricalStudy(priorRun,setup),preview=await prepareGrowthStudySwitch(save,oldPool,pool,resumed),result=await preview.commit(this.repository);
            if(!result.ok)throw Error(result.message);
            save=preview.save;
        }
        if ((!save.v26 || unlocked(save, 'recruitment')) && !save.roster && supportsGrowthLock() && (!save.campaign?.run || save.campaign.run.closed)) {
            const next = structuredClone(save);
            next.roster = rosterFor(next);
            syncRosterSave(next);
            const write = replace ? { ok: true, message: '' } : this.repository.write(next, save);
            if (!write.ok) {
                e('pack-error').textContent = write.message;
                return;
            }
            save = next;
        }
        if (replace) {
            const result = this.repository.replace(save, true);
            if (!result.ok) {
                e('pack-error').textContent = '카페 저장에 문제가 생겼어요. 기존 카페는 그대로 있어요.';
                return;
            }
        }
        if (!save.v26 && (!save.campaign?.run || this.freshGrowth)) {
            const strategy = await chooseManagementStrategy(save);
            if (!strategy)
                return;
            const next = structuredClone(save);
            managementFor(next).strategy = strategy;
            const written = this.repository.write(next, save);
            if (!written.ok) {
                e('pack-error').textContent = written.message;
                return;
            }
            save = next;
        }
        const selection = save.v26 ? this.pendingMission : !save.v26 && (!save.campaign?.run || this.freshGrowth) ? await chooseLongMission(save, pool) : null;
        if (!save.v26 && (!save.campaign?.run || this.freshGrowth) && !selection)
            return;
        let progressiveId;
        if (save.v26 && (!save.campaign?.run || this.freshGrowth)) {
            const next = structuredClone(save);
            progressiveId = next.v26?.inflight?.id ?? selection?.id ?? crypto.randomUUID();
            if (!next.v26?.inflight && !openProgressiveBusiness(next, progressiveId))
                throw Error('영업 기록을 확인해 주세요.');
            const w = this.repository.write(next, save);
            if (!w.ok) {
                e('pack-error').textContent = w.message;
                return;
            }
            save = next;
        }
        await this.begin(() => { const g = growthRuntime.create(save, pool, this.freshGrowth, progressiveId ?? selection?.id); if (selection) {
            alignMissionBusiness(selection.state, selection.id, progressiveId ?? selection.id);
            prepareLongState(g, selection.state);
        } return g; }, pool, view, !!save.campaign?.run && (!this.freshGrowth || save.campaign.run.closed && sameContinuousStudy(save.campaign.run.learning.session.common, pool)));
    }
    catch (error) {
        if (view === this.view)
            this.packError(error);
    }
    finally {
        this.busy = false;
        if (view === this.view)
            this.controls(false);
    } }
    backupControls() { mountBackupControls(this.card(), this.repository, () => this.growthSetup()); }
    confirm(message, action) { if (document.getElementById('mode-confirm'))
        return; const dialog = document.createElement('section'); dialog.id = 'mode-confirm'; dialog.className = 'mode-confirm'; dialog.setAttribute('role', 'dialog'); dialog.setAttribute('aria-modal', 'true'); dialog.setAttribute('aria-label', '카페 확인'); dialog.innerHTML = '<div><h2>한 번 더 확인해요</h2><p>' + message + '</p><button id="confirm-cancel" class="secondary">취소</button><button id="confirm-yes" class="primary">확인하고 진행</button></div>'; document.body.append(dialog); e('confirm-cancel').onclick = () => dialog.remove(); e('confirm-yes').onclick = () => { if (!dialog.isConnected)
        return; dialog.remove(); action(); }; e('confirm-cancel').focus(); }
    async attach(game, pool) { if (game.mode !== 'CAFE_GROWTH')
        throw Error('내 카페 모드만 지원해요.'); this.pool = pool; this.endedGame = null; this.controller = new GrowthSessionController(game, this.repository, undefined, (save, base) => growthRuntime.enrich(save, base)); mountLiveManagement(game, this.controller); mountPlayingBackup(this.repository, () => commonTransactionOpen ? { ok: false, message: '학습 응답 저장을 마친 뒤 백업해 주세요.' } : this.controller.save()); let initial;try{initial=this.controller.save()}catch(error){initial=storageFailure(error)}if(!initial.ok){this.controller=null;throw Error(initial.message)}await globalThis.__SUNSHINE_STORAGE_FLUSH?.();this.feedback(initial); e('mode-label').textContent = '내 카페 키우기'; e('end-business').hidden = false; e('end-business').textContent = '영업 마치기'; e('end-business').onclick = () => this.confirm('지금 영업을 마치고 카페를 저장할까요?', () => { game.endBusiness(); this.endView(); this.refresh(game); }); e('leave-game').textContent = '저장하고 나가기'; e('leave-game').onclick = () => this.confirm('현재 카페를 저장하고 나갈까요?', () => { void this.saveAndLeave(game); }); }
    async saveAndLeave(game) {
        const controller = this.controller, transition = this.savedExit;
        if (!controller || commonTransactionOpen || this.current() !== game || game.status !== 'RUNNING' || !transition?.begin(game)) {
            e('save-status').textContent = '열린 학습·이야기를 마친 뒤 저장하고 나가 주세요.';
            return false;
        }
        try {
            if (!this.flush() || controller.lastResult?.ok !== true) return false;
            if (typeof globalThis.__SUNSHINE_STORAGE_FLUSH !== 'function') throw Error('정상 저장 공간이 아직 준비되지 않았어요.');
            await globalThis.__SUNSHINE_STORAGE_FLUSH();
            if (commonTransactionOpen || this.controller !== controller || this.current() !== game || game.status !== 'RUNNING')
                throw Error('영업 상태가 바뀌었어요. 현재 화면에서 저장을 다시 확인해 주세요.');
            if (!transition.commit(game)) throw Error('저장 화면 전환을 완료하지 못했어요.');
            this.controller = null;
            e('playing').hidden = true;
            e('problem-panel').hidden = true;
            e('investment-panel').hidden = true;
            e('results').hidden = true;
            e('setup').hidden = false;
            document.getElementById('app').classList.remove('in-session');
            this.showModes();
            return true;
        } catch (error) {
            this.feedback(storageFailure(error));
            return false;
        } finally {
            transition.cancel(game);
        }
    }
    feedback(result) { if(result.ok&&globalThis.__SUNSHINE_STORAGE_BLOCKED){e('save-status').textContent='저장 확인 중…';e('save-status').dataset.idbPending='true';this.savedUntil=Infinity;return;} e('save-status').textContent = result.ok ? '저장 완료 ✓' : result.message || '카페 저장에 문제가 생겼어요.'; e('save-status').className = result.ok ? 'save-ok' : 'save-error'; this.savedUntil = result.ok ? performance.now() + 2200 : Infinity; if (result.ok) {
        document.getElementById('save-blocker')?.remove();
    }
    else if (!document.getElementById('save-blocker')) {
        const blocker = document.createElement('section');
        blocker.id = 'save-blocker';
        blocker.className = 'mode-confirm';
        blocker.setAttribute('role', 'alertdialog');
        blocker.innerHTML = '<div><h2>저장을 확인해 주세요</h2><p>' + escapeText(result.message) + ' · 기존 저장은 덮어쓰지 않았어요. 종료 시각은 계속 유지돼요.</p><button id="retry-growth-save" class="secondary">다시 저장</button><button id="reload-growth-save" class="primary">저장된 카페 다시 열기</button></div>';
        document.body.append(blocker);
        e('retry-growth-save').onclick = () => this.flush();
        e('reload-growth-save').onclick = () => location.reload();
        e('reload-growth-save').focus();
    } }
    flush() { if (commonTransactionOpen)
        return false; if (!this.controller)
        return true; const result = this.controller.save(); this.feedback(result); return result.ok; }
    refresh(game) { if (!this.controller)
        return; const result = this.controller.poll(); if (result)
        this.feedback(result); if (performance.now() > this.savedUntil)
        e('save-status').textContent = ''; if (game.status === 'CLOSED' && this.endedGame !== game) {
        this.endedGame = game;
        this.growthResults(game);
    } }
    home() { if (this.current()?.status === 'CLOSED' && this.controller?.lastResult.ok)
        this.controller = null; e('results').hidden = true; e('setup').hidden = false; document.getElementById('app').classList.remove('in-session'); this.showModes(); }
    growthResults(game) { const result = game.result, save = this.controller.current(); e('playing').hidden = true; e('problem-panel').hidden = true; e('investment-panel').hidden = true; e('results').hidden = false; e('results').innerHTML = '<p class="eyebrow">내 카페</p><h2>오늘의 카페 운영 결과</h2><h3>이번 15분 영업</h3><div class="result-grid">' + [['매출', result.revenue.toLocaleString() + '원'], ['손님', result.servedCustomers + '명'], ['판매 음식', result.soldFood + '개'], ['푼 문제', result.attempted + '개'], ['정답', result.correct + '개'], ['정답률', result.attempted ? result.accuracy + '%' : '미응시']].map(([a, b]) => '<div>' + a + '<strong>' + b + '</strong></div>').join('') + '</div><h3>내 카페</h3><div class="growth-summary">' + [['카페', game.cafeLevel + '단계'], ['보유금', game.money.toLocaleString() + '원'], ['창고', (game.warehouseLevel + (game.mega?.production?.storage ?? 0)) + '단계 · 메뉴별 ' + game.warehouse.capacity + '개'], ['직원', game.service.paid.length + '명'], ['메뉴', game.menus.length + '종'], ['평균 메뉴', '★' + (game.menus.reduce((sum, m) => sum + m.currentLevel, 0) / game.menus.length).toFixed(1)]].map(([a, b]) => '<div>' + a + '<strong>' + b + '</strong></div>').join('') + '</div><p>누적 매출 ' + save.cumulativeRevenue.toLocaleString() + '원 · 푼 문제 ' + save.cumulativeQuestionsAttempted + '개</p><p id="growth-save-result" class="' + (this.controller.lastResult.ok ? 'save-ok' : 'save-error') + '">' + (this.controller.lastResult.ok ? '저장 완료 ✓' : '카페 저장에 문제가 생겼어요. 다시 저장해 주세요.') + '</p><button id="growth-next" class="primary">다시 영업하기</button><button id="growth-home" class="secondary">내 카페 시작 화면</button>'; e('growth-next').disabled = !this.controller.lastResult.ok; e('growth-home').disabled = !this.controller.lastResult.ok; if (!this.controller.lastResult.ok) {
        const retry = document.createElement('button');
        retry.className = 'secondary';
        retry.textContent = '저장 다시 시도';
        retry.onclick = () => { this.flush(); this.growthResults(game); };
        e('results').append(retry);
    } e('growth-next').onclick = () => { this.flush(); if (!this.controller.lastResult.ok) {
        this.growthResults(game);
        return;
    } this.home(); if (v26Deployment())
        this.growthSetup(true);
    else
        void openCafePicker(this.repository, () => this.growthSetup(true), () => this.villageSetup()); }; e('growth-home').onclick = () => { this.flush(); if (!this.controller.lastResult.ok) {
        this.growthResults(game);
        return;
    } this.home(); }; if (save.portfolio)
        e('results').querySelector('h2').textContent = cafeNames[save.portfolio.activeCafeId] + ' · 이번 영업 결과'; const base = this.controller.base; const changes = document.createElement('p'); changes.className = 'growth-changes'; changes.textContent = '이번 성장: 카페 ' + base.cafeLevel + ' → ' + game.cafeLevel + '단계 · 직원 ' + base.staffOwned.length + ' → ' + game.service.paid.length + '명 · 창고 ' + (base.warehouseLevel + (base.mega?.production?.storage ?? 0)) + ' → ' + (game.warehouseLevel + (game.mega?.production?.storage ?? 0)) + '단계 · 메뉴 ' + base.unlockedMenuIds.length + ' → ' + game.menus.length + '종'; e('results').querySelector('h3').before(changes); const grant = save.growthEconomy?.receipts.find(r => r.id === growthRuntime.businessId()); if (grant) {
        const box = document.createElement('section');
        box.id = 'growth-grant';
        box.className = 'growth-grant';
        box.innerHTML = '<h3>이번 영업 성장 지원</h3><p>' + grant.total.toLocaleString() + '원 · 판매 매출과 별도</p>' + (grant.reason === 'legacy' ? '<p>이전 버전에 종료한 영업은 지원금을 소급 지급하지 않아요.</p>' : grant.eligible ? '<p>완주 ' + grant.completion.toLocaleString() + ' · 미션 ' + grant.mission.toLocaleString() + ' · 복습 ' + grant.review.toLocaleString() + ' · 이정표 ' + grant.milestone.toLocaleString() + '원</p>' : '<p>15분 완주 · 서로 다른 문제 8개 · 정답 5개부터 지원해요. 조기 종료·한 문제 반복·켜 놓기만으로는 받지 않아요.</p>');
        e('growth-save-result').before(box);
    } if ((save.v26?.branches?.length ?? 0) > 0 && save.v26?.lastPayout?.id === growthRuntime.businessId()) {
        const payout = document.createElement('section');
        payout.className = 'growth-grant';
        payout.innerHTML = '<h3>자동 지점 정산</h3><p>' + save.v26.lastPayout.amount.toLocaleString() + '원 · 이번 영업 한 번 정산</p>' + (save.v26.lastPayout.details ?? []).map(d => '<article><strong>' + d.id + '호점 Lv.' + d.level + ' · ' + d.amount.toLocaleString() + '원</strong><p>' + d.customers + ' · ' + d.event + '</p></article>').join('') + '<p>본점 15분 완주 · 서로 다른 문제 8개 · 정답 5개를 채운 경우에만 지급해요.</p>';
        e('growth-save-result').before(payout);
    } const staffGrant = save.roster?.settlements.find(r => r.id === growthRuntime.businessId()); if (staffGrant) {
        const box = document.createElement('p');
        box.textContent = '직원 협력 보너스 ' + staffGrant.total.toLocaleString() + '원 · 이번 자격 영업 매출의 1%, 최대 1,500원';
        e('growth-save-result').before(box);
    } const crew = document.createElement('button'); crew.className = 'secondary'; crew.textContent = '다음 영업 직원 준비'; crew.disabled = !this.controller.lastResult.ok; crew.onclick = () => { if (!this.flush())
        return; this.home(); this.growthSetup(true); document.getElementById('manage-crew')?.click(); }; if (unlocked(game, 'recruitment'))
        e('results').append(crew); const layout = document.createElement('button'); layout.className = 'secondary'; layout.textContent = '다음 영업 카페 꾸미기'; layout.disabled = !this.controller.lastResult.ok; layout.onclick = () => { if (!this.flush())
        return; this.home(); this.growthSetup(true); document.getElementById('decorate-cafe')?.click(); }; if (unlocked(game, 'decor'))
        e('results').append(layout); const village = document.createElement('button'); village.id = 'results-village'; village.className = 'secondary'; village.textContent = '마을로 돌아가기 · 의뢰 보고'; village.disabled = !this.controller.lastResult.ok; village.onclick = () => { if (!this.flush())
        return; e('results').hidden = true; e('setup').hidden = false; document.getElementById('app').classList.remove('in-session'); this.villageSetup(); }; if (!modernCityNavigation() && unlocked(game, 'village'))
        e('results').append(village); mountEndBackup(e('results'), this.repository, () => commonTransactionOpen ? { ok: false, message: '학습 기록 저장이 끝난 뒤 다시 눌러 주세요.' } : this.controller.save()); this.augmentResults(); }
}
