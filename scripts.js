const POOL=[['おにぎり',140],['緑茶',150],['サンドイッチ',260],['ガム',110],['プリン',180],['即席麺',210],['飲料水',100]];
const HEAT=[['弁当',498],['パスタ',430],['グラタン',398]];
const HOT=[['唐揚げ',220,'炸雞','からあげ'],['竜田揚げ',230,'龍田炸雞','たつたあげ'],['フランク',180,'熱狗','フランク'],['コロッケ',120,'可樂餅','コロッケ'],['肉まん',150,'肉包','にくまん'],['あんまん',150,'紅豆包','あんまん']];
const CIG=[[12,580],[23,600],[35,550],[41,620]];
const TICK=[['コンサート',1500],['映画',1800]];

const rnd=a=>a[Math.floor(Math.random()*a.length)],shuf=a=>{const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b};
const words=new Map([...HOT.map(([jp,,cn])=>[jp,cn]),...Object.entries({
 'おにぎり':'飯糰','緑茶':'綠茶','サンドイッチ':'三明治','ガム':'口香糖','プリン':'布丁','即席麺':'泡麵','飲料水':'飲用水','弁当':'便當','パスタ':'義大利麵','グラタン':'焗烤飯','申込用紙':'申請單','コンサート':'演唱會','映画':'電影','レジ袋':'購物袋','レシート':'收據','チケット':'票券','番':'號',
 'クーポンの確認':'確認折價券','品切れの対応':'缺貨處理','店長の指示｜最初にすること':'店長指示｜第一步','店長の指示｜次にすること':'店長指示｜下一步','支払いエラー':'付款失敗','返品対応':'退貨處理','返金の手続き':'退款手續'
})]);
function chinese(text){
 for(const [jp,cn] of words)text=text.replaceAll(jp,cn);
 return text;
}


const Scripts=(()=>{
 const pair=(jp,cn)=>({jp,cn});
 const voiced=(original,voice)=>({...original,jp:voice.text,voice});
 const cigPrice=n=>CIG[(n-1)%CIG.length][1];
 function kana(n){
  if(n===0)return 'れいえん';
  const digit=['','いち','に','さん','よん','ご','ろく','なな','はち','きゅう'];
  const h=Math.floor(n/100)%10,t=Math.floor(n/10)%10;
  return (n>=1000?'せん':'')+(['','ひゃく','にひゃく','さんびゃく','よんひゃく','ごひゃく','ろっぴゃく','ななひゃく','はっぴゃく','きゅうひゃく'][h])+(t?(t===1?'':digit[t])+'じゅう':'')+digit[n%10]+'えん';
 }
 function makeBill(sum,clerk){
  const cash=Math.max(1000,Math.ceil((sum+1)/1000)*1000),due=cash-sum;
  const total=voiced(pair('','合計 '+sum+' 日圓。\n收到 '+cash+' 日圓，該找多少？'),
   Voices.line(clerk,'player','total',{合計:sum,付款:cash}));
  const answers=[due,due+10,due>=100?due-100:due+100].map(n=>
   voiced(pair(kana(n),n+' 日圓'),Voices.line(clerk,'player','amount',{找零:kana(n)})));
  return {sum,total,answers};
 }
 const names={simple:'一般結帳',hot:'熱食',cig:'香菸',ticket:'票券',heat:'加熱',cold:'不加熱'};
 function random(previous){
  const kind=rnd(Object.keys(names).filter(k=>k!==previous?.kind));
  const order=[],add=([name,price])=>order.push({name,price});
  let wanted='',extra=0;
  if(kind==='simple')shuf(POOL).slice(0,3).forEach(add);
  if(kind==='heat'||kind==='cold'){add(rnd(HEAT));add(rnd(POOL))}
  if(kind==='ticket'){const [title,price]=rnd(TICK);add(['申込用紙\n'+title,price])}
  if(kind==='hot')[wanted,extra]=rnd(HOT);
  if(kind==='cig'){const n=1+Math.floor(Math.random()*100);wanted=n+'番';extra=cigPrice(n)}
  const bag=Math.random()<.5,receipt=Math.random()<.5;
  return {id:crypto.randomUUID(),kind,order,bag,receipt,wanted,sum:order.reduce((n,x)=>n+x.price,extra+(bag?3:0)),lines:[]};
 }
 function bind(s,person,clerk=Voices.player(),bank=null){
  const {kind,wanted,bag,receipt}=s;
  const guest={...Voices.normalize(person.voice),owner:'guest:'+person.id};
  const vars={商品:wanted||s.order[0]?.name,番號:kind==='cig'?kana(parseInt(wanted)).slice(0,-2):'',票種:s.order[0]?.name.split('\n')[1]};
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
  const requests={simple:'就這些，請幫我結帳。',hot:'請給我一份'+chinese(wanted)+'。',cig:'請給我一包'+chinese(wanted)+'香菸。',ticket:'請幫我印'+chinese(vars.票種||'')+'票。',heat:'請只加熱'+chinese(vars.商品||'')+'。',cold:chinese(vars.商品||'')+'不用加熱。'};
  const answers={ok:'好的，知道了。',ticket:'為您發券。',bag:'只需要袋子吧。',receipt:'只需要收據吧。',heat:'為您加熱。',cold:'直接交給您。',change:'這是找零。'};
  const options={simple:['ok','ticket','change'],ticket:['ticket','heat','receipt'],heat:['heat','cold','ticket'],cold:['heat','cold','ticket']};
  const c={kind,wanted,bag,receipt,look:person.look,name:person.name,order:structuredClone(s.order),items:[],right:kind==='cold'?1:0,
   prompt:guestLine(kind,requests[kind]),bagLine:guestLine(bag?'bagYes':'bagNo',bag?'也請給我一個袋子。':'不用袋子。'),
   receiptLine:guestLine(receipt?'receiptYes':'receiptNo',receipt?'也請給我收據。':'不用收據。'),
   replies:(options[kind]||['ok','ticket','bag']).map(id=>voiced(pair('',answers[id]),Voices.line(clerk,'player',id))),
   bill:makeBill(s.sum,clerk),calls:['welcome','next'].map(id=>Voices.line(clerk,'player',id))};
  const all=audio(c);
  for(let i=0;i<3;i++){
   const saved=s.lines[i];
   if(saved&&saved.text!==all[i].text){
    all[i].text=saved.text;
    const row=[c.prompt,c.bagLine,c.receiptLine][i];
    if(row)row.jp=saved.text;
   }
  }
  return c;
 }
 function audio(c){return [c.prompt,c.bagLine,c.receiptLine].map(p=>p.voice).concat(c.calls)}
 function complete(s){return s.ready&&s.lines?.length>=3&&s.lines.slice(0,3).every(x=>x?.text)}
 function fill(s,person,bank=null){
  const lines=audio(bind(s,person,Voices.player(),bank));
  s.lines=lines.map(v=>({text:v.text,player:v.owner==='player'}));
  s.ready=false;
  return lines.slice(0,3);
 }
 function playerLines(player){
  const clerk={...player,owner:'player'};
  return Voices.calls.map(([id])=>Voices.line(clerk,'player',id));
 }
 return {playerLines,random,bind,audio,complete,fill,cigPrice,kana,makeBill,names};
})();
