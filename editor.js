(()=>{
const el=id=>document.getElementById(id);
const field=el('personName'),notice=el('notice');
const save=el('save');
const roster=el('roster'),pageSize=6;
const prev=el('rosterPrev'),next=el('rosterNext');
const tabs=el('studioTabs');
const scenarioSelect=el('scenarioSelect'),copyScenario=el('copyScenario');
const scenarioName=el('scenarioName'),newScenario=el('newScenario');
const scenarioNotice=el('scenarioNotice');
const addRoleNotice='請先新增角色';
let editing=null,savedProfile=null,saving=false,playerSelected=false;
let committing=0;
let rosterPage=0;
tabs.addEventListener('click',e=>{
 const tab=e.target.closest('button');
 if(!tab)return;
 if(!editing&&!playerSelected&&tab.getAttribute('aria-controls')!=='lookPanel'){
  e.stopPropagation();notice.textContent=addRoleNotice;
 }else if(notice.textContent===addRoleNotice)notice.textContent='';
},true);
function startPreview(){
 talkPreview.checked=true;beat=0;animatePreview();
}
E.mouth.addEventListener('change',startPreview);
function profileKey(name,look,voice){
 return JSON.stringify([name,K.map(k=>look[k]),voice]);
}
function updateSave(){
 if(playerSelected){
  const changed=VoiceEditor.playerChanged();
  save.classList.toggle('ready',changed&&!saving);
  save.disabled=saving||!changed;
  return;
 }
 const name=field.value.trim();
 const changed=!editing||profileKey(name,v,VoiceEditor.read())!==savedProfile||
  ScriptEditor.changed(editing)||storyDrafts.has(editing);
 save.classList.toggle('ready',!!name&&changed&&!saving);
 save.disabled=!loaded||saving||!!editing&&(!name||!changed);
}
field.addEventListener('input',updateSave);
el('rollName').onclick=()=>{
 let name;
 do{name=Cast.randomName()}while(name===field.value);
 field.value=name;updateSave();
};
el('go').onclick=()=>{rand();startPreview();updateSave()};
el('rows').addEventListener('change',updateSave);
el('voicePanel').addEventListener('input',updateSave);
el('voicePanel').addEventListener('change',updateSave);
function selectRow(id){
 for(const row of roster.children){
  const selected=!playerSelected&&id!==null&&row.dataset.voiceOwner==='guest:'+id;
  row.classList.toggle('selected',selected);
  row.querySelector('.selectPerson').setAttribute('aria-pressed',String(selected));
 }
}
function reset(){
 selectRow(null);
 editing=null;savedProfile=null;field.value='';VoiceEditor.load();
 K.forEach(k=>v[k]=k==='ht'?1:0);
 if(!playerSelected){save.textContent='新增角色';openLook()}
 draw();updateSave();renderWriters();
}
function openLook(){
 if(el('lookPanel').hidden)tabs.querySelector('[aria-controls="lookPanel"]').click();
}
function selectPlayer(selected){
 playerSelected=selected;
 const button=el('rosterPlayer');
 button.classList.toggle('selected',selected);
 button.setAttribute('aria-pressed',String(selected));
 el('preview').hidden=selected;
 for(const tab of tabs.querySelectorAll('button')){
  tab.hidden=selected&&tab.getAttribute('aria-controls')!=='voicePanel';
 }
 save.type=selected?'button':'submit';
 save.textContent=selected?'儲存配音':editing?'更新角色':'新增角色';
 selectRow(editing);
 notice.textContent='';
 if(selected)VoiceEditor.showPlayer();
 else VoiceEditor.showGuest();
 updateSave();
}
el('rosterPlayer').onclick=()=>{
 if(saving)return;
 selectPlayer(!playerSelected);
 if(!playerSelected)openLook();
};
save.onclick=async()=>{
 if(!playerSelected){
  if(!editing)openLook();
  return;
 }
 saving=true;notice.textContent='';updateSave();
 try{
  await VoiceEditor.savePlayer();
  refresh();
 }catch(e){notice.textContent=e.message}
 finally{saving=false;updateSave()}
};
async function commit(list,page=rosterPage){
 committing++;
 try{await CharacterLibrary.save(list)}
 catch(e){notice.textContent=e.message;return false}
 finally{committing--}
 rosterPage=page;
 refresh();notice.textContent='';return true;
}
el('editor').onsubmit=async e=>{
 e.preventDefault();
 if(playerSelected||save.disabled)return;
 const name=field.value.trim(),list=CharacterLibrary.read();
 if(!name){field.focus();notice.textContent='請輸入角色名稱';return}
 const id=editing||VoiceEditor.id();
 const look={...v},voice=structuredClone(VoiceEditor.read());
 let dialogueSnapshot=null,storySnapshot=null;
 if(editing){
  if(ScriptEditor.busy(editing)){notice.textContent='請等這位客人配音完成再更新。';return}
  const person=list.find(p=>p.id===editing);
  if(!person){reset();notice.textContent='角色已刪除';return}
  Object.assign(person,{name,voice,look});
  try{
   dialogueSnapshot=ScriptEditor.apply(person);
   storySnapshot=applyStory(person);
  }catch(e){notice.textContent=e.message;return}
 }else list.push({name,voice,look,id,active:true});
 const page=editing?rosterPage:Math.floor((list.length-1)/pageSize);
 saving=true;updateSave();
 try{
  if(await commit(list,page)){
   VoiceEditor.saved(id);
   ScriptEditor.saved(id,dialogueSnapshot);
   if(storySnapshot===JSON.stringify(storyDrafts.get(id)))storyDrafts.delete(id);
   editing=id;savedProfile=profileKey(name,look,voice);
   save.textContent='更新角色';
   selectRow(id);renderWriters();
  }
 }finally{
  saving=false;updateSave();
 }
};
let speakingRow=null;
addEventListener('voice-mouth',({detail})=>{
 const row=detail.open?[...roster.children].find(x=>x.dataset.voiceOwner===detail.owner):null;
 if(row===speakingRow)return;
 for(const target of [speakingRow,row]){
  if(!target?.isConnected)continue;
  const person=CharacterLibrary.read().find(p=>'guest:'+p.id===target.dataset.voiceOwner);
  if(person)target.querySelector('canvas').replaceWith(Cast.renderHead(person.look,target===row));
 }
 speakingRow=row;
});
function renderRoster(){
 const list=CharacterLibrary.read(),active=list.filter(p=>p.active);
 el('count').textContent='已儲存 '+list.length+' 位 · '+active.length+' 位出場';
 const pages=Math.max(1,Math.ceil(list.length/pageSize));
 rosterPage=Math.min(rosterPage,pages-1);
 el('rosterPages').hidden=pages===1;
 el('rosterPage').textContent=(rosterPage+1)+' / '+pages;
 prev.disabled=rosterPage===0;
 next.disabled=rosterPage===pages-1;
 const first=rosterPage*pageSize;
 const attachSort=ScriptEditor.sortable(list,async (person,index)=>{
  if(saving)return;
  const focused=document.activeElement?.classList.contains('writerHandle');
  saving=true;updateSave();
  try{
   if(!await commit(list,Math.floor(index/pageSize)))renderRoster();
   if(focused)[...roster.children].find(row=>row.dataset.voiceOwner==='guest:'+person.id)?.querySelector('.writerHandle').focus();
  }finally{saving=false;updateSave()}
 },[[prev,first-1],[next,first+pageSize]]);
 roster.replaceChildren();
 speakingRow=null;
 for(const p of list.slice(first,first+pageSize)){
  const row=document.createElement('article');row.className='entry';
  row.innerHTML='<button type="button" class="selectPerson"><b></b></button><label><input type="checkbox">出場</label><button type="button" class="writerHandle secondary">⠿</button><button type="button" class="secondary">×</button>';
  row.dataset.voiceOwner='guest:'+p.id;
  const check=row.querySelector('input'),[select,handle,del]=row.querySelectorAll('button');
  select.prepend(Cast.renderHead(p.look));select.querySelector('b').textContent=p.name;
  del.title=del.ariaLabel='刪除 '+p.name;
  handle.title=handle.ariaLabel='排序 '+p.name;
  attachSort(row,handle,p);
  check.checked=p.active;
  check.onchange=async()=>{
   p.active=check.checked;
   if(!await commit(list))refresh();
  };
  row.onclick=e=>{
   if(saving||e.target.closest('label,.secondary'))return;
   notice.textContent='';
   const wasPlayer=playerSelected;
   if(wasPlayer)selectPlayer(false);
   if(editing===p.id&&!wasPlayer){
    reset();field.focus();
    return;
   }
   if(editing!==p.id){
    const voice=Voices.normalize(p.voice);
    savedProfile=profileKey(p.name,p.look,voice);
    editing=p.id;field.value=p.name;
    VoiceEditor.load(voice,p.id);Object.assign(v,p.look);
    startPreview();draw();selectRow(p.id);renderWriters();
    save.textContent='更新角色';updateSave();
   }
   openLook();el('lookSettings').focus();
  };
  del.onclick=async()=>{
   if(ScriptEditor.busy(p.id)||VoiceEditor.busy(p.id)){notice.textContent='請等這位客人配音完成再刪除。';return}
   if(confirm('確定刪除「'+p.name+'」及全部劇本、配音？其他角色共用的音檔會保留。') && await commit(list.filter(a=>a.id!==p.id)) && editing===p.id)reset();
  };

  roster.append(row);
 }
 selectRow(editing);
}
prev.onclick=()=>{rosterPage--;renderRoster()};
next.onclick=()=>{rosterPage++;renderRoster()};
function refresh(){
 VoiceEditor.lock();
 renderRoster();
 renderWriters();
}
el('exportList').onclick=()=>{
 el('rosterTransfer').open=false;
 const link=document.createElement('a');
 const filename=CharacterLibrary.filename;
 const data=filename?CharacterLibrary.exportFile():CharacterLibrary.exportPeople();
 link.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));
 link.download=filename||'角色名單.json';link.click();
 setTimeout(()=>URL.revokeObjectURL(link.href),1000);
};
el('importList').onclick=()=>{
 el('rosterTransfer').open=false;
 el('listFile').click();
};
el('listFile').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 e.target.value='';
 try{
  const incoming=Cast.parseList(await file.text());
  const list=CharacterLibrary.read(),ids=new Set(list.map(p=>p.id));
  for(const p of incoming){
   if(typeof p.id!=='string'||!p.id||ids.has(p.id))continue;
   ids.add(p.id);list.push(p);
  }
  await commit(list);
 }catch{notice.textContent='無法讀取名單，請選擇匯出的 JSON 檔。'}
};
const storyDrafts=new Map(),storyOpened=new Map();
function showScenarioNotice(message){
 scenarioNotice.textContent=message;
 scenarioNotice.hidden=!message;
}
function canSwitchScenario(message){
 if(saving||committing){showScenarioNotice('請等目前的儲存完成。');return false}
 if(VoiceEditor.hasJobs()||ScriptEditor.hasJobs()){showScenarioNotice('請等配音作業完成。');return false}
 const name=field.value.trim();
 const changed=editing?profileKey(name,v,VoiceEditor.read())!==savedProfile:!!name;
 const hasDrafts=changed||VoiceEditor.playerChanged()||ScriptEditor.hasDrafts()||storyDrafts.size;
 return !hasDrafts||confirm(message);
}
function refreshScenario(){
 renderScenarios();
 if(location.protocol!=='file:')history.replaceState(history.state,'',CharacterLibrary.url(location.href));
 Voices.stop();
 Voices.clear();
 ScriptEditor.clearDrafts();
 storyDrafts.clear();storyOpened.clear();
 VoiceEditor.loadScenario();
 if(playerSelected)selectPlayer(false);
 rosterPage=0;
 reset();renderRoster();
}
function renderScenarios(){
 const filename=CharacterLibrary.filename;
 for(const control of [scenarioSelect,scenarioName,copyScenario])control.parentElement.hidden=!!filename;
 el('serverScenarios').hidden=!(filename&&location.origin==='http://127.0.0.1:8765');
 if(filename)el('scenarioFile').textContent=filename+'（請匯出 JSON 保留修改）';
 else{
  scenarioSelect.replaceChildren(...CharacterLibrary.scenarios().map(({id,name})=>new Option(name,id)));
  scenarioSelect.value=CharacterLibrary.scenario;
  scenarioSelect.disabled=scenarioName.disabled=newScenario.disabled=copyScenario.disabled=false;
  el('scenarioFile').textContent='characters/scenarios/'+scenarioSelect.selectedOptions[0].text+'.json';
 }
 el('exportList').textContent=filename?'匯出劇本 JSON':'匯出名單';
 el('play').href=CharacterLibrary.url('parttime1.html?portrait','');
}
async function changeScenario(run){
 const main=copyScenario.closest('main');
 main.inert=true;
 showScenarioNotice('');
 try{await run()}
 catch(e){showScenarioNotice(e.message)}
 finally{main.inert=false}
}
async function createScenario(copy){
 const current=scenarioSelect.selectedOptions[0].text;
 const name=scenarioName.value.trim()||(copy?current.slice(0,57)+' 副本':'');
 if(!name){showScenarioNotice('請輸入新劇本名稱。');scenarioName.focus();return}
 const message=copy?'複製會使用已儲存的劇本。切到副本後，目前未儲存的修改會清除。確定繼續？':'新增後會切換到空白劇本。目前未儲存的修改會清除。確定繼續？';
 if(!canSwitchScenario(message))return;
 await changeScenario(async()=>{
  await CharacterLibrary.createScenario(name,copy);
  scenarioName.value='';
  refreshScenario();
  showScenarioNotice('已切換到「'+scenarioSelect.selectedOptions[0].text+'」。');
 });
}
function setupScenarios(){
 renderScenarios();
 const pick=el('pickScenarioFile');
 pick.disabled=false;
 pick.onclick=async()=>{
  if(!canSwitchScenario('切換 JSON 會清除未儲存的修改。確定切換？'))return;
  await changeScenario(async()=>{
   if(await CharacterLibrary.chooseFile(true))refreshScenario();
  });
 };
 scenarioSelect.onchange=async()=>{
  const next=scenarioSelect.value;
  scenarioSelect.value=CharacterLibrary.scenario;
  if(!canSwitchScenario('切換劇本會清除未儲存的修改。確定切換？'))return;
  await changeScenario(async()=>{
   await CharacterLibrary.selectScenario(next);
   refreshScenario();
  });
 };
 newScenario.onclick=()=>createScenario(false);
 copyScenario.onclick=()=>createScenario(true);
}
 let stopCheckingStoryAudio;
