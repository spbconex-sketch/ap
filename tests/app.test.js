// End-to-end tests: the real app files are loaded in jsdom (no mocks of app code).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM, ResourceLoader } = require('jsdom');
const fs = require('fs'), path = require('path'), nodeCrypto = require('crypto');
const SRC = path.join(__dirname, '..', 'src'), HTML = fs.readFileSync(path.join(SRC, 'index.html'), 'utf8');
const sleep = ms => new Promise(r => setTimeout(r, ms));
class Loader extends ResourceLoader { fetch(url) { return Promise.resolve(fs.readFileSync(path.join(SRC, new URL(url).pathname))); } }
const GEMINI = { candidates: [{ content: { parts: [{ text: '```json\n{"reply":"انجام شد","actions":[{"type":"task","title":"تست هوش مصنوعی","due":"2026-12-10"},{"type":"finance","kind":"in","amount":2500000,"desc":"پیش‌پرداخت","project":""}]}\n```' }] } }] };

async function boot({ seed, subtle = true } = {}) {
  const calls = [];
  const dom = new JSDOM(HTML, { url: 'https://app.test/', runScripts: 'dangerously', resources: new Loader(), pretendToBeVisual: true, beforeParse(w) {
    Object.defineProperty(w, 'crypto', { value: subtle ? nodeCrypto.webcrypto : { getRandomValues: a => nodeCrypto.webcrypto.getRandomValues(a) } });
    w.TextEncoder = TextEncoder; w.matchMedia = () => ({ matches: false }); w.scrollTo = () => {}; w.Element.prototype.scrollIntoView = () => {};
    w.confirm = () => true; w.prompt = () => 'NewPass999';
    Object.defineProperty(w.navigator, 'clipboard', { value: { writeText: async () => {} } });
    w.fetch = async (u, o) => { calls.push([u, o && o.body]); return { ok: true, json: async () => GEMINI }; };
    if (seed) seed(w);
  } });
  await new Promise(r => dom.window.addEventListener('load', r));
  const w = dom.window, $ = i => w.document.getElementById(i);
  const click = async (id, ms = 700) => { $(id).click(); await sleep(ms); };
  return { w, $, calls, ev: s => w.eval(s), click };
}
async function setupAdmin(a, user = 'admin', pass = 'Test12345') {
  a.$('pw').value = 'Banagar4827'; await a.click('go', 100);
  a.$('un').value = user; a.$('pw').value = pass; a.$('pw2').value = pass; await a.click('go', 700);
}
async function login(a, user, pass) { a.ev('lockUI()'); a.$('un').value = user; a.$('pw').value = pass; await a.click('go', 700); }

