/* =========================================================
   Mizuiro Sky — script.js
   空と雲のジェネレーティブアート（HTML5 Canvas / Vanilla JS）
   ========================================================= */
(() => {
  'use strict';

  const TAU = Math.PI * 2;

  /* ---------------------------------------------------------
     ユーティリティ
     --------------------------------------------------------- */
  // シード付き乱数（同じシードなら同じ空を再現できる → スライダー調整・高解像度保存で構図が崩れない）
  function makeRng(seed) {
    let a = seed >>> 0;
    const next = () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    return {
      next,
      range: (min, max) => min + next() * (max - min),
      int: (min, max) => Math.floor(min + next() * (max - min + 1)),
      chance: (p) => next() < p,
      pick: (arr) => arr[Math.floor(next() * arr.length)],
    };
  }

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  function hashStr(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function hslToRgb(h, s, l) {
    h = ((h % 360) + 360) % 360;
    s = clamp(s, 0, 100) / 100;
    l = clamp(l, 0, 100) / 100;
    const k = (n) => (n + h / 30) % 12;
    const a = s * Math.min(l, 1 - l);
    const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    return [Math.round(f(0) * 255), Math.round(f(8) * 255), Math.round(f(4) * 255)];
  }

  const toHex = ([r, g, b]) =>
    '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase();

  const hsla = (c, a = 1) => {
    const [r, g, b] = hslToRgb(c.h, c.s, c.l);
    return `rgba(${r},${g},${b},${clamp(a, 0, 1)})`;
  };

  const colorHex = (c) => toHex(hslToRgb(c.h, c.s, c.l));
  const rgbOf = (c) => hslToRgb(c.h, c.s, c.l);

  /* ---------------------------------------------------------
     シンプレックスノイズ（2D・シード付き）＋ fBm
     --------------------------------------------------------- */
  const GX = new Float32Array([1, -1, 1, -1, 1, -1, 0, 0]);
  const GY = new Float32Array([1, 1, -1, -1, 0, 0, 1, -1]);
  const F2 = 0.5 * (Math.sqrt(3) - 1);
  const G2 = (3 - Math.sqrt(3)) / 6;

  function makeSimplex(r) {
    const p = new Uint8Array(256);
    for (let i = 0; i < 256; i++) p[i] = i;
    for (let i = 255; i > 0; i--) {
      const j = Math.floor(r.next() * (i + 1));
      const t = p[i]; p[i] = p[j]; p[j] = t;
    }
    const perm = new Uint8Array(512);
    for (let i = 0; i < 512; i++) perm[i] = p[i & 255];

    return function noise(xin, yin) {
      const s = (xin + yin) * F2;
      const i = Math.floor(xin + s), j = Math.floor(yin + s);
      const t = (i + j) * G2;
      const x0 = xin - (i - t), y0 = yin - (j - t);
      const i1 = x0 > y0 ? 1 : 0, j1 = x0 > y0 ? 0 : 1;
      const x1 = x0 - i1 + G2, y1 = y0 - j1 + G2;
      const x2 = x0 - 1 + 2 * G2, y2 = y0 - 1 + 2 * G2;
      const ii = i & 255, jj = j & 255;
      let n = 0;
      let t0 = 0.5 - x0 * x0 - y0 * y0;
      if (t0 > 0) { const g = perm[ii + perm[jj]] & 7; t0 *= t0; n += t0 * t0 * (GX[g] * x0 + GY[g] * y0); }
      let t1 = 0.5 - x1 * x1 - y1 * y1;
      if (t1 > 0) { const g = perm[ii + i1 + perm[jj + j1]] & 7; t1 *= t1; n += t1 * t1 * (GX[g] * x1 + GY[g] * y1); }
      let t2 = 0.5 - x2 * x2 - y2 * y2;
      if (t2 > 0) { const g = perm[ii + 1 + perm[jj + 1]] & 7; t2 *= t2; n += t2 * t2 * (GX[g] * x2 + GY[g] * y2); }
      return 70 * n; // おおよそ -1〜1
    };
  }

  // フラクタルブラウン運動：オクターブを重ねて自然な揺らぎにする
  function fbm(noise, x, y, oct) {
    let sum = 0, amp = 0.5, freq = 1, norm = 0;
    for (let o = 0; o < oct; o++) {
      sum += amp * noise(x * freq, y * freq);
      norm += amp;
      amp *= 0.5;
      freq *= 2.03;
    }
    return sum / norm;
  }

  /* ---------------------------------------------------------
     テーマ（色域）定義
     stops: 天頂 → 地平線の4色（HSL）
     --------------------------------------------------------- */
  const THEMES = {
    fantasy: {
      label: '幻想水彩スカイ',
      make(r) {
        // 白に近いペールブルー ＋ ごく淡いミント／ラベンダーのニュアンス
        const h = r.range(194, 208);
        const mint = r.range(158, 174);
        const lav = r.range(245, 268);
        const horizon = r.pick(['mint', 'lavender', 'cream']);
        return {
          stops: [
            { h: h + 4, s: r.range(52, 64), l: r.range(73, 79) },
            { h: r.chance(0.5) ? h : lerp(h, lav, 0.3), s: r.range(48, 58), l: r.range(84, 88) },
            { h: (h + mint) / 2, s: r.range(42, 54), l: r.range(91.5, 93.5) },
            horizon === 'mint' ? { h: mint, s: r.range(40, 55), l: r.range(96.5, 98.3) }
              : horizon === 'lavender' ? { h: lav, s: r.range(45, 60), l: r.range(96.5, 98.3) }
              : { h: 46, s: r.range(60, 80), l: r.range(96.8, 98.5) },
          ],
          mintH: mint, lavH: lav,
          pos: [0, r.range(0.3, 0.42), r.range(0.62, 0.76), 1],
          body: { h: 0, s: 0, l: 100 },
          shade: { h: r.range(226, 242), s: r.range(30, 42), l: r.range(80, 85) },
          wc: { h: r.range(226, 248), s: r.range(32, 44), l: r.range(80, 86) }, // 影はごく淡い青紫
          tints: [{ h: 235, s: 55, l: 90 }, { h: mint, s: 55, l: 90 }],
          weights: { cumulus: 2, cirrus: 2, pastel: 2 },
        };
      },
    },
    clear: {
      label: '快晴スカイブルー',
      make(r) {
        const h = r.range(203, 213);
        return {
          stops: [
            { h: h + 4, s: r.range(78, 92), l: r.range(38, 46) },
            { h: h,     s: r.range(74, 88), l: r.range(55, 62) },
            { h: h - 4, s: r.range(66, 80), l: r.range(74, 80) },
            { h: h - 10, s: r.range(55, 75), l: r.range(91, 95) },
          ],
          pos: [0, r.range(0.3, 0.4), r.range(0.65, 0.75), 1],
          body: { h: 0, s: 0, l: 100 },
          shade: { h: h + 6, s: 38, l: 66 },
          wc: { h: 222, s: 42, l: 76 },
          tints: [{ h: h, s: 70, l: 86 }, { h: h + 25, s: 55, l: 88 }],
          weights: { cumulus: 5, cirrus: 2, pastel: 1 },
          sun: 0.75,
        };
      },
    },
    pale: {
      label: '透明ペールブルー',
      make(r) {
        const h = r.range(194, 208);
        return {
          stops: [
            { h: h + 3, s: r.range(58, 72), l: r.range(70, 76) },
            { h: h,     s: r.range(52, 64), l: r.range(81, 86) },
            { h: h - 3, s: r.range(45, 58), l: r.range(90, 93) },
            { h: h - 8, s: r.range(35, 55), l: r.range(97, 99) },
          ],
          pos: [0, r.range(0.32, 0.42), r.range(0.66, 0.78), 1],
          body: { h: 0, s: 0, l: 100 },
          shade: { h: h + 4, s: 30, l: 80 },
          wc: { h: 228, s: 34, l: 84 },
          tints: [{ h: h, s: 60, l: 90 }, { h: 220, s: 50, l: 92 }],
          weights: { cumulus: 1, cirrus: 3, pastel: 3 },
          sun: 0.55,
        };
      },
    },
    nemophila: {
      label: 'ネモフィラブルー',
      make(r) {
        const h = r.range(213, 223);
        return {
          stops: [
            { h: h + 6, s: r.range(60, 72), l: r.range(52, 58) },
            { h: h,     s: r.range(64, 78), l: r.range(66, 72) },
            { h: h - 6, s: r.range(58, 70), l: r.range(80, 85) },
            { h: h + 30, s: r.range(45, 62), l: r.range(93, 96) },
          ],
          pos: [0, r.range(0.32, 0.42), r.range(0.66, 0.76), 1],
          body: { h: 240, s: 60, l: 99 },
          shade: { h: h + 18, s: 36, l: 74 },
          wc: { h: 248, s: 40, l: 80 },
          tints: [{ h: 255, s: 65, l: 89 }, { h: 205, s: 65, l: 88 }],
          weights: { cumulus: 3, cirrus: 2, pastel: 3 },
          sun: 0.6,
        };
      },
    },
    soda: {
      label: 'ソーダフロート',
      make(r) {
        const h = r.range(172, 186);
        return {
          stops: [
            { h: h + 10, s: r.range(58, 70), l: r.range(52, 58) },
            { h: h,      s: r.range(56, 68), l: r.range(68, 74) },
            { h: h - 6,  s: r.range(52, 64), l: r.range(83, 87) },
            { h: 48,     s: r.range(80, 92), l: r.range(91, 94) },
          ],
          pos: [0, r.range(0.32, 0.42), r.range(0.66, 0.76), 1],
          body: { h: 46, s: 100, l: 97 }, // クリーム色の雲
          shade: { h: h - 10, s: 32, l: 76 },
          wc: { h: 192, s: 34, l: 82 },
          tints: [{ h: 45, s: 90, l: 86 }, { h: 345, s: 75, l: 91 }],
          weights: { cumulus: 3, cirrus: 1, pastel: 4 },
          sun: 0.6,
        };
      },
    },
    random: {
      label: '完全ランダム',
      make(r) {
        // 明度高め・パステル寄りの色域が出やすいように調整
        const h = r.range(165, 232);
        const pastel = r.chance(0.7);
        const sat = pastel ? r.range(40, 70) : r.range(60, 92);
        const top = pastel ? r.range(64, 82) : r.range(42, 64);
        const hzShift = r.range(-15, 40);
        const cream = r.chance(0.3);
        const l2 = lerp(top, 100, r.range(0.25, 0.4));
        const l3 = lerp(top, 100, r.range(0.55, 0.72));
        return {
          stops: [
            { h: h + r.range(-4, 8), s: sat, l: top },
            { h: h, s: sat * r.range(0.85, 1), l: l2 },
            { h: h + hzShift * 0.4, s: sat * r.range(0.7, 0.9), l: l3 },
            { h: h + hzShift, s: r.range(35, 85), l: r.range(91, 98) },
          ],
          pos: [0, r.range(0.28, 0.42), r.range(0.62, 0.78), 1],
          body: cream ? { h: r.range(40, 55), s: 100, l: 97 } : { h: 0, s: 0, l: 100 },
          shade: { h: h + r.range(0, 20), s: r.range(25, 42), l: r.range(66, 80) },
          wc: { h: r.range(222, 248), s: r.range(30, 42), l: r.range(78, 85) },
          tints: [
            { h: h + r.range(-30, 40), s: 65, l: 88 },
            { h: r.pick([45, 260, 330, 160]), s: 65, l: 90 },
          ],
          weights: { cumulus: r.range(0.5, 5), cirrus: r.range(0.5, 4), pastel: r.range(0.5, 4) },
          sun: 0.6,
        };
      },
    },
  };

  const PRESET_KEYS = ['clear', 'pale', 'nemophila', 'soda'];
  const MAX_CLOUDS = 24;
  const MAX_BY_TYPE = { auto: 18, cumulus: 10, cirrus: 14, pastel: 16 };

  /* ---------------------------------------------------------
     状態
     --------------------------------------------------------- */
  const state = {
    theme: 'fantasy',        // 起動時のデフォルトテーマ
    cloudType: 'anime',      // 起動時はアニメ背景風のふわふわ雲
    seed: 0,
    amount: 50,
    soft: 50,
    bright: 0,
    light: 60,
    palette: null,
    lightSrc: null,
    clouds: [],
  };

  /* ---------------------------------------------------------
     シーン生成（正規化座標で保持 → どの解像度でも同じ構図）
     --------------------------------------------------------- */
  function generate(newSeed = true) {
    if (newSeed) state.seed = (Math.random() * 4294967296) >>> 0;
    const r = makeRng(state.seed);
    state.palette = THEMES[state.theme].make(r);
    state.lightSrc = genLightSource(r);
    buildClouds();
  }

  // 左上 or 右上から差し込む光のベール（光線・光の粒も）
  function genLightSource(r) {
    const left = r.chance(0.5);
    const rays = [];
    const nr = r.int(7, 12);
    for (let i = 0; i < nr; i++) {
      rays.push({
        off: r.range(-0.75, 0.75),
        wid: r.range(0.018, 0.085),
        len: r.range(0.55, 1.15),
        a: r.range(0.08, 0.24),
      });
    }
    return {
      x: left ? r.range(0.03, 0.2) : r.range(0.8, 0.97),
      y: r.range(-0.06, 0.05),
      rays,
    };
  }

  function buildClouds() {
    if (state.cloudType === 'anime') { state.clouds = []; state.animeClouds = buildAnimeClouds(); return; }
    const r = makeRng(state.seed ^ hashStr(state.cloudType));
    const w = state.palette.weights;
    const list = [];
    for (let i = 0; i < MAX_CLOUDS; i++) {
      const type = state.cloudType === 'auto' ? weightedPick(r, w) : state.cloudType;
      list.push(makeCloudSpec(type, r, i));
    }
    state.clouds = list;
  }

  function weightedPick(r, weights) {
    const entries = Object.entries(weights);
    const total = entries.reduce((s, [, v]) => s + v, 0);
    let t = r.next() * total;
    for (const [k, v] of entries) {
      if ((t -= v) <= 0) return k;
    }
    return entries[0][0];
  }

  function makeCloudSpec(type, r, index) {
    if (type === 'cumulus') {
      const y = r.range(0.58, 1.02);
      const depth = (y - 0.58) / 0.44; // 0=遠い 1=近い
      const hero = index === 0 ? 1.35 : 1;
      return {
        type, y, x: r.range(-0.05, 1.05),
        size: lerp(0.22, 0.55, depth) * r.range(0.8, 1.2) * hero,
        alpha: lerp(0.82, 1, depth),
        puffs: genCumulus(r),
      };
    }
    if (type === 'cirrus') {
      return {
        type, x: r.range(0.0, 1.0), y: r.range(0.05, 0.5),
        len: r.range(0.35, 0.8),
        alpha: r.range(0.45, 0.85),
        shape: genCirrus(r),
      };
    }
    // pastel
    return {
      type, x: r.range(0.02, 0.98), y: r.range(0.14, 0.9),
      size: r.range(0.1, 0.24) * (index === 0 ? 1.3 : 1),
      alpha: r.range(0.88, 1),
      tint: r.int(0, 1),
      puffs: genPastel(r),
    };
  }

  // ふわふわ入道雲：平らな底 + もくもくのドーム + ときどき塔
  function genCumulus(r) {
    const p = [];
    const H = r.range(0.35, 0.65);
    const nb = r.int(5, 8);
    for (let i = 0; i < nb; i++) {
      const t = i / (nb - 1);
      p.push({ x: lerp(-0.42, 0.42, t) + r.range(-0.03, 0.03), y: r.range(-0.02, 0.02), r: r.range(0.08, 0.12) });
    }
    const nd = r.int(10, 16);
    for (let i = 0; i < nd; i++) {
      const x = r.range(-0.38, 0.38);
      const t = Math.abs(x) / 0.45;
      const hm = H * Math.pow(1 - t * t, 0.8);
      p.push({ x, y: -r.range(0.25, 1) * hm, r: r.range(0.09, 0.14) + 0.1 * (1 - t) * r.next() });
    }
    if (r.chance(0.5)) {
      const tx = r.range(-0.15, 0.15);
      for (let k = 0; k < 3; k++) {
        p.push({ x: tx + r.range(-0.05, 0.05), y: -H * r.range(0.9, 1.25), r: r.range(0.08, 0.13) });
      }
    }
    return p;
  }

  // パステル調の丸い雲：底をそろえた丸の連なり
  function genPastel(r) {
    const p = [];
    const n = r.int(3, 5);
    const radii = Array.from({ length: n }, (_, i) => {
      const mid = 1 - Math.abs(i - (n - 1) / 2) / n;
      return r.range(0.12, 0.17) + 0.1 * mid;
    });
    let x = 0;
    const xs = [];
    radii.forEach((rad, i) => {
      if (i > 0) x += (radii[i - 1] + rad) * 0.62;
      xs.push(x);
    });
    const shift = x / 2;
    radii.forEach((rad, i) => p.push({ x: xs[i] - shift, y: -rad, r: rad }));
    // 上にちょこんと乗る丸
    const tops = r.int(1, 2);
    for (let k = 0; k < tops; k++) {
      const rad = r.range(0.14, 0.2);
      p.push({ x: r.range(-0.18, 0.18), y: -rad - r.range(0.16, 0.24), r: rad });
    }
    return p;
  }

  // 薄くたなびく筋雲：ゆるいカーブの筋を重ねる
  function genCirrus(r) {
    const strands = [];
    const n = r.int(5, 10);
    for (let i = 0; i < n; i++) {
      const x0 = r.range(-0.5, 0.1);
      const x1 = Math.min(0.5, x0 + r.range(0.25, 0.6));
      const y0 = r.range(-0.05, 0.05);
      strands.push({
        x0, y0, x1,
        y1: y0 + r.range(-0.03, 0.03),
        cx: (x0 + x1) / 2 + r.range(-0.08, 0.08),
        cy: y0 + r.range(-0.05, 0.05),
        w: r.range(0.003, 0.012),
        a: r.range(0.3, 0.75),
        hook: r.chance(0.35) ? r.range(-0.04, 0.04) : 0,
      });
    }
    return { strands, tilt: r.range(-0.12, 0.12), hazeW: r.range(0.35, 0.5), hazeH: r.range(0.03, 0.06) };
  }

  /* ---------------------------------------------------------
     描画
     --------------------------------------------------------- */
  // 空の明るさスライダーをHSLに反映
  function adj(c, k = 1) {
    const b = (state.bright / 50) * k;
    const l = b > 0 ? c.l + (100 - c.l) * 0.55 * b : c.l + c.l * 0.4 * b;
    const s = b > 0 ? c.s * (1 - 0.25 * b) : c.s;
    return { h: c.h, s, l };
  }

  const scratch = document.createElement('canvas');
  let noiseCanvas = null;

  function render(ctx, w, h, quality = 'live') {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, w, h);

    drawSky(ctx, w, h);
    drawLightVeil(ctx, w, h, 'under'); // 雲の奥にある光のにじみ

    if (state.cloudType === 'anime') {
      drawAnimeClouds(ctx, w, h, quality);
    } else {
      drawPuffClouds(ctx, w, h);
    }

    drawLightVeil(ctx, w, h, 'over');  // 雲ごと白く霞ませる光のベール
    ctx.restore();
  }

  function drawPuffClouds(ctx, w, h) {
    const unit = Math.min(w, h);
    const n = Math.round((state.amount / 100) * MAX_BY_TYPE[state.cloudType]);
    const visible = state.clouds.slice(0, Math.min(n, MAX_CLOUDS));
    // 奥（筋雲・上の雲）から手前へ
    visible.sort((a, b) => {
      const ca = a.type === 'cirrus' ? 0 : 1;
      const cb = b.type === 'cirrus' ? 0 : 1;
      return ca - cb || a.y - b.y;
    });

    for (const c of visible) {
      if (c.type === 'cumulus') drawCumulus(ctx, c, w, h, unit);
      else if (c.type === 'pastel') drawPastel(ctx, c, w, h, unit);
      else drawCirrus(ctx, c, w, h, unit);
    }
  }

  function drawSky(ctx, w, h) {
    const P = state.palette;
    const g = ctx.createLinearGradient(0, 0, 0, h);
    P.stops.forEach((c, i) => g.addColorStop(P.pos[i], hsla(adj(c))));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // 地平線のかすみ
    const hz = ctx.createLinearGradient(0, h * 0.62, 0, h);
    hz.addColorStop(0, 'rgba(255,255,255,0)');
    hz.addColorStop(1, 'rgba(255,255,255,0.28)');
    ctx.fillStyle = hz;
    ctx.fillRect(0, h * 0.62, w, h * 0.38);

    // 幻想水彩：光と反対側にラベンダー、地平線側にミントのごく淡いにじみ
    if (state.theme === 'fantasy' && P.lavH) {
      const S = state.lightSrc;
      const R = Math.hypot(w, h);
      const lx = (1 - S.x) * w, ly = h * 0.85;
      const [lr, lg, lb] = rgbOf(adj({ h: P.lavH, s: 60, l: 88 }, 0.5));
      const g1 = ctx.createRadialGradient(lx, ly, 0, lx, ly, R * 0.6);
      g1.addColorStop(0, `rgba(${lr},${lg},${lb},0.32)`);
      g1.addColorStop(1, `rgba(${lr},${lg},${lb},0)`);
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, w, h);
      const [mr, mg, mb] = rgbOf(adj({ h: P.mintH, s: 55, l: 90 }, 0.5));
      const g2 = ctx.createLinearGradient(0, h * 0.55, 0, h);
      g2.addColorStop(0, `rgba(${mr},${mg},${mb},0)`);
      g2.addColorStop(1, `rgba(${mr},${mg},${mb},0.3)`);
      ctx.fillStyle = g2;
      ctx.fillRect(0, h * 0.55, w, h * 0.45);
    }
  }

  /* ---------------------------------------------------------
     光のベール（放射状のソフトハイライト＋光線＋光の粒）
     --------------------------------------------------------- */
  const rayCanvas = document.createElement('canvas');

  function drawLightVeil(ctx, w, h, phase) {
    const L = state.light / 100;
    const S = state.lightSrc;
    if (L <= 0 || !S) return;
    const sx = S.x * w, sy = S.y * h;
    const R = Math.hypot(w, h);
    const dv = state.theme === 'fantasy' ? 1 : 0; // 幻想水彩は光のヴェールを広く・ふんわり

    ctx.save();
    if (phase === 'under') {
      const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, R * (0.75 + 0.4 * dv));
      g.addColorStop(0, `rgba(255,255,255,${(0.45 + 0.05 * dv) * L})`);
      g.addColorStop(0.35, `rgba(255,255,255,${(0.14 + 0.05 * dv) * L})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
      return;
    }

    ctx.globalCompositeOperation = 'screen';
    // 画面の反対側の下方向へ光を流す
    const base = Math.atan2(h * 0.95 - sy, (1 - S.x) * w - sx);

    // 1) 光線：低解像度キャンバスに描いて拡大 → 自然にぼける
    const rw = Math.max(8, Math.ceil(w / 8)), rh = Math.max(8, Math.ceil(h / 8));
    rayCanvas.width = rw;
    rayCanvas.height = rh;
    const rc = rayCanvas.getContext('2d');
    rc.setTransform(rw / w, 0, 0, rh / h, 0, 0);
    if ('filter' in rc) rc.filter = `blur(${Math.max(1.5, rw / (160 - 80 * dv))}px)`;
    for (const ray of S.rays) {
      const len = R * ray.len;
      const a0 = base + ray.off - ray.wid / 2, a1 = base + ray.off + ray.wid / 2;
      const g = rc.createRadialGradient(sx, sy, 0, sx, sy, len);
      g.addColorStop(0, `rgba(255,255,255,${ray.a * L})`);
      g.addColorStop(0.45, `rgba(255,255,255,${ray.a * L * 0.45})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      rc.fillStyle = g;
      rc.beginPath();
      rc.moveTo(sx, sy);
      rc.lineTo(sx + Math.cos(a0) * len, sy + Math.sin(a0) * len);
      rc.lineTo(sx + Math.cos(a1) * len, sy + Math.sin(a1) * len);
      rc.closePath();
      rc.fill();
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(rayCanvas, 0, 0, w, h);

    // 2) 光源まわりのふわっとした白いベール
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, R * (0.9 + 0.35 * dv));
    g.addColorStop(0, `rgba(255,255,252,${0.95 * L})`);
    g.addColorStop(0.1, `rgba(255,255,255,${(0.62 + 0.08 * dv) * L})`);
    g.addColorStop(0.28, `rgba(255,255,255,${(0.26 + 0.07 * dv) * L})`);
    g.addColorStop(0.55, `rgba(255,255,255,${(0.08 + 0.05 * dv) * L})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // 3) 幻想水彩：光源側から画面全体へ斜めに広がる白い光のヴェール（逆光感）
    if (dv) {
      const wg = ctx.createLinearGradient(sx, sy, (1 - S.x) * w, h);
      wg.addColorStop(0, `rgba(255,255,255,${0.2 * L})`);
      wg.addColorStop(0.5, `rgba(255,255,255,${0.07 * L})`);
      wg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = wg;
      ctx.fillRect(0, 0, w, h);
    }

    ctx.restore();
  }

  /* ---------------------------------------------------------
     ふわふわ雲（シンプル版）
     やわらかいエアブラシ（放射グラデーションの円）を重ねて雲の塊を作り、
     淡い青の陰 → 白いハイライト → 底のフェード を重ねるだけ。
     --------------------------------------------------------- */
  const mixRgb = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const smooth01 = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
  const rgba = (c, a) => `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${clamp(a, 0, 1)})`;
  const softScratch = document.createElement('canvas');
  const cloudLayer = document.createElement('canvas');
  const bloomCanvas = document.createElement('canvas');

  // 雲の形（幅 1 を基準にした正規化座標）。flat=true は横に流れる薄めの雲
  // 底から上へ円を隙間なく積み上げるので、必ずひとつながりのシルエットになる
  // bumpy=true で上辺に小さなこぶを足して、アニメ背景らしいもこもこの縁にする
  function genSoftPuffs(r, flat, bumpy = false, tall = 1) {
    const p = [];
    const H = (flat ? r.range(0.12, 0.2) : r.range(0.3, 0.5)) * tall;   // 雲の高さ
    const peak = r.range(-0.15, 0.15);                         // いちばん高い位置
    const ph = r.range(0, TAU), fr = r.range(9, 15);
    const step = flat ? 0.055 : 0.065;
    for (let x = -0.45; x <= 0.45 + 1e-6; x += step) {
      const t = Math.min(1, Math.abs(x - peak) / (0.45 + Math.abs(peak)));
      const edge = Math.abs(x) / 0.45; // 0=中央 1=端
      const top = H * Math.pow(Math.max(0, 1 - t * t), 0.9) * (1 - Math.pow(edge, 4)) * (0.82 + 0.18 * Math.sin(x * fr + ph)) * r.range(0.9, 1.08);
      const baseR = (flat ? 0.055 : 0.075) * (0.45 + 0.6 * (1 - edge * edge));
      if (top < baseR * 0.3) continue; // 低すぎる端の列は作らない
      let y = Math.min(H * 0.18 * Math.pow(edge, 3), top * 0.4);
      while (true) {
        const rad = baseR * r.range(0.9, 1.15);
        p.push({ x: x + r.range(-0.012, 0.012), y: -y, r: rad });
        if (y >= top - rad * 0.4) break;
        y += rad * 0.75;
      }
      const tp = p[p.length - 1];
      tp.top = true;
      if (bumpy && edge < 0.75 && top > H * 0.4) { // 上辺のこぶ（端や低い列には付けない）
        const nb = r.int(1, 2);
        for (let k = 0; k < nb; k++) {
          p.push({ x: tp.x + r.range(-0.45, 0.45) * tp.r, y: tp.y - tp.r * r.range(0.4, 0.65), r: tp.r * r.range(0.5, 0.68), top: true });
        }
      }
    }
    return p;
  }

  /* ---------------------------------------------------------
     アニメ背景の空の構図
       ・左右から大きな雲の山がせり上がる「谷型」の構図
       ・雲の山は「白い頂＋青い底」のもくもくの塊を何段も前後に重ねて作る
       ・上空には流れる筋雲、地平線には低く霞む雲の帯
     --------------------------------------------------------- */
  // 雲の山：下の段ほど手前・大きく、上の段ほど奥・小さく
  function makeBank(r, side, scale) {
    const billows = [];
    const rows = r.int(3, 4);
    for (let row = 0; row < rows; row++) {
      const k = rows > 1 ? row / (rows - 1) : 0; // 0=いちばん下 1=てっぺん
      const reach = lerp(0.5, 0.2, k) * scale;  // 画面の端からどこまで張り出すか
      const yBase = lerp(1.07, 1.07 - 0.5 * scale, k) + r.range(-0.02, 0.02);
      const count = Math.max(1, Math.round(lerp(3, 1, k)));
      for (let i = 0; i < count; i++) {
        const xr = ((i + 0.5) / count) * reach + r.range(-0.03, 0.03);
        billows.push({
          puffs: genSoftPuffs(r, false, true, lerp(1.25, 1.6, k)), // 上の段ほど背が高い（入道雲の塔）
          x: side < 0 ? xr : 1 - xr,
          y: yBase + r.range(-0.02, 0.02),
          w: lerp(0.52, 0.32, k) * scale * r.range(0.85, 1.12),
          alpha: 1, row, pink: row === 0 && r.chance(0.6),
          shade: 1, fade: 0.08, crisp: 1,
        });
      }
    }
    billows.sort((a, b) => b.row - a.row || a.y - b.y); // てっぺん（奥）→ 下（手前）
    return { kind: 'bank', billows };
  }

  function buildAnimeClouds() {
    const r = makeRng((state.seed ^ hashStr('anime-sky')) >>> 0);
    const bigLeft = r.chance(0.5);
    const bankA = makeBank(r, bigLeft ? -1 : 1, r.range(0.95, 1.12));
    const bankB = makeBank(r, bigLeft ? 1 : -1, r.range(0.68, 0.9));

    const wisp = () => {
      const c = makeCloudSpec('cirrus', r, 1); // 「筋雲」と同じ描画で上空に流す
      c.y = r.range(0.04, 0.36);
      c.alpha = r.range(0.55, 0.85);
      return { kind: 'wisp', c };
    };
    const mid = () => ({
      kind: 'soft', puffs: genSoftPuffs(r, true, true),
      x: r.range(0.3, 0.7), y: r.range(0.5, 0.8), w: r.range(0.18, 0.32),
      alpha: 0.95, shade: 0.8, fade: 0.25, crisp: 1, depth: 1,
    });
    const horizon = () => ({
      kind: 'soft', puffs: genSoftPuffs(r, true, false),
      x: r.range(0.1, 0.9), y: r.range(0.94, 1.0), w: r.range(0.45, 0.7),
      alpha: 0.7, shade: 0.45, fade: 0.5, crisp: 0.6, depth: 0,
    });
    // 雲の量スライダーで先頭から表示
    return [bankA, wisp(), bankB, wisp(), horizon(), mid(), wisp(), horizon(), mid(), wisp(), mid()];
  }

  function drawAnimeClouds(ctx, w, h, quality) {
    const amt = state.amount / 100;
    const dreamy = state.theme === 'fantasy' ? 1 : 0.4; // 幻想水彩スカイはより淡く儚く
    drawHazeClouds(ctx, w, h, quality, amt * 0.7, dreamy);
    if (amt <= 0 || !state.animeClouds) return;

    const P = state.palette;
    const wc = P.wc || P.shade;
    const white = [255, 255, 255];
    const skyBlue = rgbOf(adj(P.stops[1], 0.5));
    const col = {
      body: rgbOf(adj(P.body, 0.3)),
      hi: rgbOf(adj(P.body.s === 0 ? { h: 48, s: 80, l: 99 } : P.body, 0.3)),
      // 青い影：空の色を映した澄んだ水色（ほんのりラベンダー）
      shade: mixRgb(mixRgb(skyBlue, rgbOf(adj(wc, 0.5)), 0.3), white, lerp(0.05, 0.28, dreamy)),
      pink: rgbOf(adj({ h: 330, s: 65, l: 88 }, 0.5)),
    };
    const lightDir = state.lightSrc.x < 0.5 ? -1 : 1;
    const soft = state.soft / 100;
    const unit = Math.min(w, h);

    const n = Math.round(amt * state.animeClouds.length);
    const items = state.animeClouds.slice(0, n);
    // 奥 → 手前：地平線の帯 → 筋雲 → 中景の雲 → 左右の雲の山
    const rank = (it) => (it.kind === 'soft' && it.depth === 0 ? 0 : it.kind === 'wisp' ? 1 : it.kind === 'soft' ? 2 : 3);
    items.sort((a, b) => rank(a) - rank(b));
    // 幻想水彩は雲を別レイヤーに描いて、まわりに光のにじみ（ブルーム）を添える
    const bloom = dreamy > 0.5;
    let target = ctx;
    if (bloom) {
      if (cloudLayer.width !== w || cloudLayer.height !== h) { cloudLayer.width = w; cloudLayer.height = h; }
      target = cloudLayer.getContext('2d');
      target.clearRect(0, 0, w, h);
    }
    for (const it of items) {
      if (it.kind === 'wisp') drawCirrus(target, it.c, w, h, unit);
      else if (it.kind === 'bank') for (const b of it.billows) drawSoftCloud(target, b, w, h, col, lightDir, soft, dreamy);
      else drawSoftCloud(target, it, w, h, col, lightDir, soft, dreamy);
    }
    if (bloom) {
      const gw = Math.max(8, Math.round(w / 14)), gh = Math.max(8, Math.round(h / 14));
      bloomCanvas.width = gw; bloomCanvas.height = gh;
      const b2 = bloomCanvas.getContext('2d');
      b2.imageSmoothingEnabled = true; b2.imageSmoothingQuality = 'high';
      b2.drawImage(cloudLayer, 0, 0, gw, gh);
      ctx.save();
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      ctx.globalAlpha = 0.38;
      ctx.drawImage(bloomCanvas, 0, 0, w, h);   // ふわっと広がる光のにじみ
      ctx.globalAlpha = 0.96;
      ctx.drawImage(cloudLayer, 0, 0);          // 雲本体（ごくわずかに透かす）
      ctx.restore();
    }
  }

  function drawSoftCloud(ctx, c, w, h, col, lightDir, soft, dreamy) {
    const W = c.w * Math.min(w, h) * 1.25;
    const cx = c.x * w, cy = c.y * h;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const p of c.puffs) {
      minX = Math.min(minX, p.x - p.r); maxX = Math.max(maxX, p.x + p.r);
      minY = Math.min(minY, p.y - p.r); maxY = Math.max(maxY, p.y + p.r);
    }
    const pad = 4;
    const bw = Math.ceil((maxX - minX) * W + pad * 2), bh = Math.ceil((maxY - minY) * W + pad * 2);
    if (bw < 2 || bh < 2) return;
    softScratch.width = bw;
    softScratch.height = bh;
    const o = softScratch.getContext('2d');
    const ox = pad - minX * W, oy = pad - minY * W;
    const top = oy + minY * W, bottom = oy + maxY * W;
    const shadeK = (c.shade ?? 1) * lerp(1, 0.74, dreamy);
    const shadeCol = c.pink && dreamy > 0.5 ? mixRgb(col.shade, col.pink, 0.45) : col.shade;

    // ふんわり度：円の中心から何割まで不透明か（大きいほど輪郭がくっきり）
    const inner = lerp(0.95, 0.66, soft) * lerp(0.82, 1, c.crisp ?? 1) * lerp(1, 0.87, dreamy);

    // 1) 雲の本体：縁だけ柔らかい白い円を重ねる
    for (const p of c.puffs) {
      const X = ox + p.x * W, Y = oy + p.y * W, R = p.r * W;
      const g = o.createRadialGradient(X, Y, 0, X, Y, R);
      g.addColorStop(0, rgba(col.body, 1));
      g.addColorStop(inner, rgba(col.body, 0.97));
      g.addColorStop(1, rgba(col.body, 0));
      o.fillStyle = g;
      o.beginPath(); o.arc(X, Y, R, 0, TAU); o.fill();
    }

    o.globalCompositeOperation = 'source-atop';
    // 2) 下側へ向かう青い影（塊ごとに白い頂 → 青い底）
    const sg = o.createLinearGradient(0, top, 0, bottom);
    const sb = 0.9 * shadeK;
    sg.addColorStop(0, rgba(shadeCol, 0));
    sg.addColorStop(0.3, rgba(shadeCol, sb * 0.1));
    sg.addColorStop(0.62, rgba(shadeCol, sb * 0.55));
    sg.addColorStop(1, rgba(shadeCol, sb));
    o.fillStyle = sg;
    o.fillRect(0, 0, bw, bh);

    // 3) こぶの下のやわらかな陰 → もこもこの立体感
    for (const p of c.puffs) {
      if (!p.top) continue;
      const X = ox + p.x * W, Y = oy + p.y * W, R = p.r * W;
      const g = o.createRadialGradient(X - lightDir * R * 0.2, Y + R * 0.6, 0, X - lightDir * R * 0.2, Y + R * 0.6, R * 0.85);
      g.addColorStop(0, rgba(shadeCol, 0.24 * shadeK));
      g.addColorStop(1, rgba(shadeCol, 0));
      o.fillStyle = g;
      o.beginPath(); o.arc(X, Y + R * 0.6, R * 0.85, 0, TAU); o.fill();
    }

    // 4) 光が当たる上辺に白いハイライト
    for (const p of c.puffs) {
      if (!p.top) continue;
      const X = ox + (p.x + lightDir * p.r * 0.25) * W, Y = oy + (p.y - p.r * 0.35) * W, R = p.r * 0.8 * W;
      const g = o.createRadialGradient(X, Y, 0, X, Y, R);
      g.addColorStop(0, rgba(col.hi, 0.9));
      g.addColorStop(1, rgba(col.hi, 0));
      o.fillStyle = g;
      o.beginPath(); o.arc(X, Y, R, 0, TAU); o.fill();
    }

    // 5) 底を空に溶かす
    const fade = (c.fade ?? 0.3) + 0.15 * dreamy;
    o.globalCompositeOperation = 'destination-out';
    const fg = o.createLinearGradient(0, top + (bottom - top) * 0.6, 0, bottom);
    fg.addColorStop(0, 'rgba(0,0,0,0)');
    fg.addColorStop(1, `rgba(0,0,0,${clamp(fade, 0, 0.9)})`);
    o.fillStyle = fg;
    o.fillRect(0, 0, bw, bh);
    o.globalCompositeOperation = 'source-over';

    ctx.save();
    ctx.globalAlpha = c.alpha;
    ctx.drawImage(softScratch, Math.round(cx - ox), Math.round(cy - oy));
    ctx.restore();
  }

  // ---- 背景の薄い霞雲（滑らかなfBm・テクスチャなし） ----
  const hazeCache = { key: '', field: null, canvas: null, ww: 0, wh: 0 };

  function getHazeField(w, h) {
    const s = Math.min(1, Math.sqrt(160000 / (w * h)));
    const ww = Math.max(16, Math.round(w * s)), wh = Math.max(16, Math.round(h * s));
    const unit = Math.min(w, h);
    const spanX = w / unit, spanY = h / unit;
    const key = [state.seed, ww, wh, spanX.toFixed(3), spanY.toFixed(3)].join('|');
    if (hazeCache.key === key) return hazeCache;
    const r = makeRng((state.seed ^ 0x51ED270B) >>> 0);
    const noise = makeSimplex(r);
    const ox = r.range(-200, 200), oy = r.range(-200, 200);
    const ang = r.range(-0.35, 0.35), ca = Math.cos(ang), sa = Math.sin(ang);
    const field = new Float32Array(ww * wh);
    for (let y = 0; y < wh; y++) {
      const v = ((y + 0.5) / wh) * spanY;
      for (let x = 0; x < ww; x++) {
        const u = ((x + 0.5) / ww) * spanX;
        const a = u * ca + v * sa, b = -u * sa + v * ca;
        field[y * ww + x] = fbm(noise, a * 0.85 + ox, b * 1.9 + oy, 3); // 横に流れる大きな霞
      }
    }
    const canvas = document.createElement('canvas');
    canvas.width = ww; canvas.height = wh;
    Object.assign(hazeCache, { key, field, canvas, ww, wh });
    return hazeCache;
  }

  function drawHazeClouds(ctx, w, h, quality, amt, dreamy = 0.55) {
    if (amt <= 0) return;
    const hz = getHazeField(w, h);
    const { field, canvas, ww, wh } = hz;
    const P = state.palette;
    const [wr, wg, wb] = rgbOf(adj(P.wc || P.shade, 0.5));
    const th = lerp(0.35, -0.4, amt) - 0.08 * dreamy;
    const ew = lerp(0.3, 0.6, state.soft / 100) + 0.15 * dreamy;
    const ha = 0.36 + 0.2 * dreamy; // 霞の濃さ
    const c2 = canvas.getContext('2d');
    const img = c2.createImageData(ww, wh);
    const d = img.data;
    for (let y = 0; y < wh; y++) {
      const yn = (y + 0.5) / wh;
      const bias = (yn - 0.45) * 0.45;
      const tint = (0.18 + 0.25 * yn) * (1 - 0.5 * dreamy);
      for (let x = 0; x < ww; x++) {
        const i = y * ww + x;
        const t = smooth01((field[i] + bias - th) / ew);
        if (t <= 0) continue;
        const p = i * 4;
        d[p] = 255 + (wr - 255) * tint * (1 - t);
        d[p + 1] = 255 + (wg - 255) * tint * (1 - t);
        d[p + 2] = 255 + (wb - 255) * tint * (1 - t);
        d[p + 3] = t * ha * 255;
      }
    }
    c2.putImageData(img, 0, 0);
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(canvas, 0, 0, w, h);
    ctx.restore();
  }

  // 丸の集合で雲を描く共通処理（オフスクリーンで ぼかし → 陰影グラデ → ハイライト）
  function drawPuffCloud(ctx, puffs, cx, cy, W, opt) {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const p of puffs) {
      minX = Math.min(minX, p.x - p.r); maxX = Math.max(maxX, p.x + p.r);
      minY = Math.min(minY, p.y - p.r); maxY = Math.max(maxY, p.y + p.r);
    }
    const blur = Math.max(1.2, W * (0.006 + (state.soft / 100) * 0.07) * opt.blurMul);
    const pad = Math.ceil(blur * 2.6 + 6);
    const bw = Math.ceil((maxX - minX) * W + pad * 2);
    const bh = Math.ceil((maxY - minY) * W + pad * 2);
    if (bw < 2 || bh < 2) return;

    scratch.width = bw;
    scratch.height = bh;
    const o = scratch.getContext('2d');
    const ox = pad - minX * W; // オフスクリーン上の雲の基準点
    const oy = pad - minY * W;
    const OFF = bw + pad * 4 + 200; // 図形は画面外に描き、影（=ぼかし）だけを表示するトリック

    // 1) 雲の本体（shadowBlurでふんわり）
    o.save();
    o.shadowColor = hsla(opt.body);
    o.shadowBlur = blur;
    o.shadowOffsetX = OFF;
    o.fillStyle = '#000';
    o.beginPath();
    for (const p of puffs) {
      const px = ox + p.x * W - OFF, py = oy + p.y * W, pr = p.r * W;
      o.moveTo(px + pr, py);
      o.arc(px, py, pr, 0, TAU);
    }
    o.fill();
    o.restore();

    // 2) 下側の陰影グラデーション（本体の内側だけに乗せる）
    o.globalCompositeOperation = 'source-atop';
    const g = o.createLinearGradient(0, oy + minY * W, 0, oy + maxY * W);
    g.addColorStop(0, hsla(opt.shade, 0));
    g.addColorStop(0.45, hsla(opt.shade, opt.shadeMid));
    g.addColorStop(1, hsla(opt.shade, opt.shadeBottom));
    o.fillStyle = g;
    o.fillRect(0, 0, bw, bh);

    // 3) 上側のハイライト（半透明レイヤー）
    const threshold = minY + (maxY - minY) * 0.55;
    o.save();
    o.shadowColor = `rgba(255,255,255,${opt.highlight})`;
    o.shadowBlur = blur * 1.6 + W * 0.02;
    o.shadowOffsetX = OFF;
    o.fillStyle = '#000';
    o.beginPath();
    for (const p of puffs) {
      if (p.y > threshold) continue;
      const px = ox + (p.x - p.r * 0.2) * W - OFF, py = oy + (p.y - p.r * 0.3) * W, pr = p.r * 0.55 * W;
      o.moveTo(px + pr, py);
      o.arc(px, py, pr, 0, TAU);
    }
    o.fill();
    o.restore();
    o.globalCompositeOperation = 'source-over';

    ctx.globalAlpha = opt.alpha;
    ctx.drawImage(scratch, Math.round(cx - ox), Math.round(cy - oy));
    ctx.globalAlpha = 1;
  }

  function drawCumulus(ctx, c, w, h, unit) {
    const P = state.palette;
    drawPuffCloud(ctx, c.puffs, c.x * w, c.y * h, c.size * unit, {
      body: adj(P.body, 0.3),
      shade: adj(P.shade, 0.6),
      shadeMid: 0.14,
      shadeBottom: 0.62,
      highlight: 0.75,
      blurMul: 1,
      alpha: c.alpha,
    });
  }

  function drawPastel(ctx, c, w, h, unit) {
    const P = state.palette;
    drawPuffCloud(ctx, c.puffs, c.x * w, c.y * h, c.size * unit, {
      body: adj(P.body, 0.3),
      shade: adj(P.tints[c.tint], 0.5),
      shadeMid: 0.3,
      shadeBottom: 0.85,
      highlight: 0.85,
      blurMul: 0.55,
      alpha: c.alpha,
    });
  }

  function drawCirrus(ctx, c, w, h, unit) {
    const P = state.palette;
    const L = Math.min(c.len * w, unit * 1.6);
    const cx = c.x * w, cy = c.y * h;
    const S = c.shape;
    const body = adj(P.body, 0.3);
    const soft = state.soft / 100;
    const blurBase = L * (0.003 + soft * 0.018);
    const OFF = w + L * 2 + 1000;
    const X = (x) => cx + x * L - OFF;
    const Y = (x, y) => cy + (y + x * S.tilt) * L;

    ctx.save();
    ctx.shadowOffsetX = OFF;
    ctx.fillStyle = '#000';
    ctx.strokeStyle = '#000';
    ctx.lineCap = 'round';

    // 薄いもや
    ctx.shadowColor = hsla(body, 0.22 * c.alpha);
    ctx.shadowBlur = L * 0.05 + blurBase * 2;
    ctx.beginPath();
    ctx.ellipse(cx - OFF, cy, L * S.hazeW, L * S.hazeH, Math.atan(S.tilt), 0, TAU);
    ctx.fill();

    // 筋（太く淡いパス → 細く明るいパス）
    for (const pass of [{ wm: 3.2, am: 0.35, bm: 2.2 }, { wm: 1, am: 1, bm: 1 }]) {
      for (const s of S.strands) {
        ctx.shadowColor = hsla(body, s.a * c.alpha * pass.am);
        ctx.shadowBlur = blurBase * pass.bm + 1;
        ctx.lineWidth = Math.max(1, s.w * L * pass.wm);
        ctx.beginPath();
        ctx.moveTo(X(s.x0), Y(s.x0, s.y0));
        ctx.quadraticCurveTo(X(s.cx), Y(s.cx, s.cy), X(s.x1), Y(s.x1, s.y1));
        if (s.hook) {
          ctx.quadraticCurveTo(X(s.x1 + 0.03), Y(s.x1 + 0.03, s.y1), X(s.x1 + 0.045), Y(s.x1 + 0.045, s.y1 + s.hook));
        }
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // ごく薄いノイズでグラデーションの縞（バンディング）を防ぐ
  function drawGrain(ctx, w, h) {
    if (!noiseCanvas) {
      noiseCanvas = document.createElement('canvas');
      noiseCanvas.width = noiseCanvas.height = 128;
      const nctx = noiseCanvas.getContext('2d');
      const img = nctx.createImageData(128, 128);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = Math.random() < 0.5 ? 0 : 255;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
        img.data[i + 3] = 4;
      }
      nctx.putImageData(img, 0, 0);
    }
    const pat = ctx.createPattern(noiseCanvas, 'repeat');
    if (!pat) return;
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, w, h);
  }

  /* ---------------------------------------------------------
     画面表示
     --------------------------------------------------------- */
  const $ = (id) => document.getElementById(id);
  const canvas = $('sky');
  const ctx = canvas.getContext('2d');

  const stage = $('stage');

  // キャンバスはプレビュー枠（PCでは全画面、スマホでは上部の枠）の大きさに合わせる
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = stage.getBoundingClientRect();
    const cw = Math.max(1, Math.round(rect.width * dpr));
    const ch = Math.max(1, Math.round(rect.height * dpr));
    if (cw === canvas.width && ch === canvas.height) return;
    canvas.width = cw;
    canvas.height = ch;
    requestRender();
  }

  /* ---------------------------------------------------------
     スマホ表示：プレビュー枠を保存サイズの縦横比にする
     --------------------------------------------------------- */
  const mobileMQ = window.matchMedia('(max-width: 768px)');
  const SIZE_NAMES = { '1920x1080': 'PC壁紙', '2560x1440': 'WQHD', '1170x2532': 'スマホ壁紙' };

  function updatePreviewFrame() {
    const v = $('size').value;
    const [w, h] = v.split('x').map(Number);
    stage.style.setProperty('--ar', (w / h).toFixed(4));
    $('stageCaption').textContent = `プレビュー：${SIZE_NAMES[v] || ''}（${w}×${h}）の比率`;
  }

  let pending = false;
  function requestRender() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      render(ctx, canvas.width, canvas.height);
      updateColorUI();
    });
  }

  /* ---------------------------------------------------------
     カラーコード表示＆コピー
     --------------------------------------------------------- */
  function updateColorUI() {
    const stops = state.palette.stops.map((c) => adj(c));
    const main = colorHex(stops[1]);
    $('mainHex').textContent = main;
    $('mainSwatch').style.background = main;
    $('mainColor').dataset.hex = main;

    const wrap = $('paletteDots');
    wrap.innerHTML = '';
    const names = ['天頂', '上空', '中空', '地平線'];
    stops.forEach((c, i) => {
      const hex = colorHex(c);
      const b = document.createElement('button');
      b.type = 'button';
      b.style.background = hex;
      b.title = `${names[i]} ${hex}（クリックでコピー）`;
      b.setAttribute('aria-label', `${names[i]}の色 ${hex} をコピー`);
      b.addEventListener('click', () => copyText(hex));
      wrap.appendChild(b);
    });
  }

  async function copyText(text) {
    let ok = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        ok = true;
      }
    } catch (_) { /* フォールバックへ */ }
    if (!ok) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.cssText = 'position:fixed;top:-100px;opacity:0;';
      document.body.appendChild(ta);
      ta.select();
      try { ok = document.execCommand('copy'); } catch (_) { ok = false; }
      ta.remove();
    }
    toast(ok ? `${text} をコピーしました` : 'コピーできませんでした');
  }

  let toastTimer = null;
  function toast(msg, ms = 1800) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), ms);
  }

  /* ---------------------------------------------------------
     壁紙ダウンロード（UIを含まない純粋なアートのみ）
     --------------------------------------------------------- */
  function downloadWallpaper() {
    const [w, h] = $('size').value.split('x').map(Number);
    const btn = $('dlBtn');
    btn.disabled = true;
    toast(`${w}×${h} の壁紙を生成中…`, 4000);
    setTimeout(() => {
      const off = document.createElement('canvas');
      off.width = w;
      off.height = h;
      render(off.getContext('2d'), w, h, 'export'); // 保存時はノイズを高解像度で計算
      off.toBlob((blob) => {
        btn.disabled = false;
        if (!blob) { toast('画像の生成に失敗しました'); return; }
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `mizuiro-sky_${state.theme}_${w}x${h}.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
        toast('ダウンロードしました ☁');
      }, 'image/png');
    }, 60);
  }

  /* ---------------------------------------------------------
     鑑賞モード
     --------------------------------------------------------- */
  let exitTimer = null;
  function pokeExitButton() {
    if (!document.body.classList.contains('view-mode')) return;
    document.body.classList.add('show-exit');
    clearTimeout(exitTimer);
    exitTimer = setTimeout(() => document.body.classList.remove('show-exit'), 2500);
  }

  function enterViewMode() {
    document.body.classList.add('view-mode');
    pokeExitButton();
    const el = document.documentElement;
    if (el.requestFullscreen && !document.fullscreenElement) {
      el.requestFullscreen().catch(() => {});
    }
  }

  function exitViewMode() {
    document.body.classList.remove('view-mode', 'show-exit');
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  }

  /* ---------------------------------------------------------
     UIイベント
     --------------------------------------------------------- */
  function setActiveTheme() {
    document.querySelectorAll('.theme-btn').forEach((b) =>
      b.classList.toggle('active', b.dataset.theme === state.theme));
  }

  function setActiveCloudType() {
    document.querySelectorAll('#cloudTypes button').forEach((b) =>
      b.classList.toggle('active', b.dataset.type === state.cloudType));
  }

  const SLIDERS = [['amount', 'amountVal'], ['soft', 'softVal'], ['bright', 'brightVal'], ['light', 'lightVal']];
  const fmtSlider = (id, v) => (id === 'bright' && v > 0 ? '+' : '') + v;

  function syncControls() {
    SLIDERS.forEach(([id, out]) => {
      $(id).value = state[id];
      $(out).textContent = fmtSlider(id, state[id]);
    });
    setActiveTheme();
    setActiveCloudType();
  }

  /* ---------------------------------------------------------
     履歴（戻る / 進む）
     画像ではなく「テーマ・雲タイプ・シード・スライダー値」だけを保存する軽量方式
     --------------------------------------------------------- */
  const HISTORY_MAX = 30;
  const history = { items: [], index: -1 };

  const snapshot = () => ({
    theme: state.theme,
    cloudType: state.cloudType,
    seed: state.seed,
    amount: state.amount,
    soft: state.soft,
    bright: state.bright,
    light: state.light,
  });

  // 新しい空を作ったとき：現在位置より先（進む側）を捨てて末尾に追加
  function pushHistory() {
    history.items = history.items.slice(0, history.index + 1);
    history.items.push(snapshot());
    if (history.items.length > HISTORY_MAX) {
      history.items.splice(0, history.items.length - HISTORY_MAX); // 古いものから破棄
    }
    history.index = history.items.length - 1;
    updateHistoryUI();
  }

  // スライダー・雲タイプの調整は、今いる履歴をその場で上書き（履歴を増やさない）
  function updateCurrentEntry() {
    if (history.index >= 0) history.items[history.index] = snapshot();
  }

  function goHistory(delta) {
    const ni = history.index + delta;
    if (ni < 0 || ni >= history.items.length) return;
    history.index = ni;
    Object.assign(state, history.items[ni]);
    syncControls();
    generate(false); // 保存したシードで同じ空を再現
    requestRender();
    updateHistoryUI();
    if (document.body.classList.contains('view-mode')) {
      toast(`${ni + 1} / ${history.items.length}`, 1000);
    }
  }

  function updateHistoryUI() {
    $('histBack').disabled = history.index <= 0;
    $('histFwd').disabled = history.index >= history.items.length - 1;
    $('histPos').textContent = `${history.index + 1} / ${history.items.length}`;
  }

  function newSky() {
    generate(true);
    pushHistory();
    requestRender();
  }

  $('themes').addEventListener('click', (e) => {
    const btn = e.target.closest('.theme-btn');
    if (!btn) return;
    state.theme = btn.dataset.theme;
    // 「幻想水彩スカイ」は ふわふわ雲＋霞雲 がデフォルトの雲スタイル
    if (state.theme === 'fantasy') state.cloudType = 'anime';
    setActiveTheme();
    setActiveCloudType();
    newSky();
  });

  $('cloudTypes').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-type]');
    if (!btn) return;
    state.cloudType = btn.dataset.type;
    setActiveCloudType();
    buildClouds();
    updateCurrentEntry();
    requestRender();
  });

  SLIDERS.forEach(([id, out]) => {
    const input = $(id);
    input.addEventListener('input', () => {
      state[id] = Number(input.value);
      $(out).textContent = fmtSlider(id, state[id]);
      updateCurrentEntry();
      requestRender();
    });
  });

  $('regen').addEventListener('click', newSky);
  $('histBack').addEventListener('click', () => goHistory(-1));
  $('histFwd').addEventListener('click', () => goHistory(1));
  $('collapse').addEventListener('click', () => {
    const p = $('panel');
    p.classList.toggle('collapsed');
    $('collapse').textContent = p.classList.contains('collapsed') ? '＋' : '－';
  });
  $('mainColor').addEventListener('click', () => copyText($('mainColor').dataset.hex));
  $('dlBtn').addEventListener('click', downloadWallpaper);
  $('viewBtn').addEventListener('click', enterViewMode);
  $('exitView').addEventListener('click', exitViewMode);

  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && document.body.classList.contains('view-mode')) exitViewMode();
  });
  ['mousemove', 'touchstart'].forEach((ev) =>
    window.addEventListener(ev, pokeExitButton, { passive: true }));

  window.addEventListener('keydown', (e) => {
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'select' || tag === 'textarea') return;
    if (e.code === 'Space' && tag !== 'button') {
      e.preventDefault();
      newSky();
    } else if (e.key === 'f' || e.key === 'F') {
      document.body.classList.contains('view-mode') ? exitViewMode() : enterViewMode();
    } else if (e.key === 'Escape') {
      exitViewMode();
    } else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && tag !== 'input') {
      // ← → で履歴移動（スライダー操作中は除く）。鑑賞モード中もOK
      e.preventDefault();
      goHistory(e.key === 'ArrowLeft' ? -1 : 1);
    }
  });

  let resizeTimer = null;
  const scheduleResize = () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 120);
  };
  window.addEventListener('resize', scheduleResize);
  // プレビュー枠そのもののサイズ変化（縦横比の切替・鑑賞モード・画面回転）にも追従
  if ('ResizeObserver' in window) new ResizeObserver(scheduleResize).observe(stage);
  $('size').addEventListener('change', updatePreviewFrame);

  /* ---------------------------------------------------------
     起動：すぐに1枚生成して表示
     --------------------------------------------------------- */
  // スマホの縦画面で開いたときは、保存サイズの初期値を「スマホ壁紙」にする
  if (mobileMQ.matches && window.innerHeight > window.innerWidth) $('size').value = '1170x2532';
  updatePreviewFrame();

  syncControls();
  generate(true);
  pushHistory(); // 最初の1枚を履歴の1件目に
  resize();
})();
