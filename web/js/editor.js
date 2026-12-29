(()=>{
const el=id=>document.getElementById(id);
const field=el('personName'),notice=el('notice');
const save=el('save');
const roster=el('roster'),pageSize=6;
const prev=el('rosterPrev'),next=el('rosterNext');
const tabs=el('studioTabs');
const addRoleNotice='請先新增角色';
let editing=null,savedProfile=null,saving=false,targetMissing=false;
let rosterPage=0;
tabs.addEventListener('click',e=>{
 const tab=e.target.closest('button');
 if(!tab)return;
 if(!editing&&tab.getAttribute('aria-controls')!=='lookPanel'){
  e.stopPropagation();notice.textContent=addRoleNotice;
 }else if(notice.textContent===addRoleNotice)notice.textContent='';
},true);
function profileKey(name,look,voice){
 return JSON.stringify([name,K.map(k=>look[k]),Voices.storeProfile(voice).voice,voice.prompt?.trim()??'']);
}
function updateSave(){
 const name=field.value.trim();
 const changed=editing?profileKey(name,v,VoiceEditor.read())!==savedProfile:!!name;
 save.hidden=!loaded||targetMissing||!changed;
 save.disabled=!loaded||saving||targetMissing||!name||!changed||!!(editorTarget&&CharacterLibrary.profileFile);
 save.classList.toggle('ready',!save.disabled);
}
field.addEventListener('input',updateSave);
el('rollName').onclick=()=>{
 let name;
 do{name=Cast.randomName()}while(name===field.value);
 field.value=name;updateSave();
};
el('go').onclick=()=>{rand();updateSave()};
el('rows').addEventListener('change',updateSave);
el('voicePanel').addEventListener('input',updateSave);
el('voicePanel').addEventListener('change',updateSave);
function selectRow(id){
 for(const row of roster.children){
  const selected=id!==null&&row.dataset.voiceOwner==='guest:'+id;
  row.classList.toggle('selected',selected);
  row.querySelector('.selectPerson').setAttribute('aria-pressed',String(selected));
 }
}
function reset(){
 selectRow(null);
 editing=null;savedProfile=null;field.value='';VoiceEditor.load();
 K.forEach(k=>v[k]=k==='ht'?1:0);
 save.textContent='新增角色';openLook();
 draw();updateSave();
}
function openLook(){
 if(el('lookPanel').hidden)tabs.querySelector('[aria-controls="lookPanel"]').click();
}
function editPerson(person){
 const voice=CharacterLibrary.profileVoice(person);
 savedProfile=profileKey(person.name,person.look,voice);
 editing=person.id;field.value=person.name;
 VoiceEditor.load(voice,person.id);Object.assign(v,person.look);
 draw();selectRow(person.id);
 save.textContent='更新角色';updateSave();openLook();
}
async function commit(list,page=rosterPage){
 try{await CharacterLibrary.save(list)}
 catch(e){notice.textContent=e.message;return false}
 rosterPage=page;
 refresh();notice.textContent=CharacterLibrary.profileFile?'已下載更新後的角色 JSON。':'';return true;
}
el('editor').onsubmit=async e=>{
 e.preventDefault();
 if(save.disabled)return;
 const name=field.value.trim(),list=CharacterLibrary.read();
 if(!name){field.focus();notice.textContent='請輸入角色名稱';return}
 const id=editing||VoiceEditor.id();
 const look={...v},voice=structuredClone(VoiceEditor.read());
 if(editing){
  const person=list.find(p=>p.id===editing);
  if(!person){reset();notice.textContent='角色已刪除';return}
  Object.assign(person,{name,voice,look});
 }else list.push({name,voice,look,id,active:true});
 const page=editing?rosterPage:Math.floor((list.length-1)/pageSize);
 saving=true;updateSave();
 try{
  if(await commit(list,page)){
   VoiceEditor.saved(id);
   editing=id;savedProfile=profileKey(name,look,voice);
   save.textContent='更新角色';
   if(!CharacterLibrary.profileFile)notice.textContent='已儲存角色設定。';
   selectRow(id);
   if(editorTarget?.page==='new-char')location.assign('home.html#chars');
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
 const list=CharacterLibrary.read();
 el('count').textContent='已儲存 '+list.length+' 位';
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
  row.innerHTML='<button type="button" class="selectPerson"><b></b></button><button type="button" class="writerHandle secondary">⠿</button><button type="button" class="secondary">×</button>';
  row.dataset.voiceOwner='guest:'+p.id;
  const [select,handle,del]=row.querySelectorAll('button');
  select.prepend(Cast.renderHead(p.look));select.querySelector('b').textContent=p.name;
  del.title=del.ariaLabel='刪除 '+p.name;
  handle.title=handle.ariaLabel='排序 '+p.name;
  attachSort(row,handle,p);
  row.onclick=e=>{
   if(saving||e.target.closest('.secondary'))return;
   notice.textContent='';
   if(editing===p.id){
    reset();field.focus();
    return;
   }
   editPerson(p);el('lookSettings').focus();
  };
  del.onclick=async()=>{
   if(VoiceEditor.busy(p.id)){notice.textContent='請等這位客人配音完成再刪除。';return}
   if(confirm('確定刪除「'+p.name+'」？') && await commit(list.filter(a=>a.id!==p.id)) && editing===p.id)reset();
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
}
const source=el('roleSource'),openFile=el('openRoleFile'),defaultFile=el('defaultRoleFile'),roleFile=el('roleFile');
async function switchSource(load){
 if(saving||VoiceEditor.hasJobs())return;
 if(save.classList.contains('ready')&&!confirm('切換角色表會捨棄未儲存的變更。要繼續嗎？'))return;
 saving=true;openFile.disabled=defaultFile.disabled=true;updateSave();
 try{
  source.textContent=await load();
  rosterPage=0;reset();refresh();notice.textContent='';
 }catch(error){notice.textContent=error instanceof SyntaxError?'無法讀取角色 JSON。':error.message}
 finally{saving=false;openFile.disabled=defaultFile.disabled=false;updateSave()}
}
openFile.onclick=()=>roleFile.click();
defaultFile.onclick=()=>switchSource(CharacterLibrary.initCharacters);
openFile.disabled=defaultFile.disabled=false;
roleFile.onchange=()=>{
 const file=roleFile.files[0];roleFile.value='';
 if(file)switchSource(async()=>{
  CharacterLibrary.openCharacterProfiles(JSON.parse(await file.text()),file.name);
  return '已開啟 '+file.name+'。儲存會下載更新後的 JSON。';
 });
};
ready.then(()=>{
 loaded=true;
 if(editorTarget?.page==='edit-char'){
  const person=CharacterLibrary.read().find(p=>p.id===editorTarget.id);
  if(person)editPerson(person);
  else{targetMissing=true;notice.textContent='找不到選取的角色。'}
 }else if(editorTarget?.page==='new-char')reset();
 else rand();
 if(editorTarget&&CharacterLibrary.profileFile)notice.textContent='請啟動本機角色管理服務，以儲存角色。';
 updateSave();refresh();
 addEventListener('storage',refresh);
 addEventListener('pageshow',refresh);
 setInterval(()=>{
  if(el('characterWorkspace').hidden)return;
  blink=true;draw();setTimeout(()=>{blink=false;draw()},150);
 },2800);
}).catch(error=>{notice.textContent='載入角色失敗，請重新整理。';console.error(error)});
})();
