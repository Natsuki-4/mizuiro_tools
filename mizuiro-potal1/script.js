/* =========================================================
   Mizuiro Studio — Home Portal
   ---------------------------------------------------------
   ★ アプリの追加・フォルダ名の変更は、下の APPS 配列だけを
     書き換えればOKです。
       - path : リンク先（GitHub Pages の相対パス）
       - vol  : 1 = 第1弾 / 2 = 第2弾
   ========================================================= */

const APPS = [
  /* ---------- 第1弾：水色クリエイティブ＆ワーク ---------- */
  {
    id: "sky",
    vol: 1,
    path: "../01_mizuiro-sky/index.html",
    emoji: "🌤️",
    name: "Mizuiro Sky",
    nameJa: "水色壁紙メーカー",
    desc: "空や水面のようなグラデーションで、自分だけの水色壁紙をつくれます。",
    tint: "#d3effc",
  },
  {
    id: "today",
    vol: 1,
    path: "../02_mizuiro-today/index.html",
    emoji: "💧",
    name: "Today's Water-Blue",
    nameJa: "今日の水色",
    desc: "日替わりで出会える「今日の水色」。カラーコードとひとことを添えて。",
    tint: "#cdeefa",
  },
  {
    id: "filter",
    vol: 1,
    path: "../03_mizuiro-filter/index.html",
    emoji: "🖼️",
    name: "Mizuiro Filter",
    nameJa: "水色フィルター",
    desc: "写真にやさしい水色フィルターをかけて、透明感のある一枚に。",
    tint: "#d9f1fb",
  },
  {
    id: "timer",
    vol: 1,
    path: "../04_mizuiro-timer/index.html",
    emoji: "⏳",
    name: "Mizuiro Timer",
    nameJa: "水色タイマー",
    desc: "作業や休憩にちょうどいい、静かで見やすい水色のタイマー。",
    tint: "#d0ecf9",
  },

  /* ---------- 第2弾：まいにち＆癒やしツール ---------- */
  {
    id: "omikuji",
    vol: 2,
    path: "../05_mizuiro-omikuji/index.html",
    emoji: "🎐",
    name: "水色おみくじ",
    nameJa: "",
    desc: "ひいてみるだけで、ちょっと心が軽くなる。今日の運勢とことばを。",
    tint: "#d6f2f4",
  },
  {
    id: "trip",
    vol: 2,
    path: "../06_mizuiro-trip/index.html",
    emoji: "🧳",
    name: "水色おでかけ帳",
    nameJa: "",
    desc: "行きたい場所、行った場所。おでかけの予定と思い出を記録できます。",
    tint: "#d2f0f2",
  },
  {
    id: "mixer",
    vol: 2,
    path: "../07_mizuiro-mixer/index.html",
    emoji: "🎧",
    name: "水色サウンド＆環境音ミキサー",
    nameJa: "",
    desc: "雨音や波の音などを重ねて、自分好みの落ち着く音空間をつくれます。",
    tint: "#d4eef6",
  },
  {
    id: "collection",
    vol: 2,
    path: "../08_mizuiro-collection/index.html",
    emoji: "🐚",
    name: "水色コレクション棚・ギャラリー帳",
    nameJa: "",
    desc: "お気に入りの水色アイテムや写真を、棚に並べるように集めて眺められます。",
    tint: "#daf2f5",
  },
  {
    id: "todo",
    vol: 2,
    path: "../09_mizuiro-todo/index.html",
    emoji: "🫖",
    name: "水色やることリスト",
    nameJa: "ほっとひと息ToDo",
    desc: "がんばりすぎない、ほっとひと息つけるやさしいToDoリスト。",
    tint: "#d5f1f1",
  },
];

/* ---------- 保存設定 ---------- */
const STORAGE_KEY = "mizuiro_portal_prefs_v1";
const RECENT_MAX = 5;

const VOL_LABEL = { 1: "Vol.1", 2: "Vol.2" };

/* =========================================================
   ここから下はふだん触らなくてOKです
   ========================================================= */

const defaultPrefs = () => ({ favorites: [], recent: [], newTab: false, tab: "all" });

