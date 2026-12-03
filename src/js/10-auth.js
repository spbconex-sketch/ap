/* Banagar Management App - Auth: users, PBKDF2/SHA-256, WebAuthn, roles
   Classic script; shares global scope with the other files. Load order matters (see index.html). */
// ---------- Auth ----------
let US=L('bn3_users',null);
if(!US){const o=L('bn2_auth',null);US=o?[{u:'admin',n:'هادی راد',t:'مدیرعامل و رئیس هیئت‌مدیره',role:'admin',salt:o.salt,h:o.h,cred:o.cred}]:[];S('bn3_users',US)}
let U=null;
function sha256(m){const P=[];for(let n=2;P.length<64;n++)if(P.every(p=>n%p))P.push(n);const fr=x=>(x-Math.floor(x))*4294967296|0,K=P.map(p=>fr(Math.cbrt(p)));let H=P.slice(0,8).map(p=>fr(Math.sqrt(p)));
const l=m.length,t=(l+9+63>>6<<6),w=new Uint8Array(t);w.set(m);w[l]=128;const dv=new DataView(w.buffer),R=(x,n)=>x>>>n|x<<32-n;dv.setUint32(t-4,l*8);
for(let o=0;o<t;o+=64){const W=new Int32Array(64);for(let i=0;i<16;i++)W[i]=dv.getInt32(o+4*i);for(let i=16;i<64;i++){const a=W[i-15],b=W[i-2];W[i]=W[i-16]+(R(a,7)^R(a,18)^a>>>3)+W[i-7]+(R(b,17)^R(b,19)^b>>>10)|0}
let[a,b,c,d,e,f,g,h]=H;for(let i=0;i<64;i++){const t1=h+(R(e,6)^R(e,11)^R(e,25))+(e&f^~e&g)+K[i]+W[i]|0,t2=(R(a,2)^R(a,13)^R(a,22))+(a&b^a&c^b&c)|0;h=g;g=f;f=e;e=d+t1|0;d=c;c=b;b=a;a=t1+t2|0}H=H.map((x,i)=>x+[a,b,c,d,e,f,g,h][i]|0)}
const out=new Uint8Array(32),ov=new DataView(out.buffer);H.forEach((x,i)=>ov.setInt32(4*i,x));return out}
const hx=u=>[...u].map(x=>x.toString(16).padStart(2,'0')).join(''),TH='d475b26880e096db065cec5f51d2a1941bb921e399fa7ecd9510a03f394d4e84';let T=0;
async function hash(p,salt){const e=new TextEncoder().encode(p);if(window.crypto&&crypto.subtle){const k=await crypto.subtle.importKey('raw',e,'PBKDF2',false,['deriveBits']);return b64(await crypto.subtle.deriveBits({name:'PBKDF2',salt,iterations:150000,hash:'SHA-256'},k,256))}
let d=new Uint8Array([...e,...salt]);for(let i=0;i<5000;i++)d=sha256(new Uint8Array([...d,...salt]));return b64(d)}
function lockUI(){U=null;$('app').hidden=true;$('lock').hidden=false;$('pw').value=$('pw2').value='';$('err').textContent='';const tm=!US.length&&!T,f=!US.length&&T,ls=L('bn3_last','');$('un').hidden=tm;$('un').value=f?'':(ls||(US.length===1?US[0].u:''));$('pw2').hidden=!f;
$('un').placeholder=f?'نام کاربری مدیر (انگلیسی، مثلاً admin)':'نام کاربری';$('pw').placeholder=tm?'رمز موقت':f?'رمز دائمی (حداقل ۸ نویسه)':'رمز عبور';
$('lm').textContent=tm?'ورود اولیه: رمز موقت را وارد کنید؛ سپس حساب مدیر را می‌سازید':f?'نام کاربری و رمز دائمی مدیر را تعیین کنید':'نام کاربری و رمز عبور را وارد کنید';$('go').textContent=tm?'ورود با رمز موقت':f?'ثبت حساب مدیر و ورود':'ورود';
$('rs').hidden=!US.length;const lu=US.find(x=>x.u===ls);$('fp').hidden=!(lu&&lu.cred);if(lu&&lu.cred)setTimeout(bio,350)}
const PG=[['home','خانه'],['tasks','اقدامات'],['cal','تقویم'],['contacts','مخاطبین'],['projects','پروژه‌ها'],['fin','مالی'],['tools','ابزارها'],['letters','نامه‌ها'],['ai','هسته هوشمند'],['settings','تنظیمات']],PGN2=Object.fromEntries(PG);
const can=id=>!!U&&(U.role==='admin'||id==='home'||id==='settings'||(U.pg||[]).includes(id));
function enter(u){U=u;S('bn3_last',u.u);$('lock').hidden=true;$('app').hidden=false;$('hi').textContent='سلام، '+u.n;$('hr').textContent=u.t||(u.role==='admin'?'مدیر سامانه':'کاربر سامانه');$('dt').textContent=sh().t;document.querySelectorAll('nav button').forEach(b=>b.hidden=!can(b.dataset.p));render();go('home');
if(D.s.a2){const td=new Date().toLocaleDateString('en-CA'),op=D.t.filter(t=>!t.x);toast('امروز '+fa(op.filter(t=>t.d===td).length)+' اقدام و '+fa(op.filter(t=>t.d&&t.d<td).length)+' اقدام معوق دارید')}}
const bad=(lk,e,m)=>{lk.n++;if(lk.n>=5){lk.t=Date.now()+30000;lk.n=0}S('bn2_lock',lk);e.textContent=m||'رمز عبور نادرست است'};
$('go').onclick=async()=>{const e=$('err');e.textContent='';try{const lk=L('bn2_lock',{n:0,t:0});if(Date.now()<lk.t)return e.textContent='تلاش بیش از حد؛ '+fa(Math.ceil((lk.t-Date.now())/1000))+' ثانیه صبر کنید';const p=$('pw').value,un=$('un').value.trim().toLowerCase();
if(!US.length&&!T){if(hx(sha256(new TextEncoder().encode(p)))===TH){S('bn2_lock',{n:0,t:0});T=1;return lockUI()}return bad(lk,e)}
if(!US.length){if(!/^[a-z0-9_.]{3,20}$/.test(un))return e.textContent='نام کاربری: ۳ تا ۲۰ حرف یا عدد انگلیسی';if(p.length<8)return e.textContent='رمز باید حداقل ۸ نویسه باشد';if(p!==$('pw2').value)return e.textContent='تکرار رمز مطابقت ندارد';const s=rnd(16);US=[{u:un,n:'مدیر سامانه',t:'مدیرعامل',role:'admin',salt:b64(s),h:await hash(p,s)}];S('bn3_users',US);return enter(US[0])}
const x=US.find(y=>y.u===un);if(!x)return bad(lk,e,'این نام کاربری ثبت نشده است (حساب مدیر قبلی: admin)');if(await hash(p,ub(x.salt))===x.h){S('bn2_lock',{n:0,t:0});enter(x)}else bad(lk,e)}catch(x){e.textContent='خطا: '+x.message}};
$('rs').onclick=()=>{if(confirm('همه کاربران، رمزها و داده‌ها حذف می‌شود و با رمز موقت شروع می‌کنید. ادامه؟')){['bn2_auth','bn2_lock','bn3_users','bn3_last','bn_d'].forEach(k=>localStorage.removeItem(k));location.reload()}};
$('pw').onkeydown=$('pw2').onkeydown=$('un').onkeydown=e=>{if(e.key==='Enter')$('go').click()};
async function bio(){const lu=US.find(x=>x.u===L('bn3_last',''));if(!lu||!lu.cred)return;try{await navigator.credentials.get({publicKey:{challenge:rnd(32),allowCredentials:[{type:'public-key',id:ub(lu.cred)}],userVerification:'required',timeout:60000}});enter(lu)}catch(e){$('err').textContent='اثر انگشت تأیید نشد؛ با رمز وارد شوید'}}
$('fp').onclick=bio;
async function bioT(){if(U.cred){delete U.cred;S('bn3_users',US);toast('ورود با اثر انگشت غیرفعال شد');return render()}
try{if(!window.PublicKeyCredential||!await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())throw 0;
const c=await navigator.credentials.create({publicKey:{challenge:rnd(32),rp:{name:'Banagar'},user:{id:rnd(16),name:U.u,displayName:U.n},pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required',residentKey:'discouraged'},timeout:60000}});
U.cred=b64(c.rawId);S('bn3_users',US);toast('ورود با اثر انگشت فعال شد');render()}catch(e){toast('فعال‌سازی ممکن نشد؛ برنامه باید روی HTTPS باشد و گوشی قفل صفحه/اثر انگشت داشته باشد')}}
async function cp(){const o=$('po').value,n=$('pn').value;if(await hash(o,ub(U.salt))!==U.h)return toast('رمز فعلی نادرست است');if(n.length<8)return toast('رمز جدید باید حداقل ۸ نویسه باشد');const s=rnd(16);U.salt=b64(s);U.h=await hash(n,s);S('bn3_users',US);$('po').value=$('pn').value='';toast('رمز عبور تغییر کرد')}
async function addU(){const u=$('nu').value.trim().toLowerCase(),p=$('np').value;if(!/^[a-z0-9_.]{3,20}$/.test(u))return toast('نام کاربری: ۳ تا ۲۰ حرف یا عدد انگلیسی');if(US.some(x=>x.u===u))return toast('این نام کاربری قبلاً ثبت شده');if(p.length<8)return toast('رمز حداقل ۸ نویسه باشد');const s=rnd(16);US.push({u,n:$('nn').value.trim()||u,t:$('nt').value.trim(),role:$('nr').value,pg:[...document.querySelectorAll('#pcs input:checked')].map(c=>c.value),salt:b64(s),h:await hash(p,s)});S('bn3_users',US);['nu','nn','nt','np'].forEach(i=>$(i).value='');render();toast('کاربر ثبت شد')}
async function rpw(i){const p=prompt('رمز جدید برای '+US[i].n+' (حداقل ۸ نویسه)');if(!p||p.length<8)return;const s=rnd(16);US[i].salt=b64(s);US[i].h=await hash(p,s);delete US[i].cred;S('bn3_users',US);toast('رمز تغییر کرد')}
const dU=i=>{if(confirm('کاربر '+US[i].n+' حذف شود؟')){US.splice(i,1);S('bn3_users',US);render()}};
