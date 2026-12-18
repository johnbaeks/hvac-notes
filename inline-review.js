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