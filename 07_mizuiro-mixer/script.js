/* =========================================================
   水色サウンドミキサー — Mizuiro Studio
   すべての音は Web Audio API でリアルタイム生成しています
   （外部音声ファイル・ライブラリ不使用）
   ========================================================= */
'use strict';

(() => {
  /* ---------------------------------------------------------
     定数・データ
     --------------------------------------------------------- */
  const KEY_LAST = 'mizuiroMixer:last:v1';
  const KEY_MIXES = 'mizuiroMixer:mixes:v1';
  const MAX_MIXES = 30;

  const ICONS = {
    rain: '<path d="M7 15.5a4 4 0 0 1 .4-8 5 5 0 0 1 9.6 1.4 3.6 3.6 0 0 1-.4 6.6z"/><path d="M8.5 18.5l-1 2.2M12.5 18.5l-1 2.2M16.5 18.5l-1 2.2"/>',
    waves: '<path d="M2.5 8.5c2.4 0 2.4-2 4.8-2s2.4 2 4.7 2 2.4-2 4.7-2 2.4 2 4.8 2"/><path d="M2.5 13c2.4 0 2.4-2 4.8-2s2.4 2 4.7 2 2.4-2 4.7-2 2.4 2 4.8 2"/><path d="M2.5 17.5c2.4 0 2.4-2 4.8-2s2.4 2 4.7 2 2.4-2 4.7-2 2.4 2 4.8 2"/>',
    wind: '<path d="M3 8.5h10.5a2.8 2.8 0 1 0-2.8-2.8"/><path d="M3 12.5h15a3 3 0 1 1-3 3"/><path d="M3 16.5h6.5"/>',
    stream: '<path d="M3 7c3 0 3 1.8 6 1.8S12 7 15 7s3 1.8 6 1.8"/><path d="M3 12c3 0 3 1.8 6 1.8s3-1.8 6-1.8 3 1.8 6 1.8"/><ellipse cx="7.5" cy="18.5" rx="2.2" ry="1.3"/><ellipse cx="15.5" cy="19" rx="1.4" ry="0.9"/>',
    chime: '<path d="M12 2.5v3"/><path d="M7 11.5a5 5 0 0 1 10 0v.8H7z"/><path d="M12 12.3v3.4"/><path d="M10 15.7h4l-.7 5.3h-2.6z"/>',
    soft: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>'
  };

  // gain: 音量100%時の基準ゲイン / speed: カードの波紋アニメ周期(秒) / send: 残響への送り量
  const TRACKS = [
    { id: 'rain',   name: 'しとしと雨',       short: '雨',     desc: '窓をやさしくたたく雨音',           gain: 1.0,  speed: 2.4, send: 0.12 },
    { id: 'waves',  name: 'おだやかな波',     short: '波',     desc: 'ゆっくり満ち引きする波音',         gain: 1.0,  speed: 6.5, send: 0 },
    { id: 'wind',   name: 'そよ風',           short: '風',     desc: '木々の葉をぬけていく風',           gain: 1.0,  speed: 4.5, send: 0.05 },
    { id: 'stream', name: 'せせらぎ',         short: '川',     desc: '小さな川のきらめく水音',           gain: 1.0,  speed: 1.8, send: 0.18 },
    { id: 'chime',  name: '水色風鈴／しずく', short: '風鈴',   desc: 'ときどき、そっと響く透明な音',     gain: 1.0,  speed: 3.6, send: 0.9 },
    { id: 'soft',   name: 'やわらかノイズ',   short: 'ノイズ', desc: '集中を包む、まるいブラウンノイズ', gain: 1.0,  speed: 8,   send: 0 }
  ];
  const TRACK_MAP = Object.fromEntries(TRACKS.map(t => [t.id, t]));

  const PRESETS = [
    { id: 'p-rain',   name: '雨の窓辺',     desc: 'しとしと雨と、ときどき風鈴',   swatch: 'linear-gradient(135deg,#c9ecfb,#6cc6ec)', mix: { rain: 70, chime: 30, soft: 20 } },
    { id: 'p-sea',    name: '海辺のさんぽ', desc: '寄せては返す波とそよ風',       swatch: 'linear-gradient(135deg,#d4f5f6,#4fb8de)', mix: { waves: 75, wind: 35, chime: 15 } },
    { id: 'p-focus',  name: 'しずかな集中', desc: 'まるいノイズに小雨をひとさじ', swatch: 'linear-gradient(135deg,#e5f3fa,#8fb9d6)', mix: { soft: 65, rain: 25, stream: 15 } },
    { id: 'p-sleep',  name: 'おやすみ前',   desc: '遠くの波と、やわらかな雨',     swatch: 'linear-gradient(135deg,#dbe6fb,#7a9fd8)', mix: { waves: 40, rain: 30, soft: 35 } },
    { id: 'p-forest', name: '森のせせらぎ', desc: '小川と木々をわたる風',         swatch: 'linear-gradient(135deg,#dcf6ee,#5cc4c8)', mix: { stream: 60, wind: 40, chime: 20 } },
    { id: 'p-drop',   name: '水色のしずく', desc: 'しずくと風鈴だけの透明な時間', swatch: 'linear-gradient(135deg,#f2fbff,#9ad9f5)', mix: { chime: 70, stream: 20, wind: 15 } }
  ];

  /* ---------------------------------------------------------
     ユーティリティ
     --------------------------------------------------------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const clamp = v => Math.max(0, Math.min(100, Math.round(Number(v) || 0)));
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const curve = v => Math.pow(v / 100, 1.7); // 聴感に近い音量カーブ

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
    }
  };

  /* ---------------------------------------------------------
     状態
     --------------------------------------------------------- */
  function mixToTracks(mix, base) {
    const out = {};
    TRACKS.forEach(t => {
      const v = mix[t.id];
      out[t.id] = v > 0 ? { on: true, vol: clamp(v) } : { on: false, vol: base ? base[t.id].vol : 50 };
    });
    return out;
  }

  function defaultState() {
    const blank = {};
    TRACKS.forEach(t => { blank[t.id] = { on: false, vol: 50 }; });
    return { master: 75, tracks: mixToTracks(PRESETS[0].mix, blank), activePreset: PRESETS[0].id, activeMix: null };
  }

  function loadState() {
    const s = defaultState();
    const o = store.get(KEY_LAST, null);
    if (!o || typeof o !== 'object') return s;
    if (o.master != null) s.master = clamp(o.master);
    if (o.tracks && typeof o.tracks === 'object') {
      TRACKS.forEach(t => {
        const v = o.tracks[t.id];
        if (v && typeof v === 'object') s.tracks[t.id] = { on: !!v.on, vol: clamp(v.vol) };
      });
    }
    s.activePreset = typeof o.activePreset === 'string' ? o.activePreset : null;
    s.activeMix = typeof o.activeMix === 'string' ? o.activeMix : null;
    return s;
  }

  function loadMixes() {
    const list = store.get(KEY_MIXES, []);
    if (!Array.isArray(list)) return [];
    return list.filter(m => m && typeof m.name === 'string' && m.tracks && typeof m.tracks === 'object')
      .map(m => ({
        id: String(m.id || Date.now() + Math.random()),
        name: m.name.slice(0, 20),
        master: m.master != null ? clamp(m.master) : null,
        tracks: Object.fromEntries(TRACKS.map(t => {
          const v = m.tracks[t.id] || {};
          return [t.id, { on: !!v.on, vol: clamp(v.vol != null ? v.vol : 50) }];
        }))
      }));
  }

  const state = loadState();
  let mixes = loadMixes();
  let playing = false;
  let fading = false;        // おやすみフェード中
  let fadeTimeout = null;
  let pauseToken = 0;

  let saveTimer = null;
  function saveSoon() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, 250);
  }
  function saveNow() {
    clearTimeout(saveTimer);
    store.set(KEY_LAST, state);
  }

  /* ---------------------------------------------------------
     オーディオ：ノイズ・残響の生成
     --------------------------------------------------------- */
  function makeNoiseBuffer(ctx, type, seconds = 8) {
    const sr = ctx.sampleRate;
    const len = Math.floor(sr * seconds);
    const fade = Math.floor(sr * 0.25); // ループの継ぎ目をクロスフェード
    const buf = ctx.createBuffer(2, len, sr);

    for (let ch = 0; ch < 2; ch++) {
      const tmp = new Float32Array(len + fade);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
      for (let i = 0; i < tmp.length; i++) {
        const w = Math.random() * 2 - 1;
        if (type === 'white') {
          tmp[i] = w;
        } else if (type === 'pink') { // Paul Kellet 法
          b0 = 0.99886 * b0 + w * 0.0555179;
          b1 = 0.99332 * b1 + w * 0.0750759;
          b2 = 0.96900 * b2 + w * 0.1538520;
          b3 = 0.86650 * b3 + w * 0.3104856;
          b4 = 0.55000 * b4 + w * 0.5329522;
          b5 = -0.7616 * b5 - w * 0.0168980;
          tmp[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362;
          b6 = w * 0.115926;
        } else { // brown
          last = (last + 0.02 * w) / 1.02;
          tmp[i] = last;
        }
      }
      // DC 除去と RMS 正規化
      let mean = 0;
      for (let i = 0; i < tmp.length; i++) mean += tmp[i];
      mean /= tmp.length;
      let sum = 0;
      for (let i = 0; i < tmp.length; i++) { tmp[i] -= mean; sum += tmp[i] * tmp[i]; }
      const scale = 0.25 / Math.sqrt(sum / tmp.length);

      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        if (i < fade) {
          const k = i / fade;
          d[i] = (tmp[i] * k + tmp[len + i] * (1 - k)) * scale;
        } else {
          d[i] = tmp[i] * scale;
        }
      }
    }
    return buf;
  }

  // 不規則なゆらぎ用の信号（0〜1）。ランダムな点をなめらかにつなぐので周期性がない
  function makeModBuffer(ctx, seconds = 12) {
    const sr = ctx.sampleRate;
    const len = Math.floor(sr * seconds);
    const buf = ctx.createBuffer(1, len, sr);
    const d = buf.getChannelData(0);
    const first = Math.pow(Math.random(), 1.8);
    let i = 0, a = first;
    while (i < len) {
      const step = Math.floor(sr * rand(0.05, 0.16));
      const end = Math.min(len, i + step);
      // 最後の区間はループの頭の値へ戻して継ぎ目をなくす
      const b = end >= len ? first : Math.pow(Math.random(), 1.8);
      const seg = end - i;
      for (let j = i; j < end; j++) {
        const k = (j - i) / seg;
        d[j] = a + (b - a) * (0.5 - 0.5 * Math.cos(Math.PI * k));
      }
      a = b;
      i = end;
    }
    return buf;
  }

  function makeImpulse(ctx, seconds = 3.2, decay = 3) {
    const sr = ctx.sampleRate;
    const len = Math.floor(sr * seconds);
    const buf = ctx.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
    }
    return buf;
  }

  function filt(c, type, freq, q = 0.7) {
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    return f;
  }
  function gainNode(c, v) {
    const g = c.createGain();
    g.gain.value = v;
    return g;
  }
  function lfo(c, freq, depth, target, wave) {
    const o = c.createOscillator();
    if (wave) o.setPeriodicWave(wave); else o.type = 'sine';
    o.frequency.value = freq;
    const d = gainNode(c, depth);
    o.connect(d).connect(target);
    o.start();
    return o;
  }
  function panner(c, v = 0) {
    if (c.createStereoPanner) {
      const p = c.createStereoPanner();
      p.pan.value = v;
      return p;
    }
    return c.createGain(); // 古いブラウザ用の代替
  }

  /* ---------------------------------------------------------
     オーディオ：一発音（しずく・風鈴・雨粒・泡）
     --------------------------------------------------------- */
  function rainDrop(E, dest, t) {
    const c = E.ctx;
    const src = c.createBufferSource();
    src.buffer = E.buffers.white;
    const bp = filt(c, 'bandpass', rand(1800, 6500), rand(6, 12));
    const g = c.createGain();
    const peak = rand(1.2, 3.5);
    const dur = rand(0.02, 0.07);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const p = panner(c, rand(-0.8, 0.8));
    src.connect(bp).connect(g).connect(p).connect(dest);
    src.start(t, rand(0, 7));
    src.stop(t + dur + 0.02);
  }

  function waterDrop(E, dest, t, { low = 700, high = 1600, amp = 0.22, len = 0.18 } = {}) {
    const c = E.ctx;
    const o = c.createOscillator();
    o.type = 'sine';
    const f0 = rand(low, high);
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f0 * rand(1.8, 2.6), t + len * 0.45);
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(amp, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    const p = panner(c, rand(-0.7, 0.7));
    o.connect(g).connect(p).connect(dest);
    o.start(t);
    o.stop(t + len + 0.03);
  }

  // せせらぎの粒：ランダムな帯域のノイズを短くふくらませて消す
  function streamGrain(E, dest, t) {
    const c = E.ctx;
    const src = c.createBufferSource();
    src.buffer = E.buffers.white;
    const bp = filt(c, 'bandpass', 380 * Math.pow(2, rand(0, 3.4)), rand(2.5, 5)); // 約380〜4000Hz
    const g = c.createGain();
    const atk = rand(0.008, 0.03);
    const dur = atk + rand(0.04, 0.13);
    const peak = rand(0.5, 1.6);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const p = panner(c, rand(-0.6, 0.6));
    src.connect(bp).connect(g).connect(p).connect(dest);
    src.start(t, rand(0, 7));
    src.stop(t + dur + 0.02);
  }

  // 小さな泡：ピッチの上がり幅をおさえた、短くやわらかい「ぽこ」
  function bubble(E, dest, t) {
    const c = E.ctx;
    const o = c.createOscillator();
    o.type = 'sine';
    const f0 = rand(380, 900);
    const len = rand(0.035, 0.07);
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f0 * rand(1.12, 1.35), t + len);
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(rand(0.02, 0.045), t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    const lp = filt(c, 'lowpass', 2200, 0.5);
    const p = panner(c, rand(-0.6, 0.6));
    o.connect(g).connect(lp).connect(p).connect(dest);
    o.start(t);
    o.stop(t + len + 0.03);
  }

  // ガラス風鈴：非整数倍音を重ねた透明なベル
  const BELL_PARTIALS = [
    [1, 1, 3.4],
    [2.76, 0.42, 1.8],
    [5.4, 0.2, 0.9],
    [8.93, 0.08, 0.45]
  ];
  const BELL_NOTES = [1174.7, 1318.5, 1480.0, 1760.0, 1975.5, 2349.3]; // D メジャーペンタトニック（高音域）

  function bell(E, dest, t, freq, amp, pan) {
    const c = E.ctx;
    const p = panner(c, pan);
    p.connect(dest);
    BELL_PARTIALS.forEach(([ratio, a, decay]) => {
      const o = c.createOscillator();
      o.type = 'sine';
      o.frequency.value = freq * ratio * (1 + rand(-0.0015, 0.0015));
      const g = c.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(amp * a, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
      o.connect(g).connect(p);
      o.start(t);
      o.stop(t + decay + 0.05);
    });
  }

  /* ---------------------------------------------------------
     オーディオ：各トラックの音づくり
     --------------------------------------------------------- */
  const BUILDERS = {
    // しとしと雨：ピンクノイズの雨音 + ランダムな雨粒
    rain(E, tr) {
      const c = E.ctx;
      const bed = E.noise('pink');
      const hp = filt(c, 'highpass', 450, 0.5);
      const lp = filt(c, 'lowpass', 6500, 0.4);
      const pk = filt(c, 'peaking', 3200, 0.8);
      pk.gain.value = 3;
      const g = gainNode(c, 0.6);
      bed.connect(hp).connect(lp).connect(pk).connect(g).connect(tr.out);
      lfo(c, 0.21, 0.1, g.gain); // ほんのりとした揺らぎ

      const roof = E.noise('brown');
      const rlp = filt(c, 'lowpass', 320, 0.5);
      roof.connect(rlp).connect(gainNode(c, 0.25)).connect(tr.out);

      let acc = 0;
      tr.tick = (now, dt) => {
        acc += 13 * dt * rand(0.5, 1.5);
        while (acc >= 1) {
          acc -= 1;
          rainDrop(E, tr.out, now + 0.03 + Math.random() * Math.max(dt, 0.05));
        }
      };
    },

    // おだやかな波：ブラウンノイズを LFO でゆっくり満ち引き
    waves(E, tr) {
      const c = E.ctx;
      const pan = panner(c, 0);
      pan.connect(tr.out);

      const body = E.noise('brown');
      const lp = filt(c, 'lowpass', 700, 0.6);
      const amp = gainNode(c, 0.55);
      body.connect(lp).connect(amp).connect(pan);

      const foam = E.noise('pink');
      const fhp = filt(c, 'highpass', 1500, 0.5);
      const flp = filt(c, 'lowpass', 5000, 0.5);
      const famp = gainNode(c, 0.12);
      foam.connect(fhp).connect(flp).connect(famp).connect(pan);

      // 寄せる時は少し速く、引く時はゆっくり（2倍音で波形をゆがませる）
      const wave = c.createPeriodicWave(new Float32Array([0, 0, 0]), new Float32Array([0, 1, 0.28]));
      const osc = c.createOscillator();
      osc.setPeriodicWave(wave);
      osc.frequency.value = 0.08;
      osc.connect(gainNode(c, 0.5)).connect(amp.gain);
      osc.connect(gainNode(c, 520)).connect(lp.frequency);
      osc.connect(gainNode(c, 0.12)).connect(famp.gain);
      osc.start();

      if (pan.pan) lfo(c, 0.021, 0.45, pan.pan);

      let next = 0;
      tr.tick = now => {
        if (now >= next) {
          osc.frequency.setTargetAtTime(rand(0.062, 0.1), now, 5);
          next = now + rand(14, 26);
        }
      };
    },

    // そよ風：ランダムな「吹きつけ」で帯域とゲインがゆらぐ
    wind(E, tr) {
      const c = E.ctx;
      const n = E.noise('pink');
      const bp = filt(c, 'bandpass', 600, 0.9);
      const amp = gainNode(c, 0.9);
      n.connect(bp).connect(amp).connect(tr.out);

      const n2 = E.noise('white');
      const bp2 = filt(c, 'bandpass', 2200, 5);
      const amp2 = gainNode(c, 0.15);
      const p2 = panner(c, 0.3);
      n2.connect(bp2).connect(amp2).connect(p2).connect(tr.out);

      const leaves = E.noise('pink');
      const lhp = filt(c, 'highpass', 3200, 0.5);
      const amp3 = gainNode(c, 0.06);
      const p3 = panner(c, -0.35);
      leaves.connect(lhp).connect(amp3).connect(p3).connect(tr.out);

      let next = 0;
      tr.tick = now => {
        if (now < next) return;
        const gust = Math.random();
        const tc = rand(0.9, 2.4);
        amp.gain.setTargetAtTime(0.5 + gust * 1.7, now, tc);
        bp.frequency.setTargetAtTime(320 + gust * 850, now, tc);
        amp2.gain.setTargetAtTime(0.04 + gust * gust * 0.45, now, tc * 1.2);
        bp2.frequency.setTargetAtTime(1500 + gust * 1600, now, tc * 1.3);
        amp3.gain.setTargetAtTime(0.03 + gust * 0.14, now, tc);
        if (p2.pan) p2.pan.setTargetAtTime(rand(-0.6, 0.6), now, 3);
        next = now + rand(1.8, 5);
      };
    },

    // せせらぎ：周期的な LFO は使わず（ウィウィ感の原因になるため）、
    // 不規則なゆらぎ＋細かな水音の粒（グレイン）で「さらさら・ちゃぷちゃぷ」をつくる
    stream(E, tr) {
      const c = E.ctx;

      // 1) ずっと流れているベースの水音
      const base = E.noise('pink');
      base.connect(filt(c, 'bandpass', 1000, 0.5)).connect(gainNode(c, 0.45)).connect(tr.out);
      const hiss = E.noise('white');
      hiss.connect(filt(c, 'highpass', 4500, 0.5)).connect(gainNode(c, 0.045)).connect(tr.out);

      // 2) 帯域ごとに「不規則なゆらぎ」で音量だけを揺らす（周波数は動かさない）
      const w = E.noise('white');
      [[480, 2.2], [950, 2.5], [1800, 2.8], [3100, 3]].forEach(([f, q], i) => {
        const bp = filt(c, 'bandpass', f, q);
        const g = gainNode(c, 0.25);
        const p = panner(c, (i % 2 ? 1 : -1) * rand(0.15, 0.5));
        w.connect(bp).connect(g).connect(p).connect(tr.out);
        const mod = c.createBufferSource();
        mod.buffer = E.buffers.mod;
        mod.loop = true;
        mod.playbackRate.value = rand(0.75, 1.3);
        mod.connect(gainNode(c, 1.3)).connect(g.gain);
        mod.start(0, rand(0, E.buffers.mod.duration - 0.5));
      });

      // 3) 水面ではじける細かな粒と、ときどき小さな泡
      let acc = 0, accB = 0;
      tr.tick = (now, dt) => {
        const span = Math.max(dt, 0.05);
        acc += 26 * dt * rand(0.4, 1.6);
        while (acc >= 1) {
          acc -= 1;
          streamGrain(E, tr.out, now + 0.03 + Math.random() * span);
        }
        accB += 1.2 * dt * rand(0.2, 1.8);
        while (accB >= 1) {
          accB -= 1;
          bubble(E, tr.out, now + 0.03 + Math.random() * span);
        }
      };
    },

    // 水色風鈴／しずく：ときどき鳴る透明な音（残響多め）
    chime(E, tr) {
      let next = 0;
      tr.tick = now => {
        if (now < next) return;
        if (next === 0) { next = now + rand(0.6, 1.6); return; }
        let lastT = now + 0.05;
        if (Math.random() < 0.62) {
          const count = 1 + Math.floor(Math.random() * 3);
          const pan = rand(-0.5, 0.5);
          for (let k = 0; k < count; k++) {
            lastT = now + 0.05 + k * rand(0.14, 0.42);
            bell(E, tr.out, lastT, pick(BELL_NOTES), rand(0.06, 0.11) * (k ? 0.75 : 1), pan + rand(-0.1, 0.1));
          }
          E.emit('chime', 0.05);
        } else {
          const count = 1 + Math.floor(Math.random() * 2);
          for (let k = 0; k < count; k++) {
            waterDrop(E, tr.out, now + 0.05 + k * rand(0.18, 0.5), { amp: rand(0.14, 0.24) });
          }
          E.emit('drop', 0.05);
        }
        next = now + rand(2.4, 7.5);
      };
    },

    // やわらかノイズ：低域中心の丸いブラウンノイズ
    soft(E, tr) {
      const c = E.ctx;
      const n = E.noise('brown');
      const lp = filt(c, 'lowpass', 620, 0.4);
      const hp = filt(c, 'highpass', 35, 0.5);
      const g = gainNode(c, 0.7);
      n.connect(lp).connect(hp).connect(g).connect(tr.out);
      lfo(c, 0.031, 0.07, g.gain);
    }
  };

  /* ---------------------------------------------------------
     オーディオエンジン
     --------------------------------------------------------- */
  const Engine = {
    ctx: null,
    master: null,
    analyser: null,
    reverbIn: null,
    buffers: {},
    tracks: {},
    tickTimer: null,
    lastTick: 0,
    listeners: [],

    ensure() {
      if (this.ctx) return true;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      const c = this.ctx = new AC();

      this.master = gainNode(c, 0);
      const comp = c.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 12;
      comp.ratio.value = 3;
      comp.attack.value = 0.01;
      comp.release.value = 0.3;
      this.analyser = c.createAnalyser();
      this.analyser.fftSize = 1024;
      this.master.connect(comp).connect(this.analyser).connect(c.destination);

      this.buffers = {
        white: makeNoiseBuffer(c, 'white'),
        pink: makeNoiseBuffer(c, 'pink'),
        brown: makeNoiseBuffer(c, 'brown'),
        mod: makeModBuffer(c)
      };

      // 生成インパルスによる残響（風鈴・しずく用）
      this.reverbIn = c.createGain();
      const conv = c.createConvolver();
      conv.buffer = makeImpulse(c);
      const rlp = filt(c, 'lowpass', 5500, 0.5);
      this.reverbIn.connect(conv).connect(rlp).connect(gainNode(c, 0.55)).connect(this.master);

      TRACKS.forEach(def => {
        const out = gainNode(c, 0);
        out.connect(this.master);
        if (def.send) out.connect(gainNode(c, def.send)).connect(this.reverbIn);
        const tr = { out, tick: null };
        BUILDERS[def.id](this, tr);
        this.tracks[def.id] = tr;
      });
      return true;
    },

    noise(type) {
      const s = this.ctx.createBufferSource();
      s.buffer = this.buffers[type];
      s.loop = true;
      s.start(0, Math.random() * (s.buffer.duration - 0.5));
      return s;
    },

    setTrack(id, on, vol, tc = 0.12) {
      const tr = this.tracks[id];
      if (!tr) return;
      const v = on ? curve(vol) * TRACK_MAP[id].gain : 0;
      tr.out.gain.setTargetAtTime(v, this.ctx.currentTime, tc);
    },

    hold(param) {
      const t = this.ctx.currentTime;
      if (param.cancelAndHoldAtTime) {
        param.cancelAndHoldAtTime(t);
      } else {
        const v = param.value;
        param.cancelScheduledValues(t);
        param.setValueAtTime(v, t);
      }
      return t;
    },

    // 全体音量：linear=直線フェード / exp=自然な指数フェード
    fadeMaster(v, dur, mode = 'linear') {
      const g = this.master.gain;
      const t = this.hold(g);
      if (mode === 'exp') g.setTargetAtTime(v, t, dur / 4);
      else g.linearRampToValueAtTime(v, t + Math.max(0.02, dur));
    },

    setMaster(v) {
      const g = this.master.gain;
      const t = this.hold(g);
      g.setTargetAtTime(v, t, 0.06);
    },

    startTick() {
      if (this.tickTimer) return;
      this.lastTick = this.ctx.currentTime;
      this.tickTimer = setInterval(() => this.tick(), 50);
    },
    stopTick() {
      clearInterval(this.tickTimer);
      this.tickTimer = null;
    },
    tick() {
      const now = this.ctx.currentTime;
      const dt = Math.min(1.2, Math.max(0, now - this.lastTick));
      this.lastTick = now;
      if (dt === 0) return;
      TRACKS.forEach(def => {
        const st = state.tracks[def.id];
        const tr = this.tracks[def.id];
        if (tr.tick && st.on && st.vol > 0) tr.tick(now, dt);
      });
    },

    emit(type, delay = 0) {
      setTimeout(() => this.listeners.forEach(fn => fn(type)), delay * 1000);
    },
    on(fn) { this.listeners.push(fn); },

    energyBuf: null,
    energy() {
      if (!this.analyser) return 0;
      if (!this.energyBuf) this.energyBuf = new Float32Array(this.analyser.fftSize);
      this.analyser.getFloatTimeDomainData(this.energyBuf);
      let sum = 0;
      for (let i = 0; i < this.energyBuf.length; i++) sum += this.energyBuf[i] * this.energyBuf[i];
      return Math.sqrt(sum / this.energyBuf.length);
    }
  };

  /* ---------------------------------------------------------
     背景の波紋（Canvas）
     --------------------------------------------------------- */
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const Ripples = {
    cv: $('#rippleCanvas'),
    ctx: null,
    list: [],
    raf: 0,
    last: 0,
    energy: 0,
    dpr: 1,

    init() {
      this.ctx = this.cv.getContext('2d');
      this.resize();
      window.addEventListener('resize', () => this.resize());
    },
    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.cv.width = Math.floor(window.innerWidth * this.dpr);
      this.cv.height = Math.floor(window.innerHeight * this.dpr);
    },
    spawn(big = false, x, y) {
      if (reduceMotion || this.list.length > 26) return;
      const w = this.cv.width, h = this.cv.height, d = this.dpr;
      this.list.push({
        x: x != null ? x : rand(0.05, 0.95) * w,
        y: y != null ? y : rand(0.05, 0.95) * h,
        r: 0,
        max: (big ? rand(220, 380) : rand(80, 200)) * d,
        speed: (big ? rand(38, 52) : rand(18, 32)) * d,
        a: big ? 0.55 : 0.4
      });
      this.start();
    },
    start() {
      if (this.raf || reduceMotion) return;
      this.last = performance.now();
      this.raf = requestAnimationFrame(t => this.frame(t));
    },
    frame(t) {
      const dt = Math.max(0, Math.min(0.1, (t - this.last) / 1000));
      this.last = t;
      const c = this.ctx;

      // 音の大きさに合わせて、ときどき波紋がひろがる
      if (playing && Engine.ctx) {
        const e = Engine.energy();
        this.energy += (Math.min(1, e * 4) - this.energy) * 0.08;
        document.body.style.setProperty('--energy', this.energy.toFixed(3));
        if (Math.random() < dt * (0.25 + this.energy * 2.2)) this.spawn(false);
      } else if (this.energy > 0.001) {
        this.energy *= 0.92;
        document.body.style.setProperty('--energy', this.energy.toFixed(3));
      }

      c.clearRect(0, 0, this.cv.width, this.cv.height);
      this.list = this.list.filter(r => r.r < r.max);
      this.list.forEach(r => {
        r.r += r.speed * dt;
        const k = 1 - r.r / r.max;
        const alpha = r.a * k * k;
        c.lineWidth = 1.4 * this.dpr;
        c.strokeStyle = `rgba(255,255,255,${alpha})`;
        c.beginPath();
        c.ellipse(r.x, r.y, r.r, r.r * 0.62, 0, 0, Math.PI * 2);
        c.stroke();
        c.strokeStyle = `rgba(92,200,240,${alpha * 0.7})`;
        c.beginPath();
        c.ellipse(r.x, r.y, r.r * 0.68, r.r * 0.68 * 0.62, 0, 0, Math.PI * 2);
        c.stroke();
      });

      if (playing || this.list.length || this.energy > 0.001) {
        this.raf = requestAnimationFrame(tt => this.frame(tt));
      } else {
        this.raf = 0;
        c.clearRect(0, 0, this.cv.width, this.cv.height);
      }
    }
  };

  /* ---------------------------------------------------------
     UI 要素
     --------------------------------------------------------- */
  const els = {
    playBtn: $('#playBtn'),
    status: $('#statusText'),
    now: $('#nowText'),
    master: $('#masterVol'),
    masterOut: $('#masterOut'),
    timerChip: $('#timerChip'),
    timerChipText: $('#timerChipText'),
    presetList: $('#presetList'),
    trackList: $('#trackList'),
    allOff: $('#allOffBtn'),
    timerSeg: $('#timerSeg'),
    timerRemain: $('#timerRemain'),
    timerBar: $('#timerBar'),
    mixForm: $('#mixForm'),
    mixName: $('#mixName'),
    mixList: $('#mixList'),
    mixEmpty: $('#mixEmpty'),
    toast: $('#toast')
  };
  const trackEls = {};

  let toastTimer = null;
  function toast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.remove('show'), 2600);
  }

  function setRangeFill(input) {
    input.style.setProperty('--val', input.value + '%');
  }

  /* ----- トラックカード ----- */
  function buildTracks() {
    const frag = document.createDocumentFragment();
    TRACKS.forEach(t => {
      const card = document.createElement('article');
      card.className = 'track';
      card.dataset.id = t.id;
      card.style.setProperty('--speed', t.speed + 's');
      card.innerHTML = `
        <div class="track-top">
          <button type="button" class="track-icon" aria-hidden="true" tabindex="-1">
            <span class="ripple"></span><span class="ripple"></span><span class="ping"></span>
            <svg viewBox="0 0 24 24">${ICONS[t.id]}</svg>
          </button>
          <div class="track-text">
            <h3>${t.name}</h3>
            <p>${t.desc}</p>
          </div>
          <button type="button" class="switch" role="switch" aria-checked="false" aria-label="${t.name}のオン／オフ"><span></span></button>
        </div>
        <div class="track-slider">
          <input type="range" min="0" max="100" step="1" aria-label="${t.name}の音量">
          <output>0%</output>
        </div>`;
      const r = {
        card,
        sw: $('.switch', card),
        icon: $('.track-icon', card),
        range: $('input[type="range"]', card),
        out: $('output', card)
      };
      r.sw.addEventListener('click', () => setTrack(t.id, { on: !state.tracks[t.id].on }));
      r.icon.addEventListener('click', () => setTrack(t.id, { on: !state.tracks[t.id].on }));
      r.range.addEventListener('input', () => {
        const vol = clamp(r.range.value);
        const patch = { vol };
        if (!state.tracks[t.id].on && vol > 0) patch.on = true; // 動かしたら自動でオン
        setTrack(t.id, patch);
      });
      trackEls[t.id] = r;
      frag.appendChild(card);
    });
    els.trackList.appendChild(frag);
  }

  function renderTrack(id) {
    const st = state.tracks[id];
    const r = trackEls[id];
    r.card.classList.toggle('on', st.on);
    r.sw.setAttribute('aria-checked', String(st.on));
    if (Number(r.range.value) !== st.vol) r.range.value = st.vol;
    setRangeFill(r.range);
    r.out.textContent = st.vol + '%';
    r.card.style.setProperty('--lvl', (st.on ? st.vol / 100 : 0).toFixed(2));
  }

  function pingTrack(id) {
    const r = trackEls[id];
    if (!r) return;
    r.card.classList.remove('ping');
    void r.card.offsetWidth; // アニメーションを再始動
    r.card.classList.add('ping');
  }

  /* ----- プリセット ----- */
  function buildPresets() {
    PRESETS.forEach(p => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'preset';
      b.dataset.id = p.id;
      b.style.setProperty('--swatch', p.swatch);
      b.innerHTML = `<span class="preset-dot" aria-hidden="true"></span>
        <span class="preset-name">${p.name}</span>
        <span class="preset-desc">${p.desc}</span>`;
      b.addEventListener('click', () => {
        applyTracks(mixToTracks(p.mix, state.tracks), null);
        state.activePreset = p.id;
        state.activeMix = null;
        renderActive();
        saveSoon();
        if (!playing) play();
        toast(`「${p.name}」を流しています`);
      });
      els.presetList.appendChild(b);
    });
  }

  function renderActive() {
    els.presetList.querySelectorAll('.preset').forEach(b => {
      const on = b.dataset.id === state.activePreset;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    els.mixList.querySelectorAll('.mix-item').forEach(li => {
      li.classList.toggle('active', li.dataset.id === state.activeMix);
    });
  }

  /* ----- マイミックス ----- */
  function mixSummary(tracks) {
    const names = TRACKS.filter(t => tracks[t.id].on && tracks[t.id].vol > 0).map(t => t.short);
    return names.length ? names.join('・') : '無音';
  }

  function renderMixes() {
    els.mixList.textContent = '';
    mixes.forEach(m => {
      const li = document.createElement('li');
      li.className = 'mix-item';
      li.dataset.id = m.id;

      const load = document.createElement('button');
      load.type = 'button';
      load.className = 'mix-load';
      const name = document.createElement('span');
      name.className = 'mix-name';
      name.textContent = m.name;
      const meta = document.createElement('span');
      meta.className = 'mix-meta';
      meta.textContent = mixSummary(m.tracks);
      load.append(name, meta);
      load.addEventListener('click', () => {
        applyTracks(m.tracks, m.master);
        state.activePreset = null;
        state.activeMix = m.id;
        renderActive();
        saveSoon();
        if (!playing) play();
        toast(`「${m.name}」を呼び出しました`);
      });

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'mix-del';
      del.textContent = '削除';
      del.setAttribute('aria-label', `${m.name}を削除`);
      let confirmTimer = null;
      del.addEventListener('click', () => {
        if (!del.classList.contains('confirm')) {
          del.classList.add('confirm');
          del.textContent = 'ほんとに？';
          confirmTimer = setTimeout(() => {
            del.classList.remove('confirm');
            del.textContent = '削除';
          }, 3000);
          return;
        }
        clearTimeout(confirmTimer);
        mixes = mixes.filter(x => x.id !== m.id);
        if (state.activeMix === m.id) state.activeMix = null;
        store.set(KEY_MIXES, mixes);
        renderMixes();
        saveSoon();
        toast(`「${m.name}」を削除しました`);
      });

      li.append(load, del);
      els.mixList.appendChild(li);
    });
    els.mixEmpty.hidden = mixes.length > 0;
    renderActive();
  }

  function saveMix(e) {
    e.preventDefault();
    let name = els.mixName.value.trim().slice(0, 20);
    if (!name) {
      let n = mixes.length + 1;
      while (mixes.some(m => m.name === `マイミックス ${n}`)) n++;
      name = `マイミックス ${n}`;
    }
    const snapshot = {
      name,
      master: state.master,
      tracks: JSON.parse(JSON.stringify(state.tracks))
    };
    const existing = mixes.find(m => m.name === name);
    let msg;
    if (existing) {
      Object.assign(existing, snapshot);
      state.activeMix = existing.id;
      msg = `「${name}」を上書き保存しました`;
    } else {
      if (mixes.length >= MAX_MIXES) {
        toast(`保存できるのは ${MAX_MIXES} 件までです`);
        return;
      }
      const id = 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      mixes.unshift({ id, ...snapshot });
      state.activeMix = id;
      msg = `「${name}」を保存しました`;
    }
    state.activePreset = null;
    if (!store.set(KEY_MIXES, mixes)) msg = '保存できませんでした（ストレージが使えません）';
    els.mixName.value = '';
    els.mixName.blur();
    renderMixes();
    saveSoon();
    toast(msg);
  }

  /* ----- 状態の変更 ----- */
  function setTrack(id, patch) {
    Object.assign(state.tracks[id], patch);
    state.activePreset = null;
    state.activeMix = null;
    renderActive();
    renderTrack(id);
    if (Engine.ctx) Engine.setTrack(id, state.tracks[id].on, state.tracks[id].vol);
    renderNow();
    saveSoon();
  }

  function applyTracks(tracks, master) {
    TRACKS.forEach(t => {
      state.tracks[t.id] = { on: !!tracks[t.id].on, vol: clamp(tracks[t.id].vol) };
      renderTrack(t.id);
      if (Engine.ctx) Engine.setTrack(t.id, state.tracks[t.id].on, state.tracks[t.id].vol, 0.4);
    });
    if (master != null) setMaster(master);
    renderNow();
  }

  function setMaster(v) {
    state.master = clamp(v);
    els.master.value = state.master;
    setRangeFill(els.master);
    els.masterOut.textContent = state.master + '%';
    if (Engine.ctx && playing && !fading) Engine.setMaster(curve(state.master));
    saveSoon();
  }

  function anyOn() {
    return TRACKS.some(t => state.tracks[t.id].on && state.tracks[t.id].vol > 0);
  }

  function renderNow() {
    const names = TRACKS.filter(t => state.tracks[t.id].on && state.tracks[t.id].vol > 0).map(t => t.name);
    els.now.textContent = names.length ? names.join('・') : 'ミキサーで音をえらんでください';
  }

  function renderPlay() {
    els.playBtn.setAttribute('aria-pressed', String(playing));
    els.playBtn.setAttribute('aria-label', playing ? '一時停止' : '再生');
    if (fading) els.status.textContent = 'おやすみなさい…';
    else els.status.textContent = playing ? '再生中' : (Engine.ctx ? '一時停止中' : 'タップして再生');
    document.body.classList.toggle('is-playing', playing && !fading);
  }

  /* ---------------------------------------------------------
     再生・一時停止
     --------------------------------------------------------- */
  function play() {
    if (!Engine.ensure()) {
      toast('このブラウザは Web Audio API に対応していません');
      return;
    }
    cancelSleepFade();
    pauseToken++;
    // 自動再生制限に対応：ユーザー操作の中で resume する
    const p = Engine.ctx.resume();
    if (p && p.catch) p.catch(() => {});
    playing = true;
    TRACKS.forEach(t => Engine.setTrack(t.id, state.tracks[t.id].on, state.tracks[t.id].vol, 0.03));
    Engine.fadeMaster(curve(state.master), 1.4);
    Engine.startTick();
    renderPlay();
    Ripples.spawn(true);
    Ripples.start();
    if (!anyOn()) toast('ミキサーで音をオンにすると流れはじめます');
  }

  function pause(quick = false) {
    if (!Engine.ctx) return;
    cancelSleepFade();
    playing = false;
    const token = ++pauseToken;
    const dur = quick ? 0.05 : 0.7;
    Engine.fadeMaster(0, dur);
    setTimeout(() => {
      if (token !== pauseToken || playing) return;
      Engine.stopTick();
      Engine.ctx.suspend().catch(() => {});
    }, dur * 1000 + 150);
    renderPlay();
  }

  function togglePlay() {
    if (playing) pause(); else play();
  }

  /* ---------------------------------------------------------
     おやすみタイマー
     --------------------------------------------------------- */
  const FADE_SEC = 10;
  const timer = { min: 0, endAt: 0, total: 0, iv: null };

  function setTimer(min) {
    clearInterval(timer.iv);
    timer.iv = null;
    timer.min = min;
    if (min > 0) {
      timer.total = min * 60 * 1000;
      timer.endAt = Date.now() + timer.total;
      timer.iv = setInterval(updateTimer, 1000);
      toast(`${min}分後にゆっくり停止します`);
    }
    if (fading) { // フェード中にタイマーを触ったら、フェードを取り消して音量を戻す
      cancelSleepFade();
      if (playing) Engine.fadeMaster(curve(state.master), 1.2);
      renderPlay();
    }
    renderTimer();
  }

  function updateTimer() {
    if (timer.min > 0 && Date.now() >= timer.endAt) {
      clearInterval(timer.iv);
      timer.iv = null;
      timer.min = 0;
      startSleepFade();
    }
    renderTimer();
  }

  function fmt(ms) {
    const s = Math.max(0, Math.ceil(ms / 1000));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    const mm = String(m).padStart(h ? 2 : 1, '0');
    return (h ? h + ':' : '') + mm + ':' + String(sec).padStart(2, '0');
  }

  function renderTimer() {
    els.timerSeg.querySelectorAll('button').forEach(b => {
      b.setAttribute('aria-checked', String(Number(b.dataset.min) === timer.min));
    });
    if (timer.min > 0) {
      const left = timer.endAt - Date.now();
      const text = fmt(left);
      els.timerRemain.textContent = text;
      els.timerRemain.classList.remove('off');
      els.timerBar.style.width = Math.max(0, (left / timer.total) * 100).toFixed(2) + '%';
      els.timerChip.hidden = false;
      els.timerChipText.textContent = `のこり ${text} で停止`;
    } else {
      els.timerRemain.textContent = fading ? 'フェードアウト中' : 'オフ';
      els.timerRemain.classList.add('off');
      els.timerBar.style.width = '0%';
      els.timerChip.hidden = !fading;
      els.timerChipText.textContent = 'ゆっくりフェードアウト中…';
    }
  }

  function startSleepFade() {
    if (!playing) {
      toast('おやすみタイマーが終了しました');
      return;
    }
    fading = true;
    Engine.fadeMaster(0, FADE_SEC, 'exp');
    renderPlay();
    fadeTimeout = setTimeout(() => {
      fading = false;
      pause(true);
      renderTimer();
      toast('おやすみなさい。ゆっくり休んでね');
    }, FADE_SEC * 1000);
  }

  function cancelSleepFade() {
    if (!fading) return;
    clearTimeout(fadeTimeout);
    fadeTimeout = null;
    fading = false;
    renderTimer();
  }

  /* ---------------------------------------------------------
     初期化
     --------------------------------------------------------- */
  function init() {
    buildPresets();
    buildTracks();
    TRACKS.forEach(t => renderTrack(t.id));
    setMaster(state.master);
    renderNow();
    renderMixes();
    renderTimer();
    renderPlay();
    Ripples.init();

    els.playBtn.addEventListener('click', togglePlay);
    els.master.addEventListener('input', () => setMaster(els.master.value));
    els.allOff.addEventListener('click', () => {
      const off = {};
      TRACKS.forEach(t => { off[t.id] = { on: false, vol: state.tracks[t.id].vol }; });
      applyTracks(off, null);
      state.activePreset = null;
      state.activeMix = null;
      renderActive();
      saveSoon();
    });
    els.timerSeg.addEventListener('click', e => {
      const b = e.target.closest('button[data-min]');
      if (b) setTimer(Number(b.dataset.min));
    });
    els.mixForm.addEventListener('submit', saveMix);

    // 風鈴・しずくが鳴ったらカードと背景に波紋
    Engine.on(type => {
      if (!playing) return;
      pingTrack('chime');
      if (type === 'chime') Ripples.spawn(true);
      else Ripples.spawn(false);
    });

    // スペースキーで再生／一時停止
    document.addEventListener('keydown', e => {
      if (e.code !== 'Space' && e.key !== ' ') return;
      const tag = (e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'button' || e.target.isContentEditable) return;
      e.preventDefault();
      togglePlay();
    });

    window.addEventListener('pagehide', saveNow);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') saveNow();
    });

    // デバッグ用
    window.__mizuiroMixer = { Engine, state };
  }

  init();
})();
