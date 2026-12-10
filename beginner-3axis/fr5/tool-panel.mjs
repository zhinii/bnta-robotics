import {PRESETS,ToolStore,validateTool,modelTip,tcpPose} from './tooling.mjs';
import {parseToolModel,MAX_FILE_BYTES,disposeModel} from './tool-models.mjs';
import {assetHash,localId} from './tool-hash.mjs';
export function createToolPanel({session,scene,t,touch,editNumbers,onChange,notice,isMonitor}){
 const $=id=>document.getElementById(id),store=new ToolStore(),assets=new Map();let saved=[],loading=false,optionsKey='',fieldKey='',picked=false;
 const busy=()=>loading||session.busy||session.recording||!!session.program.steps.length||isMonitor();
 const report=e=>notice(['invalidTool','toolLocked','modelTooLarge','modelFormat','geometryOnly','invalidModel','storageError','toolTooLarge','missingTool'].includes(e.message)?e.message:'invalidTool',true);
 async function getModel(tool){if(tool.kind!=='custom')return null;let asset=assets.get(tool.assetId);if(!asset){asset=await store.asset(tool.assetId);if(!asset)throw Error('missingTool');assets.set(tool.assetId,asset);}const parsed=await parseToolModel(asset.bytes,asset.format);const a=parsed.bounds,b=tool.bounds;if(a.min.some((v,i)=>Math.abs(v-b.min[i])>1e-6)||a.max.some((v,i)=>Math.abs(v-b.max[i])>1e-6)){disposeModel(parsed.model);throw Error('invalidTool');}return parsed.model;}
 function changed(){fieldKey='';onChange();}
 async function apply(next,model){if(busy())throw Error('toolLocked');next=validateTool(next);const geometry=model===undefined?await getModel(next):model;session.setTool(next);scene?.tools.setTool(next,geometry);picked=false;changed();}
 function edit(next){if(busy())throw Error('toolLocked');next=validateTool(next);session.setTool(next);scene?.tools.setTool(next,previewClone());changed();}
 // Keep the original normalized upload in memory; each scene instance owns its copy.
 let sourceModel=null,sourceId=null;
 const previewClone=()=>sourceModel?cloneGeometry(sourceModel):null;
 function cloneGeometry(root){const copy=root.clone(true);copy.traverse(n=>{if(n.isMesh){n.geometry=n.geometry.clone();n.material=n.material.clone();}});return copy;}
 async function setSource(tool){const parsed=await getModel(tool);if(sourceModel)disposeModel(sourceModel);sourceModel=parsed;sourceId=tool.assetId;return previewClone();}
 async function select(tool){if(busy())throw Error('toolLocked');loading=true;render();try{const next=validateTool(tool),model=await setSource(next);loading=false;await apply(next,model);notice('toolChanged');}finally{loading=false;render();}}
 $('tool-select').onchange=()=>{const tool=[...PRESETS,...saved].find(x=>x.id===$('tool-select').value);if(tool)select(tool).catch(report);};
 $('tool-upload').onclick=()=>$('tool-file').click();
 $('tool-file').onchange=async()=>{
  const file=$('tool-file').files[0];$('tool-file').value='';if(!file)return;
  try{if(busy())throw Error('toolLocked');loading=true;render();if(file.size>MAX_FILE_BYTES)throw Error('modelTooLarge');const format=file.name.split('.').pop().toLowerCase();if(!['stl','obj','glb'].includes(format))throw Error('modelFormat');const bytes=await file.arrayBuffer(),parsed=await parseToolModel(bytes,format),hash=await assetHash(bytes);
   const tool=validateTool({id:localId(),kind:'custom',name:[file.name.slice(0,100),file.name.slice(0,100)],tcp:[0,0,0,0,0,0],placement:[0,0,0,0,0,0],units:format==='glb'?'m':'mm',scale:1,bounds:parsed.bounds,assetId:hash});tool.tcp=[...modelTip(tool),0,0,0];
   assets.set(hash,{id:hash,bytes,format,filename:file.name});if(sourceModel)disposeModel(sourceModel);sourceModel=parsed.model;sourceId=hash;loading=false;await apply(tool,previewClone());
   try{await store.putAsset(assets.get(hash));await store.save(tool);saved=await store.list();notice('toolUploaded');}catch{notice('storageError',true);}
  }catch(e){report(e);}finally{loading=false;render();}
 };
 const updateFrom=(key,inputs)=>{const values=inputs.map(el=>Number(el.value));if(inputs.some(el=>el.value.trim()==='')||values.some(v=>!Number.isFinite(v)))throw Error('invalidTool');const tool=structuredClone(session.tool);tool[key]=values;edit(tool);};
 const fields=(id,key)=>{const inputs=['X','Y','Z','Rx','Ry','Rz'].map((label,i)=>{const wrapper=document.createElement('label'),caption=document.createElement('span'),input=document.createElement('input');caption.textContent=label+' · '+(i<3?'mm':'°');input.type='number';input.id=id+'-'+i;input.step=.1;input.min=i<3?-1500:-360;input.max=i<3?1500:360;input.readOnly=touch;input.inputMode=touch?'none':'decimal';input.setAttribute('aria-label',(key==='tcp'?'TCP ':'Mount ')+label);input.onchange=()=>{try{updateFrom(key,inputs);}catch(e){report(e);fieldKey='';render();}};input.onclick=()=>{if(!touch||busy())return;const before=structuredClone(session.tool);editNumbers(inputs,i,t(key==='tcp'?'tcpOffset':'mounting'),()=>updateFrom(key,inputs),()=>edit(before));};wrapper.append(caption,input);$(id).append(wrapper);return input;});return inputs;};
 const tcpInputs=fields('tcp-fields','tcp'),mountInputs=fields('mount-fields','placement');
 $('tool-scale').onchange=()=>{try{edit({...session.tool,scale:Number($('tool-scale').value)});}catch(e){report(e);fieldKey='';render();}};
 $('tool-scale').readOnly=touch;$('tool-scale').inputMode=touch?'none':'decimal';$('tool-scale').onclick=()=>{if(!touch||busy())return;const before=structuredClone(session.tool);editNumbers([$('tool-scale')],0,t('modelScale'),()=>edit({...session.tool,scale:Number($('tool-scale').value)}),()=>edit(before));};
 $('tool-units').onchange=()=>{try{edit({...session.tool,units:$('tool-units').value});}catch(e){report(e);fieldKey='';render();}};
 $('tcp-zero').onclick=()=>{try{edit({...session.tool,tcp:[0,0,0,0,0,0]});notice('tcpZeroed');}catch(e){report(e);}};
 $('tcp-tip').onclick=()=>{try{edit({...session.tool,tcp:[...modelTip(session.tool),...session.tool.tcp.slice(3)]});notice('toolChanged');}catch(e){report(e);}};
 $('tcp-pick').onclick=()=>{if(busy())return;picked=!picked;scene?.tools.setPick(picked);if(picked)scene?.tools.focus();notice(picked?'pickHelp':'ready');render();};
 scene?.tools.onPick(point=>{if(busy())return;try{edit({...session.tool,tcp:[...point.map(v=>+v.toFixed(2)),...session.tool.tcp.slice(3)]});picked=false;notice('tcpPicked');}catch(e){report(e);}});
 $('tool-focus').onclick=()=>scene?.tools.focus();
 $('workspace-set-zero').onclick=()=>{if(session.busy||isMonitor())return;session.setZero(tcpPose(session.q,session.tool).tip);changed();notice('workspaceZeroSet');};
 $('workspace-reset-zero').onclick=()=>{if(session.busy||isMonitor())return;session.setZero([0,0,0]);changed();notice('workspaceZeroReset');};
 $('tool-save').onclick=async()=>{try{if(busy())throw Error('toolLocked');const name=$('tool-name').value.trim().slice(0,100);if(!name)throw Error('invalidTool');const tool=validateTool({...session.tool,id:session.tool.id.startsWith('local:')?session.tool.id:localId(),name:[name,name]});if(tool.assetId)await store.putAsset(assets.get(tool.assetId)||await store.asset(tool.assetId));await store.save(tool);saved=await store.list();session.setTool(tool);changed();notice('toolSaved');}catch(e){report(e);}};
 $('tool-delete').onclick=()=>{$('delete-tool-dialog').showModal();};
 $('delete-tool-dialog').onclose=async()=>{if($('delete-tool-dialog').returnValue!=='delete')return;try{if(busy())throw Error('toolLocked');const tool=session.tool;await store.remove(tool);saved=await store.list();await select(PRESETS[0]);notice('toolDeleted');}catch(e){report(e);}};
 async function loadProgramTool(tool){const next=validateTool(tool);const model=await setSource(next);scene?.tools.setTool(next,model);fieldKey='';}
 function render(){
  const lock=busy(),tool=session.tool,key=JSON.stringify([t('tools'),saved.map(s=>[s.id,s.name]),tool.id]);
  if(key!==optionsKey){optionsKey=key;$('tool-select').replaceChildren();for(const item of [...PRESETS,...saved,...(![...PRESETS,...saved].some(s=>s.id===tool.id)?[tool]:[])]){const o=document.createElement('option');o.value=item.id;o.textContent=item.name[document.documentElement.lang==='zh-CN'?1:0];$('tool-select').append(o);}}$('tool-select').value=tool.id;
  const formKey=JSON.stringify([tool,t('tools')]);if(formKey!==fieldKey){fieldKey=formKey;tcpInputs.forEach((el,i)=>el.value=Number(tool.tcp[i].toFixed(2)));mountInputs.forEach((el,i)=>el.value=Number(tool.placement[i].toFixed(2)));$('tool-units').value=tool.units;$('tool-scale').value=tool.scale;$('tool-name').value=tool.name[document.documentElement.lang==='zh-CN'?1:0];}
  for(const [inputs,key]of [[tcpInputs,'tcpOffset'],[mountInputs,'mounting']])inputs.forEach((el,i)=>el.setAttribute('aria-label',t(key)+' '+['X','Y','Z','Rx','Ry','Rz'][i]));
  for(const el of $('tools-panel').querySelectorAll('input,select,button'))el.disabled=lock;
  $('tool-focus').disabled=!scene?.ready;$('workspace-set-zero').disabled=$('workspace-reset-zero').disabled=loading||session.busy||isMonitor();$('tcp-pick').disabled=$('tcp-tip').disabled=lock||tool.kind==='bare';$('tool-delete').disabled=lock||!saved.some(s=>s.id===tool.id);$('tcp-pick').setAttribute('aria-pressed',String(picked));
  $('tool-lock').hidden=!lock;$('tool-lock').textContent=t(loading?'toolLoading':isMonitor()?'readOnly':'toolLocked');$('workspace-origin').textContent=session.workspaceZero.map((v,i)=>`${'XYZ'[i]} ${v.toFixed(1)}`).join(' · ')+' mm';
  $('tool-summary').textContent=tool.name[document.documentElement.lang==='zh-CN'?1:0];$('coordinates-summary').textContent=t(session.workspaceZero.some(v=>Math.abs(v)>.001)?'workspaceCoordinates':'baseCoordinates');
 }
 const initialized=store.list().then(list=>{saved=list.filter(item=>{try{validateTool(item);return true;}catch{return false;}});render();}).catch(()=>notice('storageError',true));
 return {async snapshot(){await initialized;const profiles=[...saved];if(!profiles.some(p=>p.id===session.tool.id))profiles.push(structuredClone(session.tool));const ids=new Set(profiles.map(p=>p.assetId).filter(Boolean)),files=[];for(const id of ids){const a=assets.get(id)||await store.asset(id);if(!a)throw Error('missingTool');files.push(a);}return {profiles,assets:files};},
 async restoreLibrary(profiles,files,tool,source){if(sourceModel)disposeModel(sourceModel);sourceModel=source?cloneGeometry(source):null;sourceId=tool.assetId;for(const [id,a]of files)assets.set(id,a);saved=[...new Map([...saved,...profiles].map(p=>[p.id,p])).values()];scene?.tools.setTool(tool,previewClone());fieldKey='';picked=false;let persisted=true;try{for(const p of profiles){if(p.assetId)await store.putAsset(assets.get(p.assetId));await store.save(p);}}catch{persisted=false;}return persisted;},
 render,refresh(){fieldKey='';render();},loadProgramTool,get loading(){return loading;},async validateProgramTool(tool){const m=await getModel(tool);if(m)disposeModel(m);},cancelPick(){picked=false;scene?.tools.setPick(false);}};
}
