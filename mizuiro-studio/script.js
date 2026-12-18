/* =========================================================
   Mizuiro Studio — script.js
   ---------------------------------------------------------
   ★ アプリの追加・フォルダ名の変更は、下の「設定」だけ触ればOK
     - APP_BASE : このスタジオから見た、アプリたちの置き場所
                  （mizuiro-studio/ は1つ下の階層なので "../"）
     - folder   : 各アプリのフォルダ名
   ========================================================= */

/* ================== 設定 ここから ================== */

const APP_BASE = "../";          // アプリたちが並んでいる親フォルダ
const APP_ENTRY = "index.html";  // 各アプリの入口ファイル（ローカルで開くときのため明示）

const APPS = [
  /* ---------- 第1弾：水色クリエイティブ＆ワーク ---------- */
  {
    id: "sky", vol: 1, folder: "01_mizuiro-sky", emoji: "🌤️",
    name: "Mizuiro Sky", sub: "空と雲の壁紙メーカー",
    desc: "幻想的な水色の空とふわふわの雲をランダム生成して、PC・スマホ壁紙として保存できるジェネレーター。",
    tags: ["アート生成", "壁紙保存"],
    mood: "ふわっと空を眺めたい気分",
  },
  {
    id: "today", vol: 1, folder: "02_mizuiro-today", emoji: "💧",
    name: "今日の水色", sub: "カラーパレット＆癒やしダッシュボード",
    desc: "日替わりの水色パレットや優しいひとこと、深呼吸リラックスモードでひと息つける小さな休憩所。",
    tags: ["カラーパレット", "リラックス"],
    mood: "ひと息ついて深呼吸したい気分",
  },
  {
    id: "filter", vol: 1, folder: "03_mizuiro-filter", emoji: "🖼️",
    name: "Mizuiro Filter", sub: "水色エモ加工フィルター",
    desc: "手持ちの写真に透明感のある水色フィルターやチェキ風フレーム・日付スタンプを添えて加工できるツール。",
    tags: ["写真加工", "フレーム"],
    mood: "思い出をきれいに残したい気分",
  },
  {
    id: "timer", vol: 1, folder: "04_mizuiro-timer", emoji: "⏳",
    name: "みずいろタイマー", sub: "ポモドーロタイマー＆時計",
    desc: "水位と空色の変化で時間を感じる、デスクトップ常駐にもぴったりな時計＆集中タイマー。",
    tags: ["時計・タイマー", "作業集中"],
    mood: "ちょっと集中したい気分",
  },

  /* ---------- 第2弾：まいにち＆癒やしツール ---------- */
  {
    id: "omikuji", vol: 2, folder: "05_mizuiro-omikuzi", emoji: "🎐",
    name: "水色おみくじ", sub: "おみくじ＆今日のラッキーアイテム",
    desc: "深呼吸して、そっと一枚。今日の運勢とやさしいメッセージ、ラッキーアイテムを届けてくれるおみくじ。",
    tags: ["運勢", "おみくじノート"],
    mood: "ちょっと背中を押してほしい気分",
  },
  {
    id: "trip", vol: 2, folder: "06_mizuiro-trip", emoji: "🧳",
    name: "水色おでかけ帳", sub: "しおり＆おでかけ記録",
    desc: "おでかけのしおりづくりから、当日のきもち・おてんきの記録まで。書いたそばから自動で保存されます。",
    tags: ["旅のしおり", "思い出記録"],
    mood: "どこかへ出かけたい気分",
  },
  {
    id: "mixer", vol: 2, folder: "07_mizuiro-mixer", emoji: "🎧",
    name: "水色サウンドミキサー", sub: "環境音ミキサー",
    desc: "雨、波、風、せせらぎ。水色の音を重ねて、自分だけの癒やしミックスを。おやすみタイマー付き。",
    tags: ["環境音", "おやすみタイマー"],
    mood: "静かな音に包まれたい気分",
  },
  {
    id: "collection", vol: 2, folder: "08_mizuiro-collection", emoji: "🐚",
    name: "水色コレクション棚", sub: "ギャラリー帳",
    desc: "お気に入りの水色たちを、そっと飾っておくギャラリー帳。写真と思い出メモを棚に並べて眺められます。",
    tags: ["ギャラリー", "思い出メモ"],
    mood: "好きなものを眺めたい気分",
  },
  {
    id: "todo", vol: 2, folder: "09_mizuiro-todo", emoji: "🫖",
    name: "水色やることリスト", sub: "ほっとひと息ToDo",
    desc: "がんばりすぎない、で大丈夫。ほっとひと息メーターで、ひとつずつゆっくり片づけるやさしいToDo。",
    tags: ["ToDo", "ひと息メーター"],
    mood: "ひとつずつ片づけたい気分",
  },
];

