const { Room, DATA, ENGINE } = require('../src/game');
const BY_ID = DATA.BY_ID;
function pot(id){const b=BY_ID[id];return (b.cap*Math.max(1,b.conv))/(b.w*b.h);}
const room=new Room('sim','sim-4'); const p=room.join('A');
console.log('round',p.roundCfg.index,'target',p.roundCfg.target,'hand',p.hand.join(','));
const opts={core:p.layout.core,limits:p.roundCfg.limits.slice(),allowRing2:false,mult:1};
const max={};p.hand.forEach(id=>max[id]=(max[id]||0)+1);const used={};
const order=p.hand.slice().sort((a,b)=>pot(b)-pot(a));
for(const id of order){
 if((used[id]||0)>=max[id])continue;
 const b=BY_ID[id];let best=null,bt=-1;
 for(let rot=0;rot<=(b.w===b.h?0:1);rot++)for(let y=0;y<9;y++)for(let x=0;x<9;x++){
  if(!ENGINE.validatePlacement(p.layout,{id,x,y,rot},opts).ok)continue;
  const tr={core:p.layout.core,extras:p.layout.extras,plotTypes:p.layout.plotTypes,placements:p.layout.placements.concat([{id,x,y,rot}])};
  const t=ENGINE.evaluate(tr,opts).total;
  if(t>bt){bt=t;best={id,x,y,rot};}
 }
 console.log(id,'best',best&&(best.x+','+best.y),'score',bt);
 if(best){const r=room.action(p.id,{type:'place',...best});used[id]=(used[id]||0)+1;}
}
console.log('placed',p.layout.placements.length,'preview',p.preview);
const v=room.action(p.id,{type:'settle'});
console.log('settle',v.me.lastScore,v.me.phase);
