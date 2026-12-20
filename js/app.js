/* ==========================================================================
   AMC 研題 — 應用程式主邏輯
   Pure static SPA: hash routing, localStorage state, sessionStorage practice.
   ========================================================================== */
(function () {
  'use strict';

  var D = window.AMC_DATA;
  if (!D) { document.getElementById('view').innerHTML = '<p style="padding:30px">資料載入失敗。</p>'; return; }

  var PAPERS = D.papers;
  var Q = D.questions;
  var LETTERS = ['A', 'B', 'C', 'D', 'E'];
  var PAPER_BY_ID = {};
  var ALL_IDS = [];
  PAPERS.forEach(function (p) {
    PAPER_BY_ID[p.id] = p;
    p.questionIds.forEach(function (id) { ALL_IDS.push(id); });
  });

  var STORE_KEY = 'amc-yanti:v1';
  var SESSION_KEY = 'amc-yanti:practice:v1';
  var WEEK = ['日', '一', '二', '三', '四', '五', '六'];

  /* ------------------------------------------------------------------ icons */
  var IC = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.6V21h14V9.6"/><path d="M9.5 21v-6h5v6"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    alert: '<path d="M12 3 2.5 20h19z"/><path d="M12 10v4"/><path d="M12 17h.01"/>',
    user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    back: '<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>',
    chevR: '<path d="m9 18 6-6-6-6"/>',
    chevL: '<path d="m15 18-6-6 6-6"/>',
    chevD: '<path d="m6 9 6 6 6-6"/>',
    bookmark: '<path d="M19 21 12 16l-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>',
    bookmarkFill: '<path fill="currentColor" d="M19 21 12 16l-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    flame: '<path d="M12 22c4 0 7-2.7 7-6.6 0-2.8-1.6-5-3.6-6.6-.2 1.5-1 2.6-2.2 3.2.3-2.9-.9-6.4-4.2-9-1 3.4-4 5.6-4 10.4C5 19.2 8 22 12 22z"/><path d="M12 18.5c1.4 0 2.5-1 2.5-2.4 0-1-.6-1.8-1.5-2.5-.7.9-1.4 1.3-1 2.4-.4-.2-.7-.5-.9-.9-.4.6-.6 1.1-.6 1.8 0 1 .7 1.6 1.5 1.6z"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    sparkles: '<path d="m11 3 1.8 4.7L17.5 9.5l-4.7 1.8L11 16l-1.8-4.7L4.5 9.5l4.7-1.8z"/><path d="m18.5 14 .9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9z"/>',
    trophy: '<path d="M8 21h8"/><path d="M12 17v4"/><path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4a3 3 0 0 0 3 4"/><path d="M17 6h3a3 3 0 0 1-3 4"/>',
    play: '<path fill="currentColor" d="M7 5v14l11-7z"/>',
    trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m6 6 1 14h10l1-14"/>',
    download: '<path d="M12 3v12"/><path d="m8 11 4 4 4-4"/><path d="M4 19h16"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><path d="M12 7.5h.01"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14.5-4L3 9"/><path d="M3 4v5h5"/><path d="M4 13a8 8 0 0 0 14.5 4L21 15"/><path d="M21 20v-5h-5"/>',
    flag: '<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>',
    grid: '<rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/>',
    list: '<path d="M8 6h12"/><path d="M8 12h12"/><path d="M8 18h12"/><path d="M4 6h.01"/><path d="M4 12h.01"/><path d="M4 18h.01"/>',
    arrowR: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
    bulb: '<path d="M9 18h6"/><path d="M10 21h4"/><path d="M12 3a6 6 0 0 0-4 10.5c.8.7 1.4 1.6 1.6 2.5h4.8c.2-.9.8-1.8 1.6-2.5A6 6 0 0 0 12 3z"/>',
    bookOpen: '<path d="M2 4h7a3 3 0 0 1 3 3v14a3 3 0 0 0-3-3H2z"/><path d="M22 4h-7a3 3 0 0 0-3 3v14a3 3 0 0 1 3-3h7z"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4"/><path d="M16 3v4"/><path d="M3 10h18"/>',
    fileText: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6"/><path d="M9 17h6"/>',
    medal: '<circle cx="12" cy="9" r="6"/><path d="m8.5 14-1.5 7 5-3 5 3-1.5-7"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>'
  };

  function icon(name, size, cls) {
    size = size || 20;
    return '<svg class="ic ' + (cls || '') + '" width="' + size + '" height="' + size +
      '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (IC[name] || '') + '</svg>';
  }

  /* ------------------------------------------------------------ utilities */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function dayKey(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function dayOffset(key, delta) {
    var p = key.split('-').map(Number);
    return dayKey(new Date(p[0], p[1] - 1, p[2] + delta));
  }
  function fmtScore(n) { return Number.isInteger(n) ? String(n) : Number(n).toFixed(1); }
  function fmtDuration(sec) {
    sec = Math.max(0, Math.round(sec || 0));
    var m = Math.floor(sec / 60), s = sec % 60;
    if (m >= 60) return Math.floor(m / 60) + ' 小時 ' + (m % 60) + ' 分';
    return m + ' 分 ' + pad2(s) + ' 秒';
  }
  function fmtStudy(sec) {
    sec = Math.max(0, Math.round(sec || 0));
    if (sec < 60) return sec + ' 秒';
    if (sec < 3600) return Math.round(sec / 60) + ' 分鐘';
    return Math.floor(sec / 3600) + ' 小時 ' + Math.round((sec % 3600) / 60) + ' 分';
  }
  function fmtDateTime(ts) {
    var d = new Date(ts);
    return (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function fmtShortDate(key) {
    var p = key.split('-').map(Number);
    return p[1] + '月' + p[2] + '日';
  }
  function initialOf(name) {
    var arr = Array.from(String(name || '').trim());
    return arr.length ? arr[0].toUpperCase() : '同';
  }
  function pct(n) { return Math.round(n * 100); }

  /* -------------------------------------------------------------- storage */
  function defaultState() {
    return {
      v: 1,
      profile: { name: '同學', goal: 10 },
      history: {},
      activity: {},
      exams: {},
      activeExamId: null,
      daily: { date: null, qid: null, done: false }
    };
  }
  function loadState() {
    var s = null;
    try { s = JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); } catch (e) { s = null; }
    var d = defaultState();
    if (!s || typeof s !== 'object') return d;
    s.profile = Object.assign(d.profile, s.profile || {});
    s.history = s.history && typeof s.history === 'object' ? s.history : {};
    s.activity = s.activity && typeof s.activity === 'object' ? s.activity : {};
    s.exams = s.exams && typeof s.exams === 'object' ? s.exams : {};
    s.daily = s.daily && typeof s.daily === 'object' ? s.daily : d.daily;
    if (!s.profile.name) s.profile.name = '同學';
    if (!(s.profile.goal > 0)) s.profile.goal = 10;
    return s;
  }
  function saveState() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* storage unavailable */ }
  }
  var state = loadState();

  function ensureDay(key) {
    key = key || dayKey();
    if (!state.activity[key]) state.activity[key] = { answered: 0, correct: 0, seconds: 0 };
    return state.activity[key];
  }
  function ensureHist(qid) {
    if (!state.history[qid]) {
      state.history[qid] = {
        attempts: 0, correct: 0, wrong: false, resolved: false, bookmarked: false,
        lastChoice: null, lastCorrect: null, updatedAt: 0, updatedDay: '', resolvedAt: 0
      };
    }
    var h = state.history[qid];
    if (h.resolvedAt == null) h.resolvedAt = 0;
    return h;
  }

  /* ------------------------------------------------------- domain helpers */
  function computeScore(paper, answers) {
    var correct = 0, wrong = 0, blank = 0;
    paper.questionIds.forEach(function (qid) {
      var ch = answers[qid];
      if (!ch) { blank++; return; }
      if (ch === Q[qid].answer) correct++; else wrong++;
    });
    var score = paper.scoring === 'amc8' ? correct : correct * 6 + blank * 1.5;
    var answered = correct + wrong;
    return {
      score: score, correct: correct, wrong: wrong, blank: blank,
      total: paper.questionIds.length, answered: answered,
      accuracy: answered ? correct / answered : 0
    };
  }

  function recordAnswer(qid, choice, correct, opts) {
    opts = opts || {};
    var h = ensureHist(qid);
    var source = opts.source || 'practice';
    h.attempts = (h.attempts || 0) + 1;
    if (correct) h.correct = (h.correct || 0) + 1;
    h.lastChoice = choice;
    h.lastCorrect = !!correct;
    h.updatedAt = Date.now();
    h.updatedDay = dayKey();
    var resolvedNow = false;
    if (correct) {
      if (source !== 'exam' && h.wrong && !h.resolved) {
        h.resolved = true;
        h.resolvedAt = Date.now();
        resolvedNow = true;
      }
    } else {
      h.wrong = true;
      h.resolved = false;
      h.resolvedAt = 0;
    }
    if (opts.countActivity !== false) {
      var a = ensureDay(dayKey());
      a.answered++;
      if (correct) a.correct++;
      if (opts.seconds) a.seconds += Math.round(opts.seconds);
    }
    saveState();
    return { entry: h, resolvedNow: resolvedNow };
  }

  function getStreak() {
    var today = dayKey();
    var todayDone = !!(state.activity[today] && state.activity[today].answered > 0);
    var d = todayDone ? today : dayOffset(today, -1);
    var count = 0;
    while (state.activity[d] && state.activity[d].answered > 0) {
      count++;
      d = dayOffset(d, -1);
    }
    return { count: count, todayDone: todayDone };
  }

  function pickDaily(key) {
    var h = 2166136261;
    for (var i = 0; i < key.length; i++) {
      h ^= key.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return ALL_IDS[Math.abs(h) % ALL_IDS.length];
  }
  function getDaily() {
    var today = dayKey();
    if (!state.daily || state.daily.date !== today || !state.daily.qid || !Q[state.daily.qid]) {
      state.daily = { date: today, qid: pickDaily(today), done: false };
      saveState();
    }
    return state.daily;
  }

  function isBm(qid) { return !!(state.history[qid] && state.history[qid].bookmarked); }
  function toggleBookmark(qid) {
    var h = ensureHist(qid);
    h.bookmarked = !h.bookmarked;
    saveState();
    return h.bookmarked;
  }
  function bookmarkedIds() {
    return Object.keys(state.history).filter(function (id) {
      return state.history[id].bookmarked && Q[id];
    }).sort(function (a, b) { return (state.history[b].updatedAt || 0) - (state.history[a].updatedAt || 0); });
  }
  function wrongPendingIds() {
    return ALL_IDS.filter(function (id) {
      var h = state.history[id];
      return h && h.wrong && !h.resolved;
    }).sort(function (a, b) { return (state.history[b].updatedAt || 0) - (state.history[a].updatedAt || 0); });
  }
  function wrongMasteredIds() {
    return ALL_IDS.filter(function (id) {
      var h = state.history[id];
      return h && h.wrong && h.resolved;
    }).sort(function (a, b) {
      var ha = state.history[a], hb = state.history[b];
      return (hb.resolvedAt || hb.updatedAt || 0) - (ha.resolvedAt || ha.updatedAt || 0);
    });
  }
  function submittedExams(paperId) {
    return Object.keys(state.exams).map(function (k) { return state.exams[k]; }).filter(function (e) {
      return e && e.status === 'submitted' && (!paperId || e.paperId === paperId);
    }).sort(function (a, b) { return (b.submittedAt || 0) - (a.submittedAt || 0); });
  }
  function bestScoreForPaper(paperId) {
    var es = submittedExams(paperId);
    if (!es.length) return null;
    var best = 0;
    es.forEach(function (e) { if (e.result && e.result.score > best) best = e.result.score; });
    return best;
  }
  function paperAnsweredCount(paper) {
    return paper.questionIds.filter(function (id) {
      var h = state.history[id];
      return h && h.attempts > 0;
    }).length;
  }
  function overallStats() {
    var answered = 0, correct = 0, seconds = 0, days = 0;
    Object.keys(state.activity).forEach(function (k) {
      var a = state.activity[k] || {};
      if (a.answered > 0) days++;
      answered += a.answered || 0;
      correct += a.correct || 0;
      seconds += a.seconds || 0;
    });
    return { answered: answered, correct: correct, seconds: seconds, days: days, accuracy: answered ? correct / answered : 0 };
  }
  function paperDoneCount(paper) { return paperAnsweredCount(paper); }
  function activeExam() {
    var e = state.activeExamId ? state.exams[state.activeExamId] : null;
    return e && e.status === 'active' ? e : null;
  }

  /* ------------------------------------------------------------ practice */
  var practice = null;
  function loadPractice() {
    try {
      var s = JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null');
      if (s && Array.isArray(s.ids) && s.ids.length && s.ids.every(function (id) { return !!Q[id]; })) return s;
    } catch (e) { /* ignore */ }
    return null;
  }
  function savePractice() {
    try {
      if (practice) sessionStorage.setItem(SESSION_KEY, JSON.stringify(practice));
      else sessionStorage.removeItem(SESSION_KEY);
    } catch (e) { /* ignore */ }
  }
  function newPractice(opts) {
    practice = {
      mode: opts.mode || 'single',
      title: opts.title || '練習',
      sub: opts.sub || '',
      paperId: opts.paperId || null,
      ids: opts.ids.slice(),
      index: Math.max(0, Math.min(opts.ids.length - 1, opts.index || 0)),
      results: {},
      hinted: {},
      startedAt: Date.now(),
      qStart: Date.now(),
      finished: false,
      fallback: opts.fallback || '#/home'
    };
    savePractice();
    return practice;
  }

  function startPaperPractice(paperId) {
    var paper = PAPER_BY_ID[paperId];
    if (!paper) return;
    newPractice({
      mode: 'paper', title: paper.label, sub: '練習模式 · 即時批改',
      paperId: paper.id, ids: paper.questionIds, index: 0,
      fallback: '#/paper/' + paper.id
    });
    navigate('#/practice');
  }
  function startSinglePractice(q) {
    var paper = PAPER_BY_ID[q.paperId];
    newPractice({
      mode: 'single', title: paper.label, sub: '第 ' + q.number + ' 題 · 練習模式',
      paperId: paper.id, ids: paper.questionIds, index: paper.questionIds.indexOf(q.id),
      fallback: '#/paper/' + paper.id
    });
    replaceRoute('#/practice');
  }
  function startDailyPractice() {
    var dl = getDaily();
    newPractice({ mode: 'daily', title: '每日一題', sub: '今日挑戰', ids: [dl.qid], index: 0, fallback: '#/home' });
    navigate('#/practice');
  }
  function startWrongPractice(ids, index, title, sub) {
    if (!ids || !ids.length) { toast('目前沒有可練習的錯題'); return; }
    newPractice({ mode: 'wrong', title: title || '錯題重做', sub: sub || '答對即可攻克', ids: ids, index: index || 0, fallback: '#/wrong' });
    navigate('#/practice');
  }
  function startBookmarkPractice() {
    var ids = bookmarkedIds();
    if (!ids.length) { toast('還沒有收藏的題目'); return; }
    newPractice({ mode: 'bookmark', title: '收藏練習', sub: '已收藏的題目', ids: ids, index: 0, fallback: '#/bookmarks' });
    navigate('#/practice');
  }

  /* ---------------------------------------------------------------- exams */
  function finalizeExam(exam, auto) {
    if (!exam || exam.status === 'submitted') return exam;
    var paper = PAPER_BY_ID[exam.paperId];
    if (!paper) return exam;
    var now = Date.now();
    var elapsed = Math.max(1, Math.min(paper.durationMin * 60, Math.round((now - exam.startedAt) / 1000)));
    var r = computeScore(paper, exam.answers || {});
    paper.questionIds.forEach(function (qid) {
      var ch = exam.answers[qid];
      if (ch) recordAnswer(qid, ch, ch === Q[qid].answer, { source: 'exam', countActivity: true });
    });
    ensureDay(dayKey()).seconds += elapsed;
    exam.status = 'submitted';
    exam.submittedAt = now;
    exam.autoSubmitted = !!auto;
    exam.result = {
      score: r.score, correct: r.correct, wrong: r.wrong, blank: r.blank, total: r.total,
      accuracy: r.accuracy, elapsedSec: elapsed
    };
    if (state.activeExamId === exam.id) state.activeExamId = null;
    // keep history lean
    var done = submittedExams();
    if (done.length > 40) {
      done.slice(40).forEach(function (e) { delete state.exams[e.id]; });
    }
    saveState();
    return exam;
  }

  /* ---------------------------------------------------------- math render */
  function renderMath(root) {
    if (!root || !window.katex) return;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        var v = node.nodeValue;
        if (!v || (v.indexOf('\\(') === -1 && v.indexOf('\\[') === -1)) return NodeFilter.FILTER_REJECT;
        var p = node.parentElement;
        if (!p || p.closest('.katex, script, style, svg, textarea, .no-math')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function (node) {
      var text = node.nodeValue;
      var frag = document.createDocumentFragment();
      var re = /\\\(([\s\S]*?)\\\)|\\\[([\s\S]*?)\\\]/g;
      var last = 0, m;
      while ((m = re.exec(text))) {
        if (m.index > last) frag.appendChild(document.createTextNode(text.slice(last, m.index)));
        var display = m[2] !== undefined;
        var tex = (display ? m[2] : m[1]).trim();
        // "\ " is a TeX control space: trim() removes its space and would
        // leave a dangling backslash (seen in a few source solutions).
        if (/\\$/.test(tex) && tex.match(/\\+$/)[0].length % 2 === 1) tex += ' ';
        var span = document.createElement(display ? 'div' : 'span');
        span.className = 'math' + (display ? ' math-display' : '');
        try {
          window.katex.render(tex, span, { displayMode: display, throwOnError: false, strict: 'ignore', trust: false });
        } catch (e) {
          span.textContent = m[0];
        }
        frag.appendChild(span);
        last = m.index + m[0].length;
      }
      if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
      if (node.parentNode) node.parentNode.replaceChild(frag, node);
    });
  }

  /* ------------------------------------------------------- modal & toast */
  var modal = null;
  function openModal(opts) { modal = opts; renderModal(); }
  function closeModal() {
    if (!modal) return;
    var onDismiss = modal.onDismiss;
    modal = null;
    renderModal();
    if (onDismiss) onDismiss();
  }
  function renderModal() {
    var root = $('#modal-root');
    if (!modal) { root.innerHTML = ''; return; }
    var btns = (modal.actions || []).map(function (a, i) {
      return '<button class="btn ' + (a.cls || 'btn-primary') + '" data-action="modal-act" data-i="' + i + '">' +
        (a.icon ? icon(a.icon, 18) : '') + esc(a.label) + '</button>';
    }).join('');
    root.innerHTML = '<div class="modal-layer" data-action="modal-close">' +
      '<div class="modal-card" role="dialog" aria-modal="true" aria-label="' + esc(modal.title) + '">' +
      '<div class="modal-ic ' + (modal.tone || '') + '">' + icon(modal.icon || 'info', 26) + '</div>' +
      '<h3>' + esc(modal.title) + '</h3>' + (modal.html || '') +
      (modal.facts ? '<div class="modal-facts">' + modal.facts.join('') + '</div>' : '') +
      '<div class="modal-actions">' + btns + '</div></div></div>';
  }
  var toastTimer = null, toastHideTimer = null;
  function toast(msg) {
    var root = $('#toast-root');
    root.innerHTML = '<div class="toast">' + esc(msg) + '</div>';
    var el = root.firstElementChild;
    clearTimeout(toastTimer);
    clearTimeout(toastHideTimer);
    toastTimer = setTimeout(function () {
      if (!el) return;
      el.classList.add('out');
      toastHideTimer = setTimeout(function () { if (root.firstElementChild === el) root.innerHTML = ''; }, 240);
    }, 1900);
  }

  /* ------------------------------------------------------ shared snippets */
  function contestPillClass(contest) {
    return contest === 'amc8' ? 'pill-teal' : contest === 'amc12' ? 'pill-coral' : 'pill-blue';
  }
  function dotsHTML(n) {
    var s = '<span class="dots" aria-label="難度 ' + n + ' / 5">';
    for (var i = 1; i <= 5; i++) s += '<i class="' + (i <= n ? 'on' : '') + '"></i>';
    return s + '</span>';
  }
  function scoreNoteHTML(paper) {
    var txt = paper.scoring === 'amc8'
      ? '每題答對得 1 分，答錯或未答不扣分，滿分 25 分。'
      : '每題答對得 6 分，未答得 1.5 分，答錯不扣分，滿分 150 分。';
    return '<div class="score-note">' + icon('info', 15) + '<span><b>計分方式：</b>' + txt + (paper.scoring === 'amc8' ? '' : ' 空白題仍可拿 1.5 分，不確定時可考慮留空。') + '</span></div>';
  }
  function emptyHTML(iconName, title, text, actions) {
    return '<div class="empty"><div class="em-ic">' + icon(iconName, 28) + '</div><b>' + esc(title) + '</b><span>' + esc(text) + '</span>' + (actions || '') + '</div>';
  }
  function statusPillFor(qid) {
    var h = state.history[qid];
    if (!h || !h.attempts) return '';
    if (h.wrong && !h.resolved) return '<span class="pill pill-red">待攻克</span>';
    if (h.lastCorrect) return '<span class="pill pill-green">已答對</span>';
    if (h.wrong && h.resolved) return '<span class="pill pill-green">已掌握</span>';
    return '<span class="pill pill-red">曾答錯</span>';
  }
  function qRowHTML(q) {
    var h = state.history[q.id];
    var bm = !!(h && h.bookmarked);
    var sp = statusPillFor(q.id);
    return '<div class="q-row" role="button" tabindex="0" data-action="open-q" data-qid="' + q.id + '">' +
      '<div class="q-num c' + q.contest.replace('amc', '') + '"><b>' + q.number + '</b><span>' + q.year + ' ' + esc(q.exam.replace('AMC ', '')) + '</span></div>' +
      '<div class="q-body"><div class="q-top"><span class="pill ' + contestPillClass(q.contest) + '">' + esc(q.label) + '</span>' +
      '<span class="pill">' + esc(q.topicLabel) + '</span>' + sp + '</div>' +
      '<div class="q-prev clamp2">' + esc(q.preview) + '</div>' +
      '<div class="q-foot">' + dotsHTML(q.difficulty) + '<span class="tiny">' + esc(q.difficultyLabel) + '</span>' +
      (h && h.attempts > 0 ? '<span class="tiny">· 練過 ' + h.attempts + ' 次</span>' : '') + '</div></div>' +
      '<button class="q-bm ' + (bm ? 'on' : '') + '" data-action="toggle-bm" data-qid="' + q.id + '" aria-label="' + (bm ? '取消收藏' : '收藏題目') + '" aria-pressed="' + bm + '">' +
      icon(bm ? 'bookmarkFill' : 'bookmark', 18) + '</button></div>';
  }
  function paperRowHTML(paper) {
    var best = bestScoreForPaper(paper.id);
    var done = paperAnsweredCount(paper);
    var total = paper.questionIds.length;
    var p = Math.round(done / total * 100);
    return '<button class="paper-row" data-action="open-paper" data-paper="' + paper.id + '">' +
      '<span class="paper-badge ' + paper.contest + '"><b>' + esc(D.contests[paper.contest].short) + '</b><span>' + (paper.form ? esc(paper.form) + ' 卷' : 'AMC') + '</span></span>' +
      '<span class="paper-main"><span class="paper-title">' + esc(paper.label) + '</span>' +
      '<span class="paper-sub" style="display:block">' + total + ' 題 · ' + paper.durationMin + ' 分鐘 · 滿分 ' + paper.maxScore + ' 分</span>' +
      '<span class="paper-progress"><span class="progress"><i style="width:' + p + '%"></i></span><span>' + done + ' / ' + total + '</span></span></span>' +
      '<span class="paper-side">' + (best !== null
        ? '<span class="score-mini"><b class="num">' + fmtScore(best) + '</b><span>最佳得分</span></span>'
        : '') + icon('chevR', 18) + '</span></button>';
  }
  function solutionHTML(q, opts) {
    opts = opts || {};
    var hints = q.hints || [];
    var showHints = opts.hints !== false;
    return '<div class="solution">' +
      '<div class="sol-h">' + icon('bookOpen', 17) + '完整解析<span class="ans">正確答案 <b>' + q.answer + '</b></span></div>' +
      (showHints && hints.length ? '<div class="sol-hints"><div class="sh-t">' + icon('bulb', 13) + '解題提示</div>' +
        hints.map(function (h, i) { return '<div class="hint-box"><span class="hn">' + (i + 1) + '</span><div class="rich">' + h + '</div></div>'; }).join('') + '</div>' : '') +
      '<div class="rich sol-body">' + q.solution + '</div>' +
      (q.concepts && q.concepts.length ? '<div class="concepts"><span class="cl-t">考點</span>' + q.concepts.map(function (c) { return '<span class="pill pill-blue">' + esc(c) + '</span>'; }).join('') + '</div>' : '') +
      '</div>';
  }
  function questionMetaHTML(q) {
    return '<div class="q-meta"><span class="q-index">第 ' + q.number + ' 題</span>' +
      '<span class="pill ' + contestPillClass(q.contest) + '">' + esc(q.label) + '</span>' +
      '<span class="pill">' + esc(q.topicLabel) + '</span>' +
      '<span class="diff">' + dotsHTML(q.difficulty) + esc(q.difficultyLabel) + '</span></div>';
  }
  function feedbackHTML(res, q) {
    return '<div class="feedback ' + (res.correct ? 'ok' : 'bad') + '">' +
      '<span class="fb-ic">' + icon(res.correct ? 'check' : 'x', 16) + '</span>' +
      (res.correct ? '答對了！思路很清晰' : '答錯了，正確答案是 ' + q.answer) +
      '<span>你用時 ' + Math.round(res.seconds) + ' 秒</span></div>';
  }
  function hintBoxesHTML(hints, count) {
    var s = '';
    for (var i = 0; i < Math.min(count, hints.length); i++) {
      s += '<div class="hint-box"><span class="hn">' + (i + 1) + '</span><div class="rich">' + hints[i] + '</div></div>';
    }
    return s;
  }

  /* ------------------------------------------------- router & navigation */
  var view = $('#view');
  var tabbar = $('#tabbar');
  var navStack = [];
  var currentRoute = { name: 'home', parts: [], query: {} };
  var cleanups = [];
  var examTimerId = null;
  var paletteOpen = false;
  var resFilter = 'all';
  var revOpen = {};
  var wrongTab = 'pending';
  var libState = { tab: 'questions', search: '', exam: 'all', topic: 'all', status: 'all', limit: 20, paperExam: 'all' };
  var deferredPrompt = null;

  function onCleanup(fn) { cleanups.push(fn); }
  function cleanup() {
    cleanups.forEach(function (fn) { try { fn(); } catch (e) { /* ignore */ } });
    cleanups = [];
    if (examTimerId) { clearInterval(examTimerId); examTimerId = null; }
  }
  function parseHash() {
    var raw = location.hash.replace(/^#\/?/, '');
    var idx = raw.indexOf('?');
    var pathPart = idx >= 0 ? raw.slice(0, idx) : raw;
    var qs = idx >= 0 ? raw.slice(idx + 1) : '';
    var parts = pathPart.split('/').filter(Boolean).map(function (p) { try { return decodeURIComponent(p); } catch (e) { return p; } });
    var query = {};
    new URLSearchParams(qs).forEach(function (v, k) { query[k] = v; });
    return { parts: parts, query: query };
  }
  function navigate(to) {
    if (!to) return;
    var target = to.indexOf('#') === 0 ? to : '#/' + to.replace(/^\//, '');
    var cur = location.hash || '#/home';
    if (target === cur) { renderRoute(); return; }
    navStack.push(cur);
    if (navStack.length > 40) navStack.shift();
    location.hash = target;
  }
  function replaceRoute(to) {
    var cur = location.hash || '#/home';
    if (navStack.length && navStack[navStack.length - 1] === cur) navStack.pop();
    if (to === cur) { renderRoute(); return; }
    location.replace(to);
  }
  function goBack(fallback) {
    fallback = fallback || '#/home';
    if (navStack.length) {
      var to = navStack.pop();
      while (to && to === (location.hash || '#/home') && navStack.length) to = navStack.pop();
      if (to && to !== (location.hash || '#/home')) { location.hash = to; return; }
    }
    if ((location.hash || '#/home') === fallback) renderRoute();
    else location.hash = fallback;
  }
  function tabFor(name) {
    if (name === 'home') return 'home';
    if (name === 'library' || name === 'paper') return 'library';
    if (name === 'wrong') return 'wrong';
    if (name === 'me' || name === 'bookmarks' || name === 'result') return 'me';
    return null;
  }
  function updateTabbar(active) {
    if (!active) { tabbar.classList.add('hidden'); tabbar.innerHTML = ''; return; }
    var pending = wrongPendingIds().length;
    var tabs = [
      { id: 'home', label: '首頁', icon: 'home', to: '#/home' },
      { id: 'library', label: '題庫', icon: 'book', to: '#/library' },
      { id: 'wrong', label: '錯題本', icon: 'alert', to: '#/wrong' },
      { id: 'me', label: '我的', icon: 'user', to: '#/me' }
    ];
    tabbar.classList.remove('hidden');
    tabbar.innerHTML = tabs.map(function (t) {
      return '<button class="' + (t.id === active ? 'on' : '') + '" data-action="nav" data-to="' + t.to + '"' +
        (t.id === active ? ' aria-current="page"' : '') + '>' + icon(t.icon, 22) +
        (t.id === 'wrong' && pending > 0 ? '<span class="tab-badge">' + (pending > 99 ? '99+' : pending) + '</span>' : '') +
        '<span>' + t.label + '</span></button>';
    }).join('');
  }
  function renderRoute() {
    cleanup();
    modal = null; renderModal();
    paletteOpen = false;
    var parsed = parseHash();
    var name = parsed.parts[0] || 'home';
    var query = parsed.query;
    if (!location.hash || location.hash === '#' || location.hash === '#/') {
      history.replaceState(null, '', '#/home');
      name = 'home'; parsed.parts = ['home'];
    }
    currentRoute = { name: name, parts: parsed.parts, query: query };
    view.classList.remove('no-scroll');
    view.scrollTop = 0;
    try {
      switch (name) {
        case 'home': if (location.hash.indexOf('?') >= 0) history.replaceState(null, '', '#/home'); renderHome(); break;
        case 'library':
          if (query.tab === 'papers') libState.tab = 'papers';
          else if (query.tab === 'questions') libState.tab = 'questions';
          if (query.contest && D.contests[query.contest]) { libState.tab = 'papers'; libState.paperExam = query.contest; }
          if (query.paper === 'all') libState.paperExam = 'all';
          if (query.topic && D.topics.some(function (t) { return t.id === query.topic; })) { libState.topic = query.topic; libState.tab = 'questions'; }
          renderLibrary();
          break;
        case 'paper': renderPaper(parsed.parts[1]); break;
        case 'q': renderQuestionRoute(parsed.parts[1]); break;
        case 'practice': renderPracticeRoute(); break;
        case 'exam': renderExamRoute(); break;
        case 'result':
          resFilter = 'all'; revOpen = {};
          renderResult(parsed.parts[1]);
          break;
        case 'wrong': wrongTab = 'pending'; renderWrong(); break;
        case 'bookmarks': renderBookmarks(); break;
        case 'me': renderMe(); break;
        default: location.replace('#/home'); return;
      }
    } catch (err) {
      console.error(err);
      view.innerHTML = '<div class="page"><div class="empty"><div class="em-ic">' + icon('alert', 28) + '</div><b>載入時發生問題</b><span>請返回首頁再試一次。</span><button class="btn mt12" data-action="nav" data-to="#/home">返回首頁</button></div></div>';
      updateTabbar('home');
    }
    var tab = tabFor(name);
    updateTabbar(tab);
  }
  function rerenderPreserveScroll(fn) {
    var st = view.scrollTop;
    fn();
    view.scrollTop = st;
  }
  function topbarHTML(title, fallback, right) {
    return '<div class="topbar"><button class="icon-btn" data-action="back" data-fallback="' + fallback + '" aria-label="返回">' +
      icon('back', 20) + '</button><div class="ttl">' + esc(title) + '</div>' +
      (right || '<span style="width:40px;flex:none"></span>') + '</div>';
  }

  /* --------------------------------------------------------------- HOME */
  function renderHome() {
    var now = new Date();
    var hour = now.getHours();
    var greet = hour < 5 ? '夜深了' : hour < 12 ? '早安' : hour < 18 ? '午安' : '晚安';
    var name = (state.profile.name || '同學').trim() || '同學';
    var dateStr = (now.getMonth() + 1) + '月' + now.getDate() + '日 · 星期' + WEEK[now.getDay()];
    var streak = getStreak();
    var goal = state.profile.goal;
    var todayN = (state.activity[dayKey()] && state.activity[dayKey()].answered) || 0;
    var goalPct = Math.min(100, Math.round(todayN / goal * 100));
    var dl = getDaily();
    var dq = Q[dl.qid];
    var dqDone = !!dl.done;
    var ex = activeExam();
    var estTxt = dq.estSeconds >= 60 ? (Math.round(dq.estSeconds / 6) / 10) + ' 分鐘' : dq.estSeconds + ' 秒';

    // weekly chart
    var today = dayKey();
    var days = [];
    for (var i = 6; i >= 0; i--) days.push(dayOffset(today, -i));
    var counts = days.map(function (k) { return (state.activity[k] && state.activity[k].answered) || 0; });
    var weekTotal = counts.reduce(function (a, b) { return a + b; }, 0);
    var maxC = Math.max(goal, Math.max.apply(null, counts), 1);
    var bars = days.map(function (k, idx) {
      var c = counts[idx];
      var isToday = k === today;
      var d = new Date(k.split('-')[0], Number(k.split('-')[1]) - 1, Number(k.split('-')[2]));
      var lbl = isToday ? '今' : WEEK[d.getDay()];
      var h = c > 0 ? Math.max(10, Math.round(c / maxC * 100)) : 0;
      return '<div class="bar-col' + (isToday ? ' today' : '') + '"><div class="bar-val num ' + (c === 0 ? 'zero' : '') + '">' + (c > 0 ? c : '·') + '</div>' +
        '<div class="bar-track"><div class="bar ' + (c > 0 ? 'has' : '') + '" style="height:' + h + '%"></div></div><div class="bar-lbl">' + lbl + '</div></div>';
    }).join('');

    var html = '<div class="screen home">' +
      '<header class="hero"><div class="hero-top"><div><p class="hero-date">' + dateStr + '</p>' +
      '<h1 class="hero-hi">' + greet + '，' + esc(name) + '</h1></div>' +
      '<button class="avatar" data-action="nav" data-to="#/me" aria-label="前往我的學習">' + esc(initialOf(name)) + '</button></div>' +
      '<div class="hero-stats"><div class="glass glass-streak"><span class="flame">' + icon('flame', 20) + '</span>' +
      '<div><b class="num">' + streak.count + '</b><span>連續學習（天）</span></div></div>' +
      '<div class="glass glass-goal"><div class="row-between"><span class="gl">今日目標</span><span class="gv num">' + todayN + ' / ' + goal + ' 題</span></div>' +
      '<div class="progress glass"><i style="width:' + goalPct + '%"></i></div>' +
      '<div class="gn">' + (todayN >= goal ? '今日目標已達成，太棒了！' : '再答 ' + (goal - todayN) + ' 題就達標') + '</div></div></div></header>' +

      '<div class="home-body">' +
      (ex ? '<button class="active-banner" data-action="resume-exam"><span class="pulse"></span><span class="grow"><b>' +
        esc(PAPER_BY_ID[ex.paperId].label) + ' 模考進行中</b><span>已答 ' + Object.keys(ex.answers).length + ' / 25 題 · 按此繼續作答</span></span>' +
        icon('chevR', 18) + '</button>' : '') +

      '<section class="daily-card" aria-label="每日一題"><div class="daily-top"><span class="daily-tag">' + icon('sparkles', 15) + '每日一題</span>' +
      (dqDone ? '<span class="pill pill-green">' + icon('check', 12) + '今日已完成</span>' : '<span class="pill">' + fmtShortDate(today) + '</span>') + '</div>' +
      '<div class="daily-src">' + esc(dq.label) + ' · 第 ' + dq.number + ' 題</div>' +
      '<div class="daily-q">' + esc(dq.preview) + '</div>' +
      '<div class="daily-meta"><span class="pill ' + contestPillClass(dq.contest) + '">' + esc(dq.topicLabel) + '</span>' +
      '<span class="pill">' + dotsHTML(dq.difficulty) + '<span style="margin-left:3px">' + esc(dq.difficultyLabel) + '</span></span>' +
      '<span class="pill">' + icon('clock', 12) + '預估 ' + estTxt + '</span></div>' +
      '<div class="daily-actions">' + (dqDone
        ? '<button class="btn btn-soft grow" data-action="start-daily">' + icon('refresh', 17) + '再練一次</button>'
        : '<button class="btn btn-primary grow" data-action="start-daily">' + icon('play', 16) + '開始作答</button>') + '</div>' +
      (dqDone ? '<div class="daily-done-note">' + icon('check', 14) + '已完成今日挑戰，明天再來答一道新題目</div>' : '') +
      '</section>' +

      '<div class="section-head"><h2 class="h2">選擇級別</h2><button class="link-btn" data-action="nav" data-to="#/library?tab=papers">全部試卷' + icon('chevR', 14) + '</button></div>' +
      '<div class="exam-tiles">' + ['amc8', 'amc10', 'amc12'].map(function (c) {
        var info = D.contests[c];
        var n = PAPERS.filter(function (p) { return p.contest === c; }).length;
        var desc = c === 'amc8' ? '基礎思維' : c === 'amc10' ? '進階解題' : '高中挑戰';
        return '<button class="exam-tile exam-t' + info.short + '" data-action="nav" data-to="#/library?tab=papers&contest=' + c + '">' +
          '<span class="tile-n">' + n + ' 份</span><span class="tile-ic">' + info.short + '</span><b>' + esc(info.label) + '</b><span>' + desc + '</span></button>';
      }).join('') + '</div>' +

      '<div class="section-head"><h2 class="h2">本週學習節奏</h2></div>' +
      '<div class="card chart-card"><div class="chart-head"><b>近 7 日答題數</b><span>共 <em class="num">' + weekTotal + '</em> 題</span></div>' +
      '<div class="chart" role="img" aria-label="近七日答題數長條圖">' + bars + '</div>' +
      '<div class="goal-line">' + icon(todayN >= goal ? 'check' : 'target', 14) + (todayN >= goal
        ? '今日目標 ' + goal + ' 題已達成，太棒了！'
        : '今日已答 ' + todayN + ' 題，距目標還差 ' + (goal - todayN) + ' 題') + '</div></div>' +

      '<div class="section-head"><h2 class="h2">最新試卷</h2><button class="link-btn" data-action="nav" data-to="#/library?tab=papers">查看全部' + icon('chevR', 14) + '</button></div>' +
      '<div class="paper-list">' + PAPERS.slice(0, 5).map(paperRowHTML).join('') + '</div>' +

      '<button class="wrong-banner" data-action="nav" data-to="#/wrong"><span class="wb-ic">' + icon('alert', 21) + '</span>' +
      '<span class="grow"><b>錯題本</b><span>' + (wrongPendingIds().length ? wrongPendingIds().length + ' 道錯題待攻克，重做答對即自動掌握' : '答錯的題目會自動收進這裡，方便重做') + '</span></span>' +
      icon('chevR', 18, 'wb-go') + '</button>' +
      '</div></div>';
    view.innerHTML = html;
  }

  /* ------------------------------------------------------------ LIBRARY */
  function hasLibFilter() {
    return !!(libState.search.trim() || libState.exam !== 'all' || libState.topic !== 'all' || libState.status !== 'all');
  }
  function filteredQuestions() {
    var toks = libState.search.trim().toLowerCase().split(/\s+/).filter(Boolean);
    var out = [];
    for (var i = 0; i < ALL_IDS.length; i++) {
      var id = ALL_IDS[i], q = Q[id];
      if (libState.exam !== 'all' && q.contest !== libState.exam) continue;
      if (libState.topic !== 'all' && q.topic !== libState.topic) continue;
      var h = state.history[id];
      if (libState.status === 'todo' && h && h.attempts > 0) continue;
      if (libState.status === 'done' && !(h && h.attempts > 0)) continue;
      if (libState.status === 'wrong' && !(h && h.wrong && !h.resolved)) continue;
      if (libState.status === 'bm' && !(h && h.bookmarked)) continue;
      if (toks.length) {
        var hay = q.searchText || ((q.label + ' ' + q.preview).toLowerCase());
        var ok = true;
        for (var t = 0; t < toks.length; t++) { if (hay.indexOf(toks[t]) === -1) { ok = false; break; } }
        if (!ok) continue;
      }
      out.push(q);
    }
    return out;
  }
  function libListInnerHTML() {
    var list = filteredQuestions();
    var total = list.length;
    var shown = list.slice(0, libState.limit);
    var html = '<div class="list-meta"><span>共 <b class="num">' + total + '</b> 題' + (total > shown.length ? ' · 已顯示 ' + shown.length : '') + '</span>' +
      (hasLibFilter() ? '<button class="link-inline" data-action="lib-clear">清除篩選</button>' : '') + '</div>';
    if (!total) {
      html += emptyHTML('search', '找不到符合的題目', '試試其他關鍵字，或清除篩選條件查看全部題目。',
        '<button class="btn btn-sm btn-soft" data-action="lib-clear">清除篩選</button>');
    } else {
      html += '<div class="q-list">' + shown.map(qRowHTML).join('') + '</div>';
      if (total > shown.length) {
        html += '<button class="btn btn-ghost btn-block load-more" data-action="lib-more">載入更多題目（尚餘 ' + (total - shown.length) + ' 題）</button>';
      }
    }
    return html;
  }
  function libQuestionsHTML() {
    var examChips = [['all', '全部'], ['amc8', 'AMC 8'], ['amc10', 'AMC 10'], ['amc12', 'AMC 12']];
    var statusChips = [['all', '全部'], ['todo', '未作答'], ['done', '已作答'], ['wrong', '錯題'], ['bm', '已收藏']];
    function chips(group, arr, cur, attr) {
      return arr.map(function (it) {
        var v = typeof it === 'string' ? it : it[0], l = typeof it === 'string' ? it : it[1];
        return '<button class="fchip ' + (cur === v ? 'on' : '') + '" data-action="' + attr + '" data-group="' + group + '" data-value="' + v + '" aria-pressed="' + (cur === v) + '">' + esc(l) + '</button>';
      }).join('');
    }
    return '<div class="search">' + icon('search', 18) +
      '<input id="libSearch" type="text" inputmode="search" enterkeyhint="search" placeholder="搜尋題目、考點或年份，例如「幾何」「2026」" value="' + esc(libState.search) + '" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="搜尋題目">' +
      '<button class="clear-x" id="libClear" data-action="lib-clear-search" aria-label="清除搜尋" style="' + (libState.search ? '' : 'display:none') + '">' + icon('x', 16) + '</button></div>' +
      '<div class="filter-row"><span class="flabel">級別</span>' + chips('exam', examChips, libState.exam, 'lib-filter') + '</div>' +
      '<div class="filter-row"><span class="flabel">課題</span>' + chips('topic', D.topics.map(function (t) { return [t.id, t.label]; }), libState.topic, 'lib-filter') + '</div>' +
      '<div class="filter-row"><span class="flabel">狀態</span>' + chips('status', statusChips, libState.status, 'lib-filter') + '</div>' +
      '<div id="libListWrap">' + libListInnerHTML() + '</div>';
  }
  function libPapersHTML() {
    var chips = [['all', '全部'], ['amc8', 'AMC 8'], ['amc10', 'AMC 10'], ['amc12', 'AMC 12']];
    var html = '<div class="intro-strip" style="margin-top:14px"><span class="is-ic">' + icon('fileText', 19) + '</span>' +
      '<span class="grow"><b>真題試卷</b><span>練習模式即時批改；模考模式限時計分</span></span></div>' +
      '<div class="filter-row" style="margin-top:12px"><span class="flabel">級別</span>' + chips.map(function (it) {
        return '<button class="fchip ' + (libState.paperExam === it[0] ? 'on' : '') + '" data-action="paper-filter" data-value="' + it[0] + '" aria-pressed="' + (libState.paperExam === it[0]) + '"' +
          (it[0] !== 'all' ? ' data-contest="' + it[0] + '"' : '') + '>' + it[1] + '</button>';
      }).join('') + '</div>';
    var ps = PAPERS.filter(function (p) { return libState.paperExam === 'all' || p.contest === libState.paperExam; });
    var years = [];
    ps.forEach(function (p) { if (years.indexOf(p.year) === -1) years.push(p.year); });
    years.sort(function (a, b) { return b - a; }).forEach(function (y) {
      var list = ps.filter(function (p) { return p.year === y; });
      if (!list.length) return;
      html += '<div class="section-head"><h2 class="h2">' + y + ' 年</h2><span class="tiny">' + list.length + ' 份試卷</span></div>' +
        '<div class="paper-list">' + list.map(paperRowHTML).join('') + '</div>';
    });
    if (!ps.length) html += emptyHTML('fileText', '找不到試卷', '請選擇其他級別查看試卷。');
    return html;
  }
  function renderLibrary() {
    var html = '<div class="screen"><div class="page-tight">' +
      '<div class="page-head"><h1 class="h1">題庫</h1><p class="sub">' + D.meta.paperCount + ' 份真題 · ' + D.meta.questionCount + ' 道題目 · 以繁體中文學習</p></div>' +
      '<div class="seg" role="tablist" aria-label="題庫分頁">' +
      '<button role="tab" aria-selected="' + (libState.tab === 'questions') + '" class="' + (libState.tab === 'questions' ? 'on' : '') + '" data-action="lib-tab" data-tab="questions">' + icon('list', 16) + '題目 <em>' + D.meta.questionCount + '</em></button>' +
      '<button role="tab" aria-selected="' + (libState.tab === 'papers') + '" class="' + (libState.tab === 'papers' ? 'on' : '') + '" data-action="lib-tab" data-tab="papers">' + icon('fileText', 16) + '試卷 <em>' + D.meta.paperCount + '</em></button></div>' +
      '<div id="libBody" style="margin-top:12px">' + (libState.tab === 'questions' ? libQuestionsHTML() : libPapersHTML()) + '</div>' +
      '</div></div>';
    view.innerHTML = html;
  }

  /* -------------------------------------------------------- PAPER DETAIL */
  function renderPaper(id) {
    var paper = PAPER_BY_ID[id];
    if (!paper) {
      view.innerHTML = '<div class="screen">' + topbarHTML('試卷詳情', '#/library?tab=papers') + '<div class="page">' +
        emptyHTML('fileText', '找不到這份試卷', '請返回題庫重新選擇。', '<button class="btn btn-sm btn-primary" data-action="nav" data-to="#/library?tab=papers">前往題庫</button>') + '</div></div>';
      return;
    }
    var contest = D.contests[paper.contest];
    var best = bestScoreForPaper(paper.id);
    var done = paperAnsweredCount(paper);
    var examCount = submittedExams(paper.id).length;
    var ex = activeExam();
    var exThis = ex && ex.paperId === paper.id ? ex : null;
    var n = paper.questionIds.length;
    var rows = paper.questionIds.map(function (qid) {
      var q = Q[qid], h = state.history[qid], st;
      if (h && h.attempts) {
        if (h.wrong && !h.resolved) st = '<span class="pill pill-red">待攻克</span>';
        else if (h.lastCorrect) st = '<span class="pill pill-green">已答對</span>';
        else st = '<span class="pill pill-green">已掌握</span>';
      } else st = '<span class="tiny">未作答</span>';
      return '<button class="pd-q" data-action="open-q" data-qid="' + qid + '"><span class="n">' + q.number + '</span>' +
        '<span class="t">' + esc(q.topicLabel) + '</span>' + dotsHTML(q.difficulty) +
        '<span class="st">' + st + '</span>' + icon('chevR', 16, 'chev') + '</button>';
    }).join('');
    view.innerHTML = '<div class="screen">' + topbarHTML(paper.label, '#/library?tab=papers') + '<div class="page">' +
      '<div class="pd-hero ' + paper.contest + '"><div class="pd-exam">' + paper.year + ' 年 · ' + esc(contest.label) + (paper.form ? ' ' + paper.form + ' 卷' : '') + '</div>' +
      '<div class="pd-title">' + esc(paper.label) + '</div><div class="pd-desc">' + esc(contest.desc) + '</div>' +
      '<div class="pd-pills"><span class="pill pill-glass">' + icon('fileText', 13) + n + ' 題</span>' +
      '<span class="pill pill-glass">' + icon('clock', 13) + paper.durationMin + ' 分鐘</span>' +
      '<span class="pill pill-glass">' + icon('trophy', 13) + '滿分 ' + paper.maxScore + ' 分</span></div></div>' +
      '<div class="pd-stats"><div class="pd-stat"><b class="num">' + (best !== null ? fmtScore(best) + '<small>/' + paper.maxScore + '</small>' : '—') + '</b><span>最佳模考得分</span></div>' +
      '<div class="pd-stat"><b class="num">' + done + '<small>/' + n + '</small></b><span>已練習題數</span></div>' +
      '<div class="pd-stat"><b class="num">' + examCount + '</b><span>模考次數</span></div></div>' +
      '<div class="pd-actions"><button class="btn btn-primary" data-action="start-practice" data-paper="' + paper.id + '">' + icon('play', 17) + '開始練習</button>' +
      '<button class="btn btn-coral" data-action="start-exam" data-paper="' + paper.id + '">' + icon('clock', 17) + '模擬考試</button></div>' +
      (exThis ? '<button class="pd-resume" data-action="resume-exam"><span class="pulse"></span><span class="grow" style="text-align:left"><b>模考進行中</b><span>已答 ' + Object.keys(exThis.answers).length + ' / ' + n + ' 題 · 點擊繼續作答</span></span>' + icon('arrowR', 18, 'go') + '</button>' : '') +
      scoreNoteHTML(paper) +
      '<div class="section-head"><h2 class="h2">題目一覽</h2><span class="tiny">共 ' + n + ' 題 · 點擊開始練習</span></div>' +
      '<div class="q-list">' + rows + '</div>' +
      '<p class="data-foot">來源：<a href="' + esc(paper.sourceUrl) + '" target="_blank" rel="noopener" style="color:var(--primary);font-weight:700">LIVE by Po-Shen Loh（中文）</a> · ' +
      '<a href="' + esc(paper.sourceEnUrl) + '" target="_blank" rel="noopener" style="color:var(--primary);font-weight:700">English</a></p>' +
      '</div></div>';
  }

  /* --------------------------------------------------------- WRONG BOOK */
  function wrongCardHTML(qid, mastered) {
    var q = Q[qid], h = state.history[qid] || {};
    var info;
    if (mastered) {
      info = '<span class="good">已掌握</span>' + (h.attempts ? ' · 累計練習 ' + h.attempts + ' 次' : '');
    } else {
      info = '上次作答：' + (h.lastChoice ? '你選了 <b class="bad">' + h.lastChoice + '</b> · ' : '') +
        '正確答案 <b class="good">' + q.answer + '</b>' + (h.attempts > 1 ? ' · 累計練習 ' + h.attempts + ' 次' : '');
    }
    var actions = mastered
      ? '<button class="btn btn-sm btn-soft" data-action="redo-wrong" data-qid="' + qid + '">' + icon('refresh', 14) + '重練</button>' +
        '<button class="btn btn-sm btn-ghost" data-action="unmaster-q" data-qid="' + qid + '">移回待攻克</button>'
      : '<button class="btn btn-sm btn-primary" data-action="redo-wrong" data-qid="' + qid + '">' + icon('refresh', 14) + '重做</button>' +
        '<button class="btn btn-sm btn-soft" data-action="master-q" data-qid="' + qid + '">' + icon('check', 14) + '已掌握</button>';
    return '<div class="wrong-card"><div class="wc-meta">' +
      '<span class="pill ' + contestPillClass(q.contest) + '">' + esc(q.label) + ' · ' + q.number + '</span>' +
      '<span class="pill">' + esc(q.topicLabel) + '</span>' + dotsHTML(q.difficulty) + '</div>' +
      '<div class="wc-prev clamp2">' + esc(q.preview) + '</div>' +
      '<div class="wc-foot" style="flex-wrap:wrap"><div class="wc-info" style="flex:1 1 100%">' + info + '</div>' +
      '<div class="wc-actions" style="margin-left:auto;display:flex;gap:6px">' + actions + '</div></div></div>';
  }
  function renderWrong() {
    var pending = wrongPendingIds(), mastered = wrongMasteredIds();
    var list = wrongTab === 'pending' ? pending : mastered;
    var intro = wrongTab === 'pending'
      ? '<div class="intro-strip"><span class="is-ic">' + icon('alert', 19) + '</span><span class="grow"><b>' +
        (pending.length ? '尚有 ' + pending.length + ' 道錯題待攻克' : '目前沒有待攻克的錯題') + '</b><span>重做時答對，會自動移至「已掌握」</span></span>' +
        '<button class="btn btn-sm btn-coral" data-action="redo-all-wrong"' + (pending.length ? '' : ' disabled') + '>' + icon('refresh', 14) + '全部重做</button></div>'
      : '<div class="intro-strip green"><span class="is-ic">' + icon('check', 19) + '</span><span class="grow"><b>' +
        (mastered.length ? '已掌握 ' + mastered.length + ' 道題目' : '還沒有已掌握的錯題') + '</b><span>隔一段時間再重練，記得更牢</span></span>' +
        '<button class="btn btn-sm btn-soft" data-action="redo-all-mastered"' + (mastered.length ? '' : ' disabled') + '>' + icon('refresh', 14) + '全部重練</button></div>';
    var body;
    if (!list.length) {
      body = wrongTab === 'pending'
        ? emptyHTML('target', '錯題本空空如也', '答錯的題目會自動收錄到這裡；重做時答對，就會自動移到「已掌握」。', '<button class="btn btn-sm btn-soft" data-action="go-library-questions">去題庫練題</button>')
        : emptyHTML('medal', '還沒有已掌握的錯題', '在錯題本重做並答對，或點擊「已掌握」，題目就會出現在這裡。');
    } else {
      body = '<div class="wrong-list">' + list.map(function (qid) { return wrongCardHTML(qid, wrongTab !== 'pending'); }).join('') + '</div>';
    }
    view.innerHTML = '<div class="screen"><div class="page-tight">' +
      '<div class="page-head"><h1 class="h1">錯題本</h1><p class="sub">弱點是進步的起點，把錯題一道道攻克吧</p></div>' +
      '<div class="seg coral" role="tablist" aria-label="錯題狀態">' +
      '<button role="tab" aria-selected="' + (wrongTab === 'pending') + '" class="' + (wrongTab === 'pending' ? 'on' : '') + '" data-action="wrong-tab" data-tab="pending">' + icon('alert', 15) + '待攻克 <em>' + pending.length + '</em></button>' +
      '<button role="tab" aria-selected="' + (wrongTab !== 'pending') + '" class="' + (wrongTab !== 'pending' ? 'on' : '') + '" data-action="wrong-tab" data-tab="mastered">' + icon('check', 15) + '已掌握 <em>' + mastered.length + '</em></button></div>' +
      '<div style="margin-top:12px">' + intro + '</div>' + body +
      '</div></div>';
  }

  /* ---------------------------------------------------------- BOOKMARKS */
  function renderBookmarks() {
    var ids = bookmarkedIds();
    var body;
    if (!ids.length) {
      body = '<div style="margin-top:10px">' + emptyHTML('bookmark', '還沒有收藏的題目', '練習時點擊右上角的書籤圖示，就能把想再看的題目收藏到這裡。', '<button class="btn btn-sm btn-soft" data-action="go-library-questions">去題庫逛逛</button>') + '</div>';
    } else {
      body = '<div class="intro-strip" style="margin-top:12px"><span class="is-ic" style="background:var(--gold-soft);color:var(--gold-deep)">' + icon('bookmarkFill', 18) + '</span>' +
        '<span class="grow"><b>收藏了 ' + ids.length + ' 道題目</b><span>集中練習收藏題目，或逐題取消收藏</span></span>' +
        '<button class="btn btn-sm btn-primary" data-action="start-bookmark-practice">' + icon('play', 14) + '全部練習</button></div>' +
        '<div class="q-list" style="margin-top:12px">' + ids.map(function (id) { return qRowHTML(Q[id]); }).join('') + '</div>';
    }
    view.innerHTML = '<div class="screen">' + topbarHTML('我的收藏', '#/me') + '<div class="page-tight">' + body + '</div></div>';
  }

  /* ---------------------------------------------------------------- ME */
  function renderMe() {
    var name = state.profile.name || '同學';
    var goal = state.profile.goal;
    var streak = getStreak();
    var stats = overallStats();
    var pending = wrongPendingIds().length;
    var bmCount = bookmarkedIds().length;
    var exams = submittedExams();
    var standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
    var goalOpts = [5, 10, 15, 20, 25, 30];

    var histRows = exams.map(function (e) {
      var paper = PAPER_BY_ID[e.paperId];
      if (!paper) return '';
      var r = e.result;
      return '<button class="hist-row" data-action="open-result" data-id="' + e.id + '"><span class="hs"><b class="num">' + fmtScore(r.score) + '</b><span>/ ' + paper.maxScore + ' 分</span></span>' +
        '<span class="hi"><b>' + esc(paper.label) + '</b><span>' + fmtDateTime(e.submittedAt) + ' · 答對 ' + r.correct + ' · 答錯 ' + r.wrong + ' · 未答 ' + r.blank + (e.autoSubmitted ? ' · 自動交卷' : '') + '</span></span>' + icon('chevR', 17, 'chev') + '</button>';
    }).join('');

    var installHTML;
    if (standalone) {
      installHTML = '<div class="ic-head"><span class="mi" style="background:var(--green-soft);color:var(--green)">' + icon('check', 19) + '</span><div><b>已安裝為 App</b><span>你正以全螢幕 App 模式使用，離線也可溫習</span></div></div>';
    } else {
      installHTML = '<div class="ic-head"><span class="mi">' + icon('download', 19) + '</span><div><b>安裝到手機主畫面</b><span>像 App 一樣全螢幕使用，沒有網絡也能溫習</span></div></div>' +
        '<ul class="install-steps">' +
        '<li><i>1</i><span><b>Android（Chrome / Edge）：</b>點瀏覽器選單「⋮」→「安裝應用程式」或「加到主畫面」。</span></li>' +
        '<li><i>2</i><span><b>iPhone / iPad（Safari）：</b>點下方「分享」圖示 →「加入主畫面」→「新增」。</span></li>' +
        '<li><i>3</i><span><b>電腦（Chrome / Edge）：</b>點網址列右側的安裝圖示，或選單中的「安裝 AMC 研題」。</span></li>' +
        '</ul>' +
        (deferredPrompt ? '<button class="btn btn-primary btn-block" data-action="install-app">' + icon('download', 17) + '立即安裝</button>' : '');
    }

    view.innerHTML = '<div class="screen"><div class="page-tight">' +
      '<div class="page-head"><h1 class="h1">我的學習</h1><p class="sub">調整節奏，記錄每一步成長</p></div>' +
      '<div class="me-hero"><div class="me-top"><div class="me-avatar" id="meAvatar">' + esc(initialOf(name)) + '</div>' +
      '<div class="me-name-wrap"><label for="nameInput">暱稱（點擊修改）</label>' +
      '<input class="me-name-input" id="nameInput" type="text" maxlength="12" value="' + esc(name) + '" placeholder="輸入暱稱" autocomplete="off" enterkeyhint="done" aria-label="暱稱"></div></div>' +
      '<div class="me-meta">已學習 ' + stats.days + ' 天 · 連續 ' + streak.count + ' 天 · 累計答對 ' + stats.correct + ' 題</div>' +
      '<div class="me-goal"><div class="mg-h"><b>每日目標</b><span>目前每天 ' + goal + ' 題</span></div><div class="goal-opts">' +
      goalOpts.map(function (g) { return '<button class="goal-opt ' + (goal === g ? 'on' : '') + '" data-action="set-goal" data-goal="' + g + '" aria-pressed="' + (goal === g) + '">' + g + ' 題</button>'; }).join('') +
      '</div></div></div>' +

      '<div class="stats-grid">' +
      '<div class="stat-card"><span class="si">' + icon('bookOpen', 19) + '</span><div><b class="num">' + stats.answered + '</b><span>累計答題</span></div></div>' +
      '<div class="stat-card"><span class="si green">' + icon('target', 19) + '</span><div><b class="num">' + (stats.answered ? pct(stats.accuracy) + '%' : '—') + '</b><span>整體正確率</span></div></div>' +
      '<div class="stat-card"><span class="si gold">' + icon('clock', 19) + '</span><div><b class="num">' + fmtStudy(stats.seconds) + '</b><span>學習時間</span></div></div>' +
      '<div class="stat-card"><span class="si coral">' + icon('flame', 19) + '</span><div><b class="num">' + streak.count + ' 天</b><span>連續學習</span></div></div></div>' +

      '<div class="menu-card">' +
      '<button class="menu-row" data-action="nav" data-to="#/bookmarks"><span class="mi gold">' + icon('bookmark', 18) + '</span><span class="mt"><b>我的收藏</b><span>' + (bmCount ? bmCount + ' 道已收藏題目' : '還沒有收藏題目') + '</span></span>' + icon('chevR', 17, 'chev') + '</button>' +
      '<button class="menu-row" data-action="nav" data-to="#/wrong"><span class="mi coral">' + icon('alert', 18) + '</span><span class="mt"><b>錯題本</b><span>' + (pending ? pending + ' 道錯題待攻克' : '目前沒有待攻克錯題') + '</span></span>' + icon('chevR', 17, 'chev') + '</button>' +
      '<button class="menu-row" data-action="scroll-to" data-target="#examHist"><span class="mi blue">' + icon('medal', 18) + '</span><span class="mt"><b>模擬考試紀錄</b><span>' + (exams.length ? '已完成 ' + exams.length + ' 場模考' : '還沒有模考紀錄') + '</span></span>' + icon('chevR', 17, 'chev') + '</button></div>' +

      '<div id="examHist"><div class="section-head" style="margin-top:22px"><h2 class="h2">模擬考試紀錄</h2><span class="tiny">' + exams.length + ' 場</span></div>' +
      (exams.length ? '<div class="exam-hist">' + histRows + '</div>'
        : '<div class="card" style="text-align:center;padding:20px 16px"><div class="tiny" style="margin-bottom:11px">還沒有模考紀錄。完成一場計時模考，成績與逐題解析會保存在這裡。</div><button class="btn btn-sm btn-primary" data-action="go-papers">' + icon('clock', 15) + '前往模考試卷</button></div>') +
      '</div>' +

      '<div class="section-head" style="margin-top:22px"><h2 class="h2">安裝與離線</h2></div>' +
      '<div class="install-card">' + installHTML + '</div>' +

      '<div class="section-head" style="margin-top:22px"><h2 class="h2">關於資料</h2></div>' +
      '<div class="about-card"><p><b>AMC 研題</b> 收錄 ' + D.meta.paperCount + ' 份 AMC 8 / 10 / 12 真題，共 ' + D.meta.questionCount + ' 道題目（部分題目同時出現於 AMC 10 與 AMC 12 試卷）。題目版權屬美國數學協會（MAA）；繁體中文題面、提示與解析整理自 ' +
      '<a href="' + esc(D.meta.sourceUrl) + '" target="_blank" rel="noopener">' + esc(D.meta.source) + '</a>，經簡繁轉換與版面整理，僅供個人學習使用。</p>' +
      '<p style="margin-top:8px">原始題目與社群解析亦可於 <a href="https://artofproblemsolving.com/wiki/index.php?title=2026_AMC_10A" target="_blank" rel="noopener">AoPS Wiki</a> 查閱（部分網絡環境可能需要完成人機驗證）。</p>' +
      '<div class="about-meta"><span class="pill">版本 ' + esc(D.meta.version) + '</span><span class="pill">資料更新 ' + esc(D.meta.generatedAt) + '</span><span class="pill">' + D.meta.paperCount + ' 份試卷</span><span class="pill">' + D.meta.questionCount + ' 道題目</span></div></div>' +

      '<div class="danger-zone"><button class="reset-btn" data-action="reset-progress">' + icon('trash', 16) + '重設所有學習進度</button></div>' +
      '<p class="data-foot">AMC 研題 · 為手機學習而設計 · 支援離線使用</p>' +
      '</div></div>';
  }

  /* ------------------------------------------------------------ PRACTICE */
  function renderQuestionRoute(qid) {
    var q = Q[qid];
    if (!q) {
      view.innerHTML = '<div class="screen">' + topbarHTML('題目', '#/library') + '<div class="page">' +
        emptyHTML('search', '找不到這道題目', '請返回題庫重新選擇。', '<button class="btn btn-sm btn-primary" data-action="nav" data-to="#/library">前往題庫</button>') + '</div></div>';
      return;
    }
    var prev = navStack.length ? navStack[navStack.length - 1] : '#/paper/' + q.paperId;
    startSinglePractice(q);
    if (practice) { practice.fallback = prev; savePractice(); }
  }
  function renderPracticeRoute() {
    if (!practice) practice = loadPractice();
    if (!practice || !practice.ids || !practice.ids.length) { replaceRoute('#/home'); return; }
    renderPractice();
  }
  function renderPractice(opts) {
    opts = opts || {};
    var p = practice;
    if (!p) return;
    if (p.finished) {
      view.classList.remove('no-scroll');
      view.innerHTML = practiceSummaryHTML(p);
      updateTabbar(null);
      return;
    }
    if (p.index < 0) p.index = 0;
    if (p.index >= p.ids.length) p.index = p.ids.length - 1;
    var qid = p.ids[p.index], q = Q[qid];
    if (!q) { p.index = 0; qid = p.ids[0]; q = Q[qid]; }
    var res = p.results[qid];
    var bm = isBm(qid);
    var hints = q.hints || [];
    var hinted = Math.min(p.hinted[qid] || 0, hints.length);
    var total = p.ids.length;
    view.classList.add('no-scroll');

    var choicesHTML = '<div class="choices" role="group" aria-label="選項">' + LETTERS.map(function (L) {
      var cls = 'choice', mark = '', tag = '';
      if (res) {
        cls += ' locked';
        if (L === q.answer) { cls += ' correct'; mark = icon('check', 18); }
        else if (L === res.choice) { cls += ' wrong'; mark = icon('x', 18); }
        else cls += ' dim';
        if (L === res.choice) tag = '<span class="pill ' + (res.correct ? 'pill-green' : 'pill-red') + '" style="flex:none">你的答案</span>';
      }
      return '<button class="' + cls + '" ' + (res ? 'disabled ' : '') + 'data-action="p-choose" data-choice="' + L + '" aria-label="選項 ' + L + '">' +
        '<span class="cl">' + L + '</span><span class="ct"><span class="rich">' + q.choices[L] + '</span></span>' + tag +
        '<span class="mark">' + mark + '</span></button>';
    }).join('') + '</div>';

    var hintRow = '';
    if (!res && hints.length) {
      hintRow = '<div class="hint-row" style="margin-top:12px;display:flex;align-items:center;gap:8px;flex-wrap:wrap">' +
        '<button class="btn btn-sm btn-soft" data-action="p-hint"' + (hinted >= hints.length ? ' disabled' : '') + '>' +
        icon('bulb', 15) + (hinted >= hints.length ? '已顯示全部提示' : '看提示 (' + hinted + '/' + hints.length + ')') + '</button>' +
        (hinted === 0 ? '<span class="tiny">先想一想，卡住時再逐個解鎖提示</span>' : '') + '</div>';
    }
    var preHints = (!res && hinted > 0) ? '<div class="hints-pre">' + hintBoxesHTML(hints, hinted) + '</div>' : '';
    var after = res ? feedbackHTML(res, q) + solutionHTML(q) : '';
    var last = p.index === total - 1;
    var nextLabel = last ? '完成練習' : (res ? '下一題' : '跳過');
    var nextCls = (res || last) ? 'btn-primary' : 'btn-ghost';
    var nextIcon = last ? 'check' : 'chevR';

    view.innerHTML = '<div class="screen player">' +
      '<div class="p-head"><button class="icon-btn" data-action="p-exit" aria-label="離開練習">' + icon('back', 20) + '</button>' +
      '<div class="p-title"><b>' + esc(p.title) + '</b><span>' + esc(p.sub || '練習模式') + '</span></div>' +
      '<button class="icon-btn ' + (bm ? 'is-on' : '') + '" data-action="toggle-bm" data-qid="' + qid + '" aria-label="' + (bm ? '取消收藏' : '收藏題目') + '" aria-pressed="' + bm + '">' +
      icon(bm ? 'bookmarkFill' : 'bookmark', 20) + '</button></div>' +
      '<div class="p-progress"><div class="progress"><i style="width:' + Math.round((p.index + 1) / total * 100) + '%"></i></div>' +
      '<span class="num">' + (p.index + 1) + ' / ' + total + '</span></div>' +
      '<div class="p-scroll" id="pScroll"><div class="q-card" id="qCard">' + questionMetaHTML(q) +
      '<div class="rich q-text">' + q.question + '</div>' + choicesHTML + hintRow + preHints + after + '</div>' +
      '<div class="answered-note">' + (p.mode === 'wrong' ? '答對即可自動移至「已掌握」' : p.mode === 'daily' ? '每日一題 · 每天進步一點點' : '即時批改 · 答題後自動顯示完整解析') + '</div></div>' +
      '<div class="p-foot"><button class="btn btn-ghost icon-only" data-action="p-prev"' + (p.index === 0 ? ' disabled' : '') + ' aria-label="上一題">' + icon('chevL', 20) + '</button>' +
      '<button class="btn ' + nextCls + ' grow" data-action="p-next">' + nextLabel + icon(nextIcon, 18) + '</button></div>' +
      '</div>';

    renderMath($('#pScroll'));
    var sc = $('#pScroll');
    if (sc && opts.scrollTop != null) sc.scrollTop = opts.scrollTop;
    if (opts.feedback) {
      var fb = $('#qCard .feedback');
      if (fb && fb.scrollIntoView) {
        try { fb.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { /* older browsers */ }
      }
    }
  }
  function pAnswer(choice) {
    var p = practice;
    if (!p || p.finished) return;
    var qid = p.ids[p.index], q = Q[qid];
    if (!q || p.results[qid]) return;
    var correct = choice === q.answer;
    var seconds = Math.max(1, Math.min(900, Math.round((Date.now() - (p.qStart || Date.now())) / 1000)));
    p.results[qid] = { choice: choice, correct: correct, seconds: seconds };
    var rr = recordAnswer(qid, choice, correct, { source: 'practice', seconds: seconds });
    if (p.mode === 'daily') {
      var dl = getDaily();
      if (dl.qid === qid) { dl.done = true; dl.choice = choice; dl.correct = correct; saveState(); }
    }
    savePractice();
    var sc = $('#pScroll');
    var st = sc ? sc.scrollTop : 0;
    renderPractice({ scrollTop: st, feedback: true });
    if (p.mode === 'daily') toast(correct ? '答對了！今日一題已完成' : '今日一題已完成，看看解析吧');
    else if (p.mode === 'wrong' && rr.resolvedNow) toast('答對了！已自動移至「已掌握」');
    else if (p.mode === 'wrong' && !correct) toast('答錯了，這題會繼續留在錯題本');
  }
  function practiceSummaryHTML(p) {
    var total = p.ids.length;
    var answered = 0, correct = 0, wrong = 0, sec = 0, items = [];
    p.ids.forEach(function (id, idx) {
      var r = p.results[id];
      if (r) {
        answered++; sec += r.seconds || 0;
        if (r.correct) correct++;
        else { wrong++; items.push({ id: id, idx: idx, type: 'wrong' }); }
      } else items.push({ id: id, idx: idx, type: 'skip' });
    });
    items.sort(function (a, b) { return a.idx - b.idx; });
    var unanswered = total - answered;
    var pctv = answered ? Math.round(correct / answered * 100) : 0;
    var color = pctv >= 80 ? '#16875b' : pctv >= 60 ? '#2d4bc4' : '#ef6445';
    var title = !answered ? '尚未作答' : pctv >= 80 ? '太棒了，掌握得很好！' : pctv >= 60 ? '不錯，再鞏固一下！' : '別灰心，逐題攻克！';
    var sub;
    if (p.mode === 'wrong') {
      var left = p.ids.filter(function (id) { var h = state.history[id]; return h && h.wrong && !h.resolved; }).length;
      var masteredCount = p.ids.filter(function (id) { var h = state.history[id]; return h && h.wrong && h.resolved; }).length;
      sub = answered
        ? '本次重做 ' + answered + ' 題，已掌握 ' + masteredCount + ' 題' + (left ? '，仍有 ' + left + ' 題待複習。' : '，全部錯題都攻克了，太棒了！')
        : '還沒有作答任何題目，繼續加油。';
    } else {
      sub = '共 ' + total + ' 題，作答 ' + answered + ' 題' + (answered ? '，用時 ' + fmtDuration(sec) : '') + '。';
    }
    var returnLabel = p.mode === 'daily' ? '返回首頁' : p.mode === 'wrong' ? '返回錯題本' : p.mode === 'bookmark' ? '返回收藏' : '返回試卷';
    var actions = '';
    if (unanswered > 0) {
      actions += '<button class="btn btn-primary btn-lg btn-block" data-action="p-continue">' + icon('play', 17) + '繼續作答（尚餘 ' + unanswered + ' 題）</button>';
    } else {
      actions += '<button class="btn btn-primary btn-lg btn-block" data-action="p-return">' + icon('check', 18) + esc(returnLabel) + '</button>';
    }
    if (answered > 0) actions += '<button class="btn btn-soft btn-block" data-action="p-restart">' + icon('refresh', 17) + '再練一次</button>';
    if (unanswered > 0) actions += '<button class="btn btn-ghost btn-block" data-action="p-return">' + esc(returnLabel) + '</button>';

    return '<div class="screen"><div class="p-head"><button class="icon-btn" data-action="p-return" aria-label="返回">' + icon('back', 20) + '</button>' +
      '<div class="p-title"><b>' + esc(p.title) + '</b><span>練習總結</span></div><span style="width:40px;flex:none"></span></div>' +
      '<div class="summary"><div class="sum-orb" style="--p:' + pctv + ';--c:' + color + '"><div class="val"><b class="num">' + pctv + '%</b><span>正確率</span></div></div>' +
      '<div class="sum-title">' + title + '</div><div class="sum-sub">' + esc(sub) + '</div>' +
      '<div class="sum-grid"><div class="sum-cell ok"><b class="num">' + correct + '</b><span>答對</span></div>' +
      '<div class="sum-cell bad"><b class="num">' + wrong + '</b><span>答錯</span></div>' +
      '<div class="sum-cell skip"><b class="num">' + unanswered + '</b><span>未作答</span></div></div>' +
      (items.length ? '<div class="sum-miss"><div class="tiny" style="font-weight:700;margin:0 2px 4px">需要留意的題目（點擊跳回）</div>' +
        items.map(function (it) {
          var q = Q[it.id], r = p.results[it.id];
          var txt = it.type === 'skip' ? '未作答' : '答錯（你選 ' + r.choice + '，正確 ' + q.answer + '）';
          return '<button class="miss-item" data-action="p-jump" data-index="' + it.idx + '"><span class="n ' + (it.type === 'skip' ? 'skip' : '') + '">' + (it.type === 'skip' ? '–' : '✕') + '</span>' +
            '<span class="grow">第 ' + q.number + ' 題 · ' + esc(txt) + '</span>' + icon('chevR', 16) + '</button>';
        }).join('') + '</div>' : '') +
      '<div class="sum-actions">' + actions + '</div></div></div>';
  }
  function pExit() {
    var p = practice;
    if (!p) { navigate('#/home'); return; }
    if (p.finished) { goBack(p.fallback); return; }
    var answered = p.ids.filter(function (id) { return !!p.results[id]; }).length;
    if (!answered) { goBack(p.fallback); return; }
    openModal({
      icon: 'info', title: '先離開練習？', html: '<p>目前已作答 ' + answered + ' 題。離開後本次練習進度不會保留，但答題紀錄已存入學習檔案。</p>',
      actions: [
        { label: '繼續練習', cls: 'btn-primary' },
        { label: '離開練習', cls: 'btn-ghost', onClick: function () { practice = null; savePractice(); goBack(p.fallback); } }
      ]
    });
  }

  /* --------------------------------------------------------------- EXAM */
  function askStartExam(paperId) {
    var paper = PAPER_BY_ID[paperId];
    if (!paper) return;
    var act = activeExam();
    if (act && Date.now() >= act.endsAt) { finalizeExam(act, true); act = null; toast('上一場模考已到時，系統已自動交卷'); }
    var other = act && act.paperId !== paperId ? act : null;
    var same = act && act.paperId === paperId ? act : null;
    if (same) {
      var left = Math.max(0, Math.round((same.endsAt - Date.now()) / 1000));
      openModal({
        icon: 'clock', tone: 'gold', title: '繼續這場模考？',
        html: '<p>你有一場「' + esc(paper.label) + '」模考正在進行中，已作答 ' + Object.keys(same.answers).length + ' / ' + paper.questionIds.length + ' 題。</p>',
        facts: ['<span class="pill pill-gold">剩餘約 ' + Math.ceil(left / 60) + ' 分鐘</span>'],
        actions: [
          { label: '繼續作答', cls: 'btn-primary', onClick: function () { navigate('#/exam'); } },
          { label: '放棄並重新開始', cls: 'btn-ghost', onClick: function () { startExam(paperId); } }
        ]
      });
      return;
    }
    var scoring = paper.scoring === 'amc8' ? '每題答對 1 分，答錯或未答 0 分，滿分 25 分。' : '每題答對 6 分，未答 1.5 分，答錯 0 分，滿分 150 分。';
    openModal({
      icon: 'clock', tone: 'gold', title: '開始計時模考',
      html: '<p>' + esc(paper.label) + '：共 ' + paper.questionIds.length + ' 題，限時 ' + paper.durationMin + ' 分鐘。' + scoring + '開始後計時不會暫停，時間到會自動交卷。</p>' +
        (other ? '<p style="margin-top:8px;color:#a53224"><b>注意：</b>你有一場進行中的「' + esc(PAPER_BY_ID[other.paperId].label) + '」模考，開始新模考會放棄該場進度。</p>' : ''),
      facts: ['<span class="pill pill-blue">' + paper.questionIds.length + ' 題</span>', '<span class="pill pill-gold">' + paper.durationMin + ' 分鐘</span>', '<span class="pill">滿分 ' + paper.maxScore + ' 分</span>'],
      actions: [
        { label: other ? '放棄舊模考並開始' : '確認開始', cls: 'btn-primary', icon: 'play', onClick: function () { startExam(paperId); } },
        { label: '取消', cls: 'btn-ghost' }
      ]
    });
  }
  function startExam(paperId) {
    var paper = PAPER_BY_ID[paperId];
    if (!paper) return;
    var now = Date.now();
    var old = activeExam();
    if (old) { old.status = 'abandoned'; old.abandonedAt = now; }
    var id = 'ex' + now.toString(36) + Math.random().toString(36).slice(2, 6);
    state.exams[id] = {
      id: id, paperId: paperId, startedAt: now, endsAt: now + paper.durationMin * 60000,
      durationMin: paper.durationMin, answers: {}, flags: {}, index: 0, status: 'active'
    };
    state.activeExamId = id;
    saveState();
    closeModal();
    navigate('#/exam');
  }
  function renderExamRoute() {
    var exam = activeExam();
    if (!exam) { toast('目前沒有進行中的模考'); replaceRoute('#/home'); return; }
    if (Date.now() >= exam.endsAt) {
      finalizeExam(exam, true);
      toast('時間到，已自動交卷');
      replaceRoute('#/result/' + exam.id);
      return;
    }
    renderExam();
  }
  function startExamTimer() {
    if (examTimerId) { clearInterval(examTimerId); examTimerId = null; }
    function tick() {
      var e = activeExam();
      var txtEl = $('#examTimerTxt');
      if (!e) { if (examTimerId) { clearInterval(examTimerId); examTimerId = null; } return; }
      var left = Math.max(0, Math.ceil((e.endsAt - Date.now()) / 1000));
      if (txtEl) txtEl.textContent = pad2(Math.floor(left / 60)) + ':' + pad2(left % 60);
      var box = $('#examTimer');
      if (box) {
        box.classList.toggle('warn', left <= 300 && left > 60);
        box.classList.toggle('urgent', left <= 60);
      }
      if (left <= 0) {
        if (examTimerId) { clearInterval(examTimerId); examTimerId = null; }
        modal = null; renderModal();
        paletteOpen = false;
        finalizeExam(e, true);
        toast('時間到，已自動交卷');
        replaceRoute('#/result/' + e.id);
      }
    }
    tick();
    examTimerId = setInterval(tick, 500);
    onCleanup(function () { if (examTimerId) { clearInterval(examTimerId); examTimerId = null; } });
  }
  function renderExam(opts) {
    opts = opts || {};
    var exam = activeExam();
    if (!exam) return;
    var paper = PAPER_BY_ID[exam.paperId];
    var n = paper.questionIds.length;
    if (exam.index < 0) exam.index = 0;
    if (exam.index >= n) exam.index = n - 1;
    var qid = paper.questionIds[exam.index], q = Q[qid];
    var ansCount = paper.questionIds.filter(function (id) { return !!exam.answers[id]; }).length;
    var flagCount = paper.questionIds.filter(function (id) { return !!exam.flags[id]; }).length;
    var isLast = exam.index === n - 1;
    view.classList.add('no-scroll');

    var choicesHTML = '<div class="choices" role="group" aria-label="選項">' + LETTERS.map(function (L) {
      var sel = exam.answers[qid] === L;
      return '<button class="choice ' + (sel ? 'sel' : '') + '" data-action="e-choose" data-choice="' + L + '" aria-pressed="' + sel + '" aria-label="選項 ' + L + '">' +
        '<span class="cl">' + L + '</span><span class="ct"><span class="rich">' + q.choices[L] + '</span></span>' +
        '<span class="mark" style="display:flex;color:var(--primary)">' + (sel ? icon('check', 18) : '') + '</span></button>';
    }).join('') + '</div>';

    var sheet = '';
    if (paletteOpen) {
      sheet = '<div class="sheet-layer"><div class="sheet-back" data-action="e-pal-close"></div><div class="sheet" role="dialog" aria-modal="true" aria-label="答題卡">' +
        '<div class="sheet-h"><div><b>答題卡</b><span>已答 ' + ansCount + ' / ' + n + ' 題 · 標記 ' + flagCount + ' 題</span></div>' +
        '<button class="icon-btn" data-action="e-pal-close" aria-label="關閉答題卡">' + icon('x', 20) + '</button></div>' +
        '<div class="pal-grid">' + paper.questionIds.map(function (id, i) {
          var cls = 'pal-btn' + (exam.answers[id] ? ' ans' : '') + (exam.flags[id] ? ' flag' : '') + (i === exam.index ? ' cur' : '');
          return '<button class="' + cls + '" data-action="e-jump" data-index="' + i + '" aria-label="第 ' + (i + 1) + ' 題' + (exam.answers[id] ? '，已作答' : '，未作答') + (exam.flags[id] ? '，已標記' : '') + '"' + (i === exam.index ? ' aria-current="true"' : '') + '>' + (i + 1) + '</button>';
        }).join('') + '</div>' +
        '<div class="pal-legend"><span><i style="background:var(--primary)"></i>已作答</span><span><i style="background:#e6e1d7"></i>未作答</span><span><i style="background:var(--coral);border-radius:50%"></i>已標記</span><span><i style="background:#fff;border:2px solid var(--ink)"></i>目前題目</span></div>' +
        '<div class="sheet-actions"><button class="btn btn-ghost" data-action="e-pal-close">繼續作答</button><button class="btn btn-coral" data-action="e-submit">' + icon('check', 17) + '交卷</button></div>' +
        '</div></div>';
    }

    view.innerHTML = '<div class="screen exam">' +
      '<div class="exam-top"><button class="icon-btn" data-action="e-close" aria-label="離開模考">' + icon('x', 20) + '</button>' +
      '<div class="ex-title"><b>' + esc(paper.label) + ' · 模考</b><span>第 ' + (exam.index + 1) + ' / ' + n + ' 題 · 標記 ' + flagCount + ' 題</span></div>' +
      '<div class="timer" id="examTimer" role="timer" aria-label="剩餘作答時間">' + icon('clock', 15) + '<span id="examTimerTxt" class="num">--:--</span></div></div>' +
      '<div class="exam-sub"><div class="progress"><i style="width:' + Math.round(ansCount / n * 100) + '%"></i></div><span>已答 <b>' + ansCount + '</b> / ' + n + '</span></div>' +
      '<div class="exam-scroll" id="examScroll"><div class="exam-card" id="examCard">' + questionMetaHTML(q) +
      '<div class="rich q-text">' + q.question + '</div>' + choicesHTML +
      '<div class="exam-tools"><button class="flag-btn ' + (exam.flags[qid] ? 'on' : '') + '" data-action="e-flag" aria-pressed="' + !!exam.flags[qid] + '">' +
      icon('flag', 15) + (exam.flags[qid] ? '已標記 · 待回頭檢查' : '標記此題') + '</button><span class="tiny">單選題</span></div></div>' +
      '<div class="exam-note">' + icon('info', 13) + '模考中不顯示答案，交卷後可查看完整解析</div></div>' +
      '<div class="exam-foot"><button class="icon-btn" data-action="e-prev"' + (exam.index === 0 ? ' disabled' : '') + ' aria-label="上一題">' + icon('chevL', 20) + '</button>' +
      '<button class="btn btn-soft pal-toggle" data-action="e-palette">' + icon('grid', 18) + '答題卡</button>' +
      (isLast
        ? '<button class="btn btn-coral submit-btn" data-action="e-submit">' + icon('check', 18) + '交卷</button>'
        : '<button class="btn btn-primary next-btn" data-action="e-next">下一題' + icon('chevR', 18) + '</button>') +
      '</div>' + sheet + '</div>';

    renderMath($('#examScroll'));
    var sc = $('#examScroll');
    if (sc && opts.scrollTop != null) sc.scrollTop = opts.scrollTop;
    startExamTimer();
    updateTabbar(null);
  }
  function askSubmitExam() {
    var exam = activeExam();
    if (!exam) return;
    var paper = PAPER_BY_ID[exam.paperId];
    var r = computeScore(paper, exam.answers);
    var flagged = paper.questionIds.filter(function (id) { return !!exam.flags[id]; }).length;
    var msg = r.blank > 0
      ? '還有 ' + r.blank + ' 題未作答。' + (paper.scoring === 'amc8' ? '未答題目不計分。' : '未答題目可得 1.5 分，空白交卷仍可保住部分分數。')
      : '所有題目都已作答。';
    openModal({
      icon: 'fileText', tone: 'gold', title: '確認交卷？',
      html: '<p>' + msg + '交卷後將無法修改答案，並會立即顯示成績與逐題解析。</p>',
      facts: ['<span class="pill pill-green">已答 ' + r.answered + '</span>', '<span class="pill pill-red">未答 ' + r.blank + '</span>', '<span class="pill pill-gold">標記 ' + flagged + '</span>'],
      actions: [
        { label: '確認交卷', cls: 'btn-primary', icon: 'check', onClick: function () {
          var ex = activeExam();
          if (!ex) return;
          finalizeExam(ex, false);
          replaceRoute('#/result/' + ex.id);
        } },
        { label: '繼續作答', cls: 'btn-ghost' }
      ]
    });
  }
  function askCloseExam() {
    var exam = activeExam();
    if (!exam) return;
    var paper = PAPER_BY_ID[exam.paperId];
    var left = Math.max(0, Math.ceil((exam.endsAt - Date.now()) / 60000));
    openModal({
      icon: 'clock', tone: 'gold', title: '暫時離開模考？',
      html: '<p>計時不會暫停，你的作答已自動儲存。之後可從首頁或試卷頁的「模考進行中」橫幅繼續作答；時間到仍會自動交卷。</p>',
      facts: ['<span class="pill pill-gold">剩餘約 ' + left + ' 分鐘</span>', '<span class="pill">已答 ' + Object.keys(exam.answers).length + ' / ' + paper.questionIds.length + ' 題</span>'],
      actions: [
        { label: '繼續作答', cls: 'btn-primary' },
        { label: '離開並保留進度', cls: 'btn-ghost', onClick: function () { goBack('#/home'); } }
      ]
    });
  }

  /* ------------------------------------------------------------- RESULT */
  function verdictFor(score, max) {
    var ratio = max ? score / max : 0;
    if (ratio >= 0.85) return '表現卓越，繼續保持！';
    if (ratio >= 0.65) return '表現不錯，再上一層樓！';
    if (ratio >= 0.4) return '已有基礎，針對錯題加強！';
    return '別灰心，從錯題本重新出發！';
  }
  function revItemHTML(qid, exam) {
    var q = Q[qid];
    var userAns = exam.answers[qid] || null;
    var ok = userAns && userAns === q.answer;
    var cls = !userAns ? 'skip' : ok ? 'ok' : 'bad';
    var statusPill = cls === 'ok' ? '<span class="pill pill-green">答對</span>' : cls === 'bad' ? '<span class="pill pill-red">答錯</span>' : '<span class="pill">未作答</span>';
    var ansTag = userAns ? '<span class="pill" style="font-weight:700;flex:none">你選 ' + userAns + '</span>' : '';
    var open = !!revOpen[qid];
    var head = '<button class="rev-head ' + cls + '" data-action="rev-toggle" data-qid="' + qid + '" aria-expanded="' + open + '">' +
      '<span class="rn">' + q.number + '</span><span class="rt"><b>' + esc(q.topicLabel) + statusPill + '</b><span>' + esc(q.preview) + '</span></span>' +
      ansTag + icon('chevD', 18, 'chev') + '</button>';
    if (!open) return '<div class="rev-item">' + head + '</div>';
    var choices = '<div class="choices" role="group" aria-label="選項（已鎖定）">' + LETTERS.map(function (L) {
      var c = 'choice locked', mark = '', tag = '';
      if (L === q.answer) { c += ' correct'; mark = icon('check', 18); }
      else if (L === userAns) { c += ' wrong'; mark = icon('x', 18); }
      else c += ' dim';
      if (L === userAns) tag = '<span class="pill ' + (L === q.answer ? 'pill-green' : 'pill-red') + '" style="flex:none">你的答案</span>';
      return '<div class="' + c + '"><span class="cl">' + L + '</span><span class="ct"><span class="rich">' + q.choices[L] + '</span></span>' + tag + '<span class="mark">' + mark + '</span></div>';
    }).join('') + '</div>';
    return '<div class="rev-item open">' + head + '<div class="rev-body"><div class="rev-sep"></div>' +
      '<div class="rich q-text">' + q.question + '</div>' + choices + solutionHTML(q) + '</div></div>';
  }
  function renderResult(examId) {
    var exam = state.exams[examId];
    var paper = exam && PAPER_BY_ID[exam.paperId];
    if (!exam || !paper || exam.status !== 'submitted' || !exam.result) {
      view.innerHTML = '<div class="screen">' + topbarHTML('模考成績', '#/me') + '<div class="page">' +
        emptyHTML('fileText', '找不到這場模考紀錄', '紀錄可能已被重設或清除。', '<button class="btn btn-sm btn-primary" data-action="nav" data-to="#/home">返回首頁</button>') + '</div></div>';
      return;
    }
    var r = exam.result;
    var attend = r.wrong + r.blank;
    var reviewIds = paper.questionIds.filter(function (qid) {
      if (resFilter === 'wrong') { var ch = exam.answers[qid]; return !ch || ch !== Q[qid].answer; }
      return true;
    });
    var revHTML = reviewIds.length
      ? '<div class="rev-list">' + reviewIds.map(function (qid) { return revItemHTML(qid, exam); }).join('') + '</div>'
      : emptyHTML('trophy', '全部答對，太厲害了！', '這場模考沒有錯題或未作答的題目。', '<button class="btn btn-sm btn-soft" data-action="rev-filter" data-filter="all">查看全部題目</button>');

    view.innerHTML = '<div class="screen">' + topbarHTML('模考成績', '#/me') + '<div class="page">' +
      '<div class="result-hero"><span class="rh-pill">' + icon('trophy', 13) + '模考完成' + (exam.autoSubmitted ? ' · 到時自動交卷' : '') + '</span>' +
      '<div class="rh-score"><b class="num">' + fmtScore(r.score) + '</b><span>/ ' + paper.maxScore + ' 分</span></div>' +
      '<div class="rh-label">' + verdictFor(r.score, paper.maxScore) + '</div>' +
      '<div class="rh-sub">' + esc(paper.label) + ' · ' + fmtDateTime(exam.submittedAt) + '</div>' +
      '<div class="rh-meta"><span class="pill pill-glass">' + icon('clock', 12) + '用時 ' + fmtDuration(r.elapsedSec) + '</span>' +
      '<span class="pill pill-glass">' + icon('target', 12) + '答對率 ' + pct(r.accuracy || 0) + '%</span></div></div>' +
      '<div class="res-grid"><div class="res-cell ok"><b class="num">' + r.correct + '</b><span>答對</span></div>' +
      '<div class="res-cell bad"><b class="num">' + r.wrong + '</b><span>答錯</span></div>' +
      '<div class="res-cell skip"><b class="num">' + r.blank + '</b><span>未答</span></div>' +
      '<div class="res-cell"><b class="num">' + pct(r.accuracy || 0) + '%</b><span>答對率</span></div></div>' +
      '<div class="res-actions"><button class="btn btn-primary" data-action="retake-exam" data-paper="' + paper.id + '">' + icon('refresh', 17) + '再考一次</button>' +
      '<button class="btn btn-ghost" data-action="open-paper" data-paper="' + paper.id + '">' + icon('fileText', 17) + '查看試卷</button></div>' +
      scoreNoteHTML(paper) +
      (r.wrong > 0 ? '<div class="daily-done-note" style="margin-top:10px">' + icon('alert', 13) + '答錯的 ' + r.wrong + ' 道題目已自動收進錯題本，記得重做攻克。</div>' : '') +
      '<div class="rev-tools"><b>逐題解析</b><div class="rev-filter" role="tablist" aria-label="解析篩選">' +
      '<button class="' + (resFilter === 'all' ? 'on' : '') + '" data-action="rev-filter" data-filter="all">全部 ' + paper.questionIds.length + '</button>' +
      '<button class="' + (resFilter === 'wrong' ? 'on' : '') + '" data-action="rev-filter" data-filter="wrong">只看錯題 ' + attend + '</button></div></div>' +
      revHTML + '</div></div>';

    $$('.rev-item.open .rev-body').forEach(function (el) { renderMath(el); });
  }

  /* ------------------------------------------------------------- ACTIONS */
  function resetLibState() {
    libState.search = ''; libState.exam = 'all'; libState.topic = 'all'; libState.status = 'all';
    libState.paperExam = 'all'; libState.limit = 20;
  }
  function updateLibList() {
    var wrap = $('#libListWrap');
    if (wrap) wrap.innerHTML = libListInnerHTML();
  }
  function onToggleBm(t) {
    var qid = t.dataset.qid;
    var on = toggleBookmark(qid);
    toast(on ? '已加入收藏' : '已取消收藏');
    if (currentRoute.name === 'library' || currentRoute.name === 'bookmarks') {
      rerenderPreserveScroll(currentRoute.name === 'library' ? renderLibrary : renderBookmarks);
      return;
    }
    $$('[data-action="toggle-bm"][data-qid="' + qid + '"]').forEach(function (b) {
      var svg = b.querySelector('svg');
      var sz = svg ? Number(svg.getAttribute('width')) || 20 : 20;
      b.classList.toggle('is-on', on);
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
      b.setAttribute('aria-label', on ? '取消收藏' : '收藏題目');
      b.innerHTML = icon(on ? 'bookmarkFill' : 'bookmark', sz);
    });
  }
  function onInstall() {
    if (!deferredPrompt) { toast('請依照下方步驟安裝'); return; }
    var ev = deferredPrompt;
    deferredPrompt = null;
    try { ev.prompt(); } catch (e) { /* ignore */ }
    if (ev.userChoice && ev.userChoice.then) {
      ev.userChoice.then(function (choice) {
        if (choice && choice.outcome === 'accepted') toast('正在安裝 AMC 研題…');
        else toast('已取消安裝');
        if (currentRoute.name === 'me') rerenderPreserveScroll(renderMe);
      }).catch(function () {});
    }
  }
  function onResetProgress() {
    openModal({
      icon: 'trash', tone: 'red', title: '重設所有學習進度？',
      html: '<p>這會清除所有答題紀錄、錯題本、收藏、模考成績與每日一題狀態，且無法復原。你的暱稱與每日目標會保留。</p>',
      actions: [
        { label: '確認重設', cls: 'btn-coral', icon: 'trash', onClick: function () {
          state.history = {}; state.activity = {}; state.exams = {}; state.activeExamId = null;
          state.daily = { date: null, qid: null, done: false };
          practice = null; savePractice(); saveState();
          closeModal();
          toast('已重設所有學習進度');
          if (currentRoute.name === 'me') { view.scrollTop = 0; renderMe(); updateTabbar('me'); }
          else renderRoute();
        } },
        { label: '取消', cls: 'btn-ghost' }
      ]
    });
  }
  function currentScroll() { return view.scrollTop || 0; }

  function handleAction(act, t, e) {
    var d = t.dataset, p, exam, paper, qid, sc, st, ids, idx, h;
    switch (act) {
      /* navigation */
      case 'nav': navigate(d.to); break;
      case 'back': goBack(d.fallback || '#/home'); break;
      case 'open-q': if (d.qid) navigate('#/q/' + d.qid); break;
      case 'open-paper': if (d.paper) navigate('#/paper/' + d.paper); break;
      case 'open-result': if (d.id) navigate('#/result/' + d.id); break;
      case 'resume-exam': navigate('#/exam'); break;
      case 'start-practice': startPaperPractice(d.paper); break;
      case 'start-exam': askStartExam(d.paper); break;
      case 'retake-exam': askStartExam(d.paper); break;
      case 'start-daily': startDailyPractice(); break;
      case 'start-bookmark-practice': startBookmarkPractice(); break;
      case 'toggle-bm': onToggleBm(t); break;
      case 'go-library-questions':
        resetLibState(); libState.tab = 'questions';
        if (currentRoute.name === 'library') { history.replaceState(null, '', '#/library'); renderLibrary(); view.scrollTop = 0; updateTabbar('library'); }
        else navigate('#/library');
        break;
      case 'go-papers':
        libState.tab = 'papers';
        if (currentRoute.name === 'library') { history.replaceState(null, '', '#/library?tab=papers'); renderLibrary(); view.scrollTop = 0; }
        else navigate('#/library?tab=papers');
        break;

      /* library */
      case 'lib-tab':
        libState.tab = d.tab === 'papers' ? 'papers' : 'questions';
        try { history.replaceState(null, '', '#/library' + (libState.tab === 'papers' ? '?tab=papers' : '')); } catch (err) { /* ignore */ }
        view.scrollTop = 0; renderLibrary(); updateTabbar('library');
        break;
      case 'lib-filter':
        libState[d.group] = d.value; libState.limit = 20;
        view.scrollTop = 0; renderLibrary();
        break;
      case 'paper-filter':
        libState.paperExam = d.value;
        try { history.replaceState(null, '', '#/library?tab=papers' + (d.value !== 'all' ? '&contest=' + d.value : '')); } catch (err) { /* ignore */ }
        view.scrollTop = 0; renderLibrary();
        break;
      case 'lib-clear':
        resetLibState(); view.scrollTop = 0; renderLibrary();
        break;
      case 'lib-clear-search':
        libState.search = ''; libState.limit = 20;
        var inp = $('#libSearch'); if (inp) { inp.value = ''; inp.focus(); }
        var clr = $('#libClear'); if (clr) clr.style.display = 'none';
        updateLibList();
        break;
      case 'lib-more':
        libState.limit += 20; updateLibList();
        break;

      /* wrong book */
      case 'wrong-tab':
        wrongTab = d.tab === 'mastered' ? 'mastered' : 'pending';
        view.scrollTop = 0; renderWrong();
        break;
      case 'redo-wrong':
        qid = d.qid;
        ids = wrongTab === 'pending' ? wrongPendingIds() : wrongMasteredIds();
        if (ids.indexOf(qid) === -1) ids = [qid];
        startWrongPractice(ids, Math.max(0, ids.indexOf(qid)),
          wrongTab === 'pending' ? '錯題重做' : '已掌握重練',
          wrongTab === 'pending' ? '答對即可自動掌握' : '溫故知新，鞏固已掌握的題目');
        break;
      case 'redo-all-wrong':
        startWrongPractice(wrongPendingIds(), 0, '錯題重做', '答對即可自動掌握');
        break;
      case 'redo-all-mastered':
        startWrongPractice(wrongMasteredIds(), 0, '已掌握重練', '溫故知新，鞏固已掌握的題目');
        break;
      case 'master-q':
        h = ensureHist(d.qid); h.resolved = true; h.resolvedAt = Date.now(); saveState();
        toast('已標記為掌握'); rerenderPreserveScroll(renderWrong);
        break;
      case 'unmaster-q':
        h = ensureHist(d.qid); h.resolved = false; h.resolvedAt = 0; h.updatedAt = Date.now(); saveState();
        toast('已移回待攻克'); rerenderPreserveScroll(renderWrong);
        break;

      /* practice */
      case 'p-choose': pAnswer(d.choice); break;
      case 'p-hint':
        p = practice; if (!p || p.finished) break;
        qid = p.ids[p.index];
        if (!p.results[qid]) {
          p.hinted[qid] = Math.min((Q[qid].hints || []).length, (p.hinted[qid] || 0) + 1);
          savePractice();
          sc = $('#pScroll'); renderPractice({ scrollTop: sc ? sc.scrollTop : 0 });
        }
        break;
      case 'p-next':
        p = practice; if (!p || p.finished) break;
        if (p.index >= p.ids.length - 1) { p.finished = true; savePractice(); view.scrollTop = 0; renderPractice(); }
        else { p.index++; p.qStart = Date.now(); savePractice(); renderPractice(); }
        break;
      case 'p-prev':
        p = practice; if (!p || p.finished || p.index <= 0) break;
        p.index--; p.qStart = Date.now(); savePractice(); renderPractice();
        break;
      case 'p-exit': pExit(); break;
      case 'p-return':
        if (practice) goBack(practice.fallback); else navigate('#/home');
        break;
      case 'p-continue':
        p = practice; if (!p) break;
        idx = p.ids.findIndex(function (id) { return !p.results[id]; });
        p.index = idx < 0 ? 0 : idx; p.finished = false; p.qStart = Date.now(); savePractice();
        view.scrollTop = 0; renderPractice();
        break;
      case 'p-restart':
        p = practice; if (!p) break;
        p.results = {}; p.hinted = {}; p.index = 0; p.finished = false;
        p.startedAt = Date.now(); p.qStart = Date.now(); savePractice();
        view.scrollTop = 0; renderPractice();
        break;
      case 'p-jump':
        p = practice; if (!p) break;
        idx = Number(d.index) || 0;
        p.finished = false; p.index = Math.max(0, Math.min(p.ids.length - 1, idx)); p.qStart = Date.now(); savePractice();
        view.scrollTop = 0; renderPractice();
        break;

      /* exam */
      case 'e-choose':
        exam = activeExam(); if (!exam) break;
        paper = PAPER_BY_ID[exam.paperId]; qid = paper.questionIds[exam.index];
        if (LETTERS.indexOf(d.choice) >= 0) {
          exam.answers[qid] = d.choice; saveState();
          sc = $('#examScroll'); renderExam({ scrollTop: sc ? sc.scrollTop : 0 });
        }
        break;
      case 'e-flag':
        exam = activeExam(); if (!exam) break;
        paper = PAPER_BY_ID[exam.paperId]; qid = paper.questionIds[exam.index];
        if (exam.flags[qid]) delete exam.flags[qid]; else exam.flags[qid] = true;
        saveState();
        sc = $('#examScroll'); renderExam({ scrollTop: sc ? sc.scrollTop : 0 });
        break;
      case 'e-prev':
        exam = activeExam(); if (!exam) break;
        if (exam.index > 0) { exam.index--; saveState(); renderExam(); }
        break;
      case 'e-next':
        exam = activeExam(); if (!exam) break;
        paper = PAPER_BY_ID[exam.paperId];
        if (exam.index < paper.questionIds.length - 1) { exam.index++; saveState(); renderExam(); }
        break;
      case 'e-palette':
        exam = activeExam(); if (!exam) break;
        paletteOpen = true; sc = $('#examScroll'); renderExam({ scrollTop: sc ? sc.scrollTop : 0 });
        break;
      case 'e-pal-close':
        paletteOpen = false; sc = $('#examScroll'); renderExam({ scrollTop: sc ? sc.scrollTop : 0 });
        break;
      case 'e-jump':
        exam = activeExam(); if (!exam) break;
        paper = PAPER_BY_ID[exam.paperId];
        idx = Number(d.index) || 0;
        exam.index = Math.max(0, Math.min(paper.questionIds.length - 1, idx));
        paletteOpen = false; saveState(); renderExam();
        break;
      case 'e-close': askCloseExam(); break;
      case 'e-submit': askSubmitExam(); break;

      /* result */
      case 'rev-toggle':
        qid = d.qid;
        if (revOpen[qid]) delete revOpen[qid]; else revOpen[qid] = true;
        rerenderPreserveScroll(function () { renderResult(currentRoute.parts[1]); });
        break;
      case 'rev-filter':
        resFilter = d.filter === 'wrong' ? 'wrong' : 'all';
        rerenderPreserveScroll(function () { renderResult(currentRoute.parts[1]); });
        break;

      /* me */
      case 'set-goal':
        var g = Number(d.goal) || 10;
        if (state.profile.goal !== g) { state.profile.goal = g; saveState(); toast('每日目標已設為 ' + g + ' 題'); }
        rerenderPreserveScroll(renderMe);
        break;
      case 'install-app': onInstall(); break;
      case 'scroll-to':
        var target = $(d.target);
        if (target && target.scrollIntoView) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        break;
      case 'reset-progress': onResetProgress(); break;
      default: break;
    }
  }

  /* -------------------------------------------------------------- EVENTS */
  document.addEventListener('click', function (e) {
    if (!e.target || !e.target.closest) return;
    var a = e.target.closest('a[href^="#/"]');
    if (a && !a.target) {
      e.preventDefault();
      navigate(a.getAttribute('href'));
      return;
    }
    var t = e.target.closest('[data-action]');
    if (!t) return;
    var act = t.dataset.action;
    if (act === 'modal-close') { if (e.target === t) closeModal(); return; }
    if (act === 'modal-act') {
      var i = Number(t.dataset.i);
      var m = modal; if (!m) return;
      var a2 = (m.actions || [])[i];
      closeModal();
      if (a2 && a2.onClick) a2.onClick();
      return;
    }
    if (t.disabled) return;
    try { handleAction(act, t, e); }
    catch (err) { console.error(err); toast('操作時發生問題，請再試一次'); }
  });

  document.addEventListener('input', function (e) {
    var el = e.target;
    if (el && el.id === 'libSearch') {
      libState.search = el.value || '';
      libState.limit = 20;
      updateLibList();
      var c = $('#libClear'); if (c) c.style.display = el.value ? '' : 'none';
    }
  });

  document.addEventListener('change', function (e) {
    var el = e.target;
    if (el && el.id === 'nameInput') {
      var v = (el.value || '').trim().replace(/\s+/g, ' ').slice(0, 12) || '同學';
      el.value = v;
      if (state.profile.name !== v) {
        state.profile.name = v; saveState();
        var av = $('#meAvatar'); if (av) av.textContent = initialOf(v);
        toast('已儲存暱稱');
      }
    }
  });

  document.addEventListener('keydown', function (e) {
    var el = e.target;
    if (el && el.id === 'nameInput' && e.key === 'Enter') { el.blur(); return; }
    if (e.key === 'Escape') { if (modal) { closeModal(); return; } }
    if ((e.key === 'Enter' || e.key === ' ') && el && el.matches && el.matches('[role="button"][data-action]')) {
      e.preventDefault(); el.click();
    }
    if (currentRoute.name === 'library' && el && el.id === 'libSearch' && e.key === 'Escape') {
      if (libState.search) { el.value = ''; libState.search = ''; libState.limit = 20; updateLibList(); var c = $('#libClear'); if (c) c.style.display = 'none'; }
    }
  });

  window.addEventListener('hashchange', function () { renderRoute(); });
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    if (currentRoute.name === 'me') rerenderPreserveScroll(renderMe);
  });
  window.addEventListener('appinstalled', function () {
    deferredPrompt = null;
    toast('已安裝 AMC 研題');
    if (currentRoute.name === 'me') rerenderPreserveScroll(renderMe);
  });

  /* ----------------------------------------------------------------- INIT */
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(function (err) {
        console.warn('Service worker registration failed:', err);
      });
    });
  }
  if (!location.hash || location.hash === '#' || location.hash === '#/') {
    try { history.replaceState(null, '', '#/home'); } catch (e) { location.hash = '#/home'; }
  }
  renderRoute();
})();