function ensureStoryAnswer(scene){
 scene.answers=Scripts.sceneProducts(scene).length?Scripts.saleAnswers(scene.answers):Scripts.storyAnswers(scene.answers);
}
const storyLayerLimit=3;
function storyDepth(scenes){
 const byId=new Map(scenes.map(scene=>[scene.id,scene]));
 const visiting=new Set(),depths=new Map();
 function depth(scene){
  if(visiting.has(scene.id))return Infinity;
  if(depths.has(scene.id))return depths.get(scene.id);
  visiting.add(scene.id);
  const children=scene.answers.map(answer=>byId.get(answer.next)).filter(Boolean);
  const result=1+Math.max(0,...children.map(depth));
  visiting.delete(scene.id);depths.set(scene.id,result);
  return result;
 }
 return Math.max(0,...scenes.map(depth));
}
function applyStory(person){
 const draft=storyDrafts.get(person.id);
 if(!draft)return null;
 const snapshot=JSON.stringify(draft);
 const data=structuredClone(draft),scenes=data.scenes;
 const previous=person.story?.scenes||[];
 for(const scene of scenes){
  const products=Scripts.sceneProducts(scene);
  ensureStoryAnswer(scene);
  scene.conditions=Scripts.storyConditions(scene);
  delete scene.rules;
  if(!scene.title.trim()||!scene.jp.trim()||scene.answers.some(answer=>!answer.jp.trim())||
   Object.entries(scene.conditions).some(([key,value])=>!Number.isInteger(value)||value<0||key==='hour'&&value>5))
   throw Error('請確認劇情名稱、台詞與條件。');
  delete scene.chance;
  if(products.length)scene.products=products;
  else delete scene.products;
  delete scene.gift;
  delete scene.offer;
  delete scene.addProduct;
  const old=previous.find(item=>item.id===scene.id);
  scene.jp=scene.jp.trim();
  if(old?.jp!==scene.jp)delete scene.cn;
  for(const [index,answer] of scene.answers.entries()){
   answer.jp=answer.jp.trim();
   delete answer.like;
   if(!Scripts.storyProducts.has(answer.addProduct))delete answer.addProduct;
   if(!products.length)delete answer.buy;
   delete answer.returnText;
   if(!answer.defaultReply&&!answer.saleChoice&&old?.answers?.[index]?.jp!==answer.jp)delete answer.cn;
  }
 }
 if(storyDepth(scenes)>storyLayerLimit)throw Error('劇情最多三層，且不能連回前面的劇情。');
 data.enabled=scenes.length>0;
 person.story=data;
 return snapshot;
}
function renderWriters(){
 const people=CharacterLibrary.read(),person=people.find(p=>p.id===editing);
 const daily=el('dailyPanel'),host=el('storyPanel');
 stopCheckingStoryAudio?.();stopCheckingStoryAudio=null;
 daily.firstElementChild?.stopCheckingAudio?.();
 daily.replaceChildren();host.replaceChildren();
 if(!person)return;
 daily.append(ScriptEditor.panel(person,updateSave,daily));
 function node(parent,tag,text){
  const n=document.createElement(tag);if(text!=null)n.textContent=text;parent.append(n);return n;
 }
 function choose(parent,values,value,update,label){
  const select=node(parent,'select');select.setAttribute('aria-label',label);
  for(const [id,name] of values)select.add(new Option(name,id));
  select.value=value;select.onchange=()=>update(select.value);return select;
 }
 function button(parent,label,run,name=label){
  const b=node(parent,'button',label);
  b.type='button';b.setAttribute('aria-label',name);b.onclick=run;return b;
 }
 const status=node(host,'div');status.className='writerError';status.setAttribute('role','status');
 const toolbar=node(host,'div');toolbar.className='storyToolbar';
 const addButton=button(toolbar,'＋ 新增主劇情',()=>addScene());
 const generateButton=button(toolbar,'生成全部配音',generateStoryAudio);
 generateButton.disabled=true;
 const list=node(host,'div');
 const saved=person.story||{enabled:false,scenes:[]};
 const data=storyDrafts.get(person.id)||structuredClone(saved);
 const scenes=data.scenes;
 let audioCheck,checkVersion=0,missingAudio=[],generating=false;
 function storyVoice(text){
  return {...VoiceEditor.forGuest(person.id,person.voice),owner:'guest:'+person.id,text};
 }
 function checkStoryAudio(){
  clearTimeout(audioCheck);
  const version=++checkVersion;
  missingAudio=[];generateButton.disabled=true;
  if(host.hidden||generating||ScriptEditor.busy(person.id)||VoiceEditor.busy(person.id))return;
  audioCheck=setTimeout(async()=>{
   const lines=[...new Set(scenes.map(scene=>scene.jp?.trim()).filter(Boolean))].map(storyVoice);
   try{
    const available=await Promise.all(lines.map(voice=>Voices.available(voice)));
    if(version!==checkVersion)return;
    missingAudio=lines.filter((_,index)=>!available[index]);
    generateButton.disabled=!missingAudio.length||ScriptEditor.busy(person.id)||VoiceEditor.busy(person.id);
   }catch(e){
    if(version===checkVersion)status.textContent=e.message;
   }
  },250);
 }
 async function generateStoryAudio(){
  if(!missingAudio.length||generating||ScriptEditor.busy(person.id)||VoiceEditor.busy(person.id))return;
  const lines=missingAudio;
  generating=true;generateButton.disabled=true;
  generateButton.setAttribute('aria-busy','true');
  try{
   await ScriptEditor.withVoiceJob(person.id,()=>Voices.prepare(lines,(done,total)=>{
    status.textContent='正在生成劇情配音 '+done+'／'+total;
   }));
   status.textContent='劇情配音已生成。';
  }catch(e){status.textContent=e.message}
  finally{
   generating=false;generateButton.removeAttribute('aria-busy');
   if(generateButton.isConnected)checkStoryAudio();
  }
 }
 const storyVisibility=new MutationObserver(checkStoryAudio);
 storyVisibility.observe(host,{attributes:true,attributeFilter:['hidden']});
 addEventListener('voice-job-change',checkStoryAudio);
 stopCheckingStoryAudio=()=>{
  storyVisibility.disconnect();clearTimeout(audioCheck);checkVersion++;
  removeEventListener('voice-job-change',checkStoryAudio);
 };
 for(const scene of scenes){
  ensureStoryAnswer(scene);
  scene.conditions=Scripts.storyConditions(scene);
  delete scene.rules;
  if(scene.addProduct||Array.isArray(scene.products)){
   scene.products=Scripts.sceneProducts(scene);
   delete scene.addProduct;
  }
 }
 const opened=storyOpened.get(person.id)||new Set();
 storyOpened.set(person.id,opened);
 const conditions=[['meet','見面次數'],['streak','連續正確服務'],['hour','時間']];
 const groups=Scripts.storyProductGroups;
 const categories=[...groups.keys()].map(name=>[name,name]);
 const defaultAnswer=Scripts.defaultStoryAnswer;
 function row(parent){const group=node(parent,'div');group.className='branchRow';return group}
 function dirty(){
  if(JSON.stringify(data)===JSON.stringify(saved))storyDrafts.delete(person.id);
  else storyDrafts.set(person.id,data);
  updateSave();
 }
 function redraw(){
  for(const scene of scenes)ensureStoryAnswer(scene);
  dirty();draw();
 }
 const attachSort=ScriptEditor.sortable(scenes,redraw);
 function field(parent,obj,key,label,type='text'){
  const input=node(parent,type==='textarea'?'textarea':'input');
  if(type==='textarea'){input.rows=2;input.lang='ja'}
  else input.type=type;
  input.value=obj[key]??'';input.placeholder=label;input.setAttribute('aria-label',label);
  input.oninput=()=>{obj[key]=type==='number'&&input.value!==''?Number(input.value):input.value;dirty()};
  return input;
 }
 function drawProducts(body,scene){
  const products=scene.products||[];
  const header=node(body,'header');header.className='panelHeader';
  node(header,'h4','販售商品');
  button(header,'＋',()=>{
   const firstGroup=groups.values().next().value;
   products.push({name:firstGroup[0][0]});
   scene.products=products;redraw();
  },'新增對話物品');
  for(const product of products){
   const line=row(body);line.classList.add('storyProduct');
   const group=[...groups].find(([,items])=>items.some(([name])=>name===product.name))[0];
   choose(line,categories,group,value=>{product.name=groups.get(value)[0][0];redraw()},'商品分類');
   choose(line,groups.get(group).map(([name])=>[name,chinese(name)]),product.name,
    value=>{product.name=value;dirty()},'商品');
   choose(line,Array.from({length:9},(_,i)=>[String(i+1),String(i+1)]),String(product.qty||1),
    value=>{product.qty=Number(value);dirty()},'商品數量');
   button(line,'×',()=>{
    products.splice(products.indexOf(product),1);
    redraw();
   },'移除對話物品').className='storyRemove';
  }
 }
 function removeScene(scene){
  const title=scene.title.trim();
  if(!confirm(title?'確定要刪除「'+title+'」嗎？':'確定要刪除這段劇情嗎？'))return;
  scenes.splice(scenes.indexOf(scene),1);
  opened.delete(scene.id);
  for(const other of scenes)for(const answer of other.answers)if(answer.next===scene.id)answer.next='';
  redraw();
 }
 function addScene(answer){
  const scene={id:crypto.randomUUID(),title:answer?'分支劇情 '+(scenes.length+1):'主劇情 '+(scenes.length+1),
   conditions:answer?{}:{meet:0},jp:'',answers:[defaultAnswer()]};
  const previous=answer?.next;
  scenes.push(scene);
  if(answer)answer.next=scene.id;
  if(storyDepth(scenes)>storyLayerLimit){
   scenes.pop();
   if(answer)answer.next=previous;
   status.textContent='劇情最多三層。';
   return;
  }
  status.textContent='';
  opened.add(scene.id);redraw();
  el('story-'+scene.id).parentElement.querySelector('.storyTitle').focus();
 }
 let drawSignal;
 function draw(){
  drawSignal?.abort();drawSignal=new AbortController();
  list.replaceChildren();
  addButton.disabled=scenes.length>=10;
  checkStoryAudio();
  const parents=new Map(),rendered=new Set();
  for(const scene of scenes)for(const answer of scene.answers){
   if(answer.next&&!parents.has(answer.next))parents.set(answer.next,scene);
  }
  for(const scene of scenes)if(!parents.has(scene.id))drawScene(list,scene,[]);
  for(const scene of scenes)if(!rendered.has(scene.id))drawScene(list,scene,[]);
  function drawScene(container,scene,path){
   if(rendered.has(scene.id))return;
   rendered.add(scene.id);
   const card=node(container,'article');card.className='writerCard';
   const header=node(card,'div');header.className='storyCardHeader';
   const body=node(card,'div');body.className='writerBody';
   body.id='story-'+scene.id;
   const toggle=button(header,'',()=>{
    if(opened.has(scene.id))opened.delete(scene.id);
    else opened.add(scene.id);
    show();
   },'展開或收合劇情');
   toggle.className='secondary';toggle.setAttribute('aria-controls',body.id);
   function show(){
    const open=opened.has(scene.id);
    body.hidden=!open;toggle.textContent=open?'▾':'▸';
    toggle.setAttribute('aria-expanded',String(open));
   }
   show();
   if(path.length){
    const breadcrumb=node(header,'span');breadcrumb.className='storyPath';
    const update=()=>breadcrumb.textContent=path.map(parent=>parent.title).join(' > ')+' >';
    update();
    list.addEventListener('input',update,{signal:drawSignal.signal});
   }
   const title=field(header,scene,'title','劇情名稱');title.className='storyTitle';
   title.addEventListener('input',()=>{
    for(const option of list.querySelectorAll('select[data-scene-target] option')){
     if(option.value===scene.id)option.textContent=scene.title;
    }
   });
   const handle=button(header,'⠿',null,'排序劇情');handle.className='secondary writerHandle';
   button(header,'×',()=>removeScene(scene),'移除劇情').className='storyRemove';
   attachSort(card,handle,scene);

   if(!parents.has(scene.id)){
   const gates=node(body,'div');gates.className='storyConditions';
   for(const [key,name] of conditions){
    const label=node(gates,'label',name);
    const input=node(label,'input');input.type='number';input.min=0;
    if(key==='hour')input.max=5;
    input.value=scene.conditions[key]??'';
    input.oninput=()=>{
     if(input.validity.badInput)scene.conditions[key]=NaN;
     else if(input.value==='')delete scene.conditions[key];
     else scene.conditions[key]=input.valueAsNumber;
     dirty();
    };
   }
   }
   const dialogue=node(body,'header');dialogue.className='panelHeader';
   node(dialogue,'h4','對話');
   const dialogueLine=node(body,'div');dialogueLine.className='scriptLine';
   const dialogueInput=field(dialogueLine,scene,'jp','客人台詞（日文）','textarea');
   const listen=button(dialogueLine,'▶',async()=>{
    const text=scene.jp.trim();
    if(!text)return;
    status.textContent='';listen.disabled=true;
    const voice=storyVoice(text);
    try{await ScriptEditor.play(person.id,voice,()=>card.isConnected&&!host.hidden&&!body.hidden,listen)}
    catch(e){status.textContent=e.message}
    finally{listen.disabled=!scene.jp.trim();if(generateButton.isConnected)checkStoryAudio()}
   },'播放客人台詞');
   listen.disabled=!scene.jp.trim();
   dialogueInput.addEventListener('input',()=>{
    listen.disabled=ScriptEditor.busy(person.id)||!scene.jp.trim();
    checkStoryAudio();
   });
   drawProducts(body,scene);
   const replies=node(body,'header');replies.className='panelHeader';
   node(replies,'h4','玩家回答');
   const selling=!!scene.products?.length;
   if(!selling){
    button(replies,'＋',()=>{scene.answers.push({jp:'',next:''});redraw()},'新增玩家回答').disabled=scene.answers.length>=4;
   }
   for(const [index,answer] of scene.answers.entries()){
    if(selling)node(row(body),'strong',answer.cn);
    else{
     const reply=row(body);node(reply,'span',(index+1)+'.');
     if(answer.defaultReply){
      const choices=Scripts.storyAcknowledgements.map(({jp,cn})=>[jp,jp+'（'+cn+'）']);
      const defaultReply=choices[0][0];
      choose(reply,choices,answer.acknowledgement||defaultReply,value=>{
       if(value!==defaultReply)answer.acknowledgement=value;
       else delete answer.acknowledgement;
       redraw();
      },'固定回答');
     }else{
      field(reply,answer,'jp','玩家回答（日文）');
      button(reply,'×',()=>{
       scene.answers.splice(scene.answers.indexOf(answer),1);redraw();
      },'移除回答').className='storyRemove';
     }
    }
    const options=node(body,'div');options.className='answerOptions';
    const route=node(options,'label','前往劇情');
    const links=scenes.filter(other=>{
     if(other.id===answer.next)return true;
     if(parents.has(other.id)&&parents.get(other.id)!==scene)return false;
     const previous=answer.next;
     answer.next=other.id;
     const fits=storyDepth(scenes)<=storyLayerLimit;
     answer.next=previous;
     return fits;
    });
    const newScene='__new_scene__';
    const target=choose(route,[[newScene,'新增'],['','結束'],...links.map(other=>[other.id,other.title])],answer.next,value=>{
     if(value===newScene){
      target.value=answer.next;
      addScene(answer);
      return;
     }
     answer.next=value;redraw();
    },'前往劇情');
    target.dataset.sceneTarget='';
    target.options[0].disabled=path.length>=storyLayerLimit-1||scenes.length>=10;
    if(Scripts.storyProducts.has(answer.addProduct)){
     const legacy=node(row(body),'label','舊版回答商品');
     const names=[...Scripts.storyProducts.keys()];
     choose(legacy,[['','移除'],...names.map(name=>[name,chinese(name)])],answer.addProduct,value=>{
      if(value)answer.addProduct=value;
      else delete answer.addProduct;
      redraw();
     },'舊版回答商品');
    }
   }
   const children=scenes.filter(child=>parents.get(child.id)===scene);
   if(children.length){
    const branch=node(body,'div');branch.className='storyBranches';
    for(const child of children)drawScene(branch,child,[...path,scene]);
   }
  }
 }
 draw();
}

ready.then(()=>{
 loaded=true;setupScenarios();el('rosterPlayer').disabled=false;rand();updateSave();refresh();
 addEventListener('storage',refresh);
 addEventListener('pageshow',refresh);
 setInterval(()=>{if(el('bk').checked){blink=true;draw();setTimeout(()=>{blink=false;draw()},150)}},2800);
}).catch(error=>{notice.textContent='載入角色失敗，請重新整理。';console.error(error)});
})();