const STORAGE_KEY = "mizuiro_studio_prefs_v1"; // このポータル専用の保存キー
const RECENT_MAX = 5;

/* ================== 設定 ここまで ================== */


/* ---------- 各アプリのプレビュー絵（SVG） ---------- */
const PREVIEWS = {
  sky: `
    <circle cx="96" cy="18" r="9" fill="#FFFBEA" opacity=".9"/>
    <g class="drift" fill="#fff">
      <ellipse cx="34" cy="46" rx="20" ry="9" opacity=".95"/>
      <ellipse cx="46" cy="40" rx="14" ry="10" opacity=".95"/>
      <ellipse cx="24" cy="42" rx="10" ry="8" opacity=".95"/>
    </g>
    <g class="drift slow" fill="#fff" opacity=".75">
      <ellipse cx="86" cy="58" rx="16" ry="6"/>
      <ellipse cx="94" cy="54" rx="9" ry="6"/>
    </g>`,
  today: `
    <g class="swatches">
      <rect x="14" y="22" width="18" height="36" rx="9" fill="#E9F8FF"/>
      <rect x="36" y="22" width="18" height="36" rx="9" fill="#BEE9FB"/>
      <rect x="58" y="22" width="18" height="36" rx="9" fill="#8DD6F4"/>
      <rect x="80" y="22" width="18" height="36" rx="9" fill="#58BCE6"/>
    </g>
    <path class="drop" d="M104 14c0 0-7 9-7 13a7 7 0 0 0 14 0c0-4-7-13-7-13z" fill="#fff" opacity=".9"/>`,
  filter: `
    <defs>
      <linearGradient id="photoGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#A8E2FA"/>
        <stop offset="1" stop-color="#E8F7FD"/>
      </linearGradient>
    </defs>
    <g class="polaroid">
      <rect x="38" y="8" width="44" height="56" rx="3" fill="#fff"/>
      <rect x="42" y="12" width="36" height="34" rx="2" fill="url(#photoGrad)"/>
      <path d="M42 40 54 30l8 7 6-5 10 9v5H42z" fill="#fff" opacity=".6"/>
      <circle cx="70" cy="20" r="3.5" fill="#FFFBEA"/>
      <text x="60" y="58" text-anchor="middle" font-size="5" fill="#7FB9D3" font-family="monospace">'26 12 18</text>
    </g>`,
  timer: `
    <defs><clipPath id="clockClip"><circle cx="60" cy="40" r="26"/></clipPath></defs>
    <circle cx="60" cy="40" r="26" fill="#fff" opacity=".85"/>
    <g clip-path="url(#clockClip)">
      <path class="wave" d="M20 48 q10 -5 20 0 t20 0 t20 0 t20 0 t20 0 V80 H20z" fill="#7FD0F0" opacity=".75"/>
    </g>
    <circle cx="60" cy="40" r="26" fill="none" stroke="#fff" stroke-width="3"/>
    <line x1="60" y1="40" x2="60" y2="24" stroke="#2D86AD" stroke-width="2.5" stroke-linecap="round"/>
    <line class="hand" x1="60" y1="40" x2="72" y2="40" stroke="#58BCE6" stroke-width="2" stroke-linecap="round"/>
    <circle cx="60" cy="40" r="2.5" fill="#2D86AD"/>`,
  omikuji: `
    <path d="M20 10 H100" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".9"/>
    <g class="slip">
      <line x1="60" y1="10" x2="60" y2="16" stroke="#7FC4E2" stroke-width="1.5"/>
      <rect x="49" y="16" width="22" height="50" rx="3" fill="#fff"/>
      <rect x="49" y="16" width="22" height="9" rx="3" fill="#8ED6F3"/>
      <text x="60" y="39" text-anchor="middle" font-size="8" font-weight="700" fill="#2D86AD">大</text>
      <text x="60" y="50" text-anchor="middle" font-size="8" font-weight="700" fill="#2D86AD">吉</text>
      <circle cx="60" cy="59" r="2" fill="#AEE6FF"/>
    </g>
    <path class="sparkle" d="M28 34 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" fill="#fff"/>
    <path class="sparkle s2" d="M92 46 l1.6 4 4 1.6 -4 1.6 -1.6 4 -1.6 -4 -4 -1.6 4 -1.6z" fill="#FFFBEA"/>`,
  trip: `
    <path d="M10 66 C30 58 34 70 52 62 S80 56 110 64 V80 H10z" fill="#fff" opacity=".55"/>
    <path class="route" d="M18 58 C30 30 54 52 66 36 S92 20 100 26" fill="none" stroke="#3FA6D6" stroke-width="2" stroke-linecap="round"/>
    <circle cx="18" cy="58" r="3.5" fill="#fff" stroke="#3FA6D6" stroke-width="2"/>
    <g class="pin">
      <path d="M100 8c-6 0-10 4.5-10 10 0 7 10 16 10 16s10-9 10-16c0-5.5-4-10-10-10z" fill="#58BCE6"/>
      <circle cx="100" cy="18" r="3.6" fill="#fff"/>
    </g>
    <g transform="translate(30 30)">
      <rect x="0" y="6" width="22" height="18" rx="4" fill="#fff"/>
      <path d="M7 6V3h8v3" fill="none" stroke="#fff" stroke-width="2"/>
      <line x1="0" y1="14" x2="22" y2="14" stroke="#AEE6FF" stroke-width="2"/>
    </g>`,
  mixer: `
    <circle class="ripple" cx="28" cy="40" r="12" fill="none" stroke="#fff" stroke-width="1.5"/>
    <circle class="ripple r2" cx="28" cy="40" r="12" fill="none" stroke="#fff" stroke-width="1.5"/>
    <path d="M28 30c0 0-6 7-6 11a6 6 0 0 0 12 0c0-4-6-11-6-11z" fill="#fff" opacity=".95"/>
    <g class="eq" fill="#fff">
      <rect x="50" y="20" width="6" height="40" rx="3" opacity=".95"/>
      <rect x="60" y="14" width="6" height="46" rx="3" opacity=".85"/>
      <rect x="70" y="24" width="6" height="36" rx="3" opacity=".95"/>
      <rect x="80" y="18" width="6" height="42" rx="3" opacity=".8"/>
      <rect x="90" y="28" width="6" height="32" rx="3" opacity=".9"/>
      <rect x="100" y="22" width="6" height="38" rx="3" opacity=".75"/>
      <rect x="110" y="30" width="4" height="30" rx="2" opacity=".6"/>
    </g>`,
  collection: `
    <rect x="12" y="58" width="96" height="5" rx="2.5" fill="#fff"/>
    <rect x="16" y="63" width="4" height="9" fill="#fff" opacity=".7"/>
    <rect x="100" y="63" width="4" height="9" fill="#fff" opacity=".7"/>
    <g class="shelf-item">
      <path d="M26 58 q-4 -14 8 -20 q12 6 8 20z" fill="#8ED6F3"/>
      <path d="M30 50 q4 -6 8 0" fill="none" stroke="#fff" stroke-width="1.5" opacity=".8"/>
    </g>
    <g class="shelf-item">
      <rect x="50" y="22" width="22" height="36" rx="2" fill="#fff"/>
      <rect x="53" y="25" width="16" height="22" rx="1.5" fill="#BEE9FB"/>
      <circle cx="64" cy="31" r="2.5" fill="#FFFBEA"/>
    </g>
    <g class="shelf-item">
      <rect x="82" y="36" width="16" height="22" rx="6" fill="#58BCE6" opacity=".85"/>
      <rect x="85" y="30" width="10" height="7" rx="2" fill="#fff"/>
    </g>`,
  todo: `
    <rect x="18" y="12" width="56" height="58" rx="6" fill="#fff"/>
    <rect x="26" y="22" width="9" height="9" rx="2.5" fill="none" stroke="#8ED6F3" stroke-width="1.8"/>
    <path class="check" d="M27.5 26.5 l2.5 2.5 5 -6" fill="none" stroke="#3FA6D6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="40" y="24.5" width="26" height="4" rx="2" fill="#D6F1FB"/>
    <rect x="26" y="37" width="9" height="9" rx="2.5" fill="none" stroke="#8ED6F3" stroke-width="1.8"/>
    <path class="check c2" d="M27.5 41.5 l2.5 2.5 5 -6" fill="none" stroke="#3FA6D6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="40" y="39.5" width="20" height="4" rx="2" fill="#D6F1FB"/>
    <rect x="26" y="52" width="9" height="9" rx="2.5" fill="none" stroke="#8ED6F3" stroke-width="1.8"/>
    <rect x="40" y="54.5" width="24" height="4" rx="2" fill="#D6F1FB"/>
    <path class="steam" d="M92 36 q-3 -5 0 -10" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
    <path class="steam st2" d="M99 36 q-3 -5 0 -10" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
    <path d="M84 40 h22 v8 a11 11 0 0 1 -22 0z" fill="#fff"/>
    <path d="M106 43 a5 5 0 0 1 0 9" fill="none" stroke="#fff" stroke-width="2.5"/>`,
};


