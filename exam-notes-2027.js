(()=>{
'use strict';
const byId=id=>document.getElementById(id),list=byId('notes-list'),status=byId('status');
const stateKey='hvac-exam-notes-2027-v1';
const stored=(()=>{try{return JSON.parse(sessionStorage.getItem(stateKey)||'{}')}catch{return {}}})();
const doc=txt=>new DOMParser().parseFromString(txt,'text/html');
const get=async path=>{const r=await fetch(path,{cache:'no-cache'});if(!r.ok)throw Error(path+' '+r.status);return r.text()};
const index=new Map(),notes=new Map(),groups=new Map();
const chapters={CH01:'기초',CH02:'건축환경Ⅰ',CH03:'건축환경Ⅱ·기계설비',CH04:'공조기초·부하',CH05:'공기조화',CH06:'난방',CH07:'배관·급수',CH08:'냉동',CH09:'설비운전·관리',CH10:'신재생에너지',CH11:'관련 법규·기준'};
function keyFrom(a){
 const href=a.getAttribute('href')||'',m=href.match(/^(ch\d{2}-hybrid\.html)#(q\d{2}|[\w-]+)$/);
 if(!m)return null;
 if(/^q\d{2}$/.test(m[2]))return href;
 const q=a.textContent.match(/Q\s?(\d{1,2})/i);
 return q?m[1]+'#q'+q[1].padStart(2,'0'):null;
}
function add(key){if(!notes.has(key)){const m=key.match(/^(ch\d{2})-hybrid\.html#(q\d{2})$/);if(!m)return null;const idx=index.get(key);notes.set(key,{key,chapter:m[1].toUpperCase(),q:m[2].toUpperCase(),title:(idx?.title||m[2].toUpperCase()).replace(/^Q\d+\.\s*/,''),topics:new Map(),law:false,rank:'',card:null,frame:null});}return notes.get(key)}
function elem(tag,text,cls){const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e}
function save(){try{sessionStorage.setItem(stateKey,JSON.stringify({scope:byId('scope').value,rank:byId('rank').value,chapter:byId('chapter').value,search:byId('search-notes').value,open:[...notes.values()].find(n=>n.card?.open)?.key||null}))}catch{}}
function mount(n){
 if(n.frame)return;
 const host=n.card.querySelector('.note-content'),msg=elem('p','최신 원본 서브노트를 불러오는 중…','note-msg');host.append(msg);
 const frame=elem('iframe',null,'note-frame');frame.title=n.chapter+' '+n.q+' '+n.title;frame.style.visibility='hidden';frame.style.height='120px';
 n.frame=frame;
 let loaded=false;
 const timeout=setTimeout(()=>{if(!loaded)msg.textContent='로드가 지연되고 있음. 위의 원본 열기에서 직접 열 수 있음.'},20000);
 frame.addEventListener('load',()=>{
  try{
   const d=frame.contentDocument,main=d?.querySelector('main'),a=d?.getElementById(n.key.split('#')[1]);
   if(!main||!a||a.tagName!=='ARTICLE')throw Error('원본 문항을 찾을 수 없음');
   // Keep the actual original article and its own scripts/assets; hide unrelated chapter content.
   for(const child of main.children){if(child!==a)child.style.setProperty('display','none','important');}
   a.hidden=false;a.style.setProperty('display','block','important');
   const st=d.createElement('style');st.textContent='html,body{margin:0!important;padding:0!important;overflow:hidden!important;min-height:0!important}main{max-width:none!important;width:100%!important;padding:0 .3rem!important;margin:0!important;box-sizing:border-box!important}main>article{margin:0!important;width:100%!important;box-sizing:border-box!important}';d.head.append(st);
   // Original note links should navigate the top-level page or new tab, not replace the embedded note.
   for(const link of a.querySelectorAll('a[href]')){const h=link.getAttribute('href');if(h&&!h.startsWith('#')&&!link.hasAttribute('target'))link.target='_top';}
   const resize=()=>{if(!frame.isConnected||!n.card.open)return;const h=Math.ceil(a.getBoundingClientRect().bottom-main.getBoundingClientRect().top+20);if(h>0&&Math.abs((parseInt(frame.style.height)||0)-h)>3)frame.style.height=h+'px';};
   const ro=new frame.contentWindow.ResizeObserver(resize);ro.observe(a);n.resizeObserver=ro;
   frame.contentWindow.addEventListener('resize',resize);d.fonts?.ready.then(resize);a.querySelectorAll('img').forEach(img=>img.addEventListener('load',resize));
   frame.style.visibility='visible';msg.remove();loaded=true;clearTimeout(timeout);resize();frame.contentWindow.scrollTo(0,0);n.resize=resize;
  }catch(e){clearTimeout(timeout);msg.textContent='본문을 표시하지 못했음. 위의 원본 열기를 이용할 수 있음.';frame.remove();n.frame=null;}
 },{once:true});
 frame.src=n.key.split('#')[0];host.append(frame);
}
function render(n){
 const card=elem('details',null,'note-card');card.dataset.key=n.key;const sum=elem('summary');sum.append(elem('span',n.chapter+' '+n.q,'note-id'),document.createTextNode(n.title));
 const labels=[...n.topics.values()].map(t=>t.title);if(n.law)labels.push('법령 보강');if(labels.length)sum.append(elem('span',labels.join(' · '),'topic-labels'));
 card.append(sum);
 const top=elem('div',null,'note-top'),open=elem('a','원본 서브노트 열기');open.href=n.key;open.target='_blank';open.rel='noopener';const close=elem('button','접기');close.type='button';close.addEventListener('click',()=>{card.open=false;sum.scrollIntoView({block:'start'});sum.focus({preventScroll:true})});top.append(open,close);card.append(top);
 const links=elem('div',null,'note-links');for(const t of n.topics.values()){const a=elem('a',t.title+' ↗');a.href='exam-2027.html#'+t.id;links.append(a);}if(n.law){const a=elem('a','법령 검토 현황 ↗');a.href='law-audit-2027.html';links.append(a);}card.append(links,elem('div',null,'note-content'));
 n.card=card;card.addEventListener('toggle',()=>{if(card.open){for(const other of notes.values())if(other!==n&&other.card?.open)other.card.open=false;mount(n);n.resize?.();}else if(n.frame){n.resizeObserver?.disconnect();n.frame.remove();n.frame=null;n.card.querySelector('.note-content').replaceChildren();n.resize=null;}save()});return card;
}
function filter(){
 const scope=byId('scope').value,rank=byId('rank').value,ch=byId('chapter').value,s=byId('search-notes').value.toLowerCase().trim();let count=0;
 for(const n of notes.values()){
  const visible=(scope==='all'||scope==='expected'&&n.topics.size||scope==='law'&&n.law)&&(!ch||n.chapter===ch)&&(rank==='all'||[...n.topics.values()].some(t=>t.rank===rank))&&(!s||[n.chapter,n.q,n.title,...[...n.topics.values()].map(t=>t.title)].join(' ').toLowerCase().includes(s));n.card.hidden=!visible;if(!visible&&n.card.open)n.card.open=false;if(visible)count++;
 }
 for(const g of groups.values())g.hidden=!g.querySelector('.note-card:not([hidden])');byId('match-count').textContent=count+'개 서브노트';status.hidden=count>0;status.textContent=count?'':'조건에 해당하는 서브노트 없음.';save();
}
async function init(){
 const [exam,search,audit]=await Promise.all([get('exam-2027.html'),get('search-index.json'),get('law-audit-2027.html').catch(()=>null)]);
 for(const r of JSON.parse(search))index.set(r.key,r);
 const cards=doc(exam).querySelectorAll('article.exam-card');
 for(const c of cards){const topic={id:c.id,title:c.querySelector('h2')?.textContent.trim()||c.id,rank:c.dataset.rank};for(const a of c.querySelectorAll('.exam-links a')){const key=keyFrom(a);if(!key)continue;const n=add(key);n.topics.set(topic.id,topic);if(!n.rank||topic.rank==='A')n.rank=topic.rank;}}
 if(audit)for(const row of doc(audit).querySelectorAll('tbody tr')){const cells=row.querySelectorAll('td');if(cells[2]?.textContent.trim()==='본문 보강'){const a=cells[0].querySelector('a');const key=keyFrom(a);if(key)add(key).law=true;}}
 byId('expected-n').textContent=[...notes.values()].filter(n=>n.topics.size).length+'개';byId('law-n').textContent=[...notes.values()].filter(n=>n.law).length+'개';byId('total-n').textContent=notes.size+'개';
 for(const n of [...notes.values()].sort((a,b)=>a.chapter.localeCompare(b.chapter)||a.q.localeCompare(b.q))){
   if(!groups.has(n.chapter)){const g=elem('section',null,'note-group');g.append(elem('h2',n.chapter));groups.set(n.chapter,g);list.append(g);const o=elem('option',n.chapter);o.value=n.chapter;byId('chapter').append(o);}
   groups.get(n.chapter).append(render(n));
 }
 for(const id of ['scope','rank','chapter','search-notes']){const k=id==='search-notes'?'search':id;if(stored[k]!=null)byId(id).value=stored[k];byId(id).addEventListener('input',filter);}
 byId('reset-notes').addEventListener('click',()=>{byId('scope').value='expected';byId('rank').value='all';byId('chapter').value='';byId('search-notes').value='';filter()});
 filter();if(stored.open&&notes.has(stored.open)&&!notes.get(stored.open).card.hidden)notes.get(stored.open).card.open=true;
}
init().catch(e=>{status.hidden=false;status.textContent='목록을 불러오지 못했음. 새로고침하거나 2027년 예상문제 탭에서 원본을 열어 주세요.';console.error(e)});
})();
