window.CharacterLibrary=(()=>{
 const local=location.origin==='http://127.0.0.1:8765';
 const params=new URLSearchParams(location.search);
 const fileKey='parttime.selectedRoster:'+new URL('.',location.href).pathname;
 let scenario=local?params.get('scenario')||'':'';
 let state,filename,publishedScenarios,selectedCharacters,editorCatalog,editorActors;
 const example={id:'example-bank',name:'範例題庫'};
 const examplePath='examples/example.json';
 const exampleTranslations='examples/CH/example.json';
 function translateBank(questions,translations){
  if(!Array.isArray(questions)||!Array.isArray(translations)||questions.length!==translations.length)
   throw Error('範例題庫與中文翻譯的題數不同。');
  function addTranslation(question,translation){
   if(!translation||JSON.stringify(question.correct)!==JSON.stringify(translation.correct))
    throw Error('範例題庫與中文翻譯的答案位置不一致。');
   const result={...question};
   for(const key of ['qns','ans','var']){
    if(!Array.isArray(question[key]))continue;
    const values=translation[key];
    if(!Array.isArray(values)||values.length!==question[key].length||values.some(value=>typeof value!=='string'))
     throw Error('範例題庫與中文翻譯的 '+key+' 項目不一致。');
    result[key+'Cn']=values;
   }
   return result;
  }
  return questions.map((question,index)=>{
   const translation=translations[index];
   if(question.qtype!==translation?.qtype||question.topic!==translation.topic)
    throw Error('範例題庫與中文翻譯的題型順序不一致。');
   if(!question.list)return addTranslation(question,translation);
   if(!Array.isArray(translation.list)||question.list.length!==translation.list.length||typeof translation.group!=='string')
    throw Error('範例題庫與中文翻譯的題組不一致。');
   return {...question,groupCn:translation.group,list:question.list.map((child,i)=>addTranslation(child,translation.list[i]))};
  });
 }
 async function fetchScenarioFile(path){
  const response=await fetch(path).catch(()=>null);
  if(response?.ok)return response.json();
  throw Error('無法載入 '+path+'。');
 }
 const audioScenario=roster=>typeof roster?.scenarioId==='string'&&/^[0-9a-f]{32}$/.test(roster.scenarioId)?roster.scenarioId:'';
 function parseRoster(data){
  const questions=Array.isArray(data)?data:data?.questions;
  const bank=Array.isArray(questions)&&questions.length&&questions.every(row=>row?.qtype!==undefined);
  const roster=bank?{...(Array.isArray(data)?{}:data),questionBank:true,people:questions.map((script,index)=>({
   id:'question-'+(index+1),name:'お客様 '+(index+1),active:true,
   look:[1,index%10,index%10,index%10,0,index%10,0,0],scripts:[script]
  }))}:Array.isArray(data)?{people:data,player:{}}:data;
  if(!Array.isArray(roster?.people)||roster.player!=null&&
    (typeof roster.player!=='object'||Array.isArray(roster.player)))throw Error('請選擇角色名單或劇本 JSON。');
  const usedIds=new Set(roster.people.map(p=>p?.id));
  const people=Cast.parseList(JSON.stringify(roster.people.map((p,index)=>{
   if(!p||p.id!=null)return p;
   let id='person-'+(index+1);
   while(usedIds.has(id))id+='-';
   usedIds.add(id);
   return {...p,id};
  })));
  if(people.length!==roster.people.length||people.some(p=>typeof p.id!=='string'||!p.id)||
    new Set(people.map(p=>p.id)).size!==people.length)throw Error('JSON 內有無效或重複的角色。');
  return {...roster,people};
 }
 function useFile(data,name){
  const roster=parseRoster(data);
  readPeople(roster);
  state=roster;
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
     let data=JSON.parse(await file.text());
     if(file.name==='example.json'&&Array.isArray(data)&&location.protocol!=='file:'&&
        !data.some(question=>question.qnsCn||question.groupCn)){
      const translations=await fetchScenarioFile(exampleTranslations).catch(()=>null);
      if(translations)try{data=translateBank(data,translations)}
      catch{ /* A user can upload a different bank with this filename. */ }
     }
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
 async function request(action,data={},id=scenario,signal){
  if(!local)throw Error('請用「啟動角色管理.command」開啟本機角色庫。');
  let r;
  try{
   r=await fetch('/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,scenario:id,revision:state?.revision}),signal});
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
 function localizedRoster(content,translation){
  const questions=Array.isArray(content)?content:content.questions;
  const translated=Array.isArray(translation)?translation:translation?.questions;
  let localized=content;
  if(questions?.[0]?.qtype&&Array.isArray(translated)){
   try{
    const merged=translateBank(questions,translated);
    localized=Array.isArray(content)?merged:{...content,questions:merged};
   }catch(error){console.warn(error.message)}
  }
  return parseRoster(localized);
 }
 async function projectCatalog(){
  if(location.hostname!=='127.0.0.1')return null;
  const response=await fetch('local-scenarios',{cache:'no-store'});
  if(response.status===404)return null;
  if(!response.ok)throw Error('無法讀取本機劇本清單。');
  return response.json();
 }
 async function selectScenario(id){
  if(!local&&id===example.id){
   const [questions,translations]=await Promise.all([fetchScenarioFile(examplePath),fetchScenarioFile(exampleTranslations)]);
   useFile(translateBank(questions,translations),'example.json');
   rememberFile();
   return;
  }
  let selected;
  if(!local&&id.startsWith('project:')){
   const file=encodeURIComponent(id.slice('project:'.length)+'.json');
   const [content,translation]=await Promise.all([
    fetchScenarioFile('data/scenarios/'+file),
    fetchScenarioFile('data/scenarios/CH/'+file).catch(()=>null)
   ]);
   selected=localizedRoster(content,translation);
  }
  else if(local&&!id.startsWith('published:')){
   const {content,translation}=await request('game-scenario',{},id);
   selected=localizedRoster(content,translation);
  }
  else{
   const publicId=id.startsWith('published:')?id.slice('published:'.length):id;
   const entry=(await publishedCatalog()).find(s=>s.id===publicId);
   if(!entry)throw Error('找不到選取的劇本。');
   const response=await fetch('published-scenarios/'+encodeURIComponent(entry.file));
   if(!response.ok)throw Error('無法載入選取的劇本，請再試一次。');
   selected=parseRoster(await response.json());
  }
  readPeople(selected);
  state=selected;
  scenario=id;
 }
 async function gameScenarios(){
  if(local)return request('game-scenarios',{},'');
  if(location.protocol==='file:')throw Error('請啟動本機角色管理服務，再從遊戲開場選擇劇本。');
  const project=await projectCatalog();
  if(project?.length)return project;
  const exampleAvailable=await fetch(examplePath,{method:'HEAD'}).then(response=>response.ok).catch(()=>false);
  return [...await publishedCatalog(),...(exampleAvailable?[example]:[])];
 }
 async function publishedCatalog(){
  if(publishedScenarios)return publishedScenarios;
  const response=await fetch('published-scenarios/index.json');
  if(!response.ok)throw Error('無法載入線上劇本清單，請重新整理再試。');
  const catalog=await response.json();
  if(!Array.isArray(catalog))throw Error('線上劇本清單格式有誤。');
  publishedScenarios=catalog;
  return catalog;
 }
 async function storyCatalog(){
  if(location.protocol==='file:')return [];
  if(local){
   try{return await request('game-scenarios',{},'',AbortSignal.timeout(3000))}
   catch{ /* A static server can still open project files. */ }
  }
  else{
   const project=await projectCatalog();
   if(project)return project;
  }
  async function read(path){
   try{
    const response=await fetch(path,{cache:'no-store',signal:AbortSignal.timeout(3000)});
    if(response.ok)return await response.json();
   }catch{}
   return null;
  }
  const index=await read('published-scenarios/index.json');
  if(!Array.isArray(index))return [];
  const entries=await Promise.all(index.map(async ({id,name,file})=>{
   const content=await read('published-scenarios/'+encodeURIComponent(file));
   if(content)return {id:'published:'+id,name,content};
  }));
  return entries.filter(Boolean);
 }
 async function refreshEditorScenarios(){
  editorCatalog=await gameScenarios();
  if(local&&!editorCatalog.some(entry=>entry.id===''))
   editorCatalog.unshift({id:'',name:'原始劇本'});
  return editorCatalog;
 }
 async function saveQuestionBank(name,questions,bank){
  if(!local)throw Error('請從本機角色管理服務儲存劇本。');
  await loadItems();
  questions.forEach((question,index)=>Scripts.readScript(question,index,{requirePurchase:true}));
  return request('save-question-bank',{name,questions,bank},'');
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
    if(saved?.filename)useFile(saved.state,saved.filename);
   }catch{}
   if(!filename)await chooseFile();
   if(editor&&state?.questionBank)editorActors=await assignedActors();
   return;
  }
  try{
   if(local&&editor){
    const catalog=await refreshEditorScenarios();
    if(scenario&&catalog.some(entry=>entry.id===scenario)){
     await selectScenario(scenario);
     if(state.questionBank)editorActors=await assignedActors();
    }else{
     scenario='';
     await send('library');
    }
   }
   else if(local)await send('library');
   else{
    const response=await fetch('published-scenarios/original.json');
    if(!response.ok)throw Error('無法載入線上角色名單。');
    state=await response.json();
   }
  }catch(error){
   if(editor&&local&&scenario)throw error;
   await chooseFile();
   return;
  }
  if(editor&&!scenario&&!state.revision){
   const people=Cast.read();
   const player=JSON.parse(localStorage.getItem('parttime.player.voice')||'{}');
   if(people.length||Object.keys(player).length)await send('migrate',{people:storePeople(readPeople({people})),player});
  }
 }
 let profiles,profileFile;
 async function initCharacters(){
  scenario='';
  try{
   profiles=await request('character-profiles',{},'');
   profileFile=null;
  }catch{
   const table=await characterTable();
   profiles=table?characterProfiles(table):{};
   profileFile='characters.json';
   return table?'已載入預設角色表。儲存會下載 JSON。':'請選擇角色 JSON。';
  }
  return '已載入預設 characters.json。';
 }
 function openCharacterProfiles(data,name){
  profiles=characterProfiles(parseCharacterProfiles(data));
  profileFile=name;
  scenario='';
 }
 function read(){
  return profiles?readCharacterTable(profiles):editorActors??readPeople(state);
 }
 async function savePeople(people){
  if(!profiles)return send('people',{people:storePeople(people)});
  const characters=characterProfiles(people);
  if(profileFile){
   downloadCharacters(JSON.stringify(characters,null,2),profileFile);
   profiles=characters;
  }else profiles=await request('save-characters',{characters,expected:profiles},'');
 }
 async function assignedActors(){
  const roster=readPeople(state),table=await actorsFor(roster),assigned=new Map();
  for(const person of roster)for(const script of person.scripts||[]){
   const id=script.exercise?.character;
   if(id==null)continue;
   const profile=table.get(String(id));
   if(!profile)throw Error('角色表找不到這份劇本指定的角色 '+id+'。');
   if(!assigned.has(profile.id))assigned.set(profile.id,{...profile,scripts:[]});
   assigned.get(profile.id).scripts.push({...script,id:'script-'+person.id.slice('question-'.length)});
  }
  return [...assigned.values()];
 }
 function readPeople(roster){
  return parseRoster(roster).people.map(({voice,voiceOptions,scripts,...p})=>({
   ...p,
   ...(voice?{voice:{...Voices.normalize(voice),...voiceOptions}}:{}),
   ...(scripts?{scripts:scripts.map(Scripts.readScript)}:{})
  }));
 }
 function storePeople(people){
  return people.map(({voice,look,scripts,...p})=>({
   ...p,look:Cast.storeLook(look),
   ...(voice?Voices.storeProfile(voice):{}),
   ...(scripts?{scripts:scripts.map(s=>Scripts.store(s,{...p,voice,look}))}:{})
  }));
 }
 async function active(){
  if(!state)await init();
  const guests=read().filter(p=>p.active);
  if(!guests.length)throw Error('本機沒有可出場的角色。請先儲存角色並勾選「出場」。');
  if((!local&&!scenario.startsWith('project:'))||filename||state?.questionBank||scenario.startsWith('published:'))return guests;
  const table=new Map((await characterTable()??[]).map(person=>[person.id,person]));
  return guests.map(person=>{
   const profile=table.get(person.character??person.id);
   return profile?{...person,name:profile.name,look:profile.look,voice:profileVoice(profile)}:person;
  });
 }
 async function actorsFor(cast){
  const people=new Map(cast.map(person=>[person.id,person]));
  if(!cast.some(person=>person.scripts?.some(script=>script.exercise)))return people;
  let table=await characterTable();
  const needsTable=cast.some(person=>person.scripts?.some(script=>
   script.exercise?.character!=null&&!people.has(String(script.exercise.character))));
  if(!table&&(needsTable||location.protocol==='file:'&&state.questionBank)){
   table=await chooseCharacterTable();
   if(table)selectedCharacters=table;
  }
  for(const person of table??[]){
   const story=state?.stories?.[person.id];
   if(!people.has(person.id))people.set(person.id,{...person,voice:profileVoice(person),...(story?{story}:{})});
  }
  return people;
 }
 async function characterTable(){
  if(selectedCharacters)return selectedCharacters;
  if(location.protocol!=='file:'){
   try{
    const response=await fetch('data/characters.json',{cache:'no-store',signal:AbortSignal.timeout(3000)});
    if(response.ok)return readCharacterTable(await response.json());
   }catch{ /* A hosted build does not include the local role catalog. */ }
  }
  return null;
 }
 function profileVoice(person){
  const voice=Voices.normalize(person.voice);
  if(Array.isArray(person.voice)&&typeof person.voiceOptions?.prompt==='string')voice.prompt=person.voiceOptions.prompt;
  return voice;
 }
 function characterProfiles(people){
  return Object.fromEntries(people.map(person=>{
   const profile=profileVoice(person),prompt=profile.prompt?.trim();
   return [person.id,{name:person.name,look:Cast.storeLook(person.look),voice:Voices.storeProfile(profile).voice,
    ...(prompt?{voiceOptions:{prompt}}:{})}];
  }));
 }
 async function exportCharacters(){
  const table=profiles?readCharacterTable(profiles):await characterTable()??await chooseCharacterTable();
  if(!table)throw Error('找不到共用角色表。');
  return JSON.stringify(characterProfiles(table),null,2);
 }
 function downloadCharacters(data,name=profileFile??'characters.json'){
  const url=URL.createObjectURL(new Blob([data],{type:'application/json'}));
  const link=document.createElement('a');
  link.href=url;link.download=name;link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 function parseCharacterProfiles(data){
  const source=Array.isArray(data)?data:data?.people;
  if(Array.isArray(source)){
   if(source.some(person=>typeof person?.id!=='string'||!person.id)||
      new Set(source.map(person=>person.id)).size!==source.length)
    throw Error('匯入的角色缺少 ID，或角色 ID 重複。');
   return readCharacterTable(Object.fromEntries(source.map(person=>[person.id,person])));
  }
  return readCharacterTable(data);
 }
 async function importCharacters(data){
  const table=parseCharacterProfiles(data);
  if(profiles&&profileFile){
   const added=table.filter(person=>!Object.hasOwn(profiles,person.id));
   if(added.length)await savePeople([...read(),...added]);
   return {added:added.length,skipped:table.length-added.length};
  }
  const result=await request('import-characters',{characters:characterProfiles(table)},'');
  selectedCharacters=null;
  if(profiles)profiles=await request('character-profiles',{},'');
  else if(editorActors)editorActors=await assignedActors();
  return result;
 }
 function readCharacterTable(data){
  if(!data||typeof data!=='object'||Array.isArray(data))throw Error('請選擇有效的 characters.json。');
  const rows=Object.entries(data).map(([id,person])=>({...person,id,active:true}));
  const people=Cast.parseList(JSON.stringify(rows));
  if(people.length!==rows.length)throw Error('角色表有無效的外觀或名稱。');
  return people;
 }
 function chooseCharacterTable(){
  return new Promise(resolve=>{
   const dialog=document.createElement('dialog'),label=document.createElement('label');
   const input=document.createElement('input'),status=document.createElement('p'),cancel=document.createElement('button');
   input.type='file';input.accept='.json,application/json';
   label.append('選取 characters.json',document.createElement('br'),input);
   status.setAttribute('role','status');
   cancel.type='button';cancel.textContent='取消';cancel.onclick=()=>dialog.close();
   let table;
   dialog.addEventListener('close',()=>{dialog.remove();resolve(table)},{once:true});
   input.onchange=async()=>{
    const file=input.files[0];
    if(!file)return;
    try{table=readCharacterTable(JSON.parse(await file.text()));dialog.close()}
    catch(error){status.textContent=error.message;input.value=''}
   };
   dialog.append(label,status,cancel);document.body.append(dialog);dialog.showModal();
  });
 }
 function fail(e){
  const panel=document.createElement('div');panel.style.cssText='position:fixed;inset:0;background:#152224;color:white;display:grid;place-content:center;gap:24px;padding:24px;z-index:9999';
  panel.textContent=e.message;
  const a=document.createElement('a');a.href=url('random.html');a.textContent='開啟角色管理';a.style.color='#b5efdd';
  panel.append(a);document.body.append(panel);
 }
 return {init,active,actorsFor,read,fail,url,chooseFile,refreshEditorScenarios,localManagement:local,get filename(){return filename},get scenario(){return scenario},
  get editorScenarios(){return editorCatalog??state?.scenarios??[]},
  get scenarioName(){return state?.name||editorCatalog?.find(entry=>entry.id===scenario)?.name||''},
  get readOnlyScenario(){return !!editorActors||!filename&&scenario.startsWith('file:')},
  get localAudio(){return local&&!filename&&(!scenario||/^[0-9a-f]{32}$/.test(scenario))},
  get trainingNight(){return state?.trainingNight},
  get questionBank(){return state?.questionBank===true},
  get hasExercises(){return state?.people.some(person=>person.scripts?.some(script=>script.qtype!==undefined))},
  get silent(){return state?.silent===true},
  get audioScenario(){return audioScenario(state)},
  initCharacters,openCharacterProfiles,exportCharacters,importCharacters,downloadCharacters,profileVoice,
  get profileFile(){return profileFile},
  savedCharacters:async()=>{
   if(profiles)return readCharacterTable(profiles);
   try{return readCharacterTable(await request('character-profiles',{},'',AbortSignal.timeout(3000)))}
   catch{return await characterTable()??[]}
  },
  storyCatalog,readScenario:id=>request('game-scenario',{},id,AbortSignal.timeout(3000)),
  deleteScenario:id=>request('delete-game-scenario',{},id),
  deleteCharacter:id=>request('delete-character',{id},''),
  updateScenario:(id,content,expected)=>request('update-game-scenario',{content,expected},id),
  gameScenarios,publishedCatalog,selectScenario,saveQuestionBank,player:()=>state?.player||{},
  save:savePeople,savePlayer:player=>send('player',{player})
 };
})();
