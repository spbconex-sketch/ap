/* Banagar Management App - UI helpers: logo, install prompt, calculators, auto-lock
   Classic script; shares global scope with the other files. Load order matters (see index.html). */
const LG=()=>{const g=L('bn2_logo',null);return g?'<img alt="" src="'+g+'">':'<svg><use href="#lg"/></svg>'};
function applyLogo(){document.querySelectorAll('.lk .lgx,.br .lgx').forEach(x=>x.innerHTML=LG())}
function logoUp(f){if(!f)return;const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const s=Math.min(1,256/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=im.width*s;c.height=im.height*s;c.getContext('2d').drawImage(im,0,0,c.width,c.height);S('bn2_logo',c.toDataURL('image/png'));applyLogo();toast('لوگو ثبت شد')};im.src=r.result};r.readAsDataURL(f)}
const logoDel=()=>{localStorage.removeItem('bn2_logo');applyLogo();toast('لوگوی پیش‌فرض بازگردانی شد')};
let ip;addEventListener('beforeinstallprompt',e=>{e.preventDefault();ip=e;$('ib').hidden=false});$('ib').onclick=async()=>{ip.prompt();await ip.userChoice;ip=null;$('ib').hidden=true};
const V=i=>parseFloat($(i).value)||0,nf=x=>x.toLocaleString('fa-IR',{maximumFractionDigits:2});
function calc1(){const v=V('c1')*V('c2')*V('c3')*(V('c4')||1);$('r1').innerHTML='حجم کل: <b>'+nf(v)+'</b> متر مکعب · وزن تقریبی: <b>'+nf(v*V('c5')/1000)+'</b> تن'}
function calc2(){const a=V('p1'),w=V('p2')||1,l=V('p3'),s=V('p4');if(!a||!l)return toast('مساحت و طول پانل را وارد کنید');const n=Math.ceil(a/(w*l)*(1+s/100));$('r2').innerHTML='تعداد پانل با '+nf(s)+'٪ ضایعات: <b>'+nf(n)+'</b> عدد · مساحت پانل‌ها: <b>'+nf(n*w*l)+'</b> m²'}
function calc3(){$('r3').innerHTML='برآورد هزینه: <b>'+nf(V('u1')*V('u2'))+'</b> تومان'}
function addF(){const a=+$('fam').value;if(!a||a<0)return toast('مبلغ را وارد کنید');D.f.unshift({k:$('fkd').value,a,n:$('fnm').value,p:$('fpr').value,d:sh().t});$('fam').value=$('fnm').value='';sv();render();toast('تراکنش ثبت شد')}
const dF=i=>{D.f.splice(i,1);sv();render()};
let hid=0;document.addEventListener('visibilitychange',()=>{if(document.hidden)hid=Date.now();else if(hid&&Date.now()-hid>30000&&!$('app').hidden)lockUI()});

function imp(f){if(!f)return;const r=new FileReader();r.onload=()=>{try{const d=JSON.parse(r.result);if(!['t','p','c','f','l'].every(k=>Array.isArray(d[k])))throw 0;if(!confirm('داده‌های فعلی با فایل پشتیبان جایگزین شود؟'))return;Object.keys(D).forEach(k=>delete D[k]);Object.assign(D,d);D.s=D.s||{a1:1,a2:1,a3:0};D.b=D.b||[];sv();render();toast('بازیابی انجام شد')}catch(e){toast('فایل پشتیبان معتبر نیست')}};r.readAsText(f)}
addEventListener('unhandledrejection',e=>{const l=L('bn3_err',[]);l.unshift(sh().t+' · '+(e.reason&&e.reason.message||e.reason));S('bn3_err',l.slice(0,15))});
