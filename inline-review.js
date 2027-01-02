(() => {
 const choice = '.hvac-review-opt', item = '.hvac-review-item';
 function score(review) {
   const rows = [...review.querySelectorAll(item)];
   const done = rows.filter(row => row.dataset.grade).length;
   const right = rows.filter(row => row.dataset.grade === 'right').length;
   review.querySelector('.hvac-review-score').textContent = done
     ? '맞힌 문제 ' + right + '/' + done + ' · 푼 문제 ' + done + '/' + rows.length
     : '푼 문제 0/' + rows.length;
 }
 function assess(button) {
   const row = button.closest(item), review = button.closest('.hvac-review');
   if (!row || !review || row.dataset.grade) return;
   const options = [...row.querySelectorAll(choice)];
   const key = options.find(option => option.hasAttribute('data-key'));
   if (!key) return;
   const right = button === key;
   row.dataset.grade = right ? 'right' : 'retry';
   for (const option of options) option.setAttribute('aria-disabled', 'true');
   key.dataset.outcome = 'key';
   if (!right) button.dataset.outcome = 'miss';
   const feedback = row.querySelector('.hvac-review-feedback');
   feedback.querySelector('strong').textContent = right ? '맞았어요. ' : '오답이에요. ';
   feedback.querySelector('.hvac-review-key').textContent = '정답 ' + key.textContent.trim() + ' · ';
   feedback.hidden = false;
   score(review);
 }
 function reset(review) {
   for (const row of review.querySelectorAll(item)) {
     delete row.dataset.grade;
     for (const option of row.querySelectorAll(choice)) {
       option.removeAttribute('aria-disabled');
       delete option.dataset.outcome;
     }
     row.querySelector('.hvac-review-feedback').hidden = true;
   }
   score(review);
   review.querySelector(choice)?.focus();
 }
 document.addEventListener('click', (event) => {
   const target = event.target;
   if (!(target instanceof Element)) return;
   const option = target.closest(choice);
   if (option) { assess(option); return; }
   const resetButton = target.closest('.hvac-review-reset');
   const review = resetButton?.closest('.hvac-review');
   if (review) reset(review);
 });
})();

