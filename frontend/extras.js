/* WEBO extras: scroll-to-top + reading progress bar. Purely additive. */
(function () {
  function init() {
    // --- Scroll-to-top button ---
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'webo-top-btn';
    btn.setAttribute('aria-label', 'Back to top');
    btn.textContent = '↑';
    document.body.appendChild(btn);
    btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

    // --- Progress bar ---
    const bar = document.createElement('div');
    bar.className = 'webo-progress';
    document.body.appendChild(bar);

    const onScroll = () => {
      const y = window.scrollY;
      btn.classList.toggle('is-visible', y > 400);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = `scaleX(${max > 0 ? Math.min(y / max, 1) : 0})`;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
