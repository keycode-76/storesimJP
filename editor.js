(()=>{
const el=id=>document.getElementById(id);
const field=el('personName'),notice=el('notice');
const save=el('save');
const roster=el('roster'),pageSize=6;
const prev=el('rosterPrev'),next=el('rosterNext');
const tabs=el('studioTabs');
const addRoleNotice='請先新增角色';
let editing=null,savedProfile=null,saving=false;
let rosterPage=0;
tabs.addEventListener('click',e=>{
 const tab=e.target.closest('button');
 if(!tab)return;
 if(!editing&&tab.getAttribute('aria-controls')!=='lookPanel'){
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
 const name=field.value.trim();
 const changed=!editing||profileKey(name,v,VoiceEditor.read())!==savedProfile;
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
   selectRow(id);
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
   if(editing!==p.id){
    const voice=Voices.normalize(p.voice);
    savedProfile=profileKey(p.name,p.look,voice);
    editing=p.id;field.value=p.name;
    VoiceEditor.load(voice,p.id);Object.assign(v,p.look);
    startPreview();draw();selectRow(p.id);
    save.textContent='更新角色';updateSave();
   }

   openLook();el('lookSettings').focus();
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
el('exportList').onclick=async()=>{
 el('rosterTransfer').open=false;
 try{
  CharacterLibrary.downloadCharacters(await CharacterLibrary.exportCharacters());
 }catch(error){notice.textContent=error.message}
};
el('importList').onclick=()=>{
 el('rosterTransfer').open=false;
 el('listFile').click();
};
el('listFile').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 e.target.value='';
 try{
  const {added,skipped}=await CharacterLibrary.importCharacters(JSON.parse(await file.text()));
  refresh();
  notice.textContent='角色表已加入 '+added+' 位，略過 '+skipped+' 位同 ID 角色。';
 }catch(error){notice.textContent=error instanceof SyntaxError?'無法讀取角色 JSON。':error.message}
};
ready.then(()=>{
 loaded=true;
 rand();updateSave();refresh();
 addEventListener('storage',refresh);
 addEventListener('pageshow',refresh);
 setInterval(()=>{if(el('bk').checked){blink=true;draw();setTimeout(()=>{blink=false;draw()},150)}},2800);
}).catch(error=>{notice.textContent='載入角色失敗，請重新整理。';console.error(error)});
})();
