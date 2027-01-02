(()=>{
'use strict';
const cards=[...document.querySelectorAll('#exam-list>.exam-card')];
const stateKey='hvac-exam-related-v1';
const previous=(()=>{try{return sessionStorage.getItem(stateKey)||''}catch{return ''}})();
const blocks=[];
const elem=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e};
function keyFrom(a){
 const href=a.getAttribute('href')||'',m=href.match(/^(ch\d{2}-hybrid\.html)#(q\d{2}|[\w-]+)$/);if(!m)return null;
 if(/^q\d{2}$/.test(m[2]))return href;
 const q=a.textContent.match(/Q\s?(\d{1,2})/i);return q?m[1]+'#q'+q[1].padStart(2,'0'):null;
}
function save(key){try{sessionStorage.setItem(stateKey,key)}catch{}}
function mount(b){
 if(b.frame)return;
 const msg=elem('p','최신 원본 서브노트를 불러오는 중…','note-msg'),frame=elem('iframe',null,'note-frame');
 b.host.append(msg);frame.title=b.summary.textContent;frame.style.visibility='hidden';frame.style.height='120px';b.frame=frame;
 let timeout=setTimeout(()=>{if(msg.isConnected)msg.textContent='표시가 지연되고 있음. 위 원본 열기에서 바로 읽을 수 있음.'},20000);
 frame.addEventListener('load',()=>{
  clearTimeout(timeout);if(!frame.isConnected)return;
  try{
   const d=frame.contentDocument,main=d?.querySelector('main'),a=d?.getElementById(b.source.split('#')[1]);if(!main||a?.tagName!=='ARTICLE')throw Error('원본 문항 없음');
   for(const child of main.children)if(child!==a)child.style.setProperty('display','none','important');
   a.hidden=false;a.style.setProperty('display','block','important');
   const st=d.createElement('style');st.textContent='html,body{margin:0!important;padding:0!important;overflow:hidden!important;min-height:0!important}main{max-width:none!important;width:100%!important;padding:0 .25rem!important;margin:0!important;box-sizing:border-box!important}main>article{margin:0!important;width:100%!important;box-sizing:border-box!important}';d.head.append(st);
   for(const l of a.querySelectorAll('a[href]')){const h=l.getAttribute('href');if(h&&!h.startsWith('#')&&!l.hasAttribute('target'))l.target='_top';}
   const resize=()=>{if(!b.details.open||!frame.isConnected)return;const h=Math.ceil(a.getBoundingClientRect().bottom-main.getBoundingClientRect().top+20);if(h>0&&Math.abs((parseInt(frame.style.height)||0)-h)>3)frame.style.height=h+'px'};
   b.ro=new frame.contentWindow.ResizeObserver(resize);b.ro.observe(a);
   frame.contentWindow.addEventListener('resize',resize);d.fonts?.ready.then(resize);a.querySelectorAll('img').forEach(x=>x.addEventListener('load',resize));frame.style.visibility='visible';msg.remove();resize();frame.contentWindow.scrollTo(0,0);
  }catch{msg.textContent='이 화면에서 본문을 표시하지 못했음. 위의 원본 열기를 이용할 수 있음.';frame.remove();b.frame=null;}
 },{once:true});
 frame.src=b.source.split('#')[0];b.host.append(frame);
}
function closeBlock(b){b.ro?.disconnect();b.ro=null;b.frame?.remove();b.frame=null;b.host.replaceChildren()}
for(const c of cards){
 const links=c.querySelector('.exam-links');if(!links)continue;
 const sources=new Map();
 for(const a of links.querySelectorAll('a[href]')){const k=keyFrom(a);if(k&&!sources.has(k))sources.set(k,a.textContent.trim());}
 if(!sources.size)continue;
 const section=elem('section',null,'exam-related');
 section.append(elem('h3','관련 기존 서브노트 ('+sources.size+'개)'));
 for(const [source,label] of sources){
  const m=source.match(/^(ch\d{2})-hybrid\.html#(q\d{2})$/);if(!m)continue;
  const details=elem('details',null,'related-note'),summary=elem('summary'),badge=elem('span',m[1].toUpperCase()+' '+m[2].toUpperCase(),'related-id'),title=elem('span',label.replace(/CH\d{2}\s*Q\d{2}\s*/i,'').replace(/보강 본문|본문/,'').trim()||'서브노트 전체 보기','related-title');
  summary.append(badge,title);details.append(summary);
  const top=elem('div',null,'note-top'),original=elem('a','원본 페이지 열기');original.href=source;original.target='_blank';original.rel='noopener';
  const closeNote=()=>{details.open=false;summary.scrollIntoView({block:'start'});summary.focus({preventScroll:true})};
  const makeCollapse=()=>{const button=elem('button','접기 ↑');button.type='button';button.setAttribute('aria-label','관련 서브노트 접기');button.addEventListener('click',closeNote);return button};
  const collapse=makeCollapse();top.append(original,collapse);details.append(top);
  const host=elem('div',null,'note-content');details.append(host);
  const bottom=elem('div',null,'note-top note-bottom');bottom.style.justifyContent='flex-end';bottom.style.borderTop='1px solid #b8cdd6';bottom.append(makeCollapse());details.append(bottom);section.append(details);
  const b={id:c.id+'|'+source,source,details,title,summary,host,frame:null,ro:null};blocks.push(b);
  details.addEventListener('toggle',()=>{if(details.open){for(const other of blocks)if(other!==b&&other.details.open)other.details.open=false;mount(b);save(b.id);}else{closeBlock(b);try{if(sessionStorage.getItem(stateKey)===b.id)save('')}catch{}}});
 }
 // Keep answer key; replace the redundant copied "detailed subnote" display with the original full notes.
 for(const child of c.querySelectorAll(':scope > details')){if(child.querySelector('summary')?.textContent.trim()==='상세 서브노트 보기'){child.hidden=true;child.classList.add('redundant-prep');}}
 links.replaceWith(section);
}
fetch('search-index.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('index');return r.json()}).then(rows=>{const idx=new Map(rows.map(x=>[x.key,x.title]));for(const b of blocks){const t=idx.get(b.source);if(t)b.title.textContent=t.replace(/^Q\d+\.\s*/,'');}}).catch(()=>{});
const restored=blocks.find(b=>b.id===previous);if(restored)restored.details.open=true;
})();
