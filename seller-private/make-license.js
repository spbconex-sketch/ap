// usage: node make-license.js <DEVICE-ID> <days>   (6m=183, 12m=365)
const c=require('crypto'),fs=require('fs');const [dev,days]=process.argv.slice(2);
if(!dev||!days){console.log('usage: node make-license.js D-XXXXX 183');process.exit(1)}
const key=c.createPrivateKey({key:JSON.parse(fs.readFileSync(__dirname+'/PRIVATE_KEY_KEEP_SECRET.json')),format:'jwk'});
const p=Buffer.from(JSON.stringify({id:c.randomBytes(6).toString('hex'),dev,days:+days,iat:Date.now()})).toString('base64url');
const s=c.sign('sha256',Buffer.from(p),{key,dsaEncoding:'ieee-p1363'}).toString('base64url');
console.log(p+'.'+s);
