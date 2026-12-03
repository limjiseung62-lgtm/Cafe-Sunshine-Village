import { createLoadingHelp, observeDisplay, displayed, operable, nativeText } from './loading-help.mjs';

const within = (doc, selector) => [...doc.querySelectorAll(selector)].filter(el => !el.closest('[data-sq-loading-owned]'));
const matchingButton = (doc, pattern, selector = 'button') => within(doc, selector).find(el => operable(el) && pattern.test(nativeText(el)));
const errorText = (doc, selector) => within(doc, selector).filter(displayed).map(nativeText).find(t => /오류|실패|못했|중단|일치하지|확인하지 못|불러올 수 없/.test(t));
const retryButton = doc => matchingButton(doc, /^(문제 다시 불러오기|다시 시도|다시 불러오기)$/);

// Only presentation is translated. The native event still carries the original
// error; the importer, validation, transaction and diagnostic event are unchanged.
export function restoreErrorText(message) {
  const raw = String(message || '');
  if (/Unexpected (token|end)|Expected (property name|double-quoted)|JSON.*(position|parse|unexpected|expected)|not valid JSON/i.test(raw)) {
    // Exact native importFile parses before inspect/commit. This pre-write branch
    // is separately covered by actual saved-byte preservation checks.
    return '올바른 저장 파일인지 확인하고 다시 선택해 주세요.\n기존 학습 기록은 그대로 보관되어 있어요.';
  }
  if (/32MB/.test(raw)) return '파일이 너무 커서 열 수 없어요. 32MB 이하의 카페 저장 파일을 선택해 주세요.';
  if (/정상 통합\/카페 백업 파일이 아니/.test(raw)) return '이 카페의 올바른 저장 파일인지 확인하고 다시 선택해 주세요.\n기존 학습 기록은 그대로 보관되어 있어요.';
  if (/영업을 마치|저장하고 나간 뒤/.test(raw)) return '영업을 마치거나 저장하고 나온 뒤 파일을 불러와 주세요.';
  if (/카페 준비가 끝난/.test(raw)) return '카페 준비가 끝난 뒤 파일을 다시 선택해 주세요.';
  if (/저장 공간|QuotaExceeded/.test(raw)) return '기기에 기록을 저장하지 못했어요. 저장 공간을 확인한 뒤 다시 시도해 주세요.';
  if (/카페가 바뀌|카페 기록이 바뀌/.test(raw)) return '파일을 확인하는 동안 카페 기록이 바뀌었어요. 파일을 다시 선택해 주세요.';
  if (/다른 창에서 복원/.test(raw)) return '다른 창에서 기록을 불러오고 있어요. 그 작업이 끝난 뒤 다시 선택해 주세요.';
  if (/응답이 늦|timeout|timed out/i.test(raw)) return '카페의 응답을 기다리다 시간이 지났어요. 잠시 후 파일을 다시 선택해 주세요.';
  if (/읽|read|permission|denied/i.test(raw)) return '파일을 읽지 못했어요. 파일을 다시 선택해 주세요.';
  return '저장 파일을 확인하는 중에 문제가 생겼어요. 올바른 카페 저장 파일인지 확인하고 다시 선택해 주세요.';
}

