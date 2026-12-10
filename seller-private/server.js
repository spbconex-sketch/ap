// BANAGAR v12 — optional payment backend (no dependencies, Node >= 18).
// Flow: app -> POST /api/order -> gateway page -> GET /api/callback (verify) -> signed license -> app polls GET /api/license
// The ONLY secret needed on the server is the private key; the amount is always taken from PLANS on the server.
const http=require('http'),crypto=require('crypto'),fs=require('fs'),path=require('path');
const E=process.env,PORT=+E.PORT||8787,MERCHANT=E.MERCHANT_ID||'',GATEWAY=(E.GATEWAY_BASE||'https://payment.zarinpal.com').replace(/\/$/,''),
PUBLIC=(E.PUBLIC_URL||'http://localhost:'+PORT).replace(/\/$/,''),ORIGIN=E.ALLOW_ORIGIN||'*',
KEY=crypto.createPrivateKey({key:JSON.parse(fs.readFileSync(E.PRIVATE_KEY_FILE||path.join(__dirname,'PRIVATE_KEY_KEEP_SECRET.json'),'utf8')),format:'jwk'}),
PLANS=JSON.parse(E.PLANS||'{"6m":{"days":183,"toman":6000000},"12m":{"days":365,"toman":10000000}}'),DB=E.DB_FILE||path.join(__dirname,'orders.json');
let orders={};try{orders=JSON.parse(fs.readFileSync(DB,'utf8'))}catch(e){}
const save=()=>fs.writeFileSync(DB,JSON.stringify(orders));
const send=(res,code,obj,type)=>{res.writeHead(code,{'content-type':type||'application/json; charset=utf-8','access-control-allow-origin':ORIGIN,'access-control-allow-headers':'content-type'});res.end(typeof obj==='string'?obj:JSON.stringify(obj))};
const body=req=>new Promise(r=>{let b='';req.on('data',c=>{b+=c;if(b.length>5e4)req.destroy()});req.on('end',()=>{try{r(JSON.parse(b||'{}'))}catch(e){r({})}})});
const gw=async(p,data)=>(await fetch(GATEWAY+p,{method:'POST',headers:{'content-type':'application/json',accept:'application/json'},body:JSON.stringify(data)})).json();
function license(dev,days){const p=Buffer.from(JSON.stringify({id:crypto.randomBytes(6).toString('hex'),dev,days,iat:Date.now()})).toString('base64url');return p+'.'+crypto.sign('sha256',Buffer.from(p),{key:KEY,dsaEncoding:'ieee-p1363'}).toString('base64url')}
http.createServer(async(req,res)=>{const u=new URL(req.url,PUBLIC);try{
 if(req.method==='OPTIONS')return send(res,204,'');
 if(req.method==='POST'&&u.pathname==='/api/order'){const b=await body(req),pl=PLANS[b.plan];if(!/^D-[A-Z0-9]{5}$/.test(b.dev||'')||!pl)return send(res,400,{error:'درخواست نامعتبر'});
  const r=await gw('/pg/v4/payment/request.json',{merchant_id:MERCHANT,amount:pl.toman,currency:'IRT',callback_url:PUBLIC+'/api/callback',description:'اشتراک '+b.plan+' '+b.dev});
  const au=r&&r.data&&r.data.authority;if(!au)return send(res,502,{error:'درگاه پاسخ نداد'});const oid=crypto.randomBytes(8).toString('hex');orders[oid]={oid,au,dev:b.dev,plan:b.plan,days:pl.days,amount:pl.toman,st:'pending',ts:Date.now()};save();return send(res,200,{oid,url:GATEWAY+'/pg/StartPay/'+au})}
 if(u.pathname==='/api/callback'){const au=u.searchParams.get('Authority'),o=Object.values(orders).find(x=>x.au===au);if(!o)return send(res,404,'سفارش یافت نشد','text/html; charset=utf-8');
  if(o.st==='pending'){if(u.searchParams.get('Status')!=='OK'){o.st='failed'}else{const v=await gw('/pg/v4/payment/verify.json',{merchant_id:MERCHANT,amount:o.amount,authority:au});const c=v&&v.data&&v.data.code;if(c===100||c===101){o.st='paid';o.token=license(o.dev,o.days);o.ref=v.data.ref_id}else o.st='failed'}save()}
  return send(res,200,'<meta charset=utf-8><meta name=viewport content="width=device-width"><body style="font-family:Tahoma;text-align:center;padding:40px;direction:rtl"><h2>'+(o.st==='paid'?'✅ پرداخت موفق بود. به برنامه برگردید؛ اشتراک خودکار فعال می‌شود.':'❌ پرداخت ناموفق بود.')+'</h2>','text/html; charset=utf-8')}
 if(u.pathname==='/api/license'){const o=orders[u.searchParams.get('oid')];if(!o)return send(res,404,{error:'not found'});return send(res,200,{status:o.st,token:o.st==='paid'?o.token:undefined})}
 if(u.pathname==='/health')return send(res,200,{ok:1});
 send(res,404,{error:'not found'})}catch(e){send(res,500,{error:'server error'})}}).listen(PORT,()=>console.log('payment backend on',PORT));
