window.NightSchedule=(()=>{
 const types=['truefalse','choice','listening'];
 const levels=[
  {id:'beginner',label:'入門',ratio:[1,0,0]},
  {id:'heavy',label:'重度',ratio:[.6,.4,0]},
  {id:'nightmare',label:'悪夢',ratio:[.1,.6,.3]}
 ];
 const total=entries=>entries.reduce((sum,entry)=>sum+entry.size,0);
 const countTypes=entries=>types.map(type=>total(entries.filter(entry=>entry.type===type)));
 function getEntries(cast,characters,useBankActors){
  return cast.flatMap(person=>(person.scripts||[]).filter(Scripts.playable).map(script=>{
   const exercise=script.exercise;
   const type=exercise?.topic==='listening'?'listening':exercise?.qtype??
    (script.lines?.some(line=>line.type==='que'&&line.impostor)?'truefalse':'choice');
   const named=exercise?.character;
   const fixed=named!=null?characters.get(String(named)):useBankActors?null:person;
   if(named!=null&&!fixed)throw Error('角色表找不到角色 ID '+named+'。');
   return {script,type,size:exercise?.list?.length??1,fixed};
  }));
 }
 // Each reachable subtotal stores one randomized set of whole groups.
 function subtotals(entries,avoid){
  const choices=[{count:0,repeats:0}];
  let ceiling=0;
  for(const entry of shuf(entries)){
   for(let n=ceiling;n>=0;n--){
    const previous=choices[n];
    if(!previous)continue;
    const next=n+entry.size,repeats=previous.repeats+(avoid.has(entry)?1:0),count=previous.count+1;
    if(!choices[next]||repeats<choices[next].repeats||repeats===choices[next].repeats&&count<choices[next].count)
     choices[next]={entry,previous,count,repeats};
   }
   ceiling+=entry.size;
  }
  return choices;
 }
 function entriesOf(choice){
  const entries=[];
  for(let node=choice;node.entry;node=node.previous)entries.push(node.entry);
  return entries;
 }
 function select(entries,target,desired,{minimum=target,maximum=target,reserve=0,avoid=new Set()}={}){
  const [first,second,third]=types.map(type=>subtotals(entries.filter(entry=>entry.type===type),avoid));
  const listenCounts=Object.keys(third).map(Number);
  function nearest(value){
   let low=0,high=listenCounts.length;
   while(low<high){
    const middle=(low+high)>>1;
    if(listenCounts[middle]<value)low=middle+1;
    else high=middle;
   }
   return [listenCounts[low-1],listenCounts[low]].filter(count=>count!==undefined);
  }
  let winner,best=Infinity;
  first.forEach((a,x)=>second.forEach((b,y)=>{
   const base=x+y;
   const candidates=new Set([target-base,minimum-base,maximum-base,desired[2]].flatMap(nearest));
   for(const z of candidates){
    const c=third[z],amount=base+z;
    if(!amount||a.count+b.count+c.count>entries.length-reserve)continue;
    const outside=Math.max(0,minimum-amount,amount-maximum);
    const distribution=[x,y,z].reduce((sum,value,i)=>sum+Math.abs(value-desired[i]),0);
    const score=outside*1000000+Math.abs(amount-target)*6+distribution*3+
     (a.repeats+b.repeats+c.repeats)*5+Math.random();
    if(score>=best)continue;
    best=score;winner=[a,b,c];
   }
  }));
  return shuf(winner?winner.flatMap(entriesOf):[rnd(entries)]);
 }
 function quotas(level,target,entries){
  const available=countTypes(entries);
  const desired=level.ratio.map((ratio,i)=>Math.min(available[i],target*ratio));
  const priority=level.ratio.map((ratio,i)=>[ratio,i]).sort((a,b)=>b[0]-a[0]);
  let missing=target-desired.reduce((sum,count)=>sum+count,0);
  for(const [ratio,i] of priority){
   if(!ratio)continue;
   const extra=Math.min(Math.max(0,missing),available[i]-desired[i]);
   desired[i]+=extra;missing-=extra;
  }
  return desired;
 }
 function eligible(entries){
  const available=countTypes(entries);
  const stages=levels.filter(level=>level.ratio.every((ratio,i)=>!ratio||available[i]>=3));
  return stages.length?stages:[available[0]&&!available[1]&&!available[2]?levels[0]:
   available[2]||!available[0]?levels[2]:levels[1]];
 }
 const appropriate=(entry,level)=>level.ratio[types.indexOf(entry.type)]>0;
 function fitRoles(entries,actors){
  const fits=[],overflow=[],uses=new Map();
  for(const entry of entries){
   if(!entry.fixed)continue;
   const id=entry.fixed.id,count=uses.get(id)??0;
   if(count===3)overflow.push(entry);
   else{uses.set(id,count+1);fits.push(entry)}
  }
  const capacity=actors.reduce((sum,actor)=>sum+Math.max(0,3-(uses.get(actor.id)??0)),0);
  const free=entries.filter(entry=>!entry.fixed);
  return {fits:shuf([...fits,...free.slice(0,capacity)]),overflow:[...overflow,...free.slice(capacity)]};
 }
 function build(entries,actors){
  const amount=total(entries),target=Math.max(1,Math.round(amount*.65));
  const plannedLevels=eligible(entries);
  const nightCount=Math.min(entries.length,target,Math.floor(amount/20)+1);
  const alone=plannedLevels.find(level=>total(entries.filter(entry=>appropriate(entry,level)))>=target)??plannedLevels.at(-1);
  const stages=nightCount===1?[alone]:Array.from({length:nightCount},(_,i)=>
   plannedLevels[Math.round(i*(plannedLevels.length-1)/(nightCount-1))]);
  const desired=[0,0,0];
  for(const level of stages)
   quotas(level,target/nightCount,entries).forEach((value,i)=>desired[i]+=value);
  let remaining=select(entries,target,desired,{minimum:Math.max(1,Math.ceil(amount*.6)),maximum:Math.max(1,Math.floor(amount*.7))});
  const nights=[];
  for(const [i,planned] of stages.entries()){
   if(!remaining.length)break;
   const left=stages.length-i;
   let level=planned;
   let available=remaining.filter(entry=>appropriate(entry,level));
   if(!available.length||left===1&&available.length!==remaining.length){
    level=levels.slice(levels.indexOf(level)).find(candidate=>remaining.every(entry=>appropriate(entry,candidate)));
    available=remaining;
   }
   const size=Math.round(total(remaining)/left);
   const selected=left===1?remaining:select(available,size,quotas(level,size,available),{
    reserve:Math.max(0,left-1-(remaining.length-available.length))
   });
   nights.push({level,entries:selected});
   remaining=remaining.filter(entry=>!selected.includes(entry));
  }
  const fitted=[];
  for(const [i,night] of nights.entries()){
   const {fits,overflow}=fitRoles(night.entries,actors);
   if(fits.length)fitted.push({...night,entries:fits,target:total(fits)});
   for(const entry of overflow){
    const later=nights.slice(i+1).find(candidate=>appropriate(entry,candidate.level)&&total(candidate.entries)+entry.size<=15&&
     fitRoles([...candidate.entries,entry],actors).overflow.length===0);
    if(later){later.entries.push(entry);continue}
    const same=fitted.find(candidate=>candidate.level===night.level&&total(candidate.entries)+entry.size<=15&&
     fitRoles([...candidate.entries,entry],actors).overflow.length===0);
    if(same){same.entries.push(entry);same.target=total(same.entries);continue}
    fitted.push({level:night.level,entries:[entry],target:entry.size});
   }
  }
  return fitted.sort((a,b)=>levels.indexOf(a.level)-levels.indexOf(b.level));
 }
 function retry(nights,index,entries,actors){
  const night=nights[index];
  const occupied=new Set(nights.flatMap((other,i)=>i===index?[]:other.entries));
  const pool=entries.filter(entry=>!occupied.has(entry)&&appropriate(entry,night.level));
  const avoid=new Set(night.entries);
  for(let attempt=0;attempt<5;attempt++){
   const selection=select(pool,night.target,quotas(night.level,night.target,pool),{avoid});
   const {fits,overflow}=fitRoles(selection,actors);
   if(!overflow.length){night.entries=fits;return}
  }
  night.entries=shuf(night.entries);
 }
 function castNight(night,actors,familiar=new Set()){
  const uses=new Map();
  for(const {fixed} of night.entries)if(fixed)uses.set(fixed.id,(uses.get(fixed.id)??0)+1);
  const returning=new Set([...familiar].filter(()=>Math.random()<.6));
  return shuf(night.entries).map(({script,fixed})=>{
   if(fixed)return {script,person:fixed};
   const choices=shuf(actors).filter(actor=>(uses.get(actor.id)??0)<3);
   const familiarity=actor=>returning.has(actor.id)?0:familiar.has(actor.id)?2:1;
   choices.sort((a,b)=>(uses.get(a.id)??0)-(uses.get(b.id)??0)||familiarity(a)-familiarity(b));
   const person=choices[0];
   uses.set(person.id,(uses.get(person.id)??0)+1);
   returning.delete(person.id);
   return {script,person};
  });
 }
 return {getEntries,build,retry,castNight,total};
})();