function loadPrefs() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultPrefs();
    const data = JSON.parse(raw);
    const validIds = new Set(APPS.map((a) => a.id));
    return {
      favorites: Array.isArray(data.favorites) ? data.favorites.filter((id) => validIds.has(id)) : [],
      recent: Array.isArray(data.recent) ? data.recent.filter((id) => validIds.has(id)).slice(0, RECENT_MAX) : [],
      newTab: !!data.newTab,
      tab: ["all", "vol1", "vol2", "fav"].includes(data.tab) ? data.tab : "all",
    };
  } catch (e) {
    return defaultPrefs();
  }
}

function savePrefs() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch (e) {
    /* プライベートモード等で保存できない場合は何もしない */
  }
}

const prefs = loadPrefs();
const state = { filter: prefs.tab, query: "" };

/* ---------- DOM ---------- */
const $ = (sel) => document.querySelector(sel);
const grid = $("#appGrid");
const emptyState = $("#emptyState");
const emptyText = $("#emptyText");
const resultInfo = $("#resultInfo");
const searchInput = $("#searchInput");
const newTabToggle = $("#newTabToggle");
const tabs = document.querySelectorAll(".tab");

const appById = (id) => APPS.find((a) => a.id === id);
const isFav = (id) => prefs.favorites.includes(id);

/* ---------- 挨拶＆時計 ---------- */
const GREETINGS = [
  { from: 5, to: 10, hello: "おはようございます ☀️", msgs: [
    "深呼吸して、水色の朝をはじめましょう。",
    "今日もいい一日になりますように。",
    "まずはお水を一杯どうぞ。",
  ]},
  { from: 10, to: 17, hello: "こんにちは 🌤️", msgs: [
    "ひと息ついて、空を見上げてみませんか。",
    "がんばりすぎず、自分のペースで。",
    "ちいさな「できた」を大切に。",
  ]},
  { from: 17, to: 21, hello: "こんばんは 🌆", msgs: [
    "今日もおつかれさまでした。",
    "ゆっくり肩の力をぬいてくださいね。",
    "夕暮れの水色、きれいでしたか？",
  ]},
  { from: 21, to: 29, hello: "おやすみ前のひととき 🌙", msgs: [
    "夜ふかしはほどほどに、ね。",
    "静かな音といっしょに、心をほどいて。",
    "明日もやさしい水色の一日を。",
  ]},
];

function getGreeting(hour) {
  const h = hour < 5 ? hour + 24 : hour;
  return GREETINGS.find((g) => h >= g.from && h < g.to) || GREETINGS[1];
}

let lastGreetBlock = null;
function updateClock() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  $("#clockTime").textContent = `${hh}:${mm}`;
  $("#clockTime").setAttribute("datetime", now.toISOString());

  const week = ["日", "月", "火", "水", "木", "金", "土"][now.getDay()];
  $("#clockDate").textContent = `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日（${week}）`;

  const g = getGreeting(now.getHours());
  if (g !== lastGreetBlock) {
    lastGreetBlock = g;
    $("#greetHello").textContent = g.hello;
    // 日付ごとに同じひとことになるよう、日付から選ぶ
    const seed = now.getFullYear() * 400 + now.getMonth() * 31 + now.getDate();
    $("#greetMsg").textContent = g.msgs[seed % g.msgs.length];
  }
}

/* ---------- 背景の泡 ---------- */
function createBubbles() {
  const wrap = $("#bubbles");
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const count = window.innerWidth < 600 ? 10 : 18;
  const frag = document.createDocumentFragment();
  for (let i = 0; i < count; i++) {
    const b = document.createElement("span");
    b.className = "bubble";
    const size = 8 + Math.random() * 38;
    b.style.width = b.style.height = `${size}px`;
    b.style.left = `${Math.random() * 100}%`;
    b.style.animationDuration = `${16 + Math.random() * 22}s`;
    b.style.animationDelay = `${-Math.random() * 30}s`;
    b.style.setProperty("--sway", `${(Math.random() - 0.5) * 80}px`);
    b.style.setProperty("--o", (0.35 + Math.random() * 0.45).toFixed(2));
    frag.appendChild(b);
  }
  wrap.appendChild(frag);
}

/* ---------- 絞り込み ---------- */
function normalize(str) {
  return (str || "").toLowerCase().normalize("NFKC");
}

