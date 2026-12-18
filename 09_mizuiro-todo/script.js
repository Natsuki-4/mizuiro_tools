/* ==========================================================
   水色やることリスト（ほっとひと息ToDo） / Mizuiro Studio
   Vanilla JavaScript ・ localStorage 保存
   ========================================================== */
(() => {
  'use strict';

  /* ---------- 定数 ---------- */
  const STORAGE_KEY = 'mizuiro_todo_data_v1'; // 他のMizuiro Studioアプリと混ざらない専用キー
  const APP_ID = 'mizuiro-todo';
  const DATA_VERSION = 1;

  const PRIORITIES = {
    today:   { label: '今日じゅう', order: 0 },
    maybe:   { label: 'できれば',   order: 1 },
    someday: { label: 'いつか',     order: 2 },
  };
  const CATEGORIES = {
    home:     'おうち',
    work:     'おしごと',
    shopping: 'おかいもの',
    me:       'じぶん時間',
    other:    'その他',
  };

  const PRAISES = [
    'いい感じ！',
    'ひと息つこ〜',
    'おつかれさま！',
    'えらいっ、ひとつ進んだね',
    'すーっと深呼吸〜',
    'その調子、ゆっくりでええよ',
    'ナイスひと仕事！',
    'お茶でも飲も〜',
  ];
  const ALL_DONE_MESSAGES = [
    'ぜんぶ完了！今日はもう、ゆったりしてね ☁︎',
    'ぜんぶおしまい。よくがんばりました〜',
    'すっきり完了！あとは好きなことしよ',
  ];

  /* ---------- 状態 ---------- */
  let state = {
    tasks: [],
    meterMode: 'today',
  };
  const view = {
    status: 'all',
    priority: 'all',
    category: 'all',
  };
  let editingId = null;

  /* ---------- 要素 ---------- */
  const $ = (sel) => document.querySelector(sel);
  const el = {
    addForm: $('#addForm'),
    addTitle: $('#addTitleInput'),
    addPriority: $('#addPriority'),
    addCategory: $('#addCategory'),
    addMemo: $('#addMemo'),
    list: $('#taskList'),
    listCount: $('#listCount'),
    empty: $('#emptyState'),
    emptyText: $('#emptyText'),
    clearDone: $('#clearDoneBtn'),
    meter: document.querySelector('.meter'),
    meterBar: $('#meterBar'),
    meterFill: $('#meterFill'),
    meterCount: $('#meterCount'),
    meterMsg: $('#meterMsg'),
    editDialog: $('#editDialog'),
    editForm: $('#editForm'),
    editTitle: $('#editTitle'),
    editPriority: $('#editPriority'),
    editCategory: $('#editCategory'),
    editMemo: $('#editMemo'),
    editCancel: $('#editCancel'),
    confirmDialog: $('#confirmDialog'),
    confirmTitle: $('#confirmTitle'),
    confirmText: $('#confirmText'),
    confirmOk: $('#confirmOk'),
    exportBtn: $('#exportBtn'),
    importBtn: $('#importBtn'),
    importFile: $('#importFile'),
    toast: $('#toast'),
    bubbles: $('#bubbleLayer'),
  };

  /* ---------- ユーティリティ ---------- */
  const uid = () =>
    (window.crypto && crypto.randomUUID)
      ? crypto.randomUUID()
      : 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  const cleanText = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

  function normalizeTask(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const title = cleanText(raw.title, 80);
    if (!title) return null;
    return {
      id: typeof raw.id === 'string' && raw.id ? raw.id : uid(),
      title,
      priority: PRIORITIES[raw.priority] ? raw.priority : 'maybe',
      category: CATEGORIES[raw.category] ? raw.category : 'other',
      memo: cleanText(raw.memo, 120),
      done: Boolean(raw.done),
      createdAt: Number(raw.createdAt) || Date.now(),
      doneAt: raw.done ? (Number(raw.doneAt) || Date.now()) : null,
    };
  }

  function sampleTasks() {
    const now = Date.now();
    return [
      { title: '温かいほうじ茶をいれる', priority: 'today', category: 'me', memo: 'お気に入りのマグで、ゆっくり。' },
      { title: 'メールを1通だけ返す', priority: 'today', category: 'work', memo: 'ぜんぶじゃなくて、1通でOK' },
      { title: '牛乳とパンを買う', priority: 'maybe', category: 'shopping', memo: '' },
      { title: '窓をあけて空気を入れかえる', priority: 'someday', category: 'home', memo: '晴れた日にでも〜' },
    ].map((t, i) => normalizeTask({ ...t, id: uid(), createdAt: now + i, done: false }));
  }

  /* ---------- 保存・読み込み ---------- */
  function save() {
    try {
      const payload = {
        app: APP_ID,
        version: DATA_VERSION,
        meterMode: state.meterMode,
        tasks: state.tasks,
        savedAt: new Date().toISOString(),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (e) {
      showToast('保存できへんかったみたい…（容量やプライベートモードを確認してね）', 3600);
    }
  }

  function load() {
    let raw = null;
    try { raw = localStorage.getItem(STORAGE_KEY); } catch (e) { raw = null; }
    if (!raw) {
      state.tasks = sampleTasks();
      save();
      return;
    }
    try {
      const data = JSON.parse(raw);
      const list = Array.isArray(data) ? data : data.tasks;
      state.tasks = (Array.isArray(list) ? list : []).map(normalizeTask).filter(Boolean);
      state.meterMode = data.meterMode === 'all' ? 'all' : 'today';
    } catch (e) {
      state.tasks = sampleTasks();
    }
  }

  /* ---------- 描画 ---------- */
  function sortedTasks(tasks) {
    return [...tasks].sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1;
      const p = PRIORITIES[a.priority].order - PRIORITIES[b.priority].order;
      if (p !== 0) return p;
      if (a.done) return (b.doneAt || 0) - (a.doneAt || 0);
      return a.createdAt - b.createdAt;
    });
  }

  function filteredTasks() {
    return state.tasks.filter((t) => {
      if (view.status === 'active' && t.done) return false;
      if (view.status === 'done' && !t.done) return false;
      if (view.priority !== 'all' && t.priority !== view.priority) return false;
      if (view.category !== 'all' && t.category !== view.category) return false;
      return true;
    });
  }

  const ICON_EDIT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9a2.1 2.1 0 0 0-3-3L5 17v3z"/><path d="M14.5 7.5l3 3"/></svg>';
  const ICON_DELETE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 7h14"/><path d="M10 11v6M14 11v6"/><path d="M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>';

  function createTaskItem(task) {
    const li = document.createElement('li');
    li.className = 'task' + (task.done ? ' is-done' : '');
    li.dataset.id = task.id;
    li.dataset.priority = task.priority;

    // チェック
    const label = document.createElement('label');
    label.className = 'check';
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = task.done;
    cb.dataset.action = 'toggle';
    cb.setAttribute('aria-label', `「${task.title}」を${task.done ? '未完了にもどす' : '完了にする'}`);
    const ui = document.createElement('span');
    ui.className = 'check-ui';
    label.append(cb, ui);

    // 本文
    const body = document.createElement('div');
    body.className = 'task-body';
    const title = document.createElement('p');
    title.className = 'task-title';
    title.textContent = task.title;
    body.append(title);
    if (task.memo) {
      const memo = document.createElement('p');
      memo.className = 'task-memo';
      memo.textContent = task.memo;
      body.append(memo);
    }
    const tags = document.createElement('div');
    tags.className = 'task-tags';
    const tPri = document.createElement('span');
    tPri.className = `tag tag-pri-${task.priority}`;
    tPri.textContent = PRIORITIES[task.priority].label;
    const tCat = document.createElement('span');
    tCat.className = 'tag';
    tCat.textContent = CATEGORIES[task.category];
    tags.append(tPri, tCat);
    body.append(tags);

    // 操作
    const actions = document.createElement('div');
    actions.className = 'task-actions';
    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'icon-btn';
    editBtn.dataset.action = 'edit';
    editBtn.setAttribute('aria-label', `「${task.title}」を編集`);
    editBtn.title = '編集';
    editBtn.innerHTML = ICON_EDIT;
    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'icon-btn';
    delBtn.dataset.action = 'delete';
    delBtn.setAttribute('aria-label', `「${task.title}」を削除`);
    delBtn.title = '削除';
    delBtn.innerHTML = ICON_DELETE;
    actions.append(editBtn, delBtn);

    li.append(label, body, actions);
    return li;
  }

  function renderList() {
    const items = sortedTasks(filteredTasks());
    const frag = document.createDocumentFragment();
    items.forEach((t) => frag.append(createTaskItem(t)));
    el.list.replaceChildren(frag);

    el.listCount.textContent = `${items.length}件`;
    el.empty.hidden = items.length > 0;
    if (!items.length) {
      if (!state.tasks.length) el.emptyText.textContent = 'まだ何もないよ。ひとつだけ書いてみよか〜';
      else if (view.status === 'done') el.emptyText.textContent = '完了済みはまだないよ。のんびりいこ〜';
      else if (view.status === 'active') el.emptyText.textContent = '未完了はゼロ！ひと休みしよ〜';
      else el.emptyText.textContent = 'この条件にあうものはないみたい。';
    }
    el.clearDone.disabled = !state.tasks.some((t) => t.done);
  }

  function renderMeter() {
    const target = state.meterMode === 'today'
      ? state.tasks.filter((t) => t.priority === 'today')
      : state.tasks;
    const total = target.length;
    const done = target.filter((t) => t.done).length;
    const pct = total ? Math.round((done / total) * 100) : 0;

    el.meterFill.style.width = pct + '%';
    el.meterBar.setAttribute('aria-valuenow', String(pct));
    el.meterCount.textContent = `${done} / ${total} 完了（${pct}%）`;

    const complete = total > 0 && done === total;
    el.meter.classList.toggle('is-complete', complete);

    let msg;
    if (!total) {
      msg = state.meterMode === 'today'
        ? '「今日じゅう」はなし。のんびりデーやね〜'
        : 'やることはゼロ。ゆったりしよ〜';
    } else if (complete) {
      msg = el.meterMsg.dataset.complete || pick(ALL_DONE_MESSAGES);
      el.meterMsg.dataset.complete = msg;
    } else {
      delete el.meterMsg.dataset.complete;
      if (pct === 0) msg = 'ゆっくりいこ〜。ひとつだけでも十分';
      else if (pct < 40) msg = 'ええスタート。肩の力ぬいてな';
      else if (pct < 70) msg = 'もう半分くらい！お茶休憩もアリ';
      else msg = 'あとちょっと。でも無理せんでええよ';
    }
    el.meterMsg.textContent = msg;

    document.querySelectorAll('.seg-btn').forEach((b) =>
      b.classList.toggle('is-active', b.dataset.meter === state.meterMode));
  }

  function render() {
    renderMeter();
    renderList();
  }

  /* ---------- 演出 ---------- */
  let toastTimer = null;
  function showToast(text, ms = 2200) {
    el.toast.textContent = text;
    el.toast.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove('is-show'), ms);
  }

  function spawnBubbles(x, y, count = 10) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    for (let i = 0; i < count; i++) {
      const b = document.createElement('span');
      const size = 6 + Math.random() * 14;
      b.className = 'bubble' + (Math.random() < 0.3 ? ' drop' : '');
      b.style.width = size + 'px';
      b.style.height = size + 'px';
      b.style.left = (x - size / 2 + (Math.random() * 30 - 15)) + 'px';
      b.style.top = (y - size / 2) + 'px';
      b.style.setProperty('--dx', (Math.random() * 120 - 60).toFixed(0) + 'px');
      b.style.setProperty('--dy', (-(70 + Math.random() * 110)).toFixed(0) + 'px');
      b.style.setProperty('--dur', (1.2 + Math.random() * 0.9).toFixed(2) + 's');
      b.style.animationDelay = (Math.random() * 0.18).toFixed(2) + 's';
      b.addEventListener('animationend', () => b.remove(), { once: true });
      el.bubbles.append(b);
    }
  }

  /* ---------- 確認ダイアログ ---------- */
  function confirmDialog(title, text, okLabel = 'OK') {
    return new Promise((resolve) => {
      const dlg = el.confirmDialog;
      if (typeof dlg.showModal !== 'function') {
        resolve(window.confirm(`${title}\n\n${text}`));
        return;
      }
      el.confirmTitle.textContent = title;
      el.confirmText.textContent = text;
      el.confirmOk.textContent = okLabel;
      dlg.returnValue = 'cancel';
      dlg.addEventListener('close', () => resolve(dlg.returnValue === 'ok'), { once: true });
      dlg.showModal();
    });
  }

  /* ---------- 操作 ---------- */
  function addTask(e) {
    e.preventDefault();
    const title = cleanText(el.addTitle.value, 80);
    if (!title) {
      el.addTitle.focus();
      showToast('やることを1つ書いてね〜');
      return;
    }
    const task = normalizeTask({
      id: uid(),
      title,
      priority: el.addPriority.value,
      category: el.addCategory.value,
      memo: el.addMemo.value,
      done: false,
      createdAt: Date.now(),
    });
    state.tasks.push(task);
    save();
    // 追加したものが見えるようにフィルターをやさしく調整
    if (view.status === 'done') setStatus('all');
    if (view.priority !== 'all' && view.priority !== task.priority) setPriority('all');
    if (view.category !== 'all' && view.category !== task.category) setCategory('all');
    render();
    el.addTitle.value = '';
    el.addMemo.value = '';
    el.addTitle.focus();
    showToast('追加したよ。ゆっくりでええからね', 1800);
  }

  function toggleTask(id, checkbox) {
    const task = state.tasks.find((t) => t.id === id);
    if (!task) return;
    task.done = !task.done;
    task.doneAt = task.done ? Date.now() : null;
    save();

    if (task.done) {
      const rect = checkbox.closest('.check').getBoundingClientRect();
      spawnBubbles(rect.left + rect.width / 2, rect.top + rect.height / 2);
      const li = checkbox.closest('.task');
      li.classList.add('is-done');
    }

    // チェックの動きを見せてから並び替え
    setTimeout(() => {
      render();
      if (task.done) {
        const target = state.meterMode === 'today'
          ? state.tasks.filter((t) => t.priority === 'today')
          : state.tasks;
        const allDone = target.length > 0 && target.every((t) => t.done);
        if (allDone) {
          showToast(state.meterMode === 'today' ? '今日じゅうのぶん、ぜんぶ完了！ 🫧' : 'ぜんぶ完了！ほんまにおつかれさま 🫧', 3200);
          const r = el.meterBar.getBoundingClientRect();
          spawnBubbles(r.left + r.width * 0.25, r.top, 8);
          spawnBubbles(r.left + r.width * 0.75, r.top, 8);
        } else {
          showToast(pick(PRAISES));
        }
      }
    }, task.done ? 380 : 0);
  }

  async function deleteTask(id) {
    const task = state.tasks.find((t) => t.id === id);
    if (!task) return;
    const ok = await confirmDialog('削除しますか？', `「${task.title}」をリストから消します。`, '削除する');
    if (!ok) return;
    const li = el.list.querySelector(`[data-id="${CSS.escape(id)}"]`);
    const finish = () => {
      state.tasks = state.tasks.filter((t) => t.id !== id);
      save();
      render();
    };
    if (li) {
      li.classList.add('is-removing');
      setTimeout(finish, 280);
    } else {
      finish();
    }
  }

  function openEdit(id) {
    const task = state.tasks.find((t) => t.id === id);
    if (!task) return;
    editingId = id;
    el.editTitle.value = task.title;
    el.editPriority.value = task.priority;
    el.editCategory.value = task.category;
    el.editMemo.value = task.memo;
    if (typeof el.editDialog.showModal === 'function') {
      el.editDialog.showModal();
      setTimeout(() => el.editTitle.focus(), 50);
    } else {
      // 古いブラウザ向けの簡易フォールバック
      const t = window.prompt('やることを編集', task.title);
      if (t !== null && cleanText(t, 80)) {
        task.title = cleanText(t, 80);
        save();
        render();
      }
    }
  }

  function saveEdit(e) {
    e.preventDefault();
    const task = state.tasks.find((t) => t.id === editingId);
    const title = cleanText(el.editTitle.value, 80);
    if (!title) {
      el.editTitle.focus();
      return;
    }
    if (task) {
      task.title = title;
      task.priority = PRIORITIES[el.editPriority.value] ? el.editPriority.value : task.priority;
      task.category = CATEGORIES[el.editCategory.value] ? el.editCategory.value : task.category;
      task.memo = cleanText(el.editMemo.value, 120);
      save();
      render();
      showToast('保存したよ〜', 1600);
    }
    editingId = null;
    el.editDialog.close();
  }

  async function clearDone() {
    const count = state.tasks.filter((t) => t.done).length;
    if (!count) {
      showToast('完了済みはまだないよ〜');
      return;
    }
    const ok = await confirmDialog(
      '完了済みを整理しますか？',
      `完了済みの ${count} 件をまとめて消します。\n（元にはもどせません）`,
      '整理する'
    );
    if (!ok) return;
    state.tasks = state.tasks.filter((t) => !t.done);
    save();
    render();
    showToast('すっきり整理できたよ ☁︎');
  }

  /* ---------- フィルター ---------- */
  function setStatus(status) {
    view.status = status;
    document.querySelectorAll('.tab').forEach((t) => {
      const on = t.dataset.status === status;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', String(on));
    });
  }
  function setPriority(p) {
    view.priority = p;
    document.querySelectorAll('#priorityChips .chip').forEach((c) => {
      const on = c.dataset.priority === p;
      c.classList.toggle('is-active', on);
      c.setAttribute('aria-pressed', String(on));
    });
  }
  function setCategory(c) {
    view.category = c;
    document.querySelectorAll('#categoryChips .chip').forEach((ch) => {
      const on = ch.dataset.category === c;
      ch.classList.toggle('is-active', on);
      ch.setAttribute('aria-pressed', String(on));
    });
  }

  /* ---------- 書き出し・読み込み ---------- */
  function exportData() {
    const payload = {
      app: APP_ID,
      version: DATA_VERSION,
      exportedAt: new Date().toISOString(),
      meterMode: state.meterMode,
      tasks: state.tasks,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const name = `mizuiro-todo-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}.json`;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('書き出したよ。大事にしまっといてな', 2400);
  }

  function importData(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      let data;
      try {
        data = JSON.parse(String(reader.result));
      } catch (e) {
        showToast('JSONを読めへんかった…ファイルを確かめてね', 3000);
        return;
      }
      if (data && data.app && data.app !== APP_ID) {
        showToast('これは別のMizuiro Studioアプリのデータみたい', 3200);
        return;
      }
      const list = Array.isArray(data) ? data : (data && data.tasks);
      if (!Array.isArray(list)) {
        showToast('やることリストのデータが見つからへんかった', 3000);
        return;
      }
      const tasks = list.map(normalizeTask).filter(Boolean);
      // ID重複をふせぐ
      const seen = new Set();
      tasks.forEach((t) => { if (seen.has(t.id)) t.id = uid(); seen.add(t.id); });

      const ok = await confirmDialog(
        'データを読み込みますか？',
        `${tasks.length} 件のやることを読み込みます。\nいまのリストは置きかわります。`,
        '読み込む'
      );
      if (!ok) return;
      state.tasks = tasks;
      if (data.meterMode === 'all' || data.meterMode === 'today') state.meterMode = data.meterMode;
      save();
      setStatus('all'); setPriority('all'); setCategory('all');
      render();
      showToast(`${tasks.length} 件読み込んだよ〜`, 2400);
    };
    reader.onerror = () => showToast('ファイルを読み込めへんかった…', 3000);
    reader.readAsText(file);
  }

  /* ---------- イベント ---------- */
  function bindEvents() {
    el.addForm.addEventListener('submit', addTask);

    el.list.addEventListener('change', (e) => {
      const cb = e.target.closest('input[data-action="toggle"]');
      if (!cb) return;
      toggleTask(cb.closest('.task').dataset.id, cb);
    });
    el.list.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-action]');
      if (!btn) return;
      const id = btn.closest('.task').dataset.id;
      if (btn.dataset.action === 'edit') openEdit(id);
      if (btn.dataset.action === 'delete') deleteTask(id);
    });

    document.querySelectorAll('.tab').forEach((t) =>
      t.addEventListener('click', () => { setStatus(t.dataset.status); renderList(); }));
    document.querySelectorAll('#priorityChips .chip').forEach((c) =>
      c.addEventListener('click', () => { setPriority(c.dataset.priority); renderList(); }));
    document.querySelectorAll('#categoryChips .chip').forEach((c) =>
      c.addEventListener('click', () => { setCategory(c.dataset.category); renderList(); }));

    document.querySelectorAll('.seg-btn').forEach((b) =>
      b.addEventListener('click', () => {
        state.meterMode = b.dataset.meter;
        save();
        renderMeter();
      }));

    el.clearDone.addEventListener('click', clearDone);

    el.editForm.addEventListener('submit', saveEdit);
    el.editCancel.addEventListener('click', () => { editingId = null; el.editDialog.close(); });

    // ダイアログの外側（背景）タップで閉じる
    [el.editDialog, el.confirmDialog].forEach((dlg) => {
      dlg.addEventListener('click', (e) => {
        if (e.target === dlg) dlg.close('cancel');
      });
    });

    el.exportBtn.addEventListener('click', exportData);
    el.importBtn.addEventListener('click', () => el.importFile.click());
    el.importFile.addEventListener('change', () => {
      importData(el.importFile.files[0]);
      el.importFile.value = '';
    });

    // 別タブで更新されたら反映
    window.addEventListener('storage', (e) => {
      if (e.key === STORAGE_KEY) { load(); render(); }
    });
  }

  /* ---------- 起動 ---------- */
  load();
  setPriority('all');
  setCategory('all');
  bindEvents();
  render();
})();
