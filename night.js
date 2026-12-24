function startNight(){
 document.body.classList.add('vertical');
 const root=document.createElement('main');
 root.id='night';document.body.append(root);
 root.innerHTML=`
 <div class="shop"><div class="guest"></div></div>
 <header><div class="shiftClock"><span>第一夜</span><time>00:00</time></div><canvas width="480" height="92" aria-label="心電図"></canvas><button id="eye" aria-label="中国語表示の切り替え" aria-pressed="false"><svg viewBox="0 0 42 26" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M2 13Q21 -9 40 13Q21 35 2 13Z"/><circle cx="21" cy="13" r="6"/><circle cx="21" cy="13" r="2" fill="currentColor"/></svg></button></header>
 <div class="counter"><button id="takeBag">${productArt('レジ袋')}<small data-cn="購物袋">レジ袋</small></button></div>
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
  </div>
 </div>
 <svg class="wire"><path stroke="#090b0c" stroke-width="4" fill="none"/></svg>
 <div id="speech" hidden><span id="speaker"></span><span id="words"></span><button id="advanceSpeech" aria-label="会話を進める"><span id="arrow">▼</span></button></div>
 <section class="notebookOverlay" role="dialog" aria-labelledby="bookTitle" aria-modal="true">
  <div class="notebook">
   <div class="notebookBar"><h2 id="bookTitle" lang="ja">勤務ルール</h2><button id="closeBook" type="button" hidden>閉じる</button></div>
   <div class="notebookPage" id="rulesPage">
    <ul data-rule-page>
     <li>目のボタンを押すと中国語で表示され、もう一度押すと日本語に戻ります。</li>
     <li>スキャナーを商品までドラッグして読み取ります。</li>
     <li>カウンターの矢印で売り場を切り替えます。ホットスナックは袋を選んでから取り、温めた商品はレンジから取り出してください。</li>
    </ul>
    <ul data-rule-page hidden>
     <li>レシートが必要なときはカウンターへドラッグします。不要なときは、そのまま「次の方」を押します。</li>
     <li>チケットは申込用紙を読み取ってから発券し、印刷されたチケットをカウンターに渡します。</li>
    </ul>
   </div>
   <nav class="rulePages" aria-label="勤務ルールのページ">
    <button id="prevRule" type="button" aria-controls="rulesPage">← 前のページ</button>
    <span id="rulePageNumber" aria-live="polite"></span>
    <button id="nextRule" type="button" aria-controls="rulesPage">次のページ →</button>
   </nav>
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
 const pay=pair('お会計','結帳'),next=pair('次の方','下一位');
 let cn=false,clock=0,index=0,current,guests,guestErrors=[],phase='start',audio,keyboard=[],lineNow,advanceText,typing,letters=0;
 let turnover=0;
 const notebook=get('.notebookOverlay'),closeBook=get('#closeBook');
 const rulePages=notebook.querySelectorAll('[data-rule-page]'),prevRule=get('#prevRule'),nextRule=get('#nextRule');
 let rulePage=0;
 function showRulePage(index){
  rulePage=Math.max(0,Math.min(index,rulePages.length-1));
  rulePages.forEach((page,i)=>{page.hidden=i!==rulePage});
  get('#rulePageNumber').textContent=(rulePage+1)+' / '+rulePages.length;
  prevRule.disabled=rulePage===0;
  const lastPage=rulePage===rulePages.length-1;
  const canBegin=lastPage&&phase==='start';
  nextRule.textContent=canBegin?'勤務開始':'次のページ →';
  nextRule.classList.toggle('startShift',canBegin);
  nextRule.disabled=lastPage&&!canBegin;
 }
 prevRule.onclick=()=>showRulePage(rulePage-1);
 nextRule.onclick=()=>{
  if(rulePage<rulePages.length-1)showRulePage(rulePage+1);
  else if(phase==='start')begin();
 };
 let bookOpenedAt=0;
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
  if(!notebook.hidden||!lineNow)return;
  const speaker=get('#speaker');
  speaker.hidden=lineNow.staff;
  speaker.textContent=lineNow.staff?'':current.name;
  const words=get('#words');
  if(cn)words.textContent=lineNow.cn||lineNow.jp;
  else words.innerHTML=ruby(esc(lineNow.jp.slice(0,letters)));
 }
 function notebookMode(open){
  notebook.hidden=!open;
  root.classList.toggle('notebook-open',open);
  eye.inert=open;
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
  if(!notebook.hidden||!current||['start','preparing','arriving','leaving','over'].includes(phase)||activeMove||dragId!==null)return;
  bookOpenedAt=performance.now();
  clearInterval(heatingTimer);clearInterval(typing);
  showRulePage(0);notebookMode(true);closeBook.focus();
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
 };
 function language(on){
  cn=on;
  root.classList.toggle('readingMode',on);
  eye.setAttribute('aria-pressed',String(on));
  for(const el of root.querySelectorAll('[data-cn]')){
   el.dataset.jp??=el.textContent;
   el.textContent=on?el.dataset.cn:el.dataset.jp;
  }
  if(on&&lineNow){clearInterval(typing);letters=lineNow.jp.length}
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
  speech.hidden=!p||!notebook.hidden;get('#arrow').hidden=!go;letters=0;
  if(!p)return;
  if(p.voice&&p.voice.owner!=='player')Voices.say(p.voice);
  else if(p.parts)for(const voice of p.parts)Voices.say(voice);
  if(cn||calm||staff)letters=p.jp.length;
  else startTyping();
  display();
 }
 function startTyping(){
  typing=setInterval(()=>{letters++;display();if(letters>=lineNow.jp.length)clearInterval(typing)},38);
 }
 function advanceLine(){
  if(!lineNow)return;
  if(letters<lineNow.jp.length){letters=lineNow.jp.length;clearInterval(typing);display();return}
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
  const beatsPerMinute=65;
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
 function fault(type,question,selected,correct){
  guestErrors.push({time:format(clock),type,question,selected,correct});
 }
 let clerk=Voices.player();
 function fixed(){
  const scan=phase==='scan';
  const entries=[];
  if(scan&&ticketFormScanned())entries.push([pair('発券','出票'),current.ticketPrinted?null:issueTicket]);
  entries.push([pay,scan&&!ovenItem&&current.items.every(x=>x.read)?checkout:null,'pay']);
  if(!scan)entries.push([next,['receipt','done'].includes(phase)?finishGuest:null]);
  pad(entries);
  syncStock();
 }
 function stage(name,minutes){
  phase=name;tick(minutes);
  syncStock();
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
 function placeItem(x,arrivalIndex){
  const node=document.createElement(x.shelfProduct?'button':'div');
  if(x.shelfProduct){
   node.type='button';
   node.tabIndex=inStock()?0:-1;
  }
  node.className='goods'+(productImage(x.name)?.group==='itemL'?' large':'');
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
  if(x.name.endsWith('番')||x.heated){
   const tag=document.createElement('em'),text=x.heated?'♨':x.name;
   setText(tag,text,chinese(text));node.append(tag);
  }
  movable(node,()=>dragId===null&&phase==='scan',target=>{
   if(target===oven&&phase==='scan'&&!x.heated&&!ovenItem)heatItem(x);
  },x.shelfProduct?()=>returnToShelf(x):null);
 }
 function removeCounterItem(x){
  x.node.remove();
  current.items.splice(current.items.indexOf(x),1);
  if(x.name==='レジ袋')current.tookBag=false;
  fixed();
 }
 function returnToShelf(x){
  if(!inStock()||!x.node.isConnected)return;
  if(shelfView(x.shelfProduct.cabinet)!==stockView){
   const {jp,cn}=shelfNames[x.shelfProduct.cabinet];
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
 addEventListener('blur',home);addEventListener('resize',wire);
 const takeBag=get('#takeBag');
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
    <section class="stockShelf"><h3 data-cn="飲料・甜點">飲み物・デザート</h3><div class="rack" data-shelf="coldDrinks" data-cabinet="cold"></div></section>
   </div>
   <div id="stockFeedback" role="status" hidden></div>
  </section>
  <section class="tools" inert>
   <button id="notebookKey" type="button" aria-label="勤務ルール" aria-haspopup="dialog" aria-expanded="false"></button>
   <div class="wraps">
    <button data-wrap="小牛皮紙袋"><i class="sack"></i><span data-cn="紙袋">紙袋</span></button>
    <button data-wrap="透明塑膠袋"><i class="sack clearBag"></i><span data-cn="包子袋">中華まん用袋</span></button>
   </div>
   <button id="oven" class="appliance"><span id="window" class="applianceWindow"></span><span id="ovenText">電子レンジ</span></button>
  </section>`);
 const oven=get('#oven'),room=get('.stockRoom'),tools=get('.tools'),station=get('.station');
 const notebookKey=get('#notebookKey');notebookKey.onclick=openNotebook;
 oven.before(takeBag);
 const arrow=document.createElement('button');arrow.id='switchSide';arrow.textContent='→';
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
  arrow.textContent=on?'←':'→';arrow.setAttribute('aria-label',on?'レジに戻る':'売り場へ');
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
  const scan=phase==='scan';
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
  if(!inStock()||phase!=='scan'||activeMove||dragId!==null||current.items.length>=5)return;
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
  clearInterval(heatingTimer);ovenItem=null;selectWrap(null);
  oven.classList.remove('busy','ready');get('#window').replaceChildren();
  setText(get('#ovenText'),'電子レンジ','微波爐');
  showStockView('main');
  stock.clear();
  const rows={
   regular:['ポテトチップス','メロンパン','ベーグル','即席麺','ガム','絆創膏','カイロ','ノート','たばこ'],
   warm:['唐揚げ','竜田揚げ','コロッケ','フランク','肉まん','あんまん'],
   coldMeals:['弁当','パスタ','グラタン','おにぎり','サンドイッチ'],
   coldDrinks:['緑茶','飲料水','プリン','アイスキャンディー']
  };
  for(const rack of racks){
   const names=rows[rack.dataset.shelf];
   rack.replaceChildren();
   for(const name of names){
    const button=document.createElement('button');
    button.type='button';button.className='stockProduct';
    button.dataset.size=productImage(name)?.group||'item';
    button.innerHTML=productArt(name)+'<b></b>';
    setText(button.querySelector('b'),name,chinese(name));
    const product={name,price:Scripts.orderProducts.get(name),cabinet:rack.dataset.cabinet,button};
    stock.set(name,product);
    button.onclick=()=>takeShelfProduct(product);
    rack.append(button);
   }
  }
  for(const purchase of counterPurchases()){
   if(purchase.slot!=null)purchase.stocked=true;
   delete purchase.slot;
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
 function ticketFormScanned(){
  return current.kind==='ticket'&&current.items.some(x=>x.read&&isTicketForm(x));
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
  get('#paperKey').append(stub);
  movable(stub,()=>phase===deliveryPhase,target=>{
   if(target!==desk)return;
   stub.className='goods';desk.append(stub);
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
  const x=ovenItem;ovenItem=null;x.heated=true;x.node.hidden=false;
  const mark=document.createElement('em');mark.textContent='♨';x.node.append(mark);
  oven.classList.remove('ready');get('#window').replaceChildren();
  setText(get('#ovenText'),'電子レンジ','微波爐');
  fixed();
 }
 oven.onclick=e=>{if(!e.detail)retrieve()};
 oven.style.touchAction='none';
 movable(oven,()=>!!ovenItem&&oven.classList.contains('ready'),target=>{if(target===desk||target===oven)retrieve()});
 function bagName(name){return name==='透明塑膠袋'?'中華まん用袋':'紙袋'}
 function checkOrder(){
  const c=current;
  if(c.bag!==!!c.tookBag)fault(c.bag?'レジ袋の渡し忘れ':'レジ袋の渡し間違い',c.bagLine.jp,c.tookBag?'レジ袋を渡した':'レジ袋を取らなかった',c.bag?'レジ袋を取ってスキャンする':'レジ袋は不要');
  if(c.kind==='ticket'&&!c.gaveTicket){
   fault(c.ticketPrinted?'チケットの渡し忘れ':'未発券',c.prompt.jp,
    c.ticketPrinted?'印刷したチケットを渡さなかった':'発券しなかった','申込用紙を読み取り、発券したチケットを渡す');
  }
  const expected=new Map();
  for(const x of c.order){
   if(stock.has(x.name))expected.set(x.name,(expected.get(x.name)??0)+1);
   else if(!c.items.includes(x))fault('商品のスキャン漏れ',c.prompt.jp,x.name+'をスキャンしなかった','スキャンして会計する');
  }
  if(c.wanted)expected.set(c.wanted,(expected.get(c.wanted)??0)+1);
  for(const x of c.items.filter(x=>x.shelfProduct)){
   const count=expected.get(x.name)??0;
   if(count)expected.set(x.name,count-1);
   else fault('商品の間違い',c.prompt.jp,x.name,'注文された商品だけを取る');
   if(x.wrap){
    const correct=['肉まん','あんまん'].includes(x.name)?'透明塑膠袋':'小牛皮紙袋';
    if(x.wrap!==correct)fault('包装ミス',x.name+'にはどの袋を使いますか？',bagName(x.wrap),bagName(correct));
   }
  }
  for(const [name,count] of expected){
   if(count)fault('商品の渡し忘れ',c.prompt.jp,name+'が'+count+'点足りない',name+'を取る');
  }
  const heated=c.items.filter(x=>x.heated).map(x=>x.name);
  const wanted=c.heatName?[c.heatName]:[];
  if(heated.join()!==wanted.join())fault('温めミス',c.prompt.jp,heated.join('、')||'温めない',wanted.join('、')||'温めない');
 }
 function checkout(){
  if(phase!=='scan'||activeMove||ovenItem||!current.items.every(x=>x.read))return;
  home();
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
  const sales=current.items.filter(x=>!isTicketForm(x)).reduce((a,x)=>a+x.price,0);
  const bill=sum===current.bill.sum?current.bill:Scripts.makeBill(sum);
  ask(bill.total,bill.answers,0,()=>{setTurnover(turnover+sales);receipt()},'お釣りの間違い',true);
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
   fault(gaveReceipt?'レシートの渡し間違い':'レシートの渡し忘れ',current.receiptLine.jp,
    gaveReceipt?'カウンターに置く':'渡さずに次のお客様へ',current.receipt?'カウンターに置く':'渡さずに次のお客様へ');
  }
  sendOffGuest();
 }
 function sendOffGuest(){
  message(null);
  const record=memory(current.person.id);
  record.streak=guestErrors.length?0:record.streak+1;persistStory();
  stage('leaving',59);pad([]);
  leaveGuest();
 }
 async function leaveGuest(){
  const actor=get('.guest');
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
  await walkGuest(actor,true);
  if(guestErrors.length)return settle();
  if(++index===guests.length)return settle();
  Voices.say(current.calls[1],true);arrive();
 }
 function beginScan(){
  stage('scan',20);message(null);fixed();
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
 const query=new URLSearchParams(location.search);
 const firstGuest=Voices.local?query.get('firstGuest'):null;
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
 function meetGuest(){
  const p=current.person,record=memory(p.id),story=p.story;
  record.meet++;record.lastDay=storyState.day;persistStory();
  if(!story?.scenes?.length)return takeOrder();
  const scenes=story.scenes;
  const targets=new Set(scenes.flatMap(s=>(s.answers||[]).map(a=>a.next)).filter(Boolean));
  const eligible=scene=>{
   const {meet,streak,hour}=Scripts.storyConditions(scene);
   return (meet==null||record.meet>=meet)&&
    (streak==null||record.streak>=streak)&&
    (hour==null||Math.floor(clock/60)===hour);
  };
  const canPlay=s=>s.jp&&!record.done.includes(s.id);
  const pending=scenes.find(s=>s.id===record.next&&canPlay(s));
  if(!pending)record.next='';
  const testScene=record===testStory&&scenes.find(s=>s.id===query.get('firstScene')&&canPlay(s));
  const scene=testScene||scenes.find(s=>canPlay(s)&&(pending?s===pending:!targets.has(s.id))&&eligible(s));
  if(!scene)return takeOrder();
  stage('story',0);
  const guest=current;
  function storyLine(jp,cn=jp){
   const prompt=pair(jp,cn);
   prompt.voice={...Voices.normalize(p.voice),owner:'guest:'+p.id,text:jp};
   return prompt;
  }
  function playScene(currentScene,incomingProduct){
   const products=Scripts.sceneProducts(currentScene).flatMap(({name,qty})=>Array.from({length:qty},()=>({name})));
   if(Scripts.storyProducts.has(incomingProduct))products.push({name:incomingProduct});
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
   const prompt=storyLine(currentScene.jp,currentScene.cn||currentScene.jp);
   const answers=offer?Scripts.saleAnswers(currentScene.answers):
    Scripts.storyAnswers(currentScene.answers).filter(a=>a.jp?.trim());
   message(prompt);
   pad(answers.map(a=>[pair(a.jp,a.cn||a.jp),()=>finish(a),'choice']));
  }
  playScene(scene);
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
  guestErrors=[];
  try{localStorage.setItem(current.historyKey,current.scriptId)}catch{}
  selectWrap(null);stage('arriving',0);home();
  desk.querySelectorAll('.goods:not(.pendingStock)').forEach(node=>node.remove());
  const actor=get('.guest');
  current.voiceOwner=current.prompt.voice.owner;MK.show(current,actor);
  await walkGuest(actor,false);
  stage('reply',0);
  meetGuest();
 }
 function takeOrder(){
  stage('reply',0);
  const c=current;
  c.heatName=c.kind==='heat'?c.order[0]?.name:null;
  c.order.filter(x=>!stock.has(x.name)).forEach((x,i)=>addItem(x,i));
  const prompt=pair(c.prompt.jp+'\n'+c.bagLine.jp,c.prompt.cn+'\n'+c.bagLine.cn);
  prompt.parts=[c.prompt.voice,c.bagLine.voice];
  ask(prompt,c.replies,c.right,beginScan);
 }
 function settle(){
  const failed=guestErrors.length>0;
  const served=index;
  stage('over',failed?clock%60:0);message(null);language(false);
  clearInterval(heatingTimer);activeMove?.();home();pad([]);Voices.stop();
  get('#paperKey .stub')?.remove();
  overlay.classList.add('nightResult');
  overlay.classList.toggle('failed',failed);
  overlay.hidden=false;
  overlay.innerHTML=`<h2 class="verdict">${failed?'生存失敗':'生存'}</h2><div class="paper">
   <p>ミスなく接客できた人数<b>${served}／${guests.length}人</b></p>
   <p>ミスの件数<b>${guestErrors.length}件</b></p>
   <p>生き延びた時刻<b>${format(clock)}</b></p>
   ${failed?'':'<button id="nextNight">次の夜へ</button>'}
   <button id="againNight">今夜をやり直す</button>
   ${failed?'<button id="history" aria-expanded="false" aria-controls="records">ミスの詳細</button><div id="records" hidden></div>':''}</div>`;
  if(failed){
   const records=get('#records');
   for(const error of guestErrors){
    const details=document.createElement('details'),title=document.createElement('summary'),info=document.createElement('article');
    title.textContent=error.time+'　'+error.type;
    info.textContent='問題　'+error.question+'\nあなたの回答　'+error.selected+'\n正解　'+error.correct;
    details.append(title,info);records.append(details);
   }
   get('#history').onclick=e=>{
    records.hidden=!records.hidden;
    e.currentTarget.setAttribute('aria-expanded',String(!records.hidden));
   };
  }else{
   get('#nextNight').onclick=()=>{storyState.day++;persistStory();begin()};
  }
  get('#againNight').onclick=begin;
 }
 async function begin(){
  if(phase==='preparing')return;
  phase='preparing';
  setTurnover(0);
  overlay.classList.remove('nightResult','failed');
  Voices.stop();

  const Audio=window.AudioContext||window.webkitAudioContext;
  if(Audio){audio??=new Audio();audio.resume()}
  index=0;
  let cast;
  try{cast=await CharacterLibrary.active()}catch(e){CharacterLibrary.fail(e);return}
  const nightName=storyState.day===1?'第一夜':'第 '+storyState.day+' 夜';
  get('header span').textContent=nightName;
  clerk=Voices.player();
  guests=[];
  Voices.clear();
  try{
   const roster=cast.map(person=>({person,options:(person.scripts||[]).filter(s=>
    s.lines?.slice(0,3).filter(x=>x?.text).length===3)})).filter(entry=>entry.options.length);
   if(!roster.length)throw Error('登場するお客様を1人以上選び、セリフを3つ保存してください。音声は任意です。');
   const last=new Map();
   const guestsPerNight=6;
   while(guests.length<guestsPerNight){
    const order=shuf(roster);
    if(!guests.length&&firstGuest){
     const first=order.findIndex(({person})=>person.id===firstGuest);
     if(first>0)order.unshift(...order.splice(first,1));
    }
    for(const {person,options} of order){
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
  setupStock();overlay.hidden=true;closeBook.hidden=false;
  notebookMode(false);arrive();
 }
 showRulePage(0);notebookMode(true);wire();
}
