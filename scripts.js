const CIGARETTE=['たばこ',580];
const ITEM=[['ポテトチップス',160],['ベーグル',180],['メロンパン',150],['チョコレート',150],['ノート',180],CIGARETTE,['絆創膏',220]];
const ITEM_COLD=[['おにぎり',140],['プリン',180],['アイスキャンディー',120]];
const DRINKS=[['緑茶',150],['飲料水',100]];
const POOL=[...ITEM.filter(product=>product!==CIGARETTE),...ITEM_COLD,...DRINKS];
const HEAT=[['弁当',498],['パスタ',430],['グラタン',398]];
const HOT=[['天ぷら',180,'天婦羅','てんぷら'],['唐揚げ',220,'炸雞','からあげ'],['アメリカンドッグ',180,'炸熱狗','アメリカンドッグ'],
 ['焼き鳥',180,'醬烤雞肉串','やきとり'],['コロッケ',120,'可樂餅','コロッケ'],['肉まん',150,'肉包','にくまん'],['あんまん',150,'紅豆包','あんまん']];
const TICK=[['コンサート',1500],['映画',1800]];

const rnd=a=>a[Math.floor(Math.random()*a.length)],shuf=a=>{const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b};
const words=new Map([...HOT.map(([jp,,cn])=>[jp,cn]),...Object.entries({
 'おにぎり':'飯糰','緑茶':'綠茶','サンドイッチ':'三明治','ガム':'口香糖','プリン':'布丁','即席麺':'泡麵','飲料水':'飲用水','弁当':'便當','パスタ':'義大利麵','グラタン':'焗烤飯','申込用紙':'申請單','コンサート':'演唱會','映画':'電影','レジ袋':'購物袋','レシート':'收據','チケット':'票券','番':'號',
 'クーポンの確認':'確認折價券','品切れの対応':'缺貨處理','店長の指示｜最初にすること':'店長指示｜第一步','店長の指示｜次にすること':'店長指示｜下一步','支払いエラー':'付款失敗','返品対応':'退貨處理','返金の手続き':'退款手續',
 '絆創膏':'OK 繃','カイロ':'暖暖包','ノート':'筆記本','ポテトチップス':'洋芋片','メロンパン':'菠蘿包','ベーグル':'貝果','アイスキャンディー':'冰棒',
 'チョコレート':'巧克力','たばこ':'香菸','払込票':'繳費單'
})]);
function chinese(text){
 for(const [jp,cn] of words)text=text.replaceAll(jp,cn);
 return text;
}


