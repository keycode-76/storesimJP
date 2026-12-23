function startNight(){
 document.body.classList.add('vertical');
 const root=document.createElement('main');
 root.id='night';document.body.append(root);
 root.innerHTML=`
 <div class="shop"><div class="guest"></div></div>
 <header><div class="shiftClock"><span>第一夜</span><time>00:00</time></div><canvas width="480" height="92" aria-label="心電図"></canvas><button id="eye" aria-label="指さし翻訳の切り替え" aria-pressed="false"><svg viewBox="0 0 42 26" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M2 13Q21 -9 40 13Q21 35 2 13Z"/><circle cx="21" cy="13" r="6"/><circle cx="21" cy="13" r="2" fill="currentColor"/></svg></button></header>
 <div class="counter"><button id="takeBag">${productArt('レジ袋')}<small>レジ袋</small></button></div>
 <div class="station">
  <div class="machine">
   <div id="paperKey"><span id="paperLabel"></span><div class="slot"></div></div>
   <div id="bin" class="appliance"><span class="applianceWindow" aria-hidden="true"></span><span>ゴミ箱</span></div>
   </div>
  <div class="keys"></div>
  <div class="dock">
   <button id="reader" aria-label="長押ししてドラッグでスキャン"><svg viewBox="0 0 16 20" shape-rendering="crispEdges" aria-hidden="true">
   <path fill="#090909" d="M2 0h12v1h1v1h1v6h-1v1h-2v1h-2v9h-1v1H6v-1H5v-9H3V9H1V8H0V2h1V1h1Z"/>
   <path fill="#272727" d="M2 1h12v1h1v5h-1v1h-2v1H4V8H2V7H1V2h1ZM6 10h4v8H6Z"/>
   <path fill="#080808" d="M2 2h12v4H2zM7 12h3v5H7z"/>
   <path class="lens" fill="#d74a42" d="M3 3h10v1H3z"/>
   <path fill="#474747" d="M3 6h10v1H3zM6 11h1v6H6z"/>
  </svg></button>
  </div>
 </div>
 <svg class="wire"><path stroke="#090b0c" stroke-width="4" fill="none"/></svg>
 <div id="speech" hidden><span id="speaker"></span><span id="words"></span><button id="advanceSpeech" aria-label="会話を進める"><span id="arrow">▼</span></button></div>
 <section class="notebookOverlay" role="dialog" aria-label="ノート">
  <div class="notebook">
   <div class="notebookBar"><h2 id="bookTitle" lang="ja">勤務ルール</h2><button id="closeBook" type="button" hidden>閉じる</button></div>
   <div class="notebookPage">
    <div class="notebookSection" id="rulesPage">
     <h1>第一夜</h1>
    <ul><li>入店音が鳴ったら、2秒以内に「いらっしゃいませ」を押します。</li><li>目のボタンを押し、文字を指すと翻訳が表示されます。もう一度押すと戻ります。スキャナーを商品までドラッグして読み取ります。</li><li>カウンターの矢印で売り場を切り替えます。ホットスナックは袋を選んでから取り、温めた商品はレンジから取り出してください。</li><li>レジ画面でレシートをカウンターへドラッグします。不要なものはゴミ箱へ入れてください。</li><li>翻訳した文をタップするとノートに登録されます。</li></ul>
    </div>
    <div class="notebookSection" id="vocabPage" hidden><ul id="savedWords"></ul></div>
   </div>
   <div class="notebookFooter"><button id="begin" type="button">勤務開始</button></div>
  </div>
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
 let cn=false,clock=0,index=0,current,guests,errors,bad,phase='start',audio,deadline=0,alarm=0,expiry=0,keyboard=[],lineNow,advanceText,typing,letters=0;
 const notebook=get('.notebookOverlay'),bookViewport=get('.notebookPage'),bookTitle=get('#bookTitle');
 const rulesPage=get('#rulesPage'),vocabPage=get('#vocabPage');
 const closeBook=get('#closeBook'),savedWords=get('#savedWords');
 const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter('ja',{granularity:'word'}):null;
 const usesJapanese=/[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u;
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
  '申込':'申請','用紙':'表單、用紙','いらっしゃいませ':'歡迎光臨','次の方':'下一位',
  '電子レンジ':'微波爐','できあがり':'完成','ホットスナック':'熱食點心','勤務ルール':'值班守則'
 })]);
 const dialogueTerms=new RegExp([...meanings.keys(),...cigaretteNumbers.keys()].sort((a,b)=>b.length-a.length).join('|'),'uy');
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
 let bookOpenedAt=0,remainingBell=0;
 try{
  const saved=JSON.parse(localStorage.getItem(vocabularyKey));
  if(Array.isArray(saved))for(const entry of saved){
   if(typeof entry==='string'){vocabulary.set(entry,defaultExample(entry));continue}
   if(typeof entry?.word==='string'&&typeof entry.jp==='string'&&typeof entry.cn==='string'){
    const example=pair(entry.jp,entry.cn);
    if(Number.isInteger(entry.night)&&entry.night>0)example.night=entry.night;
    vocabulary.set(entry.word,example);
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
  el.readingPair=p;
  el.innerHTML=(p.art?productArt(p.art):'')+(cn&&pointed===el?esc(p.cn):ruby(esc(p.jp)));
 }
 function display(){
  label(get('#paperLabel'),pair('レシート','收據'));
  keyboard.forEach((entry,i)=>label(keys.children[i],entry[0]));
  if(!notebook.hidden||!lineNow)return;
  const speaker=get('#speaker');
  speaker.hidden=lineNow.staff;
  speaker.textContent=lineNow.staff?'':current.name;
  if(cn){
   const lines=lineNow.jp.split('\n'),translations=lineNow.cn.split('\n');
   const words=get('#words');
   if(words.source!==lineNow||!words.querySelector('.readLine')){
    words.source=lineNow;words.replaceChildren();
    lines.forEach((jp,i)=>{
     const span=document.createElement('span');span.className='readLine';
     span.readingPair=pair(jp,translations[i]||lineNow.cn);
     span.innerHTML=ruby(esc(jp));if(i)words.append('\n');words.append(span);
    });
   }
  }else get('#words').innerHTML=ruby(esc(lineNow.jp.slice(0,letters)));
 }
 let notePage=0;
 const pages=document.createElement('div');pages.className='notePages';
 bookViewport.after(pages);
 function renderVocabulary(){
  const count=Math.max(1,Math.ceil(vocabulary.size/3));
  notePage=Math.min(notePage,count-1);
  pages.hidden=!rulesPage.hidden;
  pages.innerHTML='<button type="button">‹ 前のページ</button><span>'+(notePage+1)+' / '+count+'</span><button type="button">次のページ ›</button>';
  const [prev,next]=pages.querySelectorAll('button');
  prev.disabled=!notePage;next.disabled=notePage+1>=count;
  prev.onclick=()=>{notePage--;renderVocabulary()};
  next.onclick=()=>{notePage++;renderVocabulary()};
  bookViewport.scrollTop=0;
  savedWords.replaceChildren();
  for(const [word,example] of [...vocabulary].reverse().slice(notePage*3,notePage*3+3)){
   const entry=document.createElement('li');
   entry.innerHTML=example?.jp===word?'<strong lang="ja">'+ruby(esc(word))+'</strong><div lang="zh-Hant">'+esc(example.cn)+'</div>':'<strong lang="ja">'+ruby(esc(word))+'</strong><div lang="zh-Hant">'+esc(meaningOf(word)||'中国語訳なし')+'</div>'+
    (example?'<div class="wordExample" lang="ja">'+ruby(esc(example.jp))+'</div><div lang="zh-Hant">'+esc(example.cn)+'</div>':
     '<div class="wordExample">例文なし</div>');
   const remove=document.createElement('button');
   remove.type='button';remove.className='forgetWord';remove.textContent='削除';
   remove.setAttribute('aria-label','削除 '+word);
   remove.onclick=()=>{
    vocabulary.delete(word);persistVocabulary();renderVocabulary();
   };
   entry.prepend(remove);savedWords.append(entry);
  }
 }
 function showVocabulary(){
  rulesPage.hidden=true;vocabPage.hidden=false;
  notePage=0;renderVocabulary();bookTitle.textContent='ノート';bookTitle.lang='ja';
  bookViewport.scrollTop=0;
 }
 function notebookMode(open){
  notebook.hidden=!open;
  root.classList.toggle('notebook-open',open);
  notebookKey.inert=open;notebookKey.setAttribute('aria-expanded',String(open));
  desk.inert=open;station.inert=open||inStock();
  room.inert=tools.inert=open||!inStock();
  speech.hidden=open||!lineNow;
  if(open){
   get('#speaker').replaceChildren();
   get('#words').replaceChildren();
  }else display();
 }
 function openNotebook(){
  if(!notebook.hidden||!current||['start','preparing','arriving','leaving','over'].includes(phase)||activeMove||dragId!==null||current.waiting)return;
  language(false);bookOpenedAt=performance.now();
  clearTimeout(alarm);clearTimeout(expiry);clearInterval(heatingTimer);clearInterval(typing);
  remainingBell=deadline?Math.max(1,deadline-bookOpenedAt):0;
  showVocabulary();notebookMode(true);closeBook.focus();
 }
 closeBook.onclick=()=>{
  if(notebook.hidden||!bookOpenedAt)return;
  const now=performance.now();
  const paused=now-bookOpenedAt;
  bookOpenedAt=0;
  since+=paused;
  notebookMode(false);notebookKey.focus();
  if(lineNow&&letters<lineNow.jp.length)startTyping();
  if(oven.classList.contains('busy')){heatUntil+=paused;heatingTimer=setInterval(updateHeating,100)}
  if(remainingBell){deadline=now+remainingBell;expiry=setTimeout(expire,remainingBell);remainingBell=0}
  else schedule();
 };
 function persistVocabulary(){
  const entries=[...vocabulary].map(([word,example])=>example?{word,...example}:word);
  try{localStorage.setItem(vocabularyKey,JSON.stringify(entries))}catch{ /* Keep the in-session collection. */ }
 }
 let swayTimer,direction=1;
 function swayGuest(){
  const actor=get('.guest');
  const duration=35+Math.random()*45;
  direction*=-1;
  actor.style.transition='transform '+duration+'ms linear';
  actor.style.transform='translateX('+(direction*(.16+Math.random()*.56))+'cqw)';
  swayTimer=setTimeout(swayGuest,duration);
 }
 let pointed=null,original='',pending=null;
 function savePointed(){
  if(!pointed||!pending||vocabulary.has(pending.jp))return;
  vocabulary.set(pending.jp,{jp:pending.jp,cn:pending.cn,night:storyState.day});
  persistVocabulary();notePage=0;
 }
 const fixedText={'ゴミ箱':'垃圾桶','紙袋':'紙袋','中華まん用袋':'包子袋','電子レンジ':'微波爐','できあがり':'加熱完成','レジ袋':'購物袋','第一夜':'第一夜'};
 function targetOf(element){
  const box=element.closest('.readLine,.keys button,#paperLabel,#bin,#takeBag,[data-wrap],#oven,.rack button,.goods em,.shiftClock span');
  if(!box)return null;
  return box.querySelector('small,b,#ovenText,span:last-child')||box;
 }
 function unpoint(){
  if(!pointed)return;
  pointed.classList.remove('translated');
  if(pointed.id!=='ovenText'||pointed.textContent===pending?.cn)pointed.innerHTML=original;
  pointed=null;
 }
 function point(el){
  if(el===pointed)return;
  unpoint();if(!el)return;
  const jp=el.textContent.trim();
  const value=el.readingPair||pair(jp,fixedText[jp]||chinese(jp));
  if(!value.jp||!value.cn||/^\d+:/.test(jp))return;
  original=el.innerHTML;pointed=el;pending=value;
  el.classList.add('translated');
  el.textContent=value.cn;
 }
 function language(on){
  unpoint();pending=null;
  cn=on;root.classList.toggle('readingMode',on);
  eye.setAttribute('aria-pressed',String(on));
  if(on&&lineNow){clearInterval(typing);letters=lineNow.jp.length}
  display();MK.hold(on);
  clearTimeout(swayTimer);
  if(on&&!matchMedia('(prefers-reduced-motion: reduce)').matches)swayGuest();
  else get('.guest').style.removeProperty('transform');
 }
 eye.onclick=()=>language(!cn);
 eye.oncontextmenu=e=>e.preventDefault();
 root.addEventListener('pointermove',e=>{
  if(cn&&e.pointerType!=='touch')point(targetOf(e.target));
 });
 root.addEventListener('pointerleave',()=>{if(cn)unpoint()});
 for(const type of ['pointerdown','click'])root.addEventListener(type,e=>{
  if(!cn||eye.contains(e.target)||e.target.closest('#notebookKey')||e.target===arrow)return;
  e.stopImmediatePropagation();e.preventDefault();
  if((type==='pointerdown'&&e.button===0)||(type==='click'&&!e.detail)){
   point(targetOf(e.target));
   savePointed();
  }
 },true);
 function pad(entries){
  keyboard=entries;keys.replaceChildren();
  for(const [p,fn,style] of entries){
   const b=document.createElement('button');b.className=style||'';b.disabled=!fn;b.onclick=fn;keys.append(b);
  }
  display();
 }
 function message(p,staff=false,go=null){
  clearInterval(typing);lineNow=p?{...p,staff}:null;advanceText=go;
  speech.hidden=!p||!notebook.hidden;get('#arrow').hidden=!go;letters=0;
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
  if(!lineNow||cn)return;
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
  const beatsPerMinute=65+(100-nightScore())*.95;
  beat=(beat+Math.min(50,t-previous)*beatsPerMinute/60000)%1;previous=t;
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
 function nightScore(){return Math.max(0,100-(errors?.length||0)*5)}
 function fault(type,question,selected,correct){
  errors.push({time:format(clock),type,question,selected,correct});bad.add(index);
 }
 function expire(){
  if(!deadline)return;
  deadline=0;fault('あいさつ忘れ','入店音あり','2秒以内に押さなかった','2秒以内に「いらっしゃいませ」を押す');schedule();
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
  if(!deadline){fault('あいさつのタイミングミス','入店音なし','「いらっしゃいませ」を押した','押さない');return}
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
 function ask(prompt,answers,right,then,type='返答ミス',staff=false){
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
 function addItem(x,arrivalIndex=null){
  const node=document.createElement('div');
  node.className='goods'+(productImage(x.name)?.group==='itemL'?' large':'');
  node.innerHTML=itemArt(x);node.setAttribute('aria-label',x.wrap?chinese(x.name)+'，'+x.wrap:chinese(x.name));
  if(arrivalIndex!==null){
   node.classList.add('goods-arriving');node.style.setProperty('--goods-delay',arrivalIndex*65+'ms');
  }
  desk.append(node);x.node=node;current.items.push(x);
  if(x.name.endsWith('番')||x.heated){
   const tag=document.createElement('em');tag.textContent=x.heated?'♨':x.name;node.append(tag);
  }
  movable(node,()=>!current.waiting&&dragId===null&&['scan','change','receipt','done'].includes(phase),target=>{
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
   <button id="notebookKey" type="button" aria-label="ノート" aria-haspopup="dialog" aria-expanded="false"></button>
   <div class="wraps">
    <button data-wrap="小牛皮紙袋"><i class="sack"></i><span>紙袋</span></button>
    <button data-wrap="透明塑膠袋"><i class="sack clearBag"></i><span>中華まん<br>用袋</span></button>
   </div>
   <button id="oven" class="appliance"><span id="window" class="applianceWindow"></span><span id="ovenText">電子レンジ</span></button>
  </section>`);
 const bin=get('#bin'),oven=get('#oven'),room=get('.stockRoom'),tools=get('.tools'),station=get('.station');
 const notebookKey=get('#notebookKey');notebookKey.onclick=openNotebook;
 oven.before(takeBag);
 const arrow=document.createElement('button');arrow.id='switchSide';arrow.textContent='→';
 arrow.setAttribute('aria-label','売り場へ');desk.append(arrow);arrow.hidden=true;
 let numbers=[],wrap=null,ovenItem=null,heatingTimer,heatUntil=0,activeMove=null;
 const inStock=()=>root.classList.contains('stock');
 function numberReading(n){return Scripts.kana(n).slice(0,-2)}
 function side(on){
  home();unpoint();clearTimeout(alarm);
  root.classList.toggle('stock',on);if(!on)setTimeout(wire,340);
  room.inert=tools.inert=!on;station.inert=on;
  arrow.textContent=on?'←':'→';arrow.setAttribute('aria-label',on?'レジに戻る':'売り場へ');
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
   b.innerHTML=productArt(name)+'<b>'+esc(title)+'</b>';
   b.setAttribute('aria-label',chinese(name));rack.append(b);
   b.onclick=()=>{
    if(!inStock()||phase!=='scan'||activeMove||current.waiting||(rack===hot&&!wrap)||current.items.length>=5)return;
    const x=item(name,price);x.fromShelf=true;
    if(rack===hot){x.wrap=wrap.name;selectWrap(null)}
    addItem(x);fixed();
   };
  }
  numbers.forEach((n,i)=>stockButton(tobacco,n+'番',n+'番',Scripts.cigPrice(n)));
  HOT.forEach(([name,price])=>stockButton(hot,name,name,price));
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
  const ticket=document.createElement('div');ticket.className='goods large';ticket.innerHTML=productArt('チケット');
  desk.append(ticket);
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
 function bagName(name){return name==='透明塑膠袋'?'中華まん用袋':'紙袋'}
 function checkOrder(){
  const c=current;
  if(c.bag!==!!c.tookBag)fault(c.bag?'レジ袋の渡し忘れ':'レジ袋の渡し間違い',c.bagLine.jp,c.tookBag?'レジ袋を渡した':'レジ袋を取らなかった',c.bag?'レジ袋を取ってスキャンする':'レジ袋は不要');
  if((c.kind==='ticket')!==!!c.issued)fault(c.issued?'発券ミス':'未発券',c.prompt.jp,c.issued?'発券済み':'未発券',c.kind==='ticket'?'「発券」を押す':'発券しない');
  for(const x of c.order){
   if(!c.items.includes(x))fault('商品のスキャン漏れ',c.prompt.jp,x.name+'を捨てた','スキャンして会計する');
  }
  const selected=c.items.filter(x=>x.fromShelf);
  let matched=false;
  for(const x of selected){
   if(x.name===c.wanted&&!matched)matched=true;
   else fault('商品の間違い',c.prompt.jp,x.name,c.wanted&&!matched?c.wanted:'他の商品を追加しない');
   if(x.wrap){
    const correct=['肉まん','あんまん'].includes(x.name)?'透明塑膠袋':'小牛皮紙袋';
    if(x.wrap!==correct)fault('包装ミス',x.name+'にはどの袋を使いますか？',bagName(x.wrap),bagName(correct));
   }
  }
  if(c.wanted&&!selected.length)fault('商品の渡し忘れ',c.prompt.jp,'商品を取らなかった',c.wanted);
  const heated=c.items.filter(x=>x.heated).map(x=>x.name);
  const wanted=c.kind==='heat'?[c.order[0].name]:[];
  if(heated.join()!==wanted.join())fault('温めミス',c.prompt.jp,heated.join('、')||'温めない',wanted.join('、')||'温めない');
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
   ask(bill.total,bill.answers,0,receipt,'お釣りの間違い',true);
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
    fault(current.gaveReceipt?'レシートの渡し間違い':'レシートの渡し忘れ',current.receiptLine.jp,
     current.gaveReceipt?'カウンターに置く':'ゴミ箱に捨てる',current.receipt?'カウンターに置く':'ゴミ箱に捨てる');
   }
   const record=memory(current.person.id);
   record.streak=bad.has(index)?0:record.streak+1;persistStory();
   stage('leaving',59);pad([]);
   leaveGuest();
  });
 }
 async function leaveGuest(){
  const actor=get('.guest');
  const goods=[...desk.querySelectorAll('.goods')];
  const animate=!matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(animate){
   const exits=goods.map(node=>node.animate([
    {transform:'translateY(0)',opacity:1},
    {transform:'translateY(-140%)',opacity:0}
   ],{duration:300,easing:'ease-in',fill:'forwards'}));
   await Promise.allSettled(exits.map(exit=>exit.finished));
  }
  for(const node of goods)node.remove();
  await walkGuest(actor,true);
  callOut('次の方！');
  if(++index===guests.length)settle();else arrive();
 }
 function beginScan(){
  stage('scan',20);message(null);fixed();schedule();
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
 const storageKey='parttime.story.v1';
 let storyState;
 try{storyState=JSON.parse(localStorage.getItem(storageKey))}catch{}
 storyState??={day:1,people:{}};
 function persistStory(){try{localStorage.setItem(storageKey,JSON.stringify(storyState))}catch{}}
 function memory(id){
  return storyState.people['id:'+id]??={meet:0,streak:0,like:0,done:[],next:'',answers:{}};
 }
 function meetGuest(){
  const p=current.person,record=memory(p.id),story=p.story;
  record.meet++;record.lastDay=storyState.day;persistStory();
  if(!story?.enabled)return takeOrder();
  const scenes=story.scenes;
  const targets=new Set(scenes.flatMap(s=>s.answers.map(a=>a.next)).filter(Boolean));
  const eligible=s=>s.rules.every(r=>{
   if(r.type==='seen')return memory(r.value).meet>0;
   if(r.type==='after')return record.done.includes(r.value);
   const value={meet:record.meet,day:storyState.day,hour:Math.floor(clock/60),like:record.like,streak:record.streak}[r.type];
   return r.op==='='?value===+r.value:r.op==='<='?value<=+r.value:value>=+r.value;
  });
  if(!scenes.some(s=>s.id===record.next))record.next='';
  const scene=scenes.find(s=>s.jp&&!record.done.includes(s.id)&&(record.next?s.id===record.next:!targets.has(s.id))&&eligible(s));
  if(!scene||Math.random()*100>=scene.chance)return takeOrder();
  stage('story',0);
  const finish=answer=>{
   Voices.stop();
   record.done.push(scene.id);
   record.next=answer?.next||'';
   if(answer){record.like+=Number(answer.like)||0;record.answers[scene.id]=answer.jp}
   persistStory();takeOrder();
  };
  const prompt=pair(scene.jp,scene.cn||scene.jp);
  prompt.voice={...Voices.normalize(p.voice),owner:'guest:'+p.id,text:scene.jp};
  message(prompt,false,scene.answers.length?null:()=>finish(null));
  pad(scene.answers.map(a=>[pair(a.jp,a.cn||a.jp),()=>finish(a),'choice']));
 }

 async function walkGuest(actor,leaving){
  const atCounter={transform:'translateX(0)',opacity:1};
  const offscreen={transform:'translateX('+(leaving?'115%':'-115%')+')',opacity:0};
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(!leaving)actor.style.visibility='';
  if(!reducedMotion){
   actor.classList.add('walking');
   const walk=actor.animate(leaving?[atCounter,offscreen]:[offscreen,atCounter],{
    duration:700,easing:'ease-out',fill:'both'
   });
   await walk.finished.catch(()=>{});
   if(leaving)actor.style.visibility='hidden';
   walk.cancel();actor.classList.remove('walking');
  }else if(leaving)actor.style.visibility='hidden';
 }
 async function arrive(){
  current=guests[index];
  try{localStorage.setItem(current.historyKey,current.scriptId)}catch{}
  selectWrap(null);stage('arriving',0);home();
  desk.querySelectorAll('.goods').forEach(node=>node.remove());
  const actor=get('.guest');
  current.voiceOwner=current.prompt.voice.owner;MK.show(current,actor);
  await walkGuest(actor,false);
  stage('reply',0);
  current.order.forEach((x,i)=>addItem(x,i));
  meetGuest();
 }
 function takeOrder(){
  const prompt=pair(current.prompt.jp+'\n'+current.bagLine.jp,current.prompt.cn+'\n'+current.bagLine.cn);
  prompt.parts=[current.prompt.voice,current.bagLine.voice];
  ask(prompt,current.replies,current.right,beginScan);
 }
 function settle(){
  stage('over',0);message(null);language(false);clearTimeout(expiry);deadline=0;
  const score=nightScore();
  overlay.classList.add('nightResult');
  overlay.classList.toggle('failed',score<90);
  overlay.hidden=false;
  overlay.innerHTML=`<h2 class="verdict">${score>=90?'生存':'生存失敗'}</h2><div class="paper">
   <p>ミスなく接客できた人数<b>${guests.length-bad.size}/${guests.length}</b></p>
   <p>ミスの回数<b>${errors.length}</b></p><p>最終スコア<b>${score}</b></p>
   ${score>=90?'<button id="nextNight">次の夜へ</button>':''}<button id="againNight">今夜をやり直す</button>
   <button id="history" aria-expanded="false">ミスの詳細</button><div id="records" hidden></div></div>`;
  const list=get('#records');
  if(!errors.length)list.textContent='今夜はミスがありませんでした。';
  for(const err of errors){
   const d=document.createElement('details'),title=document.createElement('summary'),info=document.createElement('article');
   title.textContent=err.time+'　'+err.type;
   info.textContent='問題　'+err.question+'\nあなたの回答　'+err.selected+'\n正解　'+err.correct;
   d.append(title,info);list.append(d);
  }
  get('#history').onclick=e=>{list.hidden=!list.hidden;e.currentTarget.setAttribute('aria-expanded',String(!list.hidden))};
  if(get('#nextNight'))get('#nextNight').onclick=()=>{storyState.day++;persistStory();begin()};
  get('#againNight').onclick=begin;
 }
 async function begin(){
  if(phase==='preparing')return;
  phase='preparing';
  overlay.classList.remove('nightResult','failed');
  Voices.stop();

  const Audio=window.AudioContext||window.webkitAudioContext;
  if(Audio){audio??=new Audio();audio.resume()}
  clearTimeout(alarm);clearTimeout(expiry);deadline=0;index=0;bad=new Set();errors=[];
  let cast;
  try{cast=await CharacterLibrary.active()}catch(e){CharacterLibrary.fail(e);return}
  const nightName=storyState.day===1?'第一夜':'第 '+storyState.day+' 夜';
  get('header span').textContent=nightName;get('#rulesPage h1').textContent=nightName;
  clerk=Voices.player();
  guests=[];
  Voices.clear();
  try{
   const roster=cast.map(person=>({person,options:(person.scripts||[]).filter(s=>
    s.lines?.slice(0,3).filter(x=>x?.text).length===3)})).filter(entry=>entry.options.length);
   if(!roster.length)throw Error('登場するお客様を1人以上選び、セリフを3つ保存してください。音声は任意です。');
   const last=new Map();
   const guestsPerNight=1; // 測試結算，正式版改回 6
   while(guests.length<guestsPerNight){
    for(const {person,options} of shuf(roster)){
     const key='night.lastScript.'+person.id;
     if(!last.has(key)){
      try{last.set(key,localStorage.getItem(key))}catch{last.set(key,null)}
     }
     const choices=options.filter(s=>s.id!==last.get(key));
     const s=rnd(choices.length?choices:options);
     last.set(key,s.id);
     guests.push({...Scripts.bind(s,person,clerk),person,historyKey:key,scriptId:s.id});
     if(guests.length===guestsPerNight)break;
    }
   }
  }catch(e){CharacterLibrary.fail(e);return}
  try{
   const data=await (await fetch('dialogues.json',{cache:'no-store'})).json();
   for(const guest of guests)drawReplies(guest,data.玩家回話);
  }catch{ /* Keep the built-in choices when the dialogue file is unavailable. */ }
  setupStock();overlay.hidden=true;closeBook.hidden=false;get('.notebookFooter')?.remove();
  notebookMode(false);arrive();
 }
 get('#begin').addEventListener('click',()=>{if(phase==='start')begin()},{once:true});
 renderVocabulary();notebookMode(true);wire();
}
