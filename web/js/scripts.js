let CIGARETTE,ITEM,ITEM_COLD,DRINKS,POOL,HEAT,HOT,TICK,Scripts;
const convenienceStorePath='themes/convenience-store/';
const productsById=new Map(),productsByName=new Map();
const productId=id=>typeof id==='string'&&/^[1-9][0-9]*$/.test(id)?Number(id):id;
const productImageGroups={regular:'item',cold:'itemCold',drink:'bottel',heat:'itemL',hot:'itemHot',ticket:'itemL',bill:'itemL'};
let itemsLoading;
function loadItems(){
 return itemsLoading??=(location.protocol==='file:'?chooseItemsFile():
  fetch(convenienceStorePath+'data/items.json',{cache:'no-store'}).then(response=>{
   if(!response.ok)throw Error('無法載入商品表 items.json。');
   return response.json();
  }).then(configureItems).catch(()=>chooseItemsFile('網站未能載入商品表。請選取專案裡的 items.json 繼續。')));
}
function chooseItemsFile(message=''){
 return new Promise(resolve=>{
  const dialog=document.createElement('dialog'),label=document.createElement('label');
  const input=document.createElement('input'),status=document.createElement('p');
  input.type='file';input.accept='.json,application/json';
  status.setAttribute('role','status');status.textContent=message;
  label.append('選取商品表 items.json',document.createElement('br'),input);
  dialog.append(label,status);
  dialog.addEventListener('cancel',event=>event.preventDefault());
  input.onchange=async()=>{
   const file=input.files[0];
   if(!file)return;
   input.disabled=true;
   try{
    configureItems(JSON.parse(await file.text()));
    dialog.close();dialog.remove();resolve();
   }catch(error){status.textContent=error.message}
   finally{input.value='';input.disabled=false}
  };
  document.body.append(dialog);dialog.showModal();
 });
}
function configureItems(data){
 const entries=Object.entries(data||{});
 if(!entries.length||entries.some(([id,product])=>!Number.isSafeInteger(Number(id))||
   String(Number(id))!==id||Number(id)<=0||!product||typeof product.name!=='string'||!product.name||
   typeof product.CH!=='string'||!product.CH||!Number.isSafeInteger(product.price)||product.price<0||
   !Object.hasOwn(productImageGroups,product.category)||typeof product.image!=='string'||!product.image)||
   new Set(entries.map(([,product])=>product.name)).size!==entries.length)
  throw Error('items.json 包含無效的商品資料。');
 const products=entries.map(([id,product])=>({...product,id:Number(id)}));
 if(!Object.keys(productImageGroups).every(category=>products.some(product=>product.category===category))||
   !products.some(product=>product.name==='たばこ'&&product.category==='regular'))
  throw Error('items.json 缺少遊戲所需的商品分類或香菸。');
 for(const product of products){
  productsById.set(product.id,product);
  productsByName.set(product.name,product);
  words.set(product.name,product.CH);
 }
 const group=category=>products.filter(product=>product.category===category);
 const pairs=category=>group(category).map(({name,price})=>[name,price]);
 ITEM=pairs('regular');
 CIGARETTE=ITEM.find(([name])=>name==='たばこ');
 ITEM_COLD=pairs('cold');
 DRINKS=pairs('drink');
 POOL=[...ITEM.filter(product=>product!==CIGARETTE),...ITEM_COLD,...DRINKS];
 HEAT=pairs('heat');
 HOT=group('hot').map(({name,price,CH,reading})=>[name,price,CH,reading??name]);
 TICK=group('ticket').map(({name,price})=>[name.split('\n')[1],price]);
 Scripts=createScripts();
}

const rnd=a=>a[Math.floor(Math.random()*a.length)],shuf=a=>{const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b};
const words=new Map(Object.entries({
 'サンドイッチ':'三明治','ガム':'口香糖','即席麺':'泡麵','申込用紙':'申請單','コンサート':'演唱會','映画':'電影','レジ袋':'購物袋','レシート':'收據','チケット':'票券','番':'號',
 'クーポンの確認':'確認折價券','品切れの対応':'缺貨處理','店長の指示｜最初にすること':'店長指示｜第一步','店長の指示｜次にすること':'店長指示｜下一步','支払いエラー':'付款失敗','返品対応':'退貨處理','返金の手続き':'退款手續',
 'カイロ':'暖暖包'
}));
function chinese(text){
 const product=productsByName.get(text);
 if(product)return product.CH;
 for(const [jp,cn] of words)text=text.replaceAll(jp,cn);
 return text;
}


