window.Voices=(()=>{
 const key='parttime.player.voice',server=location.origin==='http://127.0.0.1:8765';
 const local=()=>server&&CharacterLibrary.localAudio;
 const sets={
 player:[
 ['welcome','招呼','いらっしゃいませ！'],['next','下一位','次の方！'],
 ['ok','確認','かしこまりました。'],['heat','加熱','お温めします。'],['cold','不加熱','そのままお渡しします。'],['ticket','發券','発券します。'],['bill','繳費','お支払いを承ります。'],['bag','只要袋子','袋だけですね。'],['receipt','只要收據','レシートだけですね。'],['change','找零','お釣りです。'],
 ['total','結帳','合計は{合計}円です。{付款}円お預かりします。お釣りは？'],['amount','找零金額','{找零}']],
 guest:[
 ['simple','一般結帳','これで全部です。お会計をお願いします。'],['bagYes','要袋子','袋も一枚お願いします。'],['bagNo','不用袋子','袋は結構です。'],['receiptYes','要收據','レシートもお願いします。'],['receiptNo','不用收據','レシートは不要です。'],
 ['hot','熱食','{商品}を一つお願いします。'],['cig','香菸','たばこを一つください。'],['ticket','票券','この申込用紙で{票種}のチケットをお願いします。'],['bill','繳費','この払込票の支払いをお願いします。'],['heat','要加熱','{商品}だけ温めてください。'],['cold','不用加熱','{商品}は温めなくて大丈夫です。']]
 };
 const demo={合計:'570',付款:'1000',找零:'よんひゃくさんじゅうえん',商品:'弁当',票種:'映画'};
 const fresh=(gender='female')=>({gender,ref:'',pitch:0,rate:1,lines:{},seed:Math.floor(Math.random()*1000000)});
 function normalize(v,gender='female'){
  if(Array.isArray(v)){
   const [gender,ref,pitch,rate,seed]=v;
   v={gender:gender===1?'male':'female',ref,pitch,rate,seed};
  }
  return {...fresh(gender),seed:42,...v,lines:{...v?.lines}};
 }
 function storeProfile(voice){
  const {gender,ref,pitch,rate,seed,lines,...options}=normalize(voice);
  if(Object.keys(lines).length)options.lines=lines;
  return {voice:[gender==='male'?1:0,ref,Number(pitch),Number(rate),Number(seed)],
   ...(Object.keys(options).length?{voiceOptions:options}:{})};
 }
 function player(){
  const v=normalize(CharacterLibrary.player());
  if(v.lines.next?.text==='次の方、どうぞ。')v.lines.next={...v.lines.next,text:'次の方！'};
  return {...v,owner:'player'};
 }
 function line(v,role,id,vars={}){
  const template=sets[role].find(row=>row[0]===id)?.[2]||'';
  const edit=v.lines[id]||{};
  const wording=role==='player'&&id==='next'&&edit.text==='次の方、どうぞ。'?template:edit.text;
  const text=(wording||template).replace(/\{([^}]+)\}/g,(_,k)=>vars[k]??demo[k]??'');
  return {...v,text};
 }
 function exact(v,text){
  const id=sets.player.find(row=>row[2]===text)?.[0];
  return id?line(v,'player',id):{...v,text};
 }
 async function post(path,data,useServer=local()){
  if(!useServer)throw Error('請在角色管理服務模式中生成配音。');
  const r=await fetch('/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  if(!r.ok){
   const result=r.headers.get('Content-Type')?.includes('application/json')?await r.json():null;
   throw Error(result?.error||'請確認 Fish Speech 已啟動、參考聲線可用');
  }
  return r;
 }
 const pending=new Map();
 function parameters(v){
  const pitch=Number(v.pitch)+(v.ref||v.gender==='male'?0:2);
  return {gender:v.gender,maleVoice:v.maleVoice||"Reed",owner:v.owner,prompt:String(v.prompt||'').trim(),text:v.text,seed:v.seed,ref:v.ref,pitch,rate:Number(v.rate)};
 }
 const clipFolders=new Map();
 async function clipKey(value){
  // Match the filename keys in voice_server.py for strings.
  const bytes=new TextEncoder().encode(JSON.stringify(value));
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('');
 }
 async function publishedClip(v){
  const text=v.text?.trim();
  if(!v.owner||!text)return null;
  if(!clipFolders.has(v.owner))clipFolders.set(v.owner,v.owner==='player'?'player':clipKey(v.owner));
  const [folder,name]=await Promise.all([clipFolders.get(v.owner),clipKey(text)]);
  const scenario=v.audioScenario??CharacterLibrary.audioScenario;
  const path=`audio/${scenario?`scenarios/${scenario}`:'original'}/${folder}/${name}.wav`;
  if(location.protocol==='file:'){
   const src=new URL('../data/'+path,location.href).href;
   const found=await new Promise(resolve=>{
     const audio=new Audio();
     audio.preload='metadata';
     audio.onloadedmetadata=()=>resolve(true);
     audio.onerror=()=>resolve(false);
     audio.src=src;
   });
   return found?src:null;
  }
  const r=await fetch(path);
  if(!r.ok)return null;
  const blob=await r.blob();
  return blob.size>44&&await blob.slice(0,4).text()==='RIFF'?blob:null;
 }
 async function clip(v,cached=false,job,force=false,probe=false){
  const useServer=v.audioScenario===undefined?local():server&&v.audioWritable===true;
  if(!useServer&&cached)return publishedClip(v);
  const req={...parameters(v),scenario:v.audioScenario??CharacterLibrary.scenario,cached,job,force,...(probe?{probe:true}:{})};
  const tag=JSON.stringify(req);
  if(!pending.has(tag))pending.set(tag,post('speak',req,useServer).then(r=>r.status===204?null:probe?true:r.blob()).finally(()=>pending.delete(tag)));
  return pending.get(tag);
 }
 // Keep this shift's clips in memory even if the editor replaces a file.
 const prepared=new Map();
 const identity=v=>JSON.stringify([v.audioScenario,parameters(v)]);
 function loadClip(v){
  const key=identity(v);
  if(!prepared.has(key)){
   const request=clip(v,true).catch(()=>null).then(blob=>{
    if(!blob&&prepared.get(key)===request)prepared.delete(key);
    return blob;
   });
   prepared.set(key,request);
  }
  return prepared.get(key);
 }
 function preload(...lines){
  if(CharacterLibrary.silent)return;
  if(!local())for(const v of lines)loadClip(v);
 }
 async function prepare(lines,report,force=false){
  const unique=new Map(lines.map(v=>[identity(v),v]));
  let done=0;
  for(const v of unique.values()){
   report(done,unique.size);
   const blob=await clip(v,false,undefined,force);
   if(!blob||blob.size<=44)throw Error('未取得有效音檔');
   report(++done,unique.size);
  }
 }
 async function replay(v){
  stop();
  const blob=await clip(v,true);
  if(!blob)throw Error('缺少配音，請先生成配音。');
  await play(blob,v);
 }
 async function playOrPrepare(v,selected,report=()=>{}){
  stop();
  const blob=await clip(v,true)||await preview(v,report,()=>false);
  if(selected())await play(blob,v);
 }
 let active,token=0,mouthTimer,stopReading;
 function mouth(owner,open){
  window.dispatchEvent(new CustomEvent('voice-mouth',{detail:{owner,open}}));
 }
 function closeMouth(){
  clearInterval(mouthTimer);mouth(null,false);
 }
 function stop(){
  closeMouth();token++;queue=Promise.resolve();
  if(active){active.pause();URL.revokeObjectURL(active.src);active=null}
  stopReading?.();
 }
 function play(blob,v){
  const a=active=new Audio(typeof blob==='string'?blob:URL.createObjectURL(blob));a.volume=1;
  a.onplaying=()=>{
   if(active!==a)return;
   clearInterval(mouthTimer);
   const animate=()=>mouth(v.owner,Math.floor(a.currentTime*8)%2===0);
   animate();mouthTimer=setInterval(animate,55);
  };
  a.onwaiting=()=>{if(active===a)closeMouth()};
  const finish=()=>{
   URL.revokeObjectURL(a.src);
   if(active===a){closeMouth();active=null}
  };
  a.onended=a.onpause=a.onerror=finish;
  return a.play().catch(err=>{finish();throw err});
 }
 let queue=Promise.resolve();
 function say(v,interrupt=false){
  if(interrupt)stop();
  if(CharacterLibrary.silent)return;
  const id=token;
  queue=queue.then(async()=>{
   if(id!==token)return false;
   const wav=await loadClip(v);
   if(id!==token||!wav)return false;
   return new Promise(resolve=>{
    const start=play(wav,v);
    const audio=active;
    const done=event=>{
     if(active===audio){URL.revokeObjectURL(audio.src);active=null}
     resolve(event?.type==='ended');
    };
    for(const event of ['ended','error','pause'])audio.addEventListener(event,done,{once:true});
    start.catch(done);
   });
  }).catch(()=>{});
  return queue;
 }
 async function listen(v){
  const id=token;
  if(await say(v))return true;
  const scenario=new URLSearchParams(location.search).get('scenario');
  try{
   if(scenario&&localStorage.getItem('parttime.webVoiceOff:'+scenario)==='1')return false;
  }catch{}
  if(id!==token||!window.speechSynthesis||!window.SpeechSynthesisUtterance)return false;
  const speech=window.speechSynthesis;
  const utterance=new SpeechSynthesisUtterance(v.text);
  utterance.lang='ja-JP';
  utterance.rate=Number(v.rate)||1;
  utterance.voice=speech.getVoices().find(voice=>/^ja(?:-|$)/i.test(voice.lang))??null;
  return new Promise(resolve=>{
   const cancel=()=>{speech.cancel();finish(false)};
   const timer=setTimeout(cancel,Math.max(15000,v.text.length*850));
   function finish(played){
    clearTimeout(timer);
    if(stopReading===cancel)stopReading=null;
    resolve(played);
   }
   stopReading=cancel;
   utterance.onend=()=>finish(true);
   utterance.onerror=()=>finish(false);
   speech.speak(utterance);
  });
 }
 async function sayParts(parts,full,deviceVoice=false){
  if(CharacterLibrary.silent)return;
  if(!parts.length||parts.length===1&&identity(parts[0])===identity(full))
   return deviceVoice?listen(full):say(full);
  const id=token;
  const available=await Promise.all(parts.map(loadClip));
  if(id!==token)return;
  if(available.some(blob=>!blob)){
   const whole=await loadClip(full);
   if(id!==token)return;
   if(whole)return say(full);
   if(!deviceVoice)return;
  }
  for(const voice of parts){
   if(id!==token)return;
   if(deviceVoice)await listen(voice);
   else await say(voice);
  }
 }
 async function preview(v,report,selected,force=false){
  const job=crypto.randomUUID();
  report(0);
  let timer,finished=false;
  async function poll(){
   try{
    const [value,label]=await (await post('progress',{job})).json();
    if(!finished)report(value,label);
   }catch{}
   if(!finished)timer=setTimeout(poll,900);
  }
  timer=setTimeout(poll,350);
  let blob;
  try{blob=await clip(v,false,job,force)}
  finally{finished=true;clearTimeout(timer)}
  report(100,'音檔已就緒');
  if(selected()){
   stop();
   try{await play(blob,v)}catch{ /* The replay control remains available. */ }
  }
  return blob;
 }
 return {available:async v=>!!(await clip(v,true,undefined,false,true)),calls:sets.player.slice(0,2),prepare,preload,replay,playOrPrepare,clear:()=>prepared.clear(),sets,fresh,normalize,storeProfile,player,line,exact,get local(){return local()},stop,say,sayParts,listen,preview,play,save:v=>CharacterLibrary.savePlayer(v),refs:async()=>await (await post('voices',{})).json()};
})();
