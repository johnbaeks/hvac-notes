(()=>{"use strict";
const d=document,root=d.documentElement,main=d.querySelector("main");if(!main)return;
const get=(k,f)=>{try{return localStorage.getItem(k)||f}catch{return f}},set=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
let size=Number(get("hvac-font","16"));root.style.setProperty("--study-font",size+"px");let theme=get("hvac-theme","auto");if(theme!=="auto")root.dataset.theme=theme;
const el=(tag,txt,cls)=>{let e=d.createElement(tag);if(txt)e.textContent=txt;if(cls)e.className=cls;return e};
const bar=el("div","","study-tools");
const button=(label,fn)=>{let b=el("button",label);b.type="button";b.addEventListener("click",fn);bar.append(b);return b};
let search=d.querySelector("#search");
const articles=[...d.querySelectorAll('article[id^="q"]')],isChapter=articles.length>0;
if(!search){search=el("input");search.type="search";search.placeholder="전체 문제 제목 · 내용 검색";search.setAttribute("aria-label","전체 검색");}else search.setAttribute("aria-label","Chapter 검색");
bar.append(search);
const freq=el("select");freq.setAttribute("aria-label","기출 빈도");for(const v of ["전체 빈도","최상","상","중","하","미확인"]){let o=el("option",v);o.value=v;freq.append(o)}bar.append(freq);
button("A−",()=>{size=Math.max(13,size-1);root.style.setProperty("--study-font",size+"px");set("hvac-font",size)});
button("A+",()=>{size=Math.min(24,size+1);root.style.setProperty("--study-font",size+"px");set("hvac-font",size)});
const themeBtn=button("화면: "+({auto:"자동",light:"밝게",dark:"어둡게"}[theme]||"자동"),()=>{theme=theme==="auto"?"light":theme==="light"?"dark":"auto";if(theme==="auto")delete root.dataset.theme;else root.dataset.theme=theme;set("hvac-theme",theme);themeBtn.textContent="화면: "+({auto:"자동",light:"밝게",dark:"어둡게"}[theme])});
const count=el("span","","study-count");bar.append(count);
const title=main.querySelector("h1");title.after(bar);
let saved;try{saved=JSON.parse(get("hvac-bookmarks","[]"))}catch{saved=[]}
const onlySaved=button("즐겨찾기",()=>{showSaved=!showSaved;onlySaved.setAttribute("aria-pressed",String(showSaved));run()});let showSaved=false;
const path=location.pathname.split("/").pop()||"index.html";
const norm=s=>s.toLowerCase().replace(/\s+/g," ").trim();
let entries=[];
const frequency=a=>{if(a.dataset.frequency)return a.dataset.frequency;const p=[...a.querySelectorAll("pre,p.frequency")].find(p=>/^기출 빈도:/.test(p.textContent));return p?.textContent.match(/^기출 빈도:\s*(최상|상|중|하)/)?.[1]||"미확인"};
for(const a of d.querySelectorAll("article")){
 for(const p of a.querySelectorAll("pre")){const t=p.textContent;if(/^•/.test(t))p.classList.add("bullet");if(/^기출 빈도:/.test(t))p.classList.add("frequency");if(/^[^:]{1,30}\s*:\s*.+\[[^\]]+\]$/.test(t))p.classList.add("symbol")}
 for(const tr of a.querySelectorAll("tr")){const cells=[...tr.cells];if(cells.at(-1)?.textContent.trim()==="필수 암기"&&cells.length>=3){cells[1].classList.add("marked");cells.at(-1).classList.add("marked")}}
 for(const table of a.querySelectorAll("table")){const row=table.rows[0];if(!row)continue;const text=row.cells[0]?.textContent.trim();if(["암기 방법","법칙","과정","구분","회차","물리량","항목","기호","문제","종류","방식","비교 항목"].includes(text)){for(const c of [...row.cells]){const th=el("th");th.innerHTML=c.innerHTML;th.scope="col";c.replaceWith(th)}}}
}
let results=el("div","","panel study-results");results.hidden=true;bar.after(results);
if(isChapter){
 for(let i=0;i<articles.length;i++){const a=articles[i],key=path+"#"+a.id;const b=el("button",saved.includes(key)?"★ 저장됨":"☆ 저장","bookmark");b.type="button";b.setAttribute("aria-pressed",String(saved.includes(key)));a.querySelector("h2").before(b);b.onclick=()=>{saved=saved.includes(key)?saved.filter(x=>x!==key):[...saved,key];set("hvac-bookmarks",JSON.stringify(saved));b.textContent=saved.includes(key)?"★ 저장됨":"☆ 저장";b.setAttribute("aria-pressed",String(saved.includes(key)));run()};const n=el("div","","study-nav");if(i>0){const l=el("a","← 이전 문제");l.href="#"+articles[i-1].id;n.append(l)}if(i<articles.length-1){const l=el("a","다음 문제 →");l.href="#"+articles[i+1].id;n.append(l)}const l=el("a","문제 목차");l.href="#study-toc";n.append(l);a.append(n)}
 const toc=d.querySelector(".toc");if(toc)toc.id="study-toc";
 entries=articles.map(a=>({a,key:path+"#"+a.id,title:a.querySelector("h2").textContent,freq:frequency(a),body:norm(a.textContent)}));
}else if(path!=="constants.html"){
 fetch("search-index.json").then(r=>{if(!r.ok)throw Error();return r.json()}).then(data=>{entries=data;run()}).catch(()=>{count.textContent="전체 검색 색인 로드 실패"});
}else{freq.hidden=true;onlySaved.hidden=true;entries=[...d.querySelectorAll("article")].map(a=>({a,key:path+"#"+a.id,title:a.querySelector("h2").textContent,freq:"미확인",body:norm(a.textContent)}))}
function run(){const q=norm(search.value),terms=q.split(" ").filter(Boolean),f=freq.value;const match=e=>(!showSaved||saved.includes(e.key))&&(f==="전체 빈도"||e.freq===f)&&terms.every(t=>e.body.includes(t)||norm(e.title).includes(t));let found=entries.filter(match);
 if(isChapter||path==="constants.html"){for(const e of entries)e.a.classList.toggle("hidden",!match(e));let intro=d.querySelector("article#intro");if(intro)intro.classList.toggle("hidden",!!q||showSaved||f!=="전체 빈도");count.textContent=found.length+" / "+entries.length+(isChapter?"문제":"항목");for(const l of d.querySelectorAll('.toc a[href^="#q"]')){const e=entries.find(e=>e.key.endsWith(l.getAttribute("href")));l.classList.toggle("hidden",!!e&&!match(e))}}
 else{let active=!!q||showSaved||f!=="전체 빈도";results.hidden=!active;results.replaceChildren();count.textContent=entries.length?"전체 "+entries.length+"문제":"";if(active){results.append(el("h2","검색 결과 "+found.length+"문제"));for(const e of found){let a=el("a",e.chapter+" · "+e.title);a.href=e.key;let sm=el("small","기출 빈도: "+e.freq);a.append(sm);results.append(a)}if(!found.length)results.append(el("p","일치하는 문제가 없습니다."))}}
}
search.addEventListener("input",run);freq.addEventListener("change",run);run();

/* Original-page cross-reference and cautious formatting */
const isConstants=path==="constants.html";
const sourceType=isConstants?"constants":"part1";
function sourceLink(first,last,back,label){
 const a=el("a",label,"source-link");
 const p=new URLSearchParams({doc:sourceType,p:String(first),end:String(last),back});
 a.href="original.html?"+p.toString();return a;
}
if(isChapter||isConstants){
 for(const a of d.querySelectorAll("article")){
  const nums=[...a.querySelectorAll(".page")].map(p=>Number(p.textContent.match(/(\d+)쪽/)?.[1])).filter(Boolean);
  if(!nums.length)continue;
  if(a.querySelector(".source-section details"))continue;
  const row=el("div","","source-row");
  row.append(sourceLink(nums[0],nums[nums.length-1],path+"#"+a.id,"원본 보기 · "+nums[0]+(nums.length>1?"–"+nums[nums.length-1]:"")+"쪽"));
  const small=el("span","PDF 기준 수식·도식·강조 확인","note");row.append(small);a.querySelector("h2").after(row);
  for(const p of a.querySelectorAll(".page")){const n=Number(p.textContent.match(/(\d+)쪽/)?.[1]);if(n)p.append(sourceLink(n,n,path+"#"+a.id,"이 쪽 원본"))}
  for(const table of a.querySelectorAll("table")){
   const rows=[...table.rows];if(rows.length<2)continue;
   const cols=rows[0].cells.length;
   if(rows.some(r=>r.cells.length!==cols)){
    table.classList.add("needs-review");
    const warning=el("p","표의 열 수가 원본과 다를 수 있습니다. 위 원본 보기에서 확인하세요.","table-review");
    table.closest(".table-wrap")?.before(warning);
   }
  }
  const seen=new Set();for(const pre of a.querySelectorAll("pre")){
   let t=pre.textContent.trim();if(/^제1편 CH\d+\./.test(t)||/^Question \d+\./.test(t)){pre.classList.add("duplicate-heading")}
   if(/^기출 빈도:/.test(t)&&!seen.has("frequency")){seen.add("frequency");pre.classList.add("first-frequency")}
  }
 }
}else{
 const panel=el("div","","panel original-entry");const h=el("h2","원본 자료 대조");panel.append(h,el("p","원본 PDF의 공식, 도식, 표, 하이라이트를 그대로 확인할 수 있습니다.","note"),sourceLink(1,501,"index.html","제1편 원본 보기"));
 const a=el("a","계산 암기노트 원본 보기","source-link");a.href="original.html?doc=constants&p=1&end=8&back=index.html";panel.append(a);main.querySelector("footer")?.before(panel);
}

const top=el("a","↑ 위로","study-top");top.href="#";top.setAttribute("aria-label","맨 위로 이동");d.body.append(top);
})();