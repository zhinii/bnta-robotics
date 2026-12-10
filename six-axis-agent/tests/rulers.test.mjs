import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,snapshot,planActions,RULERS} from '../world.mjs';
import {rulerRequest,rulerProposal,rulerReading,rulerX,rulerCompletion} from '../rulers.mjs';
import {checkTaskOutcome,enforceTaskGoal} from '../task-intent.mjs';
import {askAgent,spatialReply} from '../agent.mjs';
import {precisionCommand} from '../precision-command.mjs';

const fresh=()=>initialState(0,'desk');
const request=(q,s=fresh(),history=[],language='en')=>rulerRequest(q,snapshot(s),history,language);
test('visible ruler zero is the surface left edge, not the robot origin',()=>{
  assert.equal(RULERS.shelf.zero,120);assert.equal(RULERS.desk.zero,-60);
  assert.equal(rulerX(RULERS.shelf,150),270);assert.equal(rulerX(RULERS.desk,150),90);
  assert.equal(rulerReading(RULERS.shelf,150),30);
  for(const frame of Object.values(RULERS))for(const mm of [0,10,150,frame.length])assert.equal(rulerReading(frame,rulerX(frame,mm)),mm);
});
test('the reported 150, 200, 150 conversation moves to actual shelf marks and reports measured positions',async()=>{
  let s=fresh();const history=[];
  for(const [q,mark] of [['Put the red book at the 150 mark on the shelf',150],['move it to 200',200],['put it at the 150 mark on the shelf',150]]){
    const scene=snapshot(s),before=structuredClone(s);
    const response=await askAgent({hosted:true},{question:q,scene,history,language:'en'},undefined,()=>{throw Error('a complete ruler command needs no model guess');});
    const p=planActions(s,response.actions);checkTaskOutcome(response.goal,snapshot(p.result));
    assert.deepEqual(s,before,'a preview must not move the scene');s=p.result;
    const book=snapshot(s).objects.find(o=>o.id==='book');
    assert.equal(book.position[0],120+mark);assert.equal(book.position[1],160);assert.equal(book.ruler.centre,mark);
    const completion=rulerCompletion(response.goal,snapshot(s));assert.match(completion,new RegExp(`centre.*${mark} mm mark.*shelf ruler`));
    history.push({role:'user',content:q},{role:'assistant',content:completion});
  }
});
test('wrong raw X, wrong surface and a held item cannot pass the ruler outcome check',()=>{
  const s=fresh(),goal=request('put the red book at 150 on the shelf').goal;
  const wrong=planActions(s,[{type:'transfer',object:'book',position:[150,160],surface:'shelf'}]).result;
  assert.throws(()=>checkTaskOutcome(goal,snapshot(wrong)),/taskMismatch/);
  const fake=snapshot(wrong);fake.objects.find(o=>o.id==='book').position[0]=270;fake.objects.find(o=>o.id==='book').onShelf=false;
  assert.throws(()=>checkTaskOutcome(goal,fake),/taskMismatch/);
  fake.objects.find(o=>o.id==='book').onShelf=true;fake.held='book';assert.throws(()=>checkTaskOutcome(goal,fake),/taskMismatch/);
});
test('desk marks, centimetres, Chinese and explicit left/right edge alignment use rotated bounds',()=>{
  const scene=snapshot(fresh());
  assert.equal(request('put the red book at 150 on the desk').goal.position[0],90);
  assert.equal(request('put the red book at 15 cm on the shelf').goal.position[0],270);
  assert.equal(request('把红书放在整理架150毫米刻度处',fresh(),[],'zh').goal.position[0],270);
  assert.equal(request('把红书放到整理架15厘米刻度处',fresh(),[],'zh').goal.position[0],270);
  const book=scene.objects.find(o=>o.id==='book');
  for(const alignment of ['left','right']){
    const goal=rulerRequest(`align the red book's ${alignment} edge with the 150 mark on the shelf`,scene).goal;
    assert.equal(goal.position[0]+book.bounds[alignment==='left'?'low':'high'][0]-book.position[0],270);
  }
});
test('ambiguous object, surface, edge or out-of-range mark asks without movement',()=>{
  for(const q of ['move it to 150','put the red book at 300 on the shelf','align the red book edge at 150 on the shelf','put the red book at 150 on the shelf or desk'])assert.deepEqual(request(q).actions,[],q);
  const held=snapshot(fresh());held.held='book';held.objects.find(o=>o.id==='book').location='gripper';
  assert.deepEqual(rulerRequest('move it to 150',held).actions,[]);
  const history=[{role:'user',content:'put the red book and blue notebook on the shelf'}];
  assert.deepEqual(request('move it to 150',fresh(),history).actions,[]);
});
test('relative distances, robot coordinates, negations and questions keep their own meaning',()=>{
  for(const q of ['move the red book by 10 mm to the right','move the red book 10 mm right','put the red book at X 150 Y 160','move the red book to X 150','do not move the red book to 150','why did you put the red book at 150','move the red book to a 150 degree angle','把红书向右移动10毫米'])assert.equal(request(q),null,q);
  const explicit=precisionCommand('put the red book at x 150 y 160',fresh().q,'en');assert.deepEqual(explicit.actions[0].position,[150,160]);
});
test('compound ruler placements preserve orientation/grip instructions while correcting model X',()=>{
  const scene=snapshot(fresh()),intent=rulerRequest('put the red book upright at 150 on the shelf',scene);
  assert.equal(intent.direct,false);
  const corrected=enforceTaskGoal({reply:'I will stand it up.',after:'Done at X150.',actions:[{type:'transfer',object:'book',position:[150,160],posture:'short-edge',approach:'front'}]},intent.goal,scene);
  assert.deepEqual(corrected.actions[0],{type:'transfer',object:'book',surface:'shelf',position:[270,160],posture:'short-edge',approach:'front'});assert.equal(corrected.after,undefined);
  assert.throws(()=>enforceTaskGoal({reply:'Okay',actions:[{type:'transfer',object:'notebook',target:'shelf'}]},intent.goal,scene),/taskMismatch/);
});
test('current ruler measurements override stale claims about raw robot X',()=>{
  const s=planActions(fresh(),[{type:'transfer',object:'book',position:[150,160],surface:'shelf'}]).result;
  assert.match(spatialReply('where is the red book',snapshot(s)).reply,/30 mm mark/);
  const goal=request('move it to 150',s,[{role:'assistant',content:'The red book is already at X150.'}]).goal;
  assert.equal(rulerProposal(goal,snapshot(s)).actions[0].position[0],270);
  assert.match(rulerCompletion(goal,snapshot(planActions(s,rulerProposal(goal,snapshot(s)).actions).result),'zh'),/150 毫米/);
});
test('already aligned is a measured fact and avoids a redundant pickup',()=>{
  const s=planActions(fresh(),[{type:'transfer',object:'book',position:[270,160],surface:'shelf'}]).result;
  const goal=request('put the red book at 150 on the shelf',s).goal;
  const proposal=rulerProposal(goal,snapshot(s));assert.deepEqual(proposal.actions,[]);assert.match(proposal.reply,/already at the 150 mm mark/);
});
