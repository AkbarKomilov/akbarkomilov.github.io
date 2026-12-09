/* Kali Linux — UX quvvat paketi: scroll progress, yuqoriga qaytish,
   oflayn banner va xatolik toast'i. Barcha sahifalarda ishlaydi. */
(function () {
  'use strict';

  var reduce = false;
  try {
    reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch (e) {}

  function t(key, fallback) {
    try {
      var I = window.I18N;
      if (I && typeof I.t === 'function') {
        var value = I.t(key);
        if (value && value !== key) return value;
      }
    } catch (e) {}
    return fallback;
  }

  function el(tag, cls) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    return node;
  }

  /* 1. Scroll progress bar */
  var bar = el('div', 'scroll-progress');
  bar.setAttribute('aria-hidden', 'true');
  var fill = el('span', 'scroll-progress__fill');
  bar.appendChild(fill);
  document.body.appendChild(bar);

  /* 2. Offline banner */
  var banner = el('div', 'net-banner');
  banner.setAttribute('role', 'status');
  banner.textContent = t('powerOffline', "Siz oflaynsiz — sayt keshdan ishlaydi");
  document.body.appendChild(banner);

  /* 4. Error toast */
  var toast = el('div', 'err-toast');
  toast.setAttribute('role', 'alert');
  toast.innerHTML = '<strong></strong><span></span><button type="button" aria-label="Yopish">\u00d7</button>';
  toast.querySelector('strong').textContent = t('powerError', 'Kutilmagan xatolik');
  toast.querySelector('span').textContent = t('powerErrorHint', "Sahifani yangilab ko'ring");
  document.body.appendChild(toast);

  var closeBtn = toast.querySelector('button');
  closeBtn.addEventListener('click', function () { toast.classList.remove('is-visible'); });

  var errorShown = false;
  function showError() {
    if (errorShown) return;
    errorShown = true;
    toast.classList.add('is-visible');
  }

  window.addEventListener('error', function (event) {
    var message = (event && event.message) || '';
    if (!message) return;
    if (/ResizeObserver|Script error|AbortError/i.test(message)) return;
    showError();
  });

  window.addEventListener('unhandledrejection', function (event) {
    var reason = event && event.reason;
    var message = (reason && reason.message) || '';
    if (!message) return;
    if (/AbortError|NetworkError|Failed to fetch|The operation was aborted/i.test(message)) return;
    showError();
  });

  /* 5. Scroll handler */
  var ticking = false;

  function update() {
    ticking = false;
    var doc = document.documentElement;
    var max = doc.scrollHeight - window.innerHeight;
    var y = window.scrollY || doc.scrollTop || 0;
    var pct = max > 0 ? Math.min(100, Math.max(0, (y / max) * 100)) : 0;
    fill.style.width = pct + '%';
    var show = y > 600;
    top.classList.toggle('is-visible', show);
    top.tabIndex = show ? 0 : -1;
  }

  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(update);
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  update();

  /* 6. Network status */
  function net() {
    banner.classList.toggle('is-visible', !navigator.onLine);
  }

  window.addEventListener('online', net);
  window.addEventListener('offline', net);
  net();
})();