const Scripts=(()=>{
 const storyAcknowledgements=[
  {jp:'はい。',cn:'好的。'},
  {jp:'わかりました。',cn:'我知道了。'},
  {jp:'承知しました。',cn:'明白了。'},
  {jp:'かしこまりました。',cn:'好的，我明白了。'},
  {jp:'そうなんですね。',cn:'這樣子啊。'},
  {jp:'何でもありません。',cn:'沒什麼。'},
  {jp:'ほかに何かございますか？',cn:'你還需要什麼呢？'},
  {jp:'いらっしゃいませ。',cn:'歡迎光臨。'}
 ];
 const defaultStoryAnswer=()=>({...storyAcknowledgements[0],next:'',defaultReply:true});
 function storyAnswers(answers=[]){
  answers=answers.filter(answer=>!answer.saleChoice);
  const defaultIndex=answers.findIndex(answer=>answer.defaultReply||answer.jp?.trim()==='はい。');
  const saved=answers[defaultIndex];
  const chosen=storyAcknowledgements.find(reply=>reply.jp===saved?.acknowledgement);
  const reply=chosen||storyAcknowledgements[0];
  const fixed={...defaultStoryAnswer(),...saved,...reply,defaultReply:true};
  if(!chosen||chosen===storyAcknowledgements[0])delete fixed.acknowledgement;
  const other=answers.filter((answer,index)=>index!==defaultIndex&&
   (!answer.defaultReply||answer.next||answer.buy||answer.addProduct));
  return [fixed,...other];
 }
 function saleAnswers(answers=[]){
  const buy=answers.find(answer=>answer.saleChoice==='buy'||answer.buy||answer.jp?.trim()==='買います。');
  const decline=answers.find(answer=>answer.saleChoice==='decline'||['買いません。','やめておきます。'].includes(answer.jp?.trim()));
  return [
   {jp:'買います。',cn:'我買。',buy:true,saleChoice:'buy',next:buy?.next||''},
   {jp:'買いません。',cn:'我不買。',saleChoice:'decline',next:decline?.next||''}
  ];
 }
 function storyConditions(scene){
  if(scene.conditions)return scene.conditions;
  const conditions={};
  for(const rule of scene.rules||[]){
   const value=Number(rule.value);
   if(rule.value===''||!Number.isFinite(value))continue;
   if(rule.type==='hour'&&rule.op==='=')conditions.hour=value;
   if(['meet','streak'].includes(rule.type)&&['>','>=','='].includes(rule.op)){
    const minimum=rule.op==='>'?Math.floor(value)+1:Math.ceil(value);
    conditions[rule.type]=Math.max(conditions[rule.type]??0,minimum);
   }
  }
  return conditions;
 }
 const drinks=new Set(DRINKS.map(([name])=>name));
 const storyProductGroups=new Map([
  ['一般商品',ITEM.filter(product=>product!==CIGARETTE)],
  ['冷藏商品',ITEM_COLD],
  ['飲料',DRINKS],
  ['冷藏便當與餐點',HEAT],
  ['熱食櫃',HOT.map(([name,price])=>[name,price])]
 ]);
 const storyProducts=new Map([...storyProductGroups.values()].flat());
 const orderProductGroups=new Map(storyProductGroups);
 orderProductGroups.set('一般商品',ITEM);
 const orderProducts=new Map([...storyProducts,CIGARETTE]);
 const heatableProducts=new Set([...HEAT,...HOT].map(([name])=>name));
 const legacyProducts=new Map([
  ['ガム','チョコレート'],['カイロ','絆創膏'],['サンドイッチ','メロンパン'],['即席麺','ベーグル'],
  ['竜田揚げ','唐揚げ'],['フランク','アメリカンドッグ'],['串焼き','焼き鳥']
 ]);
 const productName=name=>legacyProducts.get(name)??name;
 const orderWordings=[items=>items+'お願いします。',items=>items+'ください。',items=>'すみません、'+items+'いただけますか？'];
 function orderHeatItems(script){
  const order=script.order||[];
  if(script.kind==='heat'&&order[0])return [order[0]];
  return order.filter(item=>item.heat);
 }
 function orderLines(order,wording=0){
  const counts=new Map(),warm=new Map();
  for(const {name,heat} of order){
   counts.set(name,(counts.get(name)||0)+1);
   if(heat)warm.set(name,(warm.get(name)||0)+1);
  }
  const jp=[...counts].map(([name,quantity])=>name+'を'+quantity+(drinks.has(name)?'本':'つ'));
  const cn=[...counts].map(([name,quantity])=>quantity+(drinks.has(name)?'瓶':'份')+chinese(name));
  const prompt={jp:(orderWordings[wording]||orderWordings[0])(jp.join('、')),cn:'請給我'+cn.join('、')+'。'};
  if(warm.size){
   prompt.jp+=[...warm].map(([name,quantity])=>name+'を'+quantity+'つ').join('、')+'温めてください。';
   prompt.cn+='請加熱'+[...warm].map(([name,quantity])=>quantity+'份'+chinese(name)).join('、')+'。';
  }
  return prompt;
 }
 function setOrder(script,selection){
  script.order=selection.flatMap(({name,quantity,heat})=>
   Array.from({length:quantity},()=>({
    name,price:orderProducts.get(name),...(heat&&heatableProducts.has(name)?{heat:true}:{})
   })));
  script.kind='simple';
  script.wanted='';
  script.customOrder=true;
  script.sum=script.order.reduce((total,item)=>total+item.price,script.bag?3:0);
  if(!script.manualOrderLine||!script.lines?.[0]){
   (script.lines??=[])[0]={text:orderLines(script.order,script.orderWording).jp,player:false};
  }
  script.ready=false;
 }
 function sceneProducts(scene){
  const products=Array.isArray(scene.products)?scene.products:
   [{name:scene.addProduct}];
  return products.filter(Boolean).map(product=>{
   const name=product.name==='からあげ'?'唐揚げ':productName(product.name);
   const qty=Number(product.qty);
   return {name,qty:Number.isInteger(qty)&&qty>0?Math.min(qty,9):1};
  }).filter(({name})=>storyProducts.has(name));
 }
 const pair=(jp,cn)=>({jp,cn});
 const voiced=(original,voice)=>({...original,jp:voice.text,voice});
 function normalizeOrder(script){
  const numberedCigarette=script.kind==='cig'&&script.wanted!==CIGARETTE[0];
  const wanted=numberedCigarette?CIGARETTE[0]:productName(script.wanted);
  const replacements=new Map();
  const order=(script.order||[]).map(item=>{
   const name=productName(item.name);
   if(name===item.name)return item;
   replacements.set(item.name,name);
   return {...item,name,price:orderProducts.get(name)};
  });
  if(!numberedCigarette&&wanted===script.wanted&&!replacements.size)return script;
  if(wanted!==script.wanted)replacements.set(script.wanted,wanted);
  const lines=(script.lines||[]).slice();
  if(lines[0]){
   let text=lines[0].text||'';
   if(numberedCigarette)text='たばこを一つください。';
   else{
    for(const [oldName,name] of replacements)text=text.replaceAll(oldName,name);
    if(replacements.has('竜田揚げ'))text=text.replaceAll('たつたあげ','からあげ');
   }
   lines[0]={...lines[0],text};
  }
  const sum=order.reduce((total,item)=>total+item.price,(orderProducts.get(wanted)||0)+(script.bag?3:0));
  return {...script,order,wanted,sum,lines,ready:false};
 }
 function kana(n){
  if(n===0)return 'れいえん';
  const digit=['','いち','に','さん','よん','ご','ろく','なな','はち','きゅう'];
  const h=Math.floor(n/100)%10,t=Math.floor(n/10)%10;
  return (n>=1000?'せん':'')+(['','ひゃく','にひゃく','さんびゃく','よんひゃく','ごひゃく','ろっぴゃく','ななひゃく','はっぴゃく','きゅうひゃく'][h])+(t?(t===1?'':digit[t])+'じゅう':'')+digit[n%10]+'えん';
 }
 function makeBill(sum){
  const cash=Math.max(1000,Math.ceil((sum+1)/1000)*1000),due=cash-sum;
  const total=pair('お釣りは '+due+' 円です。','找零 '+due+' 日圓。');
  const answers=[due,due+10,due>=100?due-100:due+100].map(n=>{
   const amount=kana(n);
   return {...pair(amount,amount),value:n};
  });
  return {sum,total,answers};
 }
 const names={simple:'一般結帳',hot:'熱食',cig:'香菸',ticket:'票券',bill:'繳費',heat:'加熱',cold:'不加熱'};
 function random(previous,kind=rnd(Object.keys(names).filter(k=>k!==previous?.kind))){
  const order=[],add=([name,price])=>order.push({name,price});
  let wanted='',extra=0;
  if(kind==='simple')shuf(POOL).slice(0,3).forEach(add);
  if(kind==='heat'||kind==='cold'){add(rnd(HEAT));add(rnd(POOL))}
  if(kind==='ticket'){const [title,price]=rnd(TICK);add(['申込用紙\n'+title,price])}
  if(kind==='bill')add(['払込票',rnd([1240,2360,3470])]);
  if(kind==='hot')[wanted,extra]=rnd(HOT);
  if(kind==='cig')[wanted,extra]=CIGARETTE;
  const bag=kind!=='bill'&&Math.random()<.5,receipt=kind==='bill'||Math.random()<.5;
  return {id:crypto.randomUUID(),kind,order,bag,receipt,wanted,sum:order.reduce((n,x)=>n+x.price,extra+(bag?3:0)),lines:[]};
 }
 function guestVariables(s){
  return {商品:s.wanted||s.order[0]?.name,票種:s.order[0]?.name.split('\n')[1]};
 }
 function bagRequested(script){
  if(script.kind==='bill')return false;
  const text=(script.lines?.[1]?.text??'').normalize('NFKC').replace(/[\s、。,.!?]/g,'');
  if(/^(?:すみません)?(?:レジ)?袋[はがもを]?(?:大丈夫です|結構です|不要です|いりません|要りません|なしでお願いします)$/.test(text)||
     /^(?:エコバッグ|袋)があるので(?:袋は)?(?:不要です|大丈夫です)$/.test(text)||
     ['そのままで大丈夫です','シールだけで大丈夫です'].includes(text))return false;
  if(/^(?:すみません)?(?:レジ)?袋[はがもを]?(?:一枚|1枚)?(?:ください|お願いします|もらえますか|いただけますか)$/.test(text)||
     /^(?:レジ)?袋(?:に入れて|もつけて|を分けて)(?:ください|もらえますか|いただけますか)$/.test(text))return true;
  return !!script.bag;
 }
 function receiptRequested(script){
  const text=(script.lines?.[2]?.text??'').normalize('NFKC').replace(/[\s、。,.!?]/g,'');
  if(/^(?:すみません)?(?:レシート|領収書)[はがもを]?(?:不要です|いりません|要りません|結構です|大丈夫です|なくても大丈夫です|なしでお願いします)$/.test(text))return false;
  if(/^(?:すみません)?(?:レシート|領収書)[はがもを]?(?:ください|お願いします|もらえますか|いただけますか|もらってもいいですか|いただいてもいいですか)$/.test(text))return true;
  return !!script.receipt;
 }
 function setRequirements(script,bag,receipt){
  if(bag!==!!script.bag&&Number.isFinite(script.sum))script.sum+=bag?3:-3;
  script.bag=bag;
  script.receipt=receipt;
 }
 function syncRequirements(script){
  setRequirements(script,bagRequested(script),receiptRequested(script));
 }
 function requirementLine(index,wanted){
  const kind=index===1?'bag':'receipt';
  return Voices.sets.guest.find(([id])=>id===kind+(wanted?'Yes':'No'))[2];
 }
 function reuseRequirements(script,previous){
  const similar=previous.findLast(other=>other.kind===script.kind);
  const bag=bagRequested(similar||script),receipt=receiptRequested(similar||script);
  setRequirements(script,bag,receipt);
  for(const [index,requested,wanted] of [[1,bagRequested,bag],[2,receiptRequested,receipt]]){
   const source=similar?.lines?.[index]?.text?.trim()?similar:
    previous.findLast(other=>requested(other)===wanted&&other.lines?.[index]?.text?.trim()&&
     (index!==1||other.kind!=='bill'||script.kind==='bill'));
   const text=source?.lines[index].text.trim()||(similar?requirementLine(index,wanted):'');
   if(text)(script.lines??=[])[index]={text,player:false};
  }
 }
 function lineChoices(script,index,person,bank){
  if(index===0&&(script.customOrder||script.kind==='simple')&&script.order.length){
   return orderWordings.map((_,wording)=>({text:orderLines(script.order,wording).jp,wording}));
  }
  const ids=[script.kind,bagRequested(script)?'bagYes':'bagNo',receiptRequested(script)?'receiptYes':'receiptNo'];
  const category=Voices.sets.guest.find(row=>row[0]===ids[index])?.[1];
  const vars=guestVariables(script);
  const choices=(bank[category]||[]).filter(text=>!text.includes('はまだありますか'));
  const lines=choices.map(template=>{
   const text=template.replace(/\{([^}]+)\}/g,(_,key)=>vars[key]??'');
   if(index!==0)return text;
   const selected={...script,lines:[{text},...(script.lines||[]).slice(1)]};
   return bind(selected,person).prompt.jp;
  });
  return [...new Set(lines)].map(text=>({text}));
 }
 function bind(s,person,clerk=Voices.player(),bank=null){
  s=normalizeOrder(s);
  const {kind,wanted}=s;
  const bag=bagRequested(s);
  const receipt=receiptRequested(s);
  const sum=s.sum+(bag===!!s.bag?0:bag?3:-3);
  const guest={...Voices.normalize(person.voice),owner:'guest:'+person.id};
  const vars=guestVariables(s);
  function guestLine(id,cn){
   const voice=Voices.line(guest,'guest',id,vars);
   if(bank){
    const [,category,template]=Voices.sets.guest.find(row=>row[0]===id);
    const choices=bank[category];
    const required=template.match(/\{[^}]+\}/g)||[];
    if(!Array.isArray(choices)||!choices.length||choices.some(t=>typeof t!=='string'||!t.trim()||!required.every(k=>t.includes(k))))
     throw Error('請確認 dialogues.json 的「'+category+'」有台詞，並保留變數 '+required.join(' '));
    const pool=choices.map(t=>t.trim().replace(/\{([^}]+)\}/g,(_,key)=>vars[key]??''));
    const alternatives=pool.filter(t=>t!==bank.excludeText);
    voice.text=rnd(alternatives.length?alternatives:pool);
   }
   return voiced(pair('',cn),voice);
  }
  const requests={simple:'就這些，請幫我結帳。',hot:'請給我一份'+chinese(wanted)+'。',cig:'請給我一包香菸。',ticket:'請幫我印'+chinese(vars.票種||'')+'票。',bill:'麻煩幫我繳這張帳單。',heat:'請只加熱'+chinese(vars.商品||'')+'。',cold:chinese(vars.商品||'')+'不用加熱。'};
  const answers={ok:'好的，知道了。',ticket:'為您發券。',bill:'為您辦理繳費。',bag:'只需要袋子吧。',receipt:'只需要收據吧。',heat:'為您加熱。',cold:'直接交給您。',change:'這是找零。'};
  const options={simple:['ok','ticket','change'],ticket:['ticket','heat','receipt'],bill:['bill','ticket','heat'],heat:['heat','cold','ticket'],cold:['heat','cold','ticket']};
  const heatNames=orderHeatItems(s).map(item=>item.name);
  const replyKind=s.customOrder&&heatNames.length?'heat':kind;
  const c={kind,replyKind,wanted,bag,receipt,heatNames,look:person.look,name:person.name,order:structuredClone(s.order),items:[],right:replyKind==='cold'?1:0,
   prompt:guestLine(kind,requests[kind]),bagLine:guestLine(bag?'bagYes':'bagNo',bag?'也請給我一個袋子。':'不用袋子。'),
   receiptLine:guestLine(receipt?'receiptYes':'receiptNo',receipt?'也請給我收據。':'不用收據。'),
   replies:(options[replyKind]||['ok','ticket','bag']).map(id=>voiced(pair('',answers[id]),Voices.line(clerk,'player',id))),
   bill:makeBill(sum),calls:['welcome','next'].map(id=>Voices.line(clerk,'player',id))};
  const all=audio(c);
  for(let i=0;i<3;i++){
   const saved=s.lines[i];
   if(saved&&saved.text!==all[i].text){
    all[i].text=saved.text;
    const row=[c.prompt,c.bagLine,c.receiptLine][i];
    if(row)row.jp=saved.text;
   }
  }
  if((s.customOrder||s.manualOrderLine&&kind==='simple')&&s.order.length){
   const wording=orderLines(s.order,s.orderWording);
   c.prompt.cn=wording.cn;
   if(!s.manualOrderLine||!s.lines?.[0]?.text?.trim()){
    c.prompt.jp=wording.jp;
    c.prompt.voice.text=wording.jp;
   }
  }else if(!s.manualOrderLine&&kind!=='ticket'&&kind!=='bill'){
   const requested=[...s.order.map(item=>item.name),wanted].filter(Boolean);
   const missing=requested.filter(name=>!c.prompt.jp.includes(name));
   if(missing.length){
    const items=missing.join('と');
    const completeOrder=missing.length===requested.length;
    if(kind==='simple'&&completeOrder)c.prompt.jp=items+'をお願いします。';
    else c.prompt.jp+=items+(completeOrder?'をお願いします。':'もお願いします。');
    c.prompt.voice.text=c.prompt.jp;
   }
   const missingCn=requested.map(chinese).filter(name=>!c.prompt.cn.includes(name));
   if(missingCn.length){
    const request='請給我'+missingCn.join('和')+'。';
    c.prompt.cn=kind==='simple'?request:c.prompt.cn+request;
   }
  }
  return c;
 }
 function audio(c){return [c.prompt,c.bagLine,c.receiptLine].map(p=>p.voice).concat(c.calls)}
 function complete(s){return s.ready&&s.lines?.length>=3&&s.lines.slice(0,3).every(x=>x?.text)}
 function fill(s,person,bank=null){
  const lines=audio(bind(s,person,Voices.player(),bank));
  s.lines=lines.map(v=>({text:v.text,player:v.owner==='player'}));
  syncRequirements(s);
  s.ready=false;
  return lines.slice(0,3);
 }
 function playerLines(player){
  const clerk={...player,owner:'player'};
  return Voices.calls.map(([id])=>Voices.line(clerk,'player',id));
 }
 return {playerLines,random,bind,audio,complete,fill,normalizeOrder,productName,kana,makeBill,names,storyProducts,storyProductGroups,storyConditions,sceneProducts,orderProductGroups,orderProducts,heatableProducts,orderHeatItems,setOrder,bagRequested,receiptRequested,syncRequirements,requirementLine,reuseRequirements,defaultStoryAnswer,storyAnswers,storyAcknowledgements,saleAnswers,lineChoices};
})();