/* =========================================================
   ここから下はふだん触らなくてOK
   ========================================================= */
(() => {
  "use strict";

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));
  const pad = (n) => String(n).padStart(2, "0");
  const VOL_LABEL = { 1: "Vol.1", 2: "Vol.2" };
  const VOL_JA = { 1: "第1弾", 2: "第2弾" };

  const appUrl = (app) => `${APP_BASE}${app.folder}/${APP_ENTRY}`;
  const appById = (id) => APPS.find((a) => a.id === id);
  const validIds = new Set(APPS.map((a) => a.id));

  /* ---------- 保存（専用キー1つにまとめる） ---------- */
  const DEFAULT_COLORS = [
    { hex: "#AEE6FF", name: "みずいろ" },
    { hex: "#E9F8FF", name: "朝もや" },
    { hex: "#5DBFE8", name: "晴れ空" },
  ];

  function readJSON(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? undefined : JSON.parse(raw);
    } catch { return undefined; }
  }

  function loadPrefs() {
    const saved = readJSON(STORAGE_KEY);
    if (saved && typeof saved === "object") return sanitize(saved);

    // 初回だけ：以前のスタジオ／ポータルの保存内容を引き継ぐ
    const oldPortal = readJSON("mizuiro_portal_prefs_v1") || {};
    const migrated = {
      favorites: oldPortal.favorites,
      recent: oldPortal.recent,
      tab: oldPortal.tab,
      newTab: readJSON("mizuiroStudio.newTab"),
      memo: readJSON("mizuiroStudio.memo"),
      colors: readJSON("mizuiroStudio.colors"),
    };
    return sanitize(migrated);
  }

  function sanitize(d) {
    return {
      favorites: Array.isArray(d.favorites) ? d.favorites.filter((id) => validIds.has(id)) : [],
      recent: Array.isArray(d.recent) ? d.recent.filter((id) => validIds.has(id)).slice(0, RECENT_MAX) : [],
      tab: ["all", "vol1", "vol2", "fav"].includes(d.tab) ? d.tab : "all",
      newTab: typeof d.newTab === "boolean" ? d.newTab : true,
      memo: typeof d.memo === "string" ? d.memo : "",
      colors: Array.isArray(d.colors) ? d.colors.filter((c) => c && typeof c.hex === "string") : DEFAULT_COLORS.slice(),
    };
  }

  const prefs = loadPrefs();
  function savePrefs() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs)); return true; }
    catch { return false; }
  }
  savePrefs(); // 引き継ぎ結果をすぐ保存

  /* ---------- トースト ---------- */
  const toastEl = $("#toast");
  let toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2200);
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    })[c]);
  }

  /* =========================================================
     1. 時計 & 挨拶
     ========================================================= */
  const WEEK = ["日", "月", "火", "水", "木", "金", "土"];
  const GREETINGS = {
    dawn:    ["まだ空が眠っている時間です。無理せず、ゆっくりね。", "静かな夜明け前。あたたかい飲み物はいかが？"],
    morning: ["おはようございます。今日も澄んだ一日になりますように。", "おはよう。窓をあけて、朝の空気を一杯どうぞ。", "おはようございます。水色の朝、いいスタートを。"],
    noon:    ["こんにちは。お昼ごはん、ちゃんと食べましたか？", "こんにちは。ひと息ついて、肩の力をぬいてね。", "こんにちは。空を見上げる余裕も、少しだけ。"],
    evening: ["夕方になりました。今日もよくがんばりましたね。", "おつかれさま。空の色がやわらかくなる時間です。"],
    night:   ["こんばんは。今日の自分に、やさしい一言を。", "こんばんは。ゆっくり休む準備をはじめましょう。", "こんばんは。ほっとする時間になりますように。"],
  };
  function band(h) {
    if (h < 5) return "dawn";
    if (h < 11) return "morning";
    if (h < 16) return "noon";
    if (h < 19) return "evening";
    return "night";
  }

  const timeEl = $("#clockTime");
  const dateEl = $("#clockDate");
  const greetEl = $("#greeting");
  let currentBand = null;

  function tick() {
    const d = new Date();
    timeEl.firstChild.nodeValue = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
    $("#clockSec").textContent = `:${pad(d.getSeconds())}`;
    dateEl.textContent = `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日（${WEEK[d.getDay()]}）`;

    const b = band(d.getHours());
    if (b !== currentBand) {
      const first = currentBand === null;
      currentBand = b;
      const list = GREETINGS[b];
      const msg = list[Math.floor(Math.random() * list.length)];
      if (first) {
        greetEl.textContent = msg;
      } else {
        greetEl.style.opacity = 0;
        setTimeout(() => { greetEl.textContent = msg; greetEl.style.opacity = 1; }, 300);
      }
    }
  }
  tick();
  setTimeout(() => { tick(); setInterval(tick, 1000); }, 1000 - (Date.now() % 1000));

  /* =========================================================
     2. アプリカードの描画・絞り込み
     ========================================================= */
  const appsEl = $("#apps");
  const resultInfo = $("#resultInfo");
  const emptyState = $("#emptyState");
  const emptyText = $("#emptyText");
  const searchInput = $("#searchInput");
  const tabs = $$(".tab");
  const state = { filter: prefs.tab, query: "" };

  const isFav = (id) => prefs.favorites.includes(id);
  const normalize = (s) => String(s || "").toLowerCase().normalize("NFKC");

  function visibleApps() {
    const words = normalize(state.query).trim().split(/\s+/).filter(Boolean);
    return APPS.filter((app) => {
      if (state.filter === "vol1" && app.vol !== 1) return false;
      if (state.filter === "vol2" && app.vol !== 2) return false;
      if (state.filter === "fav" && !isFav(app.id)) return false;
      if (!words.length) return true;
      const hay = normalize([app.name, app.sub, app.desc, app.tags.join(" "), VOL_LABEL[app.vol], VOL_JA[app.vol]].join(" "));
      return words.every((w) => hay.includes(w));
    });
  }

  function favLabel(app, fav) {
    return `${app.name}を${fav ? "お気に入りから外す" : "お気に入りに追加"}`;
  }

  function renderCards() {
    const list = visibleApps();
    appsEl.innerHTML = "";

    list.forEach((app, i) => {
      const num = APPS.indexOf(app) + 1;
      const fav = isFav(app.id);
      const card = document.createElement("article");
      card.className = "app-card";
      card.dataset.app = app.id;
      card.style.setProperty("--i", i);
      card.innerHTML = `
        <div class="preview preview-${app.id}" aria-hidden="true">
          <svg viewBox="0 0 120 80" class="art">${PREVIEWS[app.id] || ""}</svg>
        </div>
        <div class="card-body">
          <div class="card-meta">
            <span class="num">${pad(num)}</span>
            <span class="badge badge-vol${app.vol}">${VOL_LABEL[app.vol]}</span>
          </div>
          <h2><a class="card-link" href="${encodeURI(appUrl(app))}" data-id="${app.id}">${escapeHtml(app.name)}</a></h2>
          <p class="sub">${escapeHtml(app.sub)}</p>
          <p class="desc">${escapeHtml(app.desc)}</p>
          <ul class="tags">${app.tags.map((t) => `<li>${escapeHtml(t)}</li>`).join("")}</ul>
        </div>
        <span class="open-hint" aria-hidden="true">開く →</span>
        <button type="button" class="fav-btn" data-fav="${app.id}" aria-pressed="${fav}"
          aria-label="${escapeHtml(favLabel(app, fav))}" title="${fav ? "お気に入りから外す" : "お気に入りに追加"}">${fav ? "★" : "☆"}</button>
      `;
      appsEl.appendChild(card);
    });
    applyTarget();

    const filterName = { all: "すべて", vol1: "第1弾", vol2: "第2弾", fav: "お気に入り" }[state.filter];
    resultInfo.textContent = `${filterName}：${list.length}件のアプリ`;

    emptyState.hidden = list.length > 0;
    if (!list.length) {
      emptyText.textContent = (state.filter === "fav" && !state.query.trim())
        ? "まだお気に入りがありません。カードの ☆ を押すと、ここに集まります。"
        : `「${state.query.trim()}」に合うアプリは見つかりませんでした。`;
    }
  }

  function renderTabs() {
    tabs.forEach((t) => {
      const active = t.dataset.filter === state.filter;
      t.classList.toggle("is-active", active);
      t.setAttribute("aria-selected", String(active));
    });
  }

  tabs.forEach((t) => t.addEventListener("click", () => {
    state.filter = t.dataset.filter;
    prefs.tab = state.filter;
    savePrefs();
    renderTabs();
    renderCards();
  }));

  $("#tabs").addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const idx = tabs.indexOf(document.activeElement);
    if (idx < 0) return;
    const next = tabs[(idx + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length];
    next.focus();
    next.click();
  });

  searchInput.addEventListener("input", () => { state.query = searchInput.value; renderCards(); });
  searchInput.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { searchInput.value = ""; state.query = ""; renderCards(); searchInput.blur(); }
  });

  /* ---------- お気に入り ---------- */
  appsEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".fav-btn");
    if (!btn) return;
    e.preventDefault();
    const id = btn.dataset.fav;
    const app = appById(id);
    if (isFav(id)) {
      prefs.favorites = prefs.favorites.filter((f) => f !== id);
      toast(`${app.name} をお気に入りから外しました`);
    } else {
      prefs.favorites.push(id);
      toast(`★ ${app.name} をお気に入りに追加しました`);
    }
    savePrefs();

    if (state.filter === "fav") {
      renderCards();
    } else {
      const fav = isFav(id);
      btn.setAttribute("aria-pressed", String(fav));
      btn.textContent = fav ? "★" : "☆";
      btn.title = fav ? "お気に入りから外す" : "お気に入りに追加";
      btn.setAttribute("aria-label", favLabel(app, fav));
      btn.classList.remove("pop"); void btn.offsetWidth; btn.classList.add("pop");
    }
    renderQuick();
  });

  /* =========================================================
     3. お気に入り・最近開いたアプリ（クイックアクセス）
     ========================================================= */
  function makeChip(app) {
    const a = document.createElement("a");
    a.className = "chip";
    a.href = encodeURI(appUrl(app));
    a.dataset.id = app.id;
    a.innerHTML = `<span class="chip-emoji" aria-hidden="true">${app.emoji}</span>${escapeHtml(app.name)}`;
    return a;
  }

  function renderQuick() {
    const favApps = prefs.favorites.map(appById).filter(Boolean);
    const recentApps = prefs.recent.map(appById).filter(Boolean);
    const favWrap = $("#quickFav");
    const recentWrap = $("#quickRecent");
    favWrap.replaceChildren(...favApps.map(makeChip));
    recentWrap.replaceChildren(...recentApps.map(makeChip));
    $("#quickFavRow").hidden = !favApps.length;
    $("#quickRecentRow").hidden = !recentApps.length;
    $("#quickArea").hidden = !favApps.length && !recentApps.length;
    applyTarget();
  }

  function recordRecent(id) {
    prefs.recent = [id, ...prefs.recent.filter((r) => r !== id)].slice(0, RECENT_MAX);
    savePrefs();
  }

  $("#clearRecent").addEventListener("click", () => {
    prefs.recent = [];
    savePrefs();
    renderQuick();
    toast("最近開いた履歴をクリアしました");
  });

  // クリック／中クリックで開いたら履歴に記録
  function onOpenLink(e) {
    const link = e.target.closest(".card-link, .chip");
    if (!link || !link.dataset.id) return;
    if (e.type === "auxclick" && e.button !== 1) return;
    recordRecent(link.dataset.id);
    if (link.target === "_blank" || e.type === "auxclick") setTimeout(renderQuick, 0);
  }
  document.addEventListener("click", onOpenLink);
  document.addEventListener("auxclick", onOpenLink);

  /* =========================================================
     4. 開き方（新しいタブ / 同じタブ）
     ========================================================= */
  const toggle = $("#newTabToggle");
  const toggleLabel = $("#newTabLabel");

  function applyTarget() {
    const newTab = toggle.checked;
    $$(".card-link, .chip").forEach((a) => {
      if (newTab) { a.target = "_blank"; a.rel = "noopener"; }
      else { a.removeAttribute("target"); a.removeAttribute("rel"); }
    });
    toggleLabel.textContent = newTab ? "新しいタブで開く" : "このタブで開く";
  }
  toggle.checked = prefs.newTab;
  toggle.addEventListener("change", () => {
    prefs.newTab = toggle.checked;
    savePrefs();
    applyTarget();
  });

  // 開けたら true、ブラウザに止められたら false
  function openApp(app) {
    recordRecent(app.id);
    const url = new URL(appUrl(app), location.href).href;
    if (!toggle.checked) { location.href = url; return true; }
    const w = window.open(url, "_blank");
    renderQuick();
    return !!w;
  }

  /* =========================================================
     5. おまかせで開く（今日の気分シャッフル）
     ========================================================= */
  const shuffleBtn = $("#shuffleBtn");
  const resultEl = $("#shuffleResult");
  let shuffling = false;

  function shuffle() {
    if (shuffling) return;
    // いま表示中のカードから選ぶ（0件ならすべてに戻す）
    let cards = $$(".app-card");
    if (!cards.length) {
      state.filter = "all"; state.query = ""; searchInput.value = "";
      renderTabs(); renderCards();
      cards = $$(".app-card");
    }
    shuffling = true;
    shuffleBtn.disabled = true;

    const chosenIndex = Math.floor(Math.random() * cards.length);
    const totalSteps = cards.length * 2 + chosenIndex + 1;
    let step = 0;
    resultEl.textContent = "今日の気分をさがしています…";

    const spin = () => {
      cards.forEach((c) => c.classList.remove("is-spotlight"));
      cards[step % cards.length].classList.add("is-spotlight");
      step++;
      if (step < totalSteps) {
        const delay = 70 + Math.pow(step / totalSteps, 3) * 320;
        setTimeout(spin, delay);
        return;
      }
      const card = cards[chosenIndex];
      const app = appById(card.dataset.app);
      card.classList.add("is-chosen");
      card.scrollIntoView({ behavior: "smooth", block: "nearest" });
      resultEl.textContent = `✦ 今日は「${app.mood}」— ${app.name} を開きます`;
      setTimeout(() => {
        const opened = openApp(app);
        cards.forEach((c) => c.classList.remove("is-spotlight", "is-chosen"));
        shuffling = false;
        shuffleBtn.disabled = false;
        if (!opened) {
          resultEl.textContent = `✦ 今日は「${app.mood}」— `;
          const link = document.createElement("a");
          link.href = appUrl(app);
          link.target = "_blank";
          link.rel = "noopener";
          link.className = "result-link";
          link.textContent = `${app.name} をクリックして開く →`;
          resultEl.appendChild(link);
          card.classList.add("is-spotlight");
          setTimeout(() => card.classList.remove("is-spotlight"), 2500);
        }
      }, 700);
    };
    spin();
  }
  shuffleBtn.addEventListener("click", shuffle);

  /* ---------- キーボードショートカット ---------- */
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = (e.target.tagName || "").toLowerCase();
    if (tag === "input" || tag === "textarea" || e.target.isContentEditable) return;
    if (/^[1-9]$/.test(e.key)) {
      const app = APPS[Number(e.key) - 1];
      if (app) { e.preventDefault(); openApp(app); }
    } else if (e.key === "r" || e.key === "R") {
      e.preventDefault();
      shuffle();
    } else if (e.key === "/") {
      e.preventDefault();
      searchInput.focus();
    }
  });

  /* =========================================================
     6. クイックメモ（自動保存）
     ========================================================= */
  const memoEl = $("#memoText");
  const saveState = $("#saveState");
  memoEl.value = prefs.memo;
  let memoTimer;
  memoEl.addEventListener("input", () => {
    saveState.textContent = "入力中…";
    saveState.classList.remove("saved");
    clearTimeout(memoTimer);
    memoTimer = setTimeout(() => {
      prefs.memo = memoEl.value;
      const ok = savePrefs();
      saveState.textContent = ok ? "保存しました ✓" : "保存できませんでした";
      saveState.classList.toggle("saved", ok);
    }, 500);
  });

  /* =========================================================
     7. お気に入り水色コード
     ========================================================= */
  const listEl = $("#colorList");
  const form = $("#colorForm");
  const picker = $("#colorPicker");
  const hexInput = $("#colorInput");
  const nameInput = $("#colorName");

  function normalizeHex(v) {
    let s = String(v || "").trim().replace(/^#?/, "#").toUpperCase();
    if (/^#[0-9A-F]{3}$/.test(s)) s = "#" + s.slice(1).split("").map((c) => c + c).join("");
    return /^#[0-9A-F]{6}$/.test(s) ? s : null;
  }

  function renderColors() {
    listEl.innerHTML = "";
    if (!prefs.colors.length) {
      const li = document.createElement("li");
      li.className = "empty";
      li.textContent = "好きな水色を追加してみてね";
      listEl.appendChild(li);
      return;
    }
    prefs.colors.forEach((c, i) => {
      const li = document.createElement("li");
      li.className = "color-item";

      const sw = document.createElement("button");
      sw.type = "button";
      sw.className = "swatch";
      sw.style.background = c.hex;
      sw.setAttribute("aria-label", `${c.hex} をコピー`);
      sw.addEventListener("click", () => copy(c.hex));

      const meta = document.createElement("div");
      meta.className = "color-meta";
      const b = document.createElement("b");
      b.textContent = c.hex;
      const span = document.createElement("span");
      span.textContent = c.name || "—";
      meta.append(b, span);
      meta.addEventListener("click", () => copy(c.hex));

      const del = document.createElement("button");
      del.type = "button";
      del.className = "del-btn";
      del.textContent = "×";
      del.setAttribute("aria-label", `${c.hex} を削除`);
      del.addEventListener("click", () => {
        prefs.colors.splice(i, 1);
        savePrefs();
        renderColors();
      });

      li.append(sw, meta, del);
      listEl.appendChild(li);
    });
  }

  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); } catch { /* noop */ }
      ta.remove();
    }
    toast(`${text} をコピーしました`);
  }

  picker.addEventListener("input", () => {
    hexInput.value = picker.value.toUpperCase();
    hexInput.classList.remove("invalid");
  });
  hexInput.addEventListener("input", () => {
    const hex = normalizeHex(hexInput.value);
    hexInput.classList.toggle("invalid", !!hexInput.value && !hex);
    if (hex) picker.value = hex.toLowerCase();
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const hex = normalizeHex(hexInput.value || picker.value);
    if (!hex) {
      hexInput.classList.add("invalid");
      toast("#RRGGBB の形で入力してね");
      return;
    }
    if (prefs.colors.some((c) => c.hex === hex)) {
      toast(`${hex} はもう登録されています`);
      return;
    }
    prefs.colors.unshift({ hex, name: nameInput.value.trim() });
    savePrefs();
    renderColors();
    hexInput.value = "";
    nameInput.value = "";
    toast(`${hex} を追加しました`);
  });

  /* =========================================================
     8. 背景のあわ
     ========================================================= */
  const field = $("#bubbleField");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduce) {
    const count = window.innerWidth < 600 ? 9 : 16;
    for (let i = 0; i < count; i++) {
      const b = document.createElement("span");
      b.className = "bubble";
      const size = 8 + Math.random() * 26;
      b.style.width = b.style.height = `${size}px`;
      b.style.left = `${Math.random() * 100}%`;
      b.style.animationDuration = `${16 + Math.random() * 18}s`;
      b.style.animationDelay = `${-Math.random() * 30}s`;
      b.style.setProperty("--sway", `${(Math.random() - 0.5) * 80}px`);
      field.appendChild(b);
    }
  }

  /* ---------- 戻るボタンで戻ってきたとき ---------- */
  window.addEventListener("pageshow", (e) => {
    if (!e.persisted) return;
    const fresh = loadPrefs();
    prefs.favorites = fresh.favorites;
    prefs.recent = fresh.recent;
    renderCards();
    renderQuick();
  });

  /* ---------- 起動 ---------- */
  renderTabs();
  renderCards();
  renderQuick();
  renderColors();
})();
