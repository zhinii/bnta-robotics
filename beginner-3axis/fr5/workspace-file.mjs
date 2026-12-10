import {PROFILE,validJoints} from './profile.mjs';
import {parseProgram} from './session.mjs';
import {validateTool} from './tooling.mjs';
import {validateObject,MAX_OBJECTS} from './environment.mjs';
import {assetHash} from './tool-hash.mjs';
import {MAX_FILE_BYTES} from './tool-models.mjs';
export const MAX_WORKSPACE_BYTES=72*1024*1024,MAX_ASSET_BYTES=50*1024*1024;
const encode=bytes=>{let s='';const a=new Uint8Array(bytes);for(let i=0;i<a.length;i+=32768)s+=String.fromCharCode(...a.subarray(i,i+32768));return btoa(s);};
const decode=s=>{if(typeof s!=='string'||s.length>Math.ceil(MAX_FILE_BYTES/3)*4||s.length%4||!/^[A-Za-z0-9+/]*={0,2}$/.test(s))throw Error('invalidWorkspace');const raw=atob(s),a=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)a[i]=raw.charCodeAt(i);return a.buffer;};
export async function packWorkspace(state,assets){
 if(state.tools.length>100||state.objects.length>MAX_OBJECTS)throw Error('workspaceTooLarge');
 const unique=new Map(assets.map(a=>[a.id,a]));if([...unique.values()].reduce((n,a)=>n+a.bytes.byteLength,0)>MAX_ASSET_BYTES)throw Error('workspaceTooLarge');
 const file={schema:'bnta.fr5.workspace/1',profile:PROFILE,...structuredClone(state),assets:[...unique.values()].map(a=>({id:a.id,format:a.format,filename:a.filename,data:encode(a.bytes)}))};return JSON.stringify(file);
}
export async function unpackWorkspace(raw){
 if(typeof raw!=='string'||raw.length>MAX_WORKSPACE_BYTES)throw Error('invalidWorkspace');let v;try{v=JSON.parse(raw);}catch{throw Error('invalidWorkspace');}
 if(v?.schema!=='bnta.fr5.workspace/1'||v.profile!==PROFILE||!validJoints(v.q)||!validJoints(v.planned)||!['joints','xyz'].includes(v.control)||!Array.isArray(v.objects)||v.objects.length>MAX_OBJECTS||!Array.isArray(v.tools)||v.tools.length>100||!Array.isArray(v.assets)||v.assets.length>112||![10,25,45].includes(v.speed)||!['en','zh'].includes(v.language))throw Error('invalidWorkspace');
 // A saved editing state may contain a blocked pose/program. Restore it stopped;
 // path checks still gate every Move / Replay using the restored geometry.
 const program=parseProgram(v.program,{skipCollision:true}),objects=v.objects.map(validateObject),tools=v.tools.map(validateTool);
 if(new Set(objects.map(o=>o.id)).size!==objects.length||new Set(tools.map(o=>o.id)).size!==tools.length)throw Error('invalidWorkspace');
 const camera=v.camera;if(!camera||!['position','target'].every(k=>Array.isArray(camera[k])&&camera[k].length===3&&camera[k].every(x=>Number.isFinite(x)&&Math.abs(x)<=100000))||Math.hypot(...camera.position.map((x,i)=>x-camera.target[i]))<10)throw Error('invalidWorkspace');
 let total=0;const assets=new Map();for(const a of v.assets){if(!a||!/^[a-f0-9]{64}$/.test(a.id)||assets.has(a.id)||!['stl','obj','glb'].includes(a.format)||typeof a.filename!=='string'||a.filename.length>255)throw Error('invalidWorkspace');const bytes=decode(a.data);total+=bytes.byteLength;if(!bytes.byteLength||bytes.byteLength>MAX_FILE_BYTES||total>MAX_ASSET_BYTES||await assetHash(bytes)!==a.id)throw Error('invalidWorkspace');assets.set(a.id,{id:a.id,format:a.format,filename:a.filename,bytes});}
 for(const o of [...objects,...tools,program.tool])if(o.assetId&&!assets.has(o.assetId))throw Error('invalidWorkspace');
 return {q:[...v.q],planned:[...v.planned],control:v.control,program,objects,tools,assets,speed:v.speed,language:v.language,camera:structuredClone(camera)};
}
export function waypointCSV(program){
 const rows=[['sequence','role','J1_deg','J2_deg','J3_deg','J4_deg','J5_deg','J6_deg'],[0,'start',...program.start.q],...program.steps.map((s,i)=>[i+1,'move',...s.q])];return rows.map(r=>r.join(',')).join('\r\n')+'\r\n';
}