function getVisibleApps() {
  const q = normalize(state.query.trim());
  return APPS.filter((app) => {
    if (state.filter === "vol1" && app.vol !== 1) return false;
    if (state.filter === "vol2" && app.vol !== 2) return false;
    if (state.filter === "fav" && !isFav(app.id)) return false;
    if (!q) return true;
    const hay = normalize([app.name, app.nameJa, app.desc, VOL_LABEL[app.vol]].join(" "));
    return q.split(/\s+/).every((word) => hay.includes(word));
  });
}

/* ---------- 描画 ---------- */
function linkTarget() {
  return prefs.newTab ? { target: "_blank", rel: "noopener" } : null;
}

function applyTarget(a) {
  const t = linkTarget();
  if (t) {
    a.target = t.target;
    a.rel = t.rel;
  } else {
    a.removeAttribute("target");
    a.removeAttribute("rel");
  }
}

function renderCards() {
  const list = getVisibleApps();
  grid.innerHTML = "";

  list.forEach((app, i) => {
    const card = document.createElement("article");
    card.className = "card";
    card.style.setProperty("--i", i);
    card.style.setProperty("--icon-tint", app.tint || "#d6f0fc");

    const fav = isFav(app.id);
    const sub = app.nameJa
      ? `<span class="card__en">${escapeHtml(app.nameJa)}</span>`
      : "";

    card.innerHTML = `
      <div class="card__head">
        <div class="card__icon" aria-hidden="true">${app.emoji}</div>
        <div class="card__titles">
          <span class="badge badge--vol${app.vol}">${VOL_LABEL[app.vol]}</span>
          <h3 class="card__name">
            <a class="card__link" href="${encodeURI(app.path)}" data-id="${app.id}">${escapeHtml(app.name)}</a>
            ${sub}
          </h3>
        </div>
      </div>
      <p class="card__desc">${escapeHtml(app.desc)}</p>
      <div class="card__foot">
        <span>${app.vol === 1 ? "第1弾" : "第2弾"}</span>
        <span class="card__open" aria-hidden="true">ひらく <span>→</span></span>
      </div>
      <button type="button" class="fav-btn" data-fav="${app.id}"
        aria-pressed="${fav}" aria-label="${escapeHtml(app.name)}を${fav ? "お気に入りから外す" : "お気に入りに追加"}"
        title="${fav ? "お気に入りから外す" : "お気に入りに追加"}">${fav ? "★" : "☆"}</button>
    `;
    applyTarget(card.querySelector(".card__link"));
    grid.appendChild(card);
  });

  // 件数・空状態
  const filterName = { all: "すべて", vol1: "第1弾", vol2: "第2弾", fav: "お気に入り" }[state.filter];
  resultInfo.textContent = `${filterName}：${list.length}件のアプリ`;

  if (list.length === 0) {
    emptyState.hidden = false;
    if (state.filter === "fav" && !state.query) {
      emptyText.textContent = "まだお気に入りがありません。カードの ☆ を押すと、ここに集まります。";
    } else {
      emptyText.textContent = `「${state.query}」に合うアプリは見つかりませんでした。`;
    }
  } else {
    emptyState.hidden = true;
  }
}

function makeChip(app) {
  const a = document.createElement("a");
  a.className = "chip";
  a.href = encodeURI(app.path);
  a.dataset.id = app.id;
  a.innerHTML = `<span class="chip__emoji" aria-hidden="true">${app.emoji}</span>${escapeHtml(app.name)}`;
  applyTarget(a);
  return a;
}

function renderQuick() {
  const favRow = $("#quickFavRow");
  const recentRow = $("#quickRecentRow");
  const favWrap = $("#quickFav");
  const recentWrap = $("#quickRecent");

  favWrap.innerHTML = "";
  recentWrap.innerHTML = "";

  const favApps = prefs.favorites.map(appById).filter(Boolean);
  favApps.forEach((app) => favWrap.appendChild(makeChip(app)));
  favRow.hidden = favApps.length === 0;

  const recentApps = prefs.recent.map(appById).filter(Boolean);
  recentApps.forEach((app) => recentWrap.appendChild(makeChip(app)));
  recentRow.hidden = recentApps.length === 0;

  // :has() 非対応ブラウザ向けにエリア自体も切り替え
  $("#quickArea").style.display = favApps.length || recentApps.length ? "" : "none";
}

