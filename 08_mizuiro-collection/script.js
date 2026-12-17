/* =========================================================
   水色コレクション棚 | Mizuiro Studio
   Vanilla JavaScript / localStorage 保存
   ========================================================= */
(() => {
  'use strict';

  // ---------- 設定 ----------
  const STORAGE_KEY = 'mizuiro_collection_data_v1'; // 他のMizuiro Studioアプリと混ざらない専用キー
  const DATA_VERSION = 1;
  const IMAGE_MAX_EDGE = 560; // 長辺の最大px
  const IMAGE_QUALITY = 0.82;
  const STORAGE_LIMIT_HINT = 5 * 1024 * 1024; // 目安（ブラウザにより異なる）

  const CATEGORIES = [
    { name: 'ぬいぐるみ', icon: '🧸', bg: 'linear-gradient(145deg,#f3fbff 0%,#c8ebfb 55%,#8fd2f2 100%)' },
    { name: 'アクリル・フィギュア', icon: '💎', bg: 'linear-gradient(145deg,#f6fdff 0%,#cdf1f7 55%,#93dbea 100%)' },
    { name: 'ポーチ・バッグ', icon: '👜', bg: 'linear-gradient(145deg,#f4fbff 0%,#d4ecfb 55%,#a3cdf2 100%)' },
    { name: '文房具', icon: '✏️', bg: 'linear-gradient(145deg,#f7fdff 0%,#d3f3fb 55%,#9fe0f0 100%)' },
    { name: '雑貨', icon: '🎐', bg: 'linear-gradient(145deg,#f3fbff 0%,#cfeefc 55%,#9ad7f4 100%)' },
    { name: 'その他', icon: '💧', bg: 'linear-gradient(145deg,#f5fbff 0%,#dbeffb 55%,#b2dcf3 100%)' },
  ];
  const CATEGORY_NAMES = CATEGORIES.map((c) => c.name);
  const catInfo = (name) => CATEGORIES.find((c) => c.name === name) || CATEGORIES[CATEGORIES.length - 1];

  // ---------- 要素 ----------
  const $ = (id) => document.getElementById(id);
  const el = {
    btnAdd: $('btnAdd'),
    btnExport: $('btnExport'),
    btnImport: $('btnImport'),
    importFile: $('importFile'),
    searchInput: $('searchInput'),
    sortSelect: $('sortSelect'),
    filterChips: $('filterChips'),
    stats: $('stats'),
    shelf: $('shelf'),
    emptyState: $('emptyState'),
    emptyText: $('emptyText'),
    emptyAdd: $('emptyAdd'),
    storageInfo: $('storageInfo'),

    detailModal: $('detailModal'),
    detailTag: $('detailTag'),
    detailMedia: $('detailMedia'),
    detailName: $('detailName'),
    detailFav: $('detailFav'),
    detailDate: $('detailDate'),
    detailSource: $('detailSource'),
    detailMemo: $('detailMemo'),
    detailEdit: $('detailEdit'),
    detailDelete: $('detailDelete'),

    editModal: $('editModal'),
    editTitle: $('editTitle'),
    editForm: $('editForm'),
    imagePreview: $('imagePreview'),
    imageInput: $('imageInput'),
    btnRemoveImage: $('btnRemoveImage'),
    fName: $('fName'),
    nameError: $('nameError'),
    fCategory: $('fCategory'),
    fDate: $('fDate'),
    fSource: $('fSource'),
    fFav: $('fFav'),
    fMemo: $('fMemo'),

    choiceModal: $('choiceModal'),
    choiceTitle: $('choiceTitle'),
    choiceMessage: $('choiceMessage'),
    choiceActions: $('choiceActions'),

    toast: $('toast'),
  };

  // ---------- 状態 ----------
  let items = [];
  const view = { filter: 'all', query: '', sort: 'new' };
  let editingId = null;
  let pendingImage = ''; // 編集中の画像（dataURL / 空文字は画像なし）
  let detailId = null;
  let returnToDetail = false;
  let lastFocus = null;
  let choiceResolve = null;
  const openStack = [];

  // ---------- ユーティリティ ----------
  const uid = () => 'item_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  const pad = (n) => String(n).padStart(2, '0');
  const todayStr = () => {
    const d = new Date();
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  };
  const isDateStr = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);

  function formatDate(s) {
    if (!isDateStr(s)) return '';
    const [y, m, d] = s.split('-').map(Number);
    return `${y}年${m}月${d}日`;
  }

  function daysSince(s) {
    if (!isDateStr(s)) return null;
    const [y, m, d] = s.split('-').map(Number);
    const from = new Date(y, m - 1, d);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diff = Math.round((today - from) / 86400000);
    return diff >= 0 ? diff : null;
  }

  function make(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  let toastTimer = null;
  function toast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove('is-show'), 2800);
  }

  // ---------- データ整形（読み込み・インポート時の安全確認） ----------
  function normalizeItem(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const name = String(raw.name ?? '').trim().slice(0, 60);
    if (!name) return null;
    const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
    const now = Date.now();
    const image =
      typeof raw.image === 'string' && /^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(raw.image)
        ? raw.image
        : '';
    return {
      id: typeof raw.id === 'string' && raw.id ? raw.id.slice(0, 64) : uid(),
      name,
      category: CATEGORY_NAMES.includes(raw.category) ? raw.category : 'その他',
      date: isDateStr(raw.date) ? raw.date : '',
      source: str(raw.source, 80).trim(),
      favorite: raw.favorite === true,
      memo: str(raw.memo, 2000),
      image,
      createdAt: Number.isFinite(raw.createdAt) ? raw.createdAt : now,
      updatedAt: Number.isFinite(raw.updatedAt) ? raw.updatedAt : now,
    };
  }

  // ---------- サンプルデータ ----------
  function sampleItems() {
    const now = Date.now();
    const list = [
      {
        name: '水色くまのぬいぐるみ「そらまる」',
        category: 'ぬいぐるみ',
        date: '2026-04-12',
        source: '駅前の小さな雑貨屋さん',
        favorite: true,
        memo: 'ショーウィンドウで目が合って、そのままお迎え。\nふわふわの空色の毛並みがいちばんのお気に入り。',
      },
      {
        name: 'しずく型アクリルスタンド',
        category: 'アクリル・フィギュア',
        date: '2026-06-03',
        source: '雨の日限定のポップアップイベント',
        favorite: false,
        memo: '光に透かすと、床に水色の影ができるのがきれい。',
      },
      {
        name: 'ソーダ色のミニポーチ',
        category: 'ポーチ・バッグ',
        date: '2026-07-20',
        source: 'オンラインショップ',
        favorite: true,
        memo: '夏っぽいシュワっとした色。リップと鍵を入れて毎日持ち歩いてる。',
      },
      {
        name: '空色ガラスペン',
        category: '文房具',
        date: '2026-09-08',
        source: '旅先の文具店',
        favorite: false,
        memo: 'インクも水色でそろえた。手紙を書くときだけ使う特別な一本。',
      },
    ];
    return list.map((it, i) => normalizeItem({ ...it, id: uid() + i, createdAt: now - i * 1000, updatedAt: now }));
  }

  // ---------- 保存・読み込み ----------
  function load() {
    let raw = null;
    try {
      raw = localStorage.getItem(STORAGE_KEY);
    } catch (e) {
      toast('このブラウザでは保存機能が使えないようです');
    }
    if (raw === null) {
      // 初回アクセス：サンプルを飾る
      items = sampleItems();
      persist(items);
      return;
    }
    try {
      const data = JSON.parse(raw);
      const arr = Array.isArray(data) ? data : data && data.items;
      items = (Array.isArray(arr) ? arr : []).map(normalizeItem).filter(Boolean);
    } catch (e) {
      items = [];
      toast('保存データの読み込みに失敗しました');
    }
  }

  function persist(next) {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ app: 'mizuiro-collection', version: DATA_VERSION, items: next })
      );
      return true;
    } catch (e) {
      const quota = e && (e.name === 'QuotaExceededError' || e.code === 22 || e.code === 1014);
      toast(
        quota
          ? '保存容量がいっぱいです。書き出してバックアップし、画像の多いアイテムを整理してください'
          : '保存に失敗しました'
      );
      return false;
    }
  }

  function commit(next) {
    if (!persist(next)) return false;
    items = next;
    render();
    return true;
  }

  // ---------- 表示 ----------
  function createMedia(item) {
    if (item.image) {
      const img = make('img');
      img.src = item.image;
      img.alt = item.name;
      img.loading = 'lazy';
      img.decoding = 'async';
      return img;
    }
    const info = catInfo(item.category);
    const ph = make('div', 'placeholder');
    ph.style.background =
      'radial-gradient(circle at 28% 22%, rgba(255,255,255,.95) 0%, rgba(255,255,255,0) 42%), ' + info.bg;
    ph.appendChild(make('span', 'placeholder-icon', info.icon));
    ph.setAttribute('role', 'img');
    ph.setAttribute('aria-label', `${item.category}のアイコン`);
    return ph;
  }

  function setFavButton(btn, item) {
    btn.classList.toggle('is-on', item.favorite);
    btn.textContent = item.favorite ? '♥' : '♡';
    btn.setAttribute('aria-pressed', String(item.favorite));
    btn.setAttribute('aria-label', item.favorite ? 'お気に入りを外す' : 'お気に入りにする');
  }

  function createCard(item, index, animate) {
    const card = make('article', 'case');
    card.tabIndex = 0;
    card.dataset.id = item.id;
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', `${item.name}の詳細を見る`);
    if (animate) card.style.animationDelay = `${Math.min(index, 12) * 30}ms`;
    else card.style.animation = 'none';

    const inner = make('div', 'case-inner');
    const media = make('div', 'case-media');
    media.appendChild(createMedia(item));

    const fav = make('button', 'fav-btn');
    fav.type = 'button';
    fav.dataset.action = 'fav';
    setFavButton(fav, item);

    const body = make('div', 'case-body');
    body.appendChild(make('h3', 'case-name', item.name));
    const meta = make('div', 'case-meta');
    meta.appendChild(make('span', 'tag', `${catInfo(item.category).icon} ${item.category}`));
    if (item.date) meta.appendChild(make('span', 'case-date', formatDate(item.date)));
    body.appendChild(meta);

    inner.append(media, fav, body);
    card.appendChild(inner);
    return card;
  }

  function getVisibleItems() {
    const q = view.query.trim().toLowerCase();
    const list = items.filter((it) => {
      if (view.filter === 'fav' && !it.favorite) return false;
      if (view.filter !== 'all' && view.filter !== 'fav' && it.category !== view.filter) return false;
      if (q && !it.name.toLowerCase().includes(q) && !it.memo.toLowerCase().includes(q)) return false;
      return true;
    });

    switch (view.sort) {
      case 'date-desc':
        list.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
        break;
      case 'date-asc':
        list.sort((a, b) => {
          if (!a.date !== !b.date) return a.date ? -1 : 1; // 日付なしは最後
          return a.date.localeCompare(b.date) || b.createdAt - a.createdAt;
        });
        break;
      case 'name':
        list.sort((a, b) => a.name.localeCompare(b.name, 'ja'));
        break;
      default:
        list.sort((a, b) => b.createdAt - a.createdAt);
    }
    return list;
  }

  function renderFilters() {
    const defs = [
      { key: 'all', label: 'すべて', count: items.length },
      { key: 'fav', label: '♥ お気に入り', count: items.filter((i) => i.favorite).length, cls: 'chip-fav' },
      ...CATEGORIES.map((c) => ({
        key: c.name,
        label: `${c.icon} ${c.name}`,
        count: items.filter((i) => i.category === c.name).length,
      })),
    ];
    const frag = document.createDocumentFragment();
    defs.forEach((d) => {
      const chip = make('button', 'chip' + (d.cls ? ' ' + d.cls : '') + (view.filter === d.key ? ' is-active' : ''));
      chip.type = 'button';
      chip.dataset.filter = d.key;
      chip.setAttribute('aria-pressed', String(view.filter === d.key));
      chip.appendChild(make('span', null, d.label));
      chip.appendChild(make('span', 'chip-count', String(d.count)));
      frag.appendChild(chip);
    });
    el.filterChips.replaceChildren(frag);
  }

  function renderStorageInfo() {
    let len = 0;
    try {
      len = (localStorage.getItem(STORAGE_KEY) || '').length;
    } catch (e) {
      /* noop */
    }
    const mb = len / 1024 / 1024;
    const pct = Math.min(100, Math.round((len / STORAGE_LIMIT_HINT) * 100));
    el.storageInfo.textContent = `保存データ 約${mb < 0.1 ? Math.max(1, Math.round(len / 1024)) + 'KB' : mb.toFixed(2) + 'MB'}（目安上限 約5MB の ${pct}%）`;
  }

  function render(animate = false) {
    renderFilters();
    const list = getVisibleItems();
    const frag = document.createDocumentFragment();
    list.forEach((it, i) => frag.appendChild(createCard(it, i, animate)));
    el.shelf.replaceChildren(frag);

    const favCount = items.filter((i) => i.favorite).length;
    const filtered = list.length !== items.length;
    el.stats.textContent =
      `全 ${items.length} 点 ・ ♥ ${favCount} 点` + (filtered ? `　｜　表示中 ${list.length} 点` : '');

    const empty = list.length === 0;
    el.emptyState.hidden = !empty;
    el.shelf.hidden = empty;
    if (empty) {
      if (items.length === 0) {
        el.emptyText.textContent = 'まだ棚が空っぽです。\nお気に入りの水色アイテムを飾ってみましょう。';
        el.emptyAdd.hidden = false;
      } else {
        el.emptyText.textContent = '条件に合うアイテムが見つかりませんでした。\n検索ワードやカテゴリを変えてみてください。';
        el.emptyAdd.hidden = true;
      }
    }
    renderStorageInfo();
  }

  // ---------- モーダル制御 ----------
  function openModal(modal) {
    if (!openStack.length) lastFocus = document.activeElement;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    openStack.push(modal);
    document.body.classList.add('modal-open');
    const panel = modal.querySelector('.modal-panel');
    const body = modal.querySelector('.modal-body');
    if (body) body.scrollTop = 0;
    setTimeout(() => panel && panel.focus({ preventScroll: true }), 40);
  }

  function closeModal(modal) {
    if (!modal.classList.contains('is-open')) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    const idx = openStack.indexOf(modal);
    if (idx > -1) openStack.splice(idx, 1);

    if (modal === el.choiceModal && choiceResolve) {
      const r = choiceResolve;
      choiceResolve = null;
      r(null);
    }
    if (modal === el.detailModal) detailId = null;

    if (!openStack.length) {
      document.body.classList.remove('modal-open');
      if (lastFocus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
    } else {
      const top = openStack[openStack.length - 1].querySelector('.modal-panel');
      top && top.focus({ preventScroll: true });
    }
  }

  function askChoice({ title, message, buttons }) {
    return new Promise((resolve) => {
      if (choiceResolve) choiceResolve(null);
      choiceResolve = resolve;
      el.choiceTitle.textContent = title;
      el.choiceMessage.textContent = message;
      const frag = document.createDocumentFragment();
      buttons.forEach((b) => {
        const btn = make('button', 'btn ' + (b.cls || 'btn-glass'), b.label);
        btn.type = 'button';
        btn.addEventListener('click', () => {
          const r = choiceResolve;
          choiceResolve = null;
          closeModal(el.choiceModal);
          r && r(b.value);
        });
        frag.appendChild(btn);
      });
      el.choiceActions.replaceChildren(frag);
      openModal(el.choiceModal);
    });
  }

  // ---------- 詳細 ----------
  function fillDetail(item) {
    el.detailTag.textContent = `${catInfo(item.category).icon} ${item.category}`;
    el.detailMedia.replaceChildren(createMedia(item));
    el.detailName.textContent = item.name;
    setFavButton(el.detailFav, item);

    el.detailDate.replaceChildren();
    if (item.date) {
      el.detailDate.appendChild(document.createTextNode(formatDate(item.date)));
      const days = daysSince(item.date);
      if (days !== null) {
        el.detailDate.appendChild(make('span', 'detail-days', days === 0 ? '今日お迎え！' : `お迎えから ${days} 日`));
      }
    } else {
      el.detailDate.textContent = '未設定';
    }
    el.detailSource.textContent = item.source || '未設定';
    el.detailMemo.textContent = item.memo || 'メモはまだありません';
    el.detailMemo.classList.toggle('is-empty', !item.memo);
  }

  function openDetail(id) {
    const item = items.find((i) => i.id === id);
    if (!item) return;
    detailId = id;
    fillDetail(item);
    openModal(el.detailModal);
  }

  // ---------- お気に入り切り替え ----------
  function toggleFav(id, btn) {
    const next = items.map((i) => (i.id === id ? { ...i, favorite: !i.favorite, updatedAt: Date.now() } : i));
    if (!commit(next)) return;
    const item = items.find((i) => i.id === id);
    if (detailId === id && item) {
      fillDetail(item);
      el.detailFav.classList.remove('pop');
      void el.detailFav.offsetWidth;
      el.detailFav.classList.add('pop');
    }
    // 再描画後のカードのハートを弾ませる
    const cardBtn = el.shelf.querySelector(`.case[data-id="${CSS.escape(id)}"] .fav-btn`);
    if (cardBtn) cardBtn.classList.add('pop');
    if (btn === 'card' && cardBtn) cardBtn.focus({ preventScroll: true });
    toast(item && item.favorite ? 'お気に入りに追加しました ♥' : 'お気に入りを外しました');
  }

  // ---------- 追加・編集 ----------
  function updatePreview() {
    if (pendingImage) {
      const img = make('img');
      img.src = pendingImage;
      img.alt = 'プレビュー';
      el.imagePreview.replaceChildren(img);
      el.btnRemoveImage.hidden = false;
    } else {
      el.imagePreview.replaceChildren(createMedia({ name: '', category: el.fCategory.value, image: '' }));
      el.btnRemoveImage.hidden = true;
    }
  }

  function openEdit(id, fromDetail = false) {
    const item = id ? items.find((i) => i.id === id) : null;
    editingId = item ? item.id : null;
    returnToDetail = !!(item && fromDetail);

    el.editTitle.textContent = item ? 'アイテムを編集' : 'アイテムを追加';
    el.fName.value = item ? item.name : '';
    el.fCategory.value = item ? item.category : CATEGORY_NAMES[0];
    el.fDate.value = item ? item.date : todayStr();
    el.fSource.value = item ? item.source : '';
    el.fFav.checked = item ? item.favorite : false;
    el.fMemo.value = item ? item.memo : '';
    el.nameError.textContent = '';
    el.fName.removeAttribute('aria-invalid');
    el.imageInput.value = '';
    pendingImage = item ? item.image : '';
    updatePreview();
    openModal(el.editModal);
  }

  function onSubmit(e) {
    e.preventDefault();
    const name = el.fName.value.trim();
    if (!name) {
      el.nameError.textContent = 'アイテム名を入力してください';
      el.fName.setAttribute('aria-invalid', 'true');
      el.fName.focus();
      return;
    }
    const now = Date.now();
    const base = editingId ? items.find((i) => i.id === editingId) : null;
    const item = normalizeItem({
      id: base ? base.id : uid(),
      name,
      category: el.fCategory.value,
      date: el.fDate.value,
      source: el.fSource.value,
      favorite: el.fFav.checked,
      memo: el.fMemo.value,
      image: pendingImage,
      createdAt: base ? base.createdAt : now,
      updatedAt: now,
    });
    const next = base ? items.map((i) => (i.id === base.id ? item : i)) : [item, ...items];
    if (!commit(next)) return;

    const goDetail = returnToDetail;
    closeModal(el.editModal);
    toast(base ? '変更を保存しました' : '棚に飾りました 💧');
    if (goDetail && base) openDetail(base.id);
  }

  // ---------- 画像のリサイズ＆圧縮 ----------
  function loadImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('image load error'));
      };
      img.src = url;
    });
  }

  async function resizeImage(file) {
    const img = await loadImage(file);
    let w = img.naturalWidth;
    let h = img.naturalHeight;
    if (!w || !h) throw new Error('invalid size');

    const scale = Math.min(1, IMAGE_MAX_EDGE / Math.max(w, h));
    const tw = Math.max(1, Math.round(w * scale));
    const th = Math.max(1, Math.round(h * scale));

    // 大きな画像は半分ずつ縮小してジャギーを防ぐ
    let src = img;
    while (w / 2 > tw * 1.05 && h / 2 > th * 1.05) {
      w = Math.round(w / 2);
      h = Math.round(h / 2);
      const step = document.createElement('canvas');
      step.width = w;
      step.height = h;
      const sctx = step.getContext('2d');
      sctx.imageSmoothingQuality = 'high';
      sctx.drawImage(src, 0, 0, w, h);
      src = step;
    }

    const canvas = document.createElement('canvas');
    canvas.width = tw;
    canvas.height = th;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff'; // 透過PNGの背景を白に
    ctx.fillRect(0, 0, tw, th);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(src, 0, 0, tw, th);

    let data = canvas.toDataURL('image/webp', IMAGE_QUALITY);
    if (!data.startsWith('data:image/webp')) {
      data = canvas.toDataURL('image/jpeg', IMAGE_QUALITY); // WebP非対応ブラウザ向け
    }
    return data;
  }

  async function onImageChosen(file) {
    if (!file) return;
    if (file.type && !file.type.startsWith('image/')) {
      toast('画像ファイルを選んでください');
      return;
    }
    el.imagePreview.classList.add('is-loading');
    try {
      pendingImage = await resizeImage(file);
      updatePreview();
      const kb = Math.round((pendingImage.length * 3) / 4 / 1024);
      toast(`画像を縮小して取り込みました（約${kb}KB）`);
    } catch (err) {
      toast('この画像は読み込めませんでした（HEICの場合はJPEGに変換してください）');
    } finally {
      el.imagePreview.classList.remove('is-loading');
      el.imageInput.value = '';
    }
  }

  // ---------- 削除 ----------
  async function deleteItem(id) {
    const item = items.find((i) => i.id === id);
    if (!item) return;
    const ans = await askChoice({
      title: '棚から下ろしますか？',
      message: `「${item.name}」を削除します。\nこの操作は取り消せません。`,
      buttons: [
        { label: 'やめる', value: null, cls: 'btn-ghost' },
        { label: '削除する', value: 'yes', cls: 'btn-danger' },
      ],
    });
    if (ans !== 'yes') return;
    if (commit(items.filter((i) => i.id !== id))) {
      closeModal(el.detailModal);
      toast('削除しました');
    }
  }

  // ---------- 書き出し・読み込み ----------
  function exportData() {
    const payload = {
      app: 'mizuiro-collection',
      version: DATA_VERSION,
      exportedAt: new Date().toISOString(),
      items,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = make('a');
    a.href = url;
    a.download = `mizuiro-collection_${todayStr().replace(/-/g, '')}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    toast(`${items.length} 点を書き出しました`);
  }

  async function importData(file) {
    if (!file) return;
    let data;
    try {
      data = JSON.parse(await file.text());
    } catch (e) {
      toast('JSONファイルを読み込めませんでした');
      return;
    }
    const arr = Array.isArray(data) ? data : data && Array.isArray(data.items) ? data.items : null;
    if (!arr) {
      toast('水色コレクション棚のデータではないようです');
      return;
    }
    const incoming = arr.map(normalizeItem).filter(Boolean);
    if (!incoming.length) {
      toast('読み込めるアイテムがありませんでした');
      return;
    }
    const choice = await askChoice({
      title: 'データの読み込み',
      message:
        `${incoming.length} 点のアイテムが見つかりました。\n今の棚（${items.length} 点）とどう合わせますか？\n\n` +
        '・追加する … 今の棚に足します（同じアイテムは読み込んだ内容で更新）\n' +
        '・置き換える … 今の棚を読み込んだデータに入れ替えます',
      buttons: [
        { label: 'やめる', value: null, cls: 'btn-ghost' },
        { label: '追加する', value: 'merge', cls: 'btn-glass' },
        { label: '置き換える', value: 'replace', cls: 'btn-primary' },
      ],
    });
    if (!choice) return;

    let next;
    if (choice === 'replace') {
      next = incoming;
    } else {
      const map = new Map(items.map((i) => [i.id, i]));
      incoming.forEach((i) => map.set(i.id, i));
      next = [...map.values()];
    }
    if (commit(next)) {
      view.filter = 'all';
      render(true);
      toast(choice === 'replace' ? `${next.length} 点で棚を入れ替えました` : `${incoming.length} 点を読み込みました`);
    }
  }

  // ---------- イベント ----------
  function bindEvents() {
    el.btnAdd.addEventListener('click', () => openEdit(null));
    el.emptyAdd.addEventListener('click', () => openEdit(null));
    el.btnExport.addEventListener('click', exportData);
    el.btnImport.addEventListener('click', () => el.importFile.click());
    el.importFile.addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      e.target.value = '';
      importData(f);
    });

    let searchTimer = null;
    el.searchInput.addEventListener('input', () => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => {
        view.query = el.searchInput.value;
        render(true);
      }, 120);
    });

    el.sortSelect.addEventListener('change', () => {
      view.sort = el.sortSelect.value;
      render(true);
    });

    el.filterChips.addEventListener('click', (e) => {
      const chip = e.target.closest('.chip');
      if (!chip) return;
      view.filter = chip.dataset.filter;
      render(true);
    });

    el.shelf.addEventListener('click', (e) => {
      const card = e.target.closest('.case');
      if (!card) return;
      if (e.target.closest('[data-action="fav"]')) {
        e.stopPropagation();
        toggleFav(card.dataset.id, 'card');
        return;
      }
      openDetail(card.dataset.id);
    });

    el.shelf.addEventListener('keydown', (e) => {
      if (!e.target.classList.contains('case')) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openDetail(e.target.dataset.id);
      }
    });

    el.detailFav.addEventListener('click', () => detailId && toggleFav(detailId, 'detail'));
    el.detailEdit.addEventListener('click', () => {
      const id = detailId;
      closeModal(el.detailModal);
      openEdit(id, true);
    });
    el.detailDelete.addEventListener('click', () => detailId && deleteItem(detailId));

    el.editForm.addEventListener('submit', onSubmit);
    el.fName.addEventListener('input', () => {
      if (el.fName.value.trim()) {
        el.nameError.textContent = '';
        el.fName.removeAttribute('aria-invalid');
      }
    });
    el.fCategory.addEventListener('change', () => {
      if (!pendingImage) updatePreview();
    });
    el.imageInput.addEventListener('change', (e) => onImageChosen(e.target.files && e.target.files[0]));
    el.btnRemoveImage.addEventListener('click', () => {
      pendingImage = '';
      updatePreview();
    });

    // 閉じるボタン・背景クリック
    document.addEventListener('click', (e) => {
      const closer = e.target.closest('[data-close]');
      if (!closer) return;
      const modal = closer.closest('.modal');
      if (modal) closeModal(modal);
    });

    // Escキー / Tabキーのフォーカス閉じ込め
    document.addEventListener('keydown', (e) => {
      if (!openStack.length) return;
      const top = openStack[openStack.length - 1];
      if (e.key === 'Escape') {
        e.preventDefault();
        closeModal(top);
        return;
      }
      if (e.key === 'Tab') {
        const focusables = [
          ...top.querySelectorAll('button, input, select, textarea, [tabindex]:not([tabindex="-1"])'),
        ].filter((n) => !n.disabled && !n.hidden && n.offsetParent !== null);
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && (document.activeElement === first || !top.contains(document.activeElement))) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && (document.activeElement === last || !top.contains(document.activeElement))) {
          e.preventDefault();
          first.focus();
        }
      }
    });

    // 他のタブで更新された場合に同期
    window.addEventListener('storage', (e) => {
      if (e.key === STORAGE_KEY) {
        load();
        render();
      }
    });
  }

  // ---------- 初期化 ----------
  function init() {
    CATEGORIES.forEach((c) => {
      const opt = make('option', null, `${c.icon} ${c.name}`);
      opt.value = c.name;
      el.fCategory.appendChild(opt);
    });
    load();
    bindEvents();
    render(true);
  }

  init();
})();
