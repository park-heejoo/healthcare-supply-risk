/* Layout only. The research data, analysis state and map projection are untouched. */
(function () {
  'use strict';
  const WIDTH = 1701, HEIGHT = 1020;
  function fit(width, height) {
    // Match the original 90px vertical inset at 1920 × 1200. On shorter
    // desktops, spend more of the viewport on the canvas without deforming it.
    const inset = Math.max(18, Math.min(90, (height - 660) / 6));
    const scale = Math.max(.05, Math.min((width - inset * 2) / WIDTH, (height - inset * 2) / HEIGHT));
    // At the tested smallest desktop, 18px text would otherwise be ~12.9px.
    // Raise only typography to a 14px reading target, with a 3px logical cap.
    const reading = scale < .8 ? Math.min(3, Math.max(0, 14 / scale - 18)) : 0;
    return { width: WIDTH, height: HEIGHT, inset, scale, reading };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { fit };
  if (typeof document === 'undefined') return;
  let pending = 0;
  function update() {
    const f = fit(window.innerWidth, window.innerHeight), root = document.documentElement;
    root.style.setProperty('--frame-scale', f.scale);
    root.style.setProperty('--readability-adjust', `${f.reading}px`);
    root.classList.toggle('frame-small', f.reading > 0);
    root.classList.add('frame-ready');
    const frame = document.querySelector('.app-frame');
    if (frame) frame.dataset.frameFit = JSON.stringify(f);
    // CSS transforms do not notify ResizeObserver; refresh map bounds via the
    // existing presentation-change hook. Selection, year and zoom stay intact.
    document.dispatchEvent(new CustomEvent('design:change'));
  }
  window.addEventListener('resize', () => {
    cancelAnimationFrame(pending);
    pending = requestAnimationFrame(update);
  });
  update();
})();
