(function () {
  'use strict';

  const CARDS = window.CARD_DATA || [];
  const CARD_MAP = new Map(CARDS.map(function (c) { return [c.id, c]; }));
  const PR_CARDS = CARDS.filter(function (c) { return c.rarity === 'PR'; });
  const PR_CHANCE = 0.0002;

  const RARITY_ORDER = ['BR', 'BR_P', 'SR', 'SR_P', 'GR', 'GR_P', 'LG', 'PR', 'SL', 'UR', 'SP', 'SSP'];
  const RARITY = {
    BR:   { label: '铜 BR',       rank: 0,  color: '#A97142', dust: 10,   factor: 1 },
    BR_P: { label: '铜闪 BR_P',   rank: 1,  color: '#B8865B', dust: 30,   factor: 0.1 },
    SR:   { label: '银 SR',       rank: 2,  color: '#888780', dust: 50,   factor: 0.45 },
    SR_P: { label: '银闪 SR_P',   rank: 3,  color: '#A9A8A3', dust: 120,  factor: 0.06 },
    GR:   { label: '金 GR',       rank: 4,  color: '#BA7517', dust: 250,  factor: 0.18 },
    GR_P: { label: '金闪 GR_P',   rank: 5,  color: '#D49A2B', dust: 600,  factor: 0.04 },
    LG:   { label: '虹 LG',       rank: 6,  color: '#7F77DD', dust: 1000, factor: 0.05 },
    PR:   { label: '宣传 PR',     rank: 7,  color: '#378ADD', dust: 100,  factor: 0 },
    SL:   { label: '闪虹 SL',     rank: 8,  color: '#1D9E75', dust: 2500, factor: 0.02 },
    UR:   { label: '异画 UR',     rank: 9,  color: '#D85A30', dust: 2500, factor: 0.012 },
    SP:   { label: '特别 SP',     rank: 10, color: '#D4537E', dust: 3500, factor: 0.01 },
    SSP:  { label: '超特别 SSP',  rank: 11, color: '#993C1D', dust: 5000, factor: 0.01 }
  };
  const HIGH_RARITY_MIN = RARITY.SL.rank;

  const SHOP_ITEMS = [
    { id: 'ticket1', name: '单抽券', desc: '进行一次随机抽卡', cost: 200, action: 'draw1', icon: 'Ⅰ' },
    { id: 'ticket10', name: '十连券', desc: '进行十次随机抽卡', cost: 2000, action: 'draw10', icon: 'Ⅹ' },
    { id: 'gold', name: '随机金卡 GR', desc: '从 GR 卡池随机获得一张', cost: 800, action: 'card', rarity: 'GR', icon: 'G' },
    { id: 'legend', name: '随机虹卡 LG', desc: '从 LG 卡池随机获得一张', cost: 3500, action: 'card', rarity: 'LG', icon: 'L' },
    { id: 'ultimate', name: '随机异画 UR', desc: '从 UR 卡池随机获得一张', cost: 5000, action: 'card', rarity: 'UR', icon: 'U' }
  ];

  const ACHIEVEMENTS = [
    { id: 'first_draw',    name: '初次抽卡',   desc: '完成第一次抽卡',        icon: 'Ⅰ',  target: 1,          reward: 50,   value: function (s) { return s.totalDraws; } },
    { id: 'ten_draws',     name: '十连初体验', desc: '累计抽取 10 次',       icon: 'Ⅹ',  target: 10,         reward: 100,  value: function (s) { return s.totalDraws; } },
    { id: 'hundred_draws', name: '百抽历练',   desc: '累计抽取 100 次',      icon: 'C',  target: 100,        reward: 300,  value: function (s) { return s.totalDraws; } },
    { id: 'thousand_draws',name: '千抽大师',   desc: '累计抽取 1000 次',     icon: 'M',  target: 1000,       reward: 1000, value: function (s) { return s.totalDraws; } },
    { id: 'own_100',       name: '图鉴入门',   desc: '收录 100 种卡片',      icon: 'B',  target: 100,        reward: 100,  value: ownedCount },
    { id: 'own_1000',      name: '图鉴进阶',   desc: '收录 1000 种卡片',     icon: 'A',  target: 1000,       reward: 500,  value: ownedCount },
    { id: 'own_all',       name: '全图鉴',     desc: '收录全部卡片',         icon: 'S',  target: CARDS.length, reward: 5000, value: ownedCount },
    { id: 'first_lg',      name: '虹光初现',   desc: '首次获得 LG 虹卡',     icon: 'L',  target: 1,          reward: 200,  value: function () { return hasRarity('LG') ? 1 : 0; } },
    { id: 'first_sl',      name: '闪虹入手',   desc: '首次获得 SL 闪虹',     icon: 'F',  target: 1,          reward: 500,  value: function () { return hasRarity('SL') ? 1 : 0; } },
    { id: 'first_ur',      name: '异画入手',   desc: '首次获得 UR 异画',     icon: 'U',  target: 1,          reward: 800,  value: function () { return hasRarity('UR') ? 1 : 0; } },
    { id: 'first_sp',      name: '特别入手',   desc: '首次获得 SP 特别卡',   icon: 'P',  target: 1,          reward: 1200, value: function () { return hasRarity('SP') ? 1 : 0; } },
    { id: 'first_ssp',     name: '传说之证',   desc: '首次获得 SSP 超特别卡', icon: 'X', target: 1,          reward: 2000, value: function () { return hasRarity('SSP') ? 1 : 0; } },
    { id: 'first_pr',      name: '宣传奇遇',   desc: '首次获得 PR 宣传卡',   icon: 'R',  target: 1,          reward: 300,  value: function () { return hasRarity('PR') ? 1 : 0; } },
    { id: 'dust_10000',    name: '以太积累',   desc: '累计获得 10000 以太',  icon: 'D',  target: 10000,      reward: 500,  value: function (s) { return s.totalDustEarned; } },
    { id: 'dismantle_100', name: '分解达人',   desc: '累计分解 100 张重复卡', icon: 'T', target: 100,        reward: 300,  value: function (s) { return s.disassembled; } }
  ];

  const STORAGE_KEY = 'sve-gacha-state-v1';

  let state;
  let currentPool = CARDS.slice();
  let rarityWeights = {};
  let lastResults = [];
  let toastTimer = null;
  let isDrawing = false;
  let historyLimit = 100;
  let activeView = 'draw';
  let audioCtx = null;
  const pageState = { collection: 1 };
  const PAGE_SIZE = { collection: 48 };

  window.fallbackImage = function (img) {
    const remote = img.getAttribute('data-remote');
    if (remote && img.getAttribute('src') !== remote) {
      img.setAttribute('src', remote);
      img.setAttribute('data-remote', '');
    } else {
      img.style.display = 'none';
    }
  };

  function ownedCount() {
    return Object.keys(state.collection).length;
  }

  function hasRarity(rarity) {
    return Object.keys(state.collection).some(function (id) {
      const card = CARD_MAP.get(id);
      return card && card.rarity === rarity;
    });
  }

  function initialState() {
    return {
      version: 2,
      totalDraws: 0,
      dust: 0,
      totalDustEarned: 0,
      disassembled: 0,
      soundEnabled: true,
      collection: {},
      history: [],
      achievements: {}
    };
  }

  function safeNonNegInt(value, fallback) {
    const n = Number(value);
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : fallback;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return initialState();
      const parsed = JSON.parse(raw);
      if (!parsed || (parsed.version !== 1 && parsed.version !== 2)) return initialState();
      const base = initialState();
      base.totalDraws = safeNonNegInt(parsed.totalDraws, 0);
      base.dust = safeNonNegInt(parsed.dust, 0);
      base.collection = {};
      if (parsed.collection && typeof parsed.collection === 'object') {
        Object.keys(parsed.collection).forEach(function (id) {
          const rec = parsed.collection[id];
          if (!CARD_MAP.has(id) || !rec || typeof rec !== 'object') return;
          base.collection[id] = {
            count: Math.max(1, safeNonNegInt(rec.count, 1)),
            firstSeed: safeNonNegInt(rec.firstSeed, 0),
            last: safeNonNegInt(rec.last, 0)
          };
        });
      }
      base.history = Array.isArray(parsed.history)
        ? parsed.history.filter(function (r) {
            return r && typeof r === 'object' && CARD_MAP.has(r.id);
          }).map(function (r) {
            return {
              t: safeNonNegInt(r.t, 0),
              id: r.id,
              rarity: RARITY[r.rarity] ? r.rarity : CARD_MAP.get(r.id).rarity,
              seed: safeNonNegInt(r.seed, 0),
              source: ['draw', 'shop', 'import'].indexOf(r.source) >= 0 ? r.source : 'draw'
            };
          })
        : [];
      base.totalDustEarned = safeNonNegInt(parsed.totalDustEarned, 0);
      base.disassembled = safeNonNegInt(parsed.disassembled, 0);
      base.soundEnabled = parsed.soundEnabled !== false;
      base.achievements = parsed.achievements && typeof parsed.achievements === 'object' ? parsed.achievements : {};
      return base;
    } catch (e) {
      return initialState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      toast('本地存储失败，进度可能未保存');
    }
  }

  function hashSeed(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function weightedPick(items, weightFn, rng) {
    const weights = items.map(function (item) { return Math.max(0, weightFn(item)); });
    let total = 0;
    weights.forEach(function (w) { total += w; });
    if (total <= 0) return items[0];
    let r = rng() * total;
    for (let i = 0; i < items.length; i++) {
      r -= weights[i];
      if (r < 0) return items[i];
    }
    return items[items.length - 1];
  }

  function rebuildPool() {
    const craft = document.getElementById('craft-filter').value;
    const set = document.getElementById('set-filter').value;
    currentPool = CARDS.filter(function (c) {
      return (craft === 'all' || c.craft === craft) && (set === 'all' || c.set === set);
    });
    rarityWeights = {};
    RARITY_ORDER.forEach(function (code) { rarityWeights[code] = 0; });
    currentPool.forEach(function (c) {
      if (RARITY[c.rarity]) rarityWeights[c.rarity] += RARITY[c.rarity].factor;
    });
  }

  function addToCollection(card, seed) {
    const rec = state.collection[card.id] || { count: 0, firstSeed: seed, last: 0 };
    rec.count += 1;
    rec.last = Date.now();
    state.collection[card.id] = rec;
  }

  function drawOne(seedSuffix) {
    if (!currentPool.length) {
      toast('当前筛选条件下没有可抽的卡片');
      return null;
    }
    const seed = hashSeed('sve:' + seedSuffix + ':' + state.totalDraws);
    const rng = mulberry32(seed);
    let rarity;
    let card;

    if (PR_CARDS.length && rng() < PR_CHANCE) {
      rarity = 'PR';
      const filteredPR = currentPool.filter(function (c) { return c.rarity === 'PR'; });
      const prPool = filteredPR.length ? filteredPR : PR_CARDS;
      card = prPool[Math.floor(rng() * prPool.length)];
    } else {
      rarity = weightedPick(RARITY_ORDER, function (code) { return rarityWeights[code] || 0; }, rng);
      let candidates = currentPool.filter(function (c) { return c.rarity === rarity; });
      if (!candidates.length) candidates = currentPool;
      card = weightedPick(candidates, function () { return 1; }, rng);
    }

    state.totalDraws += 1;
    addToCollection(card, seed);
    state.history.unshift({ t: Date.now(), id: card.id, rarity: rarity, seed: seed, source: 'draw' });
    if (state.history.length > 5000) state.history.length = 5000;
    return { card: card, seed: seed, rarity: rarity };
  }

  function drawMany(n) {
    const base = Date.now() + '-' + Math.random().toString(36).slice(2, 8);
    const results = [];
    for (let i = 0; i < n; i++) {
      const item = drawOne(base + '-' + i);
      if (item) results.push(item);
    }
    saveState();
    checkAchievements();
    renderHistory();
    renderAchievements();
    return results;
  }

  function paginationHTML(page, total) {
    if (total <= 1) return '';
    return '<button class="btn small" data-page="1"' + (page === 1 ? ' disabled' : '') + '>首页</button>' +
      '<button class="btn small" data-page="' + (page - 1) + '"' + (page === 1 ? ' disabled' : '') + '>上一页</button>' +
      '<span class="pagination-current">' + page + ' / ' + total + '</span>' +
      '<button class="btn small" data-page="' + (page + 1) + '"' + (page === total ? ' disabled' : '') + '>下一页</button>' +
      '<button class="btn small" data-page="' + total + '"' + (page === total ? ' disabled' : '') + '>末页</button>';
  }

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (m) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
    });
  }

  function cardHTML(item) {
    const card = item.card;
    const meta = RARITY[card.rarity];
    const isFollower = (card.type === '随从' || card.type.indexOf('Follower') === 0);
    const stats = isFollower
      ? '<span>费用 ' + (card.cost >= 0 ? card.cost : '-') + '</span>' +
        '<span>攻击 ' + (card.atk >= 0 ? card.atk : '-') + '</span>' +
        '<span>生命 ' + (card.hp >= 0 ? card.hp : '-') + '</span>'
      : '<span>费用 ' + (card.cost >= 0 ? card.cost : '-') + '</span>';
    const owned = state.collection[card.id] ? state.collection[card.id].count : 1;
    const desc = esc(card.desc).replace(/\n/g, '<br>');

    return '' +
      '<div class="card-show" data-rarity="' + esc(card.rarity) + '" style="--rarity:' + meta.color + '">' +
        '<div class="card-poster">' +
          '<div class="poster-fallback">' + esc(card.name) + '</div>' +
          '<img src="' + esc(card.image) + '" data-remote="' + esc(card.imageRemote || '') + '" alt="' + esc(card.name) + '" decoding="async" onload="this.style.opacity=1" onerror="fallbackImage(this)">' +
          '<span class="foil"></span>' +
          '<span class="rarity-badge">' + meta.label + '</span>' +
        '</div>' +
        '<div class="card-info">' +
          '<div class="card-kicker">' + esc(card.set) + ' · ' + esc(card.craft) + ' · ' + esc(card.type) + '</div>' +
          '<h2>' + esc(card.name) + '</h2>' +
          '<div class="card-jp">' + esc(card.jp) + '</div>' +
          '<div class="card-stats">' + stats + '</div>' +
          '<div class="card-desc">' + desc + '</div>' +
          '<div class="card-foot">种族：' + esc(card.race || '—') + ' · 画师：' + esc(card.artist || '—') + ' · ' + esc(card.release) + '</div>' +
          '<div class="card-actions">' +
            '<span class="owned-tag">已拥有 ×' + owned + '</span>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  function getAudioCtx() {
    if (!state.soundEnabled) return null;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    if (!audioCtx) audioCtx = new AudioContextClass();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }

  function audioTone(ctx, freq, at, duration, type, volume) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, at);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume || 0.06, at + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(at);
    osc.stop(at + duration + 0.02);
  }

  function audioNoise(ctx, at, duration, volume, filterType, freq) {
    const length = Math.max(1, Math.ceil(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType || 'bandpass';
    filter.frequency.setValueAtTime(freq || 1800, at);
    filter.Q.value = 0.8;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume || 0.05, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(at);
  }

  function playSfx(kind, rarity, delay) {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const t = ctx.currentTime + (delay || 0);

    if (kind === 'pack') {
      audioNoise(ctx, t, 0.22, 0.05, 'bandpass', 1600);
      audioNoise(ctx, t + 0.06, 0.16, 0.035, 'highpass', 3200);
      audioTone(ctx, 110, t, 0.16, 'sine', 0.05);
      return;
    }

    if (kind === 'flip') {
      audioNoise(ctx, t, 0.045, 0.035, 'highpass', 2600);
      audioTone(ctx, 720, t, 0.045, 'triangle', 0.025);
      return;
    }

    if (kind === 'reveal') {
      const rank = RARITY[rarity] ? RARITY[rarity].rank : 0;
      if (rank >= 10) {
        [392, 523, 659, 784, 1046].forEach(function (f, i) {
          audioTone(ctx, f, t + i * 0.075, 0.38, 'triangle', 0.055);
        });
        audioTone(ctx, 196, t, 0.7, 'sine', 0.045);
        audioNoise(ctx, t + 0.18, 0.5, 0.025, 'highpass', 5200);
      } else if (rank >= 8) {
        [523, 659, 784, 1046].forEach(function (f, i) {
          audioTone(ctx, f, t + i * 0.07, 0.32, 'triangle', 0.05);
        });
        audioTone(ctx, 262, t, 0.5, 'sine', 0.03);
      } else if (rank >= 6) {
        [523, 659, 784].forEach(function (f, i) {
          audioTone(ctx, f, t + i * 0.06, 0.26, 'sine', 0.045);
        });
      } else if (rank >= 4) {
        audioTone(ctx, 660, t, 0.2, 'sine', 0.04);
        audioTone(ctx, 880, t + 0.08, 0.22, 'sine', 0.035);
      } else {
        audioTone(ctx, 880, t, 0.18, 'sine', 0.03);
      }
      if (rarity === 'PR') {
        [880, 1174, 1568].forEach(function (f, i) {
          audioTone(ctx, f, t + i * 0.05, 0.14, 'triangle', 0.03);
        });
      }
    }
  }

  function playDrawAnimation(results, done, packLabel) {
    if (isDrawing || !results || !results.length) {
      if (done) done();
      return;
    }
    isDrawing = true;
    const overlay = document.getElementById('draw-overlay');
    const stage = document.getElementById('draw-stage');
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const packDelay = reduce ? 0 : 650;
    const flipDelay = reduce ? 0 : 380;
    const step = reduce ? 0 : 70;
    const flipDuration = reduce ? 0 : 720;

    stage.innerHTML = '<div class="pack"><div class="pack-mark">SVE</div><div class="pack-label">' + (packLabel || 'CARD PACK') + '</div></div>';
    overlay.classList.add('show');
    overlay.classList.remove('revealing');
    overlay.setAttribute('aria-hidden', 'false');

    const showCards = function () {
      const hasHigh = results.some(function (r) { return RARITY[r.rarity].rank >= HIGH_RARITY_MIN; });
      stage.innerHTML = (hasHigh ? '<div class="burst"></div>' : '') +
        '<div class="draw-cards">' +
        results.map(function (r, i) {
          const meta = RARITY[r.rarity];
          const high = meta.rank >= HIGH_RARITY_MIN;
          return '<div class="draw-card' + (results.length === 1 ? ' single' : '') + (high ? ' high' : '') + '" data-rarity="' + esc(r.rarity) + '" style="--rarity:' + meta.color + '">' +
            '<div class="flipper" style="--d:' + (i * step) + 'ms">' +
              '<div class="face back">SVE</div>' +
              '<div class="face front">' +
                '<img src="' + esc(r.card.image) + '" data-remote="' + esc(r.card.imageRemote || '') + '" alt="" decoding="async" onload="this.style.opacity=1" onerror="fallbackImage(this)">' +
                '<span class="foil"></span>' +
                '<span class="mini-rarity">' + meta.label + '</span>' +
                '<span class="mini-name">' + esc(r.card.name) + '</span>' +
              '</div>' +
            '</div>' +
          '</div>';
        }).join('') + '</div>';
      const total = flipDelay + (results.length - 1) * step + flipDuration;
      const bestRarity = results.reduce(function (best, r) {
        return RARITY[r.rarity].rank > RARITY[best].rank ? r.rarity : best;
      }, results[0].rarity);
      for (let i = 0; i < results.length; i++) {
        playSfx('flip', null, i * step / 1000 + 0.04);
      }
      playSfx('reveal', bestRarity, flipDelay / 1000 + (results.length - 1) * step / 1000 + 0.32);
      setTimeout(function () {
        overlay.classList.remove('show');
        overlay.setAttribute('aria-hidden', 'true');
        isDrawing = false;
        done();
      }, total);
    };

    setTimeout(function () {
      overlay.classList.add('revealing');
      playSfx('pack');
      setTimeout(showCards, flipDelay);
    }, packDelay);
  }

  function showDetailOnly(item) {
    const reveal = document.getElementById('reveal');
    reveal.innerHTML = cardHTML(item);
    reveal.classList.remove('animate');
    void reveal.offsetWidth;
    reveal.classList.add('animate');
  }

  function showReveal(results) {
    if (!results || !results.length) return;
    lastResults = results;
    showDetailOnly(results[0]);
    renderMulti(results);
  }

  function renderMulti(results) {
    const el = document.getElementById('multi-list');
    if (!results || results.length < 2) {
      el.innerHTML = '';
      return;
    }
    el.innerHTML = '<div class="multi-title">本次抽卡 · 共 ' + results.length + ' 张 · 点击切换查看</div><div class="multi-grid">' +
      results.map(function (r, i) {
        const meta = RARITY[r.rarity];
        return '<button class="mini-card" data-index="' + i + '" data-rarity="' + esc(r.rarity) + '" style="--rarity:' + meta.color + '; --i:' + i + '" title="' + esc(r.card.name) + '">' +
          '<img src="' + esc(r.card.image) + '" data-remote="' + esc(r.card.imageRemote || '') + '" alt="" decoding="async" onload="this.style.opacity=1" onerror="fallbackImage(this)">' +
          '<span>' + esc(r.card.name) + '</span></button>';
      }).join('') + '</div>';
  }

  function renderCollection() {
    const rarityFilter = document.getElementById('collection-rarity').value;
    const craftFilter = document.getElementById('collection-craft').value;
    const ids = Object.keys(state.collection);
    const owned = ids.length;

    let dupeCount = 0;
    let dupeDust = 0;
    ids.forEach(function (id) {
      const card = CARD_MAP.get(id);
      const rec = state.collection[id];
      if (card && rec && rec.count > 1) {
        const extra = rec.count - 1;
        dupeCount += extra;
        dupeDust += extra * RARITY[card.rarity].dust;
      }
    });

    document.getElementById('stat-total').textContent = state.totalDraws;
    document.getElementById('stat-owned').textContent = owned;
    document.getElementById('stat-dust').textContent = state.dust;
    document.getElementById('dupe-summary').textContent = dupeCount
      ? '可分解 ' + dupeCount + ' 张重复卡，预计 +' + dupeDust + ' 以太'
      : '暂无重复卡';
    document.getElementById('collection-summary').textContent = '已收录 ' + owned + ' / ' + CARDS.length + ' 种卡片';
    const percent = CARDS.length ? (owned / CARDS.length * 100) : 0;
    document.getElementById('progress-fill').style.width = percent.toFixed(2) + '%';
    document.getElementById('progress-text').textContent = percent.toFixed(1) + '%';

    const list = ids
      .map(function (id) { return CARD_MAP.get(id); })
      .filter(Boolean)
      .filter(function (c) { return rarityFilter === 'all' || c.rarity === rarityFilter; })
      .filter(function (c) { return craftFilter === 'all' || c.craft === craftFilter; })
      .sort(function (a, b) {
        return RARITY[b.rarity].rank - RARITY[a.rarity].rank || a.name.localeCompare(b.name, 'zh');
      });

    const grid = document.getElementById('collection-grid');
    const pager = document.getElementById('collection-pagination');
    if (!list.length) {
      grid.innerHTML = '<div class="empty">还没有收录卡片，去抽一张吧。</div>';
      pager.innerHTML = '';
      return;
    }

    const totalPages = Math.ceil(list.length / PAGE_SIZE.collection);
    if (pageState.collection > totalPages) pageState.collection = totalPages;
    if (pageState.collection < 1) pageState.collection = 1;
    const start = (pageState.collection - 1) * PAGE_SIZE.collection;
    const items = list.slice(start, start + PAGE_SIZE.collection);

    grid.innerHTML = items.map(function (c) {
      const meta = RARITY[c.rarity];
      const rec = state.collection[c.id];
      const extra = rec.count - 1;
      const dustBtn = extra > 0
        ? '<button class="coll-dust" data-dust="' + esc(c.id) + '" title="分解 ' + extra + ' 张重复卡">分解 +' + (extra * meta.dust) + '</button>'
        : '';
      return '<div class="collection-card" data-id="' + esc(c.id) + '" data-rarity="' + esc(c.rarity) + '" title="' + esc(c.name) + '" style="--rarity:' + meta.color + '">' +
        '<div class="coll-img">' +
          '<span class="coll-fallback">' + esc(c.name) + '</span>' +
          '<img src="' + esc(c.image) + '" data-remote="' + esc(c.imageRemote || '') + '" alt="' + esc(c.name) + '" loading="lazy" decoding="async" onload="this.style.opacity=1" onerror="fallbackImage(this)">' +
        '</div>' +
        '<span class="coll-name">' + esc(c.name) + '</span>' +
        '<span class="coll-rarity">' + meta.label + ' · ' + esc(c.set) + '</span>' +
        '<span class="coll-count">×' + esc(rec.count) + '</span>' +
        dustBtn +
      '</div>';
    }).join('');
    pager.innerHTML = paginationHTML(pageState.collection, totalPages);
  }

  function renderHistory() {
    const filter = document.getElementById('history-rarity').value;
    const records = state.history.filter(function (r) {
      return filter === 'all' || r.rarity === filter;
    });
    const rows = records.slice(0, historyLimit);
    const body = document.getElementById('history-body');
    const sourceLabel = { draw: '抽卡', shop: '兑换', import: '导入' };

    body.innerHTML = rows.map(function (r) {
      const card = CARD_MAP.get(r.id);
      if (!card) return '';
      const meta = RARITY[r.rarity] || RARITY[card.rarity];
      const time = new Date(r.t).toLocaleString('zh-CN', { hour12: false });
      return '<tr>' +
        '<td>' + esc(time) + '</td>' +
        '<td>' + esc(sourceLabel[r.source] || r.source || '—') + '</td>' +
        '<td>' + esc(card.id) + '</td>' +
        '<td>' + esc(card.name) + '</td>' +
        '<td><span class="history-rarity" style="--rarity:' + meta.color + '">' + meta.label + '</span></td>' +
        '<td>' + esc(card.craft) + '</td>' +
        '<td class="seed">' + esc(String(r.seed).slice(-8)) + '</td>' +
        '<td><button class="btn small" data-view="' + esc(r.id) + '|' + esc(r.seed) + '">查看</button></td>' +
      '</tr>';
    }).join('') || '<tr><td colspan="8" class="empty-row">暂无记录</td></tr>';

    document.getElementById('history-more-wrap').style.display = records.length > historyLimit ? '' : 'none';
  }

  function checkAchievements() {
    const unlocked = [];
    ACHIEVEMENTS.forEach(function (a) {
      if (state.achievements[a.id]) return;
      if (a.value(state) >= a.target) {
        state.achievements[a.id] = Date.now();
        state.dust += a.reward;
        state.totalDustEarned += a.reward;
        unlocked.push(a);
      }
    });
    if (unlocked.length) {
      saveState();
      const gain = unlocked.reduce(function (sum, a) { return sum + a.reward; }, 0);
      toast('成就达成：' + unlocked[0].name + (unlocked.length > 1 ? ' 等 ' + unlocked.length + ' 项' : '') + '，+' + gain + ' 以太');
    }
    return unlocked;
  }

  function renderAchievements() {
    const unlockedCount = ACHIEVEMENTS.filter(function (a) { return state.achievements[a.id]; }).length;
    document.getElementById('achievement-summary').textContent =
      '已解锁 ' + unlockedCount + ' / ' + ACHIEVEMENTS.length + ' 项成就';

    document.getElementById('achievement-grid').innerHTML = ACHIEVEMENTS.map(function (a) {
      const unlocked = !!state.achievements[a.id];
      const current = a.value(state);
      const progress = Math.min(100, current / a.target * 100);
      const progressText = a.target === 1
        ? (unlocked ? '已达成' : '未达成')
        : Math.min(current, a.target) + ' / ' + a.target;
      return '<div class="achievement-card' + (unlocked ? ' unlocked' : '') + '">' +
        '<div class="achievement-icon">' + a.icon + '</div>' +
        '<div class="achievement-body">' +
          '<div class="achievement-name">' + esc(a.name) + '</div>' +
          '<div class="achievement-desc">' + esc(a.desc) + '</div>' +
          '<div class="achievement-progress"><div style="width:' + progress.toFixed(1) + '%"></div></div>' +
          '<div class="achievement-meta">' + progressText + '</div>' +
        '</div>' +
        '<div class="achievement-reward">+' + a.reward + '</div>' +
      '</div>';
    }).join('');
  }

  function disassemble(cardId) {
    const card = CARD_MAP.get(cardId);
    const rec = state.collection[cardId];
    if (!card || !rec || rec.count <= 1) return;
    const extra = rec.count - 1;
    const gain = extra * RARITY[card.rarity].dust;
    rec.count = 1;
    state.dust += gain;
    state.totalDustEarned += gain;
    state.disassembled += extra;
    saveState();
    const unlocked = checkAchievements();
    renderAll();
    if (!unlocked.length) toast('分解 ' + extra + ' 张重复卡，获得 ' + gain + ' 以太');
  }

  function disassembleAll() {
    let count = 0;
    let gain = 0;
    Object.keys(state.collection).forEach(function (id) {
      const card = CARD_MAP.get(id);
      const rec = state.collection[id];
      if (card && rec && rec.count > 1) {
        const extra = rec.count - 1;
        count += extra;
        gain += extra * RARITY[card.rarity].dust;
        rec.count = 1;
      }
    });
    if (!count) {
      toast('没有可分解的重复卡');
      return;
    }
    state.dust += gain;
    state.totalDustEarned += gain;
    state.disassembled += count;
    saveState();
    const unlocked = checkAchievements();
    renderAll();
    if (!unlocked.length) toast('分解 ' + count + ' 张重复卡，获得 ' + gain + ' 以太');
  }

  function redeemCard(rarity) {
    const candidates = CARDS.filter(function (c) { return c.rarity === rarity; });
    if (!candidates.length) {
      toast('暂无可兑换卡片');
      return null;
    }
    const seed = hashSeed('redeem:' + rarity + ':' + state.dust + ':' + state.totalDraws);
    const rng = mulberry32(seed);
    const card = weightedPick(candidates, function () { return 1; }, rng);
    addToCollection(card, seed);
    state.history.unshift({ t: Date.now(), id: card.id, rarity: rarity, seed: seed, source: 'shop' });
    if (state.history.length > 5000) state.history.length = 5000;
    checkAchievements();
    return { card: card, seed: seed, rarity: rarity };
  }

  function redeem(itemId) {
    if (isDrawing) return;
    const item = SHOP_ITEMS.find(function (i) { return i.id === itemId; });
    if (!item) return;
    if (state.dust < item.cost) {
      toast('以太不足');
      return;
    }
    state.dust -= item.cost;
    saveState();
    renderAll();
    const finish = function (results) {
      saveState();
      renderAll();
      if (results) showReveal(results);
      toast('兑换成功');
    };
    if (item.action === 'draw1') {
      const results = drawMany(1);
      playDrawAnimation(results, function () { finish(results); });
    } else if (item.action === 'draw10') {
      const results = drawMany(10);
      playDrawAnimation(results, function () { finish(results); });
    } else if (item.action === 'card') {
      const redeemed = redeemCard(item.rarity);
      if (redeemed) {
        playDrawAnimation([redeemed], function () { finish([redeemed]); }, 'REDEEMED');
      } else {
        finish(null);
      }
    }
  }

  function renderShop() {
    const grid = document.getElementById('shop-grid');
    document.getElementById('stat-dust').textContent = state.dust;

    grid.innerHTML = SHOP_ITEMS.map(function (item) {
      const can = state.dust >= item.cost;
      return '<div class="shop-card' + (can ? '' : ' locked') + '">' +
        '<div class="shop-icon">' + item.icon + '</div>' +
        '<div class="shop-name">' + item.name + '</div>' +
        '<div class="shop-desc">' + item.desc + '</div>' +
        '<button class="btn small" data-redeem="' + item.id + '"' + (can ? '' : ' disabled') + '>' + item.cost + ' 以太</button>' +
      '</div>';
    }).join('');
  }

  function fillSelects() {
    const crafts = Array.from(new Set(CARDS.map(function (c) { return c.craft; }))).sort();
    const sets = Array.from(new Set(CARDS.map(function (c) { return c.set; }))).sort();

    const craftFilter = document.getElementById('craft-filter');
    const collectionCraft = document.getElementById('collection-craft');
    crafts.forEach(function (c) {
      craftFilter.add(new Option(c, c));
      collectionCraft.add(new Option(c, c));
    });

    const setFilter = document.getElementById('set-filter');
    sets.forEach(function (s) { setFilter.add(new Option(s, s)); });

    const raritySelect = document.getElementById('collection-rarity');
    const historyRarity = document.getElementById('history-rarity');
    RARITY_ORDER.forEach(function (code) {
      const optionText = code + ' · ' + RARITY[code].label;
      raritySelect.add(new Option(optionText, code));
      historyRarity.add(new Option(optionText, code));
    });
  }

  function toast(message) {
    const el = document.getElementById('toast');
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2200);
  }

  function setView(name) {
    activeView = name;
    document.querySelectorAll('.view-tab').forEach(function (tab) {
      tab.classList.toggle('active', tab.getAttribute('data-view') === name);
    });
    document.querySelectorAll('.view-panel').forEach(function (panel) {
      panel.classList.toggle('hidden', panel.getAttribute('data-view') !== name);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderAll() {
    document.getElementById('sound-toggle').textContent = '音效：' + (state.soundEnabled ? '开' : '关');
    rebuildPool();
    renderCollection();
    renderShop();
    renderHistory();
    renderAchievements();
  }

  function bindEvents() {
    document.getElementById('view-nav').addEventListener('click', function (e) {
      const btn = e.target.closest('.view-tab');
      if (btn) setView(btn.getAttribute('data-view'));
    });

    document.getElementById('draw-one').addEventListener('click', function () {
      if (isDrawing) return;
      const results = drawMany(1);
      if (results.length) playDrawAnimation(results, function () { renderAll(); showReveal(results); });
    });

    document.getElementById('draw-ten').addEventListener('click', function () {
      if (isDrawing) return;
      const results = drawMany(10);
      if (results.length) playDrawAnimation(results, function () { renderAll(); showReveal(results); });
    });

    document.getElementById('craft-filter').addEventListener('change', rebuildPool);
    document.getElementById('set-filter').addEventListener('change', rebuildPool);
    document.getElementById('collection-rarity').addEventListener('change', function () {
      pageState.collection = 1;
      renderCollection();
    });
    document.getElementById('collection-craft').addEventListener('change', function () {
      pageState.collection = 1;
      renderCollection();
    });

    document.getElementById('collection-grid').addEventListener('click', function (e) {
      const btn = e.target.closest('[data-dust]');
      if (btn) disassemble(btn.getAttribute('data-dust'));
    });

    document.getElementById('dust-all').addEventListener('click', disassembleAll);

    document.getElementById('shop-grid').addEventListener('click', function (e) {
      const btn = e.target.closest('[data-redeem]');
      if (btn && !btn.disabled) redeem(btn.getAttribute('data-redeem'));
    });

    document.getElementById('history-rarity').addEventListener('change', function () {
      historyLimit = 100;
      renderHistory();
    });

    document.getElementById('history-more').addEventListener('click', function () {
      historyLimit += 100;
      renderHistory();
    });

    document.getElementById('history-clear').addEventListener('click', function () {
      if (!confirm('确定要清空所有抽卡记录吗？图鉴和以太不会受影响。')) return;
      state.history = [];
      saveState();
      renderHistory();
      toast('抽卡记录已清空');
    });

    document.getElementById('history-body').addEventListener('click', function (e) {
      const btn = e.target.closest('[data-view]');
      if (!btn) return;
      const parts = btn.getAttribute('data-view').split('|');
      const card = CARD_MAP.get(parts[0]);
      if (!card) return;
      setView('draw');
      showDetailOnly({ card: card, seed: Number(parts[1]), rarity: card.rarity });
      document.getElementById('reveal').scrollIntoView({ behavior: 'smooth', block: 'center' });
    });

    document.getElementById('sound-toggle').addEventListener('click', function () {
      state.soundEnabled = !state.soundEnabled;
      saveState();
      renderAll();
      if (state.soundEnabled) playSfx('reveal', 'SR');
    });

    document.getElementById('reset-btn').addEventListener('click', function () {
      if (!confirm('确定要清除所有本地抽卡记录和图鉴吗？此操作不可撤销。')) return;
      state = initialState();
      saveState();
      renderAll();
      document.getElementById('reveal').innerHTML = '<div class="reveal-placeholder"><span class="reveal-sigil"></span><div class="reveal-title">等待开包</div><div class="reveal-hint">点击上方的「单抽」或「十连抽」开始</div></div>';
      document.getElementById('multi-list').innerHTML = '';
      pageState.collection = 1;
      lastResults = [];
      toast('进度已重置');
    });

    document.getElementById('multi-list').addEventListener('click', function (e) {
      const btn = e.target.closest('[data-index]');
      if (!btn) return;
      const item = lastResults[Number(btn.getAttribute('data-index'))];
      if (item) showDetailOnly(item);
    });

    const pagers = [
      { id: 'collection-pagination', key: 'collection', render: renderCollection }
    ];
    pagers.forEach(function (pager) {
      document.getElementById(pager.id).addEventListener('click', function (e) {
        const btn = e.target.closest('[data-page]');
        if (!btn || btn.disabled) return;
        pageState[pager.key] = Number(btn.getAttribute('data-page'));
        pager.render();
      });
    });

  }

  function init() {
    state = loadState();
    fillSelects();
    bindEvents();
    checkAchievements();
    renderAll();

    document.getElementById('brand-sub').textContent = '';

  }

  init();
})();
