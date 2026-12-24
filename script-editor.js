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
 function panel(p,onChange){
  const section=document.createElement('div');
  section.className='scriptList';
  const status=document.createElement('div');
  status.className='writerError';status.setAttribute('role','status');
  const saved=(p.scripts||[]).map(Scripts.normalizeCigarette),list=drafts.get(p.id)||structuredClone(saved);
  const opened=expanded.get(p.id)||new Set();
  expanded.set(p.id,opened);
  let adding=false;
  let bankPromise;
  function dialogueBank(){
   bankPromise??=fetch('dialogues.json',{cache:'no-store'}).then(response=>{
    if(!response.ok)throw Error('無法載入日常對話。');
    return response.json();
   }).catch(error=>{bankPromise=null;throw error});
   return bankPromise;
  }
  function dirty(){
   if(JSON.stringify(list)===JSON.stringify(saved))drafts.delete(p.id);
   else drafts.set(p.id,list);
   onChange();
  }
  function redraw(){dirty();render()}
  const attachSort=sortable(list,redraw);
  async function add(){
   if(adding||list.length>=limit)return;
   adding=true;render();status.textContent='';
   try{
    const bank=await dialogueBank();
    if(!section.isConnected)return;
    const script=Scripts.random(list.at(-1));
    Scripts.fill(script,{...p,voice:VoiceEditor.forGuest(p.id,p.voice)},bank);
    list.push(script);opened.add(script.id);dirty();
   }catch(e){status.textContent=e.message}
   finally{adding=false;render()}
  }
  function productEditor(body,script,field,listen){
   const container=document.createElement('div'),heading=document.createElement('strong'),items=document.createElement('div');
   container.className='dailyProducts';heading.textContent='正確商品';
   const groups=Scripts.orderProductGroups;
   const counts=new Map();
   for(const name of [...(script.order||[]).map(item=>item.name),script.wanted]){
    if(Scripts.orderProducts.has(name))counts.set(name,(counts.get(name)||0)+1);
   }
   const selection=[...counts].map(([name,quantity])=>({name,quantity}));
   const addProduct=button('＋',()=>{
    selection.push({name:'',quantity:1});drawItems();
    items.lastElementChild.firstElementChild.focus();
   },'新增正確商品');
   container.append(heading,addProduct,items);body.append(container);
   field.readOnly=!!script.customOrder;
   function update(){
    const products=selection.filter(item=>item.name);
    if(!products.length)return;
    Scripts.setOrder(script,products);
    field.value=script.lines[0].text;field.readOnly=true;listen.disabled=false;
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
     qty.setAttribute('aria-label','數量');
     for(let count=1;count<=Math.max(9,entry.quantity);count++)qty.add(new Option(count,count));
     qty.value=entry.quantity;
     function populate(keep){
      product.replaceChildren(new Option('品名',''),...(groups.get(category.value)||[]).map(([name])=>new Option(chinese(name),name)));
      product.value=keep?entry.name:'';
      product.disabled=!category.value;
      qty.disabled=!product.value;
     }
     populate(true);
     category.onchange=()=>{entry.group=category.value;populate(false)};
     product.onchange=()=>{
      if(!product.value)return;
      entry.name=product.value;update();drawItems();
     };
     qty.onchange=()=>{entry.quantity=Number(qty.value);if(entry.name)update()};
     const remove=button('×',()=>{
      selection.splice(selection.indexOf(entry),1);if(entry.name)update();drawItems();
     },'移除商品');
     remove.disabled=!!entry.name&&selection.filter(item=>item.name).length===1;
     row.append(category,product,qty,remove);items.append(row);
    }
   }
   drawItems();
  }
  function render(){
   const addButton=button('＋ 新增對話',add);
   addButton.disabled=adding||list.length>=limit;
   section.replaceChildren(addButton,status);
   list.forEach((script,index)=>{
    const card=document.createElement('article');card.className='writerCard';
    const details=document.createElement('details'),summary=document.createElement('summary');
    summary.textContent='對話 '+(index+1);
    details.open=opened.has(script.id);
    details.ontoggle=()=>{
     if(!details.isConnected)return;
     if(details.open)opened.add(script.id);
     else opened.delete(script.id);
    };
    details.append(summary);
    const body=document.createElement('div');body.className='writerBody';
    for(const [i,label] of labels.entries()){
     const row=document.createElement('div');row.className='scriptLine';
     const field=document.createElement('textarea');field.lang='ja';field.rows=2;field.maxLength=180;
     field.value=script.lines?.[i]?.text||'';field.placeholder=label;field.setAttribute('aria-label',label);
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
     field.oninput=()=>{
      (script.lines??=[])[i]={text:field.value,player:false};
      listen.disabled=jobs.has(p.id)||!field.value.trim();dirty();
     };
     const picker=document.createElement('select');
     picker.className='dailyLineChoices';picker.hidden=true;
     picker.setAttribute('aria-label','選擇'+label+'的同義台詞');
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
        field.value=chosen.text;field.oninput();
        picker.hidden=true;reselection.focus();
       };
       picker.hidden=false;picker.focus();
      }catch(e){status.textContent=e.message}
      finally{reselection.disabled=false}
     },'重新選擇'+label);
     reselection.title='重新選擇'+label;
     row.append(field,reselection,listen);body.append(row,picker);
     if(i===0)productEditor(body,script,field,listen);
    }
    details.append(body);
    const handle=button('⠿',null,'排序對話 '+(index+1));handle.className='writerDrag secondary';
    const remove=button('×',()=>{list.splice(index,1);opened.delete(script.id);redraw()},'移除對話 '+(index+1));
    remove.className='writerRemove secondary';
    card.append(details,handle,remove);attachSort(card,handle,script);section.append(card);
   });
  }
  render();return section;
 }
 function apply(p){
  const draft=drafts.get(p.id);
  if(!draft)return null;
  const snapshot=JSON.stringify(draft);
  const saved=p.scripts||[];
  p.scripts=structuredClone(draft);
  for(const script of p.scripts){
   const original=saved.find(s=>s.id===script.id);
   if(original&&JSON.stringify(script.lines)===JSON.stringify(original.lines))continue;
   const lines=labels.map((_,i)=>script.lines?.[i]?.text?.trim());
   if(lines.some(text=>!text))throw Error('請填寫每組對話的三句客人台詞。');
   script.lines=lines.map(text=>({text,player:false}));
   Scripts.fill(script,p);
  }
  return snapshot;
 }
 function saved(id,snapshot){
  if(snapshot===JSON.stringify(drafts.get(id)))drafts.delete(id);
 }
 return {panel,sortable,play,withVoiceJob,apply,saved,changed:id=>drafts.has(id),busy:id=>jobs.has(id)};
})();
