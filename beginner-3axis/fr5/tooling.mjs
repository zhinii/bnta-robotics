// Tool geometry and TCP are independent, both expressed relative to the flange.
import {fk} from './rig.mjs';
import {multiply,transform,rotationFromEuler} from '../challenge-kinematics.mjs';
export const UNITS={mm:1,cm:10,m:1000,in:25.4};
const vector=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(Number.isFinite);
const zero=()=>[0,0,0,0,0,0];
const definitions=[
 ['bare','Bare flange','裸法兰',[0,0,0],null],
 ['probe','Generic probe','通用探针',[0,0,150],{min:[-20,-20,0],max:[20,20,150]}],
 ['suction','Generic suction cup','通用吸盘',[0,0,110],{min:[-32,-32,0],max:[32,32,110]}],
 ['gripper','Generic parallel gripper','通用平行夹爪',[0,0,130],{min:[-42,-24,0],max:[42,24,130]}]
];
export const PRESETS=definitions.map(([kind,en,zh,tip,bounds])=>({id:kind,kind,name:[en,zh],tcp:[...tip,0,0,0],placement:zero(),units:'mm',scale:1,bounds,assetId:null}));
export const bareTool=()=>structuredClone(PRESETS[0]);
export function validateTool(value){
 if(!value||!['bare','probe','suction','gripper','custom'].includes(value.kind)||typeof value.id!=='string'||value.id.length>100||!Array.isArray(value.name)||value.name.length!==2||value.name.some(s=>typeof s!=='string'||!s.trim()||s.length>100))throw Error('invalidTool');
 for(const key of ['tcp','placement'])if(!vector(value[key],6)||value[key].some((v,i)=>Math.abs(v)>(i<3?1500:360)))throw Error('invalidTool');
 if(!Object.hasOwn(UNITS,value.units)||!Number.isFinite(value.scale)||value.scale<=0||value.scale>1000)throw Error('invalidTool');
 let bounds=value.kind==='custom'?value.bounds:PRESETS.find(p=>p.kind===value.kind).bounds;
 if(value.kind==='custom'&&(!/^[a-f0-9]{64}$/.test(value.assetId||'')||!bounds))throw Error('invalidTool');
 if(bounds&&(!vector(bounds.min,3)||!vector(bounds.max,3)||bounds.min.some((v,i)=>v>bounds.max[i])||bounds.max.some((v,i)=>Math.abs(v)>1e7||Math.abs(bounds.min[i])>1e7)))throw Error('invalidTool');
 if(bounds&&Math.hypot(...bounds.max.map((v,i)=>(v-bounds.min[i])*value.scale*UNITS[value.units]))>1500)throw Error('toolTooLarge');
 return {id:value.id,kind:value.kind,name:[...value.name],tcp:[...value.tcp],placement:[...value.placement],units:value.units,scale:value.scale,bounds:bounds?structuredClone(bounds):null,assetId:value.kind==='custom'?value.assetId:null};
}
export function applyTCP(flange,tool=bareTool()){
 const offset=transform(flange.rotation,tool.tcp.slice(0,3));
 return {tip:flange.tip.map((v,i)=>v+offset[i]),rotation:multiply(flange.rotation,rotationFromEuler(tool.tcp.slice(3)))};
}
export const tcpPose=(q,tool)=>applyTCP(fk(q),tool);
export function modelPoint(tool,p){return transform(rotationFromEuler(tool.placement.slice(3)),p.map(v=>v*tool.scale*UNITS[tool.units])).map((v,i)=>v+tool.placement[i]);}
export function toolCorners(tool){if(!tool?.bounds)return [];const {min,max}=tool.bounds;return Array.from({length:8},(_,i)=>modelPoint(tool,[i&1?max[0]:min[0],i&2?max[1]:min[1],i&4?max[2]:min[2]]));}
export function toolFloorCollision(flange,tool){return toolCorners(tool).some(v=>flange.tip[2]+transform(flange.rotation,v)[2]<-.2);}
export function modelTip(tool){if(!tool.bounds)return [0,0,0];const {min,max}=tool.bounds;return modelPoint(tool,[(min[0]+max[0])/2,(min[1]+max[1])/2,max[2]]);}
export const toWorkspace=(p,origin)=>p.map((v,i)=>v-origin[i]);
export const fromWorkspace=(p,origin)=>p.map((v,i)=>v+origin[i]);
export function validateOrigin(v){if(!vector(v,3)||v.some(x=>Math.abs(x)>20000))throw Error('invalidTool');return [...v];}
export function localPoint(flange,world){const d=world.map((v,i)=>v-flange.tip[i]),r=flange.rotation;return [r[0]*d[0]+r[3]*d[1]+r[6]*d[2],r[1]*d[0]+r[4]*d[1]+r[7]*d[2],r[2]*d[0]+r[5]*d[1]+r[8]*d[2]];}

// The library persists locally; session playback and connections still start fresh.
export class ToolStore{
 async db(){if(!this.pending)this.pending=new Promise((resolve,reject)=>{const r=indexedDB.open('bnta-fr5-tools',1);r.onupgradeneeded=()=>{r.result.createObjectStore('profiles',{keyPath:'id'});r.result.createObjectStore('assets',{keyPath:'id'});};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(Error('storageError'));});return this.pending;}
 async access(store,mode,fn){const db=await this.db();return new Promise((resolve,reject)=>{const tx=db.transaction(store,mode),request=fn(tx.objectStore(store));tx.oncomplete=()=>resolve(request.result);tx.onerror=tx.onabort=()=>reject(Error('storageError'));});}
 list(){return this.access('profiles','readonly',s=>s.getAll());}
 save(tool){return this.access('profiles','readwrite',s=>s.put(validateTool(tool)));}
 asset(id){return this.access('assets','readonly',s=>s.get(id));}
 putAsset(asset){return this.access('assets','readwrite',s=>s.put(asset));}
 async remove(tool){await this.access('profiles','readwrite',s=>s.delete(tool.id));if(tool.assetId&&!(await this.list()).some(t=>t.assetId===tool.assetId))await this.access('assets','readwrite',s=>s.delete(tool.assetId));}
}
