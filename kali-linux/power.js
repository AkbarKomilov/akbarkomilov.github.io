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

  /* 5. Scroll handler */
  var ticking = false;

  function update() {
    ticking = false;
    var doc = document.documentElement;
    var max = doc.scrollHeight - window.innerHeight;
    var y = window.scrollY || doc.scrollTop || 0;
    var pct = max > 0 ? Math.min(100, Math.max(0, (y / max) * 100)) : 0;
    fill.style.width = pct + '%';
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

  /* 5. Escape: hamma joyda ishonchli ishlashi */
  function inDialog(node) {
    for (var el = node; el && el !== document.body; el = el.parentElement) {
      if (!el || !el.getAttribute) continue;
      if (el.tagName === 'DIALOG' && el.open) return true;
      var role = el.getAttribute('role');
      if ((role === 'dialog' || el.getAttribute('aria-modal') === 'true') && !el.hidden && el.getAttribute('aria-hidden') !== 'true') return true;
      if (el.classList && (el.classList.contains('modal') || el.classList.contains('drawer') || el.classList.contains('palette'))) {
        if (!el.hidden && el.style.display !== 'none') return true;
      }
    }
    return false;
  }

  function closeTopOverlay() {
    var selectors = ['#palette:not([hidden])', '#examplesDrawer:not([hidden])', '#favDrawer:not([hidden])', '#modal:not([hidden])', '#uxPrintOverlay:not([hidden])', '#kaliHelpDialog:not([hidden])'];
    for (var i = 0; i < selectors.length; i++) {
      var el = document.querySelector(selectors[i]);
      if (!el) continue;
      var close = el.querySelector('#paletteClose, #examplesClose, #favClose, #modalClose, #uxPrintClose, #kaliHelpClose, .modal__close, .drawer__close, [data-close]');
      if (close) { close.click(); return true; }
      el.hidden = true;
      return true;
    }
    var openDialog = document.querySelector('dialog[open]');
    if (openDialog) { try { openDialog.close(); } catch (e) { openDialog.removeAttribute('open'); } return true; }
    return false;
  }

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var node = e.target;
    var tag = node && node.tagName ? node.tagName.toLowerCase() : '';
    var isField = tag === 'input' || tag === 'textarea' || (node && node.isContentEditable);

    // 1) Input/textarea ichida: avval qiymatni tozalash
    if (isField && tag !== 'textarea' && !node.isContentEditable) {
      var type = (node.getAttribute('type') || 'text').toLowerCase();
      var isTextLike = ['checkbox','radio','range','button','submit','file','hidden'].indexOf(type) === -1;
      var palette = document.getElementById('palette');
      var inPalette = palette && !palette.hidden && palette.contains(node);
      // palette: Esc har doim yopadi (app.js ham ishlaydi) - tozalashni majburlamaymiz
      if (inPalette) return;
      // modal/drawer ichidagi input: bo'sh bo'lsa dialog yopilishiga ruxsat, qiymat bo'lsa tozala
      if (isTextLike && node.value) {
        node.value = '';
        try { node.dispatchEvent(new Event('input', { bubbles: true })); } catch (err) {}
        try { node.dispatchEvent(new Event('change', { bubbles: true })); } catch (err) {}
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      if (isTextLike && !node.value) {
        if (inDialog(node)) return; // dialog close handler o'zi yopadi
        try { node.blur(); } catch (err) {}
        e.preventDefault();
        return;
      }
    }

    // 2) Textarea: Esc blur
    if (tag === 'textarea' && !e.defaultPrevented) {
      try { node.blur(); } catch (err) {}
      e.preventDefault();
      return;
    }

    // 3) Overlay ochiq bo'lsa - yopish (fallback)
    if (!e.defaultPrevented) {
      if (closeTopOverlay()) {
        e.preventDefault();
      }
    }
  }, true);
})();
