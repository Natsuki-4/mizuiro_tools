/* =========================================================
   水色おでかけ帳 ｜ Mizuiro Studio
   HTML / CSS / Vanilla JS のみ。データは localStorage に自動保存。
   ========================================================= */
(() => {
  'use strict';

  // ---------- 定数 ----------
  const STORAGE_KEY = 'mizuiro-trip:v1';
  const APP_ID = 'mizuiro-trip';

  const COLORS = [
    { value: '#6cc2ea', name: 'そら' },
    { value: '#4fb3d9', name: 'うみ' },
    { value: '#7fd6d6', name: 'ラムネ' },
    { value: '#9cc9f5', name: 'ブルーモーメント' },
    { value: '#a7b9f0', name: 'ラベンダーブルー' },
    { value: '#8fdcc4', name: 'ミントソーダ' },
    { value: '#b5dff2', name: 'こおり' },
    { value: '#3d97c9', name: 'ふかい青' },
  ];
  const ICONS = ['🌊', '☁️', '🐳', '🫧', '🚃', '⛵', '🏖️', '🧊', '🩵', '🌙', '🐚', '🍧', '🌿', '📷', '☕', '🗺️'];
  const DEFAULT_CATEGORIES = ['きほん', '衣類', '身だしなみ', 'ガジェット', 'おたのしみ', 'その他'];
  const MOODS = ['😊 たのしい', '😌 のんびり', '🥹 じーん', '🤩 わくわく', '😴 つかれた'];
  const WEATHERS = ['☀️ 晴れ', '⛅ くもり時々晴れ', '☁️ くもり', '🌧️ 雨', '❄️ 雪'];
  const MEMO_KEYS = ['best', 'words', 'next', 'blue', 'free'];
  const WEEK = ['日', '月', '火', '水', '木', '金', '土'];

  // ---------- 小さなユーティリティ ----------
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  const escapeHtml = (s) => String(s ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  const pad = (n) => String(n).padStart(2, '0');
  const toISODate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

  const parseDate = (str) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(str || '')) return null;
    const [y, m, d] = str.split('-').map(Number);
    const date = new Date(y, m - 1, d);
    return isNaN(date) ? null : date;
  };

  const fmtDay = (d, withYear) =>
    `${withYear ? d.getFullYear() + '/' : ''}${d.getMonth() + 1}/${d.getDate()}（${WEEK[d.getDay()]}）`;

  function formatRange(start, end) {
    const s = parseDate(start);
    const e = parseDate(end);
    if (!s && !e) return '日付未定';
    if (s && (!e || start === end)) return fmtDay(s, true);
    if (!s && e) return `〜 ${fmtDay(e, true)}`;
    const nights = Math.round((e - s) / 86400000);
    const sameYear = s.getFullYear() === e.getFullYear();
    const range = `${fmtDay(s, true)} 〜 ${fmtDay(e, !sameYear)}`;
    return nights > 0 ? `${range}　${nights}泊${nights + 1}日` : range;
  }

  function debounce(fn, ms) {
    let t;
    return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
  }

  // ---------- データ ----------
  const emptyMemory = () => ({ mood: '', weather: '', best: '', words: '', next: '', blue: '', free: '' });

  function createTrip(fields = {}) {
    const now = Date.now();
    return {
      id: uid(),
      title: fields.title || '新しいおでかけ',
      startDate: fields.startDate || '',
      endDate: fields.endDate || '',
      desc: fields.desc || '',
      color: fields.color || COLORS[0].value,
      icon: fields.icon || ICONS[0],
      createdAt: now,
      updatedAt: now,
      schedule: [],
      items: [],
      memory: emptyMemory(),
    };
  }

  function createSampleTrip() {
    // 次の土曜日〜日曜日を日付にする
    const today = new Date();
    const sat = new Date(today);
    sat.setDate(today.getDate() + ((6 - today.getDay() + 7) % 7 || 7));
    const sun = new Date(sat);
    sun.setDate(sat.getDate() + 1);
    const d1 = toISODate(sat);
    const d2 = toISODate(sun);

    const trip = createTrip({
      title: '水色の海と空のさんぽ',
      startDate: d1,
      endDate: d2,
      desc: '海辺の街で、水色をあつめる小さな1泊旅（サンプル）',
      color: '#6cc2ea',
      icon: '🌊',
    });

    const s = (time, date, title, place, memo, done = false) =>
      ({ id: uid(), time, date, title, place, memo, done });
    trip.schedule = [
      s('08:30', d1, '駅で待ち合わせ・電車で海へ', '最寄り駅 → 海辺の駅', '窓側の席を取りたい。車窓の海が見えたら写真を1枚。', true),
      s('10:30', d1, '海岸をのんびりおさんぽ', 'しろい砂浜の海岸', '貝がらひろい。水色のシーグラスを探す🫧'),
      s('12:30', d1, '海が見えるカフェでランチ', 'ガラス張りのカフェ', 'クリームソーダは絶対に頼む！'),
      s('15:00', d1, '水族館でクラゲを見る', '小さな水族館', 'クラゲの水槽の前で、ぼーっとする時間をつくる。'),
      s('18:00', d1, '宿にチェックイン・夕焼けを見る', 'オーシャンビューの宿', ''),
      s('09:00', d2, '朝の港を散歩して帰路へ', '港の朝市', 'おみやげに水色のグラスを探す'),
    ];

    const it = (name, category, checked = false) => ({ id: uid(), name, category, checked });
    trip.items = [
      it('おさいふ', 'きほん', true),
      it('スマホ・充電器', 'きほん', true),
      it('交通系ICカード', 'きほん'),
      it('うすでのカーディガン', '衣類'),
      it('水色のワンピース', '衣類', true),
      it('歩きやすいサンダル', '衣類'),
      it('日焼け止め', '身だしなみ'),
      it('ハンカチ・ティッシュ', '身だしなみ', true),
      it('カメラ', 'ガジェット'),
      it('モバイルバッテリー', 'ガジェット'),
      it('文庫本', 'おたのしみ'),
      it('シーグラスを入れる小びん', 'おたのしみ'),
    ];

    trip.memory = {
      ...emptyMemory(),
      best: '（サンプル）夕方、海と空の境目がわからなくなるくらい、ぜんぶが水色だった瞬間。',
      blue: '空、海、クリームソーダ、クラゲの水槽、シーグラス',
    };
    return trip;
  }

  function normalizeTrip(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const str = (v, max = 2000) => (typeof v === 'string' ? v.slice(0, max) : '');
    const trip = createTrip({
      title: str(raw.title, 100) || '読み込んだしおり',
      startDate: parseDate(raw.startDate) ? raw.startDate : '',
      endDate: parseDate(raw.endDate) ? raw.endDate : '',
      desc: str(raw.desc, 200),
      color: /^#[0-9a-fA-F]{6}$/.test(raw.color || '') ? raw.color : COLORS[0].value,
      icon: str(raw.icon, 8) || ICONS[0],
    });
    if (typeof raw.id === 'string' && raw.id) trip.id = raw.id;
    if (Number.isFinite(raw.createdAt)) trip.createdAt = raw.createdAt;
    if (Number.isFinite(raw.updatedAt)) trip.updatedAt = raw.updatedAt;

    trip.schedule = (Array.isArray(raw.schedule) ? raw.schedule : [])
      .filter((x) => x && typeof x === 'object')
      .map((x) => ({
        id: typeof x.id === 'string' && x.id ? x.id : uid(),
        time: /^\d{2}:\d{2}$/.test(x.time || '') ? x.time : '',
        date: parseDate(x.date) ? x.date : '',
        title: str(x.title, 100) || '（無題の予定）',
        place: str(x.place, 100),
        memo: str(x.memo, 1000),
        done: !!x.done,
      }));

    trip.items = (Array.isArray(raw.items) ? raw.items : [])
      .filter((x) => x && typeof x === 'object' && str(x.name))
      .map((x) => ({
        id: typeof x.id === 'string' && x.id ? x.id : uid(),
        name: str(x.name, 100),
        category: str(x.category, 30) || 'その他',
        checked: !!x.checked,
      }));

    const m = raw.memory && typeof raw.memory === 'object' ? raw.memory : {};
    trip.memory = emptyMemory();
    ['mood', 'weather', ...MEMO_KEYS].forEach((k) => { trip.memory[k] = str(m[k], 10000); });
    return trip;
  }

  // ---------- 状態と保存 ----------
  let state = { trips: [], activeId: null, activeTab: 'schedule' };

  function load() {
    let raw = null;
    try { raw = localStorage.getItem(STORAGE_KEY); } catch (e) { /* 使えない環境 */ }
    if (raw === null) {
      // 初回起動：サンプルを1件
      const sample = createSampleTrip();
      state = { trips: [sample], activeId: sample.id, activeTab: 'schedule' };
      save();
      return;
    }
    try {
      const data = JSON.parse(raw);
      state.trips = (Array.isArray(data.trips) ? data.trips : []).map(normalizeTrip).filter(Boolean);
      state.activeId = data.activeId;
      state.activeTab = ['schedule', 'items', 'memory'].includes(data.activeTab) ? data.activeTab : 'schedule';
    } catch (e) {
      console.warn('保存データの読み込みに失敗しました', e);
      state.trips = [];
    }
    if (!state.trips.some((t) => t.id === state.activeId)) {
      state.activeId = state.trips[0]?.id ?? null;
    }
  }

  let storageWarned = false;
  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        app: APP_ID, version: 1,
        trips: state.trips, activeId: state.activeId, activeTab: state.activeTab,
      }));
    } catch (e) {
      if (!storageWarned) {
        storageWarned = true;
        toast('⚠️ ブラウザに保存できませんでした。JSONで書き出しておいてね');
      }
    }
  }

  const activeTrip = () => state.trips.find((t) => t.id === state.activeId) || null;

  function touch(trip) {
    trip.updatedAt = Date.now();
    save();
  }

  // ---------- トースト ----------
  let toastTimer;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
  }

  // ---------- 確認ダイアログ（Promise） ----------
  function confirmDialog({ title, text, buttons }) {
    const dlg = $('#confirmModal');
    $('#confirmTitle').textContent = title;
    $('#confirmText').textContent = text;
    const actions = $('#confirmActions');
    actions.innerHTML = '';
    buttons.forEach((b) => {
      const btn = document.createElement('button');
      btn.className = `btn ${b.cls || 'btn-ghost'}`;
      btn.value = b.value;
      btn.textContent = b.label;
      actions.appendChild(btn);
    });
    dlg.returnValue = '';
    return new Promise((resolve) => {
      dlg.addEventListener('close', () => resolve(dlg.returnValue), { once: true });
      dlg.showModal();
      actions.querySelector('button')?.focus();
    });
  }

  // =========================================================
  //  描画：サイドバー
  // =========================================================
  function renderList() {
    const list = $('#tripList');
    $('#tripCount').textContent = `${state.trips.length}件`;

    if (state.trips.length === 0) {
      list.innerHTML = `
        <li class="placeholder">
          <span class="ph-icon">🫧</span>
          まだしおりがありません<br>
          <button class="btn btn-ghost btn-sm" id="btnAddSample" style="margin-top:10px">サンプルを追加してみる</button>
        </li>`;
      return;
    }

    list.innerHTML = state.trips.map((t) => {
      const total = t.items.length;
      const done = t.items.filter((i) => i.checked).length;
      const hasMemory = MEMO_KEYS.some((k) => t.memory[k].trim());
      return `
        <li class="trip-card ${t.id === state.activeId ? 'is-active' : ''}" data-id="${t.id}" style="--accent:${t.color}" tabindex="0">
          <div class="trip-card-icon">${escapeHtml(t.icon)}</div>
          <div class="trip-card-body">
            <p class="trip-card-title">${escapeHtml(t.title)}</p>
            <p class="trip-card-date">${escapeHtml(formatRange(t.startDate, t.endDate))}</p>
            <div class="trip-card-meta">
              <span class="mini-tag">🗺️ ${t.schedule.length}</span>
              <span class="mini-tag">🎒 ${done}/${total}</span>
              ${hasMemory ? '<span class="mini-tag">📷 思い出あり</span>' : ''}
            </div>
          </div>
          <div class="trip-card-actions">
            <button class="icon-btn" data-action="duplicate" title="複製する" aria-label="複製する">⧉</button>
            <button class="icon-btn danger" data-action="delete" title="削除する" aria-label="削除する">🗑</button>
          </div>
        </li>`;
    }).join('');
  }

  // =========================================================
  //  描画：詳細
  // =========================================================
  function renderDetail() {
    const trip = activeTrip();
    $('#emptyView').hidden = !!trip;
    $('#detailView').hidden = !trip;
    if (!trip) return;

    $('#detailView').style.setProperty('--accent', trip.color);
    $('#detailIcon').textContent = trip.icon;
    $('#detailTitle').textContent = trip.title;
    // 「日付」と「◯泊◯日」がそれぞれ途中で改行されないように分けて表示
    $('#detailDate').innerHTML = '🗓 ' + formatRange(trip.startDate, trip.endDate)
      .split('　').map((part) => `<span class="nowrap">${escapeHtml(part)}</span>`).join('　');
    $('#detailDesc').textContent = trip.desc;

    renderTabs();
    renderSchedule();
    renderItems();
    renderMemory();
  }

  function renderTabs() {
    const tabs = $$('.tab');
    const idx = tabs.findIndex((t) => t.dataset.tab === state.activeTab);
    tabs.forEach((t, i) => {
      t.classList.toggle('is-active', i === idx);
      t.setAttribute('aria-selected', i === idx);
    });
    $('#tabIndicator').style.transform = `translateX(${idx * 100}%)`;
    ['schedule', 'items', 'memory'].forEach((name) => {
      $(`#panel-${name}`).hidden = name !== state.activeTab;
    });
  }

  // ---------- ① 予定 ----------
  function renderSchedule() {
    const trip = activeTrip();
    const list = $('#scheduleList');
    if (!trip.schedule.length) {
      list.innerHTML = `
        <li class="placeholder">
          <span class="ph-icon">🗺️</span>
          まだ予定がありません。<br>「＋ 予定を追加」から行きたい場所を書きこもう。
        </li>`;
      return;
    }
    const multiDay = trip.startDate && trip.endDate && trip.startDate !== trip.endDate;
    list.innerHTML = trip.schedule.map((s, i) => {
      const d = parseDate(s.date);
      const dateLabel = d && (multiDay || s.date !== trip.startDate) ? fmtDay(d, false) : '';
      return `
        <li class="sch-item ${s.done ? 'is-done' : ''}" data-id="${s.id}" draggable="true">
          <button class="sch-dot" data-action="toggle" title="${s.done ? '未完了に戻す' : '行った！にする'}">${s.done ? '✓' : i + 1}</button>
          <div class="sch-card" data-action="edit">
            <div class="sch-top">
              ${dateLabel || s.time ? `<span class="sch-time">${escapeHtml([dateLabel, s.time].filter(Boolean).join(' '))}</span>` : ''}
              <p class="sch-title">${escapeHtml(s.title)}</p>
            </div>
            ${s.place ? `<p class="sch-place">📍 ${escapeHtml(s.place)}</p>` : ''}
            ${s.memo ? `<p class="sch-memo">${escapeHtml(s.memo)}</p>` : ''}
          </div>
          <div class="sch-actions">
            <div class="sch-actions-row">
              <button class="icon-btn" data-action="up" title="上へ" aria-label="上へ" ${i === 0 ? 'disabled' : ''}>▲</button>
              <button class="icon-btn" data-action="down" title="下へ" aria-label="下へ" ${i === trip.schedule.length - 1 ? 'disabled' : ''}>▼</button>
            </div>
            <div class="sch-actions-row">
              <button class="icon-btn" data-action="edit" title="編集" aria-label="編集">✎</button>
              <button class="icon-btn danger" data-action="delete" title="削除" aria-label="削除">🗑</button>
            </div>
          </div>
        </li>`;
    }).join('');
  }

  // ---------- ② 持ち物 ----------
  function categoryOrder(cats) {
    const known = DEFAULT_CATEGORIES.filter((c) => cats.includes(c) && c !== 'その他');
    const others = cats.filter((c) => !DEFAULT_CATEGORIES.includes(c));
    const tail = cats.includes('その他') ? ['その他'] : [];
    return [...known, ...others, ...tail];
  }

  function renderItems() {
    const trip = activeTrip();
    const total = trip.items.length;
    const done = trip.items.filter((i) => i.checked).length;
    const pct = total ? Math.round((done / total) * 100) : 0;

    $('#progressFill').style.width = pct + '%';
    $('#progressText').textContent = pct + '%';
    $('#itemsSummary').textContent = total ? `${done} / ${total} 個 準備できました` : 'まだ持ち物がありません';
    $('#completeMsg').hidden = !(total > 0 && done === total);

    // カテゴリ候補
    const usedCats = [...new Set(trip.items.map((i) => i.category))];
    const allCats = [...new Set([...DEFAULT_CATEGORIES, ...usedCats])];
    $('#categoryOptions').innerHTML = allCats.map((c) => `<option value="${escapeHtml(c)}">`).join('');

    const box = $('#itemGroups');
    if (!total) {
      box.innerHTML = `
        <div class="placeholder" style="grid-column:1/-1">
          <span class="ph-icon">🎒</span>
          持ち物を追加すると、カテゴリごとにまとまって表示されます。
        </div>`;
      return;
    }

    box.innerHTML = categoryOrder(usedCats).map((cat) => {
      const items = trip.items.filter((i) => i.category === cat);
      const d = items.filter((i) => i.checked).length;
      return `
        <section class="item-group ${d === items.length ? 'is-complete' : ''}">
          <div class="item-group-head">
            <h4 class="item-group-title">${escapeHtml(cat)}</h4>
            <span class="item-group-count">${d}/${items.length}</span>
          </div>
          <ul class="check-list">
            ${items.map((it) => `
              <li class="check-item" data-id="${it.id}">
                <label>
                  <input type="checkbox" ${it.checked ? 'checked' : ''}>
                  <span class="check-box"></span>
                  <span class="check-name">${escapeHtml(it.name)}</span>
                </label>
                <button class="icon-btn danger" data-action="delete-item" title="削除" aria-label="${escapeHtml(it.name)}を削除">✕</button>
              </li>`).join('')}
          </ul>
        </section>`;
    }).join('');
  }

  function sparkle(x, y) {
    const glyphs = ['✦', '✧', '·', '🫧', '✦'];
    for (let i = 0; i < 7; i++) {
      const s = document.createElement('span');
      s.className = 'sparkle';
      s.textContent = glyphs[i % glyphs.length];
      const angle = (Math.PI * 2 * i) / 7;
      s.style.left = x + 'px';
      s.style.top = y + 'px';
      s.style.color = ['#6cc2ea', '#9fd8f3', '#3fa9dc'][i % 3];
      s.style.setProperty('--dx', Math.cos(angle) * 34 + 'px');
      s.style.setProperty('--dy', Math.sin(angle) * 34 + 'px');
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 850);
    }
  }

  // ---------- ③ 思い出 ----------
  function renderChips(container, options, current, key) {
    container.innerHTML = options.map((o) =>
      `<button type="button" class="chip ${o === current ? 'is-on' : ''}" data-key="${key}" data-value="${escapeHtml(o)}">${escapeHtml(o)}</button>`
    ).join('');
  }

  function renderMemory() {
    const trip = activeTrip();
    renderChips($('#moodGroup'), MOODS, trip.memory.mood, 'mood');
    renderChips($('#weatherGroup'), WEATHERS, trip.memory.weather, 'weather');
    $$('[data-memo]').forEach((ta) => {
      const v = trip.memory[ta.dataset.memo] || '';
      if (ta.value !== v) ta.value = v;
    });
  }

  let badgeTimer;
  function flashSaved() {
    const b = $('#savedBadge');
    b.classList.add('show');
    clearTimeout(badgeTimer);
    badgeTimer = setTimeout(() => b.classList.remove('show'), 1500);
  }

  // =========================================================
  //  しおり作成・編集モーダル
  // =========================================================
  let tripModalMode = 'create';
  let pickedColor = COLORS[0].value;
  let pickedIcon = ICONS[0];

  function renderPickers() {
    $('#colorSwatches').innerHTML = COLORS.map((c) =>
      `<button type="button" class="swatch ${c.value === pickedColor ? 'is-on' : ''}" data-color="${c.value}" style="background:${c.value}" title="${c.name}" aria-label="${c.name}"></button>`
    ).join('');
    $('#iconPicks').innerHTML = ICONS.map((ic) =>
      `<button type="button" class="icon-pick ${ic === pickedIcon ? 'is-on' : ''}" data-icon="${ic}">${ic}</button>`
    ).join('');
  }

  function openTripModal(mode) {
    tripModalMode = mode;
    const trip = mode === 'edit' ? activeTrip() : null;
    $('#tripModalTitle').textContent = mode === 'edit' ? 'しおりを編集' : '🩵 新しいしおり';
    $('#tripSubmit').textContent = mode === 'edit' ? '保存する' : '作成する';
    $('#tripTitle').value = trip?.title ?? '';
    $('#tripStart').value = trip?.startDate ?? '';
    $('#tripEnd').value = trip?.endDate ?? '';
    $('#tripDesc').value = trip?.desc ?? '';
    pickedColor = trip?.color ?? COLORS[Math.floor(Math.random() * COLORS.length)].value;
    pickedIcon = trip?.icon ?? ICONS[0];
    renderPickers();
    $('#tripModal').showModal();
    $('#tripTitle').focus();
  }

  function submitTripForm(e) {
    e.preventDefault();
    const title = $('#tripTitle').value.trim();
    if (!title) { $('#tripTitle').focus(); return; }
    let start = $('#tripStart').value;
    let end = $('#tripEnd').value;
    if (start && end && end < start) [start, end] = [end, start];
    const fields = { title, startDate: start, endDate: end, desc: $('#tripDesc').value.trim(), color: pickedColor, icon: pickedIcon };

    if (tripModalMode === 'edit') {
      const trip = activeTrip();
      Object.assign(trip, fields);
      touch(trip);
      toast('しおりを更新しました');
    } else {
      const trip = createTrip(fields);
      state.trips.unshift(trip);
      state.activeId = trip.id;
      state.activeTab = 'schedule';
      save();
      toast('✨ しおりを作りました');
      // モーダルを閉じたあと（フォーカスが戻ったあと）にスクロール
      setTimeout(scrollToDetailOnMobile, 80);
    }
    $('#tripModal').close();
    renderAll();
  }

  // =========================================================
  //  予定モーダル
  // =========================================================
  let editingScheduleId = null;

  function openScheduleModal(id = null) {
    const trip = activeTrip();
    editingScheduleId = id;
    const s = id ? trip.schedule.find((x) => x.id === id) : null;
    $('#scheduleModalTitle').textContent = s ? '予定を編集' : '予定を追加';
    $('#schSubmit').textContent = s ? '保存する' : '追加する';
    $('#schTime').value = s?.time ?? '';
    // 新規のときは、直前の予定の日付 → しおりの開始日 を初期値に
    const last = trip.schedule[trip.schedule.length - 1];
    $('#schDate').value = s ? s.date : (last?.date || trip.startDate || '');
    $('#schTitle').value = s?.title ?? '';
    $('#schPlace').value = s?.place ?? '';
    $('#schMemo').value = s?.memo ?? '';
    $('#scheduleModal').showModal();
    $('#schTitle').focus();
  }

  function submitScheduleForm(e) {
    e.preventDefault();
    const trip = activeTrip();
    const title = $('#schTitle').value.trim();
    if (!title) { $('#schTitle').focus(); return; }
    const fields = {
      time: $('#schTime').value,
      date: $('#schDate').value,
      title,
      place: $('#schPlace').value.trim(),
      memo: $('#schMemo').value.trim(),
    };
    if (editingScheduleId) {
      const s = trip.schedule.find((x) => x.id === editingScheduleId);
      if (s) Object.assign(s, fields);
      toast('予定を更新しました');
    } else {
      trip.schedule.push({ id: uid(), done: false, ...fields });
      toast('予定を追加しました');
    }
    touch(trip);
    $('#scheduleModal').close();
    renderSchedule();
    renderList();
  }

  function moveSchedule(fromIdx, toIdx) {
    const trip = activeTrip();
    if (toIdx < 0 || toIdx >= trip.schedule.length || fromIdx === toIdx) return;
    const [item] = trip.schedule.splice(fromIdx, 1);
    trip.schedule.splice(toIdx, 0, item);
    touch(trip);
    renderSchedule();
  }

  // =========================================================
  //  書き出し／読み込み
  // =========================================================
  function download(filename, data) {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const safeName = (s) => s.replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 40) || 'shiori';
  const stamp = () => { const d = new Date(); return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`; };

  function exportTrips(trips, filename) {
    if (!trips.length) { toast('書き出すしおりがありません'); return; }
    download(filename, { app: APP_ID, version: 1, exportedAt: new Date().toISOString(), trips });
    toast(`⤓ ${trips.length}件のしおりを書き出しました`);
  }

  async function importFile(file) {
    let data;
    try {
      data = JSON.parse(await file.text());
    } catch (e) {
      toast('⚠️ JSONファイルとして読み込めませんでした');
      return;
    }
    let list;
    if (Array.isArray(data)) list = data;
    else if (data && Array.isArray(data.trips)) list = data.trips;
    else if (data && typeof data === 'object' && 'title' in data) list = [data];
    else list = [];
    const trips = list.map(normalizeTrip).filter(Boolean);
    if (!trips.length) { toast('⚠️ 読み込めるしおりが見つかりませんでした'); return; }

    const choice = await confirmDialog({
      title: 'しおりを読み込む',
      text: `「${file.name}」から ${trips.length}件 のしおりが見つかりました。\nどうやって読み込みますか？`,
      buttons: [
        { label: 'キャンセル', value: 'cancel' },
        { label: 'すべて置き換える', value: 'replace', cls: 'btn-ghost' },
        { label: '今のしおりに追加', value: 'add', cls: 'btn-primary' },
      ],
    });

    if (choice === 'add') {
      const ids = new Set(state.trips.map((t) => t.id));
      trips.forEach((t) => {
        if (ids.has(t.id)) t.id = uid();
        ids.add(t.id);
      });
      state.trips = [...trips, ...state.trips];
    } else if (choice === 'replace') {
      const ok = await confirmDialog({
        title: '本当に置き換えますか？',
        text: '今ブラウザに保存されているしおりはすべて消えて、読み込んだ内容に入れ替わります。',
        buttons: [
          { label: 'やめておく', value: 'no' },
          { label: '置き換える', value: 'yes', cls: 'btn-danger' },
        ],
      });
      if (ok !== 'yes') return;
      state.trips = trips;
    } else {
      return;
    }
    state.activeId = trips[0].id;
    save();
    renderAll();
    toast(`⤒ ${trips.length}件のしおりを読み込みました`);
  }

  // =========================================================
  //  イベント
  // =========================================================
  function bindEvents() {
    // 新規作成
    $('#btnNewTrip').addEventListener('click', () => openTripModal('create'));
    $('#btnEditTrip').addEventListener('click', () => openTripModal('edit'));
    $('#tripForm').addEventListener('submit', submitTripForm);

    $('#colorSwatches').addEventListener('click', (e) => {
      const b = e.target.closest('[data-color]');
      if (!b) return;
      pickedColor = b.dataset.color;
      renderPickers();
    });
    $('#iconPicks').addEventListener('click', (e) => {
      const b = e.target.closest('[data-icon]');
      if (!b) return;
      pickedIcon = b.dataset.icon;
      renderPickers();
    });

    // モーダルの閉じるボタン & 背景クリックで閉じる
    $$('dialog').forEach((dlg) => {
      dlg.addEventListener('click', (e) => {
        if (e.target.closest('[data-close]')) { dlg.close(); return; }
        if (e.target === dlg) {
          const r = dlg.getBoundingClientRect();
          const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
          if (!inside) dlg.close();
        }
      });
    });

    // しおり一覧
    const list = $('#tripList');
    list.addEventListener('click', async (e) => {
      if (e.target.closest('#btnAddSample')) {
        const sample = createSampleTrip();
        state.trips.unshift(sample);
        state.activeId = sample.id;
        save();
        renderAll();
        toast('サンプルのしおりを追加しました');
        return;
      }
      const card = e.target.closest('.trip-card');
      if (!card) return;
      const id = card.dataset.id;
      const trip = state.trips.find((t) => t.id === id);
      const action = e.target.closest('[data-action]')?.dataset.action;

      if (action === 'duplicate') {
        const copy = normalizeTrip(JSON.parse(JSON.stringify(trip)));
        copy.id = uid();
        copy.title = `${trip.title}（コピー）`;
        copy.createdAt = copy.updatedAt = Date.now();
        copy.schedule.forEach((s) => { s.id = uid(); s.done = false; });
        copy.items.forEach((i) => { i.id = uid(); i.checked = false; });
        copy.memory = emptyMemory();
        const idx = state.trips.indexOf(trip);
        state.trips.splice(idx + 1, 0, copy);
        state.activeId = copy.id;
        save();
        renderAll();
        toast('⧉ 複製しました（チェックと思い出メモはまっさらです）');
        return;
      }
      if (action === 'delete') {
        const ok = await confirmDialog({
          title: 'しおりを削除',
          text: `「${trip.title}」を削除しますか？\n予定・持ち物・思い出メモもすべて消えます。`,
          buttons: [
            { label: 'やめておく', value: 'no' },
            { label: '削除する', value: 'yes', cls: 'btn-danger' },
          ],
        });
        if (ok !== 'yes') return;
        const idx = state.trips.indexOf(trip);
        state.trips.splice(idx, 1);
        if (state.activeId === id) {
          state.activeId = (state.trips[idx] || state.trips[idx - 1])?.id ?? null;
        }
        save();
        renderAll();
        toast('しおりを削除しました');
        return;
      }
      if (state.activeId !== id) {
        state.activeId = id;
        save();
        renderAll();
        scrollToDetailOnMobile();
      }
    });
    list.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('trip-card')) {
        e.preventDefault();
        e.target.click();
      }
    });

    // タブ
    $$('.tab').forEach((tab) => tab.addEventListener('click', () => {
      state.activeTab = tab.dataset.tab;
      save();
      renderTabs();
    }));

    // ① 予定
    $('#btnAddSchedule').addEventListener('click', () => openScheduleModal());
    $('#scheduleForm').addEventListener('submit', submitScheduleForm);

    const sch = $('#scheduleList');
    sch.addEventListener('click', async (e) => {
      const li = e.target.closest('.sch-item');
      const action = e.target.closest('[data-action]')?.dataset.action;
      if (!li || !action) return;
      const trip = activeTrip();
      const idx = trip.schedule.findIndex((s) => s.id === li.dataset.id);
      const item = trip.schedule[idx];

      if (action === 'edit') openScheduleModal(item.id);
      else if (action === 'up') moveSchedule(idx, idx - 1);
      else if (action === 'down') moveSchedule(idx, idx + 1);
      else if (action === 'toggle') {
        item.done = !item.done;
        touch(trip);
        renderSchedule();
      } else if (action === 'delete') {
        const ok = await confirmDialog({
          title: '予定を削除',
          text: `「${item.title}」を削除しますか？`,
          buttons: [
            { label: 'やめておく', value: 'no' },
            { label: '削除する', value: 'yes', cls: 'btn-danger' },
          ],
        });
        if (ok !== 'yes') return;
        trip.schedule.splice(idx, 1);
        touch(trip);
        renderSchedule();
        renderList();
      }
    });

    // ドラッグ＆ドロップで並び替え
    let dragId = null;
    const clearDropMarks = () => $$('.sch-item', sch).forEach((el) => el.classList.remove('drop-before', 'drop-after'));
    sch.addEventListener('dragstart', (e) => {
      const li = e.target.closest('.sch-item');
      if (!li) return;
      dragId = li.dataset.id;
      li.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
      try { e.dataTransfer.setData('text/plain', dragId); } catch (_) { /* noop */ }
    });
    sch.addEventListener('dragover', (e) => {
      if (!dragId) return;
      const li = e.target.closest('.sch-item');
      if (!li || li.dataset.id === dragId) return;
      e.preventDefault();
      const r = li.getBoundingClientRect();
      const before = e.clientY < r.top + r.height / 2;
      clearDropMarks();
      li.classList.add(before ? 'drop-before' : 'drop-after');
    });
    sch.addEventListener('drop', (e) => {
      if (!dragId) return;
      e.preventDefault();
      const li = e.target.closest('.sch-item');
      const trip = activeTrip();
      if (li && li.dataset.id !== dragId) {
        const from = trip.schedule.findIndex((s) => s.id === dragId);
        let to = trip.schedule.findIndex((s) => s.id === li.dataset.id);
        if (li.classList.contains('drop-after')) to += 1;
        if (from < to) to -= 1;
        moveSchedule(from, to);
      }
      dragId = null;
      clearDropMarks();
    });
    sch.addEventListener('dragend', () => {
      dragId = null;
      clearDropMarks();
      $$('.sch-item.dragging', sch).forEach((el) => el.classList.remove('dragging'));
    });

    // ② 持ち物
    $('#itemForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const trip = activeTrip();
      const name = $('#itemName').value.trim();
      if (!name) return;
      const category = $('#itemCategory').value.trim() || 'その他';
      trip.items.push({ id: uid(), name, category, checked: false });
      touch(trip);
      $('#itemName').value = '';
      $('#itemName').focus();
      renderItems();
      renderList();
    });

    $('#itemGroups').addEventListener('change', (e) => {
      if (e.target.type !== 'checkbox') return;
      const li = e.target.closest('.check-item');
      const trip = activeTrip();
      const item = trip.items.find((i) => i.id === li.dataset.id);
      item.checked = e.target.checked;
      touch(trip);
      if (item.checked) {
        const r = li.querySelector('.check-box').getBoundingClientRect();
        sparkle(r.left + r.width / 2, r.top + r.height / 2);
      }
      const wasComplete = !$('#completeMsg').hidden;
      renderItems();
      renderList();
      const nowComplete = !$('#completeMsg').hidden;
      if (!wasComplete && nowComplete) toast('🎉 持ち物ぜんぶそろいました！');
      // フォーカスを戻す（キーボード操作のため）
      $(`.check-item[data-id="${item.id}"] input`)?.focus();
    });

    $('#itemGroups').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action="delete-item"]');
      if (!btn) return;
      const trip = activeTrip();
      const id = btn.closest('.check-item').dataset.id;
      trip.items = trip.items.filter((i) => i.id !== id);
      touch(trip);
      renderItems();
      renderList();
    });

    $('#btnResetItems').addEventListener('click', async () => {
      const trip = activeTrip();
      if (!trip.items.some((i) => i.checked)) { toast('チェックはついていません'); return; }
      const ok = await confirmDialog({
        title: 'チェックをリセット',
        text: '持ち物のチェックをすべて外しますか？\n（持ち物リスト自体は残ります）',
        buttons: [
          { label: 'やめておく', value: 'no' },
          { label: 'すべて外す', value: 'yes', cls: 'btn-primary' },
        ],
      });
      if (ok !== 'yes') return;
      trip.items.forEach((i) => { i.checked = false; });
      touch(trip);
      renderItems();
      renderList();
      toast('↺ チェックをすべて外しました');
    });

    // ③ 思い出
    const saveMemo = debounce((tripId) => {
      const trip = state.trips.find((t) => t.id === tripId);
      if (!trip) return;
      touch(trip);
      renderList();
      flashSaved();
    }, 450);

    $$('[data-memo]').forEach((ta) => ta.addEventListener('input', () => {
      const trip = activeTrip();
      trip.memory[ta.dataset.memo] = ta.value;
      saveMemo(trip.id);
    }));

    $('#panel-memory').addEventListener('click', (e) => {
      const chip = e.target.closest('.chip');
      if (!chip) return;
      const trip = activeTrip();
      const key = chip.dataset.key;
      trip.memory[key] = trip.memory[key] === chip.dataset.value ? '' : chip.dataset.value;
      touch(trip);
      renderMemory();
      flashSaved();
    });

    // 書き出し／読み込み
    $('#btnExportAll').addEventListener('click', () =>
      exportTrips(state.trips, `mizuiro-shiori_all_${stamp()}.json`));
    $('#btnExportOne').addEventListener('click', () => {
      const trip = activeTrip();
      exportTrips([trip], `mizuiro-shiori_${safeName(trip.title)}_${stamp()}.json`);
    });
    $('#btnImport').addEventListener('click', () => $('#importFile').click());
    $('#importFile').addEventListener('change', (e) => {
      const file = e.target.files[0];
      e.target.value = '';
      if (file) importFile(file);
    });

    // 別タブで更新されたら同期
    window.addEventListener('storage', (e) => {
      if (e.key !== STORAGE_KEY) return;
      load();
      renderAll();
    });
  }

  function renderAll() {
    renderList();
    renderDetail();
    keepActiveCardVisible();
  }

  // ---------- スマホ表示の補助 ----------
  const mobileQuery = window.matchMedia('(max-width: 960px)');
  let lastCenteredId = null;

  // 横スクロールのしおり一覧で、選択中のカードが見える位置までスクロール
  function keepActiveCardVisible() {
    const list = $('#tripList');
    const card = list.querySelector('.trip-card.is-active');
    if (!card || lastCenteredId === state.activeId) return;
    lastCenteredId = state.activeId;
    if (list.scrollWidth <= list.clientWidth + 1) return; // 横スクロールしていない（PC表示）
    list.scrollTo({ left: Math.max(0, card.offsetLeft - 4), behavior: 'smooth' });
  }

  // スマホでしおりを選んだら、詳細の位置まで画面をスクロール
  function scrollToDetailOnMobile() {
    if (!mobileQuery.matches) return;
    const head = $('#detailHead');
    if (!head || $('#detailView').hidden) return;
    const top = head.getBoundingClientRect().top + window.scrollY - 12;
    window.scrollTo({ top, behavior: 'smooth' });
  }

  // ---------- 起動 ----------
  load();
  bindEvents();
  renderAll();
})();
