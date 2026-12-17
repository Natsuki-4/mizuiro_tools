/* ==========================================================
   Mizuiro Filter - 水色エモ加工フィルター
   すべての処理はブラウザ内（Canvas API）で完結します。
   画像を外部へ送信する処理は一切ありません。
   ========================================================== */
(() => {
  'use strict';

  /* ---------------------------------------------------------
     フィルタープリセット
     exposure : 露出（ガンマで持ち上げ）
     sat      : 彩度
     warmCut  : 赤〜黄の暖色を抑えて水色を主役にする量
     tone     : 色を寄せる水色トーン（明るさは保ったまま色味だけ寄せる）
     toneMix  : トーンへ寄せる量
     con      : コントラスト
     sh/mid/hi: シャドウ / ミッドトーン / ハイライトの色かぶり（RGB加算）
     whiten   : ハイライトを白に飛ばす量（ソーダ感）
     fade     : 黒の持ち上げ（フィルムのマット感）
     hiCap    : 白の頭打ち（やわらかいハイライト）
     grain    : フィルム粒子
     veil     : ふんわり感の光のベールの色
     --------------------------------------------------------- */
  const PRESETS = {
    clear: {
      exposure: 0.06, sat: 0.92, warmCut: 0.35,
      tone: [0.45, 0.78, 0.98], toneMix: 0.30, con: 1.07,
      sh: [-0.035, 0.012, 0.065], mid: [-0.02, 0.015, 0.04], hi: [0.0, 0.02, 0.03],
      whiten: 0.10, fade: 0.05, hiCap: 0.015, grain: 0.035,
      veil: [205, 240, 255]
    },
    rain: {
      exposure: 0.02, sat: 0.70, warmCut: 0.45,
      tone: [0.55, 0.72, 0.86], toneMix: 0.38, con: 0.86,
      sh: [-0.015, 0.03, 0.075], mid: [-0.025, 0.008, 0.03], hi: [0.01, 0.02, 0.025],
      whiten: 0.0, fade: 0.11, hiCap: 0.06, grain: 0.05,
      veil: [214, 232, 244]
    },
    soda: {
      exposure: 0.15, sat: 0.96, warmCut: 0.42,
      tone: [0.33, 0.84, 0.98], toneMix: 0.32, con: 1.0,
      sh: [-0.03, 0.045, 0.085], mid: [-0.02, 0.02, 0.035], hi: [0.02, 0.03, 0.03],
      whiten: 0.38, fade: 0.04, hiCap: 0.0, grain: 0.02,
      veil: [225, 250, 255]
    },
    dusk: {
      exposure: 0.07, sat: 0.68, warmCut: 0.22,
      tone: [0.68, 0.71, 0.96], toneMix: 0.36, con: 0.9,
      sh: [0.03, 0.0, 0.085], mid: [0.012, 0.0, 0.04], hi: [0.035, 0.02, 0.045],
      whiten: 0.12, fade: 0.12, hiCap: 0.03, grain: 0.03,
      veil: [228, 222, 255]
    }
  };

  /* ---------------------------------------------------------
     フレーム定義（値は写真の短辺に対する比率）
     --------------------------------------------------------- */
  const FRAMES = {
    none:   { side: 0, top: 0, bottom: 0 },
    white:  { side: 0.04, top: 0.04, bottom: 0.04, paint: (c, w, h) => fill(c, w, h, '#ffffff') },
    pastel: {
      side: 0.05, top: 0.05, bottom: 0.05,
      paint: (c, w, h) => {
        const g = c.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, '#d9f3fc');
        g.addColorStop(1, '#bfe6f8');
        fill(c, w, h, g);
      }
    },
    cheki: {
      side: 0.06, top: 0.06, bottom: 0.22,
      paint: (c, w, h) => {
        const g = c.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, '#fdfeff');
        g.addColorStop(1, '#f3f9fc');
        fill(c, w, h, g);
      }
    },
    soda: {
      side: 0.055, top: 0.055, bottom: 0.055,
      paint: (c, w, h) => {
        const g = c.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, '#a6dff7');
        g.addColorStop(0.5, '#eaf8ff');
        g.addColorStop(1, '#c8d4fb');
        fill(c, w, h, g);
      }
    }
  };

  const PREVIEW_MAX = 1400;   // プレビュー用の長辺上限（軽快さ優先）
  const EXPORT_MAX = 8000;    // ブラウザのキャンバス上限対策
  const DEFAULTS = { strength: 85, brightness: 0, soft: 25 };

  /* ---------------------------------------------------------
     状態
     --------------------------------------------------------- */
  const state = {
    source: null,        // { el, width, height, name, isSample, id }
    preset: 'clear',
    strength: DEFAULTS.strength,
    brightness: DEFAULTS.brightness,
    soft: DEFAULTS.soft,
    frame: 'none',
    caption: '',
    dateOn: false,
    dateText: todayString(),
    datePos: 'photo',
    showBefore: false,   // 切替ボタン
    holding: false       // 押している間
  };
  let sourceCounter = 0;
  let objectUrl = null;
  const cache = { key: '', canvas: null };

  /* ---------------------------------------------------------
     DOM
     --------------------------------------------------------- */
  const $ = (id) => document.getElementById(id);
  const el = {
    stage: $('stage'), canvas: $('previewCanvas'), guide: $('guide'), badge: $('stateBadge'),
    info: $('imageInfo'), busy: $('busy'), busyText: $('busyText'),
    fileInput: $('fileInput'), resetSample: $('resetSample'),
    presetGrid: $('presetGrid'),
    strength: $('strength'), brightness: $('brightness'), soft: $('soft'),
    strengthOut: $('strengthOut'), brightnessOut: $('brightnessOut'), softOut: $('softOut'),
    resetAdjust: $('resetAdjust'), frameChips: $('frameChips'),
    caption: $('caption'), dateOn: $('dateOn'), dateText: $('dateText'), todayBtn: $('todayBtn'), datePos: $('datePos'),
    exportSize: $('exportSize'), downloadBtn: $('downloadBtn'), exportNote: $('exportNote'),
    holdCompare: $('holdCompare'), toggleCompare: $('toggleCompare'), toast: $('toast')
  };

  /* ---------------------------------------------------------
     ユーティリティ
     --------------------------------------------------------- */
  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  }
  function fill(ctx, w, h, style) {
    ctx.fillStyle = style;
    ctx.fillRect(0, 0, w, h);
  }
  function todayString() {
    const d = new Date();
    return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
  }
  function rgba(rgb, a) {
    return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a})`;
  }
  let toastTimer = 0;
  function toast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove('show'), 2600);
  }
  function setBusy(on, text) {
    el.busy.hidden = !on;
    if (text) el.busyText.textContent = text;
  }

  /* ---------------------------------------------------------
     サンプル画像（水色の空と雲）を生成
     --------------------------------------------------------- */
  function createSampleImage() {
    const W = 1500, H = 1000;
    const c = makeCanvas(W, H);
    const ctx = c.getContext('2d');
    let seed = 7;
    const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

    // 空
    const sky = ctx.createLinearGradient(0, 0, 0, H * 0.72);
    sky.addColorStop(0, '#5aa6dc');
    sky.addColorStop(0.55, '#9cccea');
    sky.addColorStop(1, '#f1e6d6');
    fill(ctx, W, H, sky);

    // 太陽のにじみ（暖色 → フィルターで水色に変化するのが分かるように）
    const sun = ctx.createRadialGradient(W * 0.78, H * 0.52, 0, W * 0.78, H * 0.52, H * 0.5);
    sun.addColorStop(0, 'rgba(255,246,220,0.95)');
    sun.addColorStop(0.25, 'rgba(255,226,180,0.45)');
    sun.addColorStop(1, 'rgba(255,220,180,0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, W, H);

    // 雲
    const puff = (x, y, r, a) => {
      const g = ctx.createRadialGradient(x, y - r * 0.2, 0, x, y, r);
      g.addColorStop(0, `rgba(255,255,255,${a})`);
      g.addColorStop(0.55, `rgba(250,252,255,${a * 0.75})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    };
    const cloud = (cx, cy, size, n) => {
      for (let i = 0; i < n; i++) {
        const x = cx + (rand() - 0.5) * size * 2.4;
        const y = cy + (rand() - 0.5) * size * 0.55 - Math.abs(x - cx) * -0.05;
        puff(x, y, size * (0.35 + rand() * 0.45), 0.55 + rand() * 0.35);
      }
      // 雲の影
      const sh = ctx.createLinearGradient(0, cy, 0, cy + size * 0.6);
      sh.addColorStop(0, 'rgba(150,170,195,0)');
      sh.addColorStop(1, 'rgba(150,170,195,0.18)');
      ctx.fillStyle = sh;
      ctx.beginPath();
      ctx.ellipse(cx, cy + size * 0.25, size * 1.2, size * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
    };
    cloud(330, 230, 150, 26);
    cloud(980, 150, 120, 22);
    cloud(1260, 360, 95, 16);
    cloud(640, 430, 80, 14);
    for (let i = 0; i < 18; i++) puff(rand() * W, 60 + rand() * 260, 20 + rand() * 40, 0.25);

    // 海
    const seaTop = H * 0.72;
    const sea = ctx.createLinearGradient(0, seaTop, 0, H);
    sea.addColorStop(0, '#6fa9c4');
    sea.addColorStop(0.4, '#3f7f9e');
    sea.addColorStop(1, '#25536c');
    ctx.fillStyle = sea;
    ctx.fillRect(0, seaTop, W, H - seaTop);
    // きらめき
    for (let i = 0; i < 260; i++) {
      const y = seaTop + Math.pow(rand(), 1.6) * (H - seaTop);
      const x = W * 0.78 + (rand() - 0.5) * (120 + (y - seaTop) * 1.6);
      const len = 6 + rand() * 30 * ((y - seaTop) / (H - seaTop) + 0.3);
      ctx.fillStyle = `rgba(255,${235 + rand() * 20},${210 + rand() * 40},${0.25 + rand() * 0.55})`;
      ctx.fillRect(x, y, len, 1.5 + rand() * 1.5);
    }
    // 水平線の光
    const hl = ctx.createLinearGradient(0, seaTop - 6, 0, seaTop + 10);
    hl.addColorStop(0, 'rgba(255,255,255,0)');
    hl.addColorStop(0.5, 'rgba(255,250,240,0.6)');
    hl.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = hl;
    ctx.fillRect(0, seaTop - 6, W, 16);

    // 手前の柵のシルエット（シャドウの色味確認用）
    ctx.fillStyle = 'rgba(30,45,60,0.85)';
    ctx.fillRect(0, H - 120, W, 10);
    ctx.fillRect(0, H - 70, W, 8);
    for (let x = 40; x < W; x += 160) ctx.fillRect(x, H - 150, 12, 150);

    return c;
  }

  /* ---------------------------------------------------------
     ピクセル処理：水色エモ・トーン
     --------------------------------------------------------- */
  function applyFilter(imageData, p, strength, brightness) {
    const d = imageData.data;
    const n = d.length;

    // 明るさ（ユーザー調整）は加工前・加工後どちらにも効くLUT
    const bGamma = Math.pow(2, -brightness * 0.9);
    // プリセットの露出は加工側だけ
    const eGamma = Math.pow(2, -p.exposure * 1.6);
    const baseLUT = new Float32Array(256);
    const procLUT = new Float32Array(256);
    for (let i = 0; i < 256; i++) {
      const v = Math.pow(i / 255, bGamma);
      baseLUT[i] = v;
      procLUT[i] = Math.pow(v, eGamma);
    }

    const tl = 0.299 * p.tone[0] + 0.587 * p.tone[1] + 0.114 * p.tone[2];
    const o0 = p.tone[0] - tl, o1 = p.tone[1] - tl, o2 = p.tone[2] - tl;
    const sat = p.sat, warm = p.warmCut, mix = p.toneMix, con = p.con;
    const sh0 = p.sh[0], sh1 = p.sh[1], sh2 = p.sh[2];
    const md0 = p.mid[0], md1 = p.mid[1], md2 = p.mid[2];
    const hi0 = p.hi[0], hi1 = p.hi[1], hi2 = p.hi[2];
    const whiten = p.whiten, fade = p.fade, span = 1 - p.fade - p.hiCap, grain = p.grain;

    for (let i = 0; i < n; i += 4) {
      const ir = d[i], ig = d[i + 1], ib = d[i + 2];
      const or = baseLUT[ir], og = baseLUT[ig], ob = baseLUT[ib];

      if (strength <= 0) {
        d[i] = or * 255; d[i + 1] = og * 255; d[i + 2] = ob * 255;
        continue;
      }

      let r = procLUT[ir], g = procLUT[ig], b = procLUT[ib];

      // 暖色を抑えて水色を主役に
      const w = r - b;
      if (w > 0) { r -= w * warm; g -= w * warm * 0.3; }

      // 彩度
      let l = 0.299 * r + 0.587 * g + 0.114 * b;
      r = l + (r - l) * sat;
      g = l + (g - l) * sat;
      b = l + (b - l) * sat;

      // 明るさを保ったまま色味を水色トーンへ寄せる
      r += (l + o0 - r) * mix;
      g += (l + o1 - g) * mix;
      b += (l + o2 - b) * mix;

      // コントラスト
      r = (r - 0.5) * con + 0.5;
      g = (g - 0.5) * con + 0.5;
      b = (b - 0.5) * con + 0.5;

      // シャドウ / ミッド / ハイライトのスプリットトーン
      l = 0.299 * r + 0.587 * g + 0.114 * b;
      if (l < 0) l = 0; else if (l > 1) l = 1;
      const ws = (1 - l) * (1 - l), wh = l * l, wm = 1 - ws - wh;
      r += ws * sh0 + wm * md0 + wh * hi0;
      g += ws * sh1 + wm * md1 + wh * hi1;
      b += ws * sh2 + wm * md2 + wh * hi2;

      // ハイライトを白へ（ソーダ感）
      if (whiten > 0 && l > 0.55) {
        const t = (l - 0.55) / 0.45;
        const k = t * t * whiten;
        r += (1 - r) * k; g += (1 - g) * k; b += (1 - b) * k;
      }

      // フェード（マットな黒・やわらかい白）
      r = fade + r * span;
      g = fade + g * span;
      b = fade + b * span;

      // フィルム粒子（位置から決まる擬似乱数なので毎回同じ）
      if (grain > 0) {
        let h = Math.imul((i >> 2) ^ 0x9e3779b9, 0x85ebca6b);
        h ^= h >>> 13;
        h = Math.imul(h, 0xc2b2ae35);
        h ^= h >>> 16;
        const nz = ((h >>> 0) / 4294967296 - 0.5) * grain;
        r += nz; g += nz; b += nz;
      }

      // 強さで元画像とミックス
      d[i] = (or + (r - or) * strength) * 255;
      d[i + 1] = (og + (g - og) * strength) * 255;
      d[i + 2] = (ob + (b - ob) * strength) * 255;
      // Uint8ClampedArray なので 0〜255 への丸めは自動
    }
    return imageData;
  }

  /* 縮小→拡大でぼかし（ctx.filter 非対応ブラウザでも動く方法） */
  function blurCanvas(src, w, h, factor) {
    const target = Math.max(4, Math.round(w / factor));
    let cur = src, cw = w, ch = h;
    while (cw / 2 >= target) {
      cw = Math.max(1, Math.round(cw / 2));
      ch = Math.max(1, Math.round(ch / 2));
      const t = makeCanvas(cw, ch);
      const tc = t.getContext('2d');
      tc.imageSmoothingQuality = 'high';
      tc.drawImage(cur, 0, 0, cw, ch);
      cur = t;
    }
    while (cw * 2 < w) {
      cw *= 2; ch *= 2;
      const t = makeCanvas(cw, ch);
      const tc = t.getContext('2d');
      tc.imageSmoothingQuality = 'high';
      tc.drawImage(cur, 0, 0, cw, ch);
      cur = t;
    }
    const out = makeCanvas(w, h);
    const oc = out.getContext('2d');
    oc.imageSmoothingQuality = 'high';
    oc.drawImage(cur, 0, 0, w, h);
    return out;
  }

  /* ふんわり感（ソフトフォーカス＋光のベール） */
  function applySoft(ctx, w, h, soft, veil) {
    if (soft <= 0) return;
    const blurred = blurCanvas(ctx.canvas, w, h, 28);
    ctx.save();
    // ソフトフォーカス（明るい部分がにじむ）
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = soft * 0.5;
    ctx.drawImage(blurred, 0, 0);
    // 斜め上からの光のベール
    ctx.globalAlpha = soft * 0.55;
    const R = Math.hypot(w, h);
    const g = ctx.createRadialGradient(w * 0.15, -h * 0.1, 0, w * 0.15, -h * 0.1, R * 0.95);
    g.addColorStop(0, rgba(veil, 0.85));
    g.addColorStop(0.45, rgba(veil, 0.3));
    g.addColorStop(1, rgba(veil, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // 全体をうっすら白く（空気感）
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = soft * 0.07;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  /* ---------------------------------------------------------
     描画パイプライン
     --------------------------------------------------------- */
  function photoSize(maxSide) {
    const sw = state.source.width, sh = state.source.height;
    let limit = EXPORT_MAX;
    if (maxSide && maxSide < limit) limit = maxSide;
    const s = Math.max(sw, sh) > limit ? limit / Math.max(sw, sh) : 1;
    return [Math.max(1, Math.round(sw * s)), Math.max(1, Math.round(sh * s))];
  }

  function renderPhoto(maxSide, bypass, overrides) {
    const o = Object.assign({
      preset: state.preset,
      strength: state.strength / 100,
      brightness: state.brightness / 50,
      soft: state.soft / 100
    }, overrides || {});
    const [w, h] = photoSize(maxSide);
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(state.source.el, 0, 0, w, h);
    if (!bypass) {
      const p = PRESETS[o.preset];
      const data = ctx.getImageData(0, 0, w, h);
      applyFilter(data, p, o.strength, o.brightness);
      ctx.putImageData(data, 0, 0);
      applySoft(ctx, w, h, o.soft, p.veil);
    }
    return c;
  }

  function compose(photo) {
    const pw = photo.width, ph = photo.height, u = Math.min(pw, ph);
    const f = FRAMES[state.frame];
    const hasFrame = state.frame !== 'none';
    const caption = state.caption.trim();
    const dateText = state.dateOn ? state.dateText.trim() : '';
    const dateInMargin = !!dateText && hasFrame && state.datePos === 'margin';
    const captionInMargin = !!caption && hasFrame;
    const marginText = dateInMargin || captionInMargin;

    const side = Math.round(f.side * u);
    const top = Math.round(f.top * u);
    let bottom = Math.round(f.bottom * u);
    if (hasFrame && marginText) bottom = Math.max(bottom, Math.round(u * 0.13));

    const W = pw + side * 2, H = ph + top + bottom;
    const out = makeCanvas(W, H);
    const ctx = out.getContext('2d');

    if (hasFrame) {
      f.paint(ctx, W, H);
      // 写真の下にうっすら影
      ctx.save();
      ctx.shadowColor = 'rgba(40,110,150,0.22)';
      ctx.shadowBlur = u * 0.012;
      ctx.shadowOffsetY = u * 0.003;
      ctx.fillStyle = '#fff';
      ctx.fillRect(side, top, pw, ph);
      ctx.restore();
    }
    ctx.drawImage(photo, side, top);

    // ---- 写真の上の文字 ----
    if (dateText && !dateInMargin) drawFilmDate(ctx, dateText, side + pw, top + ph, u);
    if (caption && !captionInMargin) drawPhotoCaption(ctx, caption, side, top + ph, u, pw, dateText && !dateInMargin);

    // ---- フレーム余白の文字 ----
    if (marginText) {
      const cy = top + ph + bottom / 2;
      const fs = Math.min(bottom * 0.3, u * 0.055);
      const pad = Math.max(side, u * 0.04);
      ctx.save();
      ctx.textBaseline = 'middle';
      let dateW = 0;
      if (dateInMargin) {
        ctx.font = `600 ${fs * 0.85}px "Courier New", Consolas, monospace`;
        trySpacing(ctx, `${fs * 0.08}px`);
        ctx.fillStyle = '#5aa3c9';
        ctx.textAlign = 'right';
        ctx.fillText(dateText, W - pad, cy);
        dateW = ctx.measureText(dateText).width + fs;
        trySpacing(ctx, '0px');
      }
      if (captionInMargin) {
        ctx.font = `500 ${fs}px "Hiragino Maru Gothic ProN", "Yu Gothic UI", "Meiryo", sans-serif`;
        ctx.fillStyle = state.frame === 'soda' ? '#3f7fa6' : '#4f8db3';
        const maxW = W - pad * 2 - dateW;
        if (!dateInMargin && state.frame === 'cheki') {
          ctx.textAlign = 'center';
          ctx.fillText(caption, W / 2, cy, maxW);
        } else {
          ctx.textAlign = 'left';
          ctx.fillText(caption, pad, cy, maxW);
        }
      }
      ctx.restore();
    }
    return out;
  }

  function trySpacing(ctx, v) {
    if ('letterSpacing' in ctx) ctx.letterSpacing = v;
  }

  // フィルムカメラ風の日付スタンプ（水色の光）
  function drawFilmDate(ctx, text, right, bottom, u) {
    const fs = u * 0.045;
    const m = u * 0.04;
    ctx.save();
    ctx.font = `700 ${fs}px "Courier New", Consolas, monospace`;
    trySpacing(ctx, `${fs * 0.06}px`);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.shadowColor = 'rgba(40,190,240,0.9)';
    ctx.shadowBlur = fs * 0.35;
    ctx.fillStyle = '#c4f3ff';
    ctx.globalAlpha = 0.92;
    ctx.fillText(text, right - m, bottom - m);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = '#ecfcff';
    ctx.fillText(text, right - m, bottom - m);
    ctx.restore();
  }

  // フレームなしのときのキャプション（写真の左下）
  function drawPhotoCaption(ctx, text, left, bottom, u, pw, hasDate) {
    const fs = u * 0.045;
    const m = u * 0.045;
    ctx.save();
    ctx.font = `600 ${fs}px "Hiragino Maru Gothic ProN", "Yu Gothic UI", "Meiryo", sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.shadowColor = 'rgba(20,70,110,0.55)';
    ctx.shadowBlur = fs * 0.4;
    ctx.fillStyle = '#ffffff';
    const maxW = pw - m * 2 - (hasDate ? u * 0.32 : 0);
    ctx.fillText(text, left + m, bottom - m, Math.max(maxW, pw * 0.3));
    ctx.restore();
  }

  /* ---------------------------------------------------------
     プレビュー
     --------------------------------------------------------- */
  let rafPending = false;
  function requestRender() {
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(() => {
      rafPending = false;
      drawPreview();
    });
  }

  function drawPreview() {
    if (!state.source) return;
    const before = state.showBefore || state.holding;
    const key = [state.source.id, before, state.preset, state.strength, state.brightness, state.soft].join('|');
    if (cache.key !== key) {
      cache.canvas = renderPhoto(PREVIEW_MAX, before);
      cache.key = key;
    }
    const out = compose(cache.canvas);
    const cv = el.canvas;
    if (cv.width !== out.width || cv.height !== out.height) {
      cv.width = out.width;
      cv.height = out.height;
    }
    cv.getContext('2d').drawImage(out, 0, 0);
    // スマホ表示ではプレビュー枠を写真（＋フレーム）の縦横比に合わせる
    el.stage.style.setProperty('--ar', `${out.width} / ${out.height}`);

    el.badge.textContent = before ? 'BEFORE' : 'AFTER';
    el.badge.classList.toggle('before', before);
  }

  /* プリセットのサムネイル（いまの写真で作る） */
  function updateThumbs() {
    const thumbs = el.presetGrid.querySelectorAll('.preset');
    let i = 0;
    const next = () => {
      if (i >= thumbs.length) return;
      const btn = thumbs[i++];
      const c = renderPhoto(300, false, { preset: btn.dataset.preset, strength: 1, brightness: 0, soft: 0.25 });
      btn.querySelector('.thumb').src = c.toDataURL('image/jpeg', 0.85);
      setTimeout(next, 0);
    };
    setTimeout(next, 30);
  }

  /* ---------------------------------------------------------
     画像の読み込み
     --------------------------------------------------------- */
  function setSource(elm, width, height, name, isSample) {
    state.source = { el: elm, width, height, name, isSample, id: ++sourceCounter };
    cache.key = '';
    el.guide.classList.toggle('hidden', !isSample);
    el.stage.classList.toggle('is-sample', isSample);
    el.info.textContent = isSample
      ? `サンプル画像（${width} × ${height} px）`
      : `${name}（${width} × ${height} px）`;
    updateExportNote();
    updateThumbs();
    requestRender();
  }

  function loadFile(file) {
    if (!file) return;
    if (file.type && !file.type.startsWith('image/')) {
      toast('画像ファイルを選んでください');
      return;
    }
    setBusy(true, '読み込み中…');
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      objectUrl = url;
      setBusy(false);
      setSource(img, img.naturalWidth, img.naturalHeight, file.name || '貼り付けた画像', false);
      toast('写真を読み込みました ☁️');
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setBusy(false);
      toast('この画像は読み込めませんでした（HEICなどは JPEG に変換してください）');
    };
    img.src = url;
  }

  function useSample() {
    const c = createSampleImage();
    setSource(c, c.width, c.height, 'sample', true);
  }

  /* ---------------------------------------------------------
     書き出し
     --------------------------------------------------------- */
  function updateExportNote() {
    if (!state.source) return;
    const max = Number(el.exportSize.value) || 0;
    const [w, h] = photoSize(max || null);
    let note = `写真部分 ${w} × ${h} px で書き出します（フレーム分は外側に追加）。`;
    if (!max && Math.max(state.source.width, state.source.height) > EXPORT_MAX) {
      note += ` ※ブラウザの制限のため長辺 ${EXPORT_MAX}px に縮小します。`;
    }
    el.exportNote.textContent = note;
  }

  function download() {
    if (!state.source) return;
    el.downloadBtn.disabled = true;
    setBusy(true, '高画質で書き出し中…');
    // UIを更新してから重い処理へ
    setTimeout(() => {
      try {
        const max = Number(el.exportSize.value) || null;
        const photo = renderPhoto(max, false);
        const out = compose(photo);
        out.toBlob((blob) => {
          el.downloadBtn.disabled = false;
          setBusy(false);
          if (!blob) {
            toast('書き出しに失敗しました。サイズを小さくして試してください');
            return;
          }
          const d = new Date();
          const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}_${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}${String(d.getSeconds()).padStart(2, '0')}`;
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = `mizuiro_${state.preset}_${stamp}.png`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(a.href), 4000);
          toast(`保存しました（${out.width} × ${out.height} px）💧`);
        }, 'image/png');
      } catch (err) {
        console.error(err);
        el.downloadBtn.disabled = false;
        setBusy(false);
        toast('書き出しに失敗しました。サイズを小さくして試してください');
      }
    }, 50);
  }

  /* ---------------------------------------------------------
     イベント
     --------------------------------------------------------- */
  // ファイル選択
  el.fileInput.addEventListener('change', (e) => {
    loadFile(e.target.files[0]);
    e.target.value = '';
  });
  el.resetSample.addEventListener('click', useSample);
  el.stage.addEventListener('click', () => {
    if (state.source && state.source.isSample) el.fileInput.click();
  });

  // ドラッグ＆ドロップ（ページ全体で受け付け）
  let dragDepth = 0;
  window.addEventListener('dragenter', (e) => {
    if (!e.dataTransfer || !Array.from(e.dataTransfer.types || []).includes('Files')) return;
    e.preventDefault();
    dragDepth++;
    el.stage.classList.add('dragover');
  });
  window.addEventListener('dragover', (e) => { e.preventDefault(); });
  window.addEventListener('dragleave', () => {
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) el.stage.classList.remove('dragover');
  });
  window.addEventListener('drop', (e) => {
    e.preventDefault();
    dragDepth = 0;
    el.stage.classList.remove('dragover');
    const file = Array.from(e.dataTransfer.files || []).find((f) => f.type.startsWith('image/')) || e.dataTransfer.files[0];
    if (file) loadFile(file);
  });

  // クリップボードから貼り付け
  window.addEventListener('paste', (e) => {
    const items = Array.from((e.clipboardData && e.clipboardData.items) || []);
    const item = items.find((it) => it.type.startsWith('image/'));
    if (item) loadFile(item.getAsFile());
  });

  // プリセット
  el.presetGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('.preset');
    if (!btn) return;
    state.preset = btn.dataset.preset;
    el.presetGrid.querySelectorAll('.preset').forEach((b) => b.classList.toggle('active', b === btn));
    requestRender();
  });

  // スライダー
  function syncSliders() {
    el.strength.value = state.strength;
    el.brightness.value = state.brightness;
    el.soft.value = state.soft;
    el.strengthOut.textContent = `${state.strength}%`;
    el.brightnessOut.textContent = state.brightness > 0 ? `+${state.brightness}` : `${state.brightness}`;
    el.softOut.textContent = `${state.soft}%`;
  }
  ['strength', 'brightness', 'soft'].forEach((k) => {
    el[k].addEventListener('input', () => {
      state[k] = Number(el[k].value);
      syncSliders();
      requestRender();
    });
  });
  el.resetAdjust.addEventListener('click', () => {
    Object.assign(state, DEFAULTS);
    syncSliders();
    requestRender();
  });

  // フレーム
  el.frameChips.addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    state.frame = chip.dataset.frame;
    el.frameChips.querySelectorAll('.chip').forEach((c) => {
      const on = c === chip;
      c.classList.toggle('active', on);
      c.setAttribute('aria-checked', on);
    });
    requestRender();
  });

  // キャプション・日付
  el.caption.addEventListener('input', () => { state.caption = el.caption.value; requestRender(); });
  el.dateOn.addEventListener('change', () => { state.dateOn = el.dateOn.checked; requestRender(); });
  el.dateText.addEventListener('input', () => {
    state.dateText = el.dateText.value;
    if (!state.dateOn && state.dateText.trim()) { state.dateOn = true; el.dateOn.checked = true; }
    requestRender();
  });
  el.todayBtn.addEventListener('click', () => {
    state.dateText = todayString();
    el.dateText.value = state.dateText;
    state.dateOn = true;
    el.dateOn.checked = true;
    requestRender();
  });
  el.datePos.addEventListener('change', () => { state.datePos = el.datePos.value; requestRender(); });

  // Before / After
  el.toggleCompare.addEventListener('click', () => {
    state.showBefore = !state.showBefore;
    el.toggleCompare.setAttribute('aria-pressed', state.showBefore);
    requestRender();
  });
  const holdOn = (e) => {
    if (e) e.preventDefault();
    state.holding = true;
    el.holdCompare.classList.add('pressing');
    requestRender();
  };
  const holdOff = () => {
    if (!state.holding) return;
    state.holding = false;
    el.holdCompare.classList.remove('pressing');
    requestRender();
  };
  el.holdCompare.addEventListener('pointerdown', (e) => {
    // 指が少しずれても離すまで Before を保つ
    try { el.holdCompare.setPointerCapture(e.pointerId); } catch (_) { /* 非対応でもOK */ }
    holdOn(e);
  });
  el.holdCompare.addEventListener('pointerup', holdOff);
  el.holdCompare.addEventListener('pointercancel', holdOff);
  el.holdCompare.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'mouse') holdOff();
  });
  el.holdCompare.addEventListener('contextmenu', (e) => e.preventDefault());

  // キャンバスを押している間も Before
  // 指の場合はページのスクロールと区別するため、少し長押ししたら切り替える
  let canvasHoldTimer = 0;
  let canvasStart = null;
  const cancelCanvasHold = () => {
    clearTimeout(canvasHoldTimer);
    canvasHoldTimer = 0;
    canvasStart = null;
  };
  el.canvas.addEventListener('pointerdown', (e) => {
    if (!state.source || state.source.isSample) return;
    if (e.pointerType === 'mouse') { holdOn(e); return; }
    canvasStart = { x: e.clientX, y: e.clientY };
    canvasHoldTimer = setTimeout(() => { canvasHoldTimer = 0; holdOn(); }, 180);
  });
  el.canvas.addEventListener('pointermove', (e) => {
    if (canvasStart && canvasHoldTimer &&
        Math.hypot(e.clientX - canvasStart.x, e.clientY - canvasStart.y) > 10) {
      cancelCanvasHold();
    }
  });
  el.canvas.addEventListener('pointercancel', () => { cancelCanvasHold(); holdOff(); });
  el.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('pointerup', () => { cancelCanvasHold(); holdOff(); });

  // 文字入力中（スマホのキーボード表示中）はプレビューの上部固定を解除
  document.addEventListener('focusin', (e) => {
    if (e.target.matches('input[type="text"], select')) document.body.classList.add('typing');
  });
  document.addEventListener('focusout', (e) => {
    if (e.target.matches('input[type="text"], select')) document.body.classList.remove('typing');
  });
  // B キー
  window.addEventListener('keydown', (e) => {
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    if ((e.key === 'b' || e.key === 'B') && !e.repeat) holdOn();
  });
  window.addEventListener('keyup', (e) => {
    if (e.key === 'b' || e.key === 'B') holdOff();
  });
  window.addEventListener('blur', holdOff);

  // 保存
  el.exportSize.addEventListener('change', updateExportNote);
  el.downloadBtn.addEventListener('click', download);

  /* ---------------------------------------------------------
     初期化
     --------------------------------------------------------- */
  el.dateText.value = state.dateText;
  syncSliders();
  useSample();
})();
