/* Mobile bo'limi: qurilma tanlash + checklist (localStorage) */
(function () {
  'use strict';
  var CHECK_KEY = 'kali_mobile_checks';
  var DEVICE_KEY = 'kali_mobile_device';
  var DEVICES = {
    pinephone:    { name: 'Pine64 PinePhone', file: 'kali-nethunterpro-2026.3-pinephone.tar.gz', note: {uz:'Tow-Boot + MicroSD tavsiya etiladi. Rasmiy Pine64 mainline obraz.', ru:'Рекомендуется Tow-Boot + MicroSD. Официальный образ Pine64 mainline.', en:'Tow-Boot + MicroSD recommended. Official Pine64 mainline image.'} },
    pinephonepro: { name: 'Pine64 PinePhone Pro', file: 'kali-nethunterpro-2026.3-pinephonepro.tar.gz', note: {uz:'Tow-Boot + MicroSD. PinePhone Pro uchun rasmiy obraz.', ru:'Tow-Boot + MicroSD. Официальный образ для PinePhone Pro.', en:'Tow-Boot + MicroSD. Official image for PinePhone Pro.'} },
    pinetab:      { name: 'Pine64 PineTab', file: 'kali-nethunterpro-2026.3-pinetab.tar.gz', note: {uz:'PineTab uchun rasmiy NetHunter Pro obrazi.', ru:'Официальный образ NetHunter Pro для PineTab.', en:'Official NetHunter Pro image for PineTab.'} },
    sdm845:       { name: 'Snapdragon 845 (OnePlus 6/6T, Poco F1, SHIFT6mq)', file: 'kali-nethunterpro-2026.3-sdm845.tar.gz', note: {uz:'Qualcomm mainline qurilmalar. Qurilma modeliga mos branch/yo‘riqnomani rasmiy docs’dan tekshiring.', ru:'Устройства Qualcomm mainline. Проверьте ветку/инструкцию для вашей модели в официальной документации.', en:'Qualcomm mainline devices. Check the exact model instructions in official docs.'} },
    sm7225:       { name: 'Snapdragon 750G (Fairphone 4, Mi 10T Lite)', file: 'kali-nethunterpro-2026.3-sm7225.tar.gz', note: {uz:'Qo‘llab-quvvatlanadigan modelni rasmiy ro‘yxatdan aniqlang.', ru:'Уточните поддерживаемую модель в официальном списке.', en:'Confirm your exact model in the official supported list.'} },
    sm7325:       { name: 'Snapdragon 778G (Nothing Phone 1, Poco X5 Pro)', file: 'kali-nethunterpro-2026.3-sm7325.tar.gz', note: {uz:'Model mosligini rasmiy docs orqali tekshiring.', ru:'Проверьте совместимость модели в официальной документации.', en:'Verify model compatibility in official docs.'} },
    sm8350:       { name: 'Snapdragon 888 (OnePlus 8T, Poco F3)', file: 'kali-nethunterpro-2026.3-sm8350.tar.gz', note: {uz:'Model mosligini rasmiy docs orqali tekshiring.', ru:'Проверьте совместимость модели в официальной документации.', en:'Verify model compatibility in official docs.'} },
    sc7280:       { name: 'Snapdragon 7c Gen 2 (SC7280)', file: 'kali-nethunterpro-2026.3-sc7280.tar.gz', note: {uz:'SC7280 qurilmalari uchun rasmiy obraz.', ru:'Официальный образ для устройств SC7280.', en:'Official image for SC7280 devices.'} },
    amd64:        { name: 'AMD64 (testing/VM)', file: 'kali-nethunterpro-2026.3-amd64.tar.gz', note: {uz:'Sinov/VM uchun. Telefon uchun emas.', ru:'Для тестов/VM. Не для телефона.', en:'For testing/VM. Not for phones.'} }
  };
  var BASE = 'https://kali.download/nethunterpro-images/kali-2026.3/';
  var DOCS = 'https://www.kali.org/docs/nethunter-pro/';

  function lang() { return (document.documentElement.lang || 'uz').toLowerCase(); }
  function t(uz, ru, en) { var l = lang(); return l === 'ru' ? ru : (l === 'en' ? en : uz); }
  function getChecks() { try { return JSON.parse(localStorage.getItem(CHECK_KEY) || '{}') || {}; } catch (e) { return {}; } }
  function setChecks(v) { try { localStorage.setItem(CHECK_KEY, JSON.stringify(v)); } catch (e) {} }

  function renderDevice() {
    var sel = document.getElementById('mobileDeviceSelect');
    var out = document.getElementById('mobileDeviceResult');
    if (!sel || !out) return;
    var id = sel.value || 'pinephone';
    try { localStorage.setItem(DEVICE_KEY, id); } catch (e) {}
    var d = DEVICES[id] || DEVICES.pinephone;
    var l = lang();
    var note = (d.note && (d.note[l] || d.note.uz)) || '';
    var file = d.file;
    out.innerHTML = '<div class="mobile-device-result__name">' + esc(d.name) + '</div>' +
      '<p class="mobile-device-result__note">' + esc(note) + '</p>' +
      '<div class="mobile-device-result__actions">' +
        '<a class="btn btn--red btn--sm" href="' + BASE + encodeURIComponent(file) + '" target="_blank" rel="noopener noreferrer">' + esc(t('Image yuklab olish','Скачать образ','Download image')) + '</a>' +
        '<a class="btn btn--ghost btn--sm" href="' + BASE + 'SHA256SUMS" target="_blank" rel="noopener noreferrer">SHA256SUMS</a>' +
        '<a class="btn btn--ghost btn--sm" href="' + DOCS + '" target="_blank" rel="noopener noreferrer">' + esc(t('Hujjatlar','Документация','Docs')) + '</a>' +
      '</div>' +
      '<div class="mobile-device-result__file"><span>' + esc(t('Fayl:','Файл:','File:')) + '</span> <code>' + esc(file) + '</code></div>';
  }

  function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

  function renderChecks() {
    var box = document.getElementById('mobileChecklist');
    if (!box) return;
    var data = getChecks();
    var inputs = box.querySelectorAll('[data-mobile-check]');
    var done = 0;
    inputs.forEach(function (inp) {
      var k = inp.getAttribute('data-mobile-check');
      inp.checked = !!data[k];
      if (inp.checked) done++;
    });
    var total = inputs.length || 1;
    var text = document.getElementById('mobileChecklistText');
    var bar = document.getElementById('mobileChecklistBar');
    if (text) text.textContent = done + '/' + total;
    if (bar) bar.style.width = Math.round(done / total * 100) + '%';
  }

  function renderNews() {
    var grid = document.getElementById('mobileNewsGrid');
    if (!grid) return;
    fetch('content/mobile-news.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : []; }).then(function (items) {
      if (!Array.isArray(items) || !items.length) return;
      var l = lang();
      grid.innerHTML = items.slice(0, 4).map(function (it) {
        var title = (it.title && (it.title[l] || it.title.uz)) || '';
        var desc = (it.desc && (it.desc[l] || it.desc.uz)) || '';
        var date = it.date || '';
        var tag = it.tag ? (' · ' + it.tag) : '';
        return '<a class="news-card" href="' + esc(it.url || '#') + '" target="_blank" rel="noopener noreferrer">' +
          '<span class="news-card__meta">' + esc(date) + tag + ' · kali.org</span>' +
          '<strong>' + esc(title) + '</strong>' +
          '<span>' + esc(desc) + '</span></a>';
      }).join('');
    }).catch(function () {});
  }

  function init() {
    var sel = document.getElementById('mobileDeviceSelect');
    if (sel) {
      try { var saved = localStorage.getItem(DEVICE_KEY); if (saved && DEVICES[saved]) sel.value = saved; } catch(e) {}
      sel.addEventListener('change', renderDevice);
      renderDevice();
    }
    var box = document.getElementById('mobileChecklist');
    if (box) {
      box.addEventListener('change', function (e) {
        var inp = e.target.closest('[data-mobile-check]');
        if (!inp) return;
        var data = getChecks();
        data[inp.getAttribute('data-mobile-check')] = !!inp.checked;
        setChecks(data);
        renderChecks();
      });
      renderChecks();
    }
    renderNews();
    document.addEventListener('langchange', function () { renderDevice(); renderNews(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
