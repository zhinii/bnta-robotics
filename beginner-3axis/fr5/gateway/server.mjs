// Read-only by construction: no route can command motion, enable servos,
// acknowledge faults, set IO, run programs, or control a gripper.
import http from 'node:http';
import {readFile,realpath,stat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {timingSafeEqual} from 'node:crypto';
import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import {HOME,fk} from '../profile.mjs';
import {validateTelemetry} from '../session.mjs';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'../..');
export function sdkReader({python='python',controller,softwareVersion='unverified'}){
 if(!/^(10\.(?:\d{1,3}\.){2}\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})$/.test(controller)||controller.split('.').some(n=>+n>255))throw Error('Use an explicitly configured private controller IPv4 address.');
 const child=spawn(python,[path.join(here,'fairino_readonly.py'),controller],{stdio:['pipe','pipe','pipe'],windowsHide:true});
 let pending=null,failed=false;
 createInterface({input:child.stdout}).on('line',line=>{if(!line.startsWith('BNTA_STATUS '))return;const p=pending;pending=null;if(!p)return;clearTimeout(p.timer);try{const result=JSON.parse(line.slice(12));if(!result.ok)throw Error('SDK read failed');p.resolve({...result.status,softwareVersion});}catch{p.reject(Error('SDK read failed'));}});
 child.stderr.on('data',()=>{}); // SDK diagnostics may contain network details; never echo to clients.
 const failure=()=>{failed=true;if(pending){clearTimeout(pending.timer);pending.reject(Error('SDK unavailable'));pending=null;}};child.on('error',failure);child.on('exit',failure);
 return {read(){if(failed)return Promise.reject(Error('SDK unavailable'));if(pending)return pending.promise;let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});const timer=setTimeout(()=>{failure();child.kill();},1400);pending={resolve,reject,promise,timer};child.stdin.write('read\n',e=>{if(e)failure();});return promise;},close(){failure();child.kill();}};
}
export function mockReader(){return {async read(){return {schema:'bnta.fr5.telemetry/2',model:'FR5',source:'mock',readOnly:true,motionEnabled:false,joints:[...HOME],flange:[...fk(HOME).tip,...fk(HOME).rpy],faults:[0,0],softwareVersion:'mock',sampledAt:Date.now()};},close(){}};}
export function createGateway({token,reader,host='127.0.0.1'}){
 if(typeof token!=='string'||token.length<24)throw Error('BNTA_FR5_GATEWAY_TOKEN must contain at least 24 characters.');
 const secret=Buffer.from('Bearer '+token),send=(res,status,value)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(value));};
 const server=http.createServer(async(req,res)=>{
  const expected=new Set([host,...(host==='127.0.0.1'?['localhost']:[])]),authority=req.headers.host||'';let url;try{url=new URL(req.url,'http://'+authority);}catch{return send(res,400,{error:'bad_request'});}
  if(!expected.has(url.hostname)||Number(url.port||80)!==server.address().port)return send(res,403,{error:'host_rejected'});
  if(req.headers.origin&&req.headers.origin!=='http://'+authority)return send(res,403,{error:'origin_rejected'});
  if(req.method!=='GET')return send(res,405,{error:'read_only'});
  if(url.pathname.includes('/api/')){
   const supplied=Buffer.from(req.headers.authorization||'');if(supplied.length!==secret.length||!timingSafeEqual(supplied,secret))return send(res,401,{error:'unauthorized'});
   if(url.pathname!=='/beginner-3axis/fr5/api/status')return send(res,404,{error:'read_only'});
   try{const status=validateTelemetry(await reader.read());return send(res,200,status);}catch{return send(res,503,{error:'telemetry_unavailable'});}
  }
  if(url.pathname==='/'){res.writeHead(302,{Location:'/beginner-3axis/fr5/'});res.end();return;}
  try{
   if(!url.pathname.startsWith('/beginner-3axis/'))return send(res,404,{error:'not_found'});
   let relative=decodeURIComponent(url.pathname.slice('/beginner-3axis/'.length));if(!relative||relative.endsWith('/'))relative+='index.html';
   const pieces=relative.split(/[\\/]/);if(pieces.some(s=>s.startsWith('.')||['gateway','tests','tools','server','node_modules'].includes(s)))return send(res,404,{error:'not_found'});
   const file=await realpath(path.resolve(root,relative));if(!file.startsWith(root+path.sep))return send(res,404,{error:'not_found'});
   const mime={'.glb':'model/gltf-binary','.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.jpg':'image/jpeg','.json':'application/json'}[path.extname(file)];if(!mime||!(await stat(file)).isFile())return send(res,404,{error:'not_found'});
   res.writeHead(200,{'Content-Type':mime+'; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'});res.end(await readFile(file));
  }catch{send(res,404,{error:'not_found'});}
 });
 server.on('close',()=>reader.close?.());return server;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const args=process.argv.slice(2),arg=(name,fallback)=>args.includes(name)?args[args.indexOf(name)+1]:fallback;
 const host=arg('--host','127.0.0.1'),port=Number(arg('--port','4235')),controller=arg('--controller');
 if(!/^(127\.0\.0\.1|10\.(?:\d{1,3}\.){2}\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})$/.test(host)||host.split('.').some(n=>+n>255))throw Error('Bind to a specific loopback or private IPv4 interface.');
 if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Invalid port');
 if(args.includes('--mock')&&controller)throw Error('Choose mock or controller, not both.');
 const token=process.env.BNTA_FR5_GATEWAY_TOKEN;if(!token||token.length<24)throw Error('Set BNTA_FR5_GATEWAY_TOKEN (24+ characters).');
 const reader=args.includes('--mock')?mockReader():controller?sdkReader({controller,python:arg('--python','python'),softwareVersion:arg('--software-version','unverified')}):null;
 if(!reader)throw Error('Choose --mock or an explicitly configured --controller address.');
 const server=createGateway({token,reader,host});server.listen(port,host,()=>console.log(`BNTA FR5 ${args.includes('--mock')?'MOCK':'READ ONLY'}: http://${host}:${port}/beginner-3axis/fr5/`));
 const close=()=>server.close(()=>process.exit(0));process.on('SIGINT',close);process.on('SIGTERM',close);
}
