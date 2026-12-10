import {validateObject,prepareObject,repositionObject,boxModel,MAX_OBJECTS,MAX_ENV_TRIANGLES} from './environment.mjs';
import {parseToolModel,MAX_FILE_BYTES,disposeModel} from './tool-models.mjs';
import {assetHash,localId} from './tool-hash.mjs';
export function cloneModel(root){const copy=root.clone(true);copy.traverse(n=>{if(n.isMesh){n.geometry=n.geometry.clone();n.material=n.material.clone();}});return copy;}
export function createEnvironmentPanel({session,scene,world,t,touch,editNumbers,notice,onChange,isLocked}){
 const $=id=>document.getElementById(id);let objects=[],assets=new Map(),selected=null,loading=false,key='';
 const busy=()=>loading||session.busy||session.recording||isLocked(),current=()=>objects.find(o=>o.data.id===selected);
 function publish(){world.setObjects(objects);scene?.setEnvironment(objects);session.result='ready';session.elapsed=0;session.completed=0;session.moves=0;key='';onChange();}
 function report(e){notice(['modelTooLarge','modelFormat','geometryOnly','invalidModel','environmentLimit','environmentTooLarge','environmentBusy','invalidEnvironment'].includes(e.message)?e.message:'invalidEnvironment',true);key='';render();}
 const triangles=()=>objects.reduce((n,o)=>n+o.body.geometry.attributes.position.count/3,0);
 function add(data,model){if(objects.length>=MAX_OBJECTS){disposeModel(model);throw Error('environmentLimit');}const object=prepareObject(data,model);if(triangles()+object.body.geometry.attributes.position.count/3>MAX_ENV_TRIANGLES){object.body.geometry.dispose();disposeModel(model);throw Error('environmentLimit');}objects.push(object);selected=data.id;publish();notice('environmentAdded');}
 const defaults=(kind,name)=>({id:localId(),kind,name,pose:[-350,400,0,0,0,0],units:'mm',scale:1,collision:true,locked:false,assetId:null,size:kind==='box'?[250,100,300]:null});
 $('environment-add-box').onclick=()=>{try{if(busy())return;const d=defaults('box',t('environmentBox')+' '+(objects.length+1));add(d,boxModel(d.size));}catch(e){report(e);}};
 $('environment-upload').onclick=()=>$('environment-file').click();
 $('environment-file').onchange=async()=>{const file=$('environment-file').files[0];$('environment-file').value='';if(!file||busy())return;loading=true;render();notice('environmentLoading');let parsed=null;try{if(file.size>MAX_FILE_BYTES)throw Error('modelTooLarge');if(objects.length>=MAX_OBJECTS)throw Error('environmentLimit');const format=file.name.split('.').pop().toLowerCase(),bytes=await file.arrayBuffer();parsed=await parseToolModel(bytes,format);const id=await assetHash(bytes),data={...defaults('model',file.name.slice(0,100)),assetId:id,units:format==='glb'?'m':'mm'};add(data,parsed.model);parsed=null;assets.set(id,{id,bytes,format,filename:file.name.slice(0,255)});}catch(e){if(parsed)disposeModel(parsed.model);report(e);}finally{loading=false;render();}};
 $('environment-select').onchange=()=>{selected=$('environment-select').value;key='';render();scene?.highlightEnvironment(selected,null);};
 function edit(patch){if(busy())throw Error('environmentBusy');const o=current();if(!o)return;if(o.data.locked&&Object.keys(patch).some(k=>k!=='locked'))throw Error('environmentBusy');const next=validateObject({...o.data,...patch});if(patch.size){const replacement=prepareObject(next,boxModel(next.size)),i=objects.indexOf(o);objects[i]=replacement;scene?.setEnvironment(objects);disposeObject(o);}else repositionObject(o,next);publish();notice('environmentChanged');}
 function disposeObject(o){o.body.geometry.dispose();disposeModel(o.model);}
 function numericFields(id,labels,keyName){const inputs=labels.map((label,i)=>{const wrapper=document.createElement('label'),span=document.createElement('span'),input=document.createElement('input');span.textContent=label+' · '+(i<3?'mm':'°');input.type='number';input.step=1;input.id=id+'-'+i;input.readOnly=touch;input.inputMode=touch?'none':'decimal';input.setAttribute('aria-label',label);wrapper.append(span,input);$(id).append(wrapper);return input;});const apply=()=>{if(inputs.some(i=>!i.value.trim()))throw Error('invalidEnvironment');edit({[keyName]:inputs.map(i=>Number(i.value))});};inputs.forEach((input,index)=>{input.onchange=()=>{try{apply();}catch(e){report(e);}};input.onclick=()=>{if(!touch||busy()||current()?.data.locked)return;const before=structuredClone(current().data);editNumbers(inputs,index,t(keyName==='pose'?'objectPosition':'boxSize'),apply,()=>edit({[keyName]:before[keyName]}));};});return inputs;}
 const poseInputs=numericFields('environment-pose',['X','Y','Z','Rx','Ry','Rz'],'pose'),sizeInputs=numericFields('environment-size',['X','Y','Z'],'size');
 $('environment-name').onchange=()=>{try{edit({name:$('environment-name').value});}catch(e){report(e);}};
 for(const [id,prop]of [['environment-lock','locked'],['environment-collision','collision']])$(id).onchange=()=>{try{edit({[prop]:$(id).checked});}catch(e){report(e);}};
 $('environment-units').onchange=()=>{try{edit({units:$('environment-units').value});}catch(e){report(e);}};
 const scale=$('environment-scale');scale.readOnly=touch;scale.inputMode=touch?'none':'decimal';const applyScale=()=>edit({scale:Number(scale.value)});scale.onchange=()=>{try{applyScale();}catch(e){report(e);}};scale.onclick=()=>{if(!touch||busy()||current()?.data.locked)return;const before=current().data.scale;editNumbers([scale],0,t('modelScale'),applyScale,()=>edit({scale:before}));};
 $('environment-delete').onclick=()=>{if(busy()||current()?.data.locked)return;const old=current();objects=objects.filter(o=>o!==old);selected=objects[0]?.data.id||null;publish();if(old)disposeObject(old);notice('environmentRemoved');};
 $('environment-focus').onclick=()=>{const o=current();if(o)scene?.focusBounds(o.worldBox);};
 function render(){
  const o=current(),d=o?.data,disabled=busy(),nextKey=JSON.stringify([objects.map(o=>o.data),selected,t('environmentTab')]);
  if(key!==nextKey){key=nextKey;const select=$('environment-select');select.replaceChildren();if(!objects.length){const opt=document.createElement('option');opt.textContent=t('noEnvironment');select.append(opt);}for(const o of objects){const opt=document.createElement('option');opt.value=o.data.id;opt.textContent=o.data.name;select.append(opt);}if(selected)select.value=selected;
   if(d){$('environment-name').value=d.name;poseInputs.forEach((el,i)=>el.value=d.pose[i]);sizeInputs.forEach((el,i)=>el.value=d.size?.[i]||0);$('environment-units').value=d.units;scale.value=d.scale;$('environment-lock').checked=d.locked;$('environment-collision').checked=d.collision;}
  }
  $('environment-edit').hidden=!o;$('environment-empty').hidden=!!o;$('environment-size-section').hidden=d?.kind!=='box';$('environment-scale-section').hidden=d?.kind!=='model';
  for(const el of $('environment-panel').querySelectorAll('input,button,select'))el.disabled=disabled;
  for(const el of $('environment-edit').querySelectorAll('input,button,select'))el.disabled=disabled||!d||d.locked;
  $('environment-lock').disabled=disabled||!d;$('environment-focus').disabled=!o||!scene?.ready;
  poseInputs.forEach((el,i)=>el.setAttribute('aria-label',t('objectPosition')+' '+['X','Y','Z','Rx','Ry','Rz'][i]));sizeInputs.forEach((el,i)=>el.setAttribute('aria-label',t('boxSize')+' '+['X','Y','Z'][i]));
  $('environment-count').textContent=`${objects.length} / ${MAX_OBJECTS} · ${triangles()<1000?triangles():Math.round(triangles()/1000)+'k'} / 400k △`;
  $('environment-busy').hidden=!disabled;$('environment-busy').textContent=t(loading?'environmentLoading':'environmentBusy');
 }
 return {render,get loading(){return loading;},get selected(){return selected;},data(){return objects.map(o=>structuredClone(o.data));},assets(){const ids=new Set(objects.map(o=>o.data.assetId));return [...assets.values()].filter(a=>ids.has(a.id));},
  replace(prepared,nextAssets){const old=objects;objects=prepared;assets=new Map(nextAssets);selected=objects[0]?.data.id||null;publish();old.forEach(disposeObject);},
  async prepare(data,models){const prepared=[];try{for(const d of data){prepared.push(prepareObject(d,d.kind==='box'?boxModel(d.size):cloneModel(models.get(d.assetId).model)));}if(prepared.reduce((n,o)=>n+o.body.geometry.attributes.position.count/3,0)>MAX_ENV_TRIANGLES)throw Error('environmentLimit');return prepared;}catch(e){prepared.forEach(disposeObject);throw e;}}
 };
}
