import {referencedObjects} from './clarification.mjs?v=rulers-20261210-1';

// One definition drives the drawn scales, scene context and placement checks.
// Ruler readings are surface-local distances, never robot X coordinates.
export function surfaceRulers(desk,shelf){
  const frame=(min,max,y,z,labelEvery)=>({axis:'x',zero:min,direction:1,length:max-min,front:y,z,labelEvery,units:'mm',defaultAlignment:'centre'});
  return {
    desk:frame(desk.min[0],desk.max[0],desk.min[1]+1,.3,100),
    shelf:frame(shelf.position[0]-shelf.size[0]/2,shelf.position[0]+shelf.size[0]/2,shelf.position[1]-shelf.size[1]/2+1,shelf.position[2]+shelf.size[2]/2+.4,50),
  };
}
export const rulerX=(frame,mark)=>frame.zero+frame.direction*mark;
export const rulerReading=(frame,x)=>(x-frame.zero)/frame.direction;
const prose=m=>m.content.split(/\n(?:Executed actions|Actual scene|Unexecuted request):/)[0];
const round=n=>+n.toFixed(1);
const surfaceName=(surface,zh)=>surface==='shelf'?(zh?'整理架':'shelf'):(zh?'桌子':'desk');
const alignmentName=(alignment,zh)=>({centre:zh?'中心':'centre',left:zh?'左边缘':'left edge',right:zh?'右边缘':'right edge'})[alignment];

