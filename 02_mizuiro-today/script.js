/* =========================================================
   今日の水色 — script.js
   外部ライブラリなし・Vanilla JavaScript のみ
   ========================================================= */
'use strict';

(() => {
  /* ======================= データ ======================= */

  // 水色コレクション（nuance: fresh / soft / mint / lavender / clear）
  const COLORS = [
    { name: '朝露のペールブルー',       hex: '#CDEBFA', nuance: 'fresh',    desc: '葉っぱの先で光る、生まれたての朝の色。' },
    { name: '雲間のスカイミスト',       hex: '#B8DDF2', nuance: 'soft',     desc: '雲のすき間からのぞく、ふんわり霞んだ空。' },
    { name: 'ネモフィラソーダ',         hex: '#9CC9F2', nuance: 'fresh',    desc: '丘いちめんの青い花を、しゅわっと炭酸に溶かして。' },
    { name: '晴れ間のスカイブルー',     hex: '#8FD0F0', nuance: 'clear',    desc: '雨上がり、ぱっとひらけた空のまぶしさ。' },
    { name: 'ひんやり天然水',           hex: '#AEE6FF', nuance: 'clear',    desc: '山の湧き水みたいに、すっと透きとおる水色。' },
    { name: 'ミントソーダブルー',       hex: '#A8E6E2', nuance: 'mint',     desc: 'ミントの葉を浮かべた、涼やかなソーダ。' },
    { name: 'ラムネ瓶のアクア',         hex: '#9EE0DA', nuance: 'mint',     desc: 'ビー玉がころんと鳴る、夏祭りのガラス瓶。' },
    { name: '若葉と水のあいだ',         hex: '#B5E8DC', nuance: 'mint',     desc: '新緑と小川がまざりあう、やさしい境目の色。' },
    { name: 'ベビーブルーの午後',       hex: '#BFE0F7', nuance: 'soft',     desc: 'ブランケットにくるまったような、のんびり色。' },
    { name: '綿あめスカイ',             hex: '#D4ECFB', nuance: 'soft',     desc: 'ふわっと甘くほどける、淡い淡い空色。' },
    { name: 'シャボン玉の淡青',         hex: '#C8E7F5', nuance: 'soft',     desc: '風にのって虹色にゆれる、透明なまる。' },
    { name: 'ラベンダーミストブルー',   hex: '#B9C8F0', nuance: 'lavender', desc: 'ラベンダー畑に霧がかかった、夢みる水色。' },
    { name: '夜明けのアイリス',         hex: '#AFC0EE', nuance: 'lavender', desc: '夜と朝がとけあう、ほんの数分だけの色。' },
    { name: '紫陽花のしずく',           hex: '#A7BDEB', nuance: 'lavender', desc: '雨粒をまとった、梅雨どきの青むらさき。' },
    { name: '月光のペリウィンクル',     hex: '#C3CDF4', nuance: 'lavender', desc: '静かな夜に、窓辺へ差しこむ月あかり。' },
    { name: '夏空のセルリアン',         hex: '#6EC1EA', nuance: 'clear',    desc: '入道雲のうしろに広がる、まっすぐな青。' },
    { name: '深呼吸のアクアマリン',     hex: '#7FD3D8', nuance: 'mint',     desc: '胸いっぱいに吸いこみたくなる、海風の色。' },
    { name: '湖畔のターコイズ',         hex: '#78CCD0', nuance: 'mint',     desc: '森に囲まれた湖の、しんと澄んだ水面。' },
    { name: '青空ゼリー',               hex: '#86C8F0', nuance: 'clear',    desc: 'スプーンでぷるんとすくえそうな、きらきら空。' },
    { name: '氷砂糖のアイスブルー',     hex: '#D9F1F9', nuance: 'fresh',    desc: '口の中でゆっくりとける、冷たい甘さ。' },
    { name: '水彩のホライズン',         hex: '#A3D4EE', nuance: 'soft',     desc: '水彩絵の具でにじませた、遠くの地平線。' },
    { name: '波打ち際のティファニー',   hex: '#8DDDD3', nuance: 'mint',     desc: '白い砂浜に寄せては返す、透明な波。' },
    { name: '青いガラス玉',             hex: '#94C3E8', nuance: 'clear',    desc: '光にかざすと、小さな空が閉じこめられている。' },
    { name: 'ソーダフロートの泡',       hex: '#C6EEF0', nuance: 'fresh',    desc: 'アイスがとけだす、喫茶店の午後の泡。' },
    { name: '冬晴れのフロスティ',       hex: '#C9DEF2', nuance: 'fresh',    desc: '吐く息が白い、きりっと晴れた冬の朝。' },
    { name: '白昼夢のパウダーブルー',   hex: '#B3D6F0', nuance: 'soft',     desc: 'うとうとした午後に見る、やわらかな夢の色。' },
    { name: '春霞のブルーグレー',       hex: '#BCD3E3', nuance: 'soft',     desc: '遠くの山がかすむ、おだやかな春の日。' },
    { name: '星降るラベンダーアクア',   hex: '#B4D0F2', nuance: 'lavender', desc: '夜空と水面のあいだで、星がまたたく色。' },
    { name: '雨上がりのミストミント',   hex: '#BDE6E6', nuance: 'mint',     desc: '雨のにおいが残る、しっとり涼しい空気。' },
    { name: '天使のはしごブルー',       hex: '#A9D8F5', nuance: 'fresh',    desc: '雲の切れ間から光が降りる、特別な瞬間。' },
  ];

  const NUANCE_LABEL = {
    fresh: 'さわやか系', soft: 'ふんわり系', mint: 'ミント系', lavender: 'ラベンダー系', clear: 'すきとおる系',
  };

  // 時間帯ごとの癒やしメッセージ
  const MESSAGES = {
    morning: [
      'おはようございます。今日は、深呼吸ひとつ分だけゆっくり始めましょう。',
      '朝の光をすこし浴びるだけで、からだはちゃんと目を覚ましてくれます。',
      'がんばりすぎない朝に。白湯を一杯どうぞ。',
      '今日のあなたに、水色のいいことがありますように。',
      'まだ眠たくても大丈夫。少しずつ、少しずつ。',
      '窓をあけて、新しい空気を部屋に招きいれてみませんか。',
    ],
    noon: [
      'お昼の空を見上げてみて。きっと同じ水色がどこかにあります。',
      '肩の力をふっと抜いてみましょう。それだけで少し軽くなります。',
      'ここまでよくがんばりました。お水をひと口どうぞ。',
      'ちょっと目を閉じて、3回ゆっくり呼吸してみましょう。',
      '完璧じゃなくて大丈夫。今日はもう、十分えらいです。',
      '画面から目をはなして、遠くを眺めるひと休みを。',
    ],
    evening: [
      '夕方の空は、一日をがんばった人へのごほうびです。',
      '今日できたことを、ひとつだけ思い出してみましょう。',
      'あたたかい飲みもので、心のスイッチをゆるめましょう。',
      'そろそろ、自分にやさしくする時間です。',
      '傾いた光の中で、ゆっくり伸びをしてみませんか。',
      'やり残したことは、明日のあなたにまかせても大丈夫。',
    ],
    night: [
      '今日もおつかれさまでした。もう、ゆっくりしていいんですよ。',
      '夜は、がんばった心をそっと休ませる時間です。',
      '明かりを少し落として、静かな水色の夢を。',
      '眠れない夜も、ここで少しだけ深呼吸していってください。',
      'スマホを置いて、まぶたの裏に水色を思い浮かべてみて。',
      '今日のあなたも、ちゃんとすてきでした。おやすみなさい。',
    ],
  };

  // 色のニュアンスに合わせたひとこと（{name} に色名が入ります）
  const NUANCE_LINES = {
    fresh: [
      '「{name}」の澄んだ空気で、気持ちをそっとリセットしましょう。',
      '「{name}」みたいに、まっさらな気持ちで。',
      'さわやかな「{name}」が、ちいさな勇気をくれますように。',
      '「{name}」の光をひとすくい、胸の奥にしまっておきましょう。',
    ],
    soft: [
      '「{name}」のやわらかさで、心をふんわり包んで。',
      'とがった気持ちも、「{name}」がまあるくしてくれます。',
      '「{name}」みたいに、ふわっとゆるく過ごしてOKです。',
      '「{name}」色のブランケットに、くるまるイメージで。',
    ],
    mint: [
      '「{name}」のすーっとした涼しさで、頭をすっきり。',
      '「{name}」を思い浮かべて、冷たいお水をひと口。',
      '「{name}」の透明感で、もやもやを流してしまいましょう。',
      '「{name}」の風が、こわばった肩をなでていきます。',
    ],
    lavender: [
      '「{name}」の夢みる色で、心をゆっくり静めて。',
      '「{name}」は、がんばりすぎた心をなだめる色。',
      'ちょっとだけ空想にひたる時間を。「{name}」と一緒に。',
      '「{name}」のように、静かで深い呼吸をどうぞ。',
    ],
    clear: [
      '「{name}」のまっすぐな青のように、のびやかに。',
      '見上げた空が「{name}」なら、それだけでいい日です。',
      '「{name}」の透明さで、気持ちをクリアに。',
      '「{name}」みたいに、からっと軽やかにいきましょう。',
    ],
  };

  // ほっこり提案
  const COMFORTS = [
    { emoji: '🍵', cat: 'お茶',       title: 'あったかい緑茶',             desc: '両手で湯のみを包んで、立ちのぼる湯気をゆっくり眺めてみて。' },
    { emoji: '🫖', cat: 'お茶',       title: 'カモミールティー',           desc: 'りんごのような香りで、肩の力がふっと抜けていきます。' },
    { emoji: '🥛', cat: 'のみもの',   title: 'はちみつホットミルク',       desc: 'スプーン一杯のはちみつで、やさしい甘さをプラス。' },
    { emoji: '☕', cat: 'のみもの',   title: 'ゆっくりドリップコーヒー',   desc: 'お湯をそそぐ時間ごと、香りを味わってみましょう。' },
    { emoji: '🍋', cat: 'のみもの',   title: 'レモン白湯',                 desc: 'ほんのりすっぱい白湯で、からだの中からぽかぽかに。' },
    { emoji: '🍪', cat: 'おやつ',     title: 'クッキーを1枚だけ',          desc: '1枚だけ、ゆっくり噛んで味わうのがコツです。' },
    { emoji: '🍡', cat: 'おやつ',     title: 'みたらし団子',               desc: 'あまじょっぱいタレで、ほっとひと息。' },
    { emoji: '🍮', cat: 'おやつ',     title: 'とろけるプリン',             desc: 'スプーンですくう瞬間から、もうしあわせ。' },
    { emoji: '🍫', cat: 'おやつ',     title: 'ひとかけのチョコレート',     desc: '口の中でゆっくりとかして、香りを楽しんで。' },
    { emoji: '🍊', cat: 'おやつ',     title: 'みかんをひとつ',             desc: '皮をむくときの香りだけで、気分がほぐれます。' },
    { emoji: '🫧', cat: 'リラックス', title: '4秒吸って、8秒吐く',         desc: '吐く息を長めにすると、心がしずかに落ちつきます。' },
    { emoji: '🙆', cat: 'リラックス', title: '肩をぐるぐる回す',           desc: '前に5回、後ろに5回。こわばりがふわっとほどけます。' },
    { emoji: '👀', cat: 'リラックス', title: '遠くの景色を20秒',           desc: '窓の外のいちばん遠いところを眺めて、目を休めて。' },
    { emoji: '🎧', cat: 'リラックス', title: '好きな曲を1曲だけ',          desc: '目を閉じて、1曲ぶんだけ音にひたってみましょう。' },
    { emoji: '🌿', cat: 'リラックス', title: '植物にお水をあげる',         desc: '葉っぱのみどりと水の音に、ちょっと癒やされて。' },
    { emoji: '🧦', cat: 'リラックス', title: 'あったか靴下にはきかえる',   desc: '足元があたたまると、全身がほっとゆるみます。' },
    { emoji: '🛁', cat: 'リラックス', title: 'ぬるめのお風呂',             desc: 'ぬるめのお湯に、いつもより少し長めにつかって。' },
    { emoji: '🚶', cat: 'ちょっと動く', title: '5分だけおさんぽ',          desc: '空の水色を探しながら、近所をひとまわり。' },
    { emoji: '📝', cat: 'こころ',     title: 'うれしかったことを3つ書く',  desc: 'どんなに小さなことでも大丈夫。下のメモ欄にどうぞ。' },
    { emoji: '☁️', cat: 'こころ',     title: '雲のかたちを探す',           desc: '何に見えるかな？ ぼんやり眺めるだけでOK。' },
    { emoji: '🕯️', cat: 'こころ',     title: 'あかりを少し暗くする',       desc: '間接照明やキャンドルの光で、目と心を休めて。' },
  ];

  const MOODS = [
    { key: 'happy',  emoji: '😊', label: 'ごきげん' },
    { key: 'calm',   emoji: '😌', label: 'おだやか' },
    { key: 'normal', emoji: '🙂', label: 'ふつう' },
    { key: 'tired',  emoji: '😪', label: 'おつかれ' },
    { key: 'down',   emoji: '🥲', label: 'しょんぼり' },
  ];

  const BAND_LABEL = { morning: '🌅 朝', noon: '☀️ 昼', evening: '🌇 夕方', night: '🌙 夜' };
  const WEEK = ['日', '月', '火', '水', '木', '金', '土'];
  const SOURCE_LABEL = {
    today: '☀ 今日の水色', random: '🎲 ランダムパレット', fav: '♡ お気に入りから', history: '🕘 最近見たパレット',
  };
  const LS = { fav: 'mizuiro.favorites', hist: 'mizuiro.history', mood: 'mizuiro.moods' };
  const BASE_TITLE = document.title;

  /* ======================= ユーティリティ ======================= */

  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  const pad = (n) => String(n).padStart(2, '0');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const dateKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

  // 文字列 → 32bit ハッシュ（FNV-1a）。同じ日付なら必ず同じ値になる
  function hash(str) {
    let h = 2166136261;
    for (const ch of str) {
      h ^= ch.codePointAt(0);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  const store = {
    get(key, fallback) {
      try {
        const v = localStorage.getItem(key);
        return v ? JSON.parse(v) : fallback;
      } catch { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* 容量オーバー等は無視 */ }
    },
  };

  /* ---------- 色計算 ---------- */
  function hexToRgb(hex) {
    const n = parseInt(hex.replace('#', ''), 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }
  function rgbToHex({ r, g, b }) {
    return '#' + [r, g, b].map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('').toUpperCase();
  }
  function rgbToHsl({ r, g, b }) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const l = (max + min) / 2;
    let h = 0, s = 0;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
    }
    return { h, s: s * 100, l: l * 100 };
  }
  function hslToHex(h, s, l) {
    h = ((h % 360) + 360) % 360;
    s = clamp(s, 0, 100) / 100;
    l = clamp(l, 0, 100) / 100;
    const k = (n) => (n + h / 30) % 12;
    const a = s * Math.min(l, 1 - l);
    const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    return rgbToHex({ r: f(0) * 255, g: f(8) * 255, b: f(4) * 255 });
  }

  // メインの水色から、調和する5色パレットを作る
  function buildPalette(hex) {
    const { h, s, l } = rgbToHsl(hexToRgb(hex));
    return [
      { role: 'メイン',     hex: hex.toUpperCase() },
      { role: 'サブ',       hex: hslToHex(h - 14, s * 0.7, Math.min(l + 9, 92)) },
      { role: 'アクセント', hex: hslToHex(h + 6, clamp(s * 0.75, 35, 48), 39) },
      { role: 'ハイライト', hex: hslToHex(h + 170, 72, 87) },
      { role: 'ホワイト',   hex: hslToHex(h, 60, 97.5) },
    ];
  }

  function paletteFromIndex(index, source) {
    const c = COLORS[index];
    return {
      id: 'c' + index, index,
      name: c.name, hex: c.hex, nuance: c.nuance, desc: c.desc,
      colors: buildPalette(c.hex),
      source,
    };
  }
  const todayIndex = () => hash('mizuiro:' + dateKey()) % COLORS.length;
  const plainPalette = (p) => ({
    id: p.id, index: p.index, name: p.name, hex: p.hex, nuance: p.nuance, desc: p.desc, colors: p.colors,
  });

  /* ---------- トースト & コピー ---------- */
  let toastTimer = null;
  function toast(message, color) {
    const t = $('toast');
    t.replaceChildren();
    if (color) {
      const dot = el('i');
      dot.style.background = color;
      t.append(dot);
    }
    t.append(el('span', null, message));
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 1900);
  }

  async function copyText(text, color) {
    let ok = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        ok = true;
      }
    } catch { /* フォールバックへ */ }
    if (!ok) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { ok = document.execCommand('copy'); } catch { ok = false; }
      ta.remove();
    }
    toast(ok ? `Copied! ${text}` : 'コピーできませんでした…', ok ? color : null);
  }

  function restartFade(node) {
    node.classList.remove('fade');
    void node.offsetWidth; // アニメーションを再始動
    node.classList.add('fade');
  }

  const codeLabel = (button, prefix, text) => {
    button.replaceChildren(el('span', 'code-pre', prefix), document.createTextNode(text));
  };

  /* ======================= 状態 ======================= */
  let current = null;
  let msgOffset = 0;
  let comfortIndex = hash(dateKey() + ':comfort') % COMFORTS.length;
  let lastDate = dateKey();
  let lastBand = getBand(new Date().getHours());

  function getBand(hour) {
    if (hour >= 5 && hour < 10) return 'morning';
    if (hour >= 10 && hour < 16) return 'noon';
    if (hour >= 16 && hour < 19) return 'evening';
    return 'night';
  }

  /* ======================= 描画 ======================= */

  function applyTheme(p) {
    const [main, sub, deep, warm, white] = p.colors.map((c) => c.hex);
    const { h } = rgbToHsl(hexToRgb(p.hex));
    const root = document.documentElement.style;
    root.setProperty('--c-main', main);
    root.setProperty('--c-sub', sub);
    root.setProperty('--c-deep', deep);
    root.setProperty('--c-warm', warm);
    root.setProperty('--c-white', white);
    root.setProperty('--c-ink', hslToHex(h, 45, 20));
  }

  function render(p, { pushHist = true } = {}) {
    current = p;
    applyTheme(p);

    const badge = $('sourceBadge');
    badge.textContent = SOURCE_LABEL[p.source] || SOURCE_LABEL.today;
    badge.classList.toggle('alt', p.source !== 'today');

    $('nuanceTag').textContent = NUANCE_LABEL[p.nuance] || '水色';
    $('colorName').textContent = p.name;
    $('colorDesc').textContent = p.desc || '';

    const { r, g, b } = hexToRgb(p.hex);
    codeLabel($('heroHex'), 'HEX', p.hex);
    codeLabel($('heroRgb'), 'RGB', `${r}, ${g}, ${b}`);
    $('heroSwatch').setAttribute('aria-label', `${p.name}（${p.hex}）をコピー`);
    $('btnToday').disabled = p.source === 'today';

    renderPalette(p);
    updateFavButton();
    renderFavs();
    renderMessage();
    if (pushHist) pushHistory(p);
    renderHistory();
    restartFade($('heroInfo'));
  }

  function renderPalette(p) {
    const wrap = $('palette');
    wrap.replaceChildren();
    p.colors.forEach((c) => {
      const { r, g, b } = hexToRgb(c.hex);
      const rgbText = `rgb(${r}, ${g}, ${b})`;

      const card = el('div', 'swatch');
      const color = el('button', 'swatch-color');
      color.style.background = c.hex;
      color.title = `${c.role}（${c.hex}）をコピー`;
      color.setAttribute('aria-label', `${c.role} ${c.hex} をコピー`);
      color.addEventListener('click', () => copyText(c.hex, c.hex));

      const hexBtn = el('button', 'swatch-code', c.hex);
      hexBtn.title = 'HEXをコピー';
      hexBtn.addEventListener('click', () => copyText(c.hex, c.hex));

      const rgbBtn = el('button', 'swatch-code rgb', `${r},${g},${b}`);
      rgbBtn.title = 'RGBをコピー';
      rgbBtn.addEventListener('click', () => copyText(rgbText, c.hex));

      card.append(color, el('p', 'swatch-role', c.role), hexBtn, rgbBtn);
      wrap.append(card);
    });
  }

  /* ---------- メッセージ ---------- */
  function renderMessage() {
    const band = getBand(new Date().getHours());
    const list = MESSAGES[band];
    const seed = hash(dateKey() + ':' + band);
    $('msgMain').textContent = list[(seed + msgOffset) % list.length];

    const lines = NUANCE_LINES[current.nuance] || NUANCE_LINES.soft;
    const line = lines[(seed + msgOffset + hash(current.id)) % lines.length];
    $('msgSub').textContent = line.replace('{name}', current.name);
    $('timeBand').textContent = BAND_LABEL[band];
    restartFade($('messageCard'));
  }

  /* ---------- ほっこり提案 ---------- */
  function renderComfort() {
    const c = COMFORTS[comfortIndex];
    $('comfortEmoji').textContent = c.emoji;
    $('comfortCat').textContent = c.cat;
    $('comfortTitle').textContent = c.title;
    $('comfortDesc').textContent = c.desc;
    restartFade($('comfortCard'));
  }
  function nextComfort() {
    // 必ず今とは違う提案にする
    comfortIndex = (comfortIndex + 1 + Math.floor(Math.random() * (COMFORTS.length - 1))) % COMFORTS.length;
    renderComfort();
  }

  /* ---------- お気に入り ---------- */
  const getFavs = () => store.get(LS.fav, []);
  const isFav = (id) => getFavs().some((f) => f.id === id);

  function updateFavButton() {
    const on = isFav(current.id);
    const btn = $('btnFav');
    btn.setAttribute('aria-pressed', String(on));
    btn.textContent = on ? '♥ お気に入り済み' : '♡ お気に入り';
  }

  function toggleFav() {
    let favs = getFavs();
    if (favs.some((f) => f.id === current.id)) {
      favs = favs.filter((f) => f.id !== current.id);
      toast('お気に入りから外しました');
    } else {
      favs.unshift({ ...plainPalette(current), savedAt: Date.now() });
      favs = favs.slice(0, 40);
      toast('♡ お気に入りに保存しました', current.hex);
    }
    store.set(LS.fav, favs);
    updateFavButton();
    renderFavs();
  }

  function miniStrip(colors) {
    const strip = el('span', 'mini-strip');
    colors.forEach((c) => {
      const i = el('i');
      i.style.background = c.hex;
      strip.append(i);
    });
    return strip;
  }

  function renderFavs() {
    const favs = getFavs();
    const list = $('favList');
    list.replaceChildren();
    $('favCount').textContent = `${favs.length}件`;
    $('favEmpty').hidden = favs.length > 0;

    favs.forEach((f) => {
      const li = el('li', 'fav-item');
      if (current && f.id === current.id) li.classList.add('current');

      const apply = el('button', 'fav-apply');
      apply.title = `「${f.name}」を表示`;
      const text = el('span', 'fav-text');
      const d = new Date(f.savedAt || Date.now());
      text.append(
        el('span', 'fav-name', f.name),
        el('span', 'fav-meta', `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())} に保存 ・ ${f.hex}`),
      );
      apply.append(miniStrip(f.colors), text);
      apply.addEventListener('click', () => render({ ...f, source: 'fav' }));

      const del = el('button', 'fav-del', '✕');
      del.title = '削除';
      del.setAttribute('aria-label', `「${f.name}」をお気に入りから削除`);
      del.addEventListener('click', () => {
        store.set(LS.fav, getFavs().filter((x) => x.id !== f.id));
        renderFavs();
        updateFavButton();
        toast('お気に入りから削除しました');
      });

      li.append(apply, del);
      list.append(li);
    });
  }

  /* ---------- 履歴 ---------- */
  function pushHistory(p) {
    const hist = store.get(LS.hist, []).filter((x) => x.id !== p.id);
    hist.unshift(plainPalette(p));
    store.set(LS.hist, hist.slice(0, 12));
  }
  function renderHistory() {
    const wrap = $('historyDots');
    wrap.replaceChildren();
    store.get(LS.hist, []).forEach((x) => {
      const dot = el('button', 'h-dot');
      dot.style.background = `linear-gradient(135deg, ${x.colors[4].hex} 0%, ${x.hex} 55%, ${x.colors[2].hex} 120%)`;
      dot.title = x.name;
      dot.setAttribute('aria-label', `「${x.name}」を表示`);
      dot.addEventListener('click', () => render({ ...x, source: 'history' }, { pushHist: false }));
      wrap.append(dot);
    });
  }

  /* ---------- ランダム / 今日に戻す ---------- */
  function drawRandom() {
    let i;
    do { i = Math.floor(Math.random() * COLORS.length); } while (COLORS.length > 1 && i === current.index);
    render(paletteFromIndex(i, 'random'));
    toast('🎲 新しいパレットを引きました', COLORS[i].hex);
  }
  function backToToday() {
    render(paletteFromIndex(todayIndex(), 'today'));
    toast('☀ 今日の水色に戻しました', current.hex);
  }

  /* ---------- 気分メモ ---------- */
  const getMoods = () => store.get(LS.mood, {});
  function saveToday(patch) {
    const data = getMoods();
    const k = dateKey();
    data[k] = { ...(data[k] || {}), ...patch, updatedAt: Date.now() };
    const keys = Object.keys(data).sort();
    while (keys.length > 180) delete data[keys.shift()]; // 古い記録は自動で整理
    store.set(LS.mood, data);
  }

  function renderMood() {
    const data = getMoods();
    const today = data[dateKey()] || {};

    const wrap = $('moods');
    wrap.replaceChildren();
    MOODS.forEach((m) => {
      const b = el('button', 'mood-btn');
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', String(today.mood === m.key));
      b.title = m.label;
      b.append(el('span', 'mood-emoji', m.emoji), el('span', 'mood-label', m.label));
      b.addEventListener('click', () => {
        const same = getMoods()[dateKey()]?.mood === m.key;
        saveToday({ mood: same ? null : m.key });
        toast(same ? '気分の記録を取り消しました' : `${m.emoji} 今日の気分を記録しました`);
        renderMood();
      });
      wrap.append(b);
    });

    const memo = $('memo');
    if (document.activeElement !== memo) memo.value = today.memo || '';

    const week = $('moodWeek');
    week.replaceChildren();
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const entry = data[dateKey(d)] || {};
      const mood = MOODS.find((m) => m.key === entry.mood);
      const day = el('div', 'day' + (i === 0 ? ' today' : ''));
      const dot = el('span', 'day-dot', mood ? mood.emoji : '');
      day.title = `${d.getMonth() + 1}/${d.getDate()}` + (mood ? ` ${mood.label}` : '') + (entry.memo ? `\n${entry.memo}` : '');
      day.append(dot, el('span', null, i === 0 ? '今日' : WEEK[d.getDay()]));
      week.append(day);
    }
  }

  let memoTimer = null;
  function onMemoInput() {
    $('memoStatus').textContent = '入力中…';
    clearTimeout(memoTimer);
    memoTimer = setTimeout(() => {
      saveToday({ memo: $('memo').value });
      $('memoStatus').textContent = '保存しました ✓';
      renderMood();
      setTimeout(() => { $('memoStatus').textContent = ''; }, 2000);
    }, 600);
  }

  /* ---------- 時計 ---------- */
  function updateHeroDate(now) {
    $('heroDate').textContent = `${now.getFullYear()}.${pad(now.getMonth() + 1)}.${pad(now.getDate())}`;
  }

  function tick() {
    const now = new Date();
    const hm = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
    $('clockHM').textContent = hm;
    $('clockSec').textContent = ':' + pad(now.getSeconds());
    $('clockDate').textContent = `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日（${WEEK[now.getDay()]}）`;
    $('relaxTime').textContent = hm;

    // 日付が変わったら「今日の水色」を更新
    const k = dateKey(now);
    if (k !== lastDate) {
      lastDate = k;
      updateHeroDate(now);
      if (current.source === 'today') render(paletteFromIndex(todayIndex(), 'today'));
      renderMood();
    }
    // 時間帯が変わったらメッセージを更新
    const band = getBand(now.getHours());
    if (band !== lastBand) {
      lastBand = band;
      msgOffset = 0;
      renderMessage();
    }
  }

  /* ---------- 休憩タイマー ---------- */
  const RING_C = 2 * Math.PI * 52;
  const timer = { total: 180, remain: 180, running: false, endAt: 0, iv: null };
  let audioCtx = null;
  const fmt = (sec) => `${pad(Math.floor(sec / 60))}:${pad(sec % 60)}`;

  function drawTimer() {
    const r = Math.max(0, timer.remain);
    const sec = Math.ceil(r);
    $('timerText').textContent = fmt(sec);
    $('ringFg').style.strokeDashoffset = String(RING_C * (1 - r / timer.total));
    document.title = timer.running ? `⏳ ${fmt(sec)} | 今日の水色` : BASE_TITLE;
    const active = timer.running || (r > 0 && r < timer.total);
    $('relaxTimer').textContent = active ? `休憩タイマー ${fmt(sec)}${timer.running ? '' : '（一時停止中）'}` : '';
  }

  function setPreset(min) {
    clearInterval(timer.iv);
    timer.total = min * 60;
    timer.remain = timer.total;
    timer.running = false;
    $('timerStart').textContent = 'スタート';
    $('timerCard').classList.remove('done');
    document.querySelectorAll('.preset').forEach((b) => b.classList.toggle('active', Number(b.dataset.min) === min));
    drawTimer();
  }

  function ensureAudio() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!audioCtx && AC) audioCtx = new AC();
      if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    } catch { audioCtx = null; }
  }

  // やさしいチャイム（Web Audio で生成）
  function chime() {
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    [659.25, 880, 1318.5].forEach((freq, i) => {
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = 'sine';
      o.frequency.value = freq;
      const t = now + i * 0.3;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.16, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.6);
      o.connect(g).connect(audioCtx.destination);
      o.start(t);
      o.stop(t + 1.7);
    });
  }

  function step() {
    timer.remain = (timer.endAt - Date.now()) / 1000;
    if (timer.remain <= 0) {
      timer.remain = 0;
      timer.running = false;
      clearInterval(timer.iv);
      $('timerStart').textContent = 'もう一回';
      drawTimer();
      $('timerCard').classList.add('done');
      chime();
      toast('⏰ 休憩おしまい。おつかれさまでした');
      return;
    }
    drawTimer();
  }

  function startPause() {
    if (timer.running) {
      timer.remain = (timer.endAt - Date.now()) / 1000;
      timer.running = false;
      clearInterval(timer.iv);
      $('timerStart').textContent = 'つづける';
      drawTimer();
      return;
    }
    ensureAudio();
    if (timer.remain <= 0) timer.remain = timer.total;
    timer.endAt = Date.now() + timer.remain * 1000;
    timer.running = true;
    $('timerStart').textContent = '一時停止';
    $('timerCard').classList.remove('done');
    clearInterval(timer.iv);
    timer.iv = setInterval(step, 250);
    step();
  }

  /* ---------- リラックスモード ---------- */
  let breathIv = null;
  function openRelax() {
    const overlay = $('relax');
    $('relaxName').textContent = current.name;
    $('relaxMsg').textContent = $('msgMain').textContent;
    overlay.hidden = false;
    document.body.classList.add('no-scroll');

    // 呼吸アニメーションと「すって／はいて」の表示を同期
    const circle = overlay.querySelector('.breath-circle');
    circle.style.animation = 'none';
    void circle.offsetWidth;
    circle.style.animation = '';
    let inhale = true;
    $('breathText').textContent = 'すって…';
    clearInterval(breathIv);
    breathIv = setInterval(() => {
      inhale = !inhale;
      $('breathText').textContent = inhale ? 'すって…' : 'はいて…';
    }, 4000);
    $('relaxClose').focus();
  }
  function closeRelax() {
    $('relax').hidden = true;
    document.body.classList.remove('no-scroll');
    clearInterval(breathIv);
    $('btnRelax').focus();
  }

  /* ======================= イベント ======================= */
  $('btnRandom').addEventListener('click', drawRandom);
  $('btnToday').addEventListener('click', backToToday);
  $('btnFav').addEventListener('click', toggleFav);
  $('heroSwatch').addEventListener('click', () => copyText(current.hex, current.hex));
  $('heroHex').addEventListener('click', () => copyText(current.hex, current.hex));
  $('heroRgb').addEventListener('click', () => {
    const { r, g, b } = hexToRgb(current.hex);
    copyText(`rgb(${r}, ${g}, ${b})`, current.hex);
  });
  $('btnMsg').addEventListener('click', () => { msgOffset += 1; renderMessage(); });
  $('btnComfort').addEventListener('click', nextComfort);
  $('memo').addEventListener('input', onMemoInput);
  document.querySelectorAll('.preset').forEach((b) => b.addEventListener('click', () => setPreset(Number(b.dataset.min))));
  $('timerStart').addEventListener('click', startPause);
  $('timerReset').addEventListener('click', () => setPreset(timer.total / 60));
  $('btnRelax').addEventListener('click', openRelax);
  $('relaxClose').addEventListener('click', closeRelax);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('relax').hidden) closeRelax();
  });
  // 別タブで変更されたお気に入り等を反映
  window.addEventListener('storage', () => { renderFavs(); updateFavButton(); renderHistory(); renderMood(); });

  /* ======================= 初期化 ======================= */
  $('ringFg').style.strokeDasharray = String(RING_C);
  updateHeroDate(new Date());
  render(paletteFromIndex(todayIndex(), 'today'));
  renderComfort();
  renderMood();
  setPreset(3);
  tick();
  setInterval(tick, 1000);
})();
