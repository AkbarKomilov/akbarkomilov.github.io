/* Buyruqlarni taqqoslash: ikkita buyruqni yonma-yon ko'rsatadi.
 * Mavjud ma'lumotlardan (LINUX_COMMANDS / CATEGORIES) foydalanadi, tarmoqqa chiqmaydi. */
(function () {
  'use strict';

  var KEY = 'kali_compare';
  var LANGS = ['uz', 'ru', 'en'];
  var urlSynced = false;

  function $(sel) { return document.querySelector(sel); }
  function byId(id) { return document.getElementById(id); }
  function commands() { return Array.isArray(window.LINUX_COMMANDS) ? window.LINUX_COMMANDS : []; }
  function categories() { return Array.isArray(window.CATEGORIES) ? window.CATEGORIES : []; }
  function lang() {
    var l = window.I18N && window.I18N.getLang ? window.I18N.getLang() : 'uz';
    return LANGS.indexOf(l) === -1 ? 'uz' : l;
  }
  function t(key) {
    if (window.I18N && typeof window.I18N.t === 'function') {
      var value = window.I18N.t(key);
      if (value && value !== key) return value;
    }
    return key;
  }
  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function local(obj) {
    if (!obj) return '';
    if (typeof obj === 'string') return obj;
    var l = lang();
    return obj[l] || obj.uz || obj.ru || obj.en || '';
  }
  function catName(id) {
    var list = categories();
    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i].id === id) return local(list[i]);
    }
    return id || '—';
  }
  function find(id) {
    var list = commands();
    for (var i = 0; i < list.length; i++) {
      if (list[i] && (list[i].id === id || list[i].name === id)) return list[i];
    }
    return null;
  }
  function store(value) {
    try {
      if (value === undefined) {
        var raw = localStorage.getItem(KEY);
        return raw ? JSON.parse(raw) : null;
      }
      localStorage.setItem(KEY, JSON.stringify(value));
    } catch (e) { /* private mode */ }
    return null;
  }
  function chosen(preferUrl) {
    var fromUrl = preferUrl ? readUrlPair() : null;
    var saved = store();
    var left = (fromUrl && fromUrl.left) || (saved && saved.left && find(saved.left) ? saved.left : '');
    var right = (fromUrl && fromUrl.right) || (saved && saved.right && find(saved.right) ? saved.right : '');
    var list = commands();
    if (!left) left = find('ls') ? 'ls' : (list[0] && list[0].id);
    if (!right) right = find('grep') ? 'grep' : (list[1] && list[1].id);
    if (left === right) {
      var other = list.filter(function (c) { return c && c.id !== left; })[0];
      if (other) right = other.id;
    }
    return { left: left || '', right: right || '' };
  }
  function save(left, right) { store({ left: left, right: right }); }

  function readUrlPair() {
    try {
      var u = new URL(location.href);
      var q = u.searchParams.get('cmp') || '';
      if (!q && location.hash.indexOf('#compare=') === 0) q = location.hash.slice(9);
      if (!q) return null;
      var parts = q.split(/[,:+|]/).map(function (x) { return decodeURIComponent(x.trim()); }).filter(Boolean);
      if (parts.length < 2) return null;
      var left = find(parts[0]) ? parts[0] : (find(parts[0].toLowerCase()) ? parts[0].toLowerCase() : '');
      var right = find(parts[1]) ? parts[1] : (find(parts[1].toLowerCase()) ? parts[1].toLowerCase() : '');
      if (left && right && left !== right) return { left: left, right: right };
    } catch (e) {}
    return null;
  }

  function writeUrlPair(left, right) {
    try {
      var u = new URL(location.href);
      u.searchParams.set('cmp', left + ',' + right);
      var hash = location.hash || '';
      // Boshqa hashlarni (masalan #cmd=...) buzmaymiz.
      history.replaceState(null, '', u.pathname + u.search + hash);
    } catch (e) {}
  }

  function setPair(leftId, rightId) {
    var left = byId('cmpLeft');
    var right = byId('cmpRight');
    if (left && find(leftId)) left.value = leftId;
    if (right && find(rightId)) right.value = rightId;
    save(left ? left.value : leftId, right ? right.value : rightId);
    render(false, true);
  }

  function compareWith(id) {
    var cmd = find(id);
    if (!cmd) return;
    var pick = chosen();
    var left = pick.left;
    var right = pick.right;
    if (left === cmd.id) { render(); return; }
    if (right === cmd.id) { right = left; left = cmd.id; }
    else { right = left; left = cmd.id; }
    if (left === right) {
      var other = commands().filter(function (c) { return c && c.id !== left; })[0];
      if (other) right = other.id;
    }
    setPair(left, right);
    var section = byId('compare');
    if (section) {
      var reduce = false;
      try { reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) {}
      section.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    }
  }

  function fillSelects() {
    var left = byId('cmpLeft');
    var right = byId('cmpRight');
    if (!left || !right) return;
    var groups = categories().filter(function (c) { return c && c.id && c.id !== 'all'; });
    var byCat = {};
    commands().forEach(function (c) {
      if (!c || !c.id) return;
      var cat = c.category || 'other';
      if (!byCat[cat]) byCat[cat] = [];
      byCat[cat].push(c);
    });
    Object.keys(byCat).forEach(function (cat) {
      byCat[cat].sort(function (a, b) { return String(a.name || a.id).localeCompare(String(b.name || b.id)); });
    });
    var html = '';
    groups.forEach(function (cat) {
      var list = byCat[cat.id];
      if (!list || !list.length) return;
      html += '<optgroup label="' + esc(local(cat)) + '">' + list.map(function (c) {
        return '<option value="' + esc(c.id) + '">' + esc(c.name || c.id) + '</option>';
      }).join('') + '</optgroup>';
    });
    /* Kategoriyasi noma'lum buyruqlar ham yo'qolib qolmasin. */
    var known = {};
    groups.forEach(function (cat) { known[cat.id] = true; });
    var rest = commands().filter(function (c) { return c && c.id && !known[c.category || 'other']; })
      .sort(function (a, b) { return String(a.name || a.id).localeCompare(String(b.name || b.id)); });
    if (rest.length) {
      html += '<optgroup label="' + esc(catName('other')) + '">' + rest.map(function (c) {
        return '<option value="' + esc(c.id) + '">' + esc(c.name || c.id) + '</option>';
      }).join('') + '</optgroup>';
    }
    left.innerHTML = html;
    right.innerHTML = html;
    var pick = chosen(true);
    left.value = pick.left;
    right.value = pick.right;
  }

  function optionsHtml(c) {
    var opts = Array.isArray(c.options) ? c.options.slice(0, 5) : [];
    if (!opts.length) return '<span class="cmp-muted">' + esc(t('cmpNo')) + '</span>';
    return '<div class="cmp-flags">' + opts.map(function (o) {
      return '<span class="cmp-flag"><code>' + esc(o.flag) + '</code> ' + esc(local(o)) + '</span>';
    }).join('') + (c.options.length > opts.length ? '<span class="cmp-muted">+' + (c.options.length - opts.length) + '</span>' : '') + '</div>';
  }

  function exampleOf(c) {
    if (c.examples && c.examples.length) return c.examples[0].cmd || '';
    return c.syntax || c.name || '';
  }

  function cardHtml(c) {
    var syntax = c.syntax || c.name || '';
    var example = exampleOf(c);
    var caution = c.category === 'pentest' || c.category === 'network';
    return '<article class="cmp-card" data-cmp-id="' + esc(c.id) + '">' +
      '<div class="cmp-card__head">' +
        '<code class="cmp-card__name">' + esc(c.name || c.id) + '</code>' +
        '<div class="cmp-card__actions">' +
          '<button type="button" class="mini-btn" data-open="' + esc(c.id) + '">' + esc(t('cmpOpen')) + '</button>' +
          '<button type="button" class="mini-btn" data-copy="' + esc(syntax) + '">' + esc(t('cmpCopy')) + '</button>' +
          '<button type="button" class="mini-btn" data-term-fill="' + esc(example) + '">⌨ ' + esc(t('cmpTerm')) + '</button>' +
        '</div>' +
      '</div>' +
      '<dl class="cmp-dl">' +
        '<div><dt>' + esc(t('cmpCategory')) + '</dt><dd>' + esc(catName(c.category)) +
          (caution ? ' <span class="cmp-caution">' + esc(t('cmpCaution')) + '</span>' : '') + '</dd></div>' +
        '<div><dt>' + esc(t('cmpSyntax')) + '</dt><dd><code class="cmp-code">' + esc(syntax) + '</code></dd></div>' +
        '<div><dt>' + esc(t('cmpDesc')) + '</dt><dd>' + esc(local(c.desc)) + '</dd></div>' +
        '<div><dt>' + esc(t('cmpOptions')) + '</dt><dd>' + optionsHtml(c) + '</dd></div>' +
        '<div><dt>' + esc(t('cmpExamples')) + '</dt><dd><code class="cmp-code">' + esc(example) + '</code></dd></div>' +
        '<div><dt>' + esc(t('cmpTags')) + '</dt><dd class="cmp-tags">' + (c.tags && c.tags.length ? c.tags.slice(0, 8).map(function (tag) {
          return '<span>' + esc(tag) + '</span>';
        }).join('') : '<span class="cmp-muted">' + esc(t('cmpNo')) + '</span>') + '</dd></div>' +
        (c.notice ? '<div><dt>' + esc(t('cmpSafety')) + '</dt><dd class="cmp-note">' + esc(local(c.notice)) + '</dd></div>' : '') +
      '</dl>' +
    '</article>';
  }

  function diffSummary(left, right) {
    var rows = [
      { k: t('cmpOptions'), a: (left.options || []).length, b: (right.options || []).length },
      { k: t('cmpExamples'), a: (left.examples || []).length, b: (right.examples || []).length },
      { k: t('cmpTags'), a: (left.tags || []).length, b: (right.tags || []).length }
    ];
    return '<div class="cmp-diff">' + rows.map(function (r) {
      var mark = r.a === r.b ? '=' : (r.a > r.b ? '>' : '<');
      return '<span class="cmp-diff__item"><b>' + esc(r.k) + '</b> ' + r.a + ' ' + mark + ' ' + r.b + '</span>';
    }).join('') + '</div>';
  }

  function render(preferUrl, syncUrl) {
    var host = byId('cmpResult');
    if (!host) return;
    var leftEl = byId('cmpLeft');
    var rightEl = byId('cmpRight');
    var pick = (preferUrl || !leftEl || !leftEl.value) ? chosen(preferUrl) : { left: leftEl.value, right: rightEl.value };
    var left = find(pick.left);
    var right = find(pick.right);
    if (!left || !right) {
      host.innerHTML = '<div class="cmp-empty">' + esc(t('cmpEmpty')) + '</div>';
      return;
    }
    save(left.id, right.id);
    if (syncUrl || urlSynced) { urlSynced = true; writeUrlPair(left.id, right.id); }
    host.innerHTML = diffSummary(left, right) + '<div class="cmp-grid">' + cardHtml(left) + cardHtml(right) + '</div>';
  }

  function applyLabels() {
    document.querySelectorAll('[data-cmp]').forEach(function (node) {
      var key = node.getAttribute('data-cmp');
      if (!key) return;
      if (node.tagName === 'SELECT') return;
      node.textContent = t('cmp' + key.charAt(0).toUpperCase() + key.slice(1));
      if (key === 'swap') node.setAttribute('title', t('cmpSwap'));
    });
    document.querySelectorAll('[data-cmp-aria]').forEach(function (node) {
      var key = node.getAttribute('data-cmp-aria');
      node.setAttribute('aria-label', t('cmp' + key.charAt(0).toUpperCase() + key.slice(1)));
    });
    var random = byId('cmpRandom');
    if (random) random.textContent = t('cmpRandom');
    var swap = byId('cmpSwap');
    if (swap) { swap.setAttribute('title', t('cmpSwap')); swap.setAttribute('aria-label', t('cmpSwap')); }
  }

  function randomPair() {
    var list = commands().filter(function (c) { return c && c.id; });
    if (list.length < 2) return;
    var a = list[Math.floor(Math.random() * list.length)];
    var b = list[Math.floor(Math.random() * list.length)];
    var guard = 0;
    while (b && a && b.id === a.id && guard++ < 20) {
      b = list[Math.floor(Math.random() * list.length)];
    }
    var left = byId('cmpLeft');
    var right = byId('cmpRight');
    if (left) left.value = a.id;
    if (right) right.value = b.id;
    save(a.id, b.id);
    render(false, true);
  }

  function init() {
    if (!byId('cmpResult')) return;
    var hadUrl = !!readUrlPair();
    urlSynced = hadUrl;
    fillSelects();
    applyLabels();
    render(true, hadUrl);

    var left = byId('cmpLeft');
    var right = byId('cmpRight');
    var swap = byId('cmpSwap');
    var random = byId('cmpRandom');
    var copyLink = byId('cmpCopyLink');

    if (left) left.addEventListener('change', function () {
      save(this.value, right ? right.value : '');
      render(false, true);
    });
    if (right) right.addEventListener('change', function () {
      save(left ? left.value : '', this.value);
      render(false, true);
    });
    if (copyLink) copyLink.addEventListener('click', function () {
      var pick = chosen();
      var url = location.origin + location.pathname + '?cmp=' + encodeURIComponent(pick.left) + ',' + encodeURIComponent(pick.right) + '#compare';
      var done = function (ok) { try { if (window.KaliCommon && window.KaliCommon.toast) window.KaliCommon.toast(ok ? (t('copied') !== 'copied' ? t('copied') : 'Copied') : url); } catch (e) {} };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(function () { done(true); }).catch(function () { done(false); });
      } else { done(false); }
    });
    if (swap) swap.addEventListener('click', function () {
      if (!left || !right) return;
      var tmp = left.value;
      left.value = right.value;
      right.value = tmp;
      save(left.value, right.value);
      render(false, true);
    });
    if (random) random.addEventListener('click', randomPair);

    document.addEventListener('langchange', function () {
      fillSelects();
      applyLabels();
      render(false, urlSynced);
    });

    window.KaliCompare = { compareWith: compareWith, setPair: setPair };

    window.addEventListener('hashchange', function () {
      var pair = readUrlPair();
      if (pair) {
        urlSynced = true;
        if (left) left.value = pair.left;
        if (right) right.value = pair.right;
        save(pair.left, pair.right);
        render(false, true);
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
