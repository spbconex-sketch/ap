// Local mock of the gateway API for testing the backend flow (NOT a real gateway).
const http=require('http'),PORT=+process.env.PORT||9100;let A={};
http.createServer(async(req,res)=>{const u=new URL(req.url,'http://x');let b='';req.on('data',c=>b+=c);req.on('end',()=>{b=b?JSON.parse(b):{};const j=o=>{res.writeHead(200,{'content-type':'application/json'});res.end(JSON.stringify(o))};
 if(u.pathname==='/pg/v4/payment/request.json'){const au='A'+Date.now();A[au]={amount:b.amount,cb:b.callback_url};return j({data:{authority:au,code:100}})}
 if(u.pathname.startsWith('/pg/StartPay/')){const au=u.pathname.split('/').pop();res.writeHead(302,{location:A[au].cb+'?Authority='+au+'&Status=OK'});return res.end()}
 if(u.pathname==='/pg/v4/payment/verify.json'){const a=A[b.authority];return j(a&&a.amount===b.amount?{data:{code:100,ref_id:777}}:{data:{code:-50}})}
 res.writeHead(404);res.end()})}).listen(PORT);
