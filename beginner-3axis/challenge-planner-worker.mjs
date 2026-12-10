import {createPlanner} from './challenge-planner.mjs?v=fr5-responsive-1';
const plan=createPlanner();
self.onmessage=({data:{id,request}})=>{
 try{const result=plan(request,progress=>self.postMessage({id,progress}));self.postMessage({id,result});}
 catch{self.postMessage({id,error:'plannerUnavailable'});}
};