test('static: manifest, service worker files, CSP and scripts are consistent', () => {
  const man = JSON.parse(fs.readFileSync(path.join(SRC, 'manifest.json'), 'utf8'));
  man.icons.forEach(i => assert.ok(fs.existsSync(path.join(SRC, i.src)), 'icon ' + i.src));
  const sw = fs.readFileSync(path.join(SRC, 'sw.js'), 'utf8');
  JSON.parse(sw.match(/FILES=(\[.*?\]);/)[1]).filter(f => f !== './').forEach(f => assert.ok(fs.existsSync(path.join(SRC, f)), 'sw file ' + f));
  assert.match(HTML, /Content-Security-Policy/);
  assert.ok(!/<script[^>]+src="https?:/.test(HTML), 'no external scripts');
  [...HTML.matchAll(/<script src="([^"]+)"/g)].forEach(m => assert.ok(fs.existsSync(path.join(SRC, m[1])), m[1]));
});

test('auth: temp password -> admin setup -> wrong/right login, lockout message', async () => {
  const a = await boot();
  assert.ok(!a.$('lock').hidden && a.$('un').hidden);
  a.$('pw').value = 'wrong'; await a.click('go', 100); assert.match(a.$('err').textContent, /نادرست/);
  await setupAdmin(a);
  assert.ok(!a.$('app').hidden && a.$('lock').hidden, a.$('err').textContent);
  assert.equal(a.ev('US[0].u'), 'admin');
  const stored = a.ev('localStorage.getItem("bn3_users")'); assert.ok(!stored.includes('Test12345'));
  await login(a, 'nobody', 'x'); assert.match(a.$('err').textContent, /ثبت نشده/);
  await login(a, 'admin', 'bad'); assert.match(a.$('err').textContent, /نادرست/);
  await login(a, 'admin', 'Test12345'); assert.ok(!a.$('app').hidden);
});

test('jalali: conversion matches Intl for 2000-2040 and round-trips', async () => {
  const a = await boot(); const fmt = new Intl.DateTimeFormat('en-u-ca-persian', { day: 'numeric', month: 'numeric' });
  let bad = 0;
  for (let d = new Date(2000, 0, 1); d < new Date(2040, 0, 1); d.setDate(d.getDate() + 1)) {
    const p = Object.fromEntries(fmt.formatToParts(d).map(x => [x.type, x.value])), j = a.ev(`g2j(${d.getFullYear()},${d.getMonth() + 1},${d.getDate()})`), g = a.ev(`j2g(${j[0]},${j[1]},${j[2]})`);
    if (+p.month !== j[1] || +p.day !== j[2] || g[0] !== d.getFullYear() || g[1] !== d.getMonth() + 1 || g[2] !== d.getDate()) bad++;
  }
  assert.equal(bad, 0);
  assert.equal(a.ev('g2j(2026,12,3)').join(), '1405,9,12'); assert.equal(a.ev('jdim(1403,12)'), 30); assert.equal(a.ev('jdim(1404,12)'), 29);
});

test('tasks, projects, calendar and date picker', async () => {
  const a = await boot(); await setupAdmin(a);
  a.ev("go('tasks')"); a.ev("pick('td')"); assert.ok(!a.$('pk').hidden);
  [...a.$('pk').querySelectorAll('.cg button')].find(b => b.textContent === '۱۵').click();
  assert.ok(a.$('td').dataset.iso && a.$('pk').hidden);
  a.$('tt').value = 'پیگیری قرارداد'; a.ev('addT()'); assert.equal(a.ev('D.t[0].t'), 'پیگیری قرارداد'); assert.match(a.$('tl').textContent, /آذر|دی/);
  a.ev("go('projects')"); a.$('jn').value = 'برج نیک'; a.$('jc').value = 'شرکت الف'; a.$('jv').value = '150000000'; a.ev("setD('jb','2027-03-01')"); a.ev('addP()');
  assert.equal(a.ev('D.p[0].v'), 150000000); assert.match(a.$('pl').textContent, /شرکت الف[\s\S]*اسفند/);
  a.ev('pp(0,100)'); assert.equal(a.ev('D.p[0].s'), 'فعال'); a.ev('D.s.a3=1;pp(0,100)'); assert.equal(a.ev('D.p[0].s'), 'تکمیل‌شده');
  a.ev("go('cal')"); assert.ok(a.$('cg').querySelectorAll('.cg button').length >= 29);
  a.ev(`cms('${a.ev('D.t[0].d')}')`); assert.match(a.$('cd').textContent, /پیگیری قرارداد/);
});

test('assistant: local NLU intents', async () => {
  const a = await boot(); await setupAdmin(a); const N = t => a.ev(`nlu(${JSON.stringify(t)})`).actions[0] || {};
  const cases = [
    ['اقدام جدید تماس با رامپکو فردا', x => x.type === 'task' && x.title.includes('رامپکو') && x.due.length === 10],
    ['هزینه ۵ میلیون تومان خرید لوازم', x => x.type === 'finance' && x.kind === 'out' && x.amount === 5e6 && x.desc.includes('خرید لوازم')],
    ['دریافت 2.5 میلیون تومان پیش پرداخت', x => x.kind === 'in' && x.amount === 2.5e6],
    ['پنج میلیون تومان پرداخت اجاره', x => x.amount === 5e6],
    ['مخاطب جدید علی رضایی ۰۹۱۲۱۲۳۴۵۶۷', x => x.type === 'contact' && x.phone === '09121234567' && x.name.includes('علی رضایی')],
    ['پروژه جدید برج آسمان', x => x.type === 'project' && x.name === 'برج آسمان'],
    ['برو به تقویم', x => x.type === 'go' && x.page === 'cal'],
    ['اقدام جدید جلسه ۱۵ دی', x => x.type === 'task' && x.due.length === 10],
    ['پیشرفت پروژه برج نیک ۵۰ درصد', x => x.type === 'progress' && x.value === 50 && x.project.includes('برج نیک')],
    ['تماس با رامپکو انجام شد', x => x.type === 'done' && x.title.includes('رامپکو')]
  ];
  for (const [t, f] of cases) assert.ok(f(N(t)), t + ' -> ' + JSON.stringify(N(t)));
  assert.match(a.ev('nlu("خلاصه وضعیت")').reply, /اقدام باز/);
});

test('assistant: send(), done/progress actions and LLM path (mocked Gemini)', async () => {
  const a = await boot(); await setupAdmin(a);
  a.$('ci').value = 'اقدام جدید ارسال کاتالوگ پس فردا'; await a.ev('send()'); assert.match(a.$('chat').textContent, /✓ اقدام ثبت شد/);
  a.ev('send("ارسال کاتالوگ انجام شد")'); await sleep(30); assert.equal(a.ev('D.t[0].x'), 1);
  a.ev("D.p.unshift({n:'برج نیک',s:'فعال',p:0});"); await a.ev('send("پیشرفت پروژه برج نیک ۴۰ درصد")'); assert.equal(a.ev('D.p[0].p'), 40);
  a.ev("S('bn3_ai',{p:'gemini',key:'KEY123',m:''})"); await a.ev("send('یک کار برای هفته بعد')"); await sleep(30);
  assert.ok(a.calls.length === 1 && a.calls[0][0].includes('generativelanguage'));
  assert.ok(JSON.parse(a.calls[0][1]).systemInstruction.parts[0].text.includes('وضعیت فعلی'));
  assert.equal(a.ev('D.t[0].t'), 'تست هوش مصنوعی'); assert.equal(a.ev('D.f[0].a'), 2500000);
});

test('letters, automation, finance and calculators', async () => {
  const a = await boot(); await setupAdmin(a);
  a.ev("go('letters')"); a.$('lc').value = 'شرکت نمونه'; a.ev('team()'); const n = a.ev('D.t.length'); a.ev('issue()');
  assert.match(a.ev('D.l[0].no'), /ش\.ب\/۱۴۰۵\/۰۰۱/); assert.equal(a.ev('D.t.length'), n + 1); assert.match(a.$('pp').textContent, /شرکت نمونه/);
  a.$('c1').value = 6; a.$('c2').value = 2.5; a.$('c3').value = 0.2; a.$('c4').value = 4; a.ev('calc1()'); assert.match(a.$('r1').textContent, /۱۲[\s\S]*۲۸/);
  a.$('p1').value = 100; a.$('p3').value = 6; a.ev('calc2()'); assert.match(a.$('r2').textContent, /۱۸/);
  a.ev("D.f.unshift({k:'in',a:1000,n:'x',p:'',d:''});render()"); assert.ok(a.$('fl').children.length >= 1);
});

test('users and roles: colleague sees only allowed pages and cannot bypass via assistant', async () => {
  const a = await boot(); await setupAdmin(a); a.ev("go('settings')");
  assert.ok(!a.$('um').hidden);
  a.$('nu').value = 'ali'; a.$('nn').value = 'علی رضایی'; a.$('np').value = 'Ali12345!';
  [...a.$('pcs').querySelectorAll('input')].filter(i => ['contacts', 'letters', 'tasks'].includes(i.value)).forEach(i => (i.checked = true));
  await a.ev('addU()'); await sleep(500); assert.equal(a.ev('US.length'), 2);
  await login(a, 'ali', 'Ali12345!'); assert.ok(!a.$('app').hidden);
  assert.equal([...a.w.document.querySelectorAll('nav button')].filter(b => !b.hidden).map(b => b.dataset.p).sort().join(), 'contacts,home,letters,settings,tasks');
  a.ev("go('fin')"); assert.ok(!a.$('fin').classList.contains('on')); assert.ok(a.$('um').hidden);
  assert.match(a.ev('run({type:"finance",kind:"out",amount:5})'), /⛔/); assert.match(a.ev('run({type:"task",title:"x"})'), /✓/);
  await a.ev('(async()=>{$("po").value="Ali12345!";$("pn").value="NewPass999";await cp()})()'); await sleep(500);
  await login(a, 'ali', 'NewPass999'); assert.ok(!a.$('app').hidden);
});

test('backup: export shape and import validation', async () => {
  const a = await boot(); await setupAdmin(a);
  a.ev("D.t.unshift({t:'نمونه',o:'',d:'',p:'',x:0})"); const snap = JSON.stringify(a.ev('D')); a.ev("D.t.length=0");
  const f = new a.w.File([snap], 'b.json'); a.ev('imp')(f); await sleep(100); assert.equal(a.ev('D.t[0].t'), 'نمونه');
  a.ev('imp')(new a.w.File(['{"bad":1}'], 'x.json')); await sleep(100); assert.equal(a.ev('D.t[0].t'), 'نمونه');
});

test('migration: legacy v2 password becomes admin; works without crypto.subtle', async () => {
  const salt = nodeCrypto.randomBytes(16), h = nodeCrypto.pbkdf2Sync('OldPass1234', salt, 150000, 32, 'sha256').toString('base64');
  const a = await boot({ seed: w => w.localStorage.setItem('bn2_auth', JSON.stringify({ salt: salt.toString('base64'), h })) });
  assert.ok(!a.$('un').hidden && a.$('pw2').hidden); a.$('un').value = 'admin'; a.$('pw').value = 'OldPass1234'; await a.click('go'); assert.ok(!a.$('app').hidden, a.$('err').textContent);
  const b = await boot({ subtle: false }); await setupAdmin(b, 'boss', 'Fallback123'); await sleep(1200); assert.ok(!b.$('app').hidden, b.$('err').textContent);
  await login(b, 'boss', 'Fallback123'); await sleep(1200); assert.ok(!b.$('app').hidden);
});
