function startNight(){
 document.body.classList.add('vertical');
 const root=document.createElement('main');
 root.id='night';document.body.append(root);
 const eyeIcon='<svg viewBox="0 0 42 26" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M2 13Q21 -9 40 13Q21 35 2 13Z"/><circle cx="21" cy="13" r="6"/><circle cx="21" cy="13" r="2" fill="currentColor"/></svg>';
 root.innerHTML=`
  <div class="shop"><div class="shopShade" aria-hidden="true"></div><div class="guest" aria-hidden="true"><canvas class="customer-frame"></canvas></div><div class="shutter" aria-hidden="true" hidden></div></div>
 <header><div class="shiftClock"><span>第一夜</span><time>00:00</time></div><button id="eye" aria-label="中国語表示の切り替え" aria-pressed="false">${eyeIcon}</button></header>
 <div class="counter"></div>
 <div class="station">
  <div class="machine">
   <div id="turnover"><span data-cn="當前營業額">現在の売上</span><output id="turnoverAmount">0円</output></div>
   <div id="paperKey"><span id="paperLabel"></span><div class="slot"></div></div>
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
  <button id="reportImpostor" type="button" data-cn="是偽人" disabled>偽物だ</button>
  </div>
 </div>
 <svg class="wire"><path stroke="#090b0c" stroke-width="4" fill="none"/></svg>
 <div id="speech" hidden><span id="speaker"></span><span id="words"></span><button id="advanceSpeech" aria-label="会話を進める"><span id="arrow">▼</span></button></div>
 <section class="notebookOverlay" role="dialog" aria-labelledby="bookTitle" aria-modal="true">
  <div class="notebook" lang="ja">
   <div class="notebookBar">
    <h2 id="bookTitle" data-cn="工作規則">勤務ルール</h2>
    <button id="closeBook" type="button" data-cn="返回收銀台" hidden>レジに戻る</button>
    <button id="bookIndex" type="button" aria-controls="rulesPage" data-cn="目錄">目次</button>
   </div>
   <div class="notebookPage" id="rulesPage">
    <ul id="ruleContents" data-rule-page aria-label="目次"></ul>
    <ul data-rule-page hidden>
     <li data-cn="按眼睛按鈕可顯示中文，再按一次就切回日文。">目のボタンを押すと中国語で表示され、もう一度押すと日本語に戻ります。</li>
     <li data-cn="把掃描器拖到商品上掃描。">スキャナーを商品までドラッグして読み取ります。</li>
     <li data-cn="用櫃檯的箭頭切換到賣場。取熱食前先選袋子，加熱完成後記得把商品從微波爐拿出來。">カウンターの矢印で売り場を切り替えます。ホットスナックは袋を選んでから取り、温めた商品はレンジから取り出してください。</li>
    </ul>
    <ul data-rule-page hidden>
     <li data-cn="客人需要收據時，把收據拖到櫃檯。不需要時，直接按「下一位」。">レシートが必要なときはカウンターへドラッグします。不要なときは、そのまま「次の方」を押します。</li>
     <li data-cn="先掃描票券申請單，再發券，並把印出的票券拖到櫃檯。">チケットは申込用紙を読み取ってから発券し、印刷されたチケットをカウンターに渡します。</li>
     <li data-cn="繳費時，先掃描繳費單，再按「繳費」。找零後，把收據拖到櫃檯交給客人。">料金のお支払いは、払込票を読み取ってから「料金収納」を押します。お釣りを渡したら、レシートをカウンターに置いてください。</li>
    </ul>
   </div>
   <nav class="rulePages" aria-label="勤務ルールのページ">
    <button id="prevRule" type="button" aria-controls="rulesPage" aria-label="前のページ">&lt;</button>
    <span id="rulePageNumber" aria-live="polite"></span>
    <button id="nextRule" type="button" aria-controls="rulesPage" aria-label="次のページ">&gt;</button>
   </nav>
   <button id="startShift" type="button" data-cn="開始上班">勤務開始</button>
  </div>
 </section>
  <div class="failureScene" aria-hidden="true" hidden><div class="blackout"></div></div>
  <section class="splash" hidden></section>`;
 const get=s=>root.querySelector(s),keys=get('.keys'),desk=get('.counter'),reader=get('#reader'),eye=get('#eye'),speech=get('#speech'),overlay=get('.splash');
 const reportImpostor=get('#reportImpostor');
 const readings={
  '次の方':'つぎのかた','会計':'かいけい','領収書':'りょうしゅうしょ','発券':'はっけん','注文':'ちゅうもん','金額':'きんがく','合計':'ごうけい','現金':'げんきん','預':'あず','釣':'つ','円':'えん','袋':'ふくろ','一枚':'いちまい','一つ':'ひとつ','不要':'ふよう','必要':'ひつよう','温':'あたた','願':'ねが','店員':'てんいん','客':'きゃく','弁当':'べんとう','緑茶':'りょくちゃ','飲料水':'いんりょうすい','即席麺':'そくせきめん','唐揚げ':'からあげ','竜田揚げ':'たつたあげ','肉':'にく','番':'ばん','申込用紙':'もうしこみようし','映画':'えいが','受':'う','取':'と','入':'い','渡':'わた','結構':'けっこう','大丈夫':'だいじょうぶ','以上':'いじょう','作':'つく','商品':'しょうひん','選':'えら','支払':'しはら','少々':'しょうしょう','待':'ま','確認':'かくにん','買':'か','何':'なん','希望':'きぼう','持':'も','帰':'かえ','出':'だ','用意':'ようい','方':'かた','下':'くだ','印刷':'いんさつ','済':'ず','全部':'ぜんぶ','枚':'まい','手':'て','紙':'かみ','先':'さき','次':'つぎ','客様':'きゃくさま'
 };
 Object.assign(readings,{'払込票':'はらいこみひょう','料金収納':'りょうきんしゅうのう','天ぷら':'てんぷら','焼き鳥':'やきとり'});
 const pattern=new RegExp(Object.keys(readings).sort((a,b)=>b.length-a.length).join('|'),'g');
 const ruby=s=>s.replace(pattern,j=>'<ruby>'+j+'<rt>'+readings[j]+'</rt></ruby>');
 const pair=(jp,cn)=>({jp,cn});
 const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 function speechText(text,red,visible,render,questionEnd=text.length){
  if(!red)return render(text.slice(0,visible));
  let html='',cursor=0;
  for(let start=text.indexOf(red);start>=0&&start<visible&&start+red.length<=questionEnd;
      start=text.indexOf(red,cursor)){
   html+=render(text.slice(cursor,start));
   cursor=start+red.length;
   html+='<span class="questionHighlight">'+render(text.slice(start,Math.min(cursor,visible)))+'</span>';
  }
  return html+render(text.slice(cursor,visible));
 }
 const pay=pair('お会計','結帳'),next=pair('次の方','下一位');
 let cn=false,clock=0,index=0,current,guests,guestErrors=[],phase='start',audio,keyboard=[],lineNow,advanceText,typing,letters=0;
 const doorSound={file:'door.wav'},walkSound={file:'walk.mp3'};
 const failureFaceSound={file:'fail.mp3'},failureHandsSound={file:'fail2.mp3'};
 const soundtrack=new window.Audio();
 soundtrack.preload='none';
 soundtrack.loop=true;
 soundtrack.volume=.18;
 soundtrack.src=convenienceStorePath+'ost/store.wav';
 let lineCharacters=[];
 const words=get('#words'),advanceSpeech=get('#advanceSpeech');
 let turnover=0;
 const notebook=get('.notebookOverlay'),closeBook=get('#closeBook');
 const gameHeader=eye.parentElement;
 const rulePages=[...notebook.querySelectorAll('[data-rule-page]')],prevRule=get('#prevRule'),nextRule=get('#nextRule');
 const ruleIndex=new Map();
 let rulePage=0,openRuleQuestions,afterRulePage;
 function buildRulePages(){
  const titles=[pair('レジの操作','收銀操作'),pair('チケットと料金収納','票券與繳費')];
  for(const person of CharacterLibrary.read().filter(person=>person.active)){
   for(const script of person.scripts||[]){
    const exercise=script.exercise;
    if(exercise?.topic!=='rule'||ruleIndex.has(exercise.group))continue;
    const title=pair('案内 '+(ruleIndex.size+1),'規則 '+(ruleIndex.size+1));
    const page=document.createElement('section'),heading=document.createElement('h3'),body=document.createElement('p');
    page.dataset.rulePage='';
    setText(heading,title.jp,title.cn);
    setText(body,exercise.group,exercise.groupCn||exercise.group);
    page.append(heading,body);get('#rulesPage').append(page);
    ruleIndex.set(exercise.group,rulePages.length);
    rulePages.push(page);titles.push(title);
   }
  }
  for(const [index,title] of titles.entries()){
   const row=document.createElement('li'),button=document.createElement('button');
   button.type='button';setText(button,title.jp,title.cn);
   button.onclick=()=>showRulePage(index+1);
   row.append(button);get('#ruleContents').append(row);
  }
 }
 function showRulePage(index){
  rulePage=Math.max(0,Math.min(index,rulePages.length-1));
  rulePages.forEach((page,i)=>{page.hidden=i!==rulePage});
  get('#rulePageNumber').textContent=(rulePage+1)+' / '+rulePages.length;
  prevRule.disabled=rulePage===0;
  nextRule.disabled=rulePage===rulePages.length-1;
  get('#rulesPage').scrollTop=0;
 }
 prevRule.onclick=()=>showRulePage(rulePage-1);
 get('#bookIndex').onclick=()=>showRulePage(0);
 nextRule.onclick=()=>showRulePage(rulePage+1);
 get('#startShift').onclick=()=>begin();
 let bookOpenedAt=0;
 const format=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');
 let since=0,baseMinute=0;
 function tick(m){
  since=performance.now();baseMinute=m;clock=index*60+m;
  get('time').textContent=format(clock);
 }
 setInterval(()=>{
  if(!notebook.hidden)return;
  const end={reply:11,exercise:11,ruleScan:11,product:19,scan:39,change:51,receipt:59,done:59}[phase];
  if(end===undefined)return;
  clock=index*60+Math.min(end,baseMinute+Math.floor((performance.now()-since)/2000));
  get('time').textContent=format(clock);
 },250);
 function label(el,p){
  el.innerHTML=(p.art?productArt(p.art):'')+(cn?esc(p.cn||p.jp):ruby(esc(p.jp)));
 }
 function setText(el,jp,translation=jp){
  el.dataset.jp=jp;
  el.dataset.cn=translation;
  el.textContent=cn?translation:jp;
 }
 function setTurnover(amount){
  turnover=amount;
  setText(get('#turnoverAmount'),amount+'円',amount+' 日圓');
 }
 function display(){
  label(get('#paperLabel'),pair('レシート','收據'));
  keyboard.forEach((entry,i)=>label(keys.children[i],entry[0]));
  displaySpeech();
 }
 function displaySpeech(followTyping=false){
  if(!notebook.hidden||!lineNow)return;
  const speaker=get('#speaker');
  speaker.hidden=lineNow.staff;
  speaker.textContent=lineNow.staff?'':current.name;
  const follow=words.scrollHeight-words.clientHeight-words.scrollTop<2;
  const visible=lineCharacters.slice(0,letters).join('').length;
  advanceSpeech.hidden=letters>=lineCharacters.length&&!advanceText;
  const render=cn?esc:s=>ruby(esc(s));
  if(lineNow.statementParts){
   const parts=cn&&lineNow.cnParts||lineNow.statementParts;
   const translated=cn&&lineNow.cnParts;
   let remaining=visible;
   words.innerHTML=parts.map(part=>{
    const value=part.text.slice(0,Math.max(0,remaining));
    remaining-=part.text.length;
    if(!value)return '';
    if(part.reading)return '<ruby>'+esc(value)+'<rt class="questionHighlight">'+esc(part.reading)+'</rt></ruby>';
    const html=translated?esc(value):ruby(esc(value));
    return part.red?'<span class="questionHighlight">'+html+'</span>':html;
   }).join('');
  }else{
   const text=cn?lineNow.cn||lineNow.jp:lineNow.jp;
   words.innerHTML=speechText(text,lineNow.red,visible,render,
    cn?lineNow.highlightEnd?.cn:lineNow.highlightEnd?.jp);
  }
  if(follow&&followTyping)words.scrollTop=words.scrollHeight;
 }
 function notebookMode(open){
  notebook.hidden=!open;
  root.classList.toggle('notebook-open',open);
  (open?notebook:gameHeader).append(eye);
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
  if(!notebook.hidden||!current||['start','preparing','arriving','leaving','ending','over'].includes(phase)||activeMove||dragId!==null)return;
  showRulePage(current.viewedRule?ruleIndex.get(current.exercise.group):0);
  bookOpenedAt=performance.now();
  clearInterval(heatingTimer);clearInterval(typing);
  notebookMode(true);closeBook.focus();
 }
 closeBook.onclick=()=>{
  if(notebook.hidden||!bookOpenedAt)return;
  const now=performance.now();
  const paused=now-bookOpenedAt;
  bookOpenedAt=0;
  since+=paused;
  notebookMode(false);notebookKey.focus();
  if(lineNow&&letters<lineCharacters.length)startTyping();
  if(oven.classList.contains('busy')){heatUntil+=paused;heatingTimer=setInterval(updateHeating,100)}
  const resume=afterRulePage;
  afterRulePage=null;resume?.();
 };
 function language(on){
  cn=on;
  root.classList.toggle('readingMode',on);
  notebook.firstElementChild.lang=on?'zh-Hant':'ja';
  if(eye.parentElement===overlay)overlay.lang=on?'zh-Hant':'ja';
  eye.setAttribute('aria-pressed',String(on));
  eye.setAttribute('aria-label',on?'切換中日文':'中国語表示の切り替え');
  prevRule.setAttribute('aria-label',on?'上一頁':'前のページ');
  nextRule.setAttribute('aria-label',on?'下一頁':'次のページ');
  for(const el of root.querySelectorAll('[data-cn]')){
   el.dataset.jp??=el.textContent;
   el.textContent=on?el.dataset.cn:el.dataset.jp;
  }
  if(lineNow){
   const progress=lineCharacters.length?letters/lineCharacters.length:1;
   lineCharacters=Array.from(cn?lineNow.cn||lineNow.jp:lineNow.jp);
   letters=Math.floor(lineCharacters.length*progress);
   if(notebook.hidden)startTyping();
  }
  display();
 }
 eye.onclick=()=>language(!cn);
 function pad(entries){
  keyboard=entries;keys.replaceChildren();
  for(const [p,fn,style] of entries){
   const b=document.createElement('button');b.className=style||'';b.disabled=!fn;b.onclick=fn;keys.append(b);
  }
  display();
 }
 function message(p,staff=false,go=null){
  clearInterval(typing);lineNow=p?{...p,staff}:null;advanceText=go;
  speech.hidden=!p||!notebook.hidden;letters=0;
  if(!p)return;
  lineCharacters=Array.from(cn?p.cn||p.jp:p.jp);
  speech.classList.toggle('longPassage',!!p.longPassage||Math.max(p.jp.length,p.cn?.length||0)>120);
  words.replaceChildren();words.scrollTop=0;
  if(notebook.hidden)startTyping();
  displaySpeech();
  let speaking;
  if(p.voice&&p.voice.owner!=='player')speaking=p.deviceVoice?Voices.listen(p.voice):Voices.say(p.voice);
  else if(p.voiceParts){
   const activeLine=lineNow;
   speaking=(async()=>{
    for(const {parts,full} of p.voiceParts){
     if(activeLine!==lineNow)return;
     await Voices.sayParts(parts,full,true);
    }
   })();
  }
  else if(p.parts)for(const voice of p.parts)speaking=Voices.say(voice);
  return speaking;
 }
 function speakAndContinue(prompt,advance){
  const speaking=message(prompt),line=lineNow;
  const reading=new Promise(resolve=>setTimeout(resolve,850+Math.max(prompt.jp.length,prompt.cn?.length||0)*42));
  Promise.all([speaking,reading]).then(function resume(){
   if(lineNow!==line)return;
   if(!notebook.hidden||letters<lineCharacters.length){setTimeout(resume,150);return}
   advance();
  });
 }
 function startTyping(){
  clearInterval(typing);
  if(letters>=lineCharacters.length)return;
  const step=Math.max(1,Math.ceil(lineCharacters.length/160));
  typing=setInterval(()=>{
   letters=Math.min(letters+step,lineCharacters.length);
   displaySpeech(true);
   if(letters===lineCharacters.length)clearInterval(typing);
  },38);
 }
 function advanceLine(){
  if(!lineNow)return;
  if(letters<lineCharacters.length){
   letters=lineCharacters.length;clearInterval(typing);displaySpeech();return;
  }
  if(advanceText){const go=advanceText;advanceText=null;go()}
 }
 advanceSpeech.onclick=advanceLine;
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
 async function loadEffect(url){
  const response=await fetch(url);
  if(!response.ok)throw Error('Sound effect unavailable: '+url);
  return audio.decodeAudioData(await response.arrayBuffer());
 }
 function prepareEffect(effect){
  const url=convenienceStorePath+'sfx/'+effect.file;
  if(audio&&location.protocol!=='file:'){
   effect.buffer??=loadEffect(url).catch(()=>{effect.buffer=null});
  }else effect.element??=new window.Audio(url);
 }
 async function playEffect(effect,finished){
  if(effect.element){
   effect.element.currentTime=0;
   finished?.then(()=>effect.element.pause());
   await effect.element.play();
   return;
  }
  let ended=false,source;
  finished?.then(()=>{
   ended=true;
   source?.stop();
  });
  const buffer=await effect.buffer;
  if(!buffer||ended)return;
  source=audio.createBufferSource();
  source.buffer=buffer;
  source.connect(audio.destination);
  source.start();
 }
 function fault(type,question,selected,correct){
  guestErrors.push({time:format(clock),type,question,selected,correct});
 }
 let clerk=Voices.player();
 Voices.preload(Voices.line(clerk,'player','next'));
 function fixed(){
  const scan=phase==='scan';
  const entries=[];
  if(scan&&ticketFormScanned())entries.push([pair('発券','出票'),current.ticketPrinted?null:issueTicket]);
  const billing=scan&&current.kind==='bill';
  const ready=scan&&!ovenItem&&current.items.every(x=>x.read)&&(!billing||billFormScanned());
  entries.push([billing?pair('料金収納','繳費'):pay,ready?checkout:null,'pay']);
  if(!scan)entries.push([next,['receipt','done'].includes(phase)?finishGuest:null]);
  pad(entries);
  syncStock();
 }
 function stage(name,minutes){
  phase=name;tick(minutes);
  reportImpostor.disabled=!['story','reply','exercise','ruleScan','impostor','scan'].includes(phase);
  syncStock();
 }
 async function cycleShutter(onClosed){
  const shutter=get('.shutter');
  const closed={transform:'translateY(0)'},open={transform:'translateY(-100%)'};
  const move=!matchMedia('(prefers-reduced-motion: reduce)').matches;
  shutter.hidden=false;
  playEffect(doorSound).catch(()=>{});
  const down=shutter.animate([open,closed],{duration:move?240:0,easing:'ease-in',fill:'forwards'});
  await down.finished;
  await Promise.all([sleep(2000),onClosed()]);
  playEffect(doorSound).catch(()=>{});
  const up=shutter.animate([closed,open],{duration:move?340:0,easing:'ease-out',fill:'both'});
  await up.finished;
  shutter.hidden=true;
  down.cancel();up.cancel();
 }
 reportImpostor.onclick=()=>{
  if(!notebook.hidden||inStock()||reportImpostor.disabled||activeMove||dragId!==null)return;
  Voices.stop();
  if(phase!=='impostor'&&!(phase==='scan'&&current.judgement?.missed))
   fault(pair('誤認','誤判身分'),lineNow||current.prompt,pair('偽物','偽人'),pair('人間','正常顧客'));
  openRuleQuestions=null;
  if(ovenItem)clearOven();
  root.classList.remove('impostorAlert');
  sendOffGuest(true);
 };
 function answerPlayback(answers){
  const {prefix,suffix,variants}=Scripts.optionVoiceParts(answers);
  return i=>{
   const full=answers[i].voice??{...clerk,text:answers[i].jp.trim()};
   return Voices.sayParts([prefix,variants[i],suffix].filter(Boolean).map(text=>({...clerk,text})),full);
  };
 }
 function ask(prompt,answers,right,then,type=pair('返答ミス','回答錯誤'),staff=false,controls=[],speakAnswers=false){
  message(prompt,staff);
  const playAnswer=speakAnswers?answerPlayback(answers):null;
  const errorAnswer=answer=>answer.value==null?answer:pair(answer.jp,answer.value+' 日圓');
  const choices=shuf(answers.map((p,i)=>[p,async()=>{
   Voices.stop();
   if(playAnswer){
    const line=lineNow;
    pad([]);
    await playAnswer(i);
    if(line!==lineNow)return;
   }
   if(i!==right)fault(type,prompt,errorAnswer(p),errorAnswer(answers[right]));
   then(i);
  },'choice']));
  pad([...controls,...choices]);
 }
 function item(name,price){return {name,price,read:false}}
 function itemArt(x){
  const art=productArt(x.name);
  if(!x.wrap)return art;
  const bagClass=x.wrap==='透明塑膠袋'?'sack clearBag':'sack';
  return '<span class="baggedFood">'+art+'<span class="'+bagClass+'" aria-hidden="true"></span></span>';
 }
 function placeItem(x,arrivalIndex){
  const node=document.createElement(x.shelfProduct?'button':'div');
  if(x.shelfProduct){
   node.type='button';
   node.tabIndex=inStock()?0:-1;
  }
  node.className='goods';
  if(isTicketForm(x))node.classList.add('ticketForm');
  else if(productImage(x.name)?.group==='itemL')node.classList.add('large');
  node.classList.toggle('heated',!!x.heated);
  node.innerHTML=itemArt(x);node.setAttribute('aria-label',x.wrap?chinese(x.name)+'，'+x.wrap:chinese(x.name));
  if(arrivalIndex!=null){
   node.classList.add('goods-arriving');node.style.setProperty('--goods-delay',arrivalIndex*65+'ms');
  }
  desk.append(node);
  return node;
 }
 function addItem(x,arrivalIndex=null){
  const node=placeItem(x,arrivalIndex);
  x.node=node;current.items.push(x);
  if(x.name.endsWith('番')||isBillForm(x)){
   const tag=document.createElement('em');
   if(isBillForm(x))setText(tag,x.price+'円',x.price+' 日圓');
   else setText(tag,x.name,chinese(x.name));
   node.append(tag);
  }
  movable(node,()=>dragId===null&&phase==='scan',target=>{
   if(x.shelfProduct&&target?.classList.contains('rack'))returnToShelf(x,target);
   else if(target===oven&&phase==='scan'&&!isBillForm(x)&&!x.heated&&!ovenItem)heatItem(x);
  },x.shelfProduct?()=>returnToShelf(x):null);
 }
 function removeCounterItem(x){
  x.node.remove();
  current.items.splice(current.items.indexOf(x),1);
  if(x.name==='レジ袋')current.tookBag=false;
  fixed();
 }
 function returnToShelf(x,target=x.shelfProduct.rack){
  if(!inStock()||!x.node.isConnected)return;
  const originalRack=x.shelfProduct.rack;
  if(target!==originalRack||shelfView(x.shelfProduct.cabinet)!==stockView){
   const heading=originalRack.previousElementSibling;
   const {jp=heading.textContent,cn}=heading.dataset;
   setStockFeedback(jp+'に戻してください。','請放回'+cn+'。');
   return;
  }
  setStockFeedback();
  removeCounterItem(x);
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
  if(!['scan','ruleScan'].includes(phase)||dragId!==null||activeMove||e.button!==0)return;
  dragId=e.pointerId;reader.setPointerCapture(dragId);startX=e.clientX;startY=e.clientY;
 };
 reader.onpointermove=e=>{
  if(e.pointerId!==dragId||!['scan','ruleScan'].includes(phase))return;
  if(!e.buttons){home();return}
  reader.style.transform='translate('+(e.clientX-startX)+'px,'+(e.clientY-startY)+'px)';wire();
  const r=reader.getBoundingClientRect();
  const touches=node=>{
   const b=node.getBoundingClientRect();
   return r.right>=b.left+b.width*.22&&r.left<=b.right-b.width*.22&&r.top<=b.bottom&&r.top+r.height*.5>=b.top;
  };
  if(phase==='ruleScan'){
   const slip=get('.ruleSlip');
   if(slip&&touches(slip)){
    slip.classList.add('read');home();Voices.stop();sound(1397,0,.11,.085);
    current.viewedRule=true;
    afterRulePage=openRuleQuestions;
    openRuleQuestions=null;
    stage('exercise',0);openNotebook();
   }
   return;
  }
  for(const x of current.items){
   if(x.read)continue;
   if(!touches(x.node))continue;
   x.read=true;x.node.classList.add('read');sound(1397,0,.11,.085);fixed();
  }
 };
 for(const event of ['pointerup','pointercancel','lostpointercapture'])reader.addEventListener(event,home);
 addEventListener('blur',home);addEventListener('resize',wire);
 root.insertAdjacentHTML('beforeend',`
  <section class="stockRoom" inert>
   <nav class="stockTabs" aria-label="売り場">
    <button type="button" data-stock-tab="main" data-cn="一般商品・熟食">商品・ホットスナック</button>
    <button type="button" data-stock-tab="cold" data-cn="冷藏櫃">冷蔵棚</button>
   </nav>
   <div class="stockShelves" data-stock-view="main">
    <section class="stockShelf"><h3 data-cn="一般商品">一般商品</h3><div class="rack" data-shelf="regular" data-cabinet="regular"></div></section>
    <section class="stockShelf"><h3 data-cn="熟食">ホットスナック</h3><div class="rack" data-shelf="warm" data-cabinet="warm"></div></section>
   </div>
   <div class="stockShelves" data-stock-view="cold" hidden>
    <section class="stockShelf"><h3 data-cn="冷藏食品">冷蔵食品</h3><div class="rack" data-shelf="coldMeals" data-cabinet="cold"></div></section>
   <section class="stockShelf"><h3 data-cn="冷藏商品・飲料">冷蔵商品・飲み物</h3><div class="rack" data-shelf="coldDrinks" data-cabinet="cold"></div></section>
   </div>
   <div id="stockFeedback" role="status" hidden></div>
  </section>
  <section class="tools" inert>
   <button id="takeBag" class="toolBox" type="button">
    <img src="${convenienceStorePath}item/itemL_box_0001.png" alt=""><span class="toolLabel" data-cn="購物袋">レジ袋</span>
   </button>
   <div class="wraps">
    <img src="${convenienceStorePath}item/itemL_box_0003.png" alt="">
    <button type="button" data-wrap="小牛皮紙袋"><span class="toolLabel" data-cn="紙袋">紙袋</span></button>
    <button type="button" data-wrap="透明塑膠袋"><span class="toolLabel" data-cn="透明塑膠袋">中華まん用袋</span></button>
   </div>
   <button id="oven" class="appliance"><span id="window" class="applianceWindow"></span><span id="ovenText">電子レンジ</span></button>
   <button id="notebookKey" class="toolBox" type="button" aria-haspopup="dialog" aria-expanded="false">
    <img src="${convenienceStorePath}item/itemL_box_0002.png" alt=""><span class="toolLabel" data-cn="值班規則">勤務ルール</span>
   </button>
  </section>`);
 const oven=get('#oven'),room=get('.stockRoom'),tools=get('.tools'),station=get('.station');
 const takeBag=get('#takeBag');
 const notebookKey=get('#notebookKey');notebookKey.onclick=openNotebook;
 const arrow=document.createElement('button');arrow.id='switchSide';arrow.type='button';
 arrow.setAttribute('aria-label','売り場へ');desk.append(arrow);arrow.hidden=true;
 const stock=new Map(),racks=[...room.querySelectorAll('.rack')],stockTabs=room.querySelectorAll('[data-stock-tab]');
 const shelfNames={regular:pair('商品棚','一般商品櫃'),warm:pair('ホット棚','熟食櫃'),cold:pair('冷蔵棚','冷藏櫃')};
 const shelfView=cabinet=>cabinet==='cold'?'cold':'main';
 let stockView='main';
 let wrap=null,ovenItem=null,heatingTimer,heatUntil=0,activeMove=null;
 const inStock=()=>root.classList.contains('stock');
 function side(on){
  home();
  setStockFeedback();
  root.classList.toggle('stock',on);if(!on)setTimeout(wire,340);
  room.inert=tools.inert=!on;station.inert=on;
  arrow.setAttribute('aria-label',on?'レジに戻る':'売り場へ');
  syncStock();
  if(!on)wire();
 }
 arrow.onclick=()=>{
  if(!canSwitch()||activeMove||dragId!==null)return;
  side(!inStock());
 };
 station.addEventListener('transitionend',wire);
 function canSwitch(){return ['story','reply','scan','change','receipt','done'].includes(phase)}
 function syncStock(){
  const scan=phase==='scan'&&(current.kind!=='bill'||current.exercise&&current.order.some(x=>!isBillForm(x)));
  arrow.hidden=!canSwitch();
  takeBag.disabled=!scan||ovenItem?.name==='レジ袋';
  takeBag.setAttribute('aria-pressed',String(scan&&!!current.tookBag));
  for(const b of tools.querySelectorAll('[data-wrap]')){
   b.disabled=!scan;
   b.setAttribute('aria-pressed',String(b.dataset.wrap===wrap?.name));
  }
  for(const product of stock.values())product.button.disabled=!scan;
  for(const x of current?.items??[])if(x.shelfProduct)x.node.tabIndex=scan&&inStock()?0:-1;
 }
 function setStockFeedback(jp='',translation=''){
  const feedback=get('#stockFeedback');
  feedback.hidden=!jp;
  setText(feedback,jp,translation);
 }
 function showStockView(view){
  stockView=view;
  for(const button of stockTabs)button.setAttribute('aria-pressed',String(button.dataset.stockTab===view));
  for(const shelves of room.querySelectorAll('[data-stock-view]'))shelves.hidden=shelves.dataset.stockView!==view;
  setStockFeedback();
 }
 for(const button of stockTabs)button.onclick=()=>showStockView(button.dataset.stockTab);
 function takeShelfProduct(product){
  if(!inStock()||phase!=='scan'||current.kind==='bill'||activeMove||dragId!==null||current.items.length>=5)return;
  if(product.cabinet==='warm'&&!wrap){
   setStockFeedback('先に袋を選んでください。','請先選擇熟食袋。');
   return;
  }
  const x=item(product.name,product.price);
  x.shelfProduct=product;
  x.purchase=counterPurchases().find(purchase=>purchase.stocked&&purchase.name===product.name&&
   !current.items.some(other=>other.purchase===purchase));
  if(product.cabinet==='warm'){x.wrap=wrap.name;selectWrap(null)}
  setStockFeedback();addItem(x);fixed();
 }
 function setupStock(){
  clearOven();selectWrap(null);
  showStockView('main');
  stock.clear();
  const rows={
   regular:ITEM,warm:HOT,coldMeals:HEAT,coldDrinks:[...ITEM_COLD,...DRINKS]
  };
  for(const rack of racks){
   rack.replaceChildren();
   for(const [name,price] of rows[rack.dataset.shelf]){
    const button=document.createElement('button');
    button.type='button';button.className='stockProduct';
    button.dataset.size=productImage(name)?.group||'item';
    button.innerHTML=productArt(name)+'<b></b>';
    setText(button.querySelector('b'),name,chinese(name));
    const product={name,price,cabinet:rack.dataset.cabinet,rack,button};
    stock.set(name,product);
    button.onclick=()=>takeShelfProduct(product);
    rack.append(button);
   }
  }
  for(const purchase of counterPurchases()){
   if(purchase.slot!=null)purchase.stocked=true;
   delete purchase.slot;
   const previousName=purchase.name;
   purchase.name=Scripts.productName(previousName);
   const inventory=purchaseState().inventory;
   if(purchase.stocked&&previousName!==purchase.name&&inventory?.[previousName]>0){
    inventory[previousName]--;
    inventory[purchase.name]=(inventory[purchase.name]||0)+1;
   }
  }
  persistStory();syncStock();renderCounterPurchases();
 }
 function renderCounterPurchases(){
  desk.querySelectorAll('.pendingStock').forEach(node=>node.remove());
  for(const purchase of counterPurchases()){
   if(purchase.stocked)continue;
   const node=placeItem(purchase);
   node.classList.add('pendingStock');
   const label=document.createElement('em');
   setText(label,'未陳列','待上架');node.append(label);
   movable(node,()=>inStock()&&canSwitch()&&dragId===null,target=>{
    if(!target?.classList.contains('rack'))return;
    const product=stock.get(purchase.name);
    if(!product)return;
    if(product.cabinet!==target.dataset.cabinet){
     const {jp,cn}=shelfNames[product.cabinet];
     setStockFeedback(jp+'に置いてください。','請放到'+cn+'。');
     return;
    }
    purchase.stocked=true;
    const inventory=purchaseState().inventory??={};
    inventory[product.name]=(inventory[product.name]||0)+1;
    persistStory();node.remove();setStockFeedback();
   });
  }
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
 }
 for(const b of tools.querySelectorAll('[data-wrap]'))b.onclick=()=>{
  if(phase!=='scan'||activeMove)return;
  selectWrap(wrap?.name===b.dataset.wrap?null:b.dataset.wrap);syncStock();
 };
 takeBag.onclick=()=>{
  if(!inStock()||phase!=='scan'||activeMove||takeBag.disabled)return;
  if(current.tookBag){
   removeCounterItem(current.items.find(x=>x.name==='レジ袋'));
   return;
  }
  current.tookBag=true;addItem(item('レジ袋',3));fixed();
 };
 function feed(){sound(235,0,.16,.04)}
 function isTicketForm(item){return item.name.startsWith('申込用紙')}
 function isBillForm(item){return item.name==='払込票'}
 function ticketFormScanned(){
  return current.kind==='ticket'&&current.items.some(x=>x.read&&isTicketForm(x));
 }
 function billFormScanned(){
  return current.kind==='bill'&&current.items.some(x=>x.read&&isBillForm(x));
 }
 function issueTicket(){
  if(phase!=='scan'||activeMove||current.ticketPrinted||!ticketFormScanned())return;
  current.ticketPrinted=true;
  printSlip('チケット','scan',()=>{current.gaveTicket=true;fixed()});
  fixed();
 }
 function printSlip(name,deliveryPhase,onDelivered){
  feed();
  const stub=document.createElement('div');stub.className='stub';stub.innerHTML=productArt(name);
  if(name==='チケット')stub.classList.add('ticketSlip');
  get('#paperKey').append(stub);
  movable(stub,()=>phase===deliveryPhase,target=>{
   if(target!==desk)return;
   stub.classList.replace('stub','goods');
   if(name==='レシート')stub.classList.add('counterReceipt');
   desk.append(stub);
   onDelivered();
  });
 }
 function movable(node,allowed,drop,tap){
  if(tap)node.addEventListener('click',e=>{
   if(!e.detail&&!activeMove&&allowed())tap();
  });
  node.addEventListener('pointerdown',e=>{
   if(e.button!==0||activeMove||!allowed())return;
   e.preventDefault();node.setPointerCapture(e.pointerId);
   const rect=node.getBoundingClientRect(),base=root.getBoundingClientRect();
   const offsetX=tap?e.clientX-rect.left:rect.width/2,offsetY=tap?e.clientY-rect.top:rect.height/2;
   let ghost;
   function move(ev){
    if(ev.pointerId!==e.pointerId)return;
    if(!ghost){
     if(tap&&Math.hypot(ev.clientX-e.clientX,ev.clientY-e.clientY)<6)return;
     ghost=(node===oven?get('#window'):node).cloneNode(true);ghost.removeAttribute('id');
     ghost.className='moving';
     ghost.setAttribute('aria-hidden','true');ghost.tabIndex=-1;
     ghost.style.width=rect.width+'px';ghost.style.height=rect.height+'px';
     root.append(ghost);node.style.visibility='hidden';root.classList.add('dragging');
    }
    ghost.style.left=ev.clientX-base.left-offsetX+'px';
    ghost.style.top=ev.clientY-base.top-offsetY+'px';
   }
   function finish(ev={type:'pointercancel'}){
    if(ev.pointerId!=null&&ev.pointerId!==e.pointerId)return;
    if(ev.type==='pointerup')move(ev);
    node.removeEventListener('pointermove',move);
    for(const type of ['pointerup','pointercancel','lostpointercapture'])node.removeEventListener(type,finish);
    window.removeEventListener('blur',finish);activeMove=null;
    ghost?.remove();node.style.visibility='';root.classList.remove('dragging');
    if(ev.type!=='pointerup')return;
    if(!ghost){tap?.();return}
    const visibleRacks=racks.filter(rack=>shelfView(rack.dataset.cabinet)===stockView);
    const targets=inStock()?[desk,oven,...visibleRacks,root]:[desk,root];
    const target=targets.find(el=>{
     const r=el.getBoundingClientRect();
     return ev.clientX>=r.left&&ev.clientX<=r.right&&ev.clientY>=r.top&&ev.clientY<=r.bottom;
    });
    drop(target);
   }
   activeMove=finish;move(e);node.addEventListener('pointermove',move);
   for(const type of ['pointerup','pointercancel','lostpointercapture'])node.addEventListener(type,finish);
   window.addEventListener('blur',finish);
  });
 }
 function heatItem(x){
  if(ovenItem)return;
  ovenItem=x;x.node.hidden=true;oven.classList.add('busy');
  get('#window').innerHTML=itemArt(x);
  heatUntil=performance.now()+3000;
  setText(get('#ovenText'),'0:03');fixed();
  heatingTimer=setInterval(updateHeating,100);
 }
 function updateHeating(){
  const left=Math.ceil((heatUntil-performance.now())/1000);
  if(left>0){setText(get('#ovenText'),'0:0'+left);return}
  clearInterval(heatingTimer);oven.classList.remove('busy');oven.classList.add('ready');
  setText(get('#ovenText'),'できあがり','加熱完成');sound(990,0,.38,.06);
 }
 function retrieve(){
  if(!ovenItem||!oven.classList.contains('ready'))return;
  const x=ovenItem;x.heated=true;
  x.node.classList.add('heated');
  clearOven();
  fixed();
 }
 function clearOven(){
  clearInterval(heatingTimer);
  if(ovenItem)ovenItem.node.hidden=false;
  ovenItem=null;
  oven.classList.remove('busy','ready');get('#window').replaceChildren();
  setText(get('#ovenText'),'電子レンジ','微波爐');
 }
 oven.onclick=e=>{if(!e.detail)retrieve()};
 oven.style.touchAction='none';
 movable(oven,()=>!!ovenItem&&oven.classList.contains('ready'),target=>{if(target===desk||target===oven)retrieve()});
 function bagName(name){return name==='透明塑膠袋'?pair('中華まん用袋','透明塑膠袋'):pair('紙袋','紙袋')}
 function checkOrder(){
  const c=current;
  if(c.bag!==!!c.tookBag){
   fault(c.bag?pair('レジ袋の渡し忘れ','忘了給購物袋'):pair('レジ袋の渡し間違い','多給了購物袋'),c.bagLine,
    c.tookBag?pair('レジ袋を渡した','給了購物袋'):pair('レジ袋を取らなかった','沒有拿購物袋'),
    c.bag?pair('レジ袋を取ってスキャンする','拿購物袋並掃描'):pair('レジ袋は不要','不用購物袋'));
  }
  if(c.kind==='ticket'&&!c.gaveTicket){
   fault(c.ticketPrinted?pair('チケットの渡し忘れ','忘了交付票券'):pair('未発券','沒有出票'),c.prompt,
    c.ticketPrinted?pair('印刷したチケットを渡さなかった','沒有交付印好的票券'):pair('発券しなかった','沒有出票'),
    pair('申込用紙を読み取り、発券したチケットを渡す','掃描申請單，印出並交付票券'));
  }
  const expected=new Map();
  for(const x of c.order){
   if(stock.has(x.name))expected.set(x.name,(expected.get(x.name)??0)+1);
   else if(!c.items.includes(x)){
    fault(pair('商品のスキャン漏れ','漏掃商品'),c.prompt,
     pair(x.name+'をスキャンしなかった','沒有掃描'+chinese(x.name)),pair('スキャンして会計する','掃描後結帳'));
   }
  }
  if(c.wanted)expected.set(c.wanted,(expected.get(c.wanted)??0)+1);
  for(const x of c.items.filter(x=>x.shelfProduct)){
   const count=expected.get(x.name)??0;
   if(count)expected.set(x.name,count-1);
   else fault(pair('商品の間違い','拿錯商品'),c.prompt,pair(x.name,chinese(x.name)),
    pair('注文された商品だけを取る','只拿客人點的商品'));
   if(x.wrap){
    const correct=['肉まん','あんまん'].includes(x.name)?'透明塑膠袋':'小牛皮紙袋';
    if(x.wrap!==correct)fault(pair('包装ミス','包裝錯誤'),
     pair(x.name+'にはどの袋を使いますか？',chinese(x.name)+'要用哪一種袋子？'),bagName(x.wrap),bagName(correct));
   }
  }
  for(const [name,count] of expected){
   if(count)fault(pair('商品の渡し忘れ','漏拿商品'),c.prompt,
    pair(name+'が'+count+'点足りない',chinese(name)+'還少 '+count+' 件'),pair(name+'を取る','拿取'+chinese(name)));
  }
  const heated=c.items.filter(x=>x.heated).map(x=>x.name).sort();
  const wanted=[...c.heatNames].sort();
  const heatList=names=>pair(names.join('、')||'温めない',names.map(chinese).join('、')||'不加熱');
  if(heated.join()!==wanted.join())fault(pair('温めミス','加熱錯誤'),c.prompt,heatList(heated),heatList(wanted));
 }
 function checkout(){
  if(phase!=='scan'||activeMove||ovenItem||!current.items.every(x=>x.read))return;
  if(current.kind==='bill'&&!billFormScanned())return;
  home();
  if(current.judgement)Voices.stop();
  const missed=current.judgement?.missed;
  if(missed)fault(pair('見逃し','漏報偽人'),pair(missed.jp,missed.cn||missed.jp),
   pair('会計を続けた','繼續結帳'),pair(missed.expected,missed.expectedCn||missed.expected));
  checkOrder();
  get('#paperKey .stub')?.remove();
  for(const x of current.items){
   if(x.purchase){
    const player=purchaseState(),purchases=counterPurchases();
    const index=purchases.indexOf(x.purchase);
    if(index>=0)purchases.splice(index,1);
    if(player.inventory?.[x.name]>0)player.inventory[x.name]--;
   }
  }
  persistStory();
  stage('change',40);
  const sum=current.items.reduce((a,x)=>a+x.price,0);
  const sales=current.items.filter(x=>!isTicketForm(x)&&!isBillForm(x)).reduce((a,x)=>a+x.price,0);
  const bill=sum===current.bill.sum?current.bill:Scripts.makeBill(sum);
  ask(bill.total,bill.answers,0,()=>{setTurnover(turnover+sales);receipt()},pair('お釣りの間違い','找零錯誤'),true);
 }
 function receipt(){
  stage('receipt',52);message(current.receiptLine);fixed();
  printSlip('レシート','receipt',()=>{
   current.gaveReceipt=true;
   message(null);phase='done';fixed();
  });
 }
 function finishGuest(){
  if(!['receipt','done'].includes(phase)||activeMove)return;
  const gaveReceipt=!!current.gaveReceipt;
  if(gaveReceipt!==current.receipt){
   const handoff=given=>given?pair('カウンターに置く','把收據放到櫃檯'):pair('渡さずに次のお客様へ','不給收據，接待下一位');
   fault(gaveReceipt?pair('レシートの渡し間違い','多給了收據'):pair('レシートの渡し忘れ','忘了給收據'),
    current.receiptLine,handoff(gaveReceipt),handoff(current.receipt));
  }
  sendOffGuest();
 }
 async function sendOffGuest(closeShutter=false){
  message(null);
  const record=memory(current.person.id);
  record.streak=guestErrors.length?0:record.streak+1;persistStory();
  if(!guestErrors.length&&guests[index+1])preloadGuest(guests[index+1],index+1);
  stage('leaving',59);pad([]);
  const actor=get('.guest');
  if(closeShutter){
   await cycleShutter(()=>Promise.all([clearGuestCounter(),walkGuest(actor,true)]));
  }else{
   await clearGuestCounter();
   await walkGuest(actor,true);
  }
  root.classList.remove('impostorAlert');
  if(guestErrors.length){
   const visitor=guests[index+1]||guests.find(guest=>guest.person.id!==current.person.id)||
    {...current,look:Cast.random()};
   return failWithNextGuest(visitor,actor);
  }
  if(++index===guests.length)return settle();
  Voices.say(current.calls[1],true);arrive();
 }
 async function clearGuestCounter(){
  const goods=[...desk.querySelectorAll('.goods:not(.pendingStock)')];
  const animate=!matchMedia('(prefers-reduced-motion: reduce)').matches;
  const unusedReceipt=get('#paperKey .stub');
  if(unusedReceipt){
   if(animate)await unusedReceipt.animate([
    {transform:'translate(-50%,0)',opacity:1},
    {transform:'translate(-50%,130%) rotate(12deg)',opacity:0}
   ],{duration:350,easing:'ease-in',fill:'forwards'}).finished.catch(()=>{});
   unusedReceipt.remove();
  }
  if(animate){
   const exits=goods.map(node=>node.animate([
    {transform:'translateY(0)',opacity:1},
    {transform:'translateY(-140%)',opacity:0}
   ],{duration:300,easing:'ease-in',fill:'forwards'}));
   await Promise.allSettled(exits.map(exit=>exit.finished));
  }
  for(const node of goods)node.remove();
 }
 let failureSprites;
 const guestRevealMs=500;
 function loadFailureSprites(){
  failureSprites??=Promise.all(['eye','mouth','hand_r','hand_l'].map(async name=>{
   const image=new Image();
   image.src='assets/night/'+name+'.png';
   try{await image.decode();return image}catch{return null}
  }));
  return failureSprites;
 }
 async function failWithNextGuest(visitor,actor){
  stage('ending',clock%60);side(false);Voices.stop();
  const [eye,mouth,left,right]=await loadFailureSprites();
  await MK.show(visitor,actor);
  await walkGuest(actor,false);
  const scene=get('.failureScene'),blackout=get('.blackout');
  const animate=!matchMedia('(prefers-reduced-motion: reduce)').matches;
  const face=eye&&mouth?Cast.render(visitor.look,false,false,0,{eye,mouth}):null;
  if(face){
   face.className='customer-frame failureFace';
   actor.append(face);
  }
  scene.hidden=false;
  playEffect(failureFaceSound).catch(()=>{});
  const hands=[];
  for(const [image,side,direction] of [[left,'left',-1],[right,'right',1]]){
   if(!image)continue;
   image.className='failureHand '+side;
   scene.insertBefore(image,blackout);
   hands.push({image,direction});
  }
  const effects=hands.map(({image,direction})=>image.animate(
   animate?[{transform:'translateX('+direction*100+'%)'},{transform:'none'}]:[{opacity:0},{opacity:1}],
   {delay:guestRevealMs,duration:900,easing:'ease-out',fill:'both'}
  ));
  effects.push(
   get('.shopShade').animate([{opacity:0},{opacity:.28}],{duration:guestRevealMs,fill:'both'}),
   revealGuest(actor,.82)
  );
  await Promise.all(effects.map(animation=>animation.finished));
  await sleep(1050);
  playEffect(failureHandsSound).catch(()=>{});
  const closeup=animate?hands.map(({image,direction})=>image.animate([
   {transform:'none'},{transform:'translateX('+(-direction*16)+'%) scale(3.2)'}
  ],{duration:240,easing:'ease-in',fill:'both'})):[];
  closeup.push(blackout.animate([{opacity:0},{opacity:1}],{delay:animate?140:0,duration:160,fill:'both'}));
  await Promise.all(closeup.map(animation=>animation.finished));
  settle();
  scene.hidden=true;
  for(const animation of [...effects,...closeup])animation.cancel();
  face?.remove();
  for(const {image} of hands)image.remove();
 }
 function beginScan(prompt=null){
  stage('scan',20);message(prompt);fixed();
 }
 const scenarioSuffix=CharacterLibrary.scenario?'.'+CharacterLibrary.scenario:'';
 const trainingNight=CharacterLibrary.trainingNight;
 const storageKey='parttime.story.v1'+scenarioSuffix;
 const query=new URLSearchParams(location.search);
 const firstGuest=Voices.local?query.get('firstGuest'):null;
 const scheduled=!firstGuest;
 let round;
 const newStoryRecord=()=>({meet:0,streak:0,done:[],next:'',answers:{}});
 const testStory=firstGuest&&query.has('storyTest')?newStoryRecord():null;
 let storyState;
 try{storyState=JSON.parse(localStorage.getItem(storageKey))}catch{}
 storyState??={day:1,people:{}};
 const purchaseState=()=>testStory||storyState;
 const counterPurchases=()=>purchaseState().counterPurchases??=[];
 function persistStory(){try{localStorage.setItem(storageKey,JSON.stringify(storyState))}catch{}}
 function memory(id){
  if(testStory&&id===firstGuest)return testStory;
  return storyState.people['id:'+id]??=newStoryRecord();
 }
 function openingScene(scenes,record,meetCount,hour){
  const targets=new Set(scenes.flatMap(s=>(s.answers||[]).map(a=>a.next)).filter(Boolean));
  const eligible=scene=>{
   const {meet,streak,hour:requiredHour}=Scripts.storyConditions(scene);
   return (meet==null||meetCount>=meet)&&
    (streak==null||record.streak>=streak)&&
    (requiredHour==null||hour===requiredHour);
  };
  const canPlay=s=>s.jp&&!record.done.includes(s.id);
  const pending=scenes.find(s=>s.id===record.next&&canPlay(s));
  const testScene=record===testStory&&scenes.find(s=>s.id===query.get('firstScene')&&canPlay(s));
  const scene=testScene||scenes.find(s=>canPlay(s)&&(pending?s===pending:!targets.has(s.id))&&eligible(s));
  return {scene,pending,canPlay};
 }
 function storyVoice(person,text){
  return {...Voices.normalize(person.voice),owner:'guest:'+person.id,text};
 }
 function preloadGuest(guest,hour){
  if(Voices.local)return;
  const {person}=guest;
  const record=storyState.people['id:'+person.id]??newStoryRecord();
  const scenes=person.story?.scenes;
  const scene=scenes?.length&&openingScene(scenes,record,record.meet+1,hour).scene;
  if(guest.exercise?.topic==='listening')Voices.preload(storyVoice(person,guest.exercise.group));
  else if(scene)Voices.preload(storyVoice(person,scene.jp));
  else if(guest.turns)Voices.preload(...guest.turns.map(turn=>turn.prompt.voice).filter(Boolean));
  else if(guest.kind==='bill')Voices.preload(guest.prompt.voice);
  else Voices.preload(guest.prompt.voice,guest.bagLine.voice);
 }
 function meetGuest(){
  if(trainingNight&&current.person.training){trainGuest(current.person.training);return}
  const p=current.person,record=memory(p.id),scenes=p.story?.scenes;
  record.meet++;record.lastDay=storyState.day;persistStory();
  if(!scenes?.length)return takeOrder();
  const {scene,pending,canPlay}=openingScene(scenes,record,record.meet,Math.floor(clock/60));
  if(!pending)record.next='';
  if(!scene)return takeOrder();
  stage('story',0);
  const guest=current;
  function playScene(currentScene,incomingProduct){
   const products=Scripts.sceneProducts(currentScene).flatMap(({name,qty})=>Array.from({length:qty},()=>({name})));
   const incomingName=Scripts.productName(incomingProduct);
   if(Scripts.storyProducts.has(incomingName))products.push({name:incomingName});
   const offer=products.length>0;
   const prices=new Map();
   for(const {name} of products){
    if(prices.has(name))continue;
    const original=Scripts.storyProducts.get(name);
    const min=Math.ceil(original*0.90),max=Math.floor(original*0.95);
    prices.set(name,min+Math.floor(Math.random()*(max-min+1)));
   }
   const price=products.reduce((total,{name})=>total+prices.get(name),0);
   const props=products.map((product,i)=>{
    const prop=placeItem(product,i);
    prop.classList.add('storyGoods');
    const action=document.createElement('em');
    const unitPrice=prices.get(product.name);
    setText(action,unitPrice+'円',unitPrice+' 日圓');
    prop.append(action);
    return prop;
   });
   const finish=answer=>{
    if(guest!==current||phase!=='story'||!canPlay(currentScene))return;
    Voices.stop();
    for(const prop of props)prop.remove();
    if(offer&&answer.buy){
     const player=purchaseState();
     for(const {name} of products)counterPurchases().push({id:crypto.randomUUID(),name});
     player.purchaseTotal=(player.purchaseTotal??0)+price;
     setTurnover(turnover-price);
     renderCounterPurchases();
    }
    record.done.push(currentScene.id);
    record.next='';
    if(answer)record.answers[currentScene.id]=answer.jp;
    const next=scenes.find(s=>s.id===answer?.next&&canPlay(s));
    persistStory();
    if(next)playScene(next,answer.addProduct);
    else takeOrder();
   };
   const prompt=pair(currentScene.jp,currentScene.cn||currentScene.jp);
   prompt.voice=storyVoice(p,currentScene.jp);
   const answers=offer?Scripts.saleAnswers(currentScene.answers):
    Scripts.storyAnswers(currentScene.answers).filter(a=>a.jp?.trim());
   if(answers.length===1&&answers[0].defaultReply&&!answers[0].next&&!answers[0].addProduct){
    pad([]);
    speakAndContinue(prompt,()=>finish(answers[0]));
    return;
   }
   message(prompt);
   const playAnswer=currentScene.clerkVoice===true?answerPlayback(answers):null;
   pad(answers.map((a,i)=>[pair(a.jp,a.cn||a.jp),async()=>{
    if(playAnswer){
     Voices.stop();
     pad([]);
     await playAnswer(i);
    }
    finish(a);
   },'choice']));
  }
  playScene(scene);
 }

 function trainGuest({dialogue,challenge,story_beat}){
  stage('story',0);
  const advance=pair('次へ','繼續');
  const ordered=challenge.type==='sentence_order';
  const options=ordered?challenge.tokens:challenge.options;
  const words=new Map(options.map(option=>[option.id,option.text]));
  const sequence=[];
  function report(correct){
   const solution=ordered?challenge.completed_sentence:words.get(challenge.correct_option);
   const note=challenge.answer_note_zh;
   const continueOrder=()=>{
    if(!story_beat||story_beat==='無'){takeOrder();return}
    message(pair(story_beat,story_beat),true);
    pad([[advance,takeOrder,'choice']]);
   };
   message(pair((correct?'正解。':'正解は：')+'\n'+solution,
    (correct?'答對了。':'正確答案：')+'\n'+solution+'\n'+note),true);
   pad([[advance,continueOrder,'choice']]);
  }
  function question(){
   const prompt=challenge.prompt_jp;
   if(!ordered){
    message(pair(prompt,prompt),true);
    pad(options.map(({id,text})=>[pair(text,text),()=>report(id===challenge.correct_option),'choice']));
    return;
   }
   let cursor=0,template='';
   for(const id of challenge.correct_order){
    const word=words.get(id),position=challenge.completed_sentence.indexOf(word,cursor);
    if(position<0){template='';break}
    template+=challenge.completed_sentence.slice(cursor,position)+'（　）';
    cursor=position+word.length;
   }
   const sentence=template?template+challenge.completed_sentence.slice(cursor):challenge.sentence_template;
   const selected=sequence.map(id=>words.get(id)).join('　')||'…';
   message(pair(prompt+'\n'+sentence+'\n'+selected,prompt+'\n'+sentence+'\n'+selected),true);
   const available=options.filter(({id})=>!sequence.includes(id));
   const entries=available.map(({id,text})=>[pair(text,text),()=>{sequence.push(id);question()},'choice']);
   if(sequence.length)entries.push([pair('一つ戻す','撤回上一項'),()=>{sequence.pop();question()},'choice']);
   if(!available.length)entries.push([pair('確認','確認順序'),
    ()=>report(sequence.every((id,i)=>id===challenge.correct_order[i])),'choice']);
   pad(entries);
  }
  function line(index){
   const row=dialogue[index];
   if(!row){question();return}
   message(pair(row.jp,row.zh||row.jp),row.speaker==='staff');
   pad([[advance,()=>line(index+1),'choice']]);
  }
  line(0);
 }

 async function walkGuest(actor,leaving){
  const atCounter={transform:'translateX(0)',opacity:1};
  const offscreen={transform:'translateX('+(leaving?'115%':'-115%')+')',opacity:0};
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
  actor.classList.remove('standing');
  if(!leaving)actor.style.visibility='';
  if(!reducedMotion){
   if(leaving)await sleep(120);
   actor.classList.add('walking');
   const walk=actor.animate(leaving?[atCounter,offscreen]:[offscreen,atCounter],{
    duration:1400,easing:'ease-out',fill:'both'
   });
   const finished=walk.finished.catch(()=>{});
   playEffect(walkSound,finished).catch(()=>{});
   await finished;
   if(leaving)actor.style.visibility='hidden';
   walk.cancel();actor.classList.remove('walking');
  }else if(leaving)actor.style.visibility='hidden';
 }
 function revealGuest(actor,brightness=1){
  actor.classList.add('standing');
  return actor.animate([{filter:'brightness(0)'},{filter:'brightness('+brightness+')'}],
   {duration:calm?0:guestRevealMs,easing:'ease-out',fill:'both'});
 }
 async function arrive(){
  current=guests[index];
  guestErrors=[];
  if(current.historyKey)try{localStorage.setItem(current.historyKey,current.scriptId)}catch{}
  selectWrap(null);stage('arriving',0);home();
  desk.querySelectorAll('.goods:not(.pendingStock)').forEach(node=>node.remove());
  const actor=get('.guest');
  current.voiceOwner=current.prompt.voice.owner;await MK.show(current,actor);
  await walkGuest(actor,false);
  const reveal=revealGuest(actor);
  await reveal.finished;
  reveal.cancel();
  stage('reply',0);
  meetGuest();
 }
 function readingPages(jp,cn=jp){
  return Scripts.readingPages(jp,cn).map(({jp:original,cn:translation})=>{
   return {jp:original||translation,cn:translation||original,longPassage:true,
    ...(original?{deviceVoice:true,voice:storyVoice(current.person,original)}:{})};
  });
 }
 function showReading(pages,next,showChoices=false,index=0){
  const prompt=pages[index],last=index===pages.length-1;
  if(last&&showChoices){next(prompt);return}
  message(prompt);
  const label=rnd(['続けてください。','それで？','ええ、どうぞ。']);
  pad([[pair(label,label),()=>{
   Voices.stop();
   if(last)next();
   else showReading(pages,next,showChoices,index+1);
  },'choice']]);
 }
 function exerciseOrder(){
  const guest=current,exercise=guest.exercise;
  const speakAnswers=exercise.clerkVoice===true;
  const questions=exercise.list??[exercise];
  let index=0;
  function finish(prompt){
   if(!guest.order.length){
    const thanks=Scripts.noPurchaseLine;
    message({...thanks,deviceVoice:true,voice:storyVoice(guest.person,thanks.jp)});
    const closing=exercise.closing?.clerk?.trim();
    const reply=closing?pair(closing,exercise.closing.clerkCn||closing):pair('どういたしまして。','不客氣。');
    pad([[reply,async()=>{
     Voices.stop();
     if(speakAnswers&&closing){
      const line=lineNow;
      pad([]);
      await Voices.say({...clerk,text:closing});
      if(line!==lineNow)return;
     }
     sendOffGuest();
    },'choice']]);
    return;
   }
   guest.order.filter(item=>!stock.has(item.name)).forEach((item,i)=>addItem(item,i));
   beginScan(prompt);
  }
  if(exercise.qtype==='truefalse'){
   const statements=questions.map(question=>Scripts.exerciseStatement(question,exercise.topic,Math.random()<.5));
   const join=(pick)=>statements.map(pick).join('\n');
   const parts=pick=>statements.flatMap((statement,i)=>[
    ...(i?[{text:'\n'}]:[]),...pick(statement)]);
   guest.judgement={missed:statements.find(statement=>!statement.isCorrect)};
   finish({jp:join(s=>s.jp),cn:join(s=>s.cn||s.jp),statementParts:parts(s=>s.parts),
    cnParts:statements.some(s=>s.cnParts)?parts(s=>s.cnParts||s.parts):null,
    longPassage:statements.length>1,voiceParts:statements.map(statement=>({
     parts:statement.audioParts.map(({text})=>storyVoice(guest.person,text)),
     full:storyVoice(guest.person,statement.spoken)
    }))});
   return;
  }
  function advance(){
   const question=questions[index++];
   if(!question){
    const purchase=guest.purchase;
    finish(purchase&&{...purchase,deviceVoice:true,voice:storyVoice(guest.person,purchase.jp)});
    return;
   }
   stage('exercise',0);
   const text=question.qns.join('\n');
   const translation=question.qnsCn?.join('\n')||text;
   const answers=question.ans.map((answer,i)=>pair(answer,question.ansCn?.[i]||answer));
   const listening=exercise.topic==='listening';
   if(!listening){
    showReading(readingPages(text,translation),prompt=>ask(prompt,answers,question.correct-1,advance,undefined,false,[],speakAnswers),true);
    return;
   }
   const prompt=pair(text,translation);
   const replay=[pair('もう一度聞く','もう一度聞く'),()=>playListening(show),'listenReplay'];
   const show=()=>ask(prompt,answers,question.correct-1,advance,undefined,false,[replay],speakAnswers);
   if(index===1)playListening(show);
   else show();
  }
  async function playListening(next){
   pad([]);
   message({...pair('聞いてください。',exercise.groupCn||'請聽配音。'),longPassage:!!exercise.groupCn});
   const played=await Voices.listen(storyVoice(guest.person,exercise.group));
   if(current!==guest||phase!=='exercise')return;
   if(played){next();return}
   message(pair('音声を再生できませんでした。','配音無法播放。'));
   pad([[pair('もう一度聞く','もう一度聞く'),()=>playListening(next),'listenReplay']]);
  }
  if(exercise.topic==='chat'&&exercise.group){
   stage('exercise',0);
   showReading(readingPages(exercise.group,exercise.groupCn||exercise.group),advance);
   return;
  }
  if(exercise.topic!=='rule'){advance();return}
  stage('ruleScan',0);pad([]);
  const text=questions[0].qns.join('\n');
  message(readingPages(text,questions[0].qnsCn?.join('\n')||text)[0]);
  const slip=document.createElement('div');
  slip.className='goods ruleSlip';slip.innerHTML=productArt('チケット');
  const slipLabel=document.createElement('em');
  setText(slipLabel,'ご案内','公告');
  slip.append(slipLabel);desk.append(slip);
  openRuleQuestions=()=>{slip.remove();advance()};
 }
 function takeOrder(){
  if(current.exercise){exerciseOrder();return}
  stage('reply',0);
  const c=current;
  c.order.filter(x=>!stock.has(x.name)).forEach((x,i)=>addItem(x,i));
  if(c.turns){
   pad([]);
   let index=0;
   function advance(){
    const turn=c.turns[index++];
    if(!turn){beginScan();return}
    if(turn.impostor){
     stage('impostor',0);
     side(false);
     root.classList.add('impostorAlert');
     message(turn.prompt);
     const playAnswer=c.clerkVoice?answerPlayback(turn.replies):null;
     pad(shuf(turn.replies.map((reply,i)=>[reply,async()=>{
      if(phase!=='impostor'||!notebook.hidden)return;
      if(playAnswer){
       const line=lineNow;
       Voices.stop();
       pad([]);
       await playAnswer(i);
       if(line!==lineNow||phase!=='impostor')return;
      }
      fault(pair('偽物への返答','回覆了偽人'),turn.prompt,reply,pair('偽物だ','是偽人'));
      Voices.stop();
      sendOffGuest();
     },'choice'])));
     reportImpostor.focus();
    }else if(turn.replies)ask(turn.prompt,turn.replies,turn.right,advance,undefined,false,[],c.clerkVoice);
    else{
     pad([]);
     speakAndContinue(turn.prompt,advance);
    }
   }
   advance();
   return;
  }
  const prompt=pair(c.prompt.jp,c.prompt.cn);
  prompt.red=c.prompt.red;
  prompt.highlightEnd={jp:prompt.jp.length,cn:prompt.cn.length};
  prompt.parts=[c.prompt.voice];
  if(c.kind!=='bill'){
   prompt.jp+='\n'+c.bagLine.jp;prompt.cn+='\n'+c.bagLine.cn;
   prompt.parts.push(c.bagLine.voice);
  }
  ask(prompt,c.replies,c.right,beginScan,undefined,false,[],c.clerkVoice);
 }
 function settle(){
  soundtrack.pause();
  const failed=guestErrors.length>0;
  const served=index;
  const hasNext=scheduled?round.index+1<round.nights.length:!trainingNight;
  const recordsState=testStory||storyState;
  const previousBest=recordsState.bestTurnover??0;
  const newRecord=turnover>previousBest;
  const best=newRecord?turnover:previousBest;
  if(newRecord){
   recordsState.bestTurnover=best;
   persistStory();
  }
  const yen=amount=>{
   const value=amount.toLocaleString('ja-JP');
   return '<b data-cn="'+value+' 日圓">'+value+'円</b>';
  };
  stage('over',failed?clock%60:0);message(null);language(false);
  root.classList.remove('impostorAlert');
  clearInterval(heatingTimer);activeMove?.();home();pad([]);Voices.stop();
  get('#paperKey .stub')?.remove();
  overlay.classList.add('nightResult');
  overlay.classList.toggle('failed',failed);
  overlay.hidden=false;
  overlay.lang='ja';
  overlay.innerHTML=`<h2 class="verdict" data-cn="${failed?'生存失敗':'成功存活'}">${failed?'生存失敗':'生存'}</h2><div class="paper">
   <p><span data-cn="無失誤接待人數">ミスなく接客できた人数</span><b>${served}／${guests.length}人</b></p>
   <p><span data-cn="錯誤件數">ミスの件数</span><b>${guestErrors.length}件</b></p>
   <p><span data-cn="存活到">生き延びた時刻</span><b>${format(clock)}</b></p>
   <p><span data-cn="本班營業額">今回の売上</span>${yen(turnover)}</p>
   <p><span data-cn="最高營業額">最高売上</span>${yen(best)}</p>
   <p><span data-cn="營業額紀錄">売上記録</span><b data-cn="${newRecord?'刷新紀錄！':'未刷新紀錄'}">${newRecord?'新記録！':'更新なし'}</b></p>
   ${failed||!hasNext?'':'<button id="nextNight" data-cn="前往下一夜">次の夜へ</button>'}
   <button id="againNight" data-cn="重玩今晚">今夜をやり直す</button>
   ${scheduled?'<button id="restartRound" data-cn="重新開始">最初の夜から</button>':''}
   ${failed?'<button id="history" data-cn="錯誤明細" aria-expanded="false" aria-controls="records">ミスの詳細</button><div id="records" hidden></div>':''}</div>`;
  overlay.append(eye);
  if(failed){
   const records=get('#records');
   for(const error of guestErrors){
    const details=document.createElement('details'),title=document.createElement('summary'),info=document.createElement('article');
    setText(title,error.time+'　'+error.type.jp,error.time+'　'+error.type.cn);
    setText(info,
     '問題　'+error.question.jp+'\nあなたの回答　'+error.selected.jp+'\n正解　'+error.correct.jp,
     '題目　'+error.question.cn+'\n你的回答　'+error.selected.cn+'\n正解　'+error.correct.cn);
    details.append(title,info);records.append(details);
   }
   get('#history').onclick=e=>{
    records.hidden=!records.hidden;
    e.currentTarget.setAttribute('aria-expanded',String(!records.hidden));
   };
  }else if(hasNext){
   get('#nextNight').onclick=()=>begin('next');
  }else if(trainingNight){
   const ending=trainingNight.end_of_night;
   const notes=document.createElement('article');
   notes.textContent=[ending.event,...ending.review,ending.story_hook].filter(Boolean).join('\n');
   get('#againNight').before(notes);
  }
  get('#againNight').onclick=()=>begin('retry');
  if(scheduled)get('#restartRound').onclick=()=>begin('restart');
 }
 async function begin(action='start'){
  if(phase==='preparing')return;
  phase='preparing';
  soundtrack.currentTime=0;
  soundtrack.play().catch(()=>{});
  if(eye.parentElement===overlay)gameHeader.append(eye);
  setTurnover(0);
  overlay.classList.remove('nightResult','failed');
  Voices.stop();

  const Audio=window.AudioContext||window.webkitAudioContext;
  if(Audio){audio??=new Audio();audio.resume().catch(()=>{})}
  for(const effect of [doorSound,walkSound,failureFaceSound,failureHandsSound])prepareEffect(effect);
  index=0;
  let cast;
  try{cast=await CharacterLibrary.active()}catch(e){soundtrack.pause();CharacterLibrary.fail(e);return}
  clerk=Voices.player();
  if(guests)Voices.clear();
  guests=[];
  let bank;
  try{bank=await (await fetch('data/dialogues.json',{cache:'no-store'})).json()}catch{}
  try{
   const roster=cast.map(person=>({person,options:(person.scripts||[]).filter(Scripts.playable)})).filter(entry=>entry.options.length);
   if(!roster.length)throw Error('登場するお客様を1人以上選び、セリフを3つ保存してください。音声は任意です。');
   const title=get('header span');
   if(scheduled){
    if(!round||action==='restart'){
     const characters=await CharacterLibrary.actorsFor(cast);
     const available=[...characters.values()];
     const imported=CharacterLibrary.questionBank;
     const real=imported?available.filter(person=>!cast.some(placeholder=>placeholder.id===person.id)):available;
     const actors=real.length?real:available;
     const entries=NightSchedule.getEntries(cast,characters,imported);
     round={actors,entries,nights:NightSchedule.build(entries,actors),index:0};
    }else if(action==='next')round.index++;
    else if(action==='retry')NightSchedule.retry(round.nights,round.index,round.entries,round.actors);
    const night=round.nights[round.index];
    const familiar=new Set(round.nights.slice(0,round.index).flatMap(past=>past.visitors??[]));
    const selection=NightSchedule.castNight(night,round.actors,familiar);
    night.visitors=selection.map(({person})=>person.id);
    storyState.day=round.index+1;persistStory();
    title.textContent='第 '+storyState.day+' 夜';
    title.dataset.difficulty=night.level.id;
    title.setAttribute('aria-label',title.textContent+' '+night.level.label);
    for(const {person,script} of selection)
     guests.push({...Scripts.bind(script,person,clerk,bank),person,scriptId:script.id});
   }else{
    if(action==='next'){storyState.day++;persistStory()}
    title.textContent=trainingNight?.title||'第 '+storyState.day+' 夜';
    const last=new Map();
    const guestsPerNight=trainingNight?roster.length:6;
    while(guests.length<guestsPerNight){
     const order=trainingNight?roster:shuf(roster);
     if(!trainingNight&&!guests.length&&firstGuest){
      const first=order.findIndex(({person})=>person.id===firstGuest);
      if(first>0)order.unshift(...order.splice(first,1));
     }
     for(const {person,options} of order){
      const key='night.lastScript'+scenarioSuffix+'.'+person.id;
      if(!last.has(key)){
       try{last.set(key,localStorage.getItem(key))}catch{last.set(key,null)}
      }
      const choices=options.filter(s=>s.id!==last.get(key));
      const s=rnd(choices.length?choices:options);
      last.set(key,s.id);
      guests.push({...Scripts.bind(s,person,clerk,bank),person,historyKey:key,scriptId:s.id});
      if(guests.length===guestsPerNight)break;
     }
    }
   }
  }catch(e){soundtrack.pause();CharacterLibrary.fail(e);return}
  preloadGuest(guests[0],0);
  Voices.preload(guests[0].calls[1]);
   loadFailureSprites();
  setupStock();overlay.hidden=true;closeBook.hidden=false;get('#startShift').hidden=true;
  notebookMode(false);arrive();
 }
 buildRulePages();showRulePage(0);notebookMode(true);wire();
}
