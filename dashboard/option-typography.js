/* Native option menus are painted outside the transformed app canvas. */
(function () {
  'use strict';
  function refresh() {
    const frame = document.querySelector('.app-frame');
    if (!frame) return;
    const scale = frame.getBoundingClientRect().width / frame.offsetWidth;
    document.querySelectorAll('.app-frame select').forEach(select => {
      const size = parseFloat(getComputedStyle(select).fontSize) * scale;
      select.style.setProperty('--option-rendered-size', size + 'px');
    });
  }
  let pending;
  const schedule = () => { cancelAnimationFrame(pending); pending = requestAnimationFrame(refresh); };
  new MutationObserver(schedule).observe(document.querySelector('.app-frame'), {childList:true,subtree:true});
  document.addEventListener('design:change', schedule);
  document.addEventListener('medical:render', schedule);
  window.addEventListener('resize', schedule);
  schedule();
})();
