(()=>{
const $=s=>document.querySelector(s),make=(tag,props)=>Object.assign(document.createElement(tag),props);

// 標題與日夜切換
const sun=make('button',{type:'button',id:'sun'});
SimuuuTheme.bind(sun);
$('.workspaceTabs').prepend(make('h1',{textContent:'SIMUUU'}),sun);

// 人頭與分頁移到中間框上方
for(const [section,faces,tabs] of [['#studio','#preview .avatarStrip','#studioTabs'],['#storyStudio','#storyPortraitFaces','#storyTabs']]){
 const box=$(section),mid=make('div',{className:'mid'}),bar=make('div',{className:'bar'});
 box.before(mid);
 bar.append($(faces),$(tabs));
 mid.append(bar,box);
}

// 角色表按鈕收進下拉選單
const menu=make('select',{className:'menu'});
menu.setAttribute('aria-label','角色表');
menu.append(new Option('角色表',''),new Option('預設角色表','defaultRoleFile'),new Option('開啟 JSON','openRoleFile'));
menu.onchange=()=>{const id=menu.value;menu.value='';document.getElementById(id)?.click()};
$('#rosterPanel').prepend(menu);

// 劇本儲存移到右下
$('#storyRosterPanel').append($('#saveStory'));
})();

// 點角色：加上選取框，並立刻換成該角色外觀
(()=>{
const roster=document.getElementById('roster');
let picked='';
const nameOf=e=>{const b=e.querySelector('.selectPerson')||e;return (b.title||b.getAttribute('aria-label')||b.textContent).trim()};
const mark=()=>roster.querySelectorAll('.entry').forEach(e=>e.classList.toggle('picked',nameOf(e)===picked));
new MutationObserver(mark).observe(roster,{childList:true,subtree:true});
roster.addEventListener('click',async event=>{
 const entry=event.target.closest('.entry');
 if(!entry)return;
 const label=picked=nameOf(entry);
 mark();
 const all=await CharacterLibrary.savedCharacters();
 const found=all.find(p=>p.name===label)||all.filter(p=>label.includes(p.name)).sort((a,b)=>b.name.length-a.name.length)[0];
 if(!found?.look||picked!==label)return;
 Object.assign(v,found.look);
 document.getElementById('personName').value=found.name;
 draw();
},true);
})();

// 名字太長就縮小
(()=>{
const input=document.getElementById('personName'),story=document.getElementById('storyPortraitName');
const ctx=document.createElement('canvas').getContext('2d');
const fit=el=>{
 const text=el.value??el.textContent,width=el.clientWidth,key=text+'|'+width;
 if(!width||el.dataset.fit===key)return;
 el.dataset.fit=key;
 ctx.font="700 52px Fredoka,Huninn,sans-serif";
 const need=ctx.measureText(text).width*1.05;
 el.style.fontSize=Math.min(52,52*width/(need||1))+'px';
};
const run=()=>{fit(input);fit(story)};
setInterval(run,150);
document.fonts.ready.then(()=>{delete input.dataset.fit;delete story.dataset.fit;run()});
})();

// 角色列表改成半身；用快取同步重畫，避免閃回大頭
(()=>{
const lists=['roster','storyRoster'].map(id=>document.getElementById(id));
let all=[],ready=false,loading=false;
const body=look=>{
 const full=Cast.render(look),canvas=Object.assign(document.createElement('canvas'),{width:128,height:128,className:'body'}),ctx=canvas.getContext('2d');
 ctx.drawImage(full,0,0);
 try{
  const data=ctx.getImageData(0,0,128,128).data;
  let left=128,right=-1,top=128;
  for(let y=0;y<128;y++)for(let x=0;x<128;x++)if(data[(y*128+x)*4+3]){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y)}
  if(right>=0){const side=right-left+1;canvas.width=canvas.height=side;ctx.drawImage(full,left,top,side,side,0,0,side,side)}
 }catch{ /* 讀不到像素時保留原本的裁切 */ }
 return canvas;
};
const paint=()=>{
 if(!ready)return;
 for(const list of lists)for(const entry of list.querySelectorAll('.entry')){
  const head=entry.querySelector('canvas:not(.body)'),old=entry.querySelector('canvas.body');
  if(!head)continue;
  const b=entry.querySelector('.selectPerson')||entry;
  const label=(b.title||b.getAttribute('aria-label')||b.textContent).trim();
  const found=all.find(p=>p.name===label)||all.filter(p=>label.includes(p.name)).sort((a,c)=>c.name.length-a.name.length)[0];
  if(!found?.look)continue;
  const key=JSON.stringify(found.look);
  if(old?.dataset.look===key)continue;
  const canvas=body(found.look);canvas.dataset.look=key;
  old?.remove();head.after(canvas);
 }
};
const refresh=async()=>{
 if(loading)return;
 loading=true;
 try{await Cast.ready;all=await CharacterLibrary.savedCharacters();ready=true;paint()}
 catch(error){console.error(error)}
 finally{loading=false}
};
// MutationObserver 在畫面更新前執行，所以這裡直接畫
for(const list of lists)new MutationObserver(records=>{
 if(records.every(r=>[...r.addedNodes,...r.removedNodes].every(n=>n.classList?.contains('body'))))return;
 paint();refresh();
}).observe(list,{childList:true,subtree:true});
refresh();
})();

// 兩個下拉選單用兩條線吊在上方
(()=>{
const nav=document.querySelector('.workspaceTabs');
for(const [select,type] of [[document.querySelector('#rosterPanel .menu'),'chars'],[document.getElementById('storyScenario'),'story']]){
 const label=select.closest('label');
 const hang=Object.assign(document.createElement('div'),{className:'hang '+type});
 hang.append(select);nav.append(hang);
 if(label)label.hidden=true;
}
})();

// 自訂流程的返回連結
(()=>{
if(!editorTarget)return;
const {page,id}=editorTarget;
const isStory=page.endsWith('story');
const list=isStory?'stories':'chars';
const section=isStory?'story':'char';
const destination=page.startsWith('edit-')?section+'='+encodeURIComponent(id):list;
const back=Object.assign(document.createElement('a'),{textContent:'← 返回',className:'editorBack',href:'home.html#'+destination});
document.querySelector('.workspaceTabs').prepend(back);
})();
