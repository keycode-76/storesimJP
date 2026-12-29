window.ScriptEditor=(()=>{
 const limit=5,labels=['客人點單','購物袋','收據'];
 const drafts=new Map(),expanded=new Map(),jobs=new Set();
 function button(label,run,name=label){
  const node=document.createElement('button');
  node.type='button';node.textContent=label;node.onclick=run;
  node.setAttribute('aria-label',name);
  return node;
 }
 function sortable(items,changed,extraTargets=[]){
  let dragging=null;
  const targets=new WeakMap(),handles=new Map();
  function move(item,to){
   const from=items.indexOf(item);
   if(from<0||to<0||to>=items.length||from===to)return;
   items.splice(from,1);items.splice(to,0,item);changed(item,to);
  }
  function dropTarget(node,item){
   targets.set(node,item);
   node.ondragover=e=>{
    if(dragging&&item){e.preventDefault();e.dataTransfer.dropEffect='move'}
   };
   node.ondrop=e=>{
    if(!dragging||!item)return;
    e.preventDefault();const moving=dragging;dragging=null;
    move(moving,items.indexOf(item));
   };
  }
  for(const [node,index] of extraTargets)dropTarget(node,items[index]);
  return (card,handle,item)=>{
   dropTarget(card,item);handles.set(item,handle);
   handle.draggable=true;
   handle.ondragstart=e=>{
    dragging=item;e.dataTransfer.effectAllowed='move';
    e.dataTransfer.setData('text/plain',item.id);
   };
   handle.ondragend=()=>{dragging=null};
   handle.onkeydown=e=>{
    if(e.key!=='ArrowUp'&&e.key!=='ArrowDown')return;
    e.preventDefault();move(item,items.indexOf(item)+(e.key==='ArrowUp'?-1:1));
    handles.get(item)?.focus();
   };
   handle.onpointerdown=e=>{
    if(e.pointerType==='touch')handle.setPointerCapture(e.pointerId);
   };
   handle.onpointerup=e=>{
    if(e.pointerType!=='touch'||!handle.hasPointerCapture(e.pointerId))return;
    const target=document.elementsFromPoint(e.clientX,e.clientY).find(node=>targets.has(node));
    move(item,items.indexOf(targets.get(target)));
   };
  };
 }
 async function withVoiceJob(id,run){
  if(jobs.has(id)||VoiceEditor.busy(id))return;
  jobs.add(id);VoiceEditor.lock();
  try{
   await run();
  }finally{
   jobs.delete(id);VoiceEditor.lock();
  }
 }
 async function play(id,voice,selected,control){
  await withVoiceJob(id,async()=>{
   try{
    await Voices.playOrPrepare(voice,selected,value=>{
     control.textContent=value+'%';control.setAttribute('aria-busy','true');
    });
   }finally{
    control.textContent='▶';control.removeAttribute('aria-busy');
   }
  });
 }
 function panel(p,onChange,host){
  const section=document.createElement('div');
  section.className='scriptList';
  const status=document.createElement('div');
  status.className='writerError';status.setAttribute('role','status');
  const readOnly=CharacterLibrary.readOnlyScenario;
  const voiceProfile=()=>({...(readOnly?Voices.normalize(p.voice):VoiceEditor.forGuest(p.id,p.voice)),owner:'guest:'+p.id});
  const highlightEnabled=CharacterLibrary.filename?
   ['original.json','原始劇本.json'].includes(CharacterLibrary.filename):
   ['','original'].includes(CharacterLibrary.scenario);
  const saved=(p.scripts||[]).map(Scripts.normalizeOrder),list=drafts.get(p.id)||structuredClone(saved);
  const opened=expanded.get(p.id)||new Set();
  expanded.set(p.id,opened);
  let adding=false;
  let audioCheck,checkVersion=0,missingAudio=[],generating=false;
  const generate=button('生成全部配音',generateAudio);
  generate.disabled=true;
  function checkAudio(){
   clearTimeout(audioCheck);
   const version=++checkVersion;
   missingAudio=[];generate.disabled=true;
   if(host.hidden||generating||jobs.has(p.id)||VoiceEditor.busy(p.id)||readOnly&&!Voices.local)return;
   audioCheck=setTimeout(async()=>{
    try{
     const voice=voiceProfile();
     const texts=list.flatMap(script=>script.exercise?Scripts.exerciseVoiceTexts(script,p):[
      ...Scripts.guestLines(script),
      ...script.lines.filter(line=>Scripts.isSpokenQuestion(script,line))
     ].map(line=>line.text?.trim()));
     const lines=[...new Set(texts.filter(Boolean))].map(text=>({...voice,text}));
     const available=await Promise.all(lines.map(line=>Voices.available(line)));
     if(version!==checkVersion)return;
     missingAudio=lines.filter((_,i)=>!available[i]);
     generate.disabled=!missingAudio.length;
    }catch(e){if(version===checkVersion)status.textContent=e.message}
   },250);
  }
  async function generateAudio(){
   if(!missingAudio.length||generating||jobs.has(p.id)||VoiceEditor.busy(p.id))return;
   const lines=missingAudio;
   generating=true;generate.disabled=true;generate.setAttribute('aria-busy','true');
   try{
    await withVoiceJob(p.id,()=>Voices.prepare(lines,(done,total)=>{
     status.textContent='正在生成日常對話配音 '+done+'／'+total;
    }));
    status.textContent='配音已生成。';
   }catch(e){status.textContent=e.message}
   finally{
    generating=false;generate.removeAttribute('aria-busy');
    if(section.isConnected)checkAudio();
   }
  }
  const visibility=new MutationObserver(checkAudio);
  visibility.observe(host,{attributes:true,attributeFilter:['hidden']});
  addEventListener('voice-job-change',checkAudio);
  section.stopCheckingAudio=()=>{
   clearTimeout(audioCheck);checkVersion++;visibility.disconnect();
   removeEventListener('voice-job-change',checkAudio);
  };
  let bankPromise;
  function dialogueBank(){
   bankPromise??=fetch('data/dialogues.json',{cache:'no-store'}).then(response=>{
    if(!response.ok)throw Error('無法載入日常對話。');
    return response.json();
   }).catch(error=>{bankPromise=null;throw error});
   return bankPromise;
  }
  function dirty(){
   if(JSON.stringify(list)===JSON.stringify(saved))drafts.delete(p.id);
   else drafts.set(p.id,list);
   onChange();
   checkAudio();
  }
  function redraw(){dirty();render()}
  const attachSort=sortable(list,redraw);
  async function add(kind){
   if(adding||list.length>=limit)return;
   adding=true;render();status.textContent='';
   try{
    const bank=await dialogueBank();
    if(!section.isConnected)return;
    const script=Scripts.random(list.at(-1),kind);
    Scripts.reuseRequirements(script,list);
    Scripts.fill(script,{...p,voice:VoiceEditor.forGuest(p.id,p.voice)},bank);
    if(highlightEnabled)Scripts.guestLines(script)[0].red='';
    list.push(script);opened.add(script.id);dirty();
   }catch(e){status.textContent=e.message}
   finally{adding=false;render()}
  }
  function productEditor(body,script,field,listen){
   const container=document.createElement('div'),heading=document.createElement('strong'),items=document.createElement('div');
   container.className='dailyProducts';heading.textContent='正確商品';
   const groups=Scripts.orderProductGroups;
   const counts=new Map(),heated=new Set(Scripts.orderHeatItems(script));
   for(const item of [...(script.order||[]),{name:script.wanted}]){
    const {name}=item;
    if(!Scripts.orderProducts.has(name))continue;
    const heat=heated.has(item),key=JSON.stringify([name,heat]);
    const entry=counts.get(key)||{name,heat,quantity:0};
    entry.quantity++;counts.set(key,entry);
   }
   const selection=[...counts.values()];
   const addProduct=button('＋',()=>{
    selection.push({name:'',quantity:1});drawItems();
    items.lastElementChild.firstElementChild.focus();
   },'新增正確商品');
   container.append(heading,addProduct,items);body.append(container);
   function update(){
    const products=selection.filter(item=>item.name);
    if(!products.length)return;
    Scripts.setOrder(script,products);
    if(field){
     field.value=Scripts.guestLines(script)[0].text;listen.disabled=jobs.has(p.id)||!field.value.trim();
    }
    dirty();
   }
   function select(label,values,value){
    const field=document.createElement('select');
    field.setAttribute('aria-label',label);
    field.add(new Option(label,''));
    for(const [id,name] of values)field.add(new Option(name,id));
    field.value=value;
    return field;
   }
   function drawItems(){
    items.replaceChildren();
    for(const entry of selection){
     const row=document.createElement('div');row.className='dailyProductRow';
     const group=[...groups].find(([,products])=>products.some(([name])=>name===entry.name))?.[0]||entry.group||'';
     const category=select('分類',[...groups.keys()].map(name=>[name,name]),group);
     const product=select('品名',[],''),qty=document.createElement('select');
     const heatLabel=document.createElement('label');heatLabel.className='dailyHeat';
     const heat=document.createElement('input');heat.type='checkbox';heat.checked=!!entry.heat;
     heatLabel.append(heat,'加熱');
     heat.onchange=()=>{entry.heat=heat.checked;update()};
     qty.setAttribute('aria-label','數量');
     for(let count=1;count<=Math.max(9,entry.quantity);count++)qty.add(new Option(count,count));
     qty.value=entry.quantity;
     function populate(keep){
      product.replaceChildren(new Option('品名',''),...(groups.get(category.value)||[]).map(([name])=>new Option(chinese(name),name)));
      product.value=keep?entry.name:'';
      product.disabled=!category.value;
      qty.disabled=!product.value;
      const showHeat=Scripts.heatableProducts.has(product.value);
      heatLabel.hidden=!showHeat;row.classList.toggle('withHeat',showHeat);
     }
     populate(true);
     category.onchange=()=>{entry.group=category.value;populate(false)};
     product.onchange=()=>{
      if(!product.value)return;
      entry.name=product.value;
      if(!Scripts.heatableProducts.has(entry.name))entry.heat=false;
      update();drawItems();
     };
     qty.onchange=()=>{entry.quantity=Number(qty.value);if(entry.name)update()};
     const remove=button('×',()=>{
      selection.splice(selection.indexOf(entry),1);if(entry.name)update();drawItems();
     },'移除商品');
     remove.disabled=!!entry.name&&selection.filter(item=>item.name).length===1;
     row.append(category,product,qty,heatLabel,remove);items.append(row);
    }
   }
   drawItems();
  }
  function render(){
   const addButton=button('＋ 新增對話',()=>add());
   const addBill=button('＋ 繳費對話',()=>add('bill'));
   addButton.disabled=addBill.disabled=adding||list.length>=limit;
   const toolbar=document.createElement('div');toolbar.className='dailyToolbar';
   if(!readOnly)toolbar.append(addButton,addBill);
   toolbar.append(generate);
   section.replaceChildren(toolbar,status);
   list.forEach((script,index)=>{
    const card=document.createElement('article');card.className='writerCard';
    if(script.exercise){
     const details=document.createElement('details'),heading=document.createElement('summary');
     heading.textContent='第 '+(script.id.match(/\d+$/)?.[0]??index+1)+' 組 · '+script.exercise.topic;
     details.append(heading);
     for(const text of new Set(Scripts.exerciseVoiceTexts(script,p))){
      if(!text)continue;
      const row=document.createElement('div');
      row.className='scriptLine';
      const label=document.createElement('span');
      label.textContent=text;
      const listen=button('▶',async()=>{
       listen.disabled=true;
       try{await play(p.id,{...voiceProfile(),text},()=>details.isConnected&&details.open&&!host.hidden,listen)}
       catch(error){status.textContent=error.message}
       finally{listen.disabled=false}
      },'試聽台詞');
      row.append(label,listen);details.append(row);
     }
     card.append(details);
     section.append(card);
     return;
    }
    const details=document.createElement('details'),summary=document.createElement('summary');
    summary.textContent='對話 '+(index+1)+(script.kind==='bill'?' · 繳費':'');
    details.open=opened.has(script.id);
    details.ontoggle=()=>{
     if(!details.isConnected)return;
     if(details.open)opened.add(script.id);
     else opened.delete(script.id);
    };
    details.append(summary);
    const body=document.createElement('div');body.className='writerBody';
   function highlightField(value,save){
    const label=document.createElement('label'),input=document.createElement('input');
    label.className='dailyRequirement';
    input.type='text';input.lang='ja';input.maxLength=180;input.value=value??'';
    input.oninput=()=>{
     save(input.value.trim());
     dirty();
    };
    label.append('Highlight（紅字）',input);body.append(label);
   }
    function dialogueField(line,label){
     const row=document.createElement('label'),field=document.createElement('textarea');
     row.className='dailyRequirement scriptLine';
     field.lang='ja';field.rows=2;field.maxLength=180;field.required=true;
     field.value=line.text;
     field.onchange=()=>{
      const text=field.value.trim();
      if(!text){field.value=line.text;return}
      if(text===line.text)return;
      line.text=text;
      delete line.cn;
      dirty();
     };
     row.append(label,field);body.append(row);
    }
    const answerLabel=line=>line.correct?'正確選項':'錯誤選項';
    const scripted=Scripts.hasQuestions(script);
    if(scripted){
     if(script.kind!=='bill')productEditor(body,script);
     for(const line of script.lines){
      dialogueField(line,line.type==='que'?'顧客問句':line.type==='ans'?answerLabel(line):'顧客台詞');
      if(highlightEnabled&&line.type==='que')highlightField(line.red,value=>{line.red=value});
     }
    }
    for(const [i,label] of (scripted?[]:labels).entries()){
     const row=document.createElement('div');row.className='scriptLine';
     const field=document.createElement('textarea');field.lang='ja';field.rows=2;field.maxLength=180;
     field.value=Scripts.guestLines(script)[i]?.text||'';field.placeholder=label;field.setAttribute('aria-label',label);
     const listen=button('▶',async()=>{
      const text=field.value.trim();
      if(!text)return;
      status.textContent='';listen.disabled=true;
      const voice={...VoiceEditor.forGuest(p.id,p.voice),owner:'guest:'+p.id,text};
      try{await play(p.id,voice,()=>details.isConnected&&details.open&&!section.parentElement.hidden,listen)}
      catch(e){status.textContent=e.message}
      finally{listen.disabled=!field.value.trim()}
     },'播放'+label);
     listen.disabled=!field.value.trim();
     const picker=document.createElement('select');
     picker.className='dailyLineChoices';picker.hidden=true;
     picker.setAttribute('aria-label','選擇'+label+'的同義台詞');
     const requirement=i>0?document.createElement('input'):null;
     if(requirement){
      const setting=document.createElement('label');setting.className='dailyRequirement';
      requirement.type='checkbox';
      requirement.checked=i===1?script.bag:script.receipt;
      requirement.disabled=i===1&&script.kind==='bill';
      setting.append(requirement,i===1?'需要購物袋':'需要收據');
      body.append(setting);
      requirement.onchange=()=>{
       field.value=Scripts.requirementLine(i,requirement.checked);
       updateLine(false);
      };
     }
     function updateLine(manual){
      if(i===0){
       if(manual)script.manualOrderLine=true;
       else delete script.manualOrderLine;
      }
      Scripts.setGuestLine(script,i,field.value);
      if(requirement){
       Scripts.syncRequirements(script);
       requirement.checked=i===1?script.bag:script.receipt;
       picker.hidden=true;
      }
      listen.disabled=jobs.has(p.id)||!field.value.trim();dirty();
     }
     field.oninput=()=>updateLine(true);
     const reselection=button('↻',async()=>{
      if(!picker.hidden){picker.hidden=true;return}
      reselection.disabled=true;status.textContent='';
      try{
       const bank=await dialogueBank();
       if(!row.isConnected)return;
       const choices=Scripts.lineChoices(script,i,p,bank).filter(choice=>choice.text!==field.value.trim());
       picker.replaceChildren(new Option('選擇同義台詞',''),...choices.map(({text},i)=>new Option(text,i)));
       picker.onchange=()=>{
        if(picker.value==='')return;
        const chosen=choices[Number(picker.value)];
        if(i===0&&script.customOrder)script.orderWording=chosen.wording;
        field.value=chosen.text;updateLine(false);
        picker.hidden=true;reselection.focus();
       };
       picker.hidden=false;picker.focus();
      }catch(e){status.textContent=e.message}
      finally{reselection.disabled=false}
     },'重新選擇'+label);
     reselection.title='重新選擇'+label;
     row.append(field,reselection,listen);body.append(row,picker);
     if(highlightEnabled&&i===0)highlightField(Scripts.guestLines(script)[0]?.red,value=>{
      if(!Scripts.guestLines(script)[0])Scripts.setGuestLine(script,0,field.value);
      Scripts.guestLines(script)[0].red=value;
     });
     if(i===0&&script.kind!=='bill')productEditor(body,script,field,listen);
    }
    if(!scripted)for(const line of script.lines||[])
     if(line.type==='ans')dialogueField(line,answerLabel(line));
    details.append(body);
    const handle=button('⠿',null,'排序對話 '+(index+1));handle.className='writerDrag secondary';
    const remove=button('×',()=>{list.splice(index,1);opened.delete(script.id);redraw()},'移除對話 '+(index+1));
    remove.className='writerRemove secondary';
    card.append(details,handle,remove);attachSort(card,handle,script);section.append(card);
   });
  }
  render();checkAudio();return section;
 }
 function apply(p){
  const draft=drafts.get(p.id);
  if(!draft)return null;
  const snapshot=JSON.stringify(draft);
  const saved=p.scripts||[];
  const dialogueText=script=>JSON.stringify(script.lines?.map(({red,...line})=>line));
  p.scripts=structuredClone(draft);
  for(const script of p.scripts){
   if(Scripts.hasQuestions(script))continue;
   const original=saved.find(s=>s.id===script.id);
   if(original&&dialogueText(script)===dialogueText(original))continue;
   const guests=Scripts.guestLines(script);
   const lines=labels.map((_,i)=>guests[i]?.text?.trim());
   if(lines.some(text=>!text))throw Error('請填寫每組對話的三句客人台詞。');
   lines.forEach((text,i)=>Scripts.setGuestLine(script,i,text));
   Scripts.fill(script,p);
  }
  return snapshot;
 }
 function saved(id,snapshot){
  if(snapshot===JSON.stringify(drafts.get(id)))drafts.delete(id);
 }
 function clearDrafts(){drafts.clear();expanded.clear()}
 return {panel,sortable,play,withVoiceJob,apply,saved,clearDrafts,changed:id=>drafts.has(id),hasDrafts:()=>drafts.size>0,busy:id=>jobs.has(id),hasJobs:()=>jobs.size>0};
})();
