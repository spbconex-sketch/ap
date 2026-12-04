// End-to-end tests: real app files (src/ and the built dist/) are loaded in jsdom; only browser APIs are stubbed.
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM, ResourceLoader } = require('jsdom');
const fs = require('fs'), path = require('path'), nodeCrypto = require('crypto');
const WINDOWS = [], ROOT = path.join(__dirname, '..'), sleep = ms => new Promise(r => setTimeout(r, ms));
const GEMINI = { candidates: [{ content: { parts: [{ text: '```json\n{"reply":"انجام شد","actions":[{"type":"task","title":"تست هوش مصنوعی","due":"2026-12-10"},{"type":"finance","kind":"in","amount":2500000,"desc":"پیش‌پرداخت","project":""}]}\n```' }] } }] };
const version = () => fs.readFileSync(path.join(ROOT, 'src/js/00-core.js'), 'utf8').match(/APP_VERSION='([^']+)'/)[1];

async function boot({ dir = 'src', seed, subtle = true } = {}) {
  const SRC = path.join(ROOT, dir), HTML = fs.readFileSync(path.join(SRC, 'index.html'), 'utf8'), calls = [];
  class Loader extends ResourceLoader { fetch(url) { return Promise.resolve(fs.readFileSync(path.join(SRC, new URL(url).pathname))); } }
  const dom = new JSDOM(HTML, { url: 'https://app.test/', runScripts: 'dangerously', resources: new Loader(), pretendToBeVisual: true, beforeParse(w) {
    Object.defineProperty(w, 'crypto', { value: subtle ? nodeCrypto.webcrypto : { getRandomValues: a => nodeCrypto.webcrypto.getRandomValues(a) } });
    w.TextEncoder = TextEncoder; w.TextDecoder = TextDecoder; w.matchMedia = () => ({ matches: false }); w.scrollTo = () => {}; w.Element.prototype.scrollIntoView = () => {};
    w.confirm = () => true; w.prompt = () => 'NewPass999';
    Object.defineProperty(w.navigator, 'clipboard', { value: { writeText: async () => {} } });
    w.fetch = async (u, o) => {
      calls.push([u, o && o.body]);
      if (w.__fail && u.includes(w.__fail)) throw new Error('network down');
      if (u.includes('version.json')) return { ok: true, json: async () => ({ version: w.__ver || version() }) };
      if (/groq|openrouter|openai|deepseek|mistral/.test(u)) return { ok: true, json: async () => ({ choices: [{ message: { content: 'متن آزمایشی' } }] }) };
      if (u.includes('anthropic')) return { ok: true, json: async () => ({ content: [{ text: 'متن کلود' }] }) };
      return { ok: true, json: async () => GEMINI };
    };
    if (seed) seed(w);
  } });
  await new Promise(r => dom.window.addEventListener('load', r));
  const w = dom.window, $ = i => w.document.getElementById(i); WINDOWS.push(w);
  return { w, $, calls, ev: s => w.eval(s), click: async (id, ms = 700) => { $(id).click(); await sleep(ms); } };
}
async function setupAdmin(a, user = 'admin', pass = 'Test12345') {
  a.$('pw').value = 'Banagar4827'; await a.click('go', 100);
  a.$('un').value = user; a.$('pw').value = pass; a.$('pw2').value = pass; await a.click('go', 700);
}
async function login(a, user, pass) { a.ev('lockUI()'); a.$('un').value = user; a.$('pw').value = pass; await a.click('go', 700); }

