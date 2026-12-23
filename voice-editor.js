window.VoiceEditor=(()=>{
 const host=document.createElement('section');
 host.id='voicePanel';host.hidden=true;document.getElementById('studio').append(host);
 const tabs=document.querySelectorAll('#studioTabs button');
 function openPage(panel){
  for(const b of tabs){
   const shown=b.getAttribute('aria-controls')===panel;
   b.setAttribute('aria-pressed',String(shown));
   document.getElementById(b.getAttribute('aria-controls')).hidden=!shown;
  }
 }
 for(const b of tabs)b.onclick=()=>{Voices.stop();openPage(b.getAttribute('aria-controls'));if(!host.hidden)syncOwner()};

 host.innerHTML=`<h2>日文配音</h2>
 <div class="switches"><button data-role="guest">客人</button><button data-role="player">玩家</button></div>
 <p id="voiceOwner"></p>
 <details class="voiceOptions"><summary>聲線設定</summary><div class="voiceRow"><select id="voiceGender" aria-label="性別"><option value="female">女性</option><option value="male">男性</option></select>
 <select id="voiceRef" aria-label="參考聲線"></select><button id="reloadRefs" title="更新聲線">更新</button></div>
 <p class="note">日文男聲可切換 Reed、Eddy、Rocko、Grandpa。選好後按 ▶ 。若要使用情緒提示詞，請選 Fish Speech 參考聲線。</p>
 <div id="voiceBase"></div><div id="basePrompt"></div></details><h3 id="lineOwner">台詞</h3>
 <select id="voiceLine" aria-label="選擇台詞"></select>
 <textarea id="voiceText" lang="ja" rows="3" maxlength="180" aria-label="日文台詞"></textarea>

 <button id="listen" title="試聽" aria-label="試聽">▶</button> <button id="remake">重新生成</button> <button id="undoLine" class="secondary">重設本句</button>
 <p id="voiceStatus" role="status"></p>
 <button id="saveVoice">儲存</button>
 <div id="playerBatch" hidden>
  <h3>玩家台詞 <span id="lineCount"></span></h3>
  <p class="note">只生成歡迎光臨和下一位。回答、結帳與找零只顯示文字。生成時會一併儲存目前的玩家設定。</p>
  <button id="allPlayer">生成全部配音</button>
  <button id="missingPlayer">只生成缺少的配音</button>
  <div id="playerLines"></div>
 </div>`;
 const $=id=>document.getElementById(id);
 let guest=Voices.fresh(),player=Voices.player(),role='guest',refs=[];
 const jobs=new Map(),drafts=new Map(),savedLine=new WeakMap();
 let personId=crypto.randomUUID();
 function syncOwner(){
  $('lineOwner').textContent=(role==='player'?'玩家':$('personName').value||'新角色')+' ／ 台詞';
  $('voiceOwner').textContent=role==='player'?'玩家設定套用至所有班次':'客人 · '+($('personName').value||'新角色');
 }
 function lockControls(){
  const busy=jobs.get(profile())?.busy===true||(role==='guest'&&!!window.ScriptEditor?.busy(personId));
  for(const c of host.querySelectorAll('input,select,textarea,#listen,#remake,#undoLine,#saveVoice,#playerBatch button'))c.disabled=busy;
  if(busy)status('這位角色的配音設定暫時鎖定，可切換其他角色。');
 }
 function drawJob(job){
  const row=job.row;
  row.querySelector('strong').textContent=job.name+' · '+job.title;
  row.querySelector('progress').value=job.percent;
  row.querySelector('b').textContent=job.failed?'未完成':job.percent+'%';
  row.querySelector('span').textContent=job.label;
  row.querySelector('.replay').hidden=!job.blob;
  row.querySelector('.close').hidden=job.busy;
 }
 function newJob(owner,v){
  const old=jobs.get(owner);
  if(old)old.row.remove();
  const row=document.createElement('article');
  const job={row,name:role==='player'?'玩家':$('personName').value||'新角色',title:$('voiceLine').selectedOptions[0].textContent,
   percent:0,label:'準備中',busy:true,owner,role,line:id(),personId:role==='guest'?personId:null};
  row.innerHTML='<header><strong></strong><b></b></header><progress max="100"></progress><div class="controls"><span></span><button class="replay" title="重播" aria-label="重播">▶</button><button class="close secondary" aria-label="關閉紀錄">×</button></div>';
  row.querySelector('.replay').onclick=()=>{Voices.stop();Voices.play(job.blob,v).catch(()=>status('無法播放此音檔'))};
  row.querySelector('.close').onclick=()=>{row.remove();jobs.delete(owner)};
  jobs.set(owner,job);$('voiceJobs').prepend(row);drawJob(job);
  return job;
 }
 const profile=()=>role==='guest'?guest:player;
 const lines=()=>role==='player'?Voices.calls:Voices.sets.guest;
 const id=()=>$('voiceLine').value;
 const change=()=>profile().lines[id()]??={};
 function status(s){$('voiceStatus').textContent=s}
 const maleVoices=['Reed','Eddy','Rocko','Grandpa'];
 function options(){
  const v=profile(),menu=$('voiceRef'),male=v.gender==='male';
  const name=maleVoices.includes(v.maleVoice)?v.maleVoice:'Reed';
  menu.replaceChildren();
  const local=document.createElement('optgroup');
  local.label=male?'Mac 日文男聲':'預設';
  if(male){
   for(const voice of maleVoices)local.append(new Option(voice,'mac:'+voice));
  }else local.append(new Option('Fish Speech 自動聲線',''));
  menu.append(local);
  const fish=document.createElement('optgroup');
  fish.label='Fish Speech 參考聲線';
  for(const ref of new Set([...refs,v.ref].filter(Boolean)))fish.append(new Option(ref,'fish:'+ref));
  if(fish.children.length)menu.append(fish);
  menu.value=v.ref?'fish:'+v.ref:male?'mac:'+name:'';
 }
 async function reload(){
  try{refs=await Voices.refs();options();status(refs.length?'已更新參考聲線':'尚未建立參考聲線，可使用自動聲線。')}
  catch{status(Voices.local?'未連上 Fish Speech，可試聽已快取的台詞。':'請雙擊「啟動角色管理.command」使用本機配音。')}
 }
 function sliders(container){
  const area=$(container);area.replaceChildren();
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
 const styles=[
  ['挑逗','flirtatious tone'],['浪漫','soft romantic tone'],['深情','tender, heartfelt tone'],
  ['溫柔','gentle tone'],['害羞','shy tone'],['撒嬌','playful, affectionate tone'],
  ['低沉','low voice'],['生氣','angry'],['興奮','excited'],['耳語','whisper'],
  ['帶笑意','laughing tone'],['嘆氣','sigh'],['冷淡','detached tone'],['疲倦','tired tone']
 ];
 function promptControl(){
  const box=$('basePrompt');
  box.className='promptBox';
  box.innerHTML='<label for="toneMenu">語氣</label><select id="toneMenu"></select><input aria-label="自訂語氣" maxlength="160" placeholder="自訂提示詞">';
  const menu=box.querySelector('select'),input=box.querySelector('input');
  menu.add(new Option('自然',''));
  for(const [name,value] of styles)menu.add(new Option(name,'['+value+']'));
  menu.add(new Option('自訂提示詞','custom'));
  input.value=profile().prompt||'';
  menu.value=!input.value||styles.some(([,v])=>'['+v+']'===input.value)?input.value:'custom';
  input.hidden=menu.value!=='custom';
  menu.onchange=()=>{
   input.hidden=menu.value!=='custom';
   profile().prompt=input.value=input.hidden?menu.value:'';
   if(!input.hidden)input.focus();
  };
  input.oninput=()=>profile().prompt=input.value;
 }
 function selectLine(){
  $('voiceText').value=profile().lines[id()]?.text??lines().find(row=>row[0]===id())[2];
 }
 function renderPlayer(){
  $('playerBatch').hidden=role!=='player';
  if(role!=='player')return;
  const rows=Scripts.playerLines(player);
  $('lineCount').textContent='· '+rows.length+' 句';
  $('playerLines').replaceChildren();
  for(const v of rows){
   const row=document.createElement('div'),text=document.createElement('span'),play=document.createElement('button');
   row.className='scriptLine';text.textContent=v.text;text.lang='ja';play.textContent='▶';play.title='試聽';play.setAttribute('aria-label','試聽');
   play.onclick=async()=>{try{await Voices.replay(v)}catch(e){status(e.message)}};
   const redo=document.createElement('button');
   redo.type='button';redo.textContent='重新生成';
   redo.onclick=()=>preview(true,v);
   row.append(text,play,redo);$('playerLines').append(row);
  }
 }
 async function generatePlayer(force){
  if(jobs.get(player)?.busy)return;
  const owner=structuredClone(player),lines=Scripts.playerLines(owner);
  if(force&&!confirm('重新生成全部 '+lines.length+' 句玩家配音，並覆蓋原音檔？'))return;
  const job=newJob(player,lines[0]);job.title=force?'全部玩家台詞':'補齊玩家台詞';
  drawJob(job);lockControls();
  try{
   await Voices.save(owner);
   await Voices.prepare(lines,(count,total)=>{
    job.percent=Math.floor(count*100/total);job.label=count+' / '+total+' 句';drawJob(job);
   },force);
   job.label='玩家配音已備妥';
  }catch(e){job.failed=true;job.label=e.message}
  finally{
   job.busy=false;drawJob(job);
   if(role==='player'){renderPlayer();lockControls();status(job.label)}
  }
 }
 $('allPlayer').onclick=()=>generatePlayer(true);
 $('missingPlayer').onclick=()=>generatePlayer(false);
 host.addEventListener('change',()=>{if(role==='player'){renderPlayer();lockControls()}});
 $('voiceText').addEventListener('input',()=>{if(role==='player')queueMicrotask(renderPlayer)});
 $('undoLine').addEventListener('click',()=>queueMicrotask(renderPlayer));
 function render(){
  Voices.stop();status('');
  host.querySelectorAll('[data-role]').forEach(b=>b.className=b.dataset.role===role?'':'secondary');
  syncOwner();
  $('saveVoice').textContent=role==='player'?'儲存玩家設定':'連同角色儲存';
  $('voiceGender').value=profile().gender;options();sliders('voiceBase');promptControl();
  $('voiceLine').replaceChildren(...lines().map(([k,title])=>new Option(title,k)));
  if(savedLine.has(profile()))$('voiceLine').value=savedLine.get(profile());
  selectLine();renderPlayer();lockControls();
 }
 host.querySelectorAll('[data-role]').forEach(b=>b.onclick=()=>{role=b.dataset.role;render()});
 $('voiceGender').onchange=e=>{profile().gender=e.target.value;profile().ref='';options()};
 $('voiceRef').onchange=e=>{
  Voices.stop();
  const v=profile(),value=e.target.value;
  v.ref=value.startsWith('fish:')?value.slice(5):'';
  if(value.startsWith('mac:'))v.maleVoice=value.slice(4);
  status('按 ▶ 播放目前台詞，儲存後套用至遊戲。');
 };
 $('voiceLine').onchange=()=>{savedLine.set(profile(),id());selectLine()};
 $('voiceText').oninput=e=>change().text=e.target.value;
 $('undoLine').onclick=()=>{delete profile().lines[id()];selectLine()};
 $('reloadRefs').onclick=reload;
 async function preview(redo,actual=null){
  const owner=profile();
  if(jobs.get(owner)?.busy||(role==='guest'&&ScriptEditor.busy(personId)))return;
  const v=actual||Voices.line({...owner,owner:role==='player'?'player':'guest:'+personId},role,id(),id()==='hot'?{商品:'唐揚げ'}:{});
  const job=newJob(owner,v);
  if(actual){job.title=v.text;drawJob(job)}
  const selected=()=>profile()===owner&&!host.hidden;
  lockControls();
  try{
   job.blob=await Voices.preview(v,(value,label)=>{
    job.percent=value;job.label=label;drawJob(job);
   },selected,redo);
   if(actual)await Voices.save(owner);
   job.label=actual?'本句配音已更新':'音檔已快取';
  }catch(e){job.failed=true;job.label=e.message}
  finally{
   job.busy=false;drawJob(job);
   if(profile()===owner){lockControls();status(job.failed||actual?job.label:'音檔已快取，儲存後套用至遊戲。')}
  }
 }
 $('listen').onclick=()=>preview(false);$('remake').onclick=()=>preview(true);
 $('saveVoice').onclick=async()=>{
  if(role==='player'){try{await Voices.save(player);status('玩家設定已存到本機。')}catch(e){status(e.message)}}
  else $('editor').requestSubmit($('save'));
 };
 $('editor').addEventListener('input',()=>{if(role==='guest')syncOwner()});
 render();reload();
 return {
  forGuest:(id,saved)=>personId===id?guest:drafts.get(id)||Voices.normalize(saved),
  lock:()=>{renderPlayer();lockControls()},
  busy:id=>[...jobs.values()].some(j=>j.busy&&j.personId===id),
  id:()=>personId,
  read:()=>guest,
  syncOwner,
  saved(id,name){
   const job=jobs.get(guest);
   if(job){job.personId=id;job.name=name;drawJob(job)}
   drafts.set(id,guest);
  },
  load(v,id=null){
   personId=id||crypto.randomUUID();
   guest=id&&drafts.has(id)?drafts.get(id):v?Voices.normalize(v):Voices.fresh();
   if(id)drafts.set(id,guest);
   role='guest';render();
  }
 };
})();