function renderTabs() {
  tabs.forEach((t) => {
    const active = t.dataset.filter === state.filter;
    t.classList.toggle("is-active", active);
    t.setAttribute("aria-selected", String(active));
  });
}

function renderAll() {
  renderTabs();
  renderCards();
  renderQuick();
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[c]);
}

/* ---------- 操作 ---------- */
function toggleFav(id, btn) {
  if (isFav(id)) {
    prefs.favorites = prefs.favorites.filter((f) => f !== id);
  } else {
    prefs.favorites.push(id);
  }
  savePrefs();

  // お気に入りタブ表示中はカード一覧も更新、それ以外はボタンだけ更新（アニメ維持）
  if (state.filter === "fav") {
    renderCards();
  } else if (btn) {
    const fav = isFav(id);
    const app = appById(id);
    btn.setAttribute("aria-pressed", String(fav));
    btn.textContent = fav ? "★" : "☆";
    btn.title = fav ? "お気に入りから外す" : "お気に入りに追加";
    btn.setAttribute("aria-label", `${app.name}を${fav ? "お気に入りから外す" : "お気に入りに追加"}`);
    btn.classList.remove("pop");
    void btn.offsetWidth;
    btn.classList.add("pop");
  }
  renderQuick();
}

function recordRecent(id) {
  prefs.recent = [id, ...prefs.recent.filter((r) => r !== id)].slice(0, RECENT_MAX);
  savePrefs();
}

function bindEvents() {
  // タブ
  tabs.forEach((t) => {
    t.addEventListener("click", () => {
      state.filter = t.dataset.filter;
      prefs.tab = state.filter;
      savePrefs();
      renderTabs();
      renderCards();
    });
  });

  // タブの左右キー移動
  $("#tabs").addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const list = [...tabs];
    const idx = list.indexOf(document.activeElement);
    if (idx < 0) return;
    const next = list[(idx + (e.key === "ArrowRight" ? 1 : -1) + list.length) % list.length];
    next.focus();
    next.click();
  });

  // 検索
  searchInput.addEventListener("input", () => {
    state.query = searchInput.value;
    renderCards();
  });
  searchInput.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      searchInput.value = "";
      state.query = "";
      renderCards();
    }
  });

  // "/" キーで検索にフォーカス
  document.addEventListener("keydown", (e) => {
    if (e.key === "/" && document.activeElement !== searchInput &&
        !["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) {
      e.preventDefault();
      searchInput.focus();
    }
  });

  // 新しいタブで開く
  newTabToggle.checked = prefs.newTab;
  newTabToggle.addEventListener("change", () => {
    prefs.newTab = newTabToggle.checked;
    savePrefs();
    document.querySelectorAll(".card__link, .chip").forEach(applyTarget);
  });

  // お気に入りボタン（イベント委譲）
  grid.addEventListener("click", (e) => {
    const btn = e.target.closest(".fav-btn");
    if (btn) {
      e.preventDefault();
      toggleFav(btn.dataset.fav, btn);
    }
  });

  // アプリを開いたら「最近開いた」に記録
  document.addEventListener("click", (e) => {
    const link = e.target.closest(".card__link, .chip");
    if (link && link.dataset.id) {
      recordRecent(link.dataset.id);
      if (link.target === "_blank") {
        // 新しいタブで開いた場合はこのページの表示も更新
        setTimeout(renderQuick, 0);
      }
    }
  });
  // 中クリックで開いた場合も記録
  document.addEventListener("auxclick", (e) => {
    const link = e.target.closest(".card__link, .chip");
    if (link && link.dataset.id && e.button === 1) {
      recordRecent(link.dataset.id);
      setTimeout(renderQuick, 0);
    }
  });

  // 履歴クリア
  $("#clearRecent").addEventListener("click", () => {
    prefs.recent = [];
    savePrefs();
    renderQuick();
  });

  // 戻るボタンで戻ってきたとき（bfcache）に最新状態を反映
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) {
      Object.assign(prefs, loadPrefs());
      renderAll();
    }
  });
}

/* ---------- 起動 ---------- */
function init() {
  updateClock();
  setInterval(updateClock, 1000 * 15);
  createBubbles();
  bindEvents();
  renderAll();
}

init();