/* Private written drafts. No draft leaves the browser until the learner pastes it in chat. */
(() => {
  'use strict';
  const storagePrefix = 'hvac-written-answer-v1:';
  const memory = new Map();
  const writtenPanels = new Map();
  const node = (tag, className, text) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text) el.textContent = text;
    return el;
  };
  function read(key) {
    if (memory.has(key)) return memory.get(key);
    try {
      const value = localStorage.getItem(storagePrefix + key) || '';
      memory.set(key, value);
      return value;
    } catch { return ''; }
  }
  function save(key, text) {
    memory.set(key, text);
    try {
      if (text) localStorage.setItem(storagePrefix + key, text);
      else localStorage.removeItem(storagePrefix + key);
      return true;
    } catch { return false; }
  }
  const statusText = (text, saved) => !saved
    ? '이 브라우저에서 저장하지 못했어요. 페이지를 떠나기 전에 답안을 복사하세요.'
    : text.trim() ? '이 브라우저에 저장됨' : '';
  function mount(article) {
    const match = /^(?:(ch\d{2})-)?(q\d+)$/i.exec(article.id);
    if (!match || article.querySelector(':scope > .hvac-written')) return;
    const chapter = (match[1] || location.pathname.split('/').pop()?.match(/^ch\d{2}(?=-)/i)?.[0] || '').toLowerCase();
    if (!chapter) return;
    const q = match[2].toLowerCase();
    const key = chapter + '-' + q;
    const title = article.querySelector(':scope > h2')?.textContent.trim().replace(/\s+/g, ' ');
    const review = article.querySelector(':scope > .hvac-review');
    if (!title || !review) return;
    const panel = node('details', 'hvac-written');
    panel.id = article.id + '-written';
    const summary = node('summary', '', '서술형 답안 쓰기');
    const body = node('div', 'hvac-written-body');
    const help = node('p', '', '먼저 답안을 써보세요. 답안은 이 브라우저에만 저장되며, 채팅에 직접 붙여넣어 보내기 전에는 장고에게 전달되지 않습니다.');
    const label = node('label', 'hvac-written-label');
    label.append(node('span', '', '내 답안'));
    const input = node('textarea', 'hvac-written-input');
    input.rows = 8;
    input.maxLength = 12000;
    input.autocomplete = 'off';
    input.placeholder = '정의, 원리, 식, 적용 순서대로 내 말로 써보세요.';
    input.value = read(key);
    label.append(input);
    const row = node('div', 'hvac-written-row');
    const scaleLabel = node('label', 'hvac-written-scale', '채점 배점 ');
    const scale = node('select');
    for (const [value, label] of [['10','10점'],['25','25점']]) {
      const option = node('option', '', label);
      option.value = value;
      scale.append(option);
    }
    scaleLabel.append(scale);
    const copy = node('button', 'hvac-written-copy', '채점 요청 복사');
    copy.type = 'button';
    const status = node('p', 'hvac-written-status');
    status.setAttribute('role','status');
    status.textContent = statusText(input.value, true);
    const fallback = node('label', 'hvac-written-fallback');
    fallback.hidden = true;
    fallback.append(node('span', '', '자동 복사가 안 됐어요. 아래 내용을 복사해 장고 채팅에 보내세요.'));
    const textToCopy = node('textarea');
    textToCopy.readOnly = true;
    textToCopy.rows = 5;
    fallback.append(textToCopy);
    row.append(scaleLabel, copy);
    const prompt = node('p', 'hvac-written-question');
    const promptTitle = node('strong', '', '답안 작성 문제');
    prompt.append(promptTitle, document.createElement('br'), document.createTextNode(title));
    prompt.style.cssText = 'margin:.65rem 0;padding:.65rem .75rem;border-left:3px solid #6884a0;background:#eef4fa;color:#172c42;';
    body.append(help,prompt,label,row,status,fallback);
    panel.append(summary,body);
    review.after(panel);
    const entry = {input, status, fallback, panel};
    if (!writtenPanels.has(key)) writtenPanels.set(key, new Set());
    const peers = writtenPanels.get(key);
    peers.add(entry);
    input.addEventListener('input', () => {
      const saved = save(key, input.value);
      for (const other of peers) {
        if (!other.panel.isConnected) { peers.delete(other); continue; }
        if (other !== entry && other.input.value !== input.value) other.input.value = input.value;
        other.fallback.hidden = true;
        other.status.textContent = statusText(input.value, saved);
      }
    });
    scale.addEventListener('change', () => { fallback.hidden = true; });
    copy.addEventListener('click', async () => {
      const answer = input.value.trim();
      if (!answer) {
        status.textContent = '채점받을 답안을 먼저 써주세요.';
        input.focus();
        return;
      }
      const source = new URL(chapter + '-hybrid.html#' + q, location.href);
      const packet = [
        '장고야, 공조냉동기계기술사 서술형 답안을 채점해줘.',
        '문제: ' + chapter.toUpperCase() + ' ' + title,
        '서브노트: ' + source.href,
        '배점: ' + scale.value + '점',
        '',
        '[내 답안 시작]',
        answer,
        '[내 답안 끝]',
        '',
        '서브노트 기준으로 연습 점수(공식 점수 아님), 잘 쓴 부분, 빠진 핵심과 틀린 부분, 시험장에서 쓸 수 있는 보완 문장을 알려줘.'
      ].join('\n');
      try {
        await navigator.clipboard.writeText(packet);
        fallback.hidden = true;
        status.textContent = '복사했어요. 장고 채팅에 붙여넣고 보내면 채점받을 수 있어요.';
      } catch {
        textToCopy.value = packet;
        fallback.hidden = false;
        textToCopy.focus();
        textToCopy.select();
        textToCopy.setSelectionRange(0, packet.length);
        status.textContent = '아래 요청문을 길게 눌러 복사하세요.';
      }
    });
  }
  function scan(root) {
    if (root instanceof Element && root.matches('article[id]')) mount(root);
    if (root.querySelectorAll) for (const article of root.querySelectorAll('article[id]')) mount(article);
  }
  function start() {
    scan(document);
    new MutationObserver(records => {
      for (const record of records) {
        for (const root of record.addedNodes) if (root instanceof Element) scan(root);
        if (record.removedNodes.length) {
          for (const [key, slots] of writtenPanels) {
            for (const slot of slots) if (!slot.panel.isConnected) slots.delete(slot);
            if (!slots.size) writtenPanels.delete(key);
          }
        }
      }
    }).observe(document.body,{childList:true,subtree:true});
    if (location.hash.endsWith('-written')) {
      const target = document.getElementById(location.hash.slice(1));
      if (target?.matches('.hvac-written')) {
        target.open = true;
        requestAnimationFrame(() => target.scrollIntoView({block:'start'}));
      }
    }
  }
  addEventListener('storage', event => {
    if (event.key !== null && !event.key.startsWith(storagePrefix)) return;
    const keys = event.key === null
      ? new Set([...memory.keys(),...writtenPanels.keys()]) : [event.key.slice(storagePrefix.length)];
    for (const key of keys) {
      const text = event.newValue || '';
      memory.set(key,text);
      for (const slot of writtenPanels.get(key) || []) {
        if (slot.input.value === text) continue;
        slot.input.value = text;
        slot.status.textContent = statusText(text, true);
        slot.fallback.hidden = true;
      }
    }
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, {once:true});
  else start();
})();

