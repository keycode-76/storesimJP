window.SimuuuTheme=(()=>{
 const key='parttime.editor.theme',root=document.documentElement;
 const modes=[['light','日間','☀'],['dark','夜間',''],['cloud','雲朵','☁︎']];
 const controls=new Map();
 let fadeTimer;

 function mode(){
  return Math.max(0,modes.findIndex(([name])=>name===root.dataset.theme));
 }
 function paint(theme){
  root.dataset.theme=modes.some(([name])=>name===theme)?theme:'dark';
  const [name,label,symbol]=modes[mode()];
  const nextLabel=modes[(mode()+1)%modes.length][1];
  for(const [button,icon] of controls){
   icon.dataset.icon=name;
   icon.textContent=symbol;
   button.setAttribute('aria-label',label+'模式，切換到'+nextLabel+'模式');
  }
 }
 function sync(){
  let theme=root.dataset.theme;
  try{theme=localStorage.getItem(key)??theme}catch{}
  paint(theme);
 }
 function next(){
  const theme=modes[(mode()+1)%modes.length][0];
  function apply(){
   paint(theme);
   try{localStorage.setItem(key,theme)}catch{}
  }
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){apply();return}
  if(document.startViewTransition){document.startViewTransition(apply);return}
  root.classList.add('themeFade');
  apply();
  clearTimeout(fadeTimer);
  fadeTimer=setTimeout(()=>root.classList.remove('themeFade'),450);
 }
 function bind(button){
  const icon=document.createElement('span');
  icon.className='themeIcon';icon.setAttribute('aria-hidden','true');
  button.replaceChildren(icon);
  controls.set(button,icon);
  button.onclick=next;
  paint(root.dataset.theme);
 }
 sync();
 addEventListener('pageshow',sync);
 addEventListener('storage',event=>{if(event.key===key)sync()});
 return {bind};
})();
