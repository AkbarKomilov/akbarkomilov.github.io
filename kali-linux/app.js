/* Kali Linux — asosiy sahifa: kartalar, arsenal, qidiruv va tafsilot oynasi */
(function () {
  'use strict';

  var POPULAR = ['ls', 'grep', 'find', 'chmod', 'tar', 'curl', 'ps', 'df', 'nmap', 'systemctl'];
  var TOOL_ICONS = {
    nmap: '◎', msfconsole: '◈', hydra: 'ⓗ', john: '⚿', hashcat: '#',
    'aircrack-ng': '≈', gobuster: '⌕', nikto: '△', sqlmap: '⌁',
    tcpdump: '≋', tshark: '⌁', nc: '⇄', 'nc (netcat)': '⇄', dig: '?', whois: 'ⓘ'
  };
  var COPY_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px;height:14px"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 012-2h10"/></svg>';
  var CATS = window.CATEGORIES || [];
  var state = { q: '', cat: 'all', sort: 'default', favOnly: false };
  var QUIZ_IDS = ['ls', 'grep', 'find', 'chmod', 'tar', 'curl', 'ps', 'df', 'nmap', 'systemctl', 'hydra', 'sqlmap', 'tcpdump', 'dig'];
  var quiz = { questions: [], index: 0, score: 0, answered: false, picked: null, wrong: [] };
  var TERM_HIST_KEY = 'kali_term_history';
  var RECENT_KEY = 'kali_recent_cmds';
  var SEARCH_KEY = 'kali_search_history';
  var searchSaveTimer = null;
  function loadTermHistory() {
    try { var v = JSON.parse(localStorage.getItem(TERM_HIST_KEY) || '[]'); return Array.isArray(v) ? v.filter(function(x){ return typeof x === 'string' && x.trim(); }).slice(-80) : []; } catch (e) { return []; }
  }
  function saveTermHistory() {
    try { localStorage.setItem(TERM_HIST_KEY, JSON.stringify(termHistory.slice(-80))); } catch (e) {}
  }
  var termHistory = loadTermHistory(), termIndex = termHistory.length, termCwd = '~';
  var paletteItems = [], paletteIndex = 0;
  var currentModalId = null;
  var TERM_BUILTINS = ['help', '?', 'clear', 'cls', 'history', 'echo', 'date', 'whoami', 'id', 'pwd', 'cd', 'ls',
    'cat', 'uname', 'hostname', 'uptime', 'neofetch', 'fastfetch', 'ip', 'ifconfig', 'ping', 'ps', 'top', 'htop', 'free', 'df',
    'nmap', 'hydra', 'sqlmap', 'gobuster', 'nikto', 'tcpdump', 'dig', 'who', 'curl', 'which', 'whois', 'nc', 'netcat',
    'open', 'man', 'info', 'search', 'commands', 'random', 'fav', 'theme', 'lang', 'exit'];
  var TERM_CHIPS = ['help', 'ls -lah', 'pwd', 'ip a', 'ping 1.1.1.1', 'nmap -sV scanme.nmap.org', 'search nmap', 'random', 'neofetch'];

  var $ = function (s) { return document.querySelector(s); };
  var t = function (k, v) { return window.I18N ? window.I18N.t(k, v) : k; };

  function store(key, value) {
    try {
      if (value === undefined) { var raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : null; }
      localStorage.setItem(key, JSON.stringify(value));
      return value;
    } catch (e) { return null; }
  }

  function getArray(key, fallback) {
    var v = store(key);
    return Array.isArray(v) ? v : (fallback || []);
  }
  function getObject(key, fallback) {
    var v = store(key);
    return v && typeof v === 'object' && !Array.isArray(v) ? v : (fallback || {});
  }

  /* ---------- Oxirgi qidiruvlar ---------- */
  function getSearchHistory() {
    return getArray(SEARCH_KEY, []).filter(function (x) { return typeof x === 'string' && x.trim(); }).slice(0, 6);
  }
  function rememberSearch(value) {
    var q = String(value || '').trim();
    if (q.length < 2) return;
    var list = getSearchHistory().filter(function (x) { return x.toLowerCase() !== q.toLowerCase(); });
    list.unshift(q);
    store(SEARCH_KEY, list.slice(0, 6));
    renderSearchHistory();
  }
  function renderSearchHistory() {
    var host = $('#searchHistory');
    if (!host) return;
    var list = getSearchHistory();
    var input = $('#cmdSearch');
    if (!list.length || (input && input.value.trim())) {
      host.hidden = true;
      host.innerHTML = '';
      return;
    }
    host.hidden = false;
    host.innerHTML = '<span class="search-history__label">' + esc(t('searchHistory')) + '</span>' +
      list.map(function (q) {
        return '<button type="button" class="search-history__chip" data-search-history="' + esc(q) + '"><span>' + esc(q) + '</span></button>';
      }).join('') +
      '<button type="button" class="search-history__clear" data-search-history-clear>' + esc(t('searchHistoryClear')) + '</button>';
  }
  function commands() {
    var v = store('kali_commands');
    return Array.isArray(v) ? v : (window.LINUX_COMMANDS || []);
  }
  function lang() { return window.I18N ? window.I18N.getLang() : 'uz'; }
  function local(obj) { return (obj && (obj[lang()] || obj.uz || obj.ru)) || ''; }
  function catById(id) { return CATS.filter(function (c) { return c.id === id; })[0] || CATS[0]; }
  function byId(id, list) { return (list || commands()).filter(function (c) { return c.id === id; })[0] || null; }

  function addRecent(id) {
    if (!id) return;
    var arr = getArray(RECENT_KEY, []).filter(function(x){ return x !== id; });
    arr.unshift(id);
    store(RECENT_KEY, arr.slice(0, 8));
    renderDashboard();
  }
  function getRecent() {
    return getArray(RECENT_KEY, []).map(function(id){ return byId(id); }).filter(Boolean);
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function mark(text, query) {
    var safe = esc(text);
    if (!query) return safe;
    try {
      var needle = esc(query).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return safe.replace(new RegExp('(' + needle + ')', 'gi'), '<mark style="background:rgba(239,59,44,.25);color:#fff">$1</mark>');
    } catch (e) { return safe; }
  }

  function colorCode(code) {
    code = String(code == null ? '' : code);
    var re = /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(\$\{?[A-Za-z_]\w*\}?)|(\|{1,2}|&&|;|>>?|<<<?)|(-{1,2}[\w][\w-]*)|(\d+(?:\.\d+)*)|([A-Za-z_][\w.-]*)/g;
    var out = '', last = 0, first = true;
    code.replace(re, function (m, str, variable, op, flag, num, word, offset) {
      out += esc(code.slice(last, offset));
      var cls = str ? 's-str' : variable ? 's-var' : op ? 's-op' : flag ? 's-flag' : num ? 's-num' : (word && first ? 's-cmd' : 's-word');
      out += '<span class="' + cls + '">' + esc(m) + '</span>';
      if (word && first) first = false;
      last = offset + m.length;
      return m;
    });
    return out + esc(code.slice(last));
  }

  function toast(message) {
    var wrap = $('#toastWrap');
    if (!wrap) return;
    var el = document.createElement('div');
    el.className = 'toast'; el.textContent = message;
    wrap.appendChild(el);
    setTimeout(function () { el.remove(); }, 1800);
  }

  function copy(text, message) {
    function done() { toast(message || t('copied')); }
    function fallback() {
      var ta = document.createElement('textarea'); ta.value = text;
      ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { toast(t('copyFail')); }
      ta.remove();
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done).catch(fallback);
    else fallback();
  }

  /* Bir nechta oynalar ustma-ust ochilganda fon faqat bir marta qulflanadi */
  function overlayOpen() {
    return ['#palette', '#favDrawer', '#examplesDrawer', '#modal'].some(function (s) {
      var n = $(s);
      return n && !n.hidden;
    });
  }
  function syncBodyLock() { document.body.style.overflow = overlayOpen() ? 'hidden' : ''; }
  var lastFocus = null;
  function rememberFocus() {
    if (overlayOpen()) return;
    var a = document.activeElement;
    if (a && a !== document.body && a.focus) lastFocus = a;
  }
  function restoreFocus() {
    if (overlayOpen() || !lastFocus) return;
    var node = lastFocus; lastFocus = null;
    if (node.isConnected && node.focus) node.focus();
  }
  function closeOverlays() {
    if (!$('#palette').hidden) closePalette();
    if (!$('#favDrawer').hidden) closeFavDrawer();
    if (!$('#examplesDrawer').hidden) closeExamples();
  }

  /* ---------- Render ---------- */
  function renderStats() {
    var cmds = commands();
    $('#statCommands').textContent = cmds.length;
    $('#statTools').textContent = cmds.filter(function (c) { return c.category === 'kali'; }).length;
    $('#statExamples').textContent = cmds.reduce(function (n, c) { return n + ((c.examples || []).length); }, 0);
  }

  function renderPopular() {
    var cmds = commands();
    $('#popularGrid').innerHTML = POPULAR.map(function (id, i) { return byId(id, cmds) ? { c: byId(id, cmds), i: i } : null; })
      .filter(Boolean).map(function (o) {
        var c = o.c;
        return '<article class="cmd-card" data-open-card="' + esc(c.id) + '" tabindex="0" role="button">' +
          '<span class="cmd-card__num">' + String(o.i + 1).padStart(2, '0') + '</span>' +
          '<code class="cmd-card__name">' + esc(c.name) + '</code>' +
          '<p class="cmd-card__desc">' + esc(local(c.desc)) + '</p>' +
          '<div class="cmd-card__syntax">' + esc(c.syntax || c.name) + '</div>' +
          '<div class="cmd-card__actions">' +
            '<button type="button" class="mini-btn mini-btn--red" data-open="' + esc(c.id) + '">' + esc(t('details')) + '</button>' +
            '<button type="button" class="mini-btn" data-copy="' + esc(c.syntax || c.name) + '">' + esc(t('copy')) + '</button>' +
          '</div></article>';
      }).join('');
  }

  function renderTools() {
    var tools = commands().filter(function (c) { return c.category === 'kali'; });
    $('#toolGrid').innerHTML = tools.map(function (c) {
      var cat = catById(c.category);
      return '<article class="tool-card" data-open-card="' + esc(c.id) + '" tabindex="0" role="button">' +
        '<div class="tool-card__icon">' + esc(TOOL_ICONS[c.name] || '⚙') + '</div>' +
        '<h3 class="tool-card__name">' + esc(c.name) + '</h3>' +
        '<p class="tool-card__desc">' + esc(local(c.desc)) + '</p>' +
        '<div class="tool-card__foot">' +
          '<span class="tool-card__tag">' + esc(cat[lang()] || cat.uz) + '</span>' +
          '<button type="button" class="tool-card__link" data-open="' + esc(c.id) + '">→ ' + esc(t('details')) + '</button>' +
        '</div></article>';
    }).join('');
  }

  function renderPills() {
    var cmds = commands();
    var items = [{ id: 'all', icon: '◆' }].concat(CATS.filter(function (c) { return c.id !== 'all'; }));
    $('#catPills').innerHTML = items.map(function (cat) {
      var count = cat.id === 'all' ? cmds.length : cmds.filter(function (c) { return c.category === cat.id; }).length;
      return '<button type="button" class="pill' + (state.cat === cat.id ? ' active' : '') + '" data-cat="' + esc(cat.id) + '">' +
        (cat.icon ? esc(cat.icon) + ' ' : '') + esc(cat[lang()] || cat.uz || t('showAll')) +
        '<span>' + count + '</span></button>';
    }).join('');
  }

  function filtered() {
    var q = state.q.trim();
    var favs = getArray('kali_favs', []);
    var score = window.KaliCommon && window.KaliCommon.commandScore;
    var scored = commands().map(function (c) {
      return { c: c, s: q && score ? score(c, q) : 1 };
    }).filter(function (x) {
      if (x.s <= 0) return false;
      if (state.cat !== 'all' && x.c.category !== state.cat) return false;
      if (state.favOnly && favs.indexOf(x.c.id) === -1) return false;
      return true;
    });
    if (q && state.sort === 'default') {
      scored.sort(function (a, b) { return b.s - a.s || a.c.name.localeCompare(b.c.name); });
    }
    if (state.sort === 'name') scored.sort(function (a, b) { return a.c.name.localeCompare(b.c.name); });
    if (state.sort === 'cat') scored.sort(function (a, b) {
      var ca = catById(a.c.category)[lang()] || '', cb = catById(b.c.category)[lang()] || '';
      return ca.localeCompare(cb) || a.c.name.localeCompare(b.c.name);
    });
    return scored.map(function (x) { return x.c; });
  }

  function renderList() {
    var list = filtered();
    var favs = getArray('kali_favs', []);
    $('#cmdCount').textContent = list.length + ' / ' + commands().length;
    $('#favOnly').classList.toggle('active', state.favOnly);
    $('#favOnly').setAttribute('aria-pressed', state.favOnly ? 'true' : 'false');
    $('#cmdList').innerHTML = list.length ? list.map(function (c) {
      var cat = catById(c.category);
      var isFav = favs.indexOf(c.id) !== -1;
      return '<div class="cmd-row">' +
        '<code class="cmd-row__name">' + mark(c.name, state.q) + '</code>' +
        '<div class="cmd-row__mid">' +
          '<code class="cmd-row__syntax">' + esc(c.syntax || c.name) + '</code>' +
          '<span class="cmd-row__desc">' + esc(cat[lang()] || cat.uz) + ' · ' + mark(local(c.desc), state.q) + '</span>' +
        '</div>' +
        '<div class="cmd-row__actions">' +
          '<button type="button" class="mini-btn' + (isFav ? ' is-fav' : '') + '" data-fav="' + esc(c.id) + '" title="' + esc(t('save')) + '">' + (isFav ? '★' : '☆') + '</button>' +
          '<button type="button" class="mini-btn" data-term-fill="' + esc((c.examples && c.examples[0] && c.examples[0].cmd) || c.syntax || c.name) + '" title="' + esc(t('tryTerminal')) + '">⌨</button>' +
          '<button type="button" class="mini-btn" data-copy="' + esc(c.syntax || c.name) + '" title="' + esc(t('copy')) + '">⧉</button>' +
          '<button type="button" class="mini-btn mini-btn--red" data-open="' + esc(c.id) + '">' + esc(t('details')) + '</button>' +
        '</div></div>';
    }).join('') : '<div class="cmd-empty">' + esc(t('noResults')) + '</div>';
  }

  function renderLearn() {
    var titles = [
      'Terminal bilan tanishish', 'Fayl va papkalar', 'Matnni qayta ishlash', 'Foydalanuvchi va ruxsatlar',
      'Jarayonlar va tizim', 'Tarmoq asoslari', 'Kali Linux vositalari', 'Avtomatlashtirish'
    ];
    var ru = [
      'Знакомство с терминалом', 'Файлы и папки', 'Обработка текста', 'Пользователи и права',
      'Процессы и система', 'Основы сети', 'Инструменты Kali Linux', 'Автоматизация'
    ];
    var arr = lang() === 'ru' ? ru : titles;
    $('#learnGrid').innerHTML = arr.map(function (title, i) {
      return '<a href="learn.html#stage=' + (i + 1) + '" class="learn-mini"><b>' + String(i + 1).padStart(2, '0') + '</b><span>' + esc(title) + '</span><i>→</i></a>';
    }).join('');
  }

  /* ---------- Misollar brauzeri ---------- */
  function allExamples() {
    var out = [];
    commands().forEach(function (c) {
      (c.examples || []).forEach(function (ex) {
        out.push({ id: c.id, name: c.name, cat: c.category, cmd: ex.cmd, uz: ex.uz, ru: ex.ru });
      });
    });
    return out;
  }

  function renderExamples() {
    var input = $('#examplesSearch'), sel = $('#examplesCat');
    if (!input || !sel) return [];
    var q = input.value.trim().toLocaleLowerCase();
    var cat = sel.value;
    var total = allExamples();
    var list = total.filter(function (e) {
      if (cat !== 'all' && e.cat !== cat) return false;
      if (!q) return true;
      return [e.name, e.cmd, e.uz, e.ru, catById(e.cat)[lang()]].join(' ').toLocaleLowerCase().indexOf(q) !== -1;
    });
    var count = $('#examplesCount');
    if (count) count.textContent = list.length + ' / ' + total.length + ' ' + t('examplesCount');
    var badge = $('#examplesBadge');
    if (badge) badge.textContent = '(' + total.length + ')';
    $('#examplesList').innerHTML = list.length ? list.map(function (e) {
      var c = catById(e.cat);
      var desc = (lang() === 'ru' ? e.ru : e.uz) || e.uz || '';
      return '<div class="example-row">' +
        '<div class="example-row__top"><code>' + colorCode(e.cmd) + '</code>' +
          '<span class="example-row__cat">' + esc(c[lang()] || c.uz) + '</span></div>' +
        (desc ? '<p>' + esc(desc) + '</p>' : '') +
        '<div class="example-row__act">' +
          '<button type="button" class="mini-btn" data-example-copy="' + esc(e.cmd) + '">⧉ ' + esc(t('copy')) + '</button>' +
          '<button type="button" class="mini-btn mini-btn--red" data-open="' + esc(e.id) + '">' + esc(t('examplesOpen')) + ': ' + esc(e.name) + '</button>' +
        '</div></div>';
    }).join('') : '<div class="fav-empty"><b>⌕</b>' + esc(t('examplesEmpty')) + '</div>';
    return list;
  }

  function renderExampleCats() {
    var sel = $('#examplesCat');
    if (!sel) return;
    var prev = sel.value || 'all';
    var cats = CATS.filter(function (c) { return c.id !== 'all'; });
    sel.innerHTML = '<option value="all">' + esc(t('examplesAll')) + '</option>' + cats.map(function (c) {
      return '<option value="' + esc(c.id) + '">' + esc(c[lang()] || c.uz) + '</option>';
    }).join('');
    sel.value = (prev === 'all' || cats.some(function (c) { return c.id === prev; })) ? prev : 'all';
  }
  function openExamples() {
    rememberFocus();
    renderExampleCats();
    $('#examplesDrawer').hidden = false;
    syncBodyLock();
    renderExamples();
    $('#examplesSearch').focus();
  }
  function closeExamples() {
    $('#examplesDrawer').hidden = true;
    syncBodyLock();
    restoreFocus();
  }

  /* ---------- Mini-test ---------- */
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }

  function quizPool() {
    var catSel = $('#quizCategory');
    var cat = catSel ? catSel.value : 'all';
    var pool = commands().filter(function (c) { return c && c.name && local(c.desc); });
    if (cat && cat !== 'all') pool = pool.filter(function (c) { return c.category === cat; });
    return pool;
  }

  function buildQuiz(opts) {
    opts = opts || {};
    var fullPool = commands().filter(function (c) { return c && c.name && local(c.desc); });
    var pool = quizPool();
    var source = pool;
    var wrongOnly = !!($('#quizWrongOnly') && $('#quizWrongOnly').checked);
    if (wrongOnly && Array.isArray(quiz.lastWrongIds) && quiz.lastWrongIds.length) {
      var wrongSet = {};
      quiz.lastWrongIds.forEach(function (id) { wrongSet[id] = true; });
      source = pool.filter(function (c) { return wrongSet[c.id]; });
      if (!source.length) source = pool;
    }
    if (source.length < 4) source = fullPool;
    if (!opts.keepWrong) quiz.lastWrongIds = quiz.lastWrongIds || [];
    var chosen = [];
    var preferred = shuffle(QUIZ_IDS.map(function (id) { return byId(id, source); }).filter(Boolean));
    preferred.forEach(function (c) { if (chosen.length < 5 && chosen.indexOf(c) === -1) chosen.push(c); });
    shuffle(source).forEach(function (c) { if (chosen.length < 5 && chosen.indexOf(c) === -1) chosen.push(c); });

    quiz.questions = chosen.map(function (c) {
      var others = shuffle(fullPool.filter(function (x) { return x.id !== c.id && x.name !== c.name; })).slice(0, 3);
      return {
        correct: c.id,
        correctName: c.name,
        question: local(c.desc),
        explain: (local(c.desc) || '') + (c.syntax ? ' (' + c.syntax + ')' : ''),
        options: shuffle([c].concat(others)).map(function (o) { return { id: o.id, name: o.name }; })
      };
    });
    quiz.index = 0; quiz.score = 0; quiz.answered = false; quiz.picked = null; quiz.wrong = [];
    renderQuiz();
  }

  function refreshQuizLang() {
    if (!quiz.questions.length) { buildQuiz(); return; }
    quiz.questions.forEach(function (q) {
      var c = byId(q.correct);
      if (c) { q.question = local(c.desc); q.correctName = c.name; q.explain = (local(c.desc) || '') + (c.syntax ? ' (' + c.syntax + ')' : ''); }
      q.options.forEach(function (o) { var oc = byId(o.id); if (oc) o.name = oc.name; });
    });
    renderQuiz();
  }

  function renderQuiz() {
    var card = $('#quizCard');
    if (!card) return;
    var step = $('#quizStep'), bar = $('#quizBar'), qEl = $('#quizQuestion');
    var opts = $('#quizOptions'), fb = $('#quizFeedback'), next = $('#quizNext');

    if (!quiz.questions.length) {
      step.textContent = '—'; bar.style.width = '0'; qEl.textContent = t('noResults');
      opts.innerHTML = ''; fb.textContent = ''; fb.className = 'quiz-feedback'; next.hidden = true;
      return;
    }
    next.hidden = false;

    if (quiz.index >= quiz.questions.length) {
      var pct = Math.round(quiz.score / quiz.questions.length * 100);
      saveQuizBest(pct);
      var msg = pct === 100 ? t('quizPerfect') : (pct >= 60 ? t('quizGood') : t('quizLow'));
      var openId = quiz.wrong[0] || quiz.questions[0].correct;
      quiz.lastWrongIds = quiz.wrong.slice();
      step.textContent = t('quizResult');
      bar.style.width = '100%';
      qEl.innerHTML = '<div class="quiz-result">' +
        '<div class="quiz-result__score">' + pct + '%</div>' +
        '<div class="quiz-result__of">' + esc(t('quizResult')) + ' · ' + quiz.score + ' ' + esc(t('quizOf')) + ' ' + quiz.questions.length + '</div>' +
        '<p class="quiz-result__msg">' + esc(msg) + '</p>' +
        '<div class="quiz-result__actions">' +
          '<button type="button" class="btn btn--ghost" data-quiz-restart>' + esc(t('quizRestart')) + '</button>' +
          (quiz.lastWrongIds.length ? '<button type="button" class="btn btn--ghost" data-quiz-retry-wrong>' + esc(t('quizRetryWrong')) + '</button>' : '') +
          '<button type="button" class="btn btn--red" data-open="' + esc(openId) + '">' + esc(t('quizSeeCmd')) + '</button>' +
        '</div></div>';
      opts.innerHTML = ''; fb.textContent = ''; fb.className = 'quiz-feedback'; next.hidden = true;
      return;
    }

    var q = quiz.questions[quiz.index];
    var isLast = quiz.index === quiz.questions.length - 1;
    step.textContent = (quiz.index + 1) + ' / ' + quiz.questions.length;
    bar.style.width = (quiz.index / quiz.questions.length * 100) + '%';
    qEl.textContent = q.question || q.correctName;
    next.textContent = t(isLast ? 'quizFinish' : 'quizNext');
    next.disabled = !quiz.answered;

    opts.innerHTML = q.options.map(function (o, i) {
      var cls = 'quiz-opt';
      if (quiz.answered) {
        if (o.id === q.correct) cls += ' correct';
        else if (o.id === quiz.picked) cls += ' wrong';
        else cls += ' dim';
      }
      return '<button type="button" class="' + cls + '" data-quiz-opt="' + esc(o.id) + '"' + (quiz.answered ? ' disabled' : '') + '>' +
        '<span class="quiz-opt__key">' + (i + 1) + '</span><span>' + esc(o.name) + '</span></button>';
    }).join('');

    fb.className = 'quiz-feedback' + (quiz.answered ? (quiz.picked === q.correct ? ' ok' : ' bad') : '');
    if (quiz.answered) {
      var base = (quiz.picked === q.correct ? t('quizCorrect') : t('quizWrong') + ' — ' + q.correctName);
      var explain = q.explain ? '<span class="quiz-explain"> — ' + esc(q.explain) + '</span>' : '';
      fb.innerHTML = esc(base) + explain;
    } else {
      fb.textContent = '';
    }
  }

  /* ---------- Live terminal simulator ---------- */
  function termPrompt() { return 'kali@localhost:' + termCwd + '$'; }

  function termLine(html, cls) {
    var body = $('#termBody');
    if (!body) return;
    var line = document.createElement('div');
    line.className = 'term-line' + (cls ? ' ' + cls : '');
    line.innerHTML = html;
    body.appendChild(line);
    body.scrollTop = body.scrollHeight;
  }
  function termText(text, cls) { termLine(esc(text).replace(/\n/g, '<br>'), cls); }
  function termPre(text, cls) { termLine('<pre>' + esc(text) + '</pre>', cls); }

  function termCapture(raw) {
    var parts = String(raw||'').trim().split(/\s+/);
    var base = (parts[0]||'').toLowerCase();
    if (base === 'sudo') { parts = parts.slice(1); base = (parts[0]||'').toLowerCase(); }
    var arg = parts.slice(1).join(' ').trim();
    var arg1 = (parts[1]||'').toLowerCase();
    var showAll = /(^|\s)-[a-z]*a/.test(arg);
    if (base === 'ls') {
      return (showAll ? '.  ..  .bashrc  ' : '') + 'Desktop  Documents  Downloads  Tools  notes.txt  readme.txt';
    }
    if (base === 'cat') {
      if (/notes?\.txt/.test(arg)) return '1. nmap bilan tarmoqni tekshir\n2. ssh bilan serverga ulanish\n3. grep bilan loglarni filtrlash';
      if (/readme/.test(arg)) return 'Kali Linux command reference\nBu demo terminal.';
      if (/bashrc/.test(arg)) return 'export PATH=$PATH:/usr/local/bin\nalias ll="ls -la"\nalias gs="git status"\nPS1="\\u@\\h:\\w$ "';
      if (/\/etc\/os-release/.test(arg)) return 'PRETTY_NAME="Kali GNU/Linux Rolling"\nNAME="Kali GNU/Linux"\nID=kali\nVERSION_ID="2026.3"';
      return null;
    }
    if (base === 'help' || base === '?') return 'help clear history echo date whoami pwd cd ls cat uname hostname uptime ip ping ps top free df neofetch search open man commands random fav theme lang version';
    if (base === 'history') return termHistory.slice(0,-1).map(function(h,i){ return (i+1)+'  '+h; }).join('\n');
    if (base === 'ps') return '  PID TTY          TIME CMD\n 1337 pts/0    00:00:00 bash\n 2048 pts/0    00:00:01 python3\n 3051 pts/0    00:00:00 ps';
    if (base === 'ip' && (!arg1 || arg1==='a' || arg1==='addr')) return '1: lo inet 127.0.0.1/8\n2: eth0 inet 192.168.1.10/24';
    if (base === 'env' || base === 'printenv') return 'SHELL=/bin/bash\nUSER=kali\nHOME=/home/kali\nLANG=en_US.UTF-8\nPATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin';
    return null;
  }

  function termBanner() {
    termPre('  ╔═╗┌─┐┬ ┬┌┬┐   ╔╦╗┌─┐┬  ┌─┐┌┬┐\n  ║ ╦├─┤│ │ ││    ║║║├─┤│  ├┤  ││\n  ╚═╝┴ ┴└─┘─┴┘   ╩ ╩┴ ┴┴─┘└─┘─┴┘', 'accent');
    termText(t('terminalWelcome'), 'ok');
    termText(t('terminalHint'), 'dim');
  }

  function commonPrefix(arr) {
    if (!arr.length) return '';
    var p = arr[0];
    arr.forEach(function (s) {
      while (p && s.indexOf(p) !== 0) p = p.slice(0, -1);
    });
    return p;
  }

  function runTerm(raw) {
    try {
    var value = String(raw || '').trim();
    if (!value) return;
    termLine('<span class="term-prompt">' + esc(termPrompt()) + '</span> ' + colorCode(value), 'cmd');
    termHistory.push(value);
    if (termHistory.length > 80) termHistory = termHistory.slice(-80);
    termIndex = termHistory.length;
    saveTermHistory();

    // simple demo pipe: <left> | grep <pattern>
    if (value.indexOf('|') !== -1) {
      var segs = value.split('|').map(function(x){ return x.trim(); }).filter(Boolean);
      if (segs.length === 2 && /^grep\b/i.test(segs[1])) {
        var gArg = segs[1].replace(/^grep\s+/i,'').trim().replace(/^['"]|['"]$/g,'');
        var left = segs[0];
        var out = termCapture(left);
        if (out === null) { termLine('pipe: chap tarafdagi buyruq demo rejimda qo‘llab-quvvatlanmadi', 'error'); return; }
        var lines = out.split('\n').filter(function(line){ return gArg ? line.toLowerCase().indexOf(gArg.toLowerCase()) !== -1 : true; });
        if (lines.length) termPre(lines.join('\n')); else termText('(no match)', 'dim');
        return;
      }
      termLine('Demo terminal: faqat oddiy `| grep` qo‘llab-quvvatlanadi.', 'dim');
      return;
    }

    var parts = value.split(/\s+/);
    var base = parts[0].toLowerCase();
    var arg = parts.slice(1).join(' ').trim();
    var arg1 = (parts[1] || '').toLowerCase();

    if (base === 'sudo') { parts = parts.slice(1); base = (parts[0] || '').toLowerCase(); arg = parts.slice(1).join(' ').trim(); arg1 = (parts[1] || '').toLowerCase(); }
    if (!base) return;

    if (base === 'clear' || base === 'cls') { $('#termBody').innerHTML = ''; termBanner(); return; }
    if (base === 'help' || base === '?') {
      termText(t('terminalHelp1') || 'Mavjud buyruqlar:', 'accent');
      termPre('Asosiy:  help  clear  history  echo  date  whoami  id  pwd  cd  ls  cat  uname  hostname  uptime\nTarmoq:  ip a  ip route  ifconfig  ping  curl  wget  dig  whois  ssh  nc  nmap\nTizim:   ps  top  free  df  neofetch\nSayt:    search <q>  open <cmd>  man <cmd>  commands  random  fav  theme  lang uz|ru|en\nMisol:   search nmap   |   open grep   |   ls -la   |   ping 1.1.1.1');
      termText(t('terminalHelp2') || 'Istalgan buyruq nomini yozing — ma\'lumot chiqadi.', 'dim');
      return;
    }
    if (base === 'history') {
      var past = termHistory.slice(0, -1);
      if (!past.length) termText(t('terminalHistoryEmpty') || 'Tarix bo\'sh.', 'dim');
      else past.forEach(function (h, i) { termText('  ' + String(i + 1).padStart(3, ' ') + '  ' + h, i === past.length - 1 ? 'ok' : ''); });
      return;
    }
    if (base === 'echo') { termText(arg || ''); return; }
    if (base === 'date') { termText(new Date().toString(), 'ok'); return; }
    if (base === 'whoami' || base === 'who') { termText('kali', 'ok'); return; }
    if (base === 'hostname') { termText('kali', 'ok'); return; }
    if (base === 'id') { termText('uid=1000(kali) gid=1000(kali) groups=1000(kali),27(sudo),4(adm),20(dialout)', 'ok'); return; }
    if (base === 'uptime') { termText(' ' + new Date().toLocaleTimeString() + ' up 2:14,  1 user,  load average: 0.08, 0.05, 0.01', 'ok'); return; }
    if (base === 'pwd') { termText(termCwd === '~' ? '/home/kali' : '/home/kali/' + termCwd.replace(/^~\/?/, ''), 'ok'); return; }
    if (base === 'cd') {
      var dest = arg || '~';
      if (dest === '~' || dest === '/home/kali') { termCwd = '~'; }
      else if (dest === '..' || dest === '../') { termCwd = '~'; }
      else if (/^(Desktop|Documents|Downloads|Tools|Pictures|Videos)$/i.test(dest)) { termCwd = dest.charAt(0).toUpperCase() + dest.slice(1).toLowerCase(); }
      else if (/^~\/(Desktop|Documents|Downloads|Tools|Pictures|Videos)$/i.test(dest)) { termCwd = dest.replace(/^~\//,''); }
      else if (dest === '.' || dest === './') { /* no-op */ }
      else { termLine('bash: cd: ' + esc(dest) + ': No such file or directory', 'error'); return; }
      var pEl = $('#termPrompt'); if (pEl) pEl.textContent = termPrompt();
      var tEl = document.querySelector('.terminal-title'); if (tEl) tEl.textContent = 'kali@localhost — ' + termCwd;
      return;
    }
    if (base === 'ls') {
      var showAll = /(^|\s)-[a-z]*a/.test(arg);
      var longFmt = /(^|\s)-[a-z]*l/.test(arg);
      var target = arg.replace(/-[a-zA-Z]+/g,'').trim();
      if (target && target !== '.' && target !== '~' && target !== '/home/kali') {
        if (/^(Desktop|Documents|Downloads|Tools|\/usr|\/etc|\/var)$/i.test(target)) {
          if (longFmt) termPre('total 0\ndrwxr-xr-x 2 kali kali 4096 Dec 12 09:00 .\ndrwxr-xr-x 8 kali kali 4096 Dec 12 09:00 ..');
          else termText('(empty)', 'dim');
          return;
        }
        termLine('ls: cannot access \'' + esc(target) + '\': No such file or directory', 'error'); return;
      }
      if (longFmt) {
        var lines = 'total 36';
        if (showAll) lines += '\ndrwxr-xr-x  8 kali kali 4096 Dec 12 09:00 .\ndrwxr-xr-x  3 root root 4096 Dec 12 08:00 ..\n-rw-r--r--  1 kali kali  220 Dec 12 08:00 .bashrc';
        lines += '\ndrwxr-xr-x  2 kali kali 4096 Dec 12 09:00 Desktop\ndrwxr-xr-x  2 kali kali 4096 Dec 12 09:00 Documents\ndrwxr-xr-x  2 kali kali 4096 Dec 12 09:00 Downloads\ndrwxr-xr-x  2 kali kali 4096 Dec 12 09:00 Tools\n-rw-r--r--  1 kali kali  512 Dec 12 09:00 notes.txt\n-rw-r--r--  1 kali kali  128 Dec 12 09:00 readme.txt';
        termPre(lines);
      } else {
        var items = (showAll ? '.  ..  .bashrc  ' : '') + 'Desktop  Documents  Downloads  Tools  notes.txt  readme.txt';
        termLine('<span class="term-info">' + esc(items) + '</span>');
      }
      return;
    }
    if (base === 'cat') {
      if (!arg) { termLine('cat: missing file operand', 'error'); return; }
      if (/readme/.test(arg)) { termText('Kali Linux command reference', 'accent'); termText(t('termReadme') || 'Bu demo terminal.'); }
      else if (/notes?\.txt/.test(arg)) { termPre('1. nmap bilan tarmoqni tekshir\n2. ssh bilan serverga ulanish\n3. grep bilan loglarni filtrlash'); }
      else if (/bashrc/.test(arg)) { termPre('export PATH=$PATH:/usr/local/bin\nalias ll="ls -la"\nalias gs="git status"\nPS1="\\u@\\h:\\w$ "'); }
      else if (/\/etc\/os-release/.test(arg)) { termPre('PRETTY_NAME="Kali GNU/Linux Rolling"\nNAME="Kali GNU/Linux"\nID=kali\nVERSION_ID="2026.3"'); }
      else if (/\/etc\/passwd/.test(arg)) { termPre('root:x:0:0:root:/root:/bin/bash\nkali:x:1000:1000:Kali,,,:/home/kali:/bin/bash'); }
      else { termLine('cat: ' + esc(arg) + ': No such file or directory', 'error'); }
      return;
    }
    if (base === 'uname') { termText(/-a/.test(arg) ? 'Linux kali 6.8.0-kali3-amd64 #1 SMP PREEMPT_DYNAMIC Kali 6.8.11-1kali2 x86_64 GNU/Linux' : 'Linux', 'ok'); return; }
    if (base === 'neofetch' || base === 'fastfetch') {
      termPre('..............                                     kali@localhost\n            ..,;:ccc,.                             --------------\n          ......\'\';lxO.                           OS: Kali GNU/Linux Rolling x86_64\n.....\'\'\'\'..........,:ld;                         Host: Demo Web Terminal\n           .\';;;:::;,,.x,                          Kernel: 6.8.0-kali3-amd64\n      ..\'\'.            0Xxoc:,.  ...               Uptime: 2 hours, 14 mins\n  ....                ,ONkc;,;cokOdc\',.            Packages: 2841 (dpkg)\n .                   OMo           \':ddo.          Shell: bash 5.2.21\n                    dMc               :OO;         Terminal: web-term\n                    0M.                 .:o.       CPU: Demo CPU\n                    ;Wd                            Memory: 1832MiB / 7952MiB\n                     ;XO.                          Commands: ' + commands().length + '\n                       ,d0Odlc;,..                 Lang: ' + lang().toUpperCase() + '\n                           ..\',;:cdOOd::,.', 'accent');
      return;
    }
    if (base === 'ifconfig' || (base === 'ip' && (!arg1 || arg1 === 'a' || arg1 === 'addr' || arg1 === 'address'))) {
      termPre('1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536\n    inet 127.0.0.1/8 scope host lo\n2: eth0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500\n    inet 192.168.1.10/24 brd 192.168.1.255 scope global eth0\n    ether 08:00:27:aa:bb:cc brd ff:ff:ff:ff:ff:ff', 'ok');
      return;
    }
    if (base === 'ip' && (arg1 === 'r' || arg1 === 'route')) { termPre('default via 192.168.1.1 dev eth0 proto dhcp metric 100\n192.168.1.0/24 dev eth0 proto kernel scope link src 192.168.1.10 metric 100'); return; }
    if (base === 'ip' && arg1 === 'neigh') { termPre('192.168.1.1 dev eth0 lladdr 52:54:00:12:35:02 REACHABLE\n192.168.1.15 dev eth0 lladdr 08:00:27:11:22:33 STALE'); return; }
    if (base === 'ping') {
      var host = (arg.replace(/-[a-zA-Z0-9.]+/g,'').trim().split(/\s+/)[0]) || '1.1.1.1';
      if (!/^[a-zA-Z0-9._:-]+$/.test(host)) { termLine('ping: invalid host', 'error'); return; }
      termPre('PING ' + host + ' (' + host + ') 56(84) bytes of data.\n64 bytes from ' + host + ': icmp_seq=1 ttl=57 time=12.4 ms\n64 bytes from ' + host + ': icmp_seq=2 ttl=57 time=11.9 ms\n64 bytes from ' + host + ': icmp_seq=3 ttl=57 time=12.1 ms\n64 bytes from ' + host + ': icmp_seq=4 ttl=57 time=12.0 ms\n\n--- ' + host + ' ping statistics ---\n4 packets transmitted, 4 received, 0% packet loss, time 3005ms\nrtt min/avg/max/mdev = 11.900/12.100/12.400/0.187 ms', 'ok');
      return;
    }
    if (base === 'ps') { termPre('  PID TTY          TIME CMD\n 1337 pts/0    00:00:00 bash\n 2048 pts/0    00:00:01 python3\n 3051 pts/0    00:00:00 ps'); return; }
    if (base === 'top' || base === 'htop') { termPre('top - ' + new Date().toLocaleTimeString() + ' up 2:14,  1 user,  load average: 0.08, 0.05, 0.01\nTasks:  92 total,   1 running,  91 sleeping,   0 stopped,   0 zombie\n%Cpu(s):  2.3 us,  0.7 sy,  0.0 ni, 96.8 id,  0.2 wa,  0.0 hi,  0.0 si\nMiB Mem :   7952.0 total,   4120.0 free,   1832.0 used,   2000.0 buff/cache\nMiB Swap:   2048.0 total,   2048.0 free,      0.0 used.   5980.0 avail Mem\n\n  PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND\n 1337 kali      20   0   10240   4096   3200 S   0.3   0.1   0:00.12 bash\n 2048 kali      20   0   55040  12000   8000 S   1.0   0.2   0:01.44 python3'); return; }
    if (base === 'free') { termPre('               total        used        free      shared  buff/cache   available\nMem:         8142848     1875968     4218880       98304     2048000     5980160\nSwap:        2097148           0     2097148'); return; }
    if (base === 'df') { termPre('Filesystem      Size  Used Avail Use% Mounted on\n/dev/sda1        50G   12G   36G  25% /\ntmpfs           3.9G     0  3.9G   0% /dev/shm\n/dev/sda2       512M  128M  384M  25% /boot'); return; }
    if (base === 'env' || base === 'printenv') { termPre('SHELL=/bin/bash\nUSER=kali\nHOME=/home/kali\nLANG=en_US.UTF-8\nPATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin\nPWD=/home/kali'); return; }
    if (base === 'which' || base === 'command') { var w = arg.split(/\s+/)[0]; if (!w) { termLine('usage: which <command>', 'error'); return; } var wc = byId(w) || commands().find(function(c){return c.name===w;}); termText(wc ? '/usr/bin/' + wc.name : (TERM_BUILTINS.indexOf(w)!==-1 ? '/usr/bin/' + w : w + ' not found'), wc||TERM_BUILTINS.indexOf(w)!==-1?'ok':'error'); return; }

    if (base === 'nmap') {
      var target = (arg.replace(/-[a-zA-Z0-9.,/-]+/g,' ').trim().split(/\s+/).filter(Boolean)[0] || 'scanme.nmap.org');
      termText('Starting Nmap 7.94 ( https://nmap.org ) at ' + new Date().toLocaleTimeString(), 'dim');
      termPre('Nmap scan report for ' + target + '\nHost is up (0.021s latency).\nNot shown: 996 closed tcp ports (reset)\nPORT      STATE SERVICE    VERSION\n22/tcp    open  ssh        OpenSSH 9.6p1\n80/tcp    open  http       Apache httpd 2.4.58\n443/tcp   open  https      Apache httpd 2.4.58\n8080/tcp  open  http-proxy\n\nService detection performed. Please report any incorrect results.\nNmap done: 1 IP address (1 host up) scanned in 3.21 seconds', 'ok');
      termText(t('terminalTip') || 'SIMULYATSIYA', 'dim'); return;
    }
    if (['hydra','sqlmap','gobuster','nikto','tcpdump','dig','curl','wget','whois','netcat','nc','ffuf','searchsploit','whatweb','hashcat','john','aircrack-ng','wpscan','enum4linux'].indexOf(base) !== -1) {
      termText('[' + base + '] ' + (t('termDemo') || 'demo mode'), 'accent');
      var demo = '';
      if (base === 'dig') demo = '; <<>> DiG 9.18 <<>> ' + (arg||'example.com') + '\n;; ANSWER SECTION:\n' + (arg.split(/\s+/).pop()||'example.com') + '.  300  IN  A  93.184.216.34\n;; Query time: 12 msec\n;; SERVER: 192.168.1.1#53';
      else if (base === 'whois') demo = 'Domain Name: EXAMPLE.COM\nRegistry Domain ID: 2336799_DOMAIN_COM-VRSN\nRegistrar: IANA\nCreation Date: 1995-08-14T04:00:00Z\nName Server: A.IANA-SERVERS.NET';
      else if (base === 'curl' || base === 'wget') demo = 'HTTP/1.1 200 OK\nServer: nginx\nContent-Type: text/html; charset=UTF-8\nContent-Length: 1256\n\n<title>Demo page</title>\n[demo output]';
      else if (base === 'tcpdump') demo = 'tcpdump: verbose output suppressed, use -v[v]... for full protocol decode\nlistening on eth0, link-type EN10MB (Ethernet), snapshot length 262144 bytes\n12:00:01.220 IP 192.168.1.10.54321 > 93.184.216.34.80: Flags [S], seq 1, win 64240\n12:00:01.241 IP 93.184.216.34.80 > 192.168.1.10.54321: Flags [S.], ack 2, win 65535';
      else if (base === 'sqlmap') demo = "___\n       __H__\n ___ ___[,]_____ ___ ___  {1.8}\n|_ -| . [\"]     | .'| . |\n|___|_  [\"]_|_|_|__,|  _|\n      |_|V...       |_|   \n\n[*] starting @ 12:00:01\n[!] legal disclaimer: demo simulation only\n[*] testing URL 'http://demo.local/?id=1'\n[+] GET parameter 'id' appears vulnerable\n[+] back-end DBMS: MySQL >= 5.0";
      else if (base === 'gobuster' || base === 'ffuf') demo = '/admin                (Status: 301) [Size: 0]\n/login                (Status: 200) [Size: 1420]\n/uploads              (Status: 403) [Size: 276]\n/api                  (Status: 200) [Size: 98]\n====================================================\nFinished (demo)';
      else if (base === 'nikto') demo = '- Nikto v2.5.0 (demo)\n+ Target IP:          10.10.10.10\n+ Target Hostname:    target.local\n+ Server: Apache/2.4.58\n+ /: The X-Frame-Options header is not present.\n+ /admin/: Directory indexing found.\n+ 2 host(s) tested (demo)';
      else if (base === 'hydra') demo = 'Hydra v9.5 (demo) starting at ' + new Date().toLocaleTimeString() + '\n[DATA] max 16 tasks per 1 server\n[22][ssh] host: 10.10.10.10   login: admin   password: (demo)\n1 of 1 target successfully completed (demo)';
      else if (base === 'searchsploit') demo = '------------------------------------------- ---------------------------------\n Exploit Title                             |  Path\n------------------------------------------- ---------------------------------\nApache 2.4.x - Example Issue (demo)        | linux/webapps/00000.txt\n------------------------------------------- ---------------------------------\nShellcodes: No Results (demo)';
      else if (base === 'whatweb') demo = 'http://target.local [200 OK] Apache[2.4.58], Country[RESERVED], HTML5, HTTPServer[Ubuntu Linux][Apache/2.4.58], IP[10.10.10.10], Title[Demo]';
      else if (base === 'hashcat' || base === 'john') demo = 'Loaded 1 password hash (demo)\n[demo]     (hash)\nSession completed (demo) — use only on hashes you own/are authorized to test.';
      else if (base === 'aircrack-ng') demo = 'Opening capture.cap (demo)\nReading packets, please wait...\n1 potential target(s)\n\n[demo] handshake captured — test only on your own lab network.';
      else if (base === 'nc' || base === 'netcat') demo = (arg.indexOf('-l') !== -1 ? 'listening on [any] 4444 ...\nconnect to [192.168.1.10] from (UNKNOWN) [192.168.1.20] 51514\n(demo)' : 'Connection to ' + (arg.split(/\s+/)[0]||'10.10.10.10') + ' port succeeded! (demo)');
      else if (base === 'enum4linux') demo = 'Starting enum4linux v0.9.1 (demo)\n =========================================\n|    Target Information    |\n =========================================\nTarget ........... 10.10.10.10\nRID Range ........ 500-550,1000-1050\n[+] Got domain/workgroup name: WORKGROUP (demo)';
      else if (base === 'wpscan') demo = '____________________________________________________\n __          _______   _____\n \\ \\        / /  __ \\ / ____|\n  \\ \\  /\\  / /| |__) | (___   ___  __ _ _ __\n   \\ \\/  \\/ / |  ___/ \\___ \\ / __|/ _` | \'_ \\\n    \\  /\\  /  | |     ____) | (__| (_| | | | |\n     \\/  \\/   |_|    |_____/ \\___|\\__,_|_| |_|\n\n[+] URL: http://target/ (demo)\n[+] Interesting Finding(s): XML-RPC enabled (demo)';
      else demo = '[+] target: ' + (arg || 'demo.local') + '\n[+] running...\n[+] done (demo simulation)';
      termPre(demo);
      termText(t('terminalTip') || 'SIMULYATSIYA · haqiqiy buyruq bajarilmaydi', 'dim'); return;
    }

    // file-ish safe demos
    if (base === 'mkdir' || base === 'touch' || base === 'cp' || base === 'mv') { termText(t('termDemo') || 'demo mode', 'dim'); termText(base + ': simulated (real files are not changed)', 'ok'); return; }
    if (base === 'rm') { termLine('rm: demo terminal — real fayllar o\'chirilmaydi', 'error'); return; }
    if (base === 'chmod' || base === 'chown' || base === 'mount' || base === 'umount' || base === 'kill') { termText('[' + base + '] demo: command recognized. Real system is not modified.', 'accent'); return; }
    if (base === 'exit' || base === 'logout') { termText('logout (demo terminal) — sahifani yopish shart emas :)', 'dim'); return; }

    // site functions
    if (base === 'commands' || base === 'list') {
      var names = commands().map(function(c){return c.name;});
      termText(names.length + ' ta buyruq:', 'accent');
      termPre(names.join('  '));
      return;
    }
    if (base === 'search' || base === 'findcmd') {
      if (!arg) { termLine('usage: search <query>   (masalan: search network)', 'error'); return; }
      var sc = window.KaliCommon && window.KaliCommon.commandScore;
      var founds = commands().map(function(c){ return {c:c,s: sc?sc(c,arg): ((c.name||'').toLowerCase().indexOf(arg.toLowerCase())!==-1?1:0)}; })
        .filter(function(x){return x.s>0;}).sort(function(a,b){return b.s-a.s;}).slice(0,12).map(function(x){return x.c;});
      if (!founds.length) { termLine('topilmadi: ' + esc(arg), 'error'); return; }
      termText(founds.length + ' ta natija:', 'accent');
      founds.forEach(function(c){ termLine('<button type="button" class="term-open" data-open="' + esc(c.id) + '"><b>' + esc(c.name) + '</b></button> <span class="term-dim">— ' + esc(local(c.desc)) + '</span>'); });
      return;
    }
    if (base === 'open' || base === 'man' || base === 'info' || base === 'show') {
      if (!arg) { termLine('usage: open <command>   (masalan: open nmap)', 'error'); return; }
      var qname = arg.toLowerCase().trim();
      var oc = byId(qname) || commands().find(function(c){return (c.name||'').toLowerCase()===qname;}) || commands().find(function(c){return (c.name||'').toLowerCase().indexOf(qname)===0;});
      if (!oc) { termLine('topilmadi: ' + esc(arg), 'error'); return; }
      openModal(oc.id);
      termText('ochildi: ' + oc.name, 'ok');
      return;
    }
    if (base === 'random') {
      var list = commands();
      var pick = list[Math.floor(Math.random()*list.length)];
      if (pick) { openModal(pick.id); termText('random: ' + pick.name, 'ok'); }
      return;
    }
    if (base === 'fav' || base === 'favs' || base === 'favorites') {
      var favs = getArray('kali_favs', []).map(function(id){ return byId(id); }).filter(Boolean);
      if (!favs.length) { termText(t('savedEmpty') || 'Sevimlilar yo\'q', 'dim'); return; }
      termText('Sevimlilar (' + favs.length + '):', 'accent');
      favs.forEach(function(c){ termLine('<button type="button" class="term-open" data-open="' + esc(c.id) + '"><b>' + esc(c.name) + '</b></button> <span class="term-dim">— ' + esc(local(c.desc)) + '</span>'); });
      return;
    }
    if (base === 'theme') {
      var btn = document.querySelector('[data-a11y="theme"]');
      if (btn) { btn.click(); termText('theme: toggled', 'ok'); } else { termText('theme control topilmadi', 'error'); }
      return;
    }
    if (base === 'lang') {
      var L = (arg || '').toLowerCase();
      if (['uz','ru','en'].indexOf(L) === -1) { termLine('usage: lang uz|ru|en', 'error'); return; }
      if (window.I18N && window.I18N.setLang) { window.I18N.setLang(L); termText('lang: ' + L.toUpperCase(), 'ok'); }
      else { termText('i18n not ready', 'error'); }
      return;
    }
    if (base === 'version' || base === 'about') {
      termText('Kali Linux Command Reference — web demo terminal', 'accent');
      termText('Commands: ' + commands().length + ' | Lang: ' + lang().toUpperCase() + ' | Version: v42', 'ok');
      return;
    }
    if (base === 'man') {
      var m = byId(arg1) || commands().find(function(c){ return (c.name||'').toLowerCase() === arg1; });
      if (!m) { termLine('No manual entry for ' + esc(arg || '(empty)'), 'error'); return; }
      termLine('<span class="term-badge">MAN</span> <b>' + esc(m.name) + '</b>', 'accent');
      termText(local(m.desc) || '', 'ok');
      termLine('<span class="term-info">SYNTAX:</span> ' + colorCode(m.syntax || m.name));
      if (m.options && m.options.length) {
        termText('OPTIONS:', 'dim');
        m.options.slice(0,6).forEach(function(o){ termText('  ' + (o.flag||'') + '  ' + (local(o)||'')); });
      }
      if (m.examples && m.examples.length) {
        termText('EXAMPLES:', 'dim');
        m.examples.slice(0,3).forEach(function(ex){ termLine('  ' + colorCode(ex.cmd)); if (local(ex)) termText('    # ' + local(ex), 'dim'); });
      }
      termLine('<button type="button" class="term-open" data-open="' + esc(m.id) + '">' + esc(t('details') || 'Ochish') + ' →</button>');
      return;
    }
    if (base === 'apt' || base === 'apt-get') {
      if (arg1 === 'update') termPre('Hit:1 http://kali.download/kali kali-rolling InRelease\nReading package lists... Done\nBuilding dependency tree... Done\nAll packages are up to date. (demo)', 'ok');
      else if (arg1 === 'install') termPre('Reading package lists... Done\nBuilding dependency tree... Done\n' + esc(arg.split(/\s+/).slice(1).join(' ') || 'package') + ' is already the newest version (demo).\n0 upgraded, 0 newly installed, 0 to remove.', 'ok');
      else termLine('apt: demo rejim (apt update / apt install <pkg>)', 'dim');
      return;
    }
    if (base === 'systemctl') {
      var svc = arg.split(/\s+/)[1] || arg1 || 'ssh';
      termPre('● ' + esc(svc) + '.service - ' + esc(svc) + ' service (demo)\n     Loaded: loaded (/lib/systemd/system/' + esc(svc) + '.service; enabled)\n     Active: active (running) since Sat 2026-03-01 09:00:00 UTC; 2h ago\n   Main PID: 1024 (' + esc(svc) + ')\n      Tasks: 1 (limit: 4915)\n     Memory: 4.2M\n        CPU: 120ms', 'ok');
      return;
    }
    if (base === 'ss') { termPre('Netid State  Recv-Q Send-Q Local Address:Port  Peer Address:Port Process\ntcp   LISTEN 0      128          0.0.0.0:22         0.0.0.0:*     users:(("sshd",pid=1024,fd=3))\ntcp   LISTEN 0      80         127.0.0.1:5432       0.0.0.0:*     users:(("postgres",pid=1100,fd=6))', 'ok'); return; }
    if (base === 'netstat') { termPre('Active Internet connections (only servers)\nProto Recv-Q Send-Q Local Address           Foreign Address         State\ntcp        0      0 0.0.0.0:22              0.0.0.0:*               LISTEN\ntcp        0      0 127.0.0.1:5432          0.0.0.0:*               LISTEN', 'ok'); return; }
    if (base === 'traceroute') { var th = arg.split(/\s+/).pop() || '1.1.1.1'; termPre('traceroute to ' + esc(th) + ' (' + esc(th) + '), 30 hops max\n 1  192.168.1.1  1.123 ms  1.001 ms  0.987 ms\n 2  10.0.0.1     8.442 ms  8.210 ms  8.100 ms\n 3  * * *\n 4  ' + esc(th) + '   12.400 ms  12.100 ms  12.050 ms (demo)', 'ok'); return; }

    var found = byId(base) || commands().find(function (c) { return (c.name||'').toLowerCase() === base; });
    if (found) {
      termLine('<span class="term-badge">' + esc(t('details') || 'INFO') + '</span> <b>' + esc(found.name) + '</b> <span class="term-dim">— ' + esc(local(found.desc)) + '</span>', 'ok');
      termLine('<span class="term-info">' + esc(t('termSyntax') || 'sintaksis') + ':</span> ' + colorCode(found.syntax || found.name));
      if (found.examples && found.examples.length) {
        termLine('<span class="term-info">' + esc(t('termExample') || 'misol') + ':</span> ' + colorCode(found.examples[0].cmd));
        if (found.examples[1]) termLine('<span class="term-dim">  ' + esc(found.examples[1].cmd) + '</span>');
      }
      termLine('<button type="button" class="term-open" data-open="' + esc(found.id) + '">' + esc(t('details') || 'Ochish') + ' →</button>');
      return;
    }

    termLine('bash: ' + esc(base) + ': command not found', 'error');
    var q = base.toLowerCase();
    var guess = commands().filter(function (c) {
      var n = (c.name||'').toLowerCase();
      return n.indexOf(q) !== -1 || q.indexOf(n) !== -1;
    }).slice(0, 5);
    if (!guess.length) guess = commands().filter(function (c) { return (c.name||'').toLowerCase().indexOf(q.slice(0, 2)) === 0; }).slice(0, 5);
    if (guess.length) termText(t('terminalNotFound') || 'Yaqin buyruqlar:', 'dim');
    if (guess.length) termLine(guess.map(function(c){ return '<button type="button" class="term-open" data-open="' + esc(c.id) + '">' + esc(c.name) + '</button>'; }).join('  '));
    else termText('Yordam uchun: help', 'dim');
    } catch (err) {
      termLine('terminal error: ' + esc(err && err.message ? err.message : String(err)), 'error');
    }
  }

  function termComplete() {
    var input = $('#termInput');
    if (!input) return;
    var value = input.value;
    if (!value.trim()) return;
    var parts = value.split(/\s+/);
    var last = (parts[parts.length - 1] || '').toLowerCase();
    if (!last) return;
    var names = TERM_BUILTINS.concat(commands().map(function (c) { return c.name; }));
    var uniq = [];
    names.forEach(function(n){ if (n && uniq.indexOf(n) === -1) uniq.push(n); });
    if (uniq.indexOf(last) !== -1) { parts[parts.length - 1] = last; input.value = parts.join(' ') + ' '; return; }
    var matches = uniq.filter(function (n) { return n.toLowerCase().indexOf(last) === 0; });
    if (!matches.length) return;
    if (matches.length === 1) {
      parts[parts.length - 1] = matches[0];
      input.value = parts.join(' ') + ' ';
    } else {
      termLine('<span class="term-dim">' + esc(matches.slice(0, 16).join('   ')) + (matches.length>16?' ...':'') + '</span>');
      var prefix = commonPrefix(matches);
      if (prefix.length > last.length) { parts[parts.length - 1] = prefix; input.value = parts.join(' '); }
    }
  }

  function initTerminal() {
    var form = $('#termForm'), input = $('#termInput'), chips = $('#termChips');
    if (!form || !input) return;
    termBanner();
    chips.innerHTML = TERM_CHIPS.map(function (c) {
      return '<button type="button" class="terminal-chip" data-term-run="' + esc(c) + '">' + esc(c) + '</button>';
    }).join('');

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var value = input.value;
      if (!value.trim()) return;
      runTerm(value);
      input.value = '';
    });

    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (termHistory.length) { termIndex = Math.max(0, termIndex - 1); input.value = termHistory[termIndex] || ''; }
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        termIndex = Math.min(termHistory.length, termIndex + 1);
        input.value = termHistory[termIndex] || '';
      } else if (e.key === 'Tab') {
        e.preventDefault(); termComplete();
      } else if (e.ctrlKey && e.key.toLowerCase() === 'l') {
        e.preventDefault(); $('#termBody').innerHTML = ''; termBanner();
      } else if (e.key === 'Escape') {
        if (input.value) { input.value = ''; e.preventDefault(); e.stopPropagation(); }
        else { input.blur(); }
      } else if (e.ctrlKey && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        var v = input.value;
        if (v) termLine('<span class="term-prompt">' + esc(termPrompt()) + '</span> ' + esc(v) + '^C', 'dim');
        input.value = '';
      } else if (e.ctrlKey && e.key.toLowerCase() === 'u') {
        e.preventDefault();
        input.value = '';
      }
    });

    $('#termBody').addEventListener('click', function (e) {
      if (!e.target.closest('button')) input.focus();
    });
    $('#termClear').addEventListener('click', function () { $('#termBody').innerHTML = ''; termBanner(); input.focus(); });
  }

  /* ---------- Command palette ---------- */
  function openPalette() {
    var el = $('#palette');
    if (!el) return;
    rememberFocus();
    el.hidden = false;
    var input = $('#paletteInput');
    input.value = '';
    renderPalette('');
    input.focus();
    syncBodyLock();
  }
  function closePalette() {
    var el = $('#palette');
    if (!el) return;
    el.hidden = true;
    syncBodyLock();
    restoreFocus();
  }
  function palettePages() {
    return [
      { id:'__page_progress', name:t('navProgress'), desc:t('dashSub'), href:'#progress', icon:'PR' },
      { id:'__page_cheat', name:t('navCheat'), desc:'Cheatsheet', href:'cheatsheet.html', icon:'CH' },
      { id:'__page_learn', name:t('navLearn'), desc:'Learning path', href:'learn.html', icon:'LR' },
      { id:'__page_lab', name:t('navLab'), desc:'Lab', href:'lab.html', icon:'LB' },
      { id:'__page_flash', name:t('navFlash'), desc:'Flashcards', href:'flashcards.html', icon:'FC' },
      { id:'__page_exam', name:t('navExam') || 'Exam', desc:'Exam mode', href:'exam.html', icon:'EX' },
      { id:'__page_tools', name:t('navTools'), desc:'Tools', href:'tools.html', icon:'TL' },
      { id:'__page_compare', name:t('navCompare'), desc:t('cmpSub'), href:'#compare', icon:'⇄' },
      { id:'__page_mobile', name:t('navMobile'), desc:'NetHunter Pro', href:'#mobile', icon:'MB' }
    ];
  }

  function renderPalette(query) {
    var q = String(query || '').trim();
    var score = window.KaliCommon && window.KaliCommon.commandScore;
    var cmdItems = commands().map(function (c) {
      return { kind:'cmd', c: c, s: q && score ? score(c, q) : 1 };
    }).filter(function (x) { return x.s > 0; })
      .sort(function (a, b) { return b.s - a.s || a.c.name.localeCompare(b.c.name); })
      .slice(0, 8);

    var pageItems = [];
    if (q) {
      var nq = q.toLowerCase();
      palettePages().forEach(function (p) {
        var hay = (p.name + ' ' + p.desc + ' ' + p.href).toLowerCase();
        if (hay.indexOf(nq) !== -1) pageItems.push({ kind:'page', p: p, s: 2 });
      });
    }
    var merged = pageItems.slice(0, 3).concat(cmdItems).slice(0, 10);
    paletteItems = merged;
    paletteIndex = 0;
    var res = $('#paletteResults');
    if (!res) return;
    res.innerHTML = merged.length ? merged.map(function (x, i) {
      if (x.kind === 'page') {
        var p = x.p;
        return '<button type="button" class="palette-item' + (i === 0 ? ' active' : '') + '" data-palette-href="' + esc(p.href) + '" data-index="' + i + '">' +
          '<span class="palette-item__icon">' + esc(p.icon) + '</span>' +
          '<span class="palette-item__mid"><code>' + esc(p.name) + '</code><span>' + esc(p.desc) + '</span></span>' +
          '<span class="palette-item__cat">' + esc(t('navHome')) + '</span></button>';
      }
      var c = x.c;
      var cat = catById(c.category);
      return '<button type="button" class="palette-item' + (i === 0 ? ' active' : '') + '" data-palette-id="' + esc(c.id) + '" data-index="' + i + '">' +
        '<span class="palette-item__icon">' + esc((c.name || '?').slice(0, 2).toUpperCase()) + '</span>' +
        '<span class="palette-item__mid"><code>' + esc(c.name) + '</code><span>' + esc(local(c.desc)) + '</span></span>' +
        '<span class="palette-item__cat">' + esc(cat[lang()] || cat.uz || '') + '</span></button>';
    }).join('') : '<div class="palette-empty">' + esc(t('paletteEmpty')) + '</div>';
  }
  function movePalette(step) {
    if (!paletteItems.length) return;
    paletteIndex = (paletteIndex + step + paletteItems.length) % paletteItems.length;
    document.querySelectorAll('.palette-item').forEach(function (el, i) {
      el.classList.toggle('active', i === paletteIndex);
      if (i === paletteIndex) el.scrollIntoView({ block: 'nearest' });
    });
  }

  /* ---------- Favorites ---------- */
  function renderFavs() {
    var ids = getArray('kali_favs', []);
    var cmds = commands();
    var favs = ids.map(function (id) { return byId(id, cmds); }).filter(Boolean);
    var badge = $('#favCount');
    if (badge) { badge.textContent = favs.length; badge.hidden = !favs.length; }
    var list = $('#favList');
    if (list) {
      list.innerHTML = favs.length ? favs.map(function (c) {
        return '<div class="fav-row">' +
          '<div class="fav-row__mid"><code>' + esc(c.name) + '</code><span>' + esc(local(c.desc)) + '</span></div>' +
          '<div class="fav-row__act">' +
            '<button type="button" class="mini-btn" data-copy="' + esc(c.syntax || c.name) + '" title="' + esc(t('copy')) + '">⧉</button>' +
            '<button type="button" class="mini-btn mini-btn--red" data-open="' + esc(c.id) + '">' + esc(t('savedOpen')) + '</button>' +
            '<button type="button" class="mini-btn danger" data-fav-remove="' + esc(c.id) + '" title="' + esc(t('savedRemove')) + '">×</button>' +
          '</div></div>';
      }).join('') : '<div class="fav-empty"><b>☆</b>' + esc(t('savedEmpty')) + '</div>';
    }
    var modalFav = document.querySelector('#modal [data-fav]');
    if (modalFav) {
      var active = ids.indexOf(modalFav.getAttribute('data-fav')) !== -1;
      modalFav.textContent = (active ? '★' : '☆') + ' ' + t('save');
    }
  }
  function toggleFav(id) {
    var favs = getArray('kali_favs', []);
    var pos = favs.indexOf(id);
    if (pos === -1) { favs.push(id); toast(t('savedAdded')); }
    else { favs.splice(pos, 1); toast(t('savedRemoved')); }
    store('kali_favs', favs);
    renderFavs();
    renderList();
  }
  function openFavDrawer() { rememberFocus(); renderFavs(); $('#favDrawer').hidden = false; syncBodyLock(); $('#favClose').focus(); }
  function closeFavDrawer() { $('#favDrawer').hidden = true; syncBodyLock(); restoreFocus(); }

  /* ---------- Quiz best score ---------- */
  function renderQuizBest() {
    var best = getObject('kali_quiz_best', null);
    var el = $('#quizBest');
    if (!el) return;
    if (!best || typeof best !== 'object' || !isFinite(Number(best.pct))) { el.hidden = true; return; }
    el.hidden = false;
    el.innerHTML = esc(t('quizBest')) + ': <b>' + esc(Number(best.pct)) + '%</b> · ' +
      esc(Number(best.score) || 0) + '/' + esc(Number(best.total) || 0);
  }
  function saveQuizBest(pct) {
    var best = getObject('kali_quiz_best', null);
    if (!isFinite(Number(best.pct)) || pct > Number(best.pct)) store('kali_quiz_best', { pct: pct, score: quiz.score, total: quiz.questions.length });
    renderQuizBest();
  }

  /* ---------- Progress dashboard ---------- */
  function safeArr(key) { try { var v = JSON.parse(localStorage.getItem(key) || 'null'); return Array.isArray(v) ? v : []; } catch(e) { return []; } }
  function safeObj(key) { try { var v = JSON.parse(localStorage.getItem(key) || 'null'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch(e) { return {}; } }

  function renderDashboard() {
    var host = $('#dashGrid');
    if (!host) return;
    var totalCmd = commands().length || 122;

    var learned = safeArr('kali_progress').length;
    var quizBest = safeObj('kali_quiz_best');
    var quizPct = Number(quizBest.pct || 0);
    if (!isFinite(quizPct)) quizPct = 0;

    var labProg = safeObj('kali_lab_progress');
    var labDone = 0;
    Object.keys(labProg).forEach(function (k) { var e = labProg[k]; if (e && (e.done || e.solved)) labDone++; });
    var labTotal = (window.KALI_LABS && window.KALI_LABS.length) || 35;

    var fc = safeObj('kali_flash_progress');
    var known = 0, learning = 0;
    Object.keys(fc).forEach(function (k) { var e = fc[k]; var box = e && (e.box || e.level || 0); if (box >= 4) known++; else if (box > 0) learning++; });
    var fcTotal = Math.min(totalCmd, 81);

    var cards = [
      { label: t('dashLearned'), value: learned, total: totalCmd, pct: Math.round((learned/totalCmd)*100), hint: t('dashLearnedHint') },
      { label: t('dashQuiz'), value: Math.round(quizPct) + '%', total: '', pct: quizPct, hint: quizBest.score != null ? (quizBest.score + '/' + (quizBest.total||0)) : t('dashNoData') },
      { label: t('dashLab'), value: labDone, total: labTotal, pct: Math.round((labDone/labTotal)*100), hint: t('dashLabHint') },
      { label: t('dashFlash'), value: known, total: fcTotal, pct: Math.round((known/fcTotal)*100), hint: learning + ' ' + t('dashFlashLearning') }
    ];

    var recent = getRecent().slice(0, 6);
    var recentHtml = '';
    if (recent.length) {
      recentHtml = '<div class="dash-recent"><div class="dash-recent__title">' + esc(t('recentTitle') || 'Yaqinda ko\'rilganlar') + '</div><div class="dash-recent__row">' +
        recent.map(function(c){ return '<button type="button" class="dash-recent__chip" data-open="' + esc(c.id) + '"><code>' + esc(c.name) + '</code></button>'; }).join('') +
      '</div></div>';
    }
    host.innerHTML = cards.map(function (c) {
      var totalHtml = c.total !== '' ? '<span>/ ' + esc(c.total) + '</span>' : '';
      var pct = Math.max(0, Math.min(100, c.pct || 0));
      return '<div class="dash-card">' +
        '<div class="dash-card__label">' + esc(c.label) + '</div>' +
        '<div class="dash-card__value">' + esc(c.value) + totalHtml + '</div>' +
        '<div class="dash-card__bar" aria-hidden="true"><i style="width:' + pct + '%"></i></div>' +
        '<div class="dash-card__hint">' + esc(c.hint) + '</div>' +
      '</div>';
    }).join('') + recentHtml;
  }

  function renderAll() {
    renderStats(); renderPopular(); renderTools(); renderPills(); renderList(); renderLearn(); renderSearchHistory();
    var qc = $('#quizCategory');
    if (qc && window.CATEGORIES) {
      qc.innerHTML = '<option value="all">' + esc(t('quizAllCats') || 'Barchasi') + '</option>' + (window.CATEGORIES||[]).map(function(c){ return '<option value="'+esc(c.id)+'">'+esc(local(c))+'</option>'; }).join('');
      qc.addEventListener('change', function(){ buildQuiz({keepWrong:true}); });
    }
    var wo = $('#quizWrongOnly'); if (wo) wo.addEventListener('change', function(){ buildQuiz({keepWrong:true}); });
    var qrt = $('#quizRestartTop'); if (qrt) qrt.addEventListener('click', function(){ buildQuiz(); });
    refreshQuizLang(); renderFavs(); renderQuizBest(); renderExamples(); renderDashboard();
  }

  /* ---------- Xavfsizlik va o'xshash buyruqlar ---------- */
  var DANGEROUS = {
    rm:1,rmdir:1,dd:1,mkfs:1,fdisk:1,parted:1,mount:1,umount:1,chmod:1,chown:1,kill:1,killall:1,
    pkill:1,systemctl:1,service:1,shutdown:1,reboot:1,iptables:1,ufw:1,useradd:1,usermod:1,
    passwd:1,visudo:1,crontab:1,hydra:1,sqlmap:1,msfconsole:1,aircrack:1,airmon:1
  };
  function dangerLevel(c) {
    if (!c) return '';
    if (DANGEROUS[c.id] || DANGEROUS[c.name]) return 'danger';
    if ((c.category || '') === 'pentest' || (c.category || '') === 'network') return 'warn';
    return '';
  }
  function dangerNote(c) {
    var l = dangerLevel(c);
    if (l === 'danger') return t('dangerHigh');
    if (l === 'warn') return t('dangerMid');
    return '';
  }
  function similarCommands(c, limit) {
    var all = commands();
    var baseTags = (c.tags || []).map(function (x) { return String(x).toLowerCase(); });
    var scored = [];
    all.forEach(function (x) {
      if (!x || x.id === c.id) return;
      var s = 0;
      if (x.category === c.category) s += 3;
      var xt = (x.tags || []).map(function (v) { return String(v).toLowerCase(); });
      baseTags.forEach(function (tg) { if (xt.indexOf(tg) !== -1) s += 2; });
      if (s > 0) scored.push({ c: x, s: s });
    });
    scored.sort(function (a, b) { return b.s - a.s || a.c.name.localeCompare(b.c.name); });
    var out = [];
    for (var i = 0; i < scored.length && out.length < (limit || 6); i++) out.push(scored[i].c);
    return out;
  }

  /* ---------- Detail modal ---------- */
  function openModal(id) {
    var c = byId(id);
    if (!c) return;
    rememberFocus();
    closeOverlays();
    rememberFocus();
    currentModalId = c.id;
    var cat = catById(c.category);
    var syntax = c.syntax || c.name;
    $('#modalTitle').textContent = c.name;
    $('#modalLead').textContent = cat[lang()] + ' · ' + local(c.desc);
    var favs = getArray('kali_favs', []);
    var isFav = favs.indexOf(c.id) !== -1;
    var dLevel = dangerLevel(c);
    var dNote = dangerNote(c);
    var related = similarCommands(c, 6);

    var html = '<h3>' + esc(t('detailSynopsis')) + '</h3>' +
      '<div class="modal__syn"><code>' + colorCode(syntax) + '</code>' +
      '<button type="button" class="mini-btn" data-copy="' + esc(syntax) + '">' + esc(t('copy')) + '</button></div>' +

      (dNote ? '<div class="danger-note danger-note--' + esc(dLevel) + '" role="note"><strong>' + esc(t('dangerTitle')) + ':</strong> ' + esc(dNote) + '</div>' : '') +

      '<h3>' + esc(t('detailDesc')) + '</h3><p>' + esc(local(c.desc)) + '</p>' +

      '<h3>' + esc(t('detailOptions')) + '</h3>' +
      ((c.options && c.options.length) ? '<table class="modal__opts"><tbody>' + c.options.map(function (o) {
        return '<tr><td>' + esc(o.flag) + '</td><td>' + esc(local(o)) + '</td></tr>';
      }).join('') + '</tbody></table>' : '<p>' + esc(t('noOptions')) + '</p>') +

      '<h3>' + esc(t('detailExamples')) + '</h3>' +
      ((c.examples && c.examples.length) ? c.examples.map(function (e) {
        return '<div class="modal__ex"><pre><code>' + colorCode(e.cmd) + '</code></pre>' +
          '<p>' + esc(local(e)) + '</p>' +
          '<div style="padding:0 14px 12px"><button type="button" class="mini-btn" data-copy="' + esc(e.cmd) + '">' + esc(t('copy')) + '</button></div></div>';
      }).join('') : '<p>' + esc(t('noOptions')) + '</p>') +

      (c.notice ? '<h3>' + esc(t('ethicsTitle')) + '</h3><div class="modal__notice">' + esc(local(c.notice)) + '</div>' : '') +

      (related.length ? '<h3>' + esc(t('relatedTitle')) + '</h3><div class="related-row">' + related.map(function (r) {
        return '<button type="button" class="related-chip" data-open="' + esc(r.id) + '"><code>' + esc(r.name) + '</code><span>' + esc(local(r.desc)) + '</span></button>';
      }).join('') + '</div>' : '') +

      '<h3>' + esc(t('commonMistakes')) + '</h3><ul class="tips-list">' +
        '<li>' + esc(t('mistakeTip1')) + '</li>' +
        '<li>' + esc(t('mistakeTip2')) + '</li>' +
        (dLevel ? '<li>' + esc(t('mistakeTip3')) + '</li>' : '') +
      '</ul>' +
      '<h3>' + esc(t('whenToUse')) + '</h3><p class="tip-good">' + esc(dLevel==='danger'?t('useTipDanger'):(dLevel==='warn'?t('useTipNet'):t('useTipSafe'))) + '</p>' +
      (dLevel ? '<h3>' + esc(t('whenNotUse')) + '</h3><p class="tip-warn">' + esc(dLevel==='danger'?t('notUseTipDanger'):t('notUseTipNet')) + '</p>' : '') +

      (c.tags && c.tags.length ? '<h3>' + esc(t('detailTags')) + '</h3><p style="color:var(--dim);font:11px var(--mono)">' + c.tags.map(esc).join(' · ') + '</p>' : '') +

      '<div class="modal-actions">' +
        '<button type="button" class="btn btn--ghost" data-copy-link="' + esc(c.id) + '" title="' + esc(t('copyLink')) + '">🔗 ' + esc(t('copyLink')) + '</button>' +
        '<button type="button" class="btn btn--ghost" data-compare="' + esc(c.id) + '">⇄ ' + esc(t('navCompare')) + '</button>' +
        '<button type="button" class="btn btn--ghost" data-fav="' + esc(c.id) + '">' + (isFav ? '★' : '☆') + ' ' + esc(t('save')) + '</button>' +
        '<button type="button" class="btn btn--ghost" data-term-fill="' + esc((c.examples && c.examples[0] && c.examples[0].cmd) || syntax) + '">⌨ ' + esc(t('tryTerminal')) + '</button>' +
        '<button type="button" class="btn btn--red" data-copy="' + esc(syntax) + '">' + COPY_ICON + ' ' + esc(t('copy')) + '</button>' +
      '</div>';

    $('#modalBody').innerHTML = html;
    $('#modal').hidden = false;
    syncBodyLock();
    $('#modalClose').focus();
    if (location.hash !== '#cmd=' + encodeURIComponent(c.id)) {
      history.replaceState(null, '', '#cmd=' + encodeURIComponent(c.id));
    }
  }

  function closeModal() {
    $('#modal').hidden = true;
    currentModalId = null;
    syncBodyLock();
    restoreFocus();
    if (location.hash.indexOf('#cmd=') === 0) history.replaceState(null, '', location.pathname + location.search);
  }

  function handleHash() {
    var match = location.hash.match(/^#cmd=(.+)$/);
    var id = null;
    if (match) { try { id = decodeURIComponent(match[1]); } catch (e) { id = null; } }
    if (id && byId(id)) {
      if ($('#modal').hidden || currentModalId !== id) openModal(id);
    } else if (!$('#modal').hidden) closeModal();
  }

  /* ---------- Events ---------- */
  function init() {
    var params = new URLSearchParams(location.search);
    var preset = params.get('q');
    if (preset) { state.q = preset.trim(); $('#cmdSearch').value = state.q; }
    renderExampleCats();
    renderAll();
    initTerminal();
    if (preset) {
      var h = location.hash.replace(/^#/, '');
      if (!h || h === 'commands') {
        var target = $('#commands');
        if (target) target.scrollIntoView({ behavior: (window.KaliCommon && window.KaliCommon.reduceMotion()) ? 'auto' : 'smooth' });
      }
    }

    var search = $('#cmdSearch');
    search.addEventListener('input', function () {
      state.q = this.value.trim();
      renderList();
      renderSearchHistory();
      clearTimeout(searchSaveTimer);
      if (state.q.length >= 2) {
        searchSaveTimer = setTimeout(function () { rememberSearch(state.q); }, 900);
      }
    });
    search.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && state.q.length >= 2) rememberSearch(state.q);
    });
    search.addEventListener('blur', function () {
      clearTimeout(searchSaveTimer);
      if (state.q.length >= 2) rememberSearch(state.q);
    });

    $('#catPills').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-cat]');
      if (!btn) return;
      state.cat = btn.getAttribute('data-cat');
      renderPills(); renderList();
    });

    /* Tezkor qidiruv */
    $('#paletteOpen').addEventListener('click', openPalette);
    $('#paletteInline').addEventListener('click', openPalette);
    var pInput = $('#paletteInput');
    pInput.addEventListener('input', function () { renderPalette(this.value); });
    pInput.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); movePalette(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); movePalette(-1); }
      else if (e.key === 'Enter') {
        var item = paletteItems[paletteIndex];
        if (item) { e.preventDefault(); closePalette(); openModal(item.id); }
      }
    });
    $('#palette').addEventListener('click', function (e) { if (e.target === this) closePalette(); });

    /* Saqlanganlar */
    $('#favBtn').addEventListener('click', openFavDrawer);
    $('#favClose').addEventListener('click', closeFavDrawer);
    $('#favDrawer').addEventListener('click', function (e) { if (e.target === this) closeFavDrawer(); });
    $('#favClear').addEventListener('click', function () {
      store('kali_favs', []);
      renderFavs(); renderList();
      toast(t('savedCleared'));
    });
    $('#userExport').addEventListener('click', function () {
      if (window.KaliUserData) { window.KaliUserData.export(); toast(t('exportData')); }
    });
    $('#userImportBtn').addEventListener('click', function () { $('#userImportFile').click(); });
    $('#userImportFile').addEventListener('change', function (e) {
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          if (!window.KaliUserData) throw new Error('no helper');
          window.KaliUserData.import(String(reader.result || ''));
          toast(t('dataImported'));
          window.I18N.apply();
          renderAll();
        } catch (err) { toast(t('dataImportFail')); }
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    /* Statistika — har bir klikka ishlaydi */
    document.querySelectorAll('[data-stat]').forEach(function (cell) {
      cell.addEventListener('click', function () {
        var kind = cell.getAttribute('data-stat');
        if (kind === 'commands') {
          state.q = ''; state.cat = 'all'; state.sort = 'default'; state.favOnly = false;
          $('#cmdSearch').value = ''; $('#cmdSort').value = 'default';
          renderPills(); renderList(); renderSearchHistory();
          $('#commands').scrollIntoView({ behavior: (window.KaliCommon && window.KaliCommon.reduceMotion()) ? 'auto' : 'smooth' });
        } else if (kind === 'tools') {
          $('#arsenal').scrollIntoView({ behavior: (window.KaliCommon && window.KaliCommon.reduceMotion()) ? 'auto' : 'smooth' });
        } else if (kind === 'examples') {
          openExamples();
        } else {
          window.I18N.setLang(lang() === 'uz' ? 'ru' : 'uz');
        }
      });
    });

    /* Misollar brauzeri va qidiruv vositalari */
    $('#examplesOpen').addEventListener('click', openExamples);
    $('#examplesClose').addEventListener('click', closeExamples);
    $('#examplesDrawer').addEventListener('click', function (e) { if (e.target === this) closeExamples(); });
    $('#examplesSearch').addEventListener('input', renderExamples);
    $('#examplesCat').addEventListener('change', renderExamples);
    $('#examplesCopyAll').addEventListener('click', function () {
      var cmds = renderExamples().map(function (e) { return e.cmd; });
      if (cmds.length) copy(cmds.join('\n'));
    });
    $('#cmdSort').addEventListener('change', function () { state.sort = this.value; renderList(); });
    $('#favOnly').addEventListener('click', function () { state.favOnly = !state.favOnly; renderList(); });
    $('#clearFilters').addEventListener('click', function () {
      state.q = ''; state.cat = 'all'; state.sort = 'default'; state.favOnly = false;
      $('#cmdSearch').value = ''; $('#cmdSort').value = 'default';
      renderPills(); renderList(); renderSearchHistory();
      toast(t('clearFilters'));
    });

    document.addEventListener('click', function (e) {
      var historyChip = e.target.closest('[data-search-history]');
      if (historyChip) {
        var historyQuery = historyChip.getAttribute('data-search-history') || '';
        state.q = historyQuery;
        if (search) search.value = historyQuery;
        renderList(); renderSearchHistory();
        rememberSearch(historyQuery);
        return;
      }
      var historyClear = e.target.closest('[data-search-history-clear]');
      if (historyClear) {
        store(SEARCH_KEY, []);
        renderSearchHistory();
        return;
      }
      var cmpBtn = e.target.closest('[data-compare]');
      if (cmpBtn) {
        var cmpId = cmpBtn.getAttribute('data-compare');
        closeModal();
        if (window.KaliCompare && typeof window.KaliCompare.compareWith === 'function') {
          window.KaliCompare.compareWith(cmpId);
        } else {
          location.hash = '#compare';
          try { localStorage.setItem('kali_compare', JSON.stringify({ left: cmpId, right: (JSON.parse(localStorage.getItem('kali_compare')||'{}').left)||'grep' })); } catch (e) {}
        }
        return;
      }
      var exCopy = e.target.closest('[data-example-copy]');
      if (exCopy) { copy(exCopy.getAttribute('data-example-copy')); return; }

      var termFill = e.target.closest('[data-term-fill]');
      if (termFill) {
        var tf = termFill.getAttribute('data-term-fill') || '';
        var inp = $('#termInput');
        if (inp) { inp.value = tf; inp.focus(); try { inp.setSelectionRange(inp.value.length, inp.value.length); } catch(e){} }
        closeModal();
        var sec = document.getElementById('terminal');
        if (sec && sec.scrollIntoView) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
        toast(t('terminalReady'));
        return;
      }

      var cardOpen = e.target.closest('[data-open-card]');
      if (cardOpen && !e.target.closest('button, a')) { openModal(cardOpen.getAttribute('data-open-card')); return; }
      var pHref = e.target.closest('[data-palette-href]');
      if (pHref) { e.preventDefault(); closePalette(); location.href = pHref.getAttribute('data-palette-href'); return; }
      var pItem = e.target.closest('[data-palette-id]');
      if (pItem) { closePalette(); openModal(pItem.getAttribute('data-palette-id')); return; }

      var termRun = e.target.closest('[data-term-run]');
      if (termRun) {
        var runCmd = termRun.getAttribute('data-term-run');
        runTerm(runCmd);
        $('#termInput').focus();
        return;
      }

      var favRemove = e.target.closest('[data-fav-remove]');
      if (favRemove) { toggleFav(favRemove.getAttribute('data-fav-remove')); return; }

      var copyLink = e.target.closest('[data-copy-link]');
      if (copyLink) {
        copy(location.href.split('#')[0] + '#cmd=' + encodeURIComponent(copyLink.getAttribute('data-copy-link')), t('linkCopied'));
        return;
      }

      var opt = e.target.closest('[data-quiz-opt]');
      if (opt) {
        if (quiz.answered) return;
        var current = quiz.questions[quiz.index];
        if (!current) return;
        quiz.picked = opt.getAttribute('data-quiz-opt');
        quiz.answered = true;
        if (quiz.picked === current.correct) quiz.score++;
        else quiz.wrong.push(current.correct);
        renderQuiz();
        return;
      }

      var qNext = e.target.closest('#quizNext');
      if (qNext) {
        if (!quiz.answered || qNext.hidden) return;
        quiz.index++; quiz.answered = false; quiz.picked = null;
        renderQuiz();
        return;
      }

      var qRestart = e.target.closest('[data-quiz-restart]');
      if (qRestart) { buildQuiz(); return; }
      var qRetryWrong = e.target.closest('[data-quiz-retry-wrong]');
      if (qRetryWrong) { var wo=$('#quizWrongOnly'); if(wo) wo.checked=true; buildQuiz({keepWrong:true}); return; }

      var copyBtn = e.target.closest('[data-copy]');
      if (copyBtn) { copy(copyBtn.getAttribute('data-copy')); return; }

      var open = e.target.closest('[data-open]');
      if (open) {
        closeOverlays();
        openModal(open.getAttribute('data-open'));
        return;
      }

      var fav = e.target.closest('[data-fav]');
      if (fav) { toggleFav(fav.getAttribute('data-fav')); return; }

      if (e.target.id === 'modal' || e.target.closest('#modalClose')) closeModal();
    });

    document.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (!$('#palette').hidden) { closePalette(); return; }
        if (overlayOpen()) return;
        openPalette();
        return;
      }
      if (e.key === 'Escape') {
        if (!$('#palette').hidden) closePalette();
        else if (!$('#examplesDrawer').hidden) closeExamples();
        else if (!$('#favDrawer').hidden) closeFavDrawer();
        else if (!$('#modal').hidden) closeModal();
        return;
      }
      if (overlayOpen()) return;
      var activeCard = e.target.closest && e.target.closest('[data-open-card]');
      if (activeCard && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault(); openModal(activeCard.getAttribute('data-open-card')); return;
      }
      if (/input|textarea|select/i.test(e.target.tagName)) return;

      if (quiz.questions.length && quiz.index < quiz.questions.length) {
        if (/^[1-4]$/.test(e.key)) {
          var btn = document.querySelectorAll('.quiz-opt')[Number(e.key) - 1];
          if (btn && !btn.disabled) { e.preventDefault(); btn.click(); }
          return;
        }
        if (e.key === 'Enter' && quiz.answered && !$('#quizNext').hidden) {
          e.preventDefault(); $('#quizNext').click(); return;
        }
      }

      if (e.key === '/') { e.preventDefault(); search.focus(); }
    });

    document.addEventListener('langchange', function () { renderExampleCats(); renderAll(); });
    window.addEventListener('hashchange', handleHash);
    handleHash();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
