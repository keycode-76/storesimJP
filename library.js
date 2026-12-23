window.CharacterLibrary=(()=>{
 let state;
 async function send(action,data={}){
  if(location.origin!=='http://127.0.0.1:8765')throw Error('請用「啟動角色管理.command」開啟本機角色庫。');
  const r=await fetch('/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,revision:state?.revision})});
  if(!r.ok)throw Error('本機角色庫未更新。請確認角色管理服務已重新啟動，並重新載入頁面。');
  state=await r.json();
 }
 async function init(editor=false){
  if(!editor && location.origin!=='http://127.0.0.1:8765'){
   const response=await fetch('characters/roster.json');
   if(!response.ok)throw Error('無法載入線上角色名單。');
   state=await response.json();
   return;
  }
  await send('library');
  if(editor&&!state.revision){
   const people=Cast.read();
   const player=JSON.parse(localStorage.getItem('parttime.player.voice')||'{}');
   if(people.length||Object.keys(player).length)await send('migrate',{people,player});
  }
 }
 function read(){return Cast.parseList(JSON.stringify(state.people))}
 async function active(){
  await init();
  const guests=read().filter(p=>p.active);
  if(!guests.length)throw Error('本機沒有可出場的角色。請先儲存角色並勾選「出場」。');
  return guests;
 }
 function fail(e){
  const panel=document.createElement('div');panel.style.cssText='position:fixed;inset:0;background:#152224;color:white;display:grid;place-content:center;gap:24px;padding:24px;z-index:9999';
  panel.textContent=e.message;
  const a=document.createElement('a');a.href='http://127.0.0.1:8765/random.html';a.textContent='開啟本機角色管理';a.style.color='#b5efdd';
  panel.append(a);document.body.append(panel);
 }
 return {init,active,read,fail,player:()=>state?.player||{},save:people=>send('people',{people}),savePlayer:player=>{
  const people=read();
  for(const p of people)for(const s of p.scripts||[]){
   const replies=Scripts.audio(Scripts.bind(s,p,player)).slice(3);
   s.lines=s.lines.slice(0,3).concat(replies.map(v=>({text:v.text,player:true})));
  }
  return send('player',{player,people});
 }};
})();
