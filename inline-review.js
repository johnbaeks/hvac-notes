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