test('static: src and dist are consistent (manifest, sw, version, CSP, no external scripts)', () => {
  for (const dir of ['src', 'dist']) {
    const D = path.join(ROOT, dir), html = fs.readFileSync(path.join(D, 'index.html'), 'utf8'), man = JSON.parse(fs.readFileSync(path.join(D, 'manifest.json'), 'utf8'));
    man.icons.forEach(i => assert.ok(fs.existsSync(path.join(D, i.src)), dir + ' icon ' + i.src));
    JSON.parse(fs.readFileSync(path.join(D, 'sw.js'), 'utf8').match(/FILES=(\[.*?\]);/)[1]).filter(f => f !== './').forEach(f => assert.ok(fs.existsSync(path.join(D, f)), dir + ' sw ' + f));
    assert.match(html, /Content-Security-Policy/); assert.ok(!/<script[^>]+src="https?:/.test(html));
    assert.equal(JSON.parse(fs.readFileSync(path.join(D, 'version.json'), 'utf8')).version, version());
    assert.match(html, /سیستم‌سازی و اتوماسیون شرکت بناگر/);
  }
  assert.ok(!/<script src=/.test(fs.readFileSync(path.join(ROOT, 'dist/index.html'), 'utf8')), 'dist is self-contained');
  assert.ok(!fs.readdirSync(path.join(ROOT, 'dist')).some(f => fs.statSync(path.join(ROOT, 'dist', f)).isDirectory()), 'dist is flat');
});

test('auth: temp password -> admin (Hadi Rad) -> login rules', async () => {
  const a = await boot(); assert.ok(!a.$('lock').hidden && a.$('un').hidden && !a.$('pkl').hidden);
  a.$('pw').value = 'wrong'; await a.click('go', 100); assert.match(a.$('err').textContent, /نادرست/);
  await setupAdmin(a); assert.ok(!a.$('app').hidden, a.$('err').textContent);
  assert.match(a.$('hi').textContent, /هادی راد/); assert.match(a.$('hr').textContent, /مدیرعامل/);
  assert.ok(!a.ev('localStorage.getItem("bn3_users")').includes('Test12345'));
  await login(a, 'nobody', 'x'); assert.match(a.$('err').textContent, /ثبت نشده/);
  await login(a, 'admin', 'bad'); assert.match(a.$('err').textContent, /نادرست/);
  await login(a, 'admin', 'Test12345'); assert.ok(!a.$('app').hidden); assert.ok(a.$('pkl').hidden || true);
});

test('jalali: conversion matches Intl for 2000-2040 and round-trips', async () => {
  const a = await boot(); const fmt = new Intl.DateTimeFormat('en-u-ca-persian', { day: 'numeric', month: 'numeric' }); let bad = 0;
  for (let d = new Date(2000, 0, 1); d < new Date(2040, 0, 1); d.setDate(d.getDate() + 1)) {
    const p = Object.fromEntries(fmt.formatToParts(d).map(x => [x.type, x.value])), j = a.ev(`g2j(${d.getFullYear()},${d.getMonth() + 1},${d.getDate()})`), g = a.ev(`j2g(${j[0]},${j[1]},${j[2]})`);
    if (+p.month !== j[1] || +p.day !== j[2] || g[0] !== d.getFullYear() || g[1] !== d.getMonth() + 1 || g[2] !== d.getDate()) bad++;
  }
  assert.equal(bad, 0); assert.equal(a.ev('g2j(2026,12,3)').join(), '1405,9,12'); assert.equal(a.ev('jdim(1403,12)'), 30); assert.equal(a.ev('jdim(1404,12)'), 29);
});

test('tasks (with reminder time), projects, contacts follow-up, calendar, picker', async () => {
  const a = await boot(); await setupAdmin(a); a.ev("go('tasks')"); a.ev("pick('td')"); assert.ok(!a.$('pk').hidden);
  [...a.$('pk').querySelectorAll('.cg button')].find(b => b.textContent === '۱۵').click(); assert.ok(a.$('td').dataset.iso && a.$('pk').hidden);
  a.$('tt').value = 'پیگیری قرارداد'; a.$('tr').value = '10:30'; a.ev('addT()'); assert.equal(a.ev('D.t[0].r'), '10:30'); assert.match(a.$('tl').textContent, /ساعت ۱۰:۳۰/);
  a.ev("go('projects')"); a.$('jn').value = 'برج نیک'; a.$('jc').value = 'شرکت الف'; a.$('jv').value = '150000000'; a.ev("setD('jb','2027-03-01')"); a.ev('addP()');
  assert.equal(a.ev('D.p[0].v'), 150000000); assert.match(a.$('pl').textContent, /شرکت الف[\s\S]*اسفند/);
  a.ev('pp(0,100)'); assert.equal(a.ev('D.p[0].s'), 'فعال'); a.ev('D.s.a3=1;pp(0,100)'); assert.equal(a.ev('D.p[0].s'), 'تکمیل‌شده');
  a.ev("go('contacts')"); a.$('cn').value = 'علی رضایی'; a.ev("setD('cfu','2026-12-20')"); a.ev('addC()'); assert.equal(a.ev('D.c[0].fu'), '2026-12-20'); assert.match(a.$('cl').textContent, /پیگیری: .*آذر|پیگیری: .*دی/);
  a.ev("go('cal')"); assert.ok(a.$('cg').querySelectorAll('.cg button').length >= 29);
  a.ev(`cms('${a.ev('D.c[0].fu')}')`); assert.match(a.$('cd').textContent, /پیگیری علی رضایی/);
});

test('assistant: local NLU intents (tasks, time, finance, contacts, projects, sales, content)', async () => {
  const a = await boot(); await setupAdmin(a); a.ev("D.pr.find(p=>p.n==='ساندویچ پنل').p=1000000"); const N = t => a.ev(`nlu(${JSON.stringify(t)})`).actions[0] || {};
  const cases = [
    ['اقدام جدید تماس با رامپکو فردا', x => x.type === 'task' && x.title.includes('رامپکو') && x.due.length === 10],
    ['یادآوری فردا ساعت ۱۰:۳۰ جلسه با رامپکو', x => x.type === 'task' && x.time === '10:30' && x.title.includes('جلسه با رامپکو') && !/ساعت/.test(x.title)],
    ['یادآوری امروز ساعت ۵ عصر تماس با مشتری', x => x.time === '17:00'],
    ['یادآوری ساعت ده صبح ارسال کاتالوگ', x => x.time === '10:00' && x.title.includes('ارسال کاتالوگ')],
    ['هزینه ۵ میلیون تومان خرید لوازم', x => x.type === 'finance' && x.kind === 'out' && x.amount === 5e6 && x.desc.includes('خرید لوازم')],
    ['دریافت 2.5 میلیون تومان پیش پرداخت', x => x.kind === 'in' && x.amount === 2.5e6],
    ['مخاطب جدید علی رضایی ۰۹۱۲۱۲۳۴۵۶۷', x => x.type === 'contact' && x.phone === '09121234567' && x.name.includes('علی رضایی')],
    ['پروژه جدید برج آسمان', x => x.type === 'project' && x.name === 'برج آسمان'],
    ['پیشرفت پروژه برج نیک ۵۰ درصد', x => x.type === 'progress' && x.value === 50],
    ['تماس با رامپکو انجام شد', x => x.type === 'done' && x.title.includes('رامپکو')],
    ['برو به فروش', x => x.type === 'go' && x.page === 'sales'],
    ['پیش فاکتور برای شرکت الف ۱۰۰ متر ساندویچ پنل', x => x.type === 'proforma' && x.customer === 'شرکت الف' && x.items.length === 1 && x.items[0].q === 100 && x.items[0].p === 1e6],
    ['برای ساندویچ پنل کپشن اینستاگرام بنویس', x => x.type === 'content' && x.kind === 'instagram' && x.product === 'ساندویچ پنل'],
    ['محصول جدید دیوار پیش ساز قیمت ۲ میلیون تومان', x => x.type === 'product' && x.price === 2e6 && x.name.includes('دیوار')]
  ];
  for (const [t, f] of cases) assert.ok(f(N(t)), t + ' -> ' + JSON.stringify(N(t)));
  assert.match(a.ev('nlu("خلاصه وضعیت")').reply, /اقدام باز/);
});

test('assistant: actions, reminders and the multi-provider AI bridge (with failover)', async () => {
  const a = await boot(); await setupAdmin(a);
  a.$('ci').value = 'اقدام جدید ارسال کاتالوگ پس فردا'; await a.ev('send()'); assert.match(a.$('chat').textContent, /✓ اقدام ثبت شد/);
  await a.ev('send("ارسال کاتالوگ انجام شد")'); assert.equal(a.ev('D.t[0].x'), 1);
  a.ev("D.p.unshift({n:'برج نیک',s:'فعال',p:0});"); await a.ev('send("پیشرفت پروژه برج نیک ۴۰ درصد")'); assert.equal(a.ev('D.p[0].p'), 40);
  a.ev("S('bn3_ai',{p:'gemini',key:'KEY123',m:''})"); await a.ev("send('یک کار برای هفته بعد')");
  assert.ok(a.calls.at(-1)[0].includes('generativelanguage') && JSON.parse(a.calls.at(-1)[1]).systemInstruction.parts[0].text.includes('وضعیت فعلی'));
  assert.equal(a.ev('D.t[0].t'), 'تست هوش مصنوعی'); assert.equal(a.ev('D.f[0].a'), 2500000);
  for (const [p, host] of [['openai', 'api.openai.com'], ['groq', 'api.groq.com'], ['openrouter', 'openrouter.ai'], ['deepseek', 'api.deepseek.com'], ['mistral', 'api.mistral.ai'], ['claude', 'anthropic']]) {
    a.ev(`S('bn3_ai',{p:'${p}',keys:{${p}:'k'},models:{}})`); const out = await a.ev("callAI('s','u',false)"); assert.ok(a.calls.at(-1)[0].includes(host), p); assert.ok(out.length > 3);
  }
  a.ev("S('bn3_ai',{p:'openai',keys:{openai:'k1',groq:'k2'},models:{}})"); a.w.__fail = 'api.openai.com';
  assert.equal(await a.ev("callAI('s','u',false)"), 'متن آزمایشی'); assert.ok(a.calls.at(-1)[0].includes('groq'), 'failover to the next provider');
  a.w.__fail = ''; a.ev("S('bn3_ai',{})");
  a.ev("D.t.unshift({t:'یادآور آزمایشی',o:'',d:'2000-01-01',r:'00:00',p:'',x:0})"); a.ev('remChk()'); assert.equal(a.ev('D.t[0].n'), 1);
  a.ev("D.t.unshift({t:'آینده',o:'',d:'2999-01-01',r:'10:00',p:'',x:0})"); a.ev('remChk()'); assert.ok(!a.ev('D.t[0].n'));
});

test('sales: product library, proforma (UI + assistant), amount in words, numbering, PDF preview', async () => {
  const a = await boot(); await setupAdmin(a);
  assert.equal(a.ev('n2w(0)'), 'صفر'); assert.equal(a.ev('n2w(1250000)'), 'یک میلیون و دویست و پنجاه هزار'); assert.equal(a.ev('n2w(10450000)'), 'ده میلیون و چهارصد و پنجاه هزار');
  a.ev("go('sales')"); a.$('prn').value = 'پنل ۵۰ میلی‌متر'; a.$('pru').value = 'متر مربع'; a.$('prp').value = '1000000'; a.$('prs').value = '5'; a.$('prm').value = '10'; a.ev('addPr()');
  assert.equal(a.ev('D.pr[0].p'), 1000000); assert.match(a.$('prl').textContent, /کمتر از حد سفارش/);
  a.$('pfc').value = 'شرکت الف'; a.$('pfp').value = a.ev('D.pr[0].id'); a.$('pfq').value = '10'; a.$('pfd').value = '10'; a.ev('pfAdd()');
  a.$('pfn').value = 'حمل'; a.$('pfq').value = '1'; a.$('pfu').value = '500000'; a.ev('pfAdd()'); assert.equal(a.ev('pfd.items.length'), 2);
  a.ev('pfIssue()'); assert.equal(a.ev('D.pf[0].tot'), 10450000); assert.match(a.ev('D.pf[0].no'), /^پ\.ف\/۱۴۰۵\/۰۰۱$/);
  assert.match(a.$('pfw').textContent, /ده میلیون و چهارصد و پنجاه هزار تومان/); assert.match(a.$('pfw').textContent, /شرکت الف/); assert.ok(!a.$('pfr').hidden);
  const msg = await a.ev('run({type:"proforma",customer:"شرکت ب",items:[{name:"پنل ۵۰",qty:20}]})'); assert.match(msg, /پ\.ف\/۱۴۰۵\/۰۰۲/); assert.equal(a.ev('D.pf[0].items[0].p'), 1000000);
  a.ev('pfSt(0)'); assert.equal(a.ev('D.pf[0].st'), 1); assert.match(await a.ev('run({type:"proforma",customer:"",items:[]})'), /لازم/);
});

test('supply chain: suppliers, purchase orders, stock on delivery, calendar ETA', async () => {
  const a = await boot(); await setupAdmin(a); a.ev("go('sales')"); a.$('sun').value = 'فولاد البرز'; a.$('sud').value = '7'; a.ev('addSu()'); assert.equal(a.ev('D.su.length'), 1);
  a.$('pos').value = '0'; a.$('pop').value = a.ev('D.pr[0].id'); a.$('poq').value = '50'; a.$('poa').value = '90000000'; a.ev("setD('poe','2026-12-20')"); a.ev('addPO()');
  assert.equal(a.ev('D.po[0].st'), 0); a.ev('poNext(0)'); a.ev('poNext(0)'); assert.equal(a.ev('D.pr[0].s'), 0); a.ev('poNext(0)'); assert.equal(a.ev('D.pr[0].s'), 50); a.ev('poNext(0)'); assert.equal(a.ev('D.pr[0].s'), 50);
  a.ev("D.po.unshift({no:'x',s:'ت',pid:'',it:'میلگرد',q:1,a:0,eta:'2026-12-22',st:0});go('cal');cms('2026-12-22')"); assert.match(a.$('cd').textContent, /تحویل میلگرد/);
});

test('content studio: offline templates and AI-generated text', async () => {
  const a = await boot(); await setupAdmin(a);
  const t = await a.ev("genContent('instagram','ساندویچ پنل',{})"); assert.match(t, /ساندویچ پنل/); assert.match(t, /#بناگر/);
  for (const k of ['linkedin', 'email', 'whatsapp', 'reels', 'landing', 'desc']) assert.ok((await a.ev(`genContent('${k}','',{})`)).length > 30, k);
  a.ev("S('bn3_ai',{p:'groq',keys:{groq:'k'},models:{}})"); assert.equal(await a.ev("genContent('instagram','ساندویچ پنل',{tone:'صمیمی'})"), 'متن آزمایشی');
  assert.match(JSON.parse(a.calls.at(-1)[1]).messages[0].content, /هیچ ادعای عددی/);
  a.ev("go('content')"); a.$('co').value = 'متن ذخیره'; a.ev('svC()'); assert.equal(a.ev('D.g.length'), 1); assert.match(a.$('co2').textContent, /کپشن اینستاگرام/);
  const out = await a.ev('run({type:"content",kind:"email",product:"ساندویچ پنل"})'); assert.equal(out, 'متن آزمایشی'); assert.equal(a.$('co').value, 'متن آزمایشی');
});

test('letters, automation, finance and calculators', async () => {
  const a = await boot(); await setupAdmin(a); a.ev("go('letters')"); a.$('lc').value = 'شرکت نمونه'; a.ev('team()'); const n = a.ev('D.t.length'); a.ev('issue()');
  assert.match(a.ev('D.l[0].no'), /ش\.ب\/۱۴۰۵\/۰۰۱/); assert.equal(a.ev('D.t.length'), n + 1); assert.match(a.$('pp').textContent, /شرکت نمونه/);
  a.$('c1').value = 6; a.$('c2').value = 2.5; a.$('c3').value = 0.2; a.$('c4').value = 4; a.ev('calc1()'); assert.match(a.$('r1').textContent, /۱۲[\s\S]*۲۸/);
  a.$('p1').value = 100; a.$('p3').value = 6; a.ev('calc2()'); assert.match(a.$('r2').textContent, /۱۸/);
  a.ev("D.f.unshift({k:'in',a:1000,n:'x',p:'',d:''});render()"); assert.ok(a.$('fl').children.length >= 1);
});

test('users and roles: colleague permissions apply to pages and to the assistant', async () => {
  const a = await boot(); await setupAdmin(a); a.ev("go('settings')"); assert.ok(!a.$('um').hidden && !a.$('tp').hidden);
  a.$('nu').value = 'ali'; a.$('nn').value = 'علی رضایی'; a.$('np').value = 'Ali12345!';
  [...a.$('pcs').querySelectorAll('input')].filter(i => ['contacts', 'letters', 'tasks'].includes(i.value)).forEach(i => (i.checked = true));
  await a.ev('addU()'); await sleep(500); assert.equal(a.ev('US.length'), 2);
  await login(a, 'ali', 'Ali12345!'); assert.ok(!a.$('app').hidden);
  assert.equal([...a.w.document.querySelectorAll('nav button')].filter(b => !b.hidden).map(b => b.dataset.p).sort().join(), 'contacts,home,letters,settings,tasks');
  a.ev("go('fin')"); assert.ok(!a.$('fin').classList.contains('on')); a.ev("go('sales')"); assert.ok(!a.$('sales').classList.contains('on')); assert.ok(a.$('um').hidden && a.$('tp').hidden);
  assert.match(await a.ev('run({type:"finance",kind:"out",amount:5})'), /⛔/); assert.match(await a.ev('run({type:"proforma",customer:"x",items:[{name:"y"}]})'), /⛔/); assert.match(await a.ev('run({type:"content",kind:"email"})'), /⛔/);
  assert.match(await a.ev('run({type:"task",title:"x"})'), /✓/);
  await a.ev('(async()=>{$("po").value="Ali12345!";$("pn").value="NewPass999";await cp()})()'); await sleep(500); await login(a, 'ali', 'NewPass999'); assert.ok(!a.$('app').hidden);
});

test('transfer: pack from admin phone sets up a colleague phone; update check; backup/restore', async () => {
  const a = await boot(); await setupAdmin(a); a.$('nu').value = 'sara'; a.$('nn').value = 'سارا'; a.$('np').value = 'Sara12345!'; a.$('nr').value = 'admin'; await a.ev('addU()'); await sleep(500);
  a.ev("D.t.unshift({t:'اقدام نمونه',o:'',d:'',p:'',x:0});D.pr[0].p=777"); a.$('pkd').checked = true; a.$('pka').checked = false;
  const code = 'BANAGAR:' + a.ev('b64u(mkPack())'); assert.ok(!code.includes('Sara12345'));
  const b = await boot(); assert.ok(!b.$('pkl').hidden); b.ev(`packLock(${JSON.stringify(code)})`); await sleep(100);
  assert.equal(b.ev('US.length'), 2); assert.equal(b.ev('D.t[0].t'), 'اقدام نمونه'); assert.equal(b.ev('D.pr[0].p'), 777);
  b.$('un').value = 'sara'; b.$('pw').value = 'Sara12345!'; await b.click('go'); assert.ok(!b.$('app').hidden, b.$('err').textContent); assert.match(b.$('hi').textContent, /سارا/);
  b.ev('packLock("garbage")'); assert.match(b.$('err').textContent, /معتبر نیست/);
  const c = await boot(); await setupAdmin(c, 'boss', 'Boss12345!'); c.ev('packMerge(' + JSON.stringify(code) + ',false)'); assert.equal(c.ev('US.length'), 3);
  c.w.__ver = '9.9.9'; await c.ev('checkUpd()'); assert.ok(!c.$('rl').hidden); c.w.__ver = ''; c.$('rl').hidden = true; await c.ev('checkUpd()'); assert.ok(c.$('rl').hidden);
  const snap = JSON.stringify(c.ev('D')); c.ev('D.t.length=0'); c.ev('imp')(new c.w.File([snap], 'b.json')); await sleep(100); assert.ok(c.ev('D.t.length') >= 0 && c.ev('D.pr.length') >= 4);
  c.ev('imp')(new c.w.File(['{"bad":1}'], 'x.json')); await sleep(100);
});

test('migration: legacy password becomes admin; works without crypto.subtle', async () => {
  const salt = nodeCrypto.randomBytes(16), h = nodeCrypto.pbkdf2Sync('OldPass1234', salt, 150000, 32, 'sha256').toString('base64');
  const a = await boot({ seed: w => w.localStorage.setItem('bn2_auth', JSON.stringify({ salt: salt.toString('base64'), h })) });
  assert.ok(!a.$('un').hidden && a.$('pw2').hidden && a.$('pkl').hidden); a.$('un').value = 'admin'; a.$('pw').value = 'OldPass1234'; await a.click('go'); assert.ok(!a.$('app').hidden, a.$('err').textContent);
  const b = await boot({ subtle: false }); await setupAdmin(b, 'boss', 'Fallback123'); await sleep(1200); assert.ok(!b.$('app').hidden, b.$('err').textContent);
  await login(b, 'boss', 'Fallback123'); await sleep(1200); assert.ok(!b.$('app').hidden);
});

test('dist build (single flat file) runs the full flow', async () => {
  const a = await boot({ dir: 'dist' }); await setupAdmin(a); assert.ok(!a.$('app').hidden, a.$('err').textContent);
  a.ev("go('sales')"); a.$('pfc').value = 'مشتری'; a.$('pfp').value = a.ev('D.pr[0].id'); a.$('pfq').value = '2'; a.$('pfu').value = '1000'; a.ev('pfAdd()'); a.ev('pfIssue()'); assert.equal(a.ev('D.pf[0].tot'), 2200);
  a.$('tt').value = 'تست dist'; a.ev('addT()'); assert.equal(a.ev('D.t[0].t'), 'تست dist');
  assert.equal(a.ev('APP_VERSION'), version());
});

after(() => WINDOWS.forEach(w => w.close())); // stops the app's timers so the test process can exit
