(()=>{
const el=id=>document.getElementById(id);
const field=el('personName'),choices=el('nameChoices'),notice=el('notice');
const save=el('save'),cancel=el('cancel');
let editing=null;
function startPreview(){
 talkPreview.checked=true;beat=0;animatePreview();
}
el('go').addEventListener('click',startPreview);
E.mouth.addEventListener('change',startPreview);
function suggest(){
 const pool=new Set();
 while(pool.size<8){
  const name=Cast.randomName();
  if(name!==field.value)pool.add(name);
 }
 choices.replaceChildren(new Option('挑選日文姓名',''),...[...pool].map(n=>new Option(n,n)));
 choices.selectedIndex=1;
 field.value=choices.value;VoiceEditor.syncOwner();
}
choices.onchange=()=>{if(choices.value)field.value=choices.value;VoiceEditor.syncOwner()};
field.oninput=()=>choices.selectedIndex=0;
el('rollName').onclick=suggest;
el('go').onclick=()=>{
 rand();
 if(!editing&&!el('lockName').checked)suggest();
};
function reset(){
 el('roster').querySelectorAll('.selected').forEach(c=>c.classList.remove('selected'));
 editing=null;field.value='';VoiceEditor.load();choices.selectedIndex=0;
 save.textContent='儲存角色';cancel.hidden=true;
}
cancel.onclick=()=>{reset();notice.textContent='已取消編輯'};
async function commit(list,message){
 try{await CharacterLibrary.save(list)}
 catch(e){notice.textContent=e.message;return false}
 refresh();notice.textContent=message;return true;
}
el('editor').onsubmit=async e=>{
 e.preventDefault();
 const name=field.value.trim(),list=CharacterLibrary.read();
 if(!name){field.focus();notice.textContent='請輸入角色名稱';return}
 if(editing){
  if(ScriptEditor.busy(editing)){notice.textContent='請等這位客人配音完成再更新。';return}
  const person=list.find(p=>p.id===editing);
  if(!person){reset();notice.textContent='角色已刪除';return}
  Object.assign(person,{name,voice:VoiceEditor.read(),look:{...v}});
 }else list.push({name,voice:VoiceEditor.read(),look:{...v},id:VoiceEditor.id(),active:true});
 if(await commit(list,editing?'已更新 '+name:'已儲存 '+name)){
  VoiceEditor.saved(editing||list[list.length-1].id,name);reset();
 }
};
let speakingRow=null;
addEventListener('voice-mouth',({detail})=>{
 const row=detail.open?[...el('roster').querySelectorAll('.entry')].find(x=>x.dataset.voiceOwner===detail.owner):null;
 if(row===speakingRow)return;
 for(const target of [speakingRow,row]){
  if(!target?.isConnected)continue;
  const person=CharacterLibrary.read().find(p=>'guest:'+p.id===target.dataset.voiceOwner);
  if(person)target.querySelector('canvas').replaceWith(render(person.look,false,target===row));
 }
 speakingRow=row;
});
function refresh(){
 VoiceEditor.lock();
 const list=CharacterLibrary.read(),active=list.filter(p=>p.active);
 el('count').textContent='已儲存 '+list.length+' 位 · '+(active.length?active.length+' 位出場':'尚未選擇出場角色');
 el('tip').textContent='角色資料儲存在 characters/roster.json。新班次會重新讀取名單。';
 const box=el('roster');box.replaceChildren();
 for(const p of list){
  const row=document.createElement('div');row.className='entry';
  row.innerHTML='<b></b><label><input type="checkbox">出場</label><button title="編輯角色" aria-label="編輯角色">✎</button><button class="secondary" title="刪除角色" aria-label="刪除角色">×</button>';
  row.dataset.voiceOwner='guest:'+p.id;row.prepend(render(p.look));row.querySelector('b').textContent=p.name;
  const check=row.querySelector('input'),[edit,del]=row.querySelectorAll('button');
  check.checked=p.active;
  check.onchange=async()=>{
   p.active=check.checked;
   if(!await commit(list,'已更新出場名單'))refresh();
  };
  edit.onclick=()=>{
   box.querySelectorAll('.personCard').forEach(c=>c.classList.toggle('selected',c===card));
   editing=p.id;choices.selectedIndex=0;field.value=p.name;VoiceEditor.load(p.voice,p.id);Object.assign(v,p.look);startPreview();draw();
   save.textContent='更新角色';cancel.hidden=false;notice.textContent='正在編輯 '+p.name;field.focus();
  };
  del.onclick=async()=>{
   if(ScriptEditor.busy(p.id)||VoiceEditor.busy(p.id)){notice.textContent='請等這位客人配音完成再刪除。';return}
   if(confirm('確定刪除「'+p.name+'」及全部劇本、配音？其他角色共用的音檔會保留。') && await commit(list.filter(a=>a.id!==p.id),'已刪除 '+p.name) && editing===p.id)reset();
  };
  const panel=ScriptEditor.panel(p,refresh);
  const card=document.createElement('article');card.className='personCard';
  card.classList.toggle('selected',editing===p.id);
  card.append(row,panel);box.append(card);
 }
}
el('exportList').onclick=()=>{
 const link=document.createElement('a');
 link.href=URL.createObjectURL(new Blob([JSON.stringify(CharacterLibrary.read())],{type:'application/json'}));
 link.download='角色名單.json';link.click();
 setTimeout(()=>URL.revokeObjectURL(link.href),1000);
};
el('importList').onclick=()=>el('listFile').click();
el('listFile').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 e.target.value='';
 try{
  const incoming=Cast.parseList(await file.text());
  const list=CharacterLibrary.read(),ids=new Set(list.map(p=>p.id));
  let count=0;
  for(const p of incoming){
   if(typeof p.id!=='string'||!p.id||ids.has(p.id))continue;
   ids.add(p.id);list.push(p);count++;
  }
  await commit(list,'已匯入 '+count+' 位，已存在的角色會保留。');
 }catch{notice.textContent='無法讀取名單，請選擇匯出的 JSON 檔。'}
};
ready.then(()=>{
 loaded=true;rand();save.disabled=false;suggest();refresh();
 addEventListener('storage',refresh);
 addEventListener('pageshow',refresh);
 setInterval(()=>{if(el('bk').checked){blink=true;draw();setTimeout(()=>{blink=false;draw()},150)}},2800);
}).catch(error=>{notice.textContent='載入角色失敗，請重新整理。';console.error(error)});
})();