function createScripts(){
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
 const checkoutReplyKind=script=>script.customOrder&&orderHeatItems(script).length?'heat':script.kind;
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
 const isGuestLine=line=>line&&!line.type&&line.player!==true;
 const guestLines=script=>(script.lines||[]).filter(isGuestLine);
 function setGuestLine(script,index,text){
  const lines=script.lines??=[];
  const guests=guestLines(script),existing=guests[index];
  if(existing)lines[lines.indexOf(existing)]={...existing,text};
  else{
   for(let i=guests.length;i<index;i++)lines.push({text:''});
   lines.push({text});
  }
 }
 function inferredQuestions(questionType,lines){
  if(!questionType||questionType==='checkout')return [];
  return lines.flatMap((line,index)=>typeof line?.qns==='string'&&typeof lines[index+1]?.ans==='string'?[index]:[]);
 }
 function readDialogueArrays({qns,qnsCn=[],red=[],ans=[],ansCn=[],correct}){
  for(const [field,values] of Object.entries({qns,qnsCn,red,ans,ansCn})){
   if(!Array.isArray(values)||values.some(value=>typeof value!=='string'))
    throw Error('劇本的 '+field+' 必須是文字陣列。');
  }
  if(qnsCn.length>qns.length||red.length>qns.length||ansCn.length>ans.length)
   throw Error('劇本的翻譯或紅字數量超過對應的台詞。');
  if(ans.length&&(!Number.isInteger(correct)||correct<1||correct>ans.length))
   throw Error('劇本的 correct 必須是答案陣列中從 1 開始的位置。');
  const prompts=qns.map((text,index)=>({text,
   ...(qnsCn[index]?{cn:qnsCn[index]}:{}),
   ...(red[index]||index===0&&red.length?{red:red[index]}:{})}));
  const replies=ans.map((text,index)=>({type:'ans',text,
   ...(ansCn[index]?{cn:ansCn[index]}:{}),correct:index+1===correct}));
  prompts.splice(2,0,...replies);
  return prompts;
 }
 function normalizeLines(script){
  const {id,kind,questionType='checkout',questions,lines=[],qns,qnsCn,red,ans,ansCn,correct,...rest}=script;
  if(Array.isArray(qns))return {id,kind,questionType:questionType??'checkout',...rest,
   lines:readDialogueArrays({qns,qnsCn,red,ans,ansCn,correct})};
  const questionIndexes=new Set(Array.isArray(questions)?questions:inferredQuestions(questionType,lines));
  const dialogue=lines.flatMap((line,index)=>{
   if(!line||!line.type&&line.player===true)return [];
   const {player,type,text,qns,ans,correct,red,...details}=line;
   const lineType=typeof ans==='string'?'ans':typeof qns==='string'&&questionIndexes.has(index)?'que':type;
   return [{...details,text:ans??qns??text,
    ...(lineType?{type:lineType}:{}),
    ...(lineType==='ans'&&typeof correct==='boolean'?{correct}:{}),
    ...(lineType!=='ans'&&typeof red==='string'?{red}:{}),
    ...(lineType==='que'&&correct===false?{impostor:true}:{})}];
  });
  return {id,kind,questionType:questionType??'checkout',...rest,lines:dialogue};
 }
 function compactDialogue(script,lines){
  const prompts=lines.filter(isGuestLine);
  const replies=lines.filter(line=>line.type==='ans');
  const insertion=Math.min(2,prompts.length);
  const ordered=[...prompts.slice(0,insertion),...replies,...prompts.slice(insertion)];
  const correct=replies.findIndex(line=>line.correct===true);
  const fields=new Set(['type','text','cn','red','correct']);
  if(lines.every((line,index)=>ordered[index]===line&&typeof line.text==='string'&&
     Object.keys(line).every(key=>fields.has(key)))&&
     (!replies.length||correct>=0&&replies.every((line,index)=>line.correct===(index===correct)))){
   return {qns:prompts.map(line=>line.text),qnsCn:prompts.map(line=>line.cn??''),
    red:prompts.map(line=>line.red??''),ans:replies.map(line=>line.text),
    ansCn:replies.map(line=>line.cn??''),...(replies.length?{correct:correct+1}:{})};
  }
  const questions=[];
  const dialogue=lines.map(({type,text,correct,red,...details},index)=>{
   if(type==='ans')return {ans:text,...details,...(typeof correct==='boolean'?{correct}:{})};
   if(type==='que')questions.push(index);
   return {qns:text,...details,...(typeof red==='string'?{red}:{})};
  });
  const inferred=inferredQuestions(script.questionType,dialogue);
  const needsQuestionIndex=questions.length!==inferred.length||questions.some((index,i)=>index!==inferred[i]);
  return {lines:dialogue,...(needsQuestionIndex?{questions}:{})};
 }
 const hasQuestions=script=>script.lines?.some(line=>line?.type==='que');
 const highlightText=line=>typeof line?.red==='string'?line.red.trim():'';
 const impostorQuestionTypes=new Set(['grammar','vocabulary','comprehension']);
 const isSpokenQuestion=(script,line)=>line?.type==='que'&&impostorQuestionTypes.has(script.questionType);
 function setOrder(script,selection){
  const scripted=hasQuestions(script);
  const previousReplyKind=checkoutReplyKind(script);
  script.order=selection.flatMap(({name,quantity,heat})=>
   Array.from({length:quantity},()=>({
    name,price:orderProducts.get(name),...(heat&&heatableProducts.has(name)?{heat:true}:{})
   })));
  script.kind='simple';
  script.wanted='';
  script.customOrder=true;
  if(!scripted&&previousReplyKind!==checkoutReplyKind(script))
   script.lines=(script.lines||[]).filter(line=>line?.type!=='ans');
  if(!scripted&&(!script.manualOrderLine||!guestLines(script)[0])){
   setGuestLine(script,0,orderLines(script.order,script.orderWording).jp);
  }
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
 function optionVoiceParts(options){
  const texts=options.map(({jp})=>jp.trim());
  if(texts.length<2)return {prefix:'',suffix:'',variants:texts};
  const boundaries=[...texts[0].matchAll(/[。！？!?、，\n]+\s*/gu)]
   .map(match=>match.index+match[0].length).filter(end=>end<texts[0].length);
  let prefix='',suffix='';
  for(const end of boundaries){
   const next=texts[0].slice(0,end);
   if(!texts.every(text=>text.startsWith(next)&&text.slice(next.length).trim()))break;
   prefix=next;
  }
  for(const end of boundaries.reverse()){
   const next=texts[0].slice(end);
   if(texts.every(text=>{
    const start=text.length-next.length;
    return text.endsWith(next)&&start>prefix.length&&/[。！？!?、，\n]\s*$/u.test(text.slice(0,start));
   }))suffix=next;
  }
  return {prefix:prefix.trim(),suffix:suffix.trim(),
   variants:texts.map(text=>text.slice(prefix.length,text.length-suffix.length).trim())};
 }
 const exerciseTopics={choice:['chat','rule','listening'],truefalse:['hiragana','kanji','grammar','ordering','usage']};
 const textList=list=>Array.isArray(list)&&list.length&&list.every(text=>typeof text==='string'&&text.trim());
 const optionIndex=(value,length)=>Number.isInteger(value)&&value>=1&&value<=length;
 const permutation=(order,length)=>Array.isArray(order)&&order.length===length&&
  new Set(order).size===length&&order.every(index=>optionIndex(index,length));
 function readExercise(raw,index,requirePurchase){
  const {qtype,topic,group,list,service,items=[],billAmount,bag,receipt,heat,closing}=raw;
  if(!Object.hasOwn(exerciseTopics,qtype)||!exerciseTopics[qtype].includes(topic)||!Array.isArray(items))
   throw Error('題庫的 qtype、topic 或 items 格式有誤。');
  if(closing!==undefined&&(qtype!=='choice'||!textList([closing?.guest,closing?.clerk])))
   throw Error('收尾對話需要填寫顧客和店員的台詞。');
  const grouped=group!==undefined||list!==undefined;
  if((grouped&&(typeof group!=='string'||!group.trim()||!Array.isArray(list)||!list.length))||
     (!grouped&&['rule','listening'].includes(topic)))
   throw Error('公告和聽力題需要 group 及至少一道 list 子題。');
  for(const question of grouped?list:[raw]){
   if(!textList(question?.qns))throw Error('qns 必須是非空的日文陣列。');
   if(qtype==='choice'){
    if(!textList(question.ans)||question.ans.length<2||!optionIndex(question.correct,question.ans.length))
     throw Error('選擇題需要答案陣列及從 1 開始的 correct。');
    continue;
   }
   const slots=question.qns.join('').split('＊').length-1;
   if(!textList(question.var)||question.var.length<2||
      (topic==='ordering'?slots!==question.var.length||!permutation(question.correct,slots):
       slots!==1||!optionIndex(question.correct,question.var.length)))
    throw Error('是非題的 ＊、var 或 correct 格式有誤。');
   if(question.incorrectOrders!==undefined&&(topic!=='ordering'||!Array.isArray(question.incorrectOrders)||
      question.incorrectOrders.some(order=>!permutation(order,slots)||
       order.every((value,i)=>question.var[value-1]===question.var[question.correct[i]-1]))))
    throw Error('incorrectOrders 必須是與 correct 不同的完整排列。');
  }
  const serviceType=typeof service==='string'?service:service?.type;
  if(service!==undefined&&!['bill','ticket'].includes(serviceType))throw Error('service 必須是 bill 或 ticket。');
  const orderIds=items.map(productId);
  const isMerchandise=id=>{
   const product=productsById.get(id);
   return product&&!['bill','ticket'].includes(product.category);
  };
  const coupon=topic==='rule'&&(raw.coupon===true||/クーポン|割引券|優待券/.test(group));
  if(coupon&&!requirePurchase&&raw.coupon!==true&&!orderIds.some(isMerchandise)){
   const product=[...productsById.values()].find(item=>isMerchandise(item.id)&&group.includes(item.name));
   orderIds.push((product||productsByName.get(DRINKS[0][0])).id);
  }
  if(serviceType==='bill'&&!orderIds.includes(603))orderIds.push(603);
  if(serviceType==='ticket'&&!orderIds.some(id=>productsById.get(id)?.category==='ticket')){
   const ticketId=productId(service?.item);
   if(productsById.get(ticketId)?.category!=='ticket')throw Error('請指定發券服務的商品 ID。');
   orderIds.push(ticketId);
  }
  const forms=orderIds.filter(id=>['bill','ticket'].includes(productsById.get(id)?.category));
  if(forms.length>1||forms.length&&serviceType&&productsById.get(forms[0]).category!==serviceType)
   throw Error('每道題只能搭配一張繳費單或票券申請單。');
  const kind=productsById.get(forms[0])?.category??'simple';
  if(kind==='ticket')orderIds.unshift(...orderIds.splice(orderIds.indexOf(forms[0]),1));
  const order=readScript({id:raw.id,items:orderIds,kind,bag,receipt:receipt??(kind==='bill'),
   billAmount:service?.amount??billAmount,heat},index);
  if((qtype==='truefalse'||coupon)&&!orderIds.some(isMerchandise))
   throw Error('第 '+(index+1)+' 題（'+topic+'）需要至少一個可購買的商品 ID（items）。');
  return {...order,exercise:raw};
 }
 function exerciseStatement(question,topic,showCorrect,variant){
  const {qns,var:candidates,correct,incorrectOrders=[]}=question;
  const text=qns.join('\n');
  let order,expected,isCorrect=showCorrect;
  if(topic==='ordering'){
   order=showCorrect||!incorrectOrders.length?correct:incorrectOrders[variant]??rnd(incorrectOrders);
   expected=correct;
   isCorrect=order===correct;
  }else{
   expected=[correct];
   const wrong=candidates.flatMap((candidate,index)=>candidate===candidates[correct-1]?[]:[index+1]);
   isCorrect=showCorrect||!wrong.length;
   order=isCorrect?expected:[wrong[variant]??rnd(wrong)];
  }
  const marker=topic==='hiragana'?/([\p{Script=Han}々]+)[（(]＊[）)]|＊/gu:/＊/g;
  function buildParts(template,pattern,values,indices){
   let slot=0,cursor=0;
   const parts=[];
   for(const match of template.matchAll(pattern)){
    parts.push({text:template.slice(cursor,match.index)});
    const value=values[indices[slot++]-1];
    parts.push(match[1]?{text:match[1],reading:value}:{text:value,red:true});
    cursor=match.index+match[0].length;
   }
   parts.push({text:template.slice(cursor)});
   return parts;
  }
  const parts=buildParts(text,marker,candidates,order);
  const translated=question.qnsCn?.join('\n');
  const cnParts=translated&&question.varCn?buildParts(translated,/＊/g,question.varCn,order):null;
  const join=parts=>parts.map(part=>part.reading?part.text+'（'+part.reading+'）':part.text).join('');
  return {parts,isCorrect,jp:parts.map(part=>part.text).join(''),
   spoken:parts.map(part=>part.reading??part.text).join(''),
   audioParts:parts.map(part=>({text:(part.reading??part.text).trim(),variable:!!(part.reading||part.red)}))
    .filter(({text})=>/[\p{L}\p{N}]/u.test(text)),
   expected:join(buildParts(text,marker,candidates,expected)),cnParts,
   cn:cnParts?join(cnParts):null,
   expectedCn:cnParts?join(buildParts(translated,/＊/g,question.varCn,expected)):null};
 }
 function exerciseVoiceVariants(question,topic){
  const wrongCount=topic==='ordering'?question.incorrectOrders?.length??0:
   question.var.filter(value=>value!==question.var[question.correct-1]).length;
  return [exerciseStatement(question,topic,true),
   ...Array.from({length:wrongCount},(_,i)=>exerciseStatement(question,topic,false,i))];
 }
 function readingPages(jp,cn=jp){
  const sentences=text=>text.match(/[^\r\n。！？!?]*[。！？!?]+[」』】）”’]*|[^\r\n。！？!?]+/gu)
   ?.map(part=>part.trim()).filter(Boolean)??[];
  const japanese=sentences(jp),chinese=sentences(cn);
  const count=Math.max(1,Math.ceil(Math.max(japanese.length,chinese.length)/4));
  function page(parts,index){
   const standard=Math.ceil(parts.length/4)===count;
   const start=standard?index*4:Math.floor(index*parts.length/count);
   const end=standard?start+4:Math.floor((index+1)*parts.length/count);
   return parts.slice(start,end).join('\n');
  }
  return Array.from({length:count},(_,index)=>({jp:page(japanese,index),cn:page(chinese,index)}));
 }
 const noPurchaseLine=pair('ありがとうございます。','謝謝。');
 function exerciseVoiceTexts(script,person){
  const exercise=script.exercise,questions=exercise.list??[exercise];
  const guest=bind(script,person);
  if(exercise.qtype==='truefalse'){
   return [...new Set(questions.flatMap(question=>exerciseVoiceVariants(question,exercise.topic)
    .flatMap(({audioParts})=>audioParts.map(({text})=>text)))),guest.receiptLine.jp];
  }
  const pages=(jp,cn)=>readingPages(jp,cn).map(page=>page.jp).filter(Boolean);
  const dialogue=exercise.topic==='listening'?[exercise.group]:[
   ...(exercise.topic==='chat'&&exercise.group?pages(exercise.group,exercise.groupCn):[]),
   ...questions.flatMap(question=>pages(question.qns.join('\n'),question.qnsCn?.join('\n')))
  ];
  return [...dialogue,...(guest.purchase?[guest.purchase.jp,guest.receiptLine.jp]:[exercise.closing?.guest??noPurchaseLine.jp])];
 }
 function readScript(raw,index,{requirePurchase=false}={}){
  if(raw.qtype!==undefined)return readExercise(raw,index,requirePurchase);
  const script=normalizeLines(raw);
  script.id??='script-'+(index+1);
  if(!Array.isArray(script.items)){
   const legacy=normalizeOrder(script);
   return {...legacy,bag:bagRequested(legacy),receipt:receiptRequested(legacy)};
  }
  const {items,heat,billAmount,...rest}=script;
  const order=items.map((id,index)=>{
   const product=productsById.get(productId(id));
   if(!product)throw Error('劇本使用了找不到的商品 ID '+id+'。');
   const price=product.category==='bill'?billAmount:product.price;
   if(!Number.isSafeInteger(price)||price<0)throw Error('劇本缺少有效的繳費金額。');
   return {name:product.name,price,...(heat?.includes(index)?{heat:true}:{})};
  });
  const wanted=['hot','cig'].includes(rest.kind)?order.pop()?.name||'':'';
  return {...rest,kind:rest.kind??'simple',order,wanted,bag:!!rest.bag,receipt:!!rest.receipt};
 }
 function compactScript(script){
  const {id,order=[],wanted,sum,ready,items:oldItems,heat:oldHeat,billAmount:oldAmount,lines=[],...rest}=script;
  const entries=wanted?[...order,{name:wanted}]:order;
  const heat=[];
  let billAmount;
  const items=entries.map(({name,price,heat:warm},index)=>{
   const product=productsByName.get(name);
   if(!product)throw Error('商品表找不到「'+name+'」。');
   if(warm)heat.push(index);
   if(product.category==='bill')billAmount=price;
   return product.id;
  });
  return {...rest,items,bag:!!rest.bag,receipt:!!rest.receipt,...compactDialogue(script,lines),
   ...(heat.length?{heat}:{}),...(billAmount===undefined?{}:{billAmount})};
 }
 function normalizeOrder(script){
  const numberedCigarette=script.kind==='cig'&&script.wanted!==CIGARETTE[0];
  const wanted=numberedCigarette?CIGARETTE[0]:productName(script.wanted)||'';
  const replacements=new Map();
  const order=(script.order||[]).map(item=>{
   const name=productName(item.name);
   if(name!==item.name)replacements.set(item.name,name);
   const product=productsByName.get(name);
   return {...item,name,price:product&&product.category!=='bill'?product.price:item.price};
  });
  if(!numberedCigarette&&wanted===script.wanted&&!replacements.size)return {...script,order};
  if(script.wanted&&wanted!==script.wanted)replacements.set(script.wanted,wanted);
  const lines=(script.lines||[]).slice();
  const first=hasQuestions(script)?-1:lines.findIndex(isGuestLine);
  if(first>=0){
   let text=lines[first].text||'';
   if(numberedCigarette)text='たばこを一つください。';
   else{
    for(const [oldName,name] of replacements)text=text.replaceAll(oldName,name);
    if(replacements.has('竜田揚げ'))text=text.replaceAll('たつたあげ','からあげ');
   }
   lines[first]={...lines[first],text};
  }
  return {...script,order,wanted,lines};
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
  let wanted='';
  if(kind==='simple')shuf(POOL).slice(0,3).forEach(add);
  if(kind==='heat'||kind==='cold'){add(rnd(HEAT));add(rnd(POOL))}
  if(kind==='ticket'){const [title,price]=rnd(TICK);add(['申込用紙\n'+title,price])}
  if(kind==='bill')add(['払込票',rnd([1240,2360,3470])]);
  if(kind==='hot')[wanted]=rnd(HOT);
  if(kind==='cig')[wanted]=CIGARETTE;
  const bag=kind!=='bill'&&Math.random()<.5,receipt=kind==='bill'||Math.random()<.5;
  return {id:crypto.randomUUID(),kind,questionType:'checkout',order,bag,receipt,wanted,lines:[]};
 }
 function guestVariables(s){
  return {商品:s.wanted||s.order[0]?.name,票種:s.order[0]?.name.split('\n')[1]};
 }
 function bagRequested(script){
  if(script.kind==='bill')return false;
  if(hasQuestions(script))return !!script.bag;
  const text=(guestLines(script)[1]?.text??'').normalize('NFKC').replace(/[\s、。,.!?]/g,'');
  if(/^(?:すみません)?(?:レジ)?袋[はがもを]?(?:大丈夫です|結構です|不要です|いりません|要りません|なしでお願いします)$/.test(text)||
     /^(?:エコバッグ|袋)があるので(?:袋は)?(?:不要です|大丈夫です)$/.test(text)||
     ['そのままで大丈夫です','シールだけで大丈夫です'].includes(text))return false;
  if(/^(?:すみません)?(?:レジ)?袋[はがもを]?(?:一枚|1枚)?(?:ください|お願いします|もらえますか|いただけますか)$/.test(text)||
     /^(?:レジ)?袋(?:に入れて|もつけて|を分けて)(?:ください|もらえますか|いただけますか)$/.test(text))return true;
  return !!script.bag;
 }
 function receiptRequested(script){
  if(hasQuestions(script))return !!script.receipt;
  const text=(guestLines(script)[2]?.text??'').normalize('NFKC').replace(/[\s、。,.!?]/g,'');
  if(/^(?:すみません)?(?:レシート|領収書)[はがもを]?(?:不要です|いりません|要りません|結構です|大丈夫です|なくても大丈夫です|なしでお願いします)$/.test(text))return false;
  if(/^(?:すみません)?(?:レシート|領収書)[はがもを]?(?:ください|お願いします|もらえますか|いただけますか|もらってもいいですか|いただいてもいいですか)$/.test(text))return true;
  return !!script.receipt;
 }
 function setRequirements(script,bag,receipt){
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
  previous=previous.filter(other=>!hasQuestions(other));
  const similar=previous.findLast(other=>other.kind===script.kind);
  const bag=bagRequested(similar||script),receipt=receiptRequested(similar||script);
  setRequirements(script,bag,receipt);
  for(const [index,requested,wanted] of [[1,bagRequested,bag],[2,receiptRequested,receipt]]){
   const source=similar&&guestLines(similar)[index]?.text?.trim()?similar:
    previous.findLast(other=>requested(other)===wanted&&guestLines(other)[index]?.text?.trim()&&
     (index!==1||other.kind!=='bill'||script.kind==='bill'));
   const text=(source&&guestLines(source)[index].text.trim())||(similar?requirementLine(index,wanted):'');
   if(text)setGuestLine(script,index,text);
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
   const selected={...script,lines:[...(script.lines||[])]};
   setGuestLine(selected,0,text);
   return bind(selected,person).prompt.jp;
  });
  return [...new Set(lines)].map(text=>({text}));
 }
 function bankReplies(kind,bank){
  const category=Voices.sets.guest.find(([id])=>id===kind)?.[1];
  const pool=bank?.['玩家回話']?.[category];
  const valid=x=>typeof x?.jp==='string'&&x.jp.trim()&&typeof x.cn==='string'&&x.cn.trim();
  const key=x=>x.jp.normalize('NFKC').replace(/[\s。、!?]/g,'');
  if(!Array.isArray(pool?.正確)||!Array.isArray(pool?.錯誤))return null;
  const good=pool.正確.filter(valid);
  const correct=new Set(good.map(key));
  const wrong=new Map(pool.錯誤.filter(valid).filter(x=>!correct.has(key(x))).map(x=>[key(x),x]));
  if(good.length&&wrong.size>=2)return [rnd(good),...shuf([...wrong.values()]).slice(0,2)];
  return null;
 }
 const fromLine=line=>pair(line.text,line.cn||line.text);
 function answerGroup(lines){
  const right=lines.findIndex(line=>line.correct===true);
  return right>=0&&lines.length>=2&&lines.every((line,i)=>line.text?.trim()&&line.correct===(i===right))
   ?{replies:lines.map(fromLine),right}:null;
 }
 function scriptedTurns(script,guest){
  const turns=[];
  const lines=script.lines||[];
  for(let i=0;i<lines.length;i++){
   const line=lines[i];
   if(!line?.text?.trim())continue;
   if(isGuestLine(line)){
    turns.push({prompt:voiced(fromLine(line),{...guest,text:line.text})});
   }else if(line.type==='que'){
    const choices=[];
    while(lines[i+1]?.type==='ans')choices.push(lines[++i]);
    const spoken=isSpokenQuestion(script,line);
    const question={...fromLine(line),red:highlightText(line)};
    const prompt=spoken?voiced(question,{...guest,text:line.text}):question;
    if(spoken&&line.impostor){
     const replies=choices.filter(choice=>choice.text?.trim()).map(fromLine);
     turns.push({prompt,impostor:true,replies:replies.length>=2?replies:[
      pair('かしこまりました。','好的。'),
      pair('少々お待ちください。','請稍等。'),
      pair('お会計します。','我為您結帳。')
     ]});
     continue;
    }
    const group=answerGroup(choices);
    if(group)turns.push({prompt,...group});
   }
  }
  return turns;
 }
 function bind(s,person,clerk=Voices.player(),bank=null){
  if(s.exercise){
   const {exercise,...order}=s;
   const guest=bind(order,person,clerk);
   if(exercise.qtype==='choice'&&guest.order.length){
    const goods=guest.order.filter(item=>!['bill','ticket'].includes(productsByName.get(item.name)?.category));
    const lines=[];
    if(goods.length)lines.push(orderLines(goods));
    if(guest.kind==='bill'||guest.kind==='ticket')lines.push(guest.prompt);
    guest.purchase=pair(exercise.purchase||lines.map(line=>line.jp).join('\n'),
     exercise.purchaseCn||lines.map(line=>line.cn).join('\n'));
   }
   return {...guest,exercise};
  }
  s=normalizeOrder(s);
  const {kind,wanted}=s;
  const bag=!!s.bag;
  const receipt=!!s.receipt;
  const sum=s.order.reduce((total,item)=>total+item.price,(orderProducts.get(wanted)||0)+(bag?3:0));
  const guest={...Voices.normalize(person.voice),owner:'guest:'+person.id};
  const vars=guestVariables(s);
  const useGuestBank=bank&&!playable(s);
  function guestLine(id,cn){
   const voice=Voices.line(guest,'guest',id,vars);
   if(useGuestBank){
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
  const replyKind=checkoutReplyKind(s);
  const savedAnswers=answerGroup((s.lines||[]).filter(line=>line?.type==='ans'));
  const suggested=!savedAnswers&&bankReplies(replyKind,bank);
  const c={kind,questionType:s.questionType??'checkout',wanted,bag,receipt,clerkVoice:s.clerkVoice===true,heatNames,look:person.look,name:person.name,order:structuredClone(s.order),items:[],
   right:savedAnswers?.right??(suggested||replyKind!=='cold'?0:1),
   prompt:guestLine(kind,requests[kind]),bagLine:guestLine(bag?'bagYes':'bagNo',bag?'也請給我一個袋子。':'不用袋子。'),
   receiptLine:guestLine(receipt?'receiptYes':'receiptNo',receipt?'也請給我收據。':'不用收據。'),
   replies:savedAnswers?.replies||suggested||(options[replyKind]||['ok','ticket','bag']).map(id=>voiced(pair('',answers[id]),Voices.line(clerk,'player',id))),
   bill:makeBill(sum),calls:['welcome','next'].map(id=>Voices.line(clerk,'player',id))};
  const guests=guestLines(s);
  if(hasQuestions(s)){
   c.turns=scriptedTurns(s,guest);
   c.prompt=c.turns.findLast(turn=>turn.prompt.voice&&!turn.replies&&!turn.impostor)?.prompt||c.prompt;
   return c;
  }
  for(const [i,row] of [c.prompt,c.bagLine,c.receiptLine].entries()){
   const saved=guests[i];
   if(saved?.text?.trim()){
    row.jp=row.voice.text=saved.text;
    if(saved.cn)row.cn=saved.cn;
   }
  }
  const opening=guests[0];
  const red=highlightText(opening);
  const highlightedOpening=red&&opening.text?.includes(red);
  c.prompt.red=red;
  if((s.customOrder||s.manualOrderLine&&kind==='simple')&&s.order.length){
   const wording=orderLines(s.order,s.orderWording);
   c.prompt.cn=highlightedOpening&&opening.cn?opening.cn:wording.cn;
   if(!highlightedOpening&&(!s.manualOrderLine||!opening?.text?.trim())){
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
 function playable(s){
  if(s.exercise)return true;
  const guests=guestLines(s);
  return hasQuestions(s)?guests.some(line=>line.text?.trim()):
   guests.length>=3&&guests.slice(0,3).every(line=>line.text?.trim());
 }
 function insertReplies(s,{replies,right}){
  if(s.lines.some(line=>line.type==='ans'))return;
  const answers=replies.map(({jp,cn},index)=>({type:'ans',text:jp,correct:index===right,...(cn?{cn}:{})}));
  s.lines.splice(s.lines.indexOf(guestLines(s)[1])+1,0,...answers);
 }
 function store(script,person,bank=null){
  if(script.exercise)return script.exercise;
  const s=normalizeLines(script);
  if(playable(s)&&!hasQuestions(s)&&!s.lines.some(line=>line.type==='ans'))
   insertReplies(s,bind(s,person,Voices.player(),bank));
  return compactScript(s);
 }
 function fill(s,person,bank=null){
  const c=bind(s,person,Voices.player(),bank);
  const lines=[c.prompt,c.bagLine,c.receiptLine].map(p=>p.voice);
  for(const [i,voice] of lines.entries())setGuestLine(s,i,voice.text);
  Object.assign(s,normalizeLines(s));
  insertReplies(s,c);
  syncRequirements(s);
  return lines;
 }
 function playerLines(player){
  const clerk={...player,owner:'player'};
  return Voices.calls.map(([id])=>Voices.line(clerk,'player',id));
 }
 return {playerLines,random,bind,playable,fill,store,readScript,exerciseStatement,exerciseVoiceVariants,exerciseVoiceTexts,optionVoiceParts,readingPages,noPurchaseLine,compactScript,normalizeOrder,guestLines,setGuestLine,hasQuestions,isSpokenQuestion,productName,kana,makeBill,names,storyProducts,storyProductGroups,storyConditions,sceneProducts,orderProductGroups,orderProducts,heatableProducts,orderHeatItems,setOrder,bagRequested,receiptRequested,syncRequirements,requirementLine,reuseRequirements,defaultStoryAnswer,storyAnswers,storyAcknowledgements,saleAnswers,lineChoices};
}
