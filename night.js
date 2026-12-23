function startNight(){
 document.body.classList.add('vertical');
 const root=document.createElement('main');
 root.id='night';document.body.append(root);
 root.innerHTML=`
 <div class="shop"><div class="guest"></div></div>
 <header><time>00:00</time><canvas width="480" height="92" aria-label="心電圖"></canvas><span>第一天</span></header>
 <div class="counter"><button id="takeBag">${productArt('レジ袋')}<small>¥3</small></button></div>
 <div class="station">
  <div class="machine">
   <div id="paperKey"><span id="paperLabel"></span><div class="slot"></div></div>
   <div id="bin" class="appliance"><span class="applianceWindow" aria-hidden="true"></span><span>垃圾桶</span></div>
   </div>
  <div class="keys"></div>
  <div class="dock">
   <button id="reader" aria-label="按住拖曳掃碼"><svg viewBox="0 0 16 20" shape-rendering="crispEdges" aria-hidden="true">
   <path fill="#090909" d="M2 0h12v1h1v1h1v6h-1v1h-2v1h-2v9h-1v1H6v-1H5v-9H3V9H1V8H0V2h1V1h1Z"/>
   <path fill="#272727" d="M2 1h12v1h1v5h-1v1h-2v1H4V8H2V7H1V2h1ZM6 10h4v8H6Z"/>
   <path fill="#080808" d="M2 2h12v4H2zM7 12h3v5H7z"/>
   <path class="lens" fill="#d74a42" d="M3 3h10v1H3z"/>
   <path fill="#474747" d="M3 6h10v1H3zM6 11h1v6H6z"/>
  </svg></button>
   <button id="eye" aria-label="按住翻譯" aria-pressed="false"><svg viewBox="0 0 42 26" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M2 13Q21 -9 40 13Q21 35 2 13Z"/><circle cx="21" cy="13" r="6"/><circle cx="21" cy="13" r="2" fill="currentColor"/></svg></button>
  </div>
 </div>
 <svg class="wire"><path stroke="#090b0c" stroke-width="4" fill="none"/></svg>
 <div id="speech" hidden><span id="speaker"></span><span id="words"></span><button id="advanceSpeech" aria-label="繼續對話"><span id="arrow">▼</span></button></div>
 <section class="notebookOverlay" role="dialog" aria-label="筆記本">
  <div class="notebook">
   <div class="notebookBar"><button id="rulesTab" aria-pressed="true">值班規則</button><button id="vocabTab" aria-pressed="false">收藏單字</button><button id="closeBook" hidden>關閉</button></div>
   <div class="notebookPage" id="rulesPage">
    <h1>第一夜</h1><p>00:00 — 06:00</p>
    <ul><li>聽到門鈴，兩秒內按「いらっしゃいませ」。</li><li>按住眼睛看翻譯，拖動掃碼機刷商品。</li><li>桌邊箭頭切換頁面。先選袋再取熱食，用微波爐加熱後取回桌面。</li><li>在第一頁拿收據，拖到畫面上就會放到桌面。要丟東西時，拖進第一頁的垃圾桶。</li><li>打開筆記本，可以點下方對話中的日文單字，再按「收藏」。</li></ul>
    <button id="begin" type="button">開始值班</button>
   </div>
   <div class="notebookPage" id="vocabPage" hidden><p id="emptyVocab">目前沒有收藏的單字。</p><ul id="savedWords"></ul></div>
  </div>
  <div class="notebookActions" hidden><span id="selectedWord" aria-live="polite">點選對話裡的單字</span><button id="saveWord" disabled>收藏</button></div>
 </section>
 <section class="splash" hidden></section>`;
 const get=s=>root.querySelector(s),keys=get('.keys'),desk=get('.counter'),reader=get('#reader'),eye=get('#eye'),speech=get('#speech'),overlay=get('.splash');
 const readings={
  '次の方':'つぎのかた','会計':'かいけい','領収書':'りょうしゅうしょ','発券':'はっけん','注文':'ちゅうもん','金額':'きんがく','合計':'ごうけい','現金':'げんきん','預':'あず','釣':'つ','円':'えん','袋':'ふくろ','一枚':'いちまい','一つ':'ひとつ','不要':'ふよう','必要':'ひつよう','温':'あたた','願':'ねが','店員':'てんいん','客':'きゃく','弁当':'べんとう','緑茶':'りょくちゃ','飲料水':'いんりょうすい','即席麺':'そくせきめん','唐揚げ':'からあげ','竜田揚げ':'たつたあげ','肉':'にく','番':'ばん','申込用紙':'もうしこみようし','映画':'えいが','受':'う','取':'と','入':'い','渡':'わた','結構':'けっこう','大丈夫':'だいじょうぶ','以上':'いじょう','作':'つく','商品':'しょうひん','選':'えら','支払':'しはら','少々':'しょうしょう','待':'ま','確認':'かくにん','買':'か','何':'なん','希望':'きぼう','持':'も','帰':'かえ','出':'だ','用意':'ようい','方':'かた','下':'くだ','印刷':'いんさつ','済':'ず','全部':'ぜんぶ','枚':'まい','手':'て','紙':'かみ','先':'さき','次':'つぎ','客様':'きゃくさま'
 };
 const pattern=new RegExp(Object.keys(readings).sort((a,b)=>b.length-a.length).join('|'),'g');
 const ruby=s=>s.replace(pattern,j=>'<ruby>'+j+'<rt>'+readings[j]+'</rt></ruby>');
 const pair=(jp,cn)=>({jp,cn});
 const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 const greet=pair('いらっしゃいませ','歡迎光臨'),pay=pair('お会計','結帳'),next=pair('次の方','下一位');
 let cn=false,clock=0,index=0,current,guests,errors,bad,phase='start',audio,deadline=0,alarm=0,expiry=0,stress=0,lastError=0,keyboard=[],lineNow,advanceText,typing,letters=0;
 const notebook=get('.notebookOverlay'),rulesTab=get('#rulesTab'),vocabTab=get('#vocabTab'),closeBook=get('#closeBook'),saveWord=get('#saveWord');
 const vocabularyKey='night.vocabulary';
 const vocabulary=new Map();
 const cigaretteNumbers=new Map(Array.from({length:100},(_,i)=>[numberReading(i+1)+'ばん',i+1]));
 const meanings=new Map([...words,...Object.entries({
  'これ':'這個、這些','全部':'全部','お会計':'結帳','会計':'結帳','合計':'合計',
  'お預かりします':'收下（敬語）','預かり':'收下、代為保管','お釣り':'找零','釣り':'找零','円':'日圓',
  'たばこ':'香菸','この':'這個（放在名詞前）','一つ':'一個、一份','一枚':'一張、一個（薄平物品的量詞）',
  '一':'一','枚':'張、枚（量詞）','つ':'個（量詞）','ばん':'號','袋':'袋子','結構':'不用了（婉拒）',
  'も':'也','は':'提示話題的助詞','を':'標示動作對象的助詞','の':'連接名詞、表示所屬的助詞','で':'表示方式或工具；也可表示到此為止',
  'だけ':'只、僅','温めて':'加熱（て形）','温めなくて':'不用加熱（否定て形）','温め':'加熱','なく':'沒有、不做','て':'連接動作的助詞',
  'ください':'請','大丈夫':'沒問題、可以','不要':'不需要','です':'是（禮貌說法）','か':'表示疑問的助詞',
  'お願いします':'麻煩您、拜託您','願い':'請求','ます':'表示禮貌語氣的語尾',
  '申込':'申請','用紙':'表單、用紙'
 })]);
 const dialogueTerms=new RegExp([...meanings.keys(),...cigaretteNumbers.keys()].sort((a,b)=>b.length-a.length).join('|')+'|[0-9]+','gu');
 const exampleLines=[
  pair('これで全部です。お会計をお願いします。','就這些，請幫我結帳。'),
  pair('合計は500円です。1000円お預かりします。お釣りは？','合計 500 日圓。收到 1000 日圓，該找多少？'),
  pair('じゅうにばんのたばこを一つお願いします。','請給我一包 12 號香菸。'),
  pair('袋も一枚お願いします。','也請給我一個袋子。'),
  pair('袋は結構です。','不用袋子。'),
  pair('この申込用紙で映画のチケットをお願いします。','請用這張申請單幫我印電影票。'),
  pair('弁当だけ温めてください。','請只加熱便當。'),
  pair('弁当は温めなくて大丈夫です。','便當不用加熱。'),
  pair('レシートは不要です。','不用收據。')
 ];
 function meaningOf(word){
  if(cigaretteNumbers.has(word))return cigaretteNumbers.get(word)+'號';
  if(/^\d+$/.test(word))return word+'（數字）';
  return meanings.get(word)||'';
 }
 function defaultExample(word){
  const example=exampleLines.find(line=>line.jp.includes(word));
  if(example)return example;
  if(words.has(word))return pair(word+'をお願いします。','請給我'+words.get(word)+'。');
  if(cigaretteNumbers.has(word))return pair(word+'のたばこをお願いします。','請給我'+meaningOf(word)+'香菸。');
  if(/^\d+$/.test(word))return pair('合計は'+word+'円です。','合計 '+word+' 日圓。');
  return null;
 }
 let selection=null,bookOpenedAt=0,remainingBell=0;
 try{
  const saved=JSON.parse(localStorage.getItem(vocabularyKey));
  if(Array.isArray(saved))for(const entry of saved){
   if(typeof entry==='string'){vocabulary.set(entry,defaultExample(entry));continue}
   if(typeof entry?.word==='string'&&typeof entry.jp==='string'&&typeof entry.cn==='string'){
    vocabulary.set(entry.word,pair(entry.jp,entry.cn));
   }
  }
 }catch{ /* The notebook can still collect words in this session. */ }
 const format=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');
 let since=0,baseMinute=0;
 function tick(m){
  since=performance.now();baseMinute=m;clock=index*60+m;
  get('time').textContent=format(clock);
 }
 setInterval(()=>{
  if(!notebook.hidden)return;
  const end={reply:11,product:19,scan:39,change:51,receipt:59,done:59}[phase];
  if(end===undefined)return;
  clock=index*60+Math.min(end,baseMinute+Math.floor((performance.now()-since)/2000));
  get('time').textContent=format(clock);
 },250);
 function label(el,p){
  el.innerHTML=(p.art?productArt(p.art):'')+(cn?esc(p.cn):ruby(esc(p.jp)));
 }
 function display(){
  label(get('#paperLabel'),pair('レシート','收據'));
  keyboard.forEach((entry,i)=>label(keys.children[i],entry[0]));
  if(!lineNow)return;
  get('#speaker').hidden=lineNow.staff;
  get('#speaker').textContent=lineNow.staff?'':current.name;
  if(!notebook.hidden){renderDialogueWords();return}
  get('#words').innerHTML=cn?esc(lineNow.cn):ruby(esc(lineNow.jp.slice(0,letters)));
 }
 function renderDialogueWords(){
  const dialogue=get('#words');
  const translations=lineNow.cn.split('\n');
  dialogue.replaceChildren();
  lineNow.jp.split('\n').forEach((jp,i)=>{
   if(i)dialogue.append('\n');
   let offset=0;
   for(const match of jp.matchAll(dialogueTerms)){
    const [word]=match;
    dialogue.append(jp.slice(offset,match.index));
    offset=match.index+word.length;
    const button=document.createElement('button');
    button.type='button';button.lang='ja';button.innerHTML=ruby(esc(word));
    button.setAttribute('aria-pressed',String(word===selection?.word));
    button.onclick=()=>{
     selection={word,jp,cn:translations[i]||lineNow.cn};
     dialogue.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed','false');
     button.setAttribute('aria-pressed','true');
     syncSelection();
    };
    dialogue.append(button);
   }
   dialogue.append(jp.slice(offset));
  });
 }
 function renderVocabulary(){
  get('#emptyVocab').hidden=vocabulary.size>0;
  get('#savedWords').innerHTML=[...vocabulary].map(([word,example])=>
   '<li><strong lang="ja">'+ruby(esc(word))+'</strong><div>'+esc(meaningOf(word)||'尚無中文釋義')+'</div>'+
   (example?'<div class="wordExample" lang="ja">'+ruby(esc(example.jp))+'</div><div>'+esc(example.cn)+'</div>':
    '<div class="wordExample">尚無例句</div>')+'</li>').join('');
 }
 function showVocabulary(on){
  get('#rulesPage').hidden=on;get('#vocabPage').hidden=!on;
  rulesTab.setAttribute('aria-pressed',String(!on));vocabTab.setAttribute('aria-pressed',String(on));
 }
 function syncSelection(){
  const saved=Boolean(vocabulary.get(selection?.word));
  get('#selectedWord').textContent=selection?selection.word+' · '+meaningOf(selection.word):'點選對話裡的單字';
  saveWord.textContent=saved?'已收藏':'收藏';saveWord.disabled=!selection||saved;
 }
 function notebookMode(open){
  notebook.hidden=!open;
  root.classList.toggle('notebook-open',open);
  notebookKey.inert=open;notebookKey.setAttribute('aria-expanded',String(open));
  desk.inert=open;station.inert=open||inStock();room.inert=tools.inert=open||!inStock();
  get('#advanceSpeech').hidden=open;
  if(open)selection=null;
  get('.notebookActions').hidden=!open||!lineNow;
  syncSelection();display();
 }
 function openNotebook(){
  if(!notebook.hidden||phase==='start'||phase==='over'||activeMove||dragId!==null||current?.waiting)return;
  bookOpenedAt=performance.now();
  clearTimeout(alarm);clearTimeout(expiry);clearInterval(heatingTimer);clearInterval(typing);
  remainingBell=deadline?Math.max(1,deadline-bookOpenedAt):0;
  showVocabulary(true);notebookMode(true);closeBook.focus();
 }
 closeBook.onclick=()=>{
  if(notebook.hidden||!bookOpenedAt)return;
  const now=performance.now();
  const paused=now-bookOpenedAt;
  bookOpenedAt=0;
  since+=paused;
  if(lastError)lastError+=paused;
  notebookMode(false);notebookKey.focus();
  if(lineNow&&letters<lineNow.jp.length)startTyping();
  if(oven.classList.contains('busy')){heatUntil+=paused;heatingTimer=setInterval(updateHeating,100)}
  if(remainingBell){deadline=now+remainingBell;expiry=setTimeout(expire,remainingBell);remainingBell=0}
  else schedule();
 };
 rulesTab.onclick=()=>showVocabulary(false);
 vocabTab.onclick=()=>showVocabulary(true);
 saveWord.onclick=()=>{
  if(!selection||vocabulary.get(selection.word))return;
  vocabulary.set(selection.word,pair(selection.jp,selection.cn));
  const entries=[...vocabulary].map(([word,example])=>example?{word,...example}:word);
  try{localStorage.setItem(vocabularyKey,JSON.stringify(entries))}catch{ /* Keep the in-session collection. */ }
  renderVocabulary();showVocabulary(true);syncSelection();
 };
 function language(on){cn=on;eye.setAttribute('aria-pressed',String(on));display()}
 eye.onpointerdown=e=>{eye.setPointerCapture(e.pointerId);language(true)};
 for(const event of ['pointerup','pointercancel','lostpointercapture'])eye.addEventListener(event,()=>language(false));
 eye.oncontextmenu=e=>e.preventDefault();
 eye.onkeydown=e=>{if(e.code==='Space'||e.code==='Enter'){e.preventDefault();language(true)}};
 eye.onkeyup=()=>language(false);eye.onblur=()=>language(false);
 function pad(entries){
  keyboard=entries;keys.replaceChildren();
  for(const [p,fn,style] of entries){
   const b=document.createElement('button');b.className=style||'';b.disabled=!fn;b.onclick=fn;keys.append(b);
  }
  display();
 }
 function message(p,staff=false,go=null){
  clearInterval(typing);lineNow=p?{...p,staff}:null;advanceText=go;
  speech.hidden=!p;get('#arrow').hidden=!go;letters=0;
  if(!p)return;
  if(p.voice&&p.voice.owner!=='player')Voices.say(p.voice);
  else if(p.parts)for(const voice of p.parts)Voices.say(voice);
  if(calm||staff)letters=p.jp.length;
  else startTyping();
  display();
 }
 function startTyping(){
  typing=setInterval(()=>{letters++;display();if(letters>=lineNow.jp.length)clearInterval(typing)},38);
 }
 function advanceLine(){
  if(!lineNow)return;
  if(!cn&&letters<lineNow.jp.length){letters=lineNow.jp.length;clearInterval(typing);display();return}
  if(advanceText){const go=advanceText;advanceText=null;go()}
 }
 get('#advanceSpeech').onclick=advanceLine;
 addEventListener('keydown',e=>{
  if(!notebook.hidden){
   if(e.key==='Escape'&&!closeBook.hidden){e.preventDefault();closeBook.click()}
   return;
  }
  if(e.code==='Space'&&lineNow&&!e.target.closest?.('button')&&!e.repeat){e.preventDefault();advanceLine()}
 });
 function sound(freq,delay,duration,amp){
  if(!audio)return;
  const o=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime+delay;
  o.frequency.value=freq;v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(amp,t+.012);
  v.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(v);v.connect(audio.destination);o.start(t);o.stop(t+duration);
 }
 const canvas=get('canvas'),ctx=canvas.getContext('2d');
 let beat=0,previous=performance.now();
 const trace=[[0,49],[.14,49],[.19,43],[.23,49],[.33,49],[.37,57],[.414,14],[.46,70],[.51,49],[.62,49],[.69,39],[.76,49],[1,49]];
 function wave(x){
  const i=trace.findIndex(([u])=>u>=x);
  if(i<=0)return 49;
  const [a,y]=trace[i-1],[b,z]=trace[i];
  return y+(z-y)*(x-a)/(b-a);
 }
 function ecg(t){
  if(!notebook.hidden&&phase!=='start'){previous=t;requestAnimationFrame(ecg);return}
  const strain=Math.min(1,stress)*Math.max(0,1-(t-lastError)/10500);
  beat=(beat+Math.min(50,t-previous)*(1+strain*.2)/1700)%1;previous=t;
  ctx.clearRect(0,0,480,92);
  const firstPulse=Math.max(0,1-Math.abs(beat-.32)/.075);
  const secondPulse=Math.max(0,1-Math.abs(beat-.43)/.06);
  const heartScale=1+firstPulse*.28+secondPulse*.15;
  ctx.save();
  ctx.translate(22,46);ctx.scale(heartScale,heartScale);
  ctx.fillStyle='#ff303b';ctx.font='42px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText('♥',0,0);
  ctx.restore();
  ctx.lineCap='round';ctx.lineWidth=3.5;
  const head=Math.min(1,beat*1.3);
  for(let k=0;k<88;k++){
   const x=head-k/175;
   if(x<=0)break;
   const u=Math.max(0,x-1/175);
   ctx.strokeStyle='rgba(255,38,48,'+((1-k/88)*Math.min(1,(1-beat)*5))+')';
   ctx.beginPath();ctx.moveTo(57+416*u,wave(u));ctx.lineTo(57+416*x,wave(x));ctx.stroke();
  }
  ctx.save();ctx.globalAlpha=Math.min(1,(1-beat)*6);ctx.shadowColor='#ff202b';ctx.shadowBlur=12;
  ctx.fillStyle='#ff4a54';ctx.beginPath();ctx.arc(57+416*head,wave(head),5,0,2*Math.PI);ctx.fill();ctx.restore();
  requestAnimationFrame(ecg);
 }
 requestAnimationFrame(ecg);
 function fault(type,question,selected,correct){
  errors.push({time:format(clock),type,question,selected,correct});bad.add(index);
  const now=performance.now();stress=Math.min(1.6,.92+stress*Math.max(0,1-(now-lastError)/10500));lastError=now;
 }
 function expire(){
  if(!deadline)return;
  deadline=0;fault('未按歡迎光臨','門鈴響起','兩秒內未按','兩秒內按歡迎光臨');schedule();
 }
 function schedule(){
  clearTimeout(alarm);
  if(!notebook.hidden||deadline||root.classList.contains('stock')||!['scan','done','receipt'].includes(phase))return;
  alarm=setTimeout(()=>{
   if(document.hidden||audio?.state!=='running'){schedule();return}
   sound(988,0,.75,.16);sound(784,.22,1,.14);
   deadline=performance.now()+2000;expiry=setTimeout(expire,2000);
  },1400+Math.random()*6800);
 }
 let clerk=Voices.player();
 function callOut(text){
  Voices.say(current.calls[text==='いらっしゃいませ！'?0:1],true);
 }
 function welcome(){
  callOut('いらっしゃいませ！');
  if(deadline&&performance.now()>=deadline)expire();
  if(!deadline){fault('多按了歡迎光臨','沒有門鈴聲','按了歡迎光臨','不需按鍵');return}
  clearTimeout(expiry);deadline=0;schedule();
 }
 function fixed(){
  const scan=phase==='scan';
  const entries=[[greet,welcome],[pay,scan&&!ovenItem&&current.items.every(x=>x.read)?checkout:null,'pay']];
  if(scan&&current.kind==='ticket')entries.push([pair('発券','發券'),current.issued?null:issueTicket]);
  entries.push([next,phase==='done'?finishGuest:null]);
  pad(entries);
  syncStock();
 }
 function stage(name,minutes){
  phase=name;tick(minutes);clearTimeout(alarm);
  syncStock();
 }
 function afterBell(fn){
  if(!deadline){fn();return}
  const wait=()=>{if(!deadline)fn();else setTimeout(wait,35)};
  wait();
 }
 function lockAction(fn){
  if(current.waiting)return;
  current.waiting=true;clearTimeout(alarm);
  afterBell(()=>{current.waiting=false;clearTimeout(alarm);fn()});
 }
 function ask(prompt,answers,right,then,type='問句回答錯誤',staff=false){
  message(prompt,staff);
  pad(shuf(answers.map((p,i)=>[p,()=>{
   Voices.stop();
   if(i!==right)fault(type,prompt.jp,p.jp,answers[right].jp);
   then(i);
  },'choice'])));
 }
 function item(name,price){return {name,price,read:false}}
 function itemArt(x){
  const art=productArt(x.name);
  if(!x.wrap)return art;
  const bagClass=x.wrap==='透明塑膠袋'?'sack clearBag':'sack';
  return '<span class="baggedFood">'+art+'<span class="'+bagClass+'" aria-hidden="true"></span></span>';
 }
 function addItem(x){
  const node=document.createElement('div');
  node.className='goods'+(productImage(x.name)?.group==='itemL'?' large':'');
  node.innerHTML=itemArt(x);node.setAttribute('aria-label',x.wrap?chinese(x.name)+'，'+x.wrap:chinese(x.name));
  desk.append(node);x.node=node;current.items.push(x);
  if(x.name.endsWith('番')||x.heated){
   const tag=document.createElement('em');tag.textContent=x.heated?'♨':x.name;node.append(tag);
  }
  movable(node,()=>!current.waiting&&dragId===null,target=>{
   if(target===bin){
    node.remove();
    current.items.splice(current.items.indexOf(x),1);
    if(x.name==='レジ袋')current.tookBag=false;
    if(phase==='scan')fixed();
   }else if(target===oven&&phase==='scan'&&!x.heated&&!ovenItem)heatItem(x);
  });
 }
 function wire(){
  const a=root.getBoundingClientRect(),b=reader.getBoundingClientRect(),d=get('.dock').getBoundingClientRect();
  const x=b.left-a.left+b.width/2,y=b.bottom-a.top-2,tx=d.right-a.left-9,ty=d.bottom-a.top-6;
  get('.wire path').setAttribute('d','M'+x+' '+y+' C'+x+' '+(y+48)+' '+tx+' '+(ty-86)+' '+tx+' '+ty);
 }
 let dragId=null,startX,startY;
 function home(e){
  if(e?.pointerId!=null&&e.pointerId!==dragId)return;
  dragId=null;reader.style.transform='';wire();
 }
 reader.onpointerdown=e=>{
  if(phase!=='scan'||dragId!==null||activeMove||e.button!==0)return;
  dragId=e.pointerId;reader.setPointerCapture(dragId);startX=e.clientX;startY=e.clientY;
 };
 reader.onpointermove=e=>{
  if(e.pointerId!==dragId||phase!=='scan')return;
  if(!e.buttons){home();return}
  reader.style.transform='translate('+(e.clientX-startX)+'px,'+(e.clientY-startY)+'px)';wire();
  const r=reader.getBoundingClientRect();
  for(const x of current.items){
   if(x.read)continue;
   const b=x.node.getBoundingClientRect();
   if(r.right<b.left+b.width*.22||r.left>b.right-b.width*.22||r.top>b.bottom||r.top+r.height*.5<b.top)continue;
   x.read=true;x.node.classList.add('read');sound(1397,0,.11,.085);fixed();
  }
 };
 for(const event of ['pointerup','pointercancel','lostpointercapture'])reader.addEventListener(event,home);
 addEventListener('blur',()=>{home();language(false)});addEventListener('resize',wire);
 const takeBag=get('#takeBag');
 root.insertAdjacentHTML('beforeend',`
  <section class="stockRoom" inert>
   <h3>たばこ</h3><div class="rack cigarettes"></div>
   <h3>ホットスナック</h3><div class="rack warm"></div>
  </section>
  <section class="tools" inert>
   <button id="notebookKey" type="button" aria-label="筆記本" aria-haspopup="dialog" aria-expanded="false"></button>
   <div class="wraps">
    <button data-wrap="小牛皮紙袋"><i class="sack"></i><span>小牛皮<br>紙袋</span></button>
    <button data-wrap="透明塑膠袋"><i class="sack clearBag"></i><span>透明<br>塑膠袋</span></button>
   </div>
   <button id="oven" class="appliance"><span id="window" class="applianceWindow"></span><span id="ovenText">電子レンジ</span></button>
  </section>`);
 const bin=get('#bin'),oven=get('#oven'),room=get('.stockRoom'),tools=get('.tools'),station=get('.station');
 const notebookKey=get('#notebookKey');notebookKey.onclick=openNotebook;
 oven.before(takeBag);
 const arrow=document.createElement('button');arrow.id='switchSide';arrow.textContent='→';
 arrow.setAttribute('aria-label','前往商品區');desk.append(arrow);arrow.hidden=true;
 let numbers=[],wrap=null,ovenItem=null,heatingTimer,heatUntil=0,activeMove=null;
 const inStock=()=>root.classList.contains('stock');
 function numberReading(n){return Scripts.kana(n).slice(0,-2)}
 function side(on){
  home();language(false);clearTimeout(alarm);
  root.classList.toggle('stock',on);if(!on)setTimeout(wire,340);
  room.inert=tools.inert=!on;station.inert=on;
  arrow.textContent=on?'←':'→';arrow.setAttribute('aria-label',on?'回收銀機':'前往商品區');
  if(!on){wire();schedule()}
 }
 arrow.onclick=()=>{
  if(!canSwitch()||current.waiting||activeMove||dragId!==null)return;
  lockAction(()=>side(!inStock()));
 };
 station.addEventListener('transitionend',wire);
 function canSwitch(){return ['reply','scan','change','receipt','done'].includes(phase)}
 function syncStock(){
  const scan=phase==='scan';
  arrow.hidden=!canSwitch();
  takeBag.disabled=!scan||current?.tookBag;
  for(const b of tools.querySelectorAll('[data-wrap]'))b.disabled=!scan;
  for(const b of tools.querySelectorAll('[data-wrap]'))b.setAttribute('aria-pressed',String(b.dataset.wrap===wrap?.name));
  for(const b of room.querySelectorAll('button'))b.disabled=!scan||current.items.length>=5||(!wrap&&b.closest('.warm')!==null);
 }
 function setupStock(){
  clearInterval(heatingTimer);ovenItem=null;selectWrap(null);
  const required=guests.filter(c=>c.kind==='cig').map(c=>parseInt(c.wanted));
  numbers=shuf([...new Set([...required,...shuf(Array.from({length:100},(_,i)=>i+1))])].slice(0,12));
  const tobacco=get('.cigarettes'),hot=get('.warm');
  tobacco.replaceChildren();hot.replaceChildren();
  function stockButton(rack,name,title,price){
   const b=document.createElement('button');
   b.innerHTML=productArt(name)+'<b>'+title+'</b>';
   b.setAttribute('aria-label',chinese(name));rack.append(b);
   b.onclick=()=>{
    if(!inStock()||phase!=='scan'||activeMove||current.waiting||(rack===hot&&!wrap)||current.items.length>=5)return;
    const x=item(name,price);x.fromShelf=true;
    if(rack===hot){x.wrap=wrap.name;selectWrap(null)}
    addItem(x);fixed();
   };
  }
  numbers.forEach((n,i)=>stockButton(tobacco,n+'番',n+'番',Scripts.cigPrice(n)));
  HOT.forEach(([name,price])=>stockButton(hot,name,'¥'+price,price));
 }
 function selectWrap(name){
  wrap?.node.remove();
  wrap=null;
  if(!name)return;
  const node=document.createElement('div');
  const sack=document.createElement('span');
  node.className='goods';
  node.setAttribute('aria-label',name);
  sack.className='sack looseSack'+(name==='透明塑膠袋'?' clearBag':'');
  node.append(sack);desk.append(node);
  wrap={name,node};
  movable(node,()=>!current.waiting&&dragId===null,target=>{
   if(target===bin){selectWrap(null);syncStock()}
  });
 }
 for(const b of tools.querySelectorAll('[data-wrap]'))b.onclick=()=>{
  if(phase!=='scan'||current.waiting||activeMove)return;
  selectWrap(wrap?.name===b.dataset.wrap?null:b.dataset.wrap);syncStock();
 };
 takeBag.onclick=()=>{
  if(!inStock()||phase!=='scan'||current.tookBag)return;
  current.tookBag=true;addItem(item('レジ袋',3));fixed();
 };
 function feed(){sound(235,0,.16,.04)}
 function issueTicket(){
  if(current.waiting||current.issued||current.kind!=='ticket'||phase!=='scan')return;
  current.issued=true;feed();
  const ticket=document.createElement('div');ticket.className='goods large';ticket.innerHTML=productArt('チケット');desk.append(ticket);
  movable(ticket,()=>!current.waiting&&dragId===null,target=>{
   if(target!==bin)return;
   ticket.remove();current.issued=false;
   if(phase==='scan')fixed();
  });
  fixed();
 }
 function movable(node,allowed,drop){
  node.addEventListener('pointerdown',e=>{
   if(e.button!==0||activeMove||!allowed())return;
   e.preventDefault();node.setPointerCapture(e.pointerId);
   const rect=node.getBoundingClientRect(),base=root.getBoundingClientRect();
   const ghost=(node===oven?get('#window'):node).cloneNode(true);ghost.removeAttribute('id');
   ghost.className='moving';ghost.style.width=rect.width+'px';ghost.style.height=rect.height+'px';
   root.append(ghost);node.style.visibility='hidden';root.classList.add('dragging');
   function move(ev){
    if(ev.pointerId!==e.pointerId)return;
    ghost.style.left=ev.clientX-base.left-rect.width/2+'px';
    ghost.style.top=ev.clientY-base.top-rect.height/2+'px';
   }
   function finish(ev){
    if(ev.pointerId!=null&&ev.pointerId!==e.pointerId)return;
    node.removeEventListener('pointermove',move);
    for(const type of ['pointerup','pointercancel','lostpointercapture'])node.removeEventListener(type,finish);
    window.removeEventListener('blur',finish);activeMove=null;
    ghost.remove();node.style.visibility='';root.classList.remove('dragging');
    if(ev.type!=='pointerup')return;
    const targets=inStock()?[desk,oven,root]:[bin,desk,root];
    const target=targets.find(el=>{
     const r=el.getBoundingClientRect();
     return ev.clientX>=r.left&&ev.clientX<=r.right&&ev.clientY>=r.top&&ev.clientY<=r.bottom;
    });
    drop(target);
   }
   activeMove=node;move(e);node.addEventListener('pointermove',move);
   for(const type of ['pointerup','pointercancel','lostpointercapture'])node.addEventListener(type,finish);
   window.addEventListener('blur',finish);
  });
 }
 function heatItem(x){
  if(ovenItem)return;
  ovenItem=x;x.node.hidden=true;oven.classList.add('busy');
  get('#window').innerHTML=itemArt(x);
  heatUntil=performance.now()+3000;
  get('#ovenText').textContent='0:03';fixed();
  heatingTimer=setInterval(updateHeating,100);
 }
 function updateHeating(){
  const left=Math.ceil((heatUntil-performance.now())/1000);
  if(left>0){get('#ovenText').textContent='0:0'+left;return}
  clearInterval(heatingTimer);oven.classList.remove('busy');oven.classList.add('ready');
  get('#ovenText').textContent='できあがり';sound(990,0,.38,.06);
 }
 function retrieve(){
  if(!ovenItem||!oven.classList.contains('ready'))return;
  const x=ovenItem;ovenItem=null;x.heated=true;x.node.hidden=false;
  const mark=document.createElement('em');mark.textContent='♨';x.node.append(mark);
  oven.classList.remove('ready');get('#window').replaceChildren();get('#ovenText').textContent='電子レンジ';
  fixed();
 }
 oven.onclick=e=>{if(!e.detail)retrieve()};
 oven.style.touchAction='none';
 movable(oven,()=>!!ovenItem&&oven.classList.contains('ready'),target=>{if(target===desk||target===oven)retrieve()});
 function checkOrder(){
  const c=current;
  if(c.bag!==!!c.tookBag)fault(c.bag?'漏給袋子':'給錯袋子',c.bagLine.jp,c.tookBag?'提供購物袋':'未取袋',c.bag?'取袋並刷碼':'不用袋子');
  if((c.kind==='ticket')!==!!c.issued)fault(c.issued?'給錯票券':'未發券',c.prompt.jp,c.issued?'已發券':'未發券',c.kind==='ticket'?'按發券':'不發券');
  for(const x of c.order){
   if(!c.items.includes(x))fault('漏結商品',c.prompt.jp,'丟掉'+chinese(x.name),'刷碼結帳');
  }
  const selected=c.items.filter(x=>x.fromShelf);
  let matched=false;
  for(const x of selected){
   if(x.name===c.wanted&&!matched)matched=true;
   else fault('給錯商品',c.prompt.jp,chinese(x.name),c.wanted&&!matched?chinese(c.wanted):'不加其他商品');
   if(x.wrap){
    const correct=['肉まん','あんまん'].includes(x.name)?'透明塑膠袋':'小牛皮紙袋';
    if(x.wrap!==correct)fault('熱食袋選錯',chinese(x.name)+'要用哪種袋子？',x.wrap,correct);
   }
  }
  if(c.wanted&&!selected.length)fault('漏給商品',c.prompt.jp,'未拿商品',chinese(c.wanted));
  const heated=c.items.filter(x=>x.heated).map(x=>chinese(x.name));
  const wanted=c.kind==='heat'?[chinese(c.order[0].name)]:[];
  if(heated.join()!==wanted.join())fault('加熱錯誤',c.prompt.jp,heated.join('、')||'不加熱',wanted.join('、')||'不加熱');
 }
 function checkout(){
  if(phase!=='scan'||activeMove||ovenItem||!current.items.every(x=>x.read))return;
  lockAction(()=>{
   home();
   checkOrder();
   stage('change',40);
   const sum=current.items.reduce((a,x)=>a+x.price,0);
   // Honor what was scanned even if it differs from the customer's order.
   const bill=sum===current.bill.sum?current.bill:Scripts.makeBill(sum,clerk);
   ask(bill.total,bill.answers,0,receipt,'找零錯誤',true);
  });
 }
 function receipt(){
  stage('receipt',52);message(current.receiptLine);fixed();schedule();feed();
  const stub=document.createElement('div');stub.className='stub';stub.innerHTML=productArt('レシート');
  get('#paperKey').append(stub);
  movable(stub,()=>!current.waiting,target=>{
   if(phase==='done'){
    if(target===bin){stub.remove();current.gaveReceipt=false}
    return;
   }
   if(phase!=='receipt'||!target)return;
   current.gaveReceipt=target!==bin;
   if(current.gaveReceipt){stub.className='goods';desk.append(stub)}
   else stub.remove();
   message(null);phase='done';fixed();
  });
 }
 function finishGuest(){
  if(activeMove)return;
  lockAction(()=>{
   if(current.gaveReceipt!==current.receipt){
    fault(current.gaveReceipt?'給錯收據':'漏給收據',current.receiptLine.jp,
     current.gaveReceipt?'放到桌面':'放入垃圾桶',current.receipt?'放到桌面':'放入垃圾桶');
   }
   callOut('次の方！');
   if(++index===guests.length)settle();else arrive();
  });
 }
 function beginScan(){
  stage('scan',20);message(null);
  current.order.forEach(x=>addItem(x));fixed();schedule();
 }
 function drawReplies(c,bank){
  const category=Voices.sets.guest.find(([id])=>id===c.kind)?.[1];
  const pool=bank?.[category];
  const valid=x=>typeof x?.jp==='string'&&x.jp.trim()&&typeof x.cn==='string'&&x.cn.trim();
  const key=x=>x.jp.normalize('NFKC').replace(/[\s。、!?]/g,'');
  if(!Array.isArray(pool?.正確)||!Array.isArray(pool?.錯誤))return;
  const good=pool.正確.filter(valid);
  const correct=new Set(good.map(key));
  const wrong=new Map(pool.錯誤.filter(valid).filter(x=>!correct.has(key(x))).map(x=>[key(x),x]));
  if(!good.length||wrong.size<2)return;
  c.replies=[rnd(good),...shuf([...wrong.values()]).slice(0,2)];
  c.right=0;
 }
 function arrive(){
  current=guests[index];
  try{localStorage.setItem(current.historyKey,current.scriptId)}catch{}
  selectWrap(null);stage('reply',0);home();
  desk.querySelectorAll('.goods').forEach(node=>node.remove());
  const actor=get('.guest');actor.style.animation='none';void actor.offsetWidth;actor.style.animation='';
  current.voiceOwner=current.prompt.voice.owner;MK.show(current,actor);
  const prompt=pair(current.prompt.jp+'\n'+current.bagLine.jp,current.prompt.cn+'\n'+current.bagLine.cn);
  prompt.parts=[current.prompt.voice,current.bagLine.voice];
  ask(prompt,current.replies,current.right,beginScan);
 }
 function settle(){
  stage('over',0);message(null);language(false);clearTimeout(expiry);deadline=0;
  const score=100-errors.length*5;
  overlay.hidden=false;
  overlay.innerHTML=`<div class="paper"><h2>${score>=90?'存活':'未存活'}</h2>
   <p>正確服務的客人<b>${guests.length-bad.size}/${guests.length}</b></p>
   <p>出錯次數<b>${errors.length}</b></p><p>最終分數<b>${score}</b></p>
   <button id="againNight">重新這一夜</button>
   <button id="history" aria-expanded="false">出錯題型</button><div id="records" hidden></div></div>`;
  const list=get('#records');
  if(!errors.length)list.textContent='本夜沒有出錯。';
  for(const err of errors){
   const d=document.createElement('details'),title=document.createElement('summary'),info=document.createElement('article');
   title.textContent=err.time+'　'+err.type;
   info.textContent='問題　'+err.question+'\n你的答案　'+err.selected+'\n正確答案　'+err.correct;
   d.append(title,info);list.append(d);
  }
  get('#history').onclick=e=>{list.hidden=!list.hidden;e.currentTarget.setAttribute('aria-expanded',String(!list.hidden))};
  get('#againNight').onclick=begin;
 }
 async function begin(){
  if(phase==='preparing')return;
  phase='preparing';
  Voices.stop();

  const Audio=window.AudioContext||window.webkitAudioContext;
  if(Audio){audio??=new Audio();audio.resume()}
  clearTimeout(alarm);clearTimeout(expiry);deadline=0;stress=0;index=0;bad=new Set();errors=[];
  let cast;
  try{cast=await CharacterLibrary.active()}catch(e){CharacterLibrary.fail(e);return}
  clerk=Voices.player();
  guests=[];
  Voices.clear();
  try{
   const roster=cast.map(person=>({person,options:(person.scripts||[]).filter(s=>
    s.lines?.slice(0,3).filter(x=>x?.text).length===3)})).filter(entry=>entry.options.length);
   if(!roster.length)throw Error('請為至少一位出場客人儲存三句台詞，不需要配音。');
   const last=new Map();
   while(guests.length<6){
    for(const {person,options} of shuf(roster)){
     const key='night.lastScript.'+person.id;
     if(!last.has(key)){
      try{last.set(key,localStorage.getItem(key))}catch{last.set(key,null)}
     }
     const choices=options.filter(s=>s.id!==last.get(key));
     const s=rnd(choices.length?choices:options);
     last.set(key,s.id);
     guests.push({...Scripts.bind(s,person,clerk),historyKey:key,scriptId:s.id});
     if(guests.length===6)break;
    }
   }
  }catch(e){CharacterLibrary.fail(e);return}
  try{
   const data=await (await fetch('dialogues.json',{cache:'no-store'})).json();
   for(const guest of guests)drawReplies(guest,data.玩家回話);
  }catch{ /* Keep the built-in choices when the dialogue file is unavailable. */ }
  setupStock();overlay.hidden=true;closeBook.hidden=false;get('#begin')?.remove();
  notebookMode(false);arrive();
 }
 get('#begin').addEventListener('click',()=>{if(phase==='start')begin()},{once:true});
 renderVocabulary();notebookMode(true);wire();
}