export function installLoadingHelp(config, doc = document) {
  const win = doc.defaultView;
  const rootHost = () => doc.querySelector(config.hostSelector) || doc.body;
  const helpHost = () => doc.querySelector(config.helpSelector) || rootHost();
  const ui = createLoadingHelp({ ...config, host: rootHost, helpHost }, doc);
  let nativeReady = false, noticeActive = false, noticeToken = 0;
  let completedStartup = false, nativePreparationFailure = false;
  let restoreState = 'idle', restoreRawError = '', restoreStudentError = '';
  let hiddenDiagnostic = null;
  ui.begin('startup');

  const releaseDiagnosticVisibility = () => {
    if (hiddenDiagnostic) {
      hiddenDiagnostic.node.hidden = hiddenDiagnostic.wasHidden;
      hiddenDiagnostic = null;
    }
  };
  const syncRestoreDiagnostic = () => {
    const node = doc.getElementById('story-status');
    // Translate only this operation's native displayed error, never another
    // save/status message. Raw technical information stays on the native event.
    if (node && node.textContent === restoreRawError) node.textContent = '저장 파일을 불러오지 못했어요.\n' + restoreStudentError;
    releaseDiagnosticVisibility();
  };

  // Display notifications originate only in the game's existing UI caller.
  // No SDK, bank function, Promise, response, or saved record is wrapped.
  const notice = event => {
    const d = event.detail;
    if (!d || !['restore', 'startup'].includes(d.phase)) return;
    if (config.game === 'cafe-shell' && d.phase === 'restore') {
      if (d.state === 'begin') {
        releaseDiagnosticVisibility();
        const previousStatus = doc.getElementById('story-status');
        if (previousStatus?.textContent === '저장 파일을 불러오지 못했어요.\n' + restoreStudentError) previousStatus.textContent = '';
        noticeToken = d.token;
        restoreState = 'loading';
        noticeActive = true;
        restoreRawError = restoreStudentError = '';
        const modal = doc.getElementById('settings-dialog');
        ui.recover();
        ui.begin('restore', undefined, { host: modal?.open ? modal : null });
      } else if (d.token === noticeToken && d.state === 'error') {
        restoreState = 'error';
        noticeActive = false;
        restoreRawError = String(d.message || '');
        restoreStudentError = restoreErrorText(restoreRawError);
        const node = doc.getElementById('story-status');
        if (node) { hiddenDiagnostic = { node, wasHidden: node.hidden }; node.hidden = true; }
        ui.fail(restoreStudentError, retryButton(doc), { title: '저장 파일을 불러오지 못했어요.' });
      } else if (d.token === noticeToken && d.state === 'ready') {
        releaseDiagnosticVisibility();
        restoreState = 'idle';
        noticeActive = false;
        ui.recover(); ui.finish();
      }
      return;
    }
    // Startup/iframe readiness cannot acknowledge a failed file import.
    if (restoreState !== 'idle') return;
    if (d.state === 'begin') {
      noticeToken = d.token;
      noticeActive = true;
      ui.recover();
      ui.begin(d.phase);
    } else if (d.token === noticeToken || d.phase === 'startup') {
      noticeActive = false;
      if (d.state === 'error') ui.fail(d.message, retryButton(doc));
      else if (d.state === 'ready') { ui.recover(); ui.finish(); }
    }
  };
  win.addEventListener('schoolquest:display-loading', notice);
  // Observe an actual uncaught native QB3 preparation failure without handling,
  // suppressing, or retrying the original rejected Promise.
  const preparationRejected = event => {
    if (!ui.phase || !/^QB3_[A-Z0-9_]+/.test(String((event.reason || event.error)?.message || ''))) return;
    nativePreparationFailure = true;
    ui.fail('학습 준비를 마치지 못했어요. 연결 상태를 확인한 뒤 다시 접속해 주세요.', retryButton(doc));
  };
  win.addEventListener('unhandledrejection', preparationRejected);
  win.addEventListener('error', preparationRejected);

  if (config.game === 'cafe-shell') {
    win.addEventListener('message', event => {
      const frame = doc.getElementById('cafe-frame');
      if (event.origin !== win.location.origin || event.source !== frame?.contentWindow || event.data?.type !== 'sunshine-native-ready/1') return;
      nativeReady = true;
      scan();
    });
  }
  const scan = () => {
    ui.mount();
    if (restoreState !== 'idle') {
      if (restoreState === 'error') syncRestoreDiagnostic();
      return;
    }
    if (nativePreparationFailure) { ui.fail('학습 준비를 마치지 못했어요. 연결 상태를 확인한 뒤 다시 접속해 주세요.', retryButton(doc)); return; }
    if (noticeActive) return;
    if (config.game === 'cafe-shell') {
      const msg = nativeText(doc.getElementById('story-status'));
      if (/못했|오류|실패|일치하지|멈췄/.test(msg)) { ui.fail(msg, retryButton(doc)); return; }
      const frame = doc.getElementById('cafe-frame');
      const child = frame?.contentDocument;
      const childError = child ? [...child.querySelectorAll('body > p')].map(nativeText).find(t => /안전하게 열지 못했/.test(t)) : '';
      if (childError) { ui.fail(childError, null); return; }
      const completedNativeDocument = child?.readyState === 'complete' && typeof child.getElementById('new-growth')?.onclick === 'function';
      if ((nativeReady || completedNativeDocument) && typeof doc.getElementById('enter-game')?.onclick === 'function') {
        completedStartup = true;
        ui.recover(); ui.finish();
      }
      return;
    }
    if (config.game === 'cafe-native') {
      const err = errorText(doc, '#setup [role="alert"],#problem-panel [role="alert"],body > p');
      if (err) { ui.fail(err, retryButton(doc)); return; }
      const problem = doc.getElementById('problem-panel');
      // These flags are set by startSession after the original awaited supply/restore.
      const makeReady = displayed(doc.getElementById('playing')) && doc.getElementById('setup')?.hidden === true && operable(doc.getElementById('make'));
      const answerReady = displayed(problem) && within(doc, '#problem-panel [data-answer]').some(operable);
      const nativeOutcomeReady = displayed(problem) && typeof doc.getElementById('return-cafe')?.onclick === 'function';
      if ((ui.phase === 'entry' && makeReady) || (ui.phase === 'question' && (answerReady || nativeOutcomeReady))) { ui.recover(); ui.finish(); }
      if (!completedStartup && displayed(doc.getElementById('setup')) && doc.querySelector('#study-pack option[value]:not([value=""])') && (doc.getElementById('new-growth')?.onclick || doc.getElementById('continue-growth')?.onclick)) {
        completedStartup = true;
        ui.recover(); ui.finish();
      }
      return;
    }
    if (config.game === 'survival') {
      const panel = doc.querySelector('.learning-panel');
      const loadingQuestion = panel && /문제를 준비하고 있어요/.test(nativeText(panel));
      const externalChecking = doc.querySelector('.sq-external[data-launch-state="checking"]');
      const checking = externalChecking || within(doc, '.sq-pilot-banner [role="status"],.sq-external [role="status"],.unit-start [role="status"],.study-start [role="status"],.unit-start button,.study-start button').find(el => displayed(el) && /승인된 문제은행과 선택 범위를 확인|공통 데이터 검증·전투 준비|고정 공통 패키지 검증·세션 준비/.test(nativeText(el)));
      const err = errorText(doc, '.learning-panel [role="alert"],.sq-external [role="alert"],.study-start [role="alert"]');
      if (loadingQuestion || checking) { ui.recover(); ui.begin(loadingQuestion ? 'question' : 'bank'); return; }
      if (err) { ui.fail(err, retryButton(doc)); return; }
      // These enabled states are the native ready/checking flags rendered by React.
      const start = matchingButton(doc, /^(이 학습으로 모험 시작|모험 시작하기 →)$/, '.sq-external button,.unit-start button,.study-start button');
      const activeQuestion = panel && !loadingQuestion && within(doc, '.learning-panel input,.learning-panel button').some(el => operable(el) && (/답 제출|답 확인|성장 카드/.test(nativeText(el)) || el.matches('input')));
      // title-screen is rendered exclusively by the native Be===ready branch.
      const titleReady = displayed(doc.querySelector('.title-screen'));
      if (start || activeQuestion || titleReady || (completedStartup && !panel && !checking)) { completedStartup = true; ui.recover(); ui.finish(); }
      return;
    }
    if (config.game === 'defense') {
      const checking = within(doc, '.common-toolbar [role="status"]').find(el => displayed(el) && /승인된 학습 팩을 확인/.test(nativeText(el)));
      const err = errorText(doc, '.common-toolbar [role="alert"],.common-settings [role="alert"],[role="dialog"] [role="alert"]');
      if (checking) { ui.recover(); ui.begin('bank'); return; }
      if (err) { ui.fail(err, retryButton(doc)); return; }
      const start = matchingButton(doc, /^(게임 시작.*|이 선택으로 이야기 시작 →|이 선택으로 모험 시작 →)$/);
      // The configured scope summary is rendered only after the native service is ready.
      const configured = within(doc, '.common-toolbar span,.learning-current').some(el => displayed(el) && /[3-6]학년.*[12]학기/.test(nativeText(el)));
      const submit = matchingButton(doc, /^답안 제출$/);
      if (start || configured || submit) { completedStartup = true; ui.recover(); ui.finish(); }
      return;
    }
    if (config.game === 'library') {
      const status = nativeText(doc.getElementById('status'));
      const storage = nativeText(doc.getElementById('storage-feedback'));
      const preparing = /승인 문항을 확인|운영 승인·문항 무결성을 확인|불러오는 중/.test(status);
      const restoring = doc.getElementById('restore-trigger')?.disabled && /기록을 확인|불러오/.test(storage);
      if (preparing || restoring) { ui.recover(); ui.begin(restoring ? 'restore' : 'bank'); return; }
      if (/중단|실패|못했|일치하지/.test(status)) { ui.fail(status, retryButton(doc)); return; }
      const semester = doc.getElementById('semester');
      const selected = semester && (!semester.disabled || !!doc.getElementById('external-summary')) && [...semester.options].some(o => o.value);
      const start = doc.getElementById('start'), resume = doc.getElementById('resume');
      const ready = selected && /준비됐어요|승인 200문항|학습 문제가 준비/.test(status) && ((operable(start) && typeof start.onclick === 'function') || (operable(resume) && typeof resume.onclick === 'function'));
      const awaitingSelection = status === '교과를 선택하면 해당 교과의 학기와 단원을 불러와요.' && typeof doc.getElementById('subject')?.onchange === 'function';
      if (ready || awaitingSelection || (completedStartup && !preparing && !restoring && !displayed(doc.getElementById('setup')))) { completedStartup = true; ui.recover(); ui.finish(); }
    }
  };
  const nativeClick = event => {
    const button = event.target.closest?.('button');
    if (!button || button.closest('[data-sq-loading-owned]') || !operable(button)) return;
    if (/^(문제 다시 불러오기|다시 시도|다시 불러오기)$/.test(nativeText(button))) nativePreparationFailure = false;
    // A click is not itself a loading signal: native validation/modal may stop it.
    // Read the existing live transaction flag after the native click handler.
    if (config.game === 'cafe-native' && button.id === 'make') win.requestAnimationFrame(() => {
      if (config.isNativeQuestionPending?.()) { ui.recover(); ui.begin('question'); }
    });
  };
  doc.addEventListener('click', nativeClick, true);
  const dispose = observeDisplay(doc, ui, scan);
  const stop = () => { dispose(); win.removeEventListener('schoolquest:display-loading', notice); win.removeEventListener('unhandledrejection', preparationRejected); win.removeEventListener('error', preparationRejected); doc.removeEventListener('click', nativeClick, true); };
  win.addEventListener('pagehide', stop, { once: true });
  return { ui, scan, dispose: stop };
}
