/*
 * 项目校验脚本：静态结构检查 + 运行时注入测试。
 * 运行：node tools/verify.js
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.dirname(__dirname);
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

const APP = read('app.js');
const DATA = read('data.js');
const HTML = read('index.html');

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok, detail: detail || '' });
}

/* ---------- 1. 静态检查 ---------- */
try {
  new vm.Script(APP);
  check('app.js 语法', true);
} catch (e) {
  check('app.js 语法', false, e.message);
}

const jsIds = new Set(Array.from(APP.matchAll(/getElementById\('([^']+)'\)/g)).map((m) => m[1]));
const htmlIds = new Set(Array.from(HTML.matchAll(/id="([^"]+)"/g)).map((m) => m[1]));
const missing = Array.from(jsIds).filter((id) => !htmlIds.has(id));
check('DOM 引用完整', missing.length === 0, missing.join(', '));

/* ---------- 2. 运行时环境 ---------- */
function makeElement(id) {
  const o = {
    id,
    value: 'all',
    textContent: '',
    innerHTML: '',
    disabled: false,
    style: {},
    cls: [],
    classList: {
      add(c) { if (!o.cls.includes(c)) o.cls.push(c); },
      remove(c) { o.cls = o.cls.filter((x) => x !== c); },
      toggle(c, v) { v ? o.classList.add(c) : o.classList.remove(c); },
      contains(c) { return o.cls.includes(c); }
    },
    add() {},
    getAttribute() { return null; },
    setAttribute() {},
    scrollIntoView() {},
    addEventListener(t, f) { (o._h || (o._h = {}))[t] = f; },
    closest() { return null; }
  };
  return o;
}

function runApp(stateObj) {
  const els = {};
  const get = (id) => els[id] || (els[id] = makeElement(id));
  const store = {};
  if (stateObj) store['sve-gacha-state-v1'] = JSON.stringify(stateObj);

  const sandbox = {
    console,
    setTimeout,
    clearTimeout,
    Math,
    Date,
    JSON,
    Option: function (t, v) { return { text: t, value: v }; },
    localStorage: {
      getItem: (k) => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = v; },
      removeItem: (k) => { delete store[k]; }
    },
    document: {
      getElementById: get,
      querySelectorAll: (sel) => {
        if (sel === '.view-tab' || sel === '.view-panel') return ['draw', 'collection', 'achievements', 'shop', 'history'].map((v) => makeElement(v));
        return [];
      },
      createElement: () => makeElement('tmp'),
      body: { appendChild() {}, removeChild() {} }
    }
  };
  sandbox.window = sandbox;
  sandbox.window.matchMedia = () => ({ matches: true });
  sandbox.window.scrollTo = () => {};
  vm.createContext(sandbox);
  vm.runInContext(DATA, sandbox);
  vm.runInContext(APP, sandbox);
  return { els, get, store };
}

/* ---------- 3. 存储型 XSS 注入测试 ---------- */
const evilSource = '<img src=x onerror=alert(1)>';
const evilSeed = '1<img src=y onerror=alert(2)>';
const poisoned = {
  version: 2, totalDraws: 1, dust: 0, totalDustEarned: 0, disassembled: 0,
  soundEnabled: false, collection: {}, achievements: {},
  history: [{ t: Date.now(), id: 'BP22-001', rarity: 'LG', seed: evilSeed, source: evilSource }]
};
const xssRun = runApp(poisoned);
const historyHTML = xssRun.get('history-body').innerHTML;
check('记录页 source 转义', !historyHTML.includes(evilSource), historyHTML.includes(evilSource) ? 'source 原样进入 innerHTML' : '');
check('记录页 seed 转义', !historyHTML.includes(evilSeed), historyHTML.includes(evilSeed) ? 'seed 原样进入 innerHTML' : '');

const evilCount = '<img src=z onerror=alert(3)>';
const poisonedCount = {
  version: 2, totalDraws: 1, dust: 0, totalDustEarned: 0, disassembled: 0,
  soundEnabled: false,
  collection: { 'BP22-001': { count: evilCount, firstSeed: 1, last: 1 } },
  history: [], achievements: {}
};
const countRun = runApp(poisonedCount);
const collectionHTML = countRun.get('collection-grid').innerHTML;
check('图鉴页 count 转义', !collectionHTML.includes(evilCount), collectionHTML.includes(evilCount) ? 'count 原样进入 innerHTML' : '');

/* ---------- 4. 存档数值边界测试 ---------- */
const weird = {
  version: 2, totalDraws: 'abc', dust: -999, totalDustEarned: -5, disassembled: -3,
  soundEnabled: true,
  collection: { 'BP22-001': { count: -5, firstSeed: 1, last: 1 } },
  history: [], achievements: {}
};
const weirdRun = runApp(weird);
const dustText = weirdRun.get('stat-dust').textContent;
const totalText = weirdRun.get('stat-total').textContent;
check('存档 dust 非负', Number(dustText) >= 0, 'stat-dust=' + dustText);
check('存档 totalDraws 有效', Number.isFinite(Number(totalText)), 'stat-total=' + totalText);

/* ---------- 5. 功能回归：抽卡 / 分解 / 兑换 ---------- */
(async function () {
  const run = runApp(null);
  const get = run.get;

  // 单抽：触发按钮，等待动画
  get('draw-one')._h.click({ target: { closest: () => null } });
  await new Promise((r) => setTimeout(r, 30));
  const revealHTML = get('reveal').innerHTML;
  check('单抽出卡', revealHTML.includes('card-info'), revealHTML.includes('card-info') ? '' : 'reveal 无卡片');

  const saved = JSON.parse(run.store['sve-gacha-state-v1']);
  check('抽卡写入存档', saved.totalDraws === 1 && Object.keys(saved.collection).length === 1,
    'draws=' + saved.totalDraws + ' collection=' + Object.keys(saved.collection).length);

  // 十连
  get('draw-ten')._h.click({ target: { closest: () => null } });
  await new Promise((r) => setTimeout(r, 30));
  const saved2 = JSON.parse(run.store['sve-gacha-state-v1']);
  check('十连累计', saved2.totalDraws === 11, 'draws=' + saved2.totalDraws);

  // 制造重复卡后分解：直接构造带 count>1 的存档重新载入
  const cardId = Object.keys(saved2.collection)[0];
  const dupState = {
    version: 2, totalDraws: 11, dust: 0, totalDustEarned: 0, disassembled: 0,
    soundEnabled: false,
    collection: { [cardId]: { count: 3, firstSeed: 1, last: 1 } },
    history: [], achievements: {}
  };
  const dupRun = runApp(dupState);
  dupRun.get('dust-all')._h.click();
  const afterDust = JSON.parse(dupRun.store['sve-gacha-state-v1']);
  check('分解增加以太', afterDust.dust > 0 && afterDust.collection[cardId].count === 1,
    'dust=' + afterDust.dust + ' count=' + afterDust.collection[cardId].count);

  report();
})();

function report() {
  console.log('\n=== 项目校验结果 ===');
  results.forEach((r) => {
    console.log((r.ok ? '[PASS] ' : '[FAIL] ') + r.name + (r.detail ? ' — ' + r.detail : ''));
  });
  const failed = results.filter((r) => !r.ok).length;
  console.log('\n通过 ' + (results.length - failed) + '/' + results.length);
  process.exitCode = failed ? 1 : 0;
}
