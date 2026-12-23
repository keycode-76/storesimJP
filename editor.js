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
   activeWriter=p.id;editing=p.id;choices.selectedIndex=0;field.value=p.name;VoiceEditor.load(p.voice,p.id);Object.assign(v,p.look);startPreview();draw();renderWriters();
   save.textContent='更新角色';cancel.hidden=false;notice.textContent='正在編輯 '+p.name;field.focus();
  };
  del.onclick=async()=>{
   if(ScriptEditor.busy(p.id)||VoiceEditor.busy(p.id)){notice.textContent='請等這位客人配音完成再刪除。';return}
   if(confirm('確定刪除「'+p.name+'」及全部劇本、配音？其他角色共用的音檔會保留。') && await commit(list.filter(a=>a.id!==p.id),'已刪除 '+p.name) && editing===p.id)reset();
  };

  const card=document.createElement('article');card.className='personCard';
  card.classList.toggle('selected',editing===p.id);
  card.append(row);box.append(card);
 }
 renderWriters();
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
let activeWriter=null;
const storyDrafts=new Map(),storyBusy=new Set();
function renderWriters(){
 const people=CharacterLibrary.read();
 const p=people.find(x=>x.id===activeWriter)||people[0];
 function node(parent,tag,text){
  const n=document.createElement(tag);if(text!=null)n.textContent=text;parent.append(n);return n;
 }
 function choose(parent,values,value,update){
  const n=node(parent,'select');
  for(const [id,label] of values)node(n,'option',label).value=id;
  n.value=value;n.onchange=()=>update(n.value);return n;
 }
 for(const host of [el('dailyPanel'),el('storyPanel')]){
  host.replaceChildren();
  if(!p){node(host,'small','請先儲存角色');continue}
  choose(host,people.map(x=>[x.id,x.name]),p.id,id=>{activeWriter=id;Voices.stop();renderWriters()}).setAttribute('aria-label','選擇客人');
 }
 if(!p)return;
 activeWriter=p.id;
 el('dailyPanel').append(ScriptEditor.panel(p,refresh));
 const host=el('storyPanel'),body=node(host,'div'),status=node(host,'div');
 status.setAttribute('role','status');
 const say=t=>status.textContent=t;
 const data=storyDrafts.get(p.id)||structuredClone(p.story||{enabled:false,scenes:[]});
 const scenes=data.scenes;
 const row=h=>{const n=node(h,'div');n.className='branchRow';return n};
 function dirty(){storyDrafts.set(p.id,data);say('尚未儲存')}
 function redraw(){dirty();draw()}
 function button(h,label,fn,title=label){
  const b=node(h,'button',label);b.type='button';b.title=title;b.onclick=fn;return b;
 }
 function field(h,obj,key,label,type='text'){
  const n=node(h,type==='textarea'?'textarea':'input');
  if(type!=='textarea')n.type=type;
  n.value=obj[key];n.placeholder=label;n.setAttribute('aria-label',label);
  n.oninput=()=>{obj[key]=type==='number'?Number(n.value):n.value;dirty()};return n;
 }
 const opened=new Set();
 let dragging;
 const types=[['meet','見面次數'],['day','遊戲天數'],['hour','整點時段 0–5'],['streak','連續正確服務'],['like','好感度'],['seen','曾遇見角色'],['after','完成劇情']];
 const sceneList=s=>scenes.filter(x=>x!==s).map(x=>[x.id,x.title]);
 function draw(){
  body.replaceChildren();
  const top=row(body);node(top,'span','角色類型');
  choose(top,[['0','普通'],['1','劇情']],data.enabled?'1':'0',v=>{data.enabled=v==='1';redraw()});
  button(top,'儲存',saveStory);
  if(!data.enabled){node(body,'small','普通模式保留劇情與見面紀錄。');return}
  node(body,'small','點單前依序選取第一個符合全部條件的劇情，再抽機率。每段只播一次。拖曳標題可排序。');
  scenes.forEach((s,i)=>{
   const d=node(body,'details');d.open=opened.has(s.id);
   d.ontoggle=()=>{if(d.isConnected)d.open?opened.add(s.id):opened.delete(s.id)};
   const title=node(d,'summary',(i+1)+'　'+s.title);title.draggable=true;
   title.ondragstart=e=>{dragging=s;e.dataTransfer.setData('text/plain',s.id)};
   title.ondragend=()=>dragging=null;
   d.ondragover=e=>e.preventDefault();
   d.ondrop=e=>{e.preventDefault();if(dragging&&dragging!==s){scenes.splice(scenes.indexOf(dragging),1);scenes.splice(i,0,dragging);dragging=null;redraw()}};
   const head=row(d);
   field(head,s,'title','劇情名稱').onchange=draw;
   for(const [symbol,delta] of [['↑',-1],['↓',1]])button(head,symbol,()=>{scenes.splice(i,1);scenes.splice(i+delta,0,s);redraw()}).disabled=!scenes[i+delta];
   button(head,'×',()=>{
    if(scenes.some(x=>x.answers.some(a=>a.next===s.id)||x.rules.some(r=>r.type==='after'&&r.value===s.id)))return say('請先移除其他劇情對這段的連結。');
    if(confirm('刪除這段劇情？儲存後生效。')){scenes.splice(i,1);redraw()}
   },'刪除劇情');
   const chance=row(d);node(chance,'span','觸發機率');field(chance,s,'chance','機率','number');node(chance,'span','%');
   for(const r of s.rules){
    const line=row(d);
    choose(line,types,r.type,v=>{r.type=v;r.value=['after','seen'].includes(v)?'':1;r.op=v==='hour'?'=':'>=';redraw()});
    if(['after','seen'].includes(r.type)){
     const options=r.type==='after'?sceneList(s):people.filter(x=>x.id!==p.id).map(x=>[x.id,x.name]);
     choose(line,[['','請選擇'],...options],r.value,v=>{r.value=v;dirty()});
    }else{
     choose(line,[['>=','≥'],['=','='],['<=','≤']],r.op,v=>{r.op=v;dirty()});
     field(line,r,'value','條件數值','number');
    }
    button(line,'×',()=>{s.rules.splice(s.rules.indexOf(r),1);redraw()},'刪除條件');
   }
   button(d,'＋ 條件',()=>{s.rules.push({type:'meet',op:'>=',value:1});redraw()});
   field(d,s,'jp','客人台詞（日文）','textarea');
   field(d,s,'cn','中文翻譯（選填）');
   const audio=row(d);
   const voice=()=>({...Voices.normalize(p.voice),owner:'guest:'+p.id,text:s.jp.trim()});
   button(audio,'▶',()=>Voices.replay(voice()).catch(e=>say(e.message)),'試聽客人配音');
   button(audio,'生成配音',async()=>{
    if(!s.jp.trim())return say('請先輸入日文台詞。');
    if(storyBusy.has(p.id)||ScriptEditor.busy(p.id)||VoiceEditor.busy(p.id))return say('這位客人正在準備配音。');
    storyBusy.add(p.id);say('生成中 0%');
    try{await Voices.preview(voice(),n=>say('生成中 '+n+'%'),()=>d.isConnected&&!host.hidden,true);say('配音完成，請記得儲存劇情。')}
    catch(e){say(e.message)}finally{storyBusy.delete(p.id)}
   });
   node(d,'small','使用已儲存的客人聲線。玩家只顯示文字，留空則按下一步。');
   for(const a of s.answers){
    const line=row(d);field(line,a,'jp','玩家回答（日文）');field(line,a,'cn','中文翻譯');
    button(line,'×',()=>{s.answers.splice(s.answers.indexOf(a),1);redraw()},'移除回答');
    const route=row(d);node(route,'span','下次 →');
    choose(route,[['','結束'],...sceneList(s)],a.next,v=>{a.next=v;dirty()});
    node(route,'span','好感 ±');field(route,a,'like','好感增減','number');
   }
   if(s.answers.length<3)button(d,'＋ 玩家回答',()=>{s.answers.push({jp:'',cn:'',like:0,next:''});redraw()});
   button(d,'儲存',saveStory);
  });
  button(body,'＋ 新增劇情',()=>{
   const id=crypto.randomUUID();opened.add(id);
   scenes.push({id,title:'劇情 '+(scenes.length+1),chance:100,rules:[],jp:'',cn:'',answers:[]});redraw();
   body.querySelector('details:last-of-type').scrollIntoView({block:'nearest'});
  });
 }
 async function saveStory(){
  const list=CharacterLibrary.read(),target=list.find(x=>x.id===p.id);
  if(!target)return say('找不到角色。');
  if(data.enabled)for(const s of scenes){
   if(!s.title.trim()||!s.jp.trim()||s.answers.some(a=>!a.jp.trim())||s.chance<0||s.chance>100||s.rules.some(r=>r.value===''||r.type==='hour'&&(r.value<0||r.value>5)))return say('請確認劇情名稱、台詞、條件與機率。');
  }
  const visiting=new Set(),done=new Set();
  function cycle(s){
   if(done.has(s))return false;
   if(visiting.has(s))return true;
   visiting.add(s);
   if(scenes.some(t=>(s.answers.some(a=>a.next===t.id)||t.rules.some(r=>r.type==='after'&&r.value===s.id))&&cycle(t)))return true;
   visiting.delete(s);done.add(s);return false;
  }
  if(data.enabled&&scenes.some(cycle))return say('劇情連結形成循環，請調整分支或前置條件。');
  target.story=structuredClone(data);
  for(const s of target.story.scenes)s.jp=s.jp.trim();
  try{await CharacterLibrary.save(list);storyDrafts.delete(p.id);say('已儲存 '+p.name+' 的劇情。')}
  catch(e){say(e.message)}
 }
 draw();
}

ready.then(()=>{
 loaded=true;rand();save.disabled=false;suggest();refresh();
 addEventListener('storage',refresh);
 addEventListener('pageshow',refresh);
 setInterval(()=>{if(el('bk').checked){blink=true;draw();setTimeout(()=>{blink=false;draw()},150)}},2800);
}).catch(error=>{notice.textContent='載入角色失敗，請重新整理。';console.error(error)});
})();