/* Shared red text annotations for original / understanding / grouped / exam-linked notes.
   Text anchors are deliberately independent of the HTML revision and of DOM offsets. */
(() => {
  'use strict';
  if (window.__hvacUnderlineV1) return;
  window.__hvacUnderlineV1 = true;
  const PREFIX = 'hvac-red-underline-v1:';
  const SELECTOR = 'article[id]';
  const BLOCK = 'p,li,h2,h3,h4,h5,h6,td,th,dt,dd,figcaption,pre,blockquote,.equation,.note';
  const IGNORE = 'script,style,noscript,svg,mjx-container,math,button,input,textarea,select,option,[contenteditable=true],.hvac-underline-ui,.hvac-written-input';
  const nativeHighlight = !!(window.CSS && CSS.highlights && window.Highlight);
  const fallbackClass = 'hvac-user-underline';
  const busy = new Set();
  const memory = new Map();
  let bar, selectionSnapshot, changeTimer, renderTimer, observer;
  let rendered = new Map();

  function qkey(article) {
    if (!article || !article.id) return null;
    let m = article.id.match(/^ch(\d{2})-q(\d{1,3})$/i);
    if (m) return 'ch'+m[1]+'-q'+m[2].padStart(2,'0');
    m = article.id.match(/^q(\d{1,3})$/i);
    const ch = location.pathname.match(/\/ch(\d{2})(?:-(?:hybrid|understanding|study))?\.html$/i);
    return m && ch ? 'ch'+ch[1]+'-q'+m[1].padStart(2,'0') : null;
  }
  function read(key) {
    try {
      const raw = localStorage.getItem(PREFIX+key);
      const items = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(items)) return [];
      memory.set(key,items);
      return items;
    } catch { return memory.get(key)||[]; }
  }
  function save(key, items) {
    memory.set(key,items);
    try { localStorage.setItem(PREFIX+key,JSON.stringify(items)); return true; }
    catch { return false; }
  }
  function hasAny() {
    try { for(let i=0;i<localStorage.length;i++) if(localStorage.key(i)?.startsWith(PREFIX)) return true; }
    catch {}
    return memory.size>0;
  }
  // Preserve Unicode and all non-whitespace characters exactly; reflow alone does not invalidate an anchor.
  function normalized(raw) {
    let text='', map=[];
    for(let i=0;i<raw.length;i++){
      const c=raw[i];
      if(/\s/u.test(c)) {
        if(text && text[text.length-1]===' ') map[map.length-1].end=i+1;
        else if(text){text+=' ';map.push({start:i,end:i+1});}
      } else { text+=c;map.push({start:i,end:i+1}); }
    }
    if(text.endsWith(' ')){text=text.slice(0,-1);map.pop();}
    return {text,map};
  }
  function fingerprint(text) {
    let h=2166136261;
    for(let i=0;i<text.length;i++) h=Math.imul(h^text.charCodeAt(i),16777619);
    return text.length+':'+(h>>>0).toString(36);
  }
  function blocks(article) {
    const groups=new Map(), w=document.createTreeWalker(article,NodeFilter.SHOW_TEXT);
    for(let node=w.nextNode();node;node=w.nextNode()){
      const parent=node.parentElement;
      if(!parent || parent.closest(IGNORE) || !node.data.length) continue;
      const block=parent.closest(BLOCK)||parent;
      if(!article.contains(block)) continue;
      let group=groups.get(block);
      if(!group) groups.set(block,group={el:block,raw:'',nodes:[]});
      const start=group.raw.length;
      group.raw+=node.data;
      group.nodes.push({node,start,end:group.raw.length});
    }
    return [...groups.values()].map((g,idx)=>{
      const norm=normalized(g.raw);
      return {...g,idx,text:norm.text,map:norm.map,hash:fingerprint(norm.text)};
    }).filter(g=>g.text.length);
  }
  function contextScore(a,b,reverse) {
    if(!a||!b)return 0;
    let count=0;
    for(let i=0;i<Math.min(a.length,b.length);i++){
      if(a[reverse?a.length-1-i:i]!==b[reverse?b.length-1-i:i])break;
      count++;
    }
    return count;
  }
  function findAnchor(rec, groups) {
    if(typeof rec.quote!=='string'||!rec.quote)return null;
    const found=[];
    for(const g of groups){
      for(let at=g.text.indexOf(rec.quote);at>=0;at=g.text.indexOf(rec.quote,at+1)){
        const end=at+rec.quote.length;
        const exact=g.hash===rec.hash && at===rec.at;
        const score=contextScore(rec.before,g.text.slice(Math.max(0,at-36),at),true)+
          contextScore(rec.after,g.text.slice(end,end+36),false);
        found.push({g,at,end,exact,score});
      }
    }
    const exact=found.filter(v=>v.exact);
    // Identical repeated text is not silently assigned to the wrong location.
    if(exact.length===1)return exact[0];
    if(exact.length>1){
      const same=exact.filter(v=>v.g.idx===rec.blockIndex);
      return same.length===1?same[0]:null;
    }
    if(found.length===1){
      const x=found[0];
      return rec.quote.length>=6||x.score>=3?x:null;
    }
    found.sort((a,b)=>b.score-a.score);
    return found.length>1&&found[0].score>=4&&found[0].score>found[1].score?found[0]:null;
  }
  function rawBounds(g,at,end){
    return {start:g.map[at]?.start,end:g.map[end-1]?.end};
  }
  function pieces(g,at,end){
    const raw=rawBounds(g,at,end), out=[];
    if(raw.start===undefined||raw.end===undefined)return out;
    for(const n of g.nodes){
      const a=Math.max(raw.start,n.start), b=Math.min(raw.end,n.end);
      if(b>a) out.push({node:n.node,start:a-n.start,end:b-n.start});
    }
    return out;
  }
  function rangePieces(p){
    const r=document.createRange();r.setStart(p.node,p.start);r.setEnd(p.node,p.end);return r;
  }
  function unwrap(){
    if(nativeHighlight)return;
    for(const el of document.querySelectorAll('span.'+fallbackClass)){
      const p=el.parentNode;
      el.replaceWith(...el.childNodes);
      p?.normalize();
    }
  }
  function render() {
    if(!hasAny()&&!rendered.size)return;
    if(observer&&!nativeHighlight)observer.disconnect();
    unwrap();
    const ranges=[], fallback=new Map(), next=new Map();
    const perKey=new Map();
    for(const a of document.querySelectorAll(SELECTOR)){
      const key=qkey(a); if(!key)continue;
      if(!perKey.has(key))perKey.set(key,read(key));
      const records=perKey.get(key);
      if(!records.length)continue;
      const groups=blocks(a), active=[];
      for(const rec of records){
        const resolved=findAnchor(rec,groups);
        if(!resolved)continue; // changed or ambiguous text is never attached to a different passage
        const pp=pieces(resolved.g,resolved.at,resolved.end);
        if(!pp.length)continue;
        active.push({id:rec.id,...resolved});
        for(const p of pp){
          if(nativeHighlight)ranges.push(rangePieces(p));
          else {if(!fallback.has(p.node))fallback.set(p.node,[]);fallback.get(p.node).push([p.start,p.end]);}
        }
      }
      next.set(a,active);
    }
    if(nativeHighlight)CSS.highlights.set('hvac-red-text',new Highlight(...ranges));
    else {
      for(const [node, intervals] of fallback){
        intervals.sort((a,b)=>a[0]-b[0]);
        const merged=[];
        for(const v of intervals){const last=merged[merged.length-1];if(last&&v[0]<=last[1])last[1]=Math.max(last[1],v[1]);else merged.push([...v]);}
        for(const [start,end] of merged.reverse()){
          if(end<node.length)node.splitText(end);
          const part=start?node.splitText(start):node;
          const span=document.createElement('span');span.className=fallbackClass;
          part.parentNode.insertBefore(span,part);span.append(part);
        }
      }
      if(observer)observer.observe(document.body,{childList:true,subtree:true,characterData:true});
    }
    rendered=next;
  }
  function queueRender(){clearTimeout(renderTimer);renderTimer=setTimeout(render,70);}
  function articleOf(n){return (n?.nodeType===1?n:n?.parentElement)?.closest(SELECTOR);}
  function fragments(range,article) {
    const selections=[];
    for(const g of blocks(article)){
      let start=Infinity,end=-1;
      for(const n of g.nodes){
        if(!range.intersectsNode(n.node))continue;
        const lo=n.node===range.startContainer?range.startOffset:0;
        const hi=n.node===range.endContainer?range.endOffset:n.node.length;
        if(hi<=lo)continue;
        start=Math.min(start,n.start+lo);end=Math.max(end,n.start+hi);
      }
      if(end<=start)continue;
      let at=g.map.findIndex(v=>v.end>start);
      let last=g.map.findIndex(v=>v.start>=end);
      if(last<0)last=g.map.length;
      if(at<0||last<=at)continue;
      while(at<last&&g.text[at]===' ')at++;
      while(last>at&&g.text[last-1]===' ')last--;
      if(last<=at)continue;
      selections.push({g,at,end:last,quote:g.text.slice(at,last)});
    }
    return selections;
  }
  function getSelectionSnapshot(){
    const sel=window.getSelection();
    if(!sel||sel.isCollapsed||sel.rangeCount!==1)return null;
    const range=sel.getRangeAt(0);
    const a=articleOf(range.startContainer), b=articleOf(range.endContainer);
    const key=qkey(a);
    if(!key||a!==b)return null;
    const startEl=range.startContainer.nodeType===1?range.startContainer:range.startContainer.parentElement;
    const endEl=range.endContainer.nodeType===1?range.endContainer:range.endContainer.parentElement;
    if(startEl?.closest(IGNORE)||endEl?.closest(IGNORE))return null;
    const fs=fragments(range,a);
    if(!fs.length)return null;
    return {a,key,fragments:fs,range:range.cloneRange()};
  }
  function hide(){if(bar)bar.hidden=true;selectionSnapshot=null;}
  function screen(){
    const snap=getSelectionSnapshot();
    if(!snap){hide();return;}
    selectionSnapshot=snap;
    const rect=snap.range.getBoundingClientRect();
    if(!rect.width&&!rect.height){hide();return;}
    bar.hidden=false;
    const width=bar.offsetWidth,height=bar.offsetHeight,gap=6,margin=6;
    const visibleTop=Math.max(margin,rect.top);
    const visibleBottom=Math.min(innerHeight-margin,rect.bottom);
    let x,y;
    // Use the empty margin next to the article when possible so no body text
    // is obscured. On narrow screens keep the menu beside or outside selection.
    const articleRect=snap.a.getBoundingClientRect();
    const right= Math.max(rect.right,articleRect.right)+gap;
    const left= Math.min(rect.left,articleRect.left)-gap-width;
    const sideY=Math.min(visibleTop,innerHeight-height-margin);
    const rightFits=right+width<=innerWidth-margin;
    const leftFits=left>=margin;
    if(visibleBottom-visibleTop>0 && (leftFits||rightFits)){
      x=leftFits&&(!rightFits||(rect.left-left-width)<(right-rect.right))?left:right;
      y=sideY;
    }else if(rect.right+gap+width<=innerWidth-margin && visibleBottom-visibleTop>0){
      x=rect.right+gap;y=sideY;
    }else if(rect.left-gap-width>=margin && visibleBottom-visibleTop>0){
      x=rect.left-gap-width;y=sideY;
    }else{
      x=Math.max(margin,Math.min(rect.left,innerWidth-width-margin));
      if(rect.bottom+gap+height<=innerHeight-margin)y=rect.bottom+gap;
      else if(rect.top-gap-height>=margin)y=rect.top-gap-height;
      else{hide();return;}
    }
    // Absolute positioning also works in the question iframe.
    bar.style.left=(scrollX+x)+'px';
    bar.style.top=(scrollY+y)+'px';
  }
  let selecting=false;
  function queueScreen(){clearTimeout(changeTimer);if(!selecting)changeTimer=setTimeout(screen,170);}
  function makeId(){return window.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);}
  function change(remove){
    const snap=selectionSnapshot||getSelectionSnapshot();
    if(!snap||!snap.a.isConnected)return;
    let records=read(snap.key);
    if(remove){
      const gs=blocks(snap.a);
      const selected=fragments(snap.range,snap.a);
      records=records.filter(rec=>{
        const found=findAnchor(rec,gs);
        return !found||!selected.some(s=>s.g.el===found.g.el&&s.at<found.end&&s.end>found.at);
      });
    }else{
      for(const s of snap.fragments){
        if(records.some(r=>r.hash===s.g.hash&&r.at===s.at&&r.quote===s.quote))continue;
        records.push({id:makeId(),quote:s.quote,hash:s.g.hash,at:s.at,blockIndex:s.g.idx,
          before:s.g.text.slice(Math.max(0,s.at-36),s.at),after:s.g.text.slice(s.end,s.end+36)});
      }
    }
    const ok=save(snap.key,records);
    window.getSelection()?.removeAllRanges();
    hide();render();showToast(ok?(remove?'밑줄 삭제됨':'빨간 밑줄 저장됨'):'저장공간에 접근할 수 없어 이번 화면에만 표시됩니다.');
  }
  let toast,toastTimer;
  function showToast(text){
    toast.textContent=text;toast.hidden=false;clearTimeout(toastTimer);
    toastTimer=setTimeout(()=>toast.hidden=true,2000);
  }
  function start(){
    const style=document.createElement('style');
    style.textContent=`
      ::highlight(hvac-red-text){text-decoration:underline solid #e11d24 2px;text-underline-offset:3px;}
      .hvac-user-underline{text-decoration:underline solid #e11d24 2px;text-underline-offset:3px;}
      .hvac-underline-ui[hidden]{display:none!important;}
      .hvac-underline-menu{position:absolute;z-index:2147483000;display:flex;gap:2px;background:#fff;border:1px solid #d0d5dd;box-shadow:0 2px 7px #0002;border-radius:6px;padding:2px;white-space:nowrap;max-width:calc(100vw - 12px);user-select:none;}
      .hvac-underline-menu button{appearance:none;border:0;border-radius:4px;background:#fff;color:#374151;padding:3px 7px;font:600 11px/1.2 system-ui,sans-serif;cursor:pointer;min-height:24px;}
      @media (pointer:coarse){.hvac-underline-menu button{font-size:12px;min-height:32px;padding:4px 8px;}}
      .hvac-underline-menu button:first-child{background:#fff1f2;color:#be123c;text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:3px;}
      .hvac-underline-menu button:hover,.hvac-underline-menu button:focus-visible{background:#e5e7eb;}
      .hvac-underline-hint{font-size:.82rem;line-height:1.45;color:inherit;opacity:.75;margin:.25rem 0 .65rem;}
      .hvac-underline-toast{position:fixed;bottom:18px;left:50%;transform:translateX(-50%);z-index:2147483001;background:#20242c;color:#fff;padding:10px 14px;border-radius:8px;font:14px system-ui,sans-serif;max-width:92vw;pointer-events:none;}
    `;
    document.head.append(style);
    if(window===window.top){
      const main=document.querySelector('main');
      const heading=main?.querySelector('h1');
      if(heading){
        const note=document.createElement('p');note.className='hvac-underline-hint hvac-underline-ui';
        note.textContent='빨간 밑줄: 본문 글자를 드래그(휴대폰은 길게 눌러 선택)한 뒤 ‘밑줄’ 또는 ‘지우기’를 누르세요. 복사하면 메뉴가 사라집니다. 같은 문구는 다른 서브노트 화면에도 표시됩니다.';
        heading.after(note);
      }
    }
    bar=document.createElement('div');bar.className='hvac-underline-menu hvac-underline-ui';bar.hidden=true;
    for(const [label,remove] of [['밑줄',false],['지우기',true]]){
      const button=document.createElement('button');button.type='button';button.textContent=label;button.setAttribute('aria-label',remove?'밑줄 지우기':'빨간 밑줄');button.title=remove?'밑줄 지우기':'빨간 밑줄';
      button.addEventListener('pointerdown',e=>e.preventDefault());
      button.addEventListener('mousedown',e=>e.preventDefault());
      button.addEventListener('click',()=>change(remove));
      bar.append(button);
    }
    document.body.append(bar);
    toast=document.createElement('div');toast.className='hvac-underline-toast hvac-underline-ui';toast.hidden=true;toast.setAttribute('role','status');document.body.append(toast);
    document.addEventListener('selectionchange',queueScreen);
    document.addEventListener('pointerup',()=>{selecting=false;queueScreen();});
    document.addEventListener('pointercancel',()=>{selecting=false;queueScreen();});
    document.addEventListener('copy',()=>{clearTimeout(changeTimer);hide();});
    document.addEventListener('keydown',e=>{if(e.key==='Escape')hide();});
    document.addEventListener('pointerdown',e=>{if(bar.contains(e.target))return;if(e.isPrimary&&e.button===0){selecting=true;clearTimeout(changeTimer);hide();}else if(!getSelectionSnapshot())hide();});
    window.addEventListener('resize',()=>{if(window.getSelection()?.toString())queueScreen();});
    window.addEventListener('scroll',()=>{if(!bar.hidden)queueScreen();},{passive:true});
    window.addEventListener('storage',e=>{if(e.key===null||e.key.startsWith(PREFIX))queueRender();});
    window.addEventListener('pageshow',queueRender);
    observer=new MutationObserver(records=>{
      if(records.some(r=>{
        if(r.target.parentElement?.closest('.hvac-underline-ui'))return false;
        if(r.type==='characterData')return !!articleOf(r.target);
        return [...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1&&(n.matches?.(SELECTOR)||n.querySelector?.(SELECTOR)))||!!articleOf(r.target);
      }))queueRender();
    });
    observer.observe(document.body,{childList:true,subtree:true,characterData:true});
    render();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});
  else start();
})();
