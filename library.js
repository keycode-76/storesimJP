window.CharacterLibrary=(()=>{
 const local=location.origin==='http://127.0.0.1:8765';
 const params=new URLSearchParams(location.search);
 const fileKey='parttime.selectedRoster:'+new URL('.',location.href).pathname;
 let scenario=local?params.get('scenario')||'':'';
 let state,filename;
 const audioScenario=roster=>typeof roster?.scenarioId==='string'&&/^[0-9a-f]{32}$/.test(roster.scenarioId)?roster.scenarioId:'';
 function useFile(data,name){
  const roster=Array.isArray(data)?{people:data,player:{}}:data;
  if(!Array.isArray(roster?.people)||roster.player!=null&&
    (typeof roster.player!=='object'||Array.isArray(roster.player)))throw Error('請選擇角色名單或劇本 JSON。');
  const people=Cast.parseList(JSON.stringify(roster.people));
  if(people.length!==roster.people.length||people.some(p=>typeof p.id!=='string'||!p.id)||
    new Set(people.map(p=>p.id)).size!==people.length)throw Error('JSON 內有無效或重複的角色。');
  state={...roster,people};
  filename=name;
  scenario='file.'+(audioScenario(roster)||name);
 }
 function rememberFile(){
  try{sessionStorage.setItem(fileKey,JSON.stringify({state,filename}))}catch{}
 }
 function chooseFile(allowCancel=false){
  return new Promise(resolve=>{
   const dialog=document.createElement('dialog'),label=document.createElement('label');
   const input=document.createElement('input'),status=document.createElement('p');
   dialog.style.cssText='position:fixed;inset:0;margin:auto;max-width:calc(100% - 32px);padding:20px;border-radius:8px;color-scheme:light';
   dialog.setAttribute('aria-label','選取角色 JSON');
   input.type='file';
   input.accept='.json,application/json';
   label.append('選取角色 JSON',document.createElement('br'),input);
   status.setAttribute('role','status');
   dialog.append(label,status);
   if(allowCancel){
    const cancel=document.createElement('button');
    cancel.type='button';cancel.textContent='取消';cancel.onclick=()=>dialog.close();
    dialog.append(cancel);
   }else dialog.addEventListener('cancel',event=>event.preventDefault());
   let selected=false;
   dialog.addEventListener('close',()=>{dialog.remove();resolve(selected)},{once:true});
   input.onchange=async()=>{
    const file=input.files[0];
    if(!file)return;
    input.disabled=true;
    try{
     const data=JSON.parse(await file.text());
     if(!dialog.open)return;
     useFile(data,file.name);
     rememberFile();
     selected=true;
     dialog.close();
    }catch(e){
     status.textContent=e instanceof SyntaxError?'無法讀取 JSON，請重新選擇檔案。':e.message;
    }finally{input.value='';input.disabled=false}
   };
   document.body.append(dialog);
   dialog.showModal();
  });
 }
 async function request(action,data={},id=scenario){
  if(!local)throw Error('請用「啟動角色管理.command」開啟本機角色庫。');
  let r;
  try{
   r=await fetch('/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,scenario:id,revision:state?.revision})});
  }catch{
   throw Error('角色管理服務未連線。請重新啟動服務，再重試。');
  }
  if(!r.ok){
   if(r.headers.get('Content-Type')?.startsWith('application/json'))throw Error((await r.json()).error);
   throw Error(action==='copy-scenario'?`複製劇本失敗（HTTP ${r.status}）。請查看角色管理服務視窗的錯誤。`:'角色管理服務無法完成請求。');
  }
  return r.json();
 }
 async function send(action,data){
  if(filename){
   state={...state,...data};
   rememberFile();
   return;
  }
  state={...state,...await request(action,data)};
 }
 async function selectScenario(id){
  const selected=await request('library',{editor:true},id);
  state=selected;
  scenario=id;
 }
 async function gameScenarios(){
  if(!local||params.has('manual'))return [];
  const catalog=await request('library',{editor:true},'');
  return catalog.scenarios||[];
 }
 async function createScenario(name,copy){
  const created=await request(copy?'copy-scenario':'new-scenario',{name});
  state=created.state;
  scenario=created.id;
 }
 function url(path,id=scenario){
  const target=new URL(path,location.href);
  if(filename&&target.protocol!=='file:')target.searchParams.set('manual','');
  if(id&&!filename)target.searchParams.set('scenario',id);
  else target.searchParams.delete('scenario');
  return target.href;
 }
 async function init(editor=false){
  if(filename)return;
  if(params.has('manual')||location.protocol==='file:'||editor&&!local){
   try{
    const saved=JSON.parse(sessionStorage.getItem(fileKey));
    if(saved?.filename){useFile(saved.state,saved.filename);return}
   }catch{}
   await chooseFile();
   return;
  }
  try{
   if(local)await send('library',{editor});
   else{
    let response=await fetch('characters/scenarios/'+encodeURIComponent('原始劇本')+'.json');
    if(!response.ok)response=await fetch('characters/roster.json');
    if(!response.ok)throw Error('無法載入線上角色名單。');
    state=await response.json();
   }
  }catch{
   await chooseFile();
   return;
  }
  if(editor&&!scenario&&!state.revision){
   const people=Cast.read();
   const player=JSON.parse(localStorage.getItem('parttime.player.voice')||'{}');
   if(people.length||Object.keys(player).length)await send('migrate',{people:storePeople(people),player});
  }
 }
 function read(){
  return Cast.parseList(JSON.stringify(state.people)).map(p=>p.scripts?
   {...p,scripts:p.scripts.map(Scripts.normalizeLines)}:p);
 }
 function storePeople(people){
  return people.map(p=>p.scripts?{...p,scripts:p.scripts.map(s=>Scripts.store(s,p))}:p);
 }
 async function active(){
  if(!state)await init();
  const guests=read().filter(p=>p.active);
  if(!guests.length)throw Error('本機沒有可出場的角色。請先儲存角色並勾選「出場」。');
  return guests;
 }
 function fail(e){
  const panel=document.createElement('div');panel.style.cssText='position:fixed;inset:0;background:#152224;color:white;display:grid;place-content:center;gap:24px;padding:24px;z-index:9999';
  panel.textContent=e.message;
  const a=document.createElement('a');a.href=url('random.html');a.textContent='開啟角色管理';a.style.color='#b5efdd';
  panel.append(a);document.body.append(panel);
 }
 return {init,active,read,fail,url,chooseFile,get filename(){return filename},get scenario(){return scenario},
  get trainingNight(){return state?.trainingNight},
  get silent(){return state?.silent===true},
  get audioScenario(){return audioScenario(state)},
  exportFile:()=>JSON.stringify({...state,people:storePeople(read())},null,2),
  exportPeople:()=>JSON.stringify(storePeople(read())),
  scenarios:()=>state?.scenarios||[],gameScenarios,selectScenario,createScenario,player:()=>state?.player||{},
  save:people=>send('people',{people:storePeople(people)}),savePlayer:player=>send('player',{player})
 };
})();
