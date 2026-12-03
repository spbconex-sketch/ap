/* Banagar Management App - Core: helpers, storage, seed data, toast
   Classic script; shares global scope with the other files. Load order matters (see index.html). */
const APP_VERSION='3.1.0';

const $=i=>document.getElementById(i),L=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},S=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
const fa=s=>String(s).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))),ub=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),rnd=n=>crypto.getRandomValues(new Uint8Array(n));
const pf=new Intl.DateTimeFormat('fa-IR-u-ca-persian',{day:'numeric',month:'long',year:'numeric'});
const sh=(d=new Date())=>{const p=Object.fromEntries(pf.formatToParts(d).map(x=>[x.type,x.value]));return{t:p.day+' '+p.month+' ماه '+p.year,y:p.year}};
const P=['فعال','در انتظار','تکمیل‌شده'],ST=['صادر شد','تحویل شد','در انتظار پاسخ'];
const D=L('bn_d',null)||{t:[],l:[],c:[
{n:'دکتر شاهین قاضی‌بیات',r:'سرپرست بازرگانی و جذب سرمایه',nt:'همکار داخلی'},{n:'دکتر مهتا عارفی',r:'کارشناس فروش',nt:'همکار داخلی'},{n:'هانیه جعفری',r:'کارشناس فروش',nt:'همکار داخلی'},
{n:'دکتر مهدی ریاحی',r:'خلاق بناگر',nt:'پیشنهاد کارخانه نوآوری مشترک'},{n:'مهندس میثم پالیزدار',r:'هم‌بنیان‌گذار مرکز نوآوری نیک',nt:''}],
p:['مجتمع تغلیظ مس سرِیدون (رامپکو) | فاینال‌بوک و مکاتبات','مجموعه ورزشی فدراسیون سه‌گانه | بسته قرارداد','کارخانه نوآوری مشترک | خلاق بناگر','مرکز نوآوری اقتصاد دیجیتال «نیک»','جذب سرمایه ۱۵۰ میلیارد تومانی','کاتالوگ ۱۴۰۵ و وب‌سایت banagar.com'].map(n=>({n,s:'فعال',p:0}))};
D.f=D.f||[];D.s=D.s||{a1:1,a2:1,a3:0};D.b=D.b||[];const sv=()=>S('bn_d',D);
function toast(s){const t=$('toast');t.textContent=s;t.hidden=false;clearTimeout(toast.i);toast.i=setTimeout(()=>t.hidden=true,2600)}
