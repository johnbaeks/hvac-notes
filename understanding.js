(() => {
 document.addEventListener('click', (event) => {
   const x = event.target;
   if (!(x instanceof Element)) return;
   const control = x.closest('.hvac-under-exam-jump');
   if (!control) return;
   const ref = control.closest('article')?.querySelector('.hvac-under-ref');
   const head = ref?.querySelector('[data-under-exam]');
   if (!head) return;
   ref.open = true;
   requestAnimationFrame(() => {
     head.focus({preventScroll:true});
     head.scrollIntoView({block:'start'});
   });
 });
})();