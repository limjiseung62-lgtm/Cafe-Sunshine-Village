// Display-only UI. No question-bank, storage, grading, reward, or navigation calls.
export function createLoadingHelp(config, doc = document) {
  const win = doc.defaultView;
  const card = doc.createElement('section');
  card.id = 'sq-loading-help';
  card.dataset.sqLoadingOwned = 'true';
  card.setAttribute('role', 'region');
  card.setAttribute('aria-label', config.name + ' 준비 안내');
  card.hidden = true;
  const title = doc.createElement('strong');
  const image = doc.createElement('img');
  image.alt = config.artAlt;
  image.hidden = true;
  image.decoding = 'async';
  image.loading = 'eager';
  const status = doc.createElement('p');
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  status.setAttribute('aria-atomic', 'true');
  status.style.whiteSpace = 'pre-line';
  const rules = doc.createElement('p');
  rules.className = 'rules';
  config.rules.forEach((text, index) => {
    if (index) rules.append(doc.createElement('br'));
    rules.append(doc.createTextNode(text));
  });
  const close = doc.createElement('button');
  close.type = 'button';
  close.textContent = '안내 닫기';
  const retry = doc.createElement('button');
  retry.type = 'button';
  retry.textContent = '기존 화면에서 다시 시도';
  retry.hidden = true;
  const help = doc.createElement('button');
  help.id = 'sq-loading-help-reopen';
  help.type = 'button';
  help.dataset.sqLoadingOwned = 'true';
  help.textContent = '준비 안내 다시 보기';
  help.setAttribute('aria-controls', card.id);
  help.setAttribute('aria-expanded', 'false');
  card.append(title, image, status, rules, close, retry);
  let phase = null, dismissed = false, failed = false, lastError = '', retryTarget = null;
  let lastHost = null, manualHost = null, operationHost = null;
  let errorTitle = '준비를 마치지 못했어요';
  function mount() {
    // A restore belongs to its existing dialog, including while that dialog is closed.
    // Never move an outstanding restore error back over the game underneath it.
    const host = operationHost?.isConnected ? operationHost : manualHost?.isConnected && manualHost.open ? manualHost : config.host?.() || doc.body;
    if (!host || card.contains(host)) return;
    if (host !== lastHost || !card.isConnected) {
      host.prepend(card);
      lastHost = host;
    }
    const helpHost = config.helpHost?.() || host;
    if (helpHost && help.parentElement !== helpHost) helpHost.append(help);
  }
  function begin(nextPhase, text, options = {}) {
    operationHost = options.host?.ownerDocument === doc ? options.host : null;
    if (phase === nextPhase && !failed) { mount(); return; }
    phase = nextPhase;
    manualHost = null;
    dismissed = false;
    failed = false;
    lastError = '';
    errorTitle = '준비를 마치지 못했어요';
    retryTarget = null;
    card.dataset.state = 'loading';
    card.dataset.phase = nextPhase;
    title.textContent = config.name + (nextPhase === 'restore' ? ' · 저장 기록 확인 중' : ' · 준비 중');
    status.textContent = text || '준비되면 바로 시작할 수 있어요.';
    retry.hidden = true;
    mount();
    card.hidden = false;
    help.setAttribute('aria-expanded', 'true');
    if (operationHost?.open) card.scrollIntoView({ block: 'nearest' });
  }
  function finish() {
    if (failed) return;
    if (phase !== null) card.hidden = true;
    phase = null;
    operationHost = null;
    card.dataset.state = 'ready';
    delete card.dataset.phase;
    mount();
    help.setAttribute('aria-expanded', String(!card.hidden));
  }
  function fail(message, button = null, options = {}) {
    const text = String(message || '준비를 마치지 못했어요. 기존 기록은 유지돼요.');
    const nextTitle = options.title || '준비를 마치지 못했어요';
    if (failed && text === lastError && errorTitle === nextTitle) { mount(); return; }
    phase = null;
    failed = true;
    dismissed = false;
    lastError = text;
    errorTitle = nextTitle;
    retryTarget = button;
    card.dataset.state = 'error';
    delete card.dataset.phase;
    title.textContent = errorTitle;
    status.textContent = text;
    retry.hidden = !button;
    mount();
    card.hidden = false;
    help.setAttribute('aria-expanded', 'true');
    if (operationHost?.open) {
      card.scrollIntoView({ block: 'nearest' });
      close.focus({ preventScroll: true });
    }
  }
  function recover() { failed = false; retryTarget = null; lastError = ''; }
  close.onclick = () => {
    dismissed = true;
    card.hidden = true;
    manualHost = null;
    mount();
    help.setAttribute('aria-expanded', 'false');
    const focusTarget = help.getClientRects().length ? help : doc.querySelector(config.helpTriggerSelector || '[data-no-loading-trigger]');
    focusTarget?.focus({ preventScroll: true });
  };
  help.onclick = () => {
    manualHost = help.closest('dialog[open]');
    mount();
    title.textContent = failed ? errorTitle : config.name + ' · 핵심 규칙';
    status.textContent = failed ? lastError : phase ? '준비되면 바로 시작할 수 있어요.' : '문제를 풀며 게임을 이어가요.';
    retry.hidden = !failed || !retryTarget;
    card.hidden = false;
    help.setAttribute('aria-expanded', 'true');
    close.focus({ preventScroll: true });
  };
  retry.onclick = () => {
    const target = retryTarget;
    if (!target?.isConnected || target.disabled) return;
    // One explicit native click. No reload, extra supply call, or new retry policy.
    recover();
    target.click();
  };
  image.onload = () => { image.hidden = false; };
  image.onerror = () => { image.hidden = true; };
  if (config.art) image.src = config.art;
  mount();
  const api = Object.freeze({ begin, finish, fail, recover, mount, card, help,
    get phase() { return phase; }, get failed() { return failed; },
    get dismissed() { return dismissed; },
    destroy() { card.remove(); help.remove(); image.onload = image.onerror = null; }
  });
  return api;
}

export function observeDisplay(doc, ui, scan) {
  const win = doc.defaultView;
  let queued = false, stopped = false;
  const run = () => {
    queued = false;
    if (stopped) return;
    // Presentation errors never propagate into the game or its async operations.
    try { scan(); } catch { /* The native game remains the source of truth. */ }
  };
  const observer = new win.MutationObserver(records => {
    if (queued || stopped || records.every(r =>
      (r.target.nodeType === 1 ? r.target : r.target.parentElement)?.closest('[data-sq-loading-owned]'))) return;
    queued = true;
    win.requestAnimationFrame(run);
  });
  observer.observe(doc.body, { subtree: true, childList: true, characterData: true,
    attributes: true, attributeFilter: ['hidden', 'disabled', 'aria-busy', 'aria-disabled', 'class', 'data-launch-state'] });
  run();
  win.addEventListener('pagehide', () => { stopped = true; observer.disconnect(); }, { once: true });
  return () => { stopped = true; observer.disconnect(); ui.destroy(); };
}

export const displayed = el => !!el && !el.hidden && el.getClientRects().length > 0;
export const operable = el => displayed(el) && !el.disabled && el.getAttribute('aria-disabled') !== 'true';
export const nativeText = el => el && !el.closest('[data-sq-loading-owned]') ? el.textContent.trim() : '';
