/* =========================================================
   水色おみくじ ＆ 今日のラッキーアイテムメーカー
   Mizuiro Studio — Vanilla JavaScript
   ========================================================= */
(() => {
  'use strict';

  /* ---------------------------------------------------------
     データ
     --------------------------------------------------------- */
  const RANKS = [
    { id: 'soyokaze', name: 'そよ風吉',     yomi: 'そよかぜきち',       level: 2, weight: 16, accent: '#7ccbea', tagline: 'やさしい風が、背中をそっと押してくれる日。' },
    { id: 'awayuki',  name: 'あわゆき吉',   yomi: 'あわゆききち',       level: 2, weight: 14, accent: '#93d3ee', tagline: 'ふんわり軽やかに、肩の力を抜いていこう。' },
    { id: 'shizuku',  name: 'しずく吉',     yomi: 'しずくきち',         level: 3, weight: 16, accent: '#5fbfe6', tagline: '小さな一滴が、きれいな波紋を広げる日。' },
    { id: 'hidamari', name: 'ひだまり吉',   yomi: 'ひだまりきち',       level: 3, weight: 14, accent: '#6fc6e4', tagline: 'あたたかな場所で、心がほどけていく日。' },
    { id: 'sazanami', name: 'さざなみ吉',   yomi: 'さざなみきち',       level: 3, weight: 12, accent: '#4fb7d8', tagline: 'ゆらゆら揺れながら、ちゃんと前に進める日。' },
    { id: 'nijiiro',  name: 'にじいろ吉',   yomi: 'にじいろきち',       level: 4, weight: 12, accent: '#5ec4ef', tagline: '雨上がりみたいに、うれしい発見がある日。' },
    { id: 'kirameki', name: 'きらめき大吉', yomi: 'きらめきだいきち',   level: 5, weight: 10, accent: '#3fb0e3', tagline: '水面の光のように、あなたがきらきら輝く日。' },
    { id: 'manten',   name: '満天スカイ吉', yomi: 'まんてんすかいきち', level: 5, weight: 6,  accent: '#2ca9e1', tagline: '見上げた空ぜんぶが、あなたの味方の日。' },
  ];

  const MESSAGES = [
    'がんばりすぎなくて大丈夫。いつものあなたで、もう十分すてきです。',
    '今日はペースを落としてもいい日。ゆっくり進むほど、景色がよく見えます。',
    'あなたが積み重ねてきたことは、ちゃんと水面の下で光っています。',
    'できなかったことより、できたことをひとつ数えてみて。きっと見つかります。',
    '深呼吸ひとつで、心の空はまた晴れていきます。',
    '小さな「うれしい」が、今日のあちこちに隠れていますよ。',
    'だれかにやさしくできたあなたは、今日いちばんのMVPです。',
    '休むことも、前に進むための大切な一歩です。',
    '焦らなくても大丈夫。水が流れるように、物事は自然と良い方向へ。',
    'あなたの笑顔が、まわりの空気をふわっと明るくしています。',
    '肩の荷物は、少しだけ下ろしてもいいんです。',
    '思いがけないところから、うれしい知らせが届きそうな予感。',
    '昨日より1ミリ進めたら、それはもう大成功です。',
    'あなたのペースが、あなたにとってのいちばん。比べなくて大丈夫。',
    '澄んだ気持ちで選んだことは、きっと良い流れを運んできます。',
    '今日はちょっとだけ自分を甘やかして、ごほうびをあげてくださいね。',
    'ふと見上げた空が、いつでもあなたを応援しています。',
    'がんばってきたあなたに、やさしい風が吹く一日になりそうです。',
  ];

  const COLORS = [
    { name: '水色',         hex: '#BCE2E8', desc: '澄んだ水を映した、やさしい基本の水色' },
    { name: '空色',         hex: '#A0D8EF', desc: '晴れた日の空をそのまま写した色' },
    { name: '勿忘草色',     hex: '#89C3EB', desc: '小さな花のような、可憐でやわらかな青' },
    { name: '白藍',         hex: '#C1E4E9', desc: '藍染めのいちばん淡い、透きとおる色' },
    { name: '瓶覗',         hex: '#A2D7DD', desc: '甕をそっと覗いたような、淡くはかない藍' },
    { name: '秘色',         hex: '#ABCED8', desc: '青磁を思わせる、しっとり上品な色' },
    { name: '天色',         hex: '#2CA9E1', desc: 'よく晴れた天頂の、まぶしい青' },
    { name: '露草色',       hex: '#38A1DB', desc: '朝露をまとった花の、さわやかな青' },
    { name: '白群',         hex: '#83CCD2', desc: '白みがかった、静かでやさしい青緑' },
    { name: '新橋色',       hex: '#59B9C6', desc: '明るく軽やかな、ちょっとモダンな水色' },
    { name: '浅葱色',       hex: '#00A3AF', desc: '若葱のような、凛と澄んだ青緑' },
    { name: 'アイスブルー', hex: '#D6F0F7', desc: '氷のかけらのような、ひんやり透明な色' },
    { name: 'ソーダブルー', hex: '#7FD3F0', desc: 'しゅわっと弾ける、元気いっぱいの水色' },
    { name: 'ラグーンブルー', hex: '#5CC6D0', desc: '南の島の浅瀬みたいな、きらめく青' },
    { name: 'ベビーブルー', hex: '#BFE0F5', desc: 'ふんわり包み込む、やさしい淡青' },
    { name: 'ミストブルー', hex: '#CFE3EC', desc: '朝霧に溶けるような、静かな青' },
  ];

  const ITEMS = [
    { name: '温かいほうじ茶',         note: '湯気を眺めるだけでも、ほっとひと息。' },
    { name: 'お気に入りの甘いお菓子', note: '「よくがんばったね」のごほうびに一粒どうぞ。' },
    { name: 'ふわふわのタオル',       note: '顔をうずめると、気持ちがふんわりリセット。' },
    { name: '水色のハンカチ',         note: 'ポケットに、小さな空をしのばせて。' },
    { name: 'ガラスのコップ',         note: '光を通す透明感が、心をすっきりさせてくれます。' },
    { name: 'ハンドクリーム',         note: 'がんばった手を、やさしくいたわって。' },
    { name: '炭酸水',                 note: 'しゅわしゅわの泡が、もやもやを流してくれそう。' },
    { name: 'ミントのタブレット',     note: 'すーっと爽やか、気分の切り替えスイッチ。' },
    { name: 'お気に入りのマグカップ', note: 'いつもの一杯が、ちょっと特別な時間に。' },
    { name: 'やわらかい靴下',         note: '足もとから、じんわりあたたかく。' },
    { name: '青空の写真',             note: 'スマホの待ち受けを、空に変えてみて。' },
    { name: 'シャボン玉',             note: 'ふーっと吹けば、気持ちも軽やかに。' },
    { name: '水色のペン',             note: '書く文字まで、すっきり澄んで見えるはず。' },
    { name: 'ラムネ',                 note: 'カラコロ鳴るビー玉に、なつかしい元気を。' },
    { name: 'はちみつレモン',         note: '甘酸っぱさで、からだも心もほっこり。' },
    { name: 'いい香りのハンドソープ', note: '手を洗うたびに、小さなリフレッシュ。' },
    { name: 'ふかふかのクッション',   note: 'ぎゅっと抱えて、ひと休み。' },
    { name: '水色の付箋',             note: 'やさしい言葉をひとこと書いて、貼ってみて。' },
    { name: 'お気に入りの入浴剤',     note: '今夜はお湯の中で、ゆっくりほどけましょう。' },
    { name: '星形のクッキー',         note: '小さな星が、今日をきらっと照らします。' },
    { name: 'ホットミルク',           note: 'ゆっくり飲めば、ぐっすり眠れる予感。' },
    { name: 'ガラスのビー玉',         note: '光にかざすと、小さな水色の世界が広がります。' },
  ];

  const ACTIONS = [
    { name: '大きく背伸びする',               note: '両手を空へ。からだがふっと軽くなります。' },
    { name: '窓を開けて空気を入れ替える',     note: '新しい風と一緒に、気分も入れ替え。' },
    { name: '空を見上げて雲の形を探す',       note: '何に見えるか、ゆっくり眺めてみて。' },
    { name: 'ゆっくり深呼吸を3回する',        note: '吸って、少し止めて、ゆっくり吐いて。' },
    { name: 'コップ一杯の水を飲む',           note: 'からだの中から、すっきりリフレッシュ。' },
    { name: '肩をくるくる回す',               note: '前に5回、後ろに5回。こわばりがほどけます。' },
    { name: '好きな曲を1曲だけ聴く',          note: '1曲ぶんの、自分だけの時間を。' },
    { name: '机の上をひとつだけ片づける',     note: '小さく整うと、気持ちも整います。' },
    { name: '目を閉じて30秒休む',             note: '目もこころも、ちょっとひと休み。' },
    { name: '自分に「おつかれさま」と言う',   note: '声に出すと、ちゃんと自分に届きます。' },
    { name: '手のひらを温めて目元にあてる',   note: '両手をこすり合わせて、そっと目元へ。' },
    { name: '口角をきゅっと上げてみる',       note: 'ふしぎと、じんわり元気が湧いてきます。' },
    { name: '今日よかったことを1つ思い出す',  note: 'どんなに小さなことでも大丈夫。' },
    { name: '足首をくるくる回す',             note: '足もとがゆるむと、全身がほっとします。' },
    { name: 'お茶を一口ゆっくり味わう',       note: '温度や香りを、丁寧に感じてみて。' },
    { name: '首をゆっくり左右に倒す',         note: '呼吸に合わせて、じんわりストレッチ。' },
    { name: '誰かに「ありがとう」を送る',     note: '短いメッセージでも、心がぽかぽか。' },
    { name: '好きな香りをかぐ',               note: 'ハンドクリームでも石けんでも。' },
    { name: '手帳に花丸をひとつ描く',         note: '今日のあなたに、花丸をあげましょう。' },
    { name: '1分だけぼーっとする',            note: 'なにもしない時間も、大切なひととき。' },
    { name: '鼻歌をひとつ歌う',               note: '小さなハミングで、気分がやわらぎます。' },
  ];

  /* ---------------------------------------------------------
     ストレージ
     --------------------------------------------------------- */
  const KEY = {
    today: 'mizuiroOmikuji.today',
    history: 'mizuiroOmikuji.history',
    favorites: 'mizuiroOmikuji.favorites',
    mode: 'mizuiroOmikuji.mode',
  };
  const HISTORY_MAX = 60;

  const store = {
    get(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch (e) { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); return true; }
      catch (e) { return false; }
    },
  };

  /* ---------------------------------------------------------
     乱数（日替わりは日付から決まるシード付き乱数）
     --------------------------------------------------------- */
  function xmur3(str) {
    let h = 1779033703 ^ str.length;
    for (let i = 0; i < str.length; i++) {
      h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    return () => {
      h = Math.imul(h ^ (h >>> 16), 2246822507);
      h = Math.imul(h ^ (h >>> 13), 3266489909);
      return (h ^= h >>> 16) >>> 0;
    };
  }
  function mulberry32(a) {
    return () => {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];
  function pickWeighted(rng, arr) {
    const total = arr.reduce((s, r) => s + r.weight, 0);
    let n = rng() * total;
    for (const r of arr) { if ((n -= r.weight) < 0) return r; }
    return arr[arr.length - 1];
  }

  /* ---------------------------------------------------------
     日付ユーティリティ
     --------------------------------------------------------- */
  const pad = (n) => String(n).padStart(2, '0');
  function todayKey(d = new Date()) {
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }
  function formatDate(ts, withTime = true) {
    const d = new Date(ts);
    const base = `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
    return withTime ? `${base} ${pad(d.getHours())}:${pad(d.getMinutes())}` : base;
  }

  /* ---------------------------------------------------------
     おみくじ生成
     --------------------------------------------------------- */
  function generate(mode) {
    const date = todayKey();
    const rng = mode === 'daily'
      ? mulberry32(xmur3(`mizuiro-omikuji:${date}`)())
      : Math.random;
    const rank = pickWeighted(rng, RANKS);
    return {
      id: mode === 'daily'
        ? `daily-${date}`
        : `kimagure-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      mode,
      date,
      createdAt: Date.now(),
      rank: { id: rank.id, name: rank.name, yomi: rank.yomi, level: rank.level, accent: rank.accent, tagline: rank.tagline },
      message: pick(rng, MESSAGES),
      color: { ...pick(rng, COLORS) },
      item: { ...pick(rng, ITEMS) },
      action: { ...pick(rng, ACTIONS) },
    };
  }

  function getTodayStored() {
    const t = store.get(KEY.today, null);
    return t && t.date === todayKey() ? t.result : null;
  }

  function getDailyResult() {
    const stored = getTodayStored();
    if (stored) return stored;
    const result = generate('daily');
    store.set(KEY.today, { date: result.date, result });
    return result;
  }

  /* ---------------------------------------------------------
     履歴・お気に入り
     --------------------------------------------------------- */
  const getHistory = () => store.get(KEY.history, []);
  const getFavorites = () => store.get(KEY.favorites, []);
  const isFav = (id) => getFavorites().some((r) => r.id === id);

  function addHistory(result) {
    const list = getHistory().filter((r) => r.id !== result.id);
    list.unshift(result);
    store.set(KEY.history, list.slice(0, HISTORY_MAX));
  }

  function toggleFav(result) {
    let favs = getFavorites();
    const saved = favs.some((r) => r.id === result.id);
    if (saved) favs = favs.filter((r) => r.id !== result.id);
    else favs.unshift(result);
    store.set(KEY.favorites, favs);
    return !saved;
  }

  function findById(id) {
    return getFavorites().find((r) => r.id === id) || getHistory().find((r) => r.id === id) || null;
  }

  /* ---------------------------------------------------------
     DOM
     --------------------------------------------------------- */
  const $ = (sel) => document.querySelector(sel);
  const el = {
    bubbles: $('#bubbles'),
    modeTabs: $('.mode-tabs'),
    modeNote: $('#modeNote'),
    stage: $('#stage'),
    ripples: $('#ripples'),
    sparkles: $('#sparkles'),
    card: $('#card'),
    backLabel: $('#backLabel'),
    rankName: $('#rankName'),
    rankYomi: $('#rankYomi'),
    rankLevel: $('#rankLevel'),
    rankTagline: $('#rankTagline'),
    backDate: $('#backDate'),
    drawBtn: $('#drawBtn'),
    drawBtnLabel: $('#drawBtnLabel'),
    resultPanel: $('#resultPanel'),
    resKicker: $('#resKicker'),
    resTitle: $('#resTitle'),
    resMessage: $('#resMessage'),
    swatchBtn: $('#swatchBtn'),
    resSwatch: $('#resSwatch'),
    resColorName: $('#resColorName'),
    resColorHex: $('#resColorHex'),
    resColorDesc: $('#resColorDesc'),
    resItem: $('#resItem'),
    resItemNote: $('#resItemNote'),
    resAction: $('#resAction'),
    resActionNote: $('#resActionNote'),
    favBtn: $('#favBtn'),
    pngBtn: $('#pngBtn'),
    archiveList: $('#archiveList'),
    archiveFoot: $('#archiveFoot'),
    favCount: $('#favCount'),
    histCount: $('#histCount'),
    clearHistoryBtn: $('#clearHistoryBtn'),
    modal: $('#modal'),
    modalBody: $('#modalBody'),
    modalFavBtn: $('#modalFavBtn'),
    modalPngBtn: $('#modalPngBtn'),
    toast: $('#toast'),
  };

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // タッチ端末かどうか（コピー案内の文言を「タップ」に）
  const isTouch = window.matchMedia('(hover: none)').matches;
  const COPY_HINT = isTouch ? 'タップでコピー' : 'クリックでコピー';
  const isNarrow = () => window.matchMedia('(max-width: 768px)').matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, reduceMotion ? Math.min(ms, 120) : ms));

  const state = {
    mode: store.get(KEY.mode, 'daily') === 'random' ? 'random' : 'daily',
    last: { daily: null, random: null },
    current: null,
    busy: false,
    archiveTab: 'favorites',
    modalResult: null,
  };

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------------------------------------------------------
     背景の泡
     --------------------------------------------------------- */
  function makeBubbles() {
    if (reduceMotion) return;
    const n = window.innerWidth < 640 ? 10 : 18;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < n; i++) {
      const s = document.createElement('span');
      const size = 6 + Math.random() * 26;
      s.style.width = s.style.height = `${size}px`;
      s.style.left = `${Math.random() * 100}%`;
      s.style.animationDuration = `${14 + Math.random() * 18}s`;
      s.style.animationDelay = `${-Math.random() * 30}s`;
      frag.appendChild(s);
    }
    el.bubbles.appendChild(frag);
  }

  /* ---------------------------------------------------------
     トースト
     --------------------------------------------------------- */
  let toastTimer = null;
  function toast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove('is-show'), 2200);
  }

  /* ---------------------------------------------------------
     コピー
     --------------------------------------------------------- */
  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    ta.remove();
    return ok;
  }
  function copyText(text) {
    const done = () => toast(`${text} をコピーしました`);
    const fail = () => (fallbackCopy(text) ? done() : toast('コピーできませんでした…'));
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, fail);
    } else {
      fail();
    }
  }

  /* ---------------------------------------------------------
     描画
     --------------------------------------------------------- */
  function levelHTML(level) {
    return Array.from({ length: 5 }, (_, i) => `<i class="${i < level ? 'on' : ''}"></i>`).join('');
  }

  function fillCard(r) {
    el.card.style.setProperty('--accent', r.rank.accent);
    el.backLabel.textContent = r.mode === 'daily' ? '今日の運勢' : '気まぐれの運勢';
    el.rankName.textContent = r.rank.name;
    el.rankYomi.textContent = r.rank.yomi;
    el.rankLevel.innerHTML = levelHTML(r.rank.level);
    el.rankTagline.textContent = r.rank.tagline;
    el.backDate.textContent = formatDate(r.createdAt, r.mode !== 'daily');
  }

  function showResult(r) {
    state.current = r;
    el.resKicker.textContent = r.mode === 'daily' ? `${formatDate(r.createdAt, false)} のメッセージ` : '気まぐれメッセージ';
    el.resTitle.textContent = r.rank.name;
    el.resMessage.textContent = r.message;
    el.resSwatch.style.background = r.color.hex;
    el.resColorName.textContent = r.color.name;
    el.resColorHex.textContent = r.color.hex;
    el.resColorDesc.textContent = r.color.desc;
    el.resItem.textContent = r.item.name;
    el.resItemNote.textContent = r.item.note;
    el.resAction.textContent = r.action.name;
    el.resActionNote.textContent = r.action.note;
    setFavBtn(el.favBtn, isFav(r.id));

    // 再表示時にもふわっと出るようアニメーションをリセット
    el.resultPanel.hidden = true;
    void el.resultPanel.offsetWidth;
    el.resultPanel.hidden = false;
  }

  function hideResult() {
    el.resultPanel.hidden = true;
  }

  function setFavBtn(btn, saved) {
    btn.classList.toggle('is-saved', saved);
    btn.setAttribute('aria-pressed', String(saved));
    btn.querySelector('.fav-icon').textContent = saved ? '♥' : '♡';
    btn.querySelector('.fav-label').textContent = saved ? 'お気に入り保存済み' : 'お気に入りに残す';
  }

  /* ---------------------------------------------------------
     演出
     --------------------------------------------------------- */
  function spawnRipples() {
    for (let i = 0; i < 3; i++) {
      const r = document.createElement('span');
      r.className = 'ripple';
      r.style.animationDelay = `${i * 0.22}s`;
      el.ripples.appendChild(r);
      setTimeout(() => r.remove(), 2600);
    }
  }
  function spawnSparkles() {
    const n = 22;
    for (let i = 0; i < n; i++) {
      const s = document.createElement('span');
      s.className = 'sparkle';
      const angle = (Math.PI * 2 * i) / n + Math.random() * 0.4;
      const dist = 120 + Math.random() * 120;
      s.style.setProperty('--x', `${Math.cos(angle) * dist}px`);
      s.style.setProperty('--y', `${Math.sin(angle) * dist}px`);
      s.style.setProperty('--s', `${5 + Math.random() * 9}px`);
      s.style.animationDelay = `${Math.random() * 0.15}s`;
      el.sparkles.appendChild(s);
      setTimeout(() => s.remove(), 1700);
    }
  }

  /* ---------------------------------------------------------
     モード
     --------------------------------------------------------- */
  function updateModeUI() {
    el.modeTabs.dataset.mode = state.mode;
    document.querySelectorAll('.mode-tab').forEach((t) => {
      const active = t.dataset.mode === state.mode;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', String(active));
    });
    updateDrawUI();
  }

  function updateDrawUI() {
    if (state.mode === 'daily') {
      const drawn = !!getTodayStored();
      el.modeNote.textContent = drawn
        ? '今日はもう引きました。同じ日なら、何度ひらいても同じ結果です。'
        : '1日1回の日替わりおみくじ。同じ日なら同じ結果がもう一度あらわれます。';
      el.drawBtnLabel.textContent = drawn ? 'もう一度ひらく' : 'おみくじを引く';
    } else {
      el.modeNote.textContent = '何度でも引ける気まぐれおみくじ。気分転換にどうぞ。';
      el.drawBtnLabel.textContent = state.last.random ? 'もう一枚引く' : 'おみくじを引く';
    }
  }

  async function switchMode(mode) {
    if (state.busy || mode === state.mode) return;
    state.mode = mode;
    store.set(KEY.mode, mode);
    updateModeUI();

    const r = state.last[mode];
    if (el.card.classList.contains('is-flipped')) {
      el.card.classList.remove('is-flipped');
      hideResult();
      if (r) {
        state.busy = true;
        await wait(550);
        fillCard(r);
        el.card.classList.add('is-flipped');
        await wait(450);
        showResult(r);
        state.busy = false;
      }
    } else if (r) {
      fillCard(r);
      el.card.classList.add('is-flipped');
      showResult(r);
    }
  }

  /* ---------------------------------------------------------
     おみくじを引く
     --------------------------------------------------------- */
  async function draw() {
    if (state.busy) return;
    state.busy = true;
    el.drawBtn.disabled = true;

    const mode = state.mode;
    const result = mode === 'daily' ? getDailyResult() : generate('random');

    if (el.card.classList.contains('is-flipped')) {
      el.card.classList.remove('is-flipped');
      hideResult();
      await wait(700);
    }

    // チャージ（光が集まる）
    el.card.classList.add('is-charging');
    el.stage.classList.add('is-charging');
    await wait(900);

    // 波紋と光の粒 → カードがめくれる
    spawnRipples();
    spawnSparkles();
    el.card.classList.remove('is-charging');
    el.stage.classList.remove('is-charging');
    fillCard(result);
    el.card.classList.add('is-flipped');
    await wait(750);

    state.last[mode] = result;
    addHistory(result);
    showResult(result);
    renderArchive();

    // スマホ幅では、めくれたあと結果へそっとスクロール
    if (isNarrow()) {
      setTimeout(() => {
        el.resultPanel.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      }, reduceMotion ? 0 : 450);
    }

    state.busy = false;
    el.drawBtn.disabled = false;
    updateDrawUI();
  }

  /* ---------------------------------------------------------
     おみくじノート（お気に入り・履歴）
     --------------------------------------------------------- */
  function miniCardHTML(r, i) {
    const saved = isFav(r.id);
    const tag = r.mode === 'daily' ? '日替わり' : '気まぐれ';
    const when = r.mode === 'daily' ? formatDate(r.createdAt, false) : formatDate(r.createdAt);
    return `
      <div class="mini-card" style="--mini-color:${esc(r.color.hex)};animation-delay:${Math.min(i, 12) * 0.04}s">
        <button type="button" class="mini-open" data-open="${esc(r.id)}" aria-label="${esc(r.rank.name)}（${esc(when)}）をひらく">
          <span class="mini-meta"><span class="mini-tag">${tag}</span>${esc(when)}</span>
          <span class="mini-rank">${esc(r.rank.name)}</span>
          <span class="mini-line"><span class="mini-chip" style="background:${esc(r.color.hex)}"></span>${esc(r.color.name)} ・ ${esc(r.item.name)}</span>
        </button>
        <button type="button" class="mini-star ${saved ? 'is-saved' : ''}" data-fav="${esc(r.id)}"
          aria-label="${saved ? 'お気に入りから外す' : 'お気に入りに残す'}" title="${saved ? 'お気に入りから外す' : 'お気に入りに残す'}">${saved ? '♥' : '♡'}</button>
      </div>`;
  }

  function renderArchive() {
    const favs = getFavorites();
    const hist = getHistory();
    el.favCount.textContent = favs.length;
    el.histCount.textContent = hist.length;

    document.querySelectorAll('.archive-tab').forEach((t) => {
      const active = t.dataset.tab === state.archiveTab;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', String(active));
    });

    const list = state.archiveTab === 'favorites' ? favs : hist;
    if (!list.length) {
      el.archiveList.innerHTML = state.archiveTab === 'favorites'
        ? '<p class="empty"><b>♡</b>お気に入りはまだありません。<br>心に残ったおみくじを「お気に入りに残す」で保存できます。</p>'
        : '<p class="empty"><b>💧</b>まだ履歴はありません。<br>おみくじを引くと、ここに記録されていきます。</p>';
    } else {
      el.archiveList.innerHTML = list.map(miniCardHTML).join('');
    }
    el.archiveFoot.hidden = !(state.archiveTab === 'history' && hist.length);
    resetClearBtn();
  }

  let clearTimer = null;
  function resetClearBtn() {
    clearTimeout(clearTimer);
    el.clearHistoryBtn.classList.remove('is-confirm');
    el.clearHistoryBtn.textContent = '履歴をすべて消す';
  }
  function onClearHistory() {
    if (!el.clearHistoryBtn.classList.contains('is-confirm')) {
      el.clearHistoryBtn.classList.add('is-confirm');
      el.clearHistoryBtn.textContent = 'もう一度押すと消去します（お気に入りは残ります）';
      clearTimeout(clearTimer);
      clearTimer = setTimeout(resetClearBtn, 3500);
      return;
    }
    store.set(KEY.history, []);
    renderArchive();
    toast('履歴を消去しました');
  }

  /* ---------------------------------------------------------
     モーダル
     --------------------------------------------------------- */
  let lastFocus = null;
  function openModal(r) {
    state.modalResult = r;
    lastFocus = document.activeElement;
    const when = r.mode === 'daily' ? formatDate(r.createdAt, false) : formatDate(r.createdAt);
    el.modalBody.innerHTML = `
      <div class="modal-rank" style="--accent:${esc(r.rank.accent)}">
        <p class="meta">${r.mode === 'daily' ? '日替わり' : '気まぐれ'} ・ ${esc(when)}</p>
        <h3 id="modalTitle">${esc(r.rank.name)}</h3>
        <p class="tag">${esc(r.rank.tagline)}</p>
      </div>
      <div class="modal-list">
        <div class="result-block block-message">
          <h4 class="block-title"><span class="dot"></span>総合運のひとこと</h4>
          <p class="message-text">${esc(r.message)}</p>
        </div>
        <div class="result-block">
          <h4 class="block-title"><span class="dot"></span>ラッキー水色</h4>
          <button type="button" class="swatch-btn" data-copy="${esc(r.color.hex)}" title="クリックでHEXコードをコピー">
            <span class="swatch" style="background:${esc(r.color.hex)}"></span>
            <span class="color-info">
              <span class="color-name">${esc(r.color.name)}</span>
              <span class="color-hex">${esc(r.color.hex)}</span>
              <span class="color-desc">${esc(r.color.desc)}</span>
            </span>
            <span class="copy-hint">${COPY_HINT}</span>
          </button>
        </div>
        <div class="result-block">
          <h4 class="block-title"><span class="dot"></span>ラッキーアイテム</h4>
          <p class="big-text">${esc(r.item.name)}</p>
          <p class="note-text">${esc(r.item.note)}</p>
        </div>
        <div class="result-block">
          <h4 class="block-title"><span class="dot"></span>ラッキーアクション</h4>
          <p class="big-text">${esc(r.action.name)}</p>
          <p class="note-text">${esc(r.action.note)}</p>
        </div>
      </div>`;
    setFavBtn(el.modalFavBtn, isFav(r.id));
    el.modal.hidden = false;
    document.body.style.overflow = 'hidden';
    el.modal.querySelector('.modal-close').focus();
  }
  function closeModal() {
    el.modal.hidden = true;
    document.body.style.overflow = '';
    state.modalResult = null;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  /* ---------------------------------------------------------
     PNG 書き出し（Canvas）
     --------------------------------------------------------- */
  const FONT = '"Hiragino Maru Gothic ProN","Hiragino Maru Gothic Pro","BIZ UDPGothic","Yu Gothic UI","Yu Gothic","YuGothic","Meiryo","Noto Sans JP",sans-serif';

  function rrect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function wrapLines(ctx, text, maxWidth) {
    const lines = [];
    let line = '';
    const noStart = '、。，．・：；？！ー)）」』】〕〉》"\'' + 'ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮ';
    for (const ch of Array.from(text)) {
      const test = line + ch;
      if (ctx.measureText(test).width > maxWidth && line) {
        // 行頭禁則：句読点などは前の行にぶら下げる
        if (noStart.includes(ch)) { line = test; continue; }
        lines.push(line);
        line = ch;
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  function drawDrop(ctx, cx, cy, s, fill) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    ctx.beginPath();
    ctx.moveTo(0, -27);
    ctx.bezierCurveTo(0, -27, -20, -2, -20, 10);
    ctx.arc(0, 10, 20, Math.PI, 0, true);
    ctx.bezierCurveTo(20, -2, 0, -27, 0, -27);
    ctx.closePath();
    if (fill === 'gradient') {
      // 変形後の座標系でグラデーションを作る
      const g = ctx.createLinearGradient(-20, -27, 20, 30);
      g.addColorStop(0, '#e9f8ff'); g.addColorStop(0.55, '#8fd4f0'); g.addColorStop(1, '#4fb3df');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.stroke();
    } else {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    ctx.restore();
  }

  function sectionHeader(ctx, label, x, y) {
    const g = ctx.createLinearGradient(x, y - 10, x + 16, y + 6);
    g.addColorStop(0, '#9fe0f8'); g.addColorStop(1, '#3aa9da');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x + 8, y - 8, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2489bb';
    ctx.font = `700 28px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(label, x + 28, y);
  }

  async function exportPNG(r) {
    if (!r) return;
    try {
      if (document.fonts && document.fonts.ready) { try { await document.fonts.ready; } catch (e) { /* noop */ } }
      const W = 1080, H = 1560;
      const cv = document.createElement('canvas');
      cv.width = W; cv.height = H;
      const ctx = cv.getContext('2d');
      const MONO = '"SFMono-Regular",Consolas,Menlo,monospace';

      // 背景グラデーションと光
      const bg = ctx.createLinearGradient(0, 0, W * 0.4, H);
      bg.addColorStop(0, '#f4fcff'); bg.addColorStop(0.45, '#d8f1fb'); bg.addColorStop(1, '#a9dbf1');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
      [[160, 140, 420, 'rgba(255,255,255,0.9)'], [960, 560, 460, 'rgba(140,212,240,0.45)'], [300, 1400, 480, 'rgba(255,255,255,0.7)']]
        .forEach(([x, y, rad, c]) => {
          const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
          g.addColorStop(0, c); g.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        });
      for (let i = 0; i < 18; i++) {
        const x = (i * 197 + 40) % W, y = (i * 331 + 20) % H, rad = 6 + ((i * 7) % 18);
        ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.5; ctx.stroke();
      }

      // ガラスカード
      const cx = 70, cy = 70, cw = W - 140, ch = H - 140;
      ctx.save();
      ctx.shadowColor = 'rgba(40,130,185,0.22)'; ctx.shadowBlur = 50; ctx.shadowOffsetY = 18;
      rrect(ctx, cx, cy, cw, ch, 48);
      ctx.fillStyle = 'rgba(255,255,255,0.62)'; ctx.fill();
      ctx.restore();
      rrect(ctx, cx, cy, cw, ch, 48);
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.stroke();
      rrect(ctx, cx + 18, cy + 18, cw - 36, ch - 36, 34);
      ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(108,196,232,0.35)'; ctx.stroke();

      const mid = W / 2;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';

      // ヘッダー
      ctx.fillStyle = '#5ba7cf';
      ctx.font = `600 22px ${FONT}`;
      ctx.fillText('M I Z U I R O   S T U D I O', mid, cy + 72);
      ctx.fillStyle = '#8fb0c2';
      ctx.font = `500 26px ${FONT}`;
      const when = r.mode === 'daily'
        ? `${formatDate(r.createdAt, false)} ・ 今日のおみくじ`
        : `${formatDate(r.createdAt)} ・ 気まぐれおみくじ`;
      ctx.fillText(when, mid, cy + 114);

      // しずく
      ctx.save();
      ctx.shadowColor = 'rgba(58,169,218,0.35)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 10;
      drawDrop(ctx, mid, cy + 190, 1.75, 'gradient');
      ctx.restore();
      drawDrop(ctx, mid - 12, cy + 204, 0.38, 'rgba(255,255,255,0.85)');

      // ランク
      const rg = ctx.createLinearGradient(mid - 260, 0, mid + 260, 0);
      rg.addColorStop(0, r.rank.accent); rg.addColorStop(1, '#2a8fc0');
      ctx.fillStyle = rg;
      ctx.font = `800 104px ${FONT}`;
      ctx.fillText(r.rank.name, mid, cy + 352);
      ctx.fillStyle = '#8fb0c2';
      ctx.font = `500 24px ${FONT}`;
      ctx.fillText(r.rank.yomi, mid, cy + 406);
      for (let i = 0; i < 5; i++) {
        drawDrop(ctx, mid - 80 + i * 40, cy + 446, 0.5, i < r.rank.level ? '#4fb6e0' : 'rgba(160,210,232,0.45)');
      }
      ctx.fillStyle = '#24506a';
      ctx.font = `500 30px ${FONT}`;
      ctx.fillText(r.rank.tagline, mid, cy + 516);

      // 区切り線
      const lg = ctx.createLinearGradient(cx + 80, 0, cx + cw - 80, 0);
      lg.addColorStop(0, 'rgba(108,196,232,0)'); lg.addColorStop(0.5, 'rgba(108,196,232,0.7)'); lg.addColorStop(1, 'rgba(108,196,232,0)');
      ctx.fillStyle = lg; ctx.fillRect(cx + 80, cy + 556, cw - 160, 2);

      const left = cx + 80, inner = cw - 160;
      let y = cy + 622;

      // 総合運のひとこと
      sectionHeader(ctx, '総合運のひとこと', left, y);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#24506a';
      ctx.font = `600 34px ${FONT}`;
      y += 60;
      wrapLines(ctx, r.message, inner).forEach((ln) => { ctx.fillText(ln, left, y); y += 54; });
      y += 34;

      // ラッキー水色
      sectionHeader(ctx, 'ラッキー水色', left, y);
      y += 26;
      rrect(ctx, left, y, inner, 150, 26);
      ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.save();
      ctx.shadowColor = 'rgba(52,132,180,0.3)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 6;
      ctx.beginPath(); ctx.arc(left + 85, y + 75, 52, 0, Math.PI * 2);
      ctx.fillStyle = r.color.hex; ctx.fill();
      ctx.restore();
      ctx.beginPath(); ctx.arc(left + 85, y + 75, 52, 0, Math.PI * 2);
      ctx.lineWidth = 6; ctx.strokeStyle = '#fff'; ctx.stroke();
      ctx.textAlign = 'left';
      ctx.fillStyle = '#24506a';
      ctx.font = `700 38px ${FONT}`;
      ctx.fillText(r.color.name, left + 170, y + 64);
      const nameW = ctx.measureText(r.color.name).width;
      ctx.fillStyle = '#2489bb';
      ctx.font = `600 28px ${MONO}`;
      ctx.fillText(r.color.hex, left + 170 + nameW + 22, y + 63);
      ctx.fillStyle = '#5b8197';
      ctx.font = `500 24px ${FONT}`;
      ctx.fillText(r.color.desc, left + 170, y + 110);
      y += 150 + 66;

      // ラッキーアイテム / ラッキーアクション（2カラム）
      const colW = (inner - 30) / 2;
      [['ラッキーアイテム', r.item], ['ラッキーアクション', r.action]].forEach(([label, obj], i) => {
        const x = left + i * (colW + 30);
        sectionHeader(ctx, label, x, y);
        rrect(ctx, x, y + 26, colW, 220, 26);
        ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 2; ctx.stroke();
        ctx.textAlign = 'left';
        ctx.fillStyle = '#24506a';
        ctx.font = `700 32px ${FONT}`;
        let yy = y + 84;
        wrapLines(ctx, obj.name, colW - 48).slice(0, 2).forEach((ln) => { ctx.fillText(ln, x + 24, yy); yy += 42; });
        ctx.fillStyle = '#5b8197';
        ctx.font = `500 23px ${FONT}`;
        yy += 6;
        wrapLines(ctx, obj.note, colW - 64).slice(0, 3).forEach((ln) => { ctx.fillText(ln, x + 24, yy); yy += 34; });
      });

      // フッター
      ctx.textAlign = 'center';
      ctx.fillStyle = '#8fb0c2';
      ctx.font = `500 22px ${FONT}`;
      ctx.fillText('水色おみくじ ＆ 今日のラッキーアイテムメーカー', mid, cy + ch - 46);

      const blob = await new Promise((res) => cv.toBlob(res, 'image/png'));
      if (!blob) throw new Error('toBlob failed');
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `mizuiro-omikuji_${r.date}_${r.rank.id}${r.mode === 'random' ? '_' + r.createdAt : ''}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      toast('画像を保存しました');
    } catch (e) {
      console.error(e);
      toast('画像の保存に失敗しました…');
    }
  }

  /* ---------------------------------------------------------
     イベント
     --------------------------------------------------------- */
  function bind() {
    el.drawBtn.addEventListener('click', draw);

    document.querySelectorAll('.mode-tab').forEach((t) => {
      t.addEventListener('click', () => switchMode(t.dataset.mode));
    });

    el.swatchBtn.addEventListener('click', () => state.current && copyText(state.current.color.hex));

    el.favBtn.addEventListener('click', () => {
      if (!state.current) return;
      const saved = toggleFav(state.current);
      setFavBtn(el.favBtn, saved);
      toast(saved ? 'お気に入りに残しました' : 'お気に入りから外しました');
      renderArchive();
    });

    el.pngBtn.addEventListener('click', () => exportPNG(state.current));

    document.querySelectorAll('.archive-tab').forEach((t) => {
      t.addEventListener('click', () => { state.archiveTab = t.dataset.tab; renderArchive(); });
    });

    el.archiveList.addEventListener('click', (e) => {
      const favBtn = e.target.closest('[data-fav]');
      if (favBtn) {
        const r = findById(favBtn.dataset.fav);
        if (!r) return;
        const saved = toggleFav(r);
        toast(saved ? 'お気に入りに残しました' : 'お気に入りから外しました');
        if (state.current && state.current.id === r.id) setFavBtn(el.favBtn, saved);
        renderArchive();
        return;
      }
      const open = e.target.closest('[data-open]');
      if (open) {
        const r = findById(open.dataset.open);
        if (r) openModal(r);
      }
    });

    el.clearHistoryBtn.addEventListener('click', onClearHistory);

    el.modal.addEventListener('click', (e) => {
      if (e.target.closest('[data-close]')) { closeModal(); return; }
      const copy = e.target.closest('[data-copy]');
      if (copy) copyText(copy.dataset.copy);
    });
    el.modalFavBtn.addEventListener('click', () => {
      const r = state.modalResult;
      if (!r) return;
      const saved = toggleFav(r);
      setFavBtn(el.modalFavBtn, saved);
      if (state.current && state.current.id === r.id) setFavBtn(el.favBtn, saved);
      toast(saved ? 'お気に入りに残しました' : 'お気に入りから外しました');
      renderArchive();
    });
    el.modalPngBtn.addEventListener('click', () => exportPNG(state.modalResult));

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !el.modal.hidden) closeModal();
    });

    // 日付をまたいで開きっぱなしでも、日替わりが新しくなるように
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') return;
      const r = state.last.daily;
      if (r && r.date !== todayKey()) {
        state.last.daily = null;
        if (state.mode === 'daily') {
          el.card.classList.remove('is-flipped');
          hideResult();
        }
        updateDrawUI();
      }
    });
  }

  /* ---------------------------------------------------------
     初期化
     --------------------------------------------------------- */
  function init() {
    makeBubbles();
    document.querySelectorAll('.copy-hint').forEach((n) => { n.textContent = COPY_HINT; });
    state.last.daily = getTodayStored();
    updateModeUI();
    renderArchive();
    bind();

    // 今日すでに引いていれば、日替わりモードで結果をそのまま表示
    if (state.mode === 'daily' && state.last.daily) {
      fillCard(state.last.daily);
      el.card.classList.add('is-flipped');
      showResult(state.last.daily);
    }
  }

  init();
})();