export function rulerRequest(question,scene,history=[],language='en'){
  const zh=language==='zh',q=question.trim(),ask=reply=>({reply,actions:[]});
  // These are distinct requests: move TO a mark; move BY a distance; use robot X/Y.
  if(/\b(?:don't|do not|never|not|without|by|joint|axis|degrees?|deg|[xyz])\b|°|\d\s*度|不要|别|不能|关节|轴/iu.test(q)||/^(?:what|where|why|how|is|are)\b|^(?:为什么|哪里|在哪|多少)/iu.test(q))return null;
  const verb=/\b(?:move|put|place|set|slide|shift|position|align)\b|移|放|摆|对齐/iu.test(q);
  const numbers=[...q.matchAll(/[+-]?\d+(?:\.\d+)?/g)];
  if(!verb||numbers.length!==1)return null;
  const n=numbers[0],before=q.slice(0,n.index),after=q.slice(n.index+n[0].length);
  if(!/(?:\b(?:to|at|on|with)\s+(?:the\s+)?|(?:到|在|至|对齐)[^\d]{0,20})$/iu.test(before))return null;
  const mark=Number(n[0])*(/^\s*(?:cm\b|centimet(?:re|er)s?\b|厘米|公分)/iu.test(after)?10:1);
  const mentions=referencedObjects(q,scene);
  if(mentions.length>1)return null; // Multiple-object jobs stay with the agent.
  let object=mentions[0];
  if(!object&&scene.held)object=scene.objects.find(o=>o.id===scene.held);
  if(!object)for(const message of [...history].reverse()){
    const refs=referencedObjects(prose(message),scene);
    if(refs.length){if(refs.length===1)object=refs[0];break;}
  }
  if(!object)return ask(zh?'你想把哪个物品对齐这个刻度？':'Which item should I line up with that ruler mark?');
  const shelf=/\b(?:shelf|organizer|organiser)\b|整理架|书架|搁板/iu.test(q),desk=/\b(?:desk|table)\b|桌/iu.test(q);
  if(shelf&&desk)return ask(zh?'你指整理架上的尺，还是桌边的尺？':'Do you mean the shelf ruler or the desk ruler?');
  const surface=shelf?'shelf':desk?'desk':object.onShelf?'shelf':object.location==='desk'?'desk':null;
  if(!surface||!scene.rulers?.[surface])return ask(zh?'用整理架上的尺，还是桌边的尺？':'Should I use the shelf ruler or the desk ruler?');
  const frame=scene.rulers[surface];
  if(mark<0||mark>frame.length)return ask(zh?`${surfaceName(surface,true)}的刻度范围是 0–${frame.length} 毫米。你想选哪个刻度？`:`The ${surfaceName(surface,false)} ruler runs from 0 to ${frame.length} mm. Which mark would you like?`);
  const edge=/\bedge\b|边缘/iu.test(q),left=/\bleft\s+edge\b|左边缘/iu.test(q),right=/\bright\s+edge\b|右边缘/iu.test(q);
  if(edge&&!left&&!right)return ask(zh?'把物品的左边缘还是右边缘对齐刻度？':'Should I line up its left edge or its right edge with the mark?');
  const alignment=left?'left':right?'right':'centre';
  const offset=alignment==='centre'?0:object.bounds[alignment==='left'?'low':'high'][0]-object.position[0];
  const sameSurface=surface==='shelf'?object.onShelf:object.location==='desk';
  const shelfObject=scene.obstacles.find(o=>o.surface);
  const y=sameSurface?object.position[1]:surface==='shelf'?shelfObject.position[1]:scene.pickup?.position?.[1]??object.origin?.[1]??object.position[1];
  const goal={kind:'ruler-mark',objects:[object.id],surface,mark,alignment,position:[rulerX(frame,mark)-offset,y]};
  const complex=/\b(?:and|then|after|rotate|turn|stand|flip|pick|drop|release|upright|flat|spine|front|back|top|from|facing|sideways|angle|circle|dance|wave|around|lift)\b|旋转|转动|直立|竖|横|书脊|倒|拿|扔|松开|前面|后面|上面|然后|并且/iu.test(q);
  // Do not silently discard an orientation request when aligning an edge.
  if(complex&&alignment!=='centre')return ask(zh?'先调整朝向，还是保持现在的朝向并对齐边缘？':'Should I change its orientation first, or keep this orientation and line up the edge?');
  return {goal,direct:!complex};
}

export function rulerProposal(goal,scene,language='en'){
  const zh=language==='zh',object=scene.objects.find(o=>o.id===goal.objects[0]),name=zh?object.zh:object.name;
  try{checkRulerOutcome(goal,scene);return {goal,reply:zh?`${name}的${alignmentName(goal.alignment,true)}已经对齐${surfaceName(goal.surface,true)}上 ${goal.mark} 毫米的刻度。`:`The ${name}’s ${alignmentName(goal.alignment,false)} is already at the ${goal.mark} mm mark on the ${surfaceName(goal.surface,false)} ruler.`,actions:[]};}catch{}
  return {goal,reply:zh?`我会把${name}的${alignmentName(goal.alignment,true)}对齐${surfaceName(goal.surface,true)}上 ${goal.mark} 毫米的刻度。`:`I’ll line up the ${name}’s ${alignmentName(goal.alignment,false)} with the ${goal.mark} mm mark on the ${surfaceName(goal.surface,false)} ruler.`,actions:[{type:'transfer',object:object.id,position:goal.position,surface:goal.surface}]};
}

export function enforceRulerGoal(response,goal,scene,language){
  if(!response.actions.length)return response;
  let held=scene.held,index=-1;
  response.actions.forEach((a,i)=>{if(a.type==='pick')held=a.object;if(['place','transfer'].includes(a.type)&&(a.object||held)===goal.objects[0])index=i;if(['place','transfer','drop','release'].includes(a.type))held=null;});
  if(index<0)throw Error('taskMismatch');
  const actions=response.actions.map(a=>({...a}));
  const {orientation,posture,approach}=actions[index];
  actions[index]={type:'transfer',object:goal.objects[0],position:goal.position,surface:goal.surface,...(orientation?{orientation}:{}),...(posture?{posture}:{}),...(approach?{approach}:{})};
  return {...response,actions,goal,after:undefined};
}
export function checkRulerOutcome(goal,result){
  const object=result.objects.find(o=>o.id===goal.objects[0]),frame=result.rulers?.[goal.surface];
  const x=goal.alignment==='centre'?object?.position[0]:object?.bounds?.[goal.alignment==='left'?'low':'high'][0];
  if(!frame||!Number.isFinite(x)||result.held===object.id||Math.abs(rulerReading(frame,x)-goal.mark)>.5||Math.abs(object.position[1]-goal.position[1])>.5||(goal.surface==='shelf'?!object.onShelf:object.location!=='desk'))throw Object.assign(Error('taskMismatch'),{detail:{goal,reason:'The checked object location does not match the requested visible ruler mark.'}});
}
export function rulerCompletion(goal,result,language='en'){
  if(goal?.kind!=='ruler-mark')return null;
  checkRulerOutcome(goal,result);
  const zh=language==='zh',o=result.objects.find(o=>o.id===goal.objects[0]);
  const x=goal.alignment==='centre'?o.position[0]:o.bounds[goal.alignment==='left'?'low':'high'][0],mark=round(rulerReading(result.rulers[goal.surface],x));
  return zh?`${o.zh}的${alignmentName(goal.alignment,true)}现在对齐${surfaceName(goal.surface,true)}上 ${mark} 毫米的刻度。`:`The ${o.name}’s ${alignmentName(goal.alignment,false)} is now at the ${mark} mm mark on the ${surfaceName(goal.surface,false)} ruler.`;
}
