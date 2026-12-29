window.VoiceEditor=(()=>{
 const host=document.createElement('section');
 host.id='voicePanel';host.hidden=true;document.getElementById('studio').append(host);
 const tabs=document.querySelectorAll('#studioTabs button');
 let auditionVersion=0;
 function openPage(panel){
  auditionVersion++;Voices.stop();
  for(const b of tabs){
   const shown=b.getAttribute('aria-controls')===panel;
   b.setAttribute('aria-pressed',String(shown));
   document.getElementById(b.getAttribute('aria-controls')).hidden=!shown;
  }
 }
 for(const b of tabs)b.onclick=()=>openPage(b.getAttribute('aria-controls'));

 host.innerHTML=`<header class="panelHeader">
  <h3>聲線設定</h3>
  <div class="voiceGender" role="group" aria-label="性別"><button type="button" data-gender="male">男生</button><button type="button" data-gender="female">女生</button></div>
 </header>
 <div class="voiceChoices">
  <label for="toneMenu">語氣<select id="toneMenu"></select></label>
  <label for="voiceRef">聲線<select id="voiceRef"></select></label>
  <input id="customTone" aria-label="自訂語氣" maxlength="160" placeholder="自訂語氣" hidden>
 </div>
 <div id="voiceBase"></div>
 <header class="panelHeader voiceAudition"><h3 id="auditionTitle" tabindex="-1">試聽</h3><button type="button" id="listen" aria-label="播放試聽">▶</button></header>
 <textarea id="voiceText" lang="ja" rows="2" maxlength="180" aria-label="試聽文字"></textarea>
 <p id="voiceStatus" role="status" hidden></p>`;

 const $=id=>document.getElementById(id);
 const genders=host.querySelectorAll('[data-gender]');
 let guest=Voices.fresh(),player=Voices.player(),role='guest',refs=[];
 let savedPlayer=JSON.stringify(player);
 const drafts=new Map(),auditions=new WeakMap(),jobs=new Map();
 let personId=crypto.randomUUID();
 const profile=()=>role==='player'?player:guest;
 const matchesGender=(ref,gender)=>(gender==='male'?/^m(?:0[1-9]|[1-9][0-9])$/:/^f(?:0[1-9]|[1-9][0-9])$/).test(ref);
 const styles=[
  ['挑逗','flirtatious tone'],['浪漫','soft romantic tone'],['深情','tender, heartfelt tone'],
  ['溫柔','gentle tone'],['害羞','shy tone'],['撒嬌','playful, affectionate tone'],
  ['低沉','low voice'],['生氣','angry'],['興奮','excited'],['耳語','whisper'],
  ['帶笑意','laughing tone'],['嘆氣','sigh'],['冷淡','detached tone'],['疲倦','tired tone']
 ];
 const tone=$('toneMenu'),customTone=$('customTone'),textField=$('voiceText');
 tone.add(new Option('自然',''));
 for(const [name,value] of styles)tone.add(new Option(name,'['+value+']'));
 tone.add(new Option('自訂語氣','custom'));

 function status(message){
  $('voiceStatus').textContent=message;
  $('voiceStatus').hidden=!message;
 }
 function lockControls(){
  const job=jobs.get(profile());
  const busy=!!job||(role==='guest'&&!!window.ScriptEditor?.busy(personId));
  for(const control of host.querySelectorAll('input,select,textarea,button'))control.disabled=busy;
  const listen=$('listen');
  const {ref,gender}=profile();
  listen.disabled=busy||!textField.value.trim()||!matchesGender(ref,gender);
  listen.textContent=job?job.percent+'%':'▶';
  listen.setAttribute('aria-busy',String(!!job));
  window.dispatchEvent(new Event('voice-job-change'));
 }
 function options(){
  const {ref,gender}=profile(),menu=$('voiceRef');
  menu.replaceChildren();
  const placeholder=new Option('請選擇聲線','');
  placeholder.disabled=true;
  menu.add(placeholder);
  const compatible=[...new Set([...refs,ref])].filter(id=>matchesGender(id,gender)).sort();
  for(const id of compatible)menu.add(new Option(id,id));
  menu.value=matchesGender(ref,gender)?ref:'';
  for(const button of genders)button.setAttribute('aria-pressed',String(button.dataset.gender===gender));
 }
 function sliders(){
  const area=$('voiceBase');area.replaceChildren();
  for(const [k,title,min,max,step] of [['pitch','音調',-8,8,1],['rate','語速',.65,1.45,.05]]){
   const row=document.createElement('label');
   row.innerHTML='<span>'+title+'</span><input type="range"><output></output>';
   const input=row.querySelector('input'),out=row.querySelector('output');
   Object.assign(input,{min,max,step,value:profile()[k]});
   const print=()=>out.textContent=k==='pitch'?(+input.value>0?'+':'')+input.value+' 半音':Math.round(input.value*100)+'%';
   input.oninput=()=>{profile()[k]=+input.value;print()};
   print();area.append(row);
  }
 }
 function render(){
  auditionVersion++;Voices.stop();status('');
  const v=profile();
  options();sliders();
  customTone.value=v.prompt||'';
  tone.value=[...tone.options].some(option=>option.value===customTone.value)?customTone.value:'custom';
  customTone.hidden=tone.value!=='custom';
  textField.value=auditions.get(v)??Voices.line(v,role,role==='player'?'welcome':'simple').text;
  lockControls();
 }
 for(const button of genders)button.onclick=()=>{
  const v=profile();
  if(v.gender===button.dataset.gender)return;
  v.gender=button.dataset.gender;v.ref='';
  options();lockControls();
  button.dispatchEvent(new Event('change',{bubbles:true}));
 };
 $('voiceRef').onchange=e=>{
  profile().ref=e.target.value;
  lockControls();
 };
 tone.onchange=()=>{
  customTone.hidden=tone.value!=='custom';
  profile().prompt=customTone.value=customTone.hidden?tone.value:'';
  if(!customTone.hidden)customTone.focus();
 };
 customTone.oninput=()=>profile().prompt=customTone.value;
 textField.oninput=()=>{
  auditions.set(profile(),textField.value);
  status('');lockControls();
 };
 $('listen').onclick=async()=>{
  const v=profile(),text=textField.value.trim(),version=++auditionVersion;
  const guestId=role==='guest'?personId:null;
  const owner=guestId?'guest:'+guestId:'player';
  if(!text||jobs.has(v))return;
  const job={guestId,percent:0};
  jobs.set(v,job);
  Voices.stop();status('');lockControls();
  try{
   const blob=await Voices.preview({...v,text,owner:'preview'},percent=>{
    job.percent=percent;
    if(profile()===v)lockControls();
   },()=>false);
   if(version===auditionVersion&&!host.hidden)await Voices.play(blob,{owner});
  }catch(e){
   if(version===auditionVersion&&!host.hidden)status(e.message);
  }finally{
   jobs.delete(v);
   if(profile()===v)lockControls();
  }
 };
 render();
 Voices.refs().then(list=>{refs=list;options()}).catch(()=>{});
 return {
  forGuest:(id,saved)=>personId===id?guest:drafts.get(id)||Voices.normalize(saved),
  lock:lockControls,
  busy:id=>[...jobs.values()].some(job=>job.guestId===id),
  hasJobs:()=>jobs.size>0,
  loadScenario(){
   drafts.clear();
   player=Voices.player();
   savedPlayer=JSON.stringify(player);
  },
  id:()=>personId,
  read:()=>guest,
  saved:id=>drafts.set(id,guest),
  playerChanged:()=>JSON.stringify(player)!==savedPlayer,
  async savePlayer(){
   const voice=structuredClone(player);
   if(!CharacterLibrary.filename)await Voices.prepare(Scripts.playerLines(voice),()=>{});
   await Voices.save(voice);
   savedPlayer=JSON.stringify(voice);
  },
  showPlayer(){
   role='player';render();openPage('voicePanel');
   $('auditionTitle').focus();
  },
  showGuest(){
   role='guest';render();
  },
  load(v,id=null){
   personId=id||crypto.randomUUID();
   guest=id&&drafts.has(id)?drafts.get(id):v?Voices.normalize(v):Voices.fresh();
   if(id)drafts.set(id,guest);
   if(role==='guest')render();
  }
 };
})();
