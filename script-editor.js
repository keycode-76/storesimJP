window.ScriptEditor=(()=>{
 const selected=new Map(),drafts=new Map(),jobs=new Map(),labels=['客人點單','購物袋','收據'];
 function button(title,run){
  const b=document.createElement('button');b.type='button';b.textContent=title;b.onclick=run;return b;
 }
 async function update(id,edit){
  const people=CharacterLibrary.read(),p=people.find(x=>x.id===id);
  if(!p)throw Error('找不到這位角色。');
  edit(p,p.scripts??=[]);
  await CharacterLibrary.save(people);
 }
 function panel(p,refresh){
  const section=document.createElement('div');section.className='scriptList';
  const status=document.createElement('div');status.setAttribute('role','status');
  const progress=document.createElement('progress');progress.max=100;
  const setStatus=text=>status.textContent=text;
  const person=()=>({...p,voice:structuredClone(VoiceEditor.forGuest(p.id,p.voice))});
  function sync(){
   const job=jobs.get(p.id);
   progress.hidden=!job;
   if(job){progress.value=job.percent;setStatus(job.label)}
   section.querySelectorAll('button,textarea').forEach(b=>b.disabled=!!job);
  }
  function icon(symbol,title,fn){
   const b=button(symbol,fn);b.title=title;b.setAttribute('aria-label',title);return b;
  }
  async function bank(){
   const r=await fetch('dialogues.json',{cache:'no-store'});
   if(!r.ok)throw Error('請重新啟動角色管理。');
   return r.json();
  }
  async function random(){
   try{
    const script=Scripts.random(p.scripts?.at(-1));
    Scripts.fill(script,person(),await bank());
    drafts.set(p.id,{script,old:null});render();
   }catch(e){setStatus(e.message)}
  }
  function edit(script,old){
   drafts.set(p.id,{script,old});
   render();
  }
  async function shuffleOne(s,old,i){
   try{
    const source=await bank();source.excludeText=s.lines[i]?.text;
    const fresh=Scripts.bind({...s,lines:[]},person(),Voices.player(),source);
    const copy=structuredClone(s);
    copy.lines[i]={text:Scripts.audio(fresh)[i].text,player:false};
    edit(copy,old);
   }catch(e){setStatus(e.message)}
  }
  async function generate(script,old,silent=false){
   if(jobs.has(p.id)||VoiceEditor.busy(p.id)){setStatus('這位客人正在準備配音。');return}
   if(script.lines.slice(0,3).some(x=>!x?.text.trim())){setStatus('請填寫三句客人台詞。');return}
   const owner=person(),next=structuredClone(script),lines=Scripts.fill(next,owner);
   const job={percent:0,label:'準備中',sync,done:setStatus};jobs.set(p.id,job);sync();VoiceEditor.lock();
   try{
    if(!silent)await Voices.prepare(lines,(done,total)=>{
     job.percent=Math.floor(done*100/total);job.label='客人配音 '+done+' / '+total+'　'+job.percent+'%';job.sync();
    });
    next.ready=!silent;
    await update(p.id,(saved,list)=>{
     saved.voice=owner.voice;
     if(old&&!list.some(x=>x.id===old.id))throw Error('原劇本已刪除。');
     if(old)list[list.findIndex(x=>x.id===old.id)]=next;
     else if(list.length<2)list.push(next);
     else throw Error('每位客人最多兩組對話。');
     selected.set(p.id,next.id);
    });
    drafts.delete(p.id);jobs.delete(p.id);refresh();
    document.getElementById('notice').textContent=p.name+(silent?' 的台詞已儲存，可以開始遊戲。':' 的配音已儲存。');
   }catch(e){jobs.delete(p.id);job.sync();job.done(e.message)}
   finally{VoiceEditor.lock()}
  }
  async function remake(s,i){
   if(jobs.has(p.id)||VoiceEditor.busy(p.id)){setStatus('這位客人正在準備配音。');return}
   const owner=person(),v=Scripts.audio(Scripts.bind(s,owner))[i];
   const job={percent:0,label:'準備中',sync,done:setStatus};
   jobs.set(p.id,job);sync();VoiceEditor.lock();
   try{
    await Voices.preview(v,(percent,label)=>{
     job.percent=percent;job.label=labels[i]+' · '+label+' '+percent+'%';job.sync();
    },()=>section.isConnected,true);
    await update(p.id,saved=>{saved.voice=owner.voice});
    jobs.delete(p.id);refresh();
    document.getElementById('notice').textContent=p.name+' · '+labels[i]+' 配音已更新。';
   }catch(e){jobs.delete(p.id);job.sync();job.done(e.message)}
   finally{VoiceEditor.lock()}
  }
  async function remove(s,index){
   if(!confirm(index==null?'只刪除目前這組對話與未共用的音檔？':'刪除這句台詞與不共用的音檔？補齊前這份劇本不會出場。'))return;
   Voices.stop();
   try{
    await update(p.id,(_,list)=>{
     const i=list.findIndex(x=>x.id===s.id);
     if(i<0)return;
     if(index==null)list.splice(i,1);
     else{list[i].lines[index]=null;list[i].ready=false}
    });
    refresh();
   }catch(e){setStatus(e.message)}
  }
  function show(s,old,editing){
   const owner=person();
   const lines=Scripts.audio(Scripts.bind(s,owner));
   for(const [i,name] of labels.entries()){
    const row=document.createElement('div');row.className='scriptLine';
    const field=document.createElement('textarea');field.lang='ja';field.rows=2;field.maxLength=180;
    field.value=s.lines[i]?.text||'';field.placeholder='輸入台詞';field.setAttribute('aria-label',name);
    const play=icon('▶','試聽',()=>Voices.replay(lines[i]).catch(e=>setStatus(e.message)));
    play.disabled=true;
    if(field.value)Voices.available(lines[i]).then(ok=>{
     if(ok&&!jobs.has(p.id)&&field.value===lines[i].text)play.disabled=false;
    }).catch(()=>{});
    field.oninput=()=>{
     const copy=editing?s:structuredClone(s);
     copy.lines[i]={text:field.value.trim(),player:false};
     if(!editing){
      const caret=field.selectionStart;edit(copy,old);
      const next=section.querySelectorAll('textarea')[i];next.focus();next.setSelectionRange(caret,caret);
     }else play.disabled=true;
    };
    row.append(field,play,icon('⟳','隨機更換同類台詞',()=>shuffleOne(s,old,i)));
    if(!editing&&field.value)row.append(icon('↻','重新生成本句配音',()=>remake(s,i)));
    row.append(icon('×','刪除此句',()=>{
     if(!editing)return remove(s,i);
     field.value='';field.oninput();
    }));
    section.append(row);
   }
   const actions=document.createElement('div');actions.className='lineActions';
   if(editing)actions.append(button('只存台詞',()=>generate(s,old,true)));
   actions.append(button('生成配音',()=>generate(s,old)));
   if(editing)actions.append(button('取消',()=>{drafts.delete(p.id);render()}));
   section.append(actions);
  }
  function render(){
   section.replaceChildren();setStatus('');
   const draft=drafts.get(p.id),list=p.scripts||[];
   const current=list.find(s=>s.id===selected.get(p.id))||list.at(-1);
   const bar=document.createElement('div');bar.className='dialogueTabs';
   if(!draft){
    list.forEach((s,i)=>{
     const b=button('對話 '+(i+1),()=>{selected.set(p.id,s.id);render()});
     b.setAttribute('aria-pressed',String(s===current));bar.append(b);
    });
    if(!list.length)bar.append(button('隨機生成',random));
    else{
     if(list.length<2)bar.append(button('＋ 對話 2',random));
     bar.append(icon('×','刪除目前對話',()=>remove(current)));
    }
   }else bar.textContent='對話 '+(draft.old?list.findIndex(x=>x.id===draft.old.id)+1:list.length+1)+' · 未儲存';
   section.append(bar,progress,status);
   if(draft)show(draft.script,draft.old,true);
   else if(current)show(current,current,false);
   const job=jobs.get(p.id);
   if(job){job.sync=sync;job.done=setStatus;sync()}
   else progress.hidden=true;
  }
  render();return section;
 }
 return {panel,busy:id=>jobs.has(id)};
})();
