import http from 'node:http'
import fs from 'node:fs'
import {randomBytes,createCipheriv,createDecipheriv,scryptSync,timingSafeEqual} from 'node:crypto'
const random=()=>randomBytes(32).toString('hex')
if(process.argv.includes('--init')){
 const password=random().slice(0,24),salt=random()
 fs.writeFileSync('.env','KEY='+random()+'\nSALT='+salt+'\nHASH='+scryptSync(password,salt,32).toString('hex')+'\n',{flag:'wx',mode:0o600})
 console.log('Save this admin password in a password manager:',password)
 process.exit()
}
process.loadEnvFile()
const key=Buffer.from(process.env.KEY,'hex'),hash=Buffer.from(process.env.HASH,'hex')
if(key.length!==32||hash.length!==32)throw Error('Invalid configuration')
const origin=process.env.ORIGIN||'http://127.0.0.1:3000',secure=origin.startsWith('https://')
const sessions=new Map(),rates=new Map(),dir='private/'
fs.mkdirSync(dir,{recursive:true,mode:0o700})
function records(read){
 const rows=[]
 for(const file of fs.readdirSync(dir)){
 if(!/^[a-f0-9]{64}\.enc$/.test(file))continue
 const path=dir+file
 if(Date.now()-fs.statSync(path).mtimeMs>=30*86400000){fs.unlinkSync(path);continue}
 if(read){
 const d=fs.readFileSync(path),cipher=createDecipheriv('aes-256-gcm',key,d.subarray(0,12))
 cipher.setAuthTag(d.subarray(12,28))
 rows.push(JSON.parse(Buffer.concat([cipher.update(d.subarray(28)),cipher.final()]).toString()))
 }}
 return rows.sort((a,b)=>b.time-a.time)
}
records(false)
setInterval(()=>{records(false);for(let m of [sessions,rates])for(let [k,v] of m)if(v.until<Date.now())m.delete(k)},60000).unref()
http.createServer(async(req,res)=>{
 const send=(status,data={},type='application/json')=>{res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"});res.end(type==='application/json'?JSON.stringify(data):data)}
 try{
 const path=req.url,token=req.headers.cookie?.match(/(?:^|; )ghar=([a-f0-9]{64})(?:;|$)/)?.[1]
 if(req.method==='GET'){
 if(path==='/'||path==='/admin')return send(200,fs.readFileSync(path==='/'?'./index.html':'./admin.html'),'text/html; charset=utf-8')
 if(path==='/status')return send(200,{ghar:true})
 if(path==='/records')return sessions.get(token)?.until>Date.now()?send(200,records(true)):send(401)
 return send(404)}
 if(req.method!=='POST'||req.headers.origin!==origin||req.headers['content-type']!=='application/json')return send(403)
 let raw=''
 for await(const c of req){raw+=c;if(raw.length>1024)return send(413)}
 const x=JSON.parse(raw)
 if(path==='/logout'){sessions.delete(token);res.setHeader('Set-Cookie','ghar=; HttpOnly; Path=/; Max-Age=0; SameSite=Strict');return send(200)}
 if(!['/login','/record'].includes(path))return send(404)
 const ip=secure?req.headers['x-real-ip']||req.socket.remoteAddress:req.socket.remoteAddress
 const id=ip+path
 if(!rates.has(id)||rates.get(id).until<Date.now())rates.set(id,{n:0,until:Date.now()+600000})
 if(++rates.get(id).n>(path==='/login'?8:50))return send(429)
 if(path==='/login'){
 if(typeof x.password!=='string'||!timingSafeEqual(scryptSync(x.password,process.env.SALT,32),hash))return send(401)
 const t=random();sessions.set(t,{until:Date.now()+1800000})
 res.setHeader('Set-Cookie','ghar='+t+'; HttpOnly; Path=/; SameSite=Strict; Max-Age=1800'+(secure?'; Secure':''))
 return send(200)}
 const {cn,chn,size,count,consent}=x
 if(Object.keys(x).length!==5||consent!==true||!chn||![cn,chn].every(v=>typeof v==='string'&&/^[a-zA-Z0-9/._-]{0,30}$/.test(v))||!Number.isInteger(size)||size<1||size>100||!Number.isInteger(count)||count<0||count>size*40)return send(400)
 const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv)
 const data=Buffer.concat([cipher.update(JSON.stringify({cn,chn,size,count,time:Date.now(),consent})),cipher.final()])
 fs.writeFileSync(dir+random()+'.enc',Buffer.concat([iv,cipher.getAuthTag(),data]),{flag:'wx',mode:0o600})
 send(201)
 }catch{send(500)}
}).listen(3000,'127.0.0.1')
