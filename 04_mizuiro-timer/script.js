/* =========================================================
   みずいろタイマー  script.js
   Vanilla JS + Web Audio API（外部ライブラリなし）
   ========================================================= */
(() => {
  'use strict';

  /* ---------- 定数 ---------- */
  const KEYS = {
    settings: 'mizuiro.settings.v1',
    timer: 'mizuiro.timer.v1',
    stats: 'mizuiro.stats.v1',
  };
  const PHASES = {
    focus: { label: '集中', key: 'focus' },
    short: { label: '短い休憩', key: 'short' },
    long: { label: '長い休憩', key: 'long' },
  };
  const WEEK = ['日', '月', '火', '水', '木', '金', '土'];
  const LEVEL_MIN = 0.07;   // 水位の下限（波が見えるように）
  const LEVEL_MAX = 0.88;   // 水位の上限（数字が埋もれないように）

  const DEFAULT_SETTINGS = {
    focus: 25, short: 5, long: 15, longEvery: 4,
    autoStart: false,
    clockSeconds: true,
    soundOn: true,
    volume: 60,
    notifyOn: false,
    mini: false,
    mode: 'timer',
  };

  /* ---------- localStorage ヘルパー ---------- */
  const store = {
    get(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        return raw ? { ...fallback, ...JSON.parse(raw) } : { ...fallback };
      } catch { return { ...fallback }; }
    },
    set(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* 保存できない環境でも動作は継続 */ }
    },
  };

  const todayKey = (d = new Date()) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  /* ---------- 状態 ---------- */
  const settings = store.get(KEYS.settings, DEFAULT_SETTINGS);
  const timer = store.get(KEYS.timer, {
    phase: 'focus',
    running: false,
    endAt: 0,
    remainingMs: settings.focus * 60000,
    totalMs: settings.focus * 60000,
    cycleCount: 0,      // 長い休憩までに完了した集中回数
  });
  let stats = store.get(KEYS.stats, { date: todayKey(), count: 0 });

  const saveSettings = () => store.set(KEYS.settings, settings);
  const saveTimer = () => store.set(KEYS.timer, timer);
  const saveStats = () => store.set(KEYS.stats, stats);

  /* ---------- DOM ---------- */
  const $ = (id) => document.getElementById(id);
  const body = document.body;
  const app = $('app');
  const el = {
    vessel: $('vessel'),
    phaseLabel: $('phaseLabel'),
    time: $('timeDisplay'),
    sub: $('subDisplay'),
    playBtn: $('playBtn'),
    resetBtn: $('resetBtn'),
    skipBtn: $('skipBtn'),
    cycleDots: $('cycleDots'),
    cycleText: $('cycleText'),
    todayCount: $('todayCount'),
    recordText: $('recordText'),
    soundBtn: $('soundBtn'),
    miniBtn: $('miniBtn'),
    pipBtn: $('pipBtn'),
    settingsBtn: $('settingsBtn'),
    sheet: $('settingsSheet'),
    backdrop: $('sheetBackdrop'),
    closeSettings: $('closeSettings'),
    focusMin: $('focusMin'),
    shortMin: $('shortMin'),
    longMin: $('longMin'),
    longEvery: $('longEvery'),
    autoStart: $('autoStart'),
    clockSeconds: $('clockSeconds'),
    clockSecondsQuick: $('clockSecondsQuick'),
    soundOn: $('soundOn'),
    volume: $('volume'),
    testSound: $('testSound'),
    notifyOn: $('notifyOn'),
    resetCount: $('resetCount'),
    miniPlay: $('miniPlay'),
    miniExit: $('miniExit'),
    miniModeSwap: $('miniModeSwap'),
    toast: $('toast'),
  };

  /* =========================================================
     サウンド（Web Audio API で水滴＋チャイムを合成）
     ========================================================= */
  let audioCtx = null;

  function ensureAudio() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      audioCtx = new Ctx();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return audioCtx;
  }

  /** 水滴「ぽちょん」 */
  function waterDrop(ctx, out, t, f0) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f0, t);
    osc.frequency.exponentialRampToValueAtTime(f0 * 0.42, t + 0.11);
    osc.frequency.exponentialRampToValueAtTime(f0 * 0.6, t + 0.2);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.55, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    osc.connect(g).connect(out);
    osc.start(t);
    osc.stop(t + 0.32);
  }

  /** 柔らかいベル（基音＋少しの倍音） */
  function bell(ctx, out, t, freq, level = 0.32, decay = 2.4) {
    const partials = [
      { ratio: 1, gain: 1 },
      { ratio: 2.01, gain: 0.18 },
      { ratio: 2.76, gain: 0.08 },
    ];
    partials.forEach(({ ratio, gain }) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * ratio, t);
      const peak = level * gain;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peak, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + decay / ratio);
      osc.connect(g).connect(out);
      osc.start(t);
      osc.stop(t + decay + 0.1);
    });
  }

  /**
   * 通知音を鳴らす
   * kind: 'toBreak'（集中終了）| 'toFocus'（休憩終了）| 'test'
   */
  function playChime(kind = 'toBreak', force = false) {
    if (!settings.soundOn && !force) return;
    const ctx = ensureAudio();
    if (!ctx) return;

    const vol = Math.pow(settings.volume / 100, 2) * 0.9;
    if (vol <= 0) return;

    const t0 = ctx.currentTime + 0.05;

    // 出力チェーン：ローパス（角を取る）→ 軽いエコー → マスター
    const master = ctx.createGain();
    master.gain.value = vol;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 3800;
    lp.Q.value = 0.4;

    const delay = ctx.createDelay(1);
    delay.delayTime.value = 0.24;
    const fb = ctx.createGain();
    fb.gain.value = 0.28;
    const wet = ctx.createGain();
    wet.gain.value = 0.35;
    const dfilter = ctx.createBiquadFilter();
    dfilter.type = 'lowpass';
    dfilter.frequency.value = 2200;

    lp.connect(master);
    lp.connect(delay);
    delay.connect(dfilter).connect(fb).connect(delay);
    dfilter.connect(wet).connect(master);
    master.connect(ctx.destination);

    // 水滴
    waterDrop(ctx, lp, t0, 1500);
    waterDrop(ctx, lp, t0 + 0.2, 1180);
    waterDrop(ctx, lp, t0 + 0.46, 1720);

    // チャイム
    const notes = kind === 'toFocus'
      ? [783.99, 987.77, 1174.66]      // G5 B5 D6：ふんわり「さあ、はじめよう」
      : [1046.5, 1318.51, 1567.98];    // C6 E6 G6：やさしく「おつかれさま」
    notes.forEach((f, i) => bell(ctx, lp, t0 + 0.75 + i * 0.26, f, 0.3 - i * 0.04));
    bell(ctx, lp, t0 + 0.75 + notes.length * 0.26 + 0.1, notes[0] / 2, 0.18, 3.2);

    // 後片付け
    setTimeout(() => { try { master.disconnect(); } catch { /* noop */ } }, 6500);
  }

  // ブラウザの自動再生制限対策：最初の操作でオーディオを準備
  const unlockAudio = () => { if (settings.soundOn) ensureAudio(); };
  window.addEventListener('pointerdown', unlockAudio, { passive: true });
  window.addEventListener('keydown', unlockAudio);

  /* =========================================================
     表示まわり
     ========================================================= */
  const pad = (n) => String(n).padStart(2, '0');
  const durationOf = (phase) => Math.max(1, Number(settings[phase]) || DEFAULT_SETTINGS[phase]) * 60000;

  function formatTimer(ms) {
    const total = Math.max(0, Math.ceil(ms / 1000));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    const colon = '<span class="colon">:</span>';
    return h > 0
      ? `${h}${colon}${pad(m)}${colon}${pad(s)}`
      : `${pad(m)}${colon}${pad(s)}`;
  }
  const plainTimer = (ms) => formatTimer(ms).replace(/<[^>]+>/g, '');

  function formatClock(d) {
    const colon = '<span class="colon">:</span>';
    const hm = `${pad(d.getHours())}${colon}${pad(d.getMinutes())}`;
    return settings.clockSeconds ? `${hm}<span class="sec">${pad(d.getSeconds())}</span>` : hm;
  }

  const formatDate = (d) => `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日（${WEEK[d.getDay()]}）`;

  let lastTimeHTML = '';
  function setTimeHTML(html) {
    if (html !== lastTimeHTML) {
      el.time.innerHTML = html;
      lastTimeHTML = html;
      // 秒つき時計や「時:分:秒」は横に長いので、CSS側で文字サイズを一段下げる
      const wide = html.includes('class="sec"') || (html.match(/class="colon"/g) || []).length > 1;
      el.time.classList.toggle('is-wide', wide);
    }
  }

  function setText(node, text) {
    if (node.textContent !== text) node.textContent = text;
  }

  function setLevel(level) {
    const v = LEVEL_MIN + (LEVEL_MAX - LEVEL_MIN) * Math.min(1, Math.max(0, level));
    app.style.setProperty('--level', v.toFixed(4));
  }

  function remainingNow() {
    return timer.running ? Math.max(0, timer.endAt - Date.now()) : timer.remainingMs;
  }

  /** 体全体のクラス・属性を同期（PiP窓にも反映） */
  function syncBodyState() {
    const mode = settings.mode;
    body.dataset.mode = mode;
    body.dataset.phase = mode === 'clock' ? 'clock' : timer.phase;
    body.classList.toggle('running', timer.running);
    body.classList.toggle('paused', !timer.running && timer.remainingMs < timer.totalMs);
    body.classList.toggle('muted', !settings.soundOn);
    body.classList.toggle('mini', settings.mini);

    if (pipWindow) {
      const pb = pipWindow.document.body;
      pb.dataset.mode = body.dataset.mode;
      pb.dataset.phase = body.dataset.phase;
      pb.className = `${body.className} mini in-pip`;
    }

    document.querySelectorAll('.mode-tab').forEach((b) => {
      const on = b.dataset.mode === mode;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', String(on));
    });
    document.querySelectorAll('.chip').forEach((b) => {
      const on = b.dataset.phase === timer.phase;
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', String(on));
    });
  }

  function renderCycle() {
    const every = settings.longEvery;
    const done = timer.cycleCount === 0 ? 0 : ((timer.cycleCount - 1) % every) + 1;
    let html = '';
    for (let i = 0; i < every; i++) {
      const cls = i < done ? 'done' : (i === done && timer.phase === 'focus' ? 'now' : '');
      html += `<i class="${cls}"></i>`;
    }
    if (el.cycleDots.innerHTML !== html) el.cycleDots.innerHTML = html;
    const left = every - done;
    setText(el.cycleText, left <= 0 ? '次は長い休憩' : `長い休憩まで あと${left}回`);
  }

  function renderCount() {
    const text = `今日の集中: ${stats.count}回`;
    setText(el.todayCount, text);
    setText(el.recordText, text);
  }

  function renderTitle(remaining) {
    const t = timer.running
      ? `${plainTimer(remaining)} ${PHASES[timer.phase].label} – みずいろタイマー`
      : 'みずいろタイマー';
    if (document.title !== t) document.title = t;
    if (pipWindow && pipWindow.document.title !== t) pipWindow.document.title = t;
  }

  function render() {
    const now = new Date();
    const remaining = remainingNow();

    if (settings.mode === 'clock') {
      setText(el.phaseLabel, 'いまの時刻');
      setTimeHTML(formatClock(now));
      const timerInfo = timer.running ? `　・　${PHASES[timer.phase].label} 残り ${plainTimer(remaining)}` : '';
      setText(el.sub, formatDate(now) + timerInfo);
      // 時計モードの水位：1時間かけてゆっくり満ちていく
      setLevel((now.getMinutes() * 60 + now.getSeconds()) / 3600);
    } else {
      const phase = PHASES[timer.phase];
      const label = timer.running ? phase.label
        : (remaining < timer.totalMs ? `${phase.label}・一時停止中` : phase.label);
      setText(el.phaseLabel, label);
      setTimeHTML(formatTimer(remaining));

      let sub;
      if (timer.running) {
        const end = new Date(timer.endAt);
        sub = `終了予定 ${pad(end.getHours())}:${pad(end.getMinutes())}`;
      } else if (remaining < timer.totalMs) {
        sub = '再生ボタンで再開できます';
      } else {
        const how = window.matchMedia('(hover: none)').matches ? '▶ で開始' : 'Space で開始';
        sub = `${Math.round(timer.totalMs / 60000)}分 ・ ${how}`;
      }
      setText(el.sub, sub);

      const progress = 1 - remaining / timer.totalMs;
      // 集中中は水が満ちていき、休憩中はゆっくり引いていく
      setLevel(timer.phase === 'focus' ? progress : 1 - progress);
    }

    renderTitle(remaining);
  }

  function renderAll() {
    syncBodyState();
    renderCycle();
    renderCount();
    render();
  }

  /* =========================================================
     トースト・通知・演出
     ========================================================= */
  let toastTimer = 0;
  function toast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove('show'), 2600);
  }

  function ripple() {
    el.vessel.classList.remove('ripple');
    void el.vessel.offsetWidth;   // アニメーションを再始動
    el.vessel.classList.add('ripple');
    setTimeout(() => el.vessel.classList.remove('ripple'), 1700);
  }

  function popCount() {
    el.todayCount.classList.add('pop');
    setTimeout(() => el.todayCount.classList.remove('pop'), 700);
  }

  function notify(title, bodyText) {
    if (!settings.notifyOn || !('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;
    try {
      const n = new Notification(title, { body: bodyText, silent: true, tag: 'mizuiro-timer' });
      n.onclick = () => { window.focus(); n.close(); };
    } catch { /* 一部環境では new Notification が使えない */ }
  }

  /* =========================================================
     タイマー制御
     ========================================================= */
  let finishTimeout = 0;

  function scheduleFinish() {
    clearTimeout(finishTimeout);
    if (timer.running) {
      // バックグラウンドでも終了時刻ちょうどに処理できるよう個別に予約
      finishTimeout = setTimeout(tick, Math.max(0, timer.endAt - Date.now()) + 30);
    }
  }

  function setPhase(phase, { keepRunning = false } = {}) {
    timer.phase = phase;
    timer.totalMs = durationOf(phase);
    timer.remainingMs = timer.totalMs;
    if (keepRunning) {
      timer.running = true;
      timer.endAt = Date.now() + timer.totalMs;
    } else {
      timer.running = false;
      timer.endAt = 0;
    }
    saveTimer();
    scheduleFinish();
    renderAll();
  }

  function start() {
    if (timer.running) return;
    if (timer.remainingMs <= 0) timer.remainingMs = timer.totalMs;
    timer.running = true;
    timer.endAt = Date.now() + timer.remainingMs;
    saveTimer();
    scheduleFinish();
    renderAll();
  }

  function pause() {
    if (!timer.running) return;
    timer.remainingMs = Math.max(0, timer.endAt - Date.now());
    timer.running = false;
    timer.endAt = 0;
    saveTimer();
    scheduleFinish();
    renderAll();
  }

  const toggle = () => (timer.running ? pause() : start());

  function reset() {
    timer.running = false;
    timer.endAt = 0;
    timer.totalMs = durationOf(timer.phase);
    timer.remainingMs = timer.totalMs;
    saveTimer();
    scheduleFinish();
    renderAll();
  }

  /** 次のフェーズを決める */
  function nextPhaseAfter(phase, completedNaturally) {
    if (phase !== 'focus') return 'focus';
    const n = completedNaturally ? timer.cycleCount : timer.cycleCount + 1;
    return n > 0 && n % settings.longEvery === 0 ? 'long' : 'short';
  }

  /** フェーズ完了（自然終了 or スキップ） */
  function completePhase({ natural, quiet = false }) {
    const finished = timer.phase;

    if (finished === 'focus' && natural) {
      rollDate();
      stats.count += 1;
      saveStats();
      timer.cycleCount += 1;
      popCount();
    }
    const next = nextPhaseAfter(finished, natural);
    if (finished === 'long') timer.cycleCount = 0;

    const autoRun = natural ? settings.autoStart && !quiet : false;
    setPhase(next, { keepRunning: autoRun });

    if (natural && !quiet) {
      playChime(finished === 'focus' ? 'toBreak' : 'toFocus');
      ripple();
      if (finished === 'focus') {
        toast(`おつかれさま！ 今日の集中 ${stats.count}回目 💧`);
        notify('集中おわり', `${PHASES[next].label}の時間です。今日の集中: ${stats.count}回`);
      } else {
        toast('休憩おわり。また、ゆっくりはじめましょう');
        notify('休憩おわり', '集中の時間です。');
      }
    } else if (!natural) {
      toast(`${PHASES[next].label}へスキップしました`);
    }
  }

  function skip() { completePhase({ natural: false }); }

  /** 日付が変わったら今日の回数をリセット */
  function rollDate() {
    const key = todayKey();
    if (stats.date !== key) {
      stats = { date: key, count: 0 };
      saveStats();
      renderCount();
    }
  }

  /* ---------- メインループ ---------- */
  function tick() {
    rollDate();
    if (timer.running && Date.now() >= timer.endAt) {
      completePhase({ natural: true });
    }
    render();
  }

  /* =========================================================
     モード・ミニ・設定
     ========================================================= */
  function setMode(mode) {
    settings.mode = mode;
    saveSettings();
    renderAll();
  }

  function setMini(on) {
    settings.mini = on;
    saveSettings();
    renderAll();
  }

  function setSound(on) {
    settings.soundOn = on;
    el.soundOn.checked = on;
    saveSettings();
    syncBodyState();
    if (on) ensureAudio();
    toast(on ? '音：オン' : '音：オフ');
  }

  function openSettings() {
    fillSettingsForm();
    el.backdrop.hidden = false;
    requestAnimationFrame(() => {
      el.backdrop.classList.add('show');
      el.sheet.classList.add('open');
    });
    el.sheet.setAttribute('aria-hidden', 'false');
    body.classList.add('sheet-open');   // スマホで背面がスクロールしないように
    setTimeout(() => el.closeSettings.focus(), 50);
  }

  function closeSettings() {
    el.backdrop.classList.remove('show');
    el.sheet.classList.remove('open');
    el.sheet.setAttribute('aria-hidden', 'true');
    body.classList.remove('sheet-open');
    setTimeout(() => { el.backdrop.hidden = true; }, 300);
  }

  const isSheetOpen = () => el.sheet.classList.contains('open');

  function fillSettingsForm() {
    el.focusMin.value = settings.focus;
    el.shortMin.value = settings.short;
    el.longMin.value = settings.long;
    el.longEvery.value = settings.longEvery;
    el.autoStart.checked = settings.autoStart;
    el.clockSeconds.checked = settings.clockSeconds;
    el.clockSecondsQuick.checked = settings.clockSeconds;
    el.soundOn.checked = settings.soundOn;
    el.volume.value = settings.volume;
    el.notifyOn.checked = settings.notifyOn && 'Notification' in window && Notification.permission === 'granted';
    markPreset();
  }

  function markPreset() {
    const cur = `${settings.focus},${settings.short},${settings.long}`;
    document.querySelectorAll('.preset').forEach((b) => b.classList.toggle('active', b.dataset.preset === cur));
  }

  const clampInt = (v, min, max, fb) => {
    const n = Math.round(Number(v));
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fb;
  };

  /** 時間設定の変更を反映 */
  function applyDurations(changedPhases) {
    saveSettings();
    markPreset();
    if (changedPhases.includes(timer.phase)) {
      if (timer.running) {
        toast('次のフェーズから新しい時間になります');
      } else {
        timer.totalMs = durationOf(timer.phase);
        timer.remainingMs = timer.totalMs;
        saveTimer();
      }
    }
    renderAll();
  }

  function onDurationInput(input, key, min, max) {
    const val = clampInt(input.value, min, max, settings[key]);
    input.value = val;
    if (val === settings[key]) return;
    settings[key] = val;
    if (key === 'longEvery') { saveSettings(); renderCycle(); return; }
    applyDurations([key]);
  }

  /* =========================================================
     最前面の小窓（Document Picture-in-Picture：Chrome / Edge）
     ========================================================= */
  let pipWindow = null;
  let pipPlaceholder = null;

  async function openPip() {
    if (!('documentPictureInPicture' in window)) return;
    if (pipWindow) { pipWindow.close(); return; }
    try {
      pipWindow = await window.documentPictureInPicture.requestWindow({ width: 300, height: 140 });
    } catch {
      toast('小窓を開けませんでした');
      return;
    }

    // スタイルを小窓にコピー
    document.querySelectorAll('link[rel="stylesheet"]').forEach((link) => {
      const l = pipWindow.document.createElement('link');
      l.rel = 'stylesheet';
      l.href = link.href;
      pipWindow.document.head.appendChild(l);
    });
    const meta = pipWindow.document.createElement('meta');
    meta.setAttribute('charset', 'UTF-8');
    pipWindow.document.head.prepend(meta);

    // アプリ本体を小窓へ移動
    pipPlaceholder = document.createElement('div');
    pipPlaceholder.className = 'pip-placeholder';
    pipPlaceholder.style.cssText = 'position:relative;z-index:1;padding:18px 22px;border-radius:20px;background:rgba(255,255,255,.6);color:#5f8aa3;font-size:14px;letter-spacing:.06em;cursor:pointer;';
    pipPlaceholder.textContent = '小窓で表示中です（クリックで戻す）';
    pipPlaceholder.addEventListener('click', () => pipWindow && pipWindow.close());
    app.replaceWith(pipPlaceholder);
    pipWindow.document.body.appendChild(app);

    pipWindow.addEventListener('keydown', onKeyDown);
    pipWindow.addEventListener('pointerdown', unlockAudio);
    pipWindow.addEventListener('pagehide', () => {
      if (pipPlaceholder) pipPlaceholder.replaceWith(app);
      pipPlaceholder = null;
      pipWindow = null;
      renderAll();
    });

    renderAll();
  }

  /* =========================================================
     イベント
     ========================================================= */
  el.playBtn.addEventListener('click', toggle);
  el.miniPlay.addEventListener('click', toggle);
  el.resetBtn.addEventListener('click', reset);
  el.skipBtn.addEventListener('click', skip);

  document.querySelectorAll('.mode-tab').forEach((b) =>
    b.addEventListener('click', () => setMode(b.dataset.mode)));

  document.querySelectorAll('.chip').forEach((b) =>
    b.addEventListener('click', () => {
      if (b.dataset.phase === timer.phase && !timer.running) return;
      setPhase(b.dataset.phase);
    }));

  el.miniBtn.addEventListener('click', () => setMini(!settings.mini));
  el.miniExit.addEventListener('click', () => setMini(false));
  el.miniModeSwap.addEventListener('click', () => setMode(settings.mode === 'clock' ? 'timer' : 'clock'));
  el.soundBtn.addEventListener('click', () => setSound(!settings.soundOn));

  if ('documentPictureInPicture' in window) {
    el.pipBtn.hidden = false;
    el.pipBtn.addEventListener('click', openPip);
  }

  el.settingsBtn.addEventListener('click', openSettings);
  el.closeSettings.addEventListener('click', closeSettings);
  el.backdrop.addEventListener('click', closeSettings);

  el.focusMin.addEventListener('change', () => onDurationInput(el.focusMin, 'focus', 1, 180));
  el.shortMin.addEventListener('change', () => onDurationInput(el.shortMin, 'short', 1, 60));
  el.longMin.addEventListener('change', () => onDurationInput(el.longMin, 'long', 1, 120));
  el.longEvery.addEventListener('change', () => onDurationInput(el.longEvery, 'longEvery', 2, 12));

  /* ---------- 数値の −／＋ ステッパー（長押しで連続変更） ---------- */
  function stepInput(btn) {
    const input = $(btn.dataset.target);
    if (!input) return;
    const min = Number(input.min), max = Number(input.max);
    const cur = Number(input.value) || min;
    const next = Math.min(max, Math.max(min, cur + Number(btn.dataset.step)));
    if (next === cur) return;
    input.value = next;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }

  document.querySelectorAll('.step-btn').forEach((btn) => {
    let holdDelay = 0;
    let holdRepeat = 0;
    let held = false;
    const stopHold = () => { clearTimeout(holdDelay); clearInterval(holdRepeat); };

    btn.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      held = false;
      stopHold();
      holdDelay = setTimeout(() => {
        held = true;
        holdRepeat = setInterval(() => stepInput(btn), 90);
      }, 420);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => btn.addEventListener(ev, stopHold));
    btn.addEventListener('contextmenu', (e) => e.preventDefault());   // 長押しメニューを出さない
    btn.addEventListener('click', () => {
      if (held) { held = false; return; }   // 長押し後のクリックは二重カウントしない
      stepInput(btn);
    });
  });

  document.querySelectorAll('.preset').forEach((b) =>
    b.addEventListener('click', () => {
      const [f, s, l] = b.dataset.preset.split(',').map(Number);
      settings.focus = f; settings.short = s; settings.long = l;
      fillSettingsForm();
      applyDurations(['focus', 'short', 'long']);
      toast(`集中${f}分・休憩${s}分・長い休憩${l}分にしました`);
    }));

  el.autoStart.addEventListener('change', () => { settings.autoStart = el.autoStart.checked; saveSettings(); });

  const onSecondsChange = (src) => {
    settings.clockSeconds = src.checked;
    el.clockSeconds.checked = src.checked;
    el.clockSecondsQuick.checked = src.checked;
    saveSettings();
    render();
  };
  el.clockSeconds.addEventListener('change', () => onSecondsChange(el.clockSeconds));
  el.clockSecondsQuick.addEventListener('change', () => onSecondsChange(el.clockSecondsQuick));

  el.soundOn.addEventListener('change', () => setSound(el.soundOn.checked));
  el.volume.addEventListener('input', () => { settings.volume = Number(el.volume.value); saveSettings(); });
  el.volume.addEventListener('change', () => playChime('test', true));
  el.testSound.addEventListener('click', () => playChime('toBreak', true));

  el.notifyOn.addEventListener('change', async () => {
    if (!el.notifyOn.checked) { settings.notifyOn = false; saveSettings(); return; }
    if (!('Notification' in window)) {
      el.notifyOn.checked = false;
      toast('このブラウザは通知に対応していません');
      return;
    }
    let perm = Notification.permission;
    if (perm === 'default') perm = await Notification.requestPermission();
    const ok = perm === 'granted';
    el.notifyOn.checked = ok;
    settings.notifyOn = ok;
    saveSettings();
    toast(ok ? 'デスクトップ通知：オン' : '通知が許可されていません（ブラウザの設定から許可できます）');
  });

  el.resetCount.addEventListener('click', () => {
    stats = { date: todayKey(), count: 0 };
    saveStats();
    renderCount();
    toast('今日の回数をリセットしました');
  });

  /* ---------- キーボードショートカット ---------- */
  function onKeyDown(e) {
    const tag = (e.target && e.target.tagName) || '';
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag) || e.ctrlKey || e.metaKey || e.altKey) return;

    if (e.key === 'Escape' && isSheetOpen()) { closeSettings(); return; }
    if (isSheetOpen()) return;

    switch (e.key) {
      case ' ':
      case 'Spacebar':
        if (tag === 'BUTTON') return;   // ボタン上のSpaceはボタン自身に任せる
        e.preventDefault();
        if (settings.mode !== 'timer') setMode('timer');
        toggle();
        break;
      case 'r': case 'R': reset(); break;
      case 'n': case 'N': skip(); break;
      case 'm': case 'M': setMini(!settings.mini); break;
      case 's': case 'S': setSound(!settings.soundOn); break;
      case 't': case 'T': setMode(settings.mode === 'clock' ? 'timer' : 'clock'); break;
      default: break;
    }
  }
  window.addEventListener('keydown', onKeyDown);

  // 別タブ・別窓での変更を反映
  window.addEventListener('storage', (e) => {
    if (e.key === KEYS.stats) {
      stats = store.get(KEYS.stats, { date: todayKey(), count: 0 });
      renderCount();
    }
  });

  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });

  /* =========================================================
     起動
     ========================================================= */
  function init() {
    // 古い／壊れた保存データを補正
    if (!PHASES[timer.phase]) timer.phase = 'focus';
    if (!['clock', 'timer'].includes(settings.mode)) settings.mode = 'timer';
    timer.totalMs = timer.totalMs > 0 ? timer.totalMs : durationOf(timer.phase);
    if (!(timer.remainingMs >= 0) || timer.remainingMs > timer.totalMs) timer.remainingMs = timer.totalMs;

    rollDate();

    // 閉じている間にタイマーが終わっていたら、静かに次へ進める
    if (timer.running && Date.now() >= timer.endAt) {
      completePhase({ natural: true, quiet: true });
      toast('前回のタイマーは終了していました');
    }

    fillSettingsForm();
    renderAll();
    scheduleFinish();
    setInterval(tick, 250);
  }

  init();
})();
