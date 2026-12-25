/* ÔnThi+ — lõi ứng dụng: dữ liệu, router, hiệu ứng, modal, toast */
(function () {
  'use strict';

  const Parser = window.QuizParser;
  const LETTERS = 'ABCDEF';

  const KEYS = {
    exams: 'onthi.exams.v1',
    history: 'onthi.history.v1',
    theme: 'onthi.theme.v1',
    seeded: 'onthi.seeded.v1'
  };

  const state = {
    exams: [],
    history: [],
    theme: 'dark',
    route: { name: 'home' },
    session: null,
    modalOpen: false,
    ui: { filterSubject: 'all', search: '' },
    create: null,
    resultFilter: 'all'
  };

  const Views = {};

  /* ============================== HELPERS ============================== */
  const ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  function esc(v) {
    return String(v === null || v === undefined ? '' : v).replace(/[&<>"']/g, function (c) { return ESC_MAP[c]; });
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function uid() {
    return Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
  }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function formatClock(sec) {
    sec = Math.max(0, Math.floor(sec));
    return pad2(Math.floor(sec / 60)) + ':' + pad2(sec % 60);
  }
  function formatDurationVi(sec) {
    sec = Math.max(0, Math.round(sec));
    const m = Math.floor(sec / 60), s = sec % 60;
    return m ? (m + ' phút ' + s + ' giây') : (s + ' giây');
  }
  function formatDate(iso) {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    try {
      return new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(d);
    } catch (e) { return d.toLocaleString(); }
  }
  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  /* ============================== MÀU MÔN HỌC ============================== */
  const SUBJECT_HUES = {
    'toán': 230, 'ngữ văn': 325, 'tiếng anh': 190, 'vật lý': 265, 'hóa học': 150,
    'sinh học': 130, 'lịch sử': 28, 'địa lý': 175, 'tin học': 205, 'gdcd': 345,
    'tổng hợp': 252, 'khác': 220
  };
  function subjectHue(subject) {
    const key = String(subject || '').trim().toLowerCase();
    if (SUBJECT_HUES[key] !== undefined) return SUBJECT_HUES[key];
    const keys = Object.keys(SUBJECT_HUES);
    for (let i = 0; i < keys.length; i++) {
      if (key.indexOf(keys[i]) !== -1) return SUBJECT_HUES[keys[i]];
    }
    let h = 0;
    for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) % 360;
    return h;
  }
  function subjectBadge(subject) {
    const label = (subject || 'Khác').trim() || 'Khác';
    return '<span class="badge subject-badge" style="--h:' + subjectHue(label) + '">' + esc(label) + '</span>';
  }

  /* ============================== STORAGE ============================== */
  function readStore(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (e) { return fallback; }
  }
  function writeStore(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (e) { toast('Không lưu được dữ liệu trên trình duyệt (bộ nhớ tạm có thể đã đầy).', 'error'); return false; }
  }
  function saveExams() { writeStore(KEYS.exams, state.exams); }
  function saveHistory() { writeStore(KEYS.history, state.history); }

  function makeSampleExam() {
    return {
      id: 'ex-' + uid(),
      title: 'Đề mẫu: Khởi động kiến thức tổng hợp',
      subject: 'Tổng hợp',
      description: 'Một đề ngắn để làm quen phòng thi: chọn đáp án, theo dõi đồng hồ và đọc giải thích sau khi nộp bài.',
      duration: 10,
      createdAt: Date.now(),
      questions: [
        { text: 'Thủ đô của Việt Nam là thành phố nào?', options: ['Hà Nội', 'Huế', 'Đà Nẵng', 'TP. Hồ Chí Minh'], correct: 0, explanation: 'Hà Nội là thủ đô của Việt Nam, nằm ở đồng bằng sông Hồng.' },
        { text: 'Nghiệm của phương trình 2x + 3 = 11 là:', options: ['x = 3', 'x = 4', 'x = 5', 'x = 7'], correct: 1, explanation: '2x + 3 = 11 ⇔ 2x = 8 ⇔ x = 4.' },
        { text: 'Từ tiếng Anh "environment" có nghĩa là gì?', options: ['Môi trường', 'Năng lượng', 'Kinh tế', 'Giáo dục'], correct: 0, explanation: '"Environment" nghĩa là môi trường.' },
        { text: 'Hành tinh nào nằm gần Mặt Trời nhất?', options: ['Sao Kim', 'Trái Đất', 'Sao Thủy', 'Sao Hỏa'], correct: 2, explanation: 'Sao Thủy (Mercury) là hành tinh gần Mặt Trời nhất.' },
        { text: 'Trong Tin học, 1 KB (kilobyte) theo quy ước nhị phân phổ biến bằng bao nhiêu byte?', options: ['100 byte', '1024 byte', '2048 byte', '512 byte'], correct: 1, explanation: 'Theo quy ước nhị phân phổ biến, 1 KB = 1024 byte.' },
        { text: 'Quốc gia nào có diện tích lãnh thổ lớn nhất thế giới?', options: ['Canada', 'Trung Quốc', 'Hoa Kỳ', 'Nga'], correct: 3, explanation: 'Nga có diện tích lớn nhất thế giới, khoảng 17,1 triệu km².' }
      ]
    };
  }

  function loadAll() {
    state.exams = readStore(KEYS.exams, []);
    state.history = readStore(KEYS.history, []);
    if (!Array.isArray(state.exams)) state.exams = [];
    if (!Array.isArray(state.history)) state.history = [];
    const seeded = readStore(KEYS.seeded, false);
    if (!seeded && state.exams.length === 0) {
      state.exams = [makeSampleExam()];
      writeStore(KEYS.exams, state.exams);
      writeStore(KEYS.seeded, true);
    }
    state.theme = readStore(KEYS.theme, 'dark') === 'light' ? 'light' : 'dark';
  }

  function sanitizeExam(raw) {
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.questions)) return null;
    const questions = [];
    for (let i = 0; i < raw.questions.length; i++) {
      const q = raw.questions[i];
      if (!q || typeof q.text !== 'string' || !Array.isArray(q.options) || q.options.length < 2) return null;
      const correct = Number(q.correct);
      if (!Number.isInteger(correct) || correct < 0 || correct >= q.options.length) return null;
      questions.push({
        text: String(q.text),
        options: q.options.map(function (o) { return String(o); }),
        correct: correct,
        explanation: String(q.explanation || '')
      });
    }
    if (!questions.length) return null;
    const dur = Number(raw.duration);
    return {
      id: String(raw.id || ('ex-' + uid())),
      title: String(raw.title || 'Đề thi chưa đặt tên'),
      subject: String(raw.subject || 'Khác'),
      description: String(raw.description || ''),
      duration: Number.isFinite(dur) ? Math.max(0, Math.min(600, Math.round(dur))) : 15,
      createdAt: Number(raw.createdAt) || Date.now(),
      questions: questions
    };
  }

  /* ============================== THEME ============================== */
  function applyTheme(theme) {
    state.theme = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', state.theme);
    writeStore(KEYS.theme, state.theme);
  }
  function toggleTheme() {
    applyTheme(state.theme === 'dark' ? 'light' : 'dark');
  }

  /* ============================== TOAST ============================== */
  function toast(message, type) {
    type = type || 'success';
    const stack = document.getElementById('toastStack');
    if (!stack) return;
    const el = document.createElement('div');
    el.className = 'toast ' + type;
    const ic = type === 'success' ? 'check' : type === 'error' ? 'alert' : 'info';
    el.innerHTML = '<span class="toast-ic">' + window.icon(ic) + '</span><span class="toast-text">' + esc(message) + '</span>';
    stack.appendChild(el);
    requestAnimationFrame(function () { el.classList.add('show'); });
    setTimeout(function () {
      el.classList.remove('show');
      el.classList.add('hide');
      setTimeout(function () { el.remove(); }, 380);
    }, 3400);
  }

  /* ============================== MODAL ============================== */
  let modalEscHandler = null;
  function confirmDialog(opts) {
    opts = opts || {};
    return new Promise(function (resolve) {
      const root = document.getElementById('modalRoot');
      if (!root) { resolve(window.confirm(opts.message || opts.title || 'Xác nhận?')); return; }
      state.modalOpen = true;
      root.innerHTML =
        '<div class="modal-overlay" id="modalOverlay">' +
          '<div class="modal-card glass" role="dialog" aria-modal="true" aria-labelledby="modalTitle">' +
            '<div class="modal-icon ' + (opts.danger ? 'danger' : '') + '">' + window.icon(opts.icon || (opts.danger ? 'alert' : 'info')) + '</div>' +
            '<h3 id="modalTitle">' + esc(opts.title || 'Xác nhận') + '</h3>' +
            '<p>' + esc(opts.message || '') + '</p>' +
            '<div class="modal-actions">' +
              '<button type="button" class="btn btn-glass ripple" data-modal="cancel">' + esc(opts.cancelText || 'Huỷ') + '</button>' +
              '<button type="button" class="btn ' + (opts.danger ? 'btn-danger' : 'btn-primary') + ' ripple" data-modal="confirm">' + esc(opts.confirmText || 'Xác nhận') + '</button>' +
            '</div>' +
          '</div>' +
        '</div>';
      const overlay = root.querySelector('.modal-overlay');
      requestAnimationFrame(function () { overlay.classList.add('show'); });
      let done = false;
      function close(val) {
        if (done) return;
        done = true;
        overlay.classList.remove('show');
        state.modalOpen = false;
        modalEscHandler = null;
        setTimeout(function () { if (root.firstChild === overlay) root.innerHTML = ''; }, 230);
        resolve(val);
      }
      root.querySelectorAll('[data-modal]').forEach(function (btn) {
        btn.addEventListener('click', function () { close(btn.dataset.modal === 'confirm'); });
      });
      overlay.addEventListener('click', function (e) { if (e.target === overlay) close(false); });
      modalEscHandler = function () { close(false); };
      setTimeout(function () {
        const target = root.querySelector(opts.danger ? '[data-modal="cancel"]' : '[data-modal="confirm"]');
        if (target) target.focus();
      }, 70);
    });
  }

  /* ============================== ROUTER ============================== */
  function getRoute() {
    const raw = location.hash.replace(/^#\/?/, '');
    const parts = raw.split('?')[0].split('/').filter(Boolean);
    if (!parts.length) return { name: 'home' };
    const name = parts[0];
    if (name === 'create') return { name: 'create' };
    if (name === 'history') return { name: 'history' };
    if (name === 'edit' && parts[1]) return { name: 'edit', id: decodeURIComponent(parts[1]) };
    if (name === 'quiz' && parts[1]) return { name: 'quiz', id: decodeURIComponent(parts[1]) };
    if (name === 'result' && parts[1]) return { name: 'result', id: decodeURIComponent(parts[1]) };
    return { name: 'home' };
  }

  function navigate(path) {
    if (location.hash === path) renderRoute();
    else location.hash = path;
  }

  function updateChrome(route) {
    document.body.classList.toggle('focus-mode', route.name === 'quiz');
    let activeKey = '';
    if (route.name === 'home') activeKey = 'home';
    else if (route.name === 'history') activeKey = 'history';
    else if (route.name === 'create' || route.name === 'edit') activeKey = 'create';
    document.querySelectorAll('[data-nav]').forEach(function (el) {
      el.classList.toggle('active', el.dataset.nav === activeKey);
    });
    const titles = { home: 'Trang chủ', create: 'Tạo đề thi', edit: 'Chỉnh sửa đề', history: 'Lịch sử làm bài', quiz: 'Phòng thi', result: 'Kết quả' };
    document.title = 'ÔnThi+ — ' + (titles[route.name] || 'Luyện đề thông minh');
  }

  function renderRoute(opts) {
    opts = opts || {};
    const route = getRoute();
    state.route = route;
    updateChrome(route);

    const doRender = function () {
      const view = document.getElementById('view');
      if (!view) return;
      switch (route.name) {
        case 'home': Views.renderHome(); break;
        case 'history': Views.renderHistory(); break;
        case 'create':
        case 'edit': Views.renderCreate(route); break;
        case 'quiz': Views.renderQuiz(route); break;
        case 'result': Views.renderResult(route); break;
        default: Views.renderHome();
      }
    };

    try { window.scrollTo(0, 0); } catch (e) {}

    if (!opts.noTransition && !prefersReducedMotion() && typeof document.startViewTransition === 'function') {
      let rendered = false;
      const run = function () {
        if (rendered) return;
        rendered = true;
        doRender();
      };
      try {
        const t = document.startViewTransition(run);
        if (t) {
          if (t.ready && t.ready.catch) t.ready.catch(function () {});
          if (t.finished && t.finished.catch) t.finished.catch(function () {});
          if (t.updateCallbackDone && t.updateCallbackDone.catch) t.updateCallbackDone.catch(function () {});
        }
        // Dự phòng: nếu trình duyệt hoãn/bỏ qua callback của view transition thì vẫn render bình thường
        setTimeout(run, 320);
      } catch (e) { run(); }
    } else {
      doRender();
    }
  }
  function renderCurrent(opts) { renderRoute(Object.assign({ noTransition: true }, opts || {})); }

  function clearSession() {
    if (state.session && state.session.timerId) clearInterval(state.session.timerId);
    if (state.session) state.session.active = false;
    state.session = null;
  }

  /* ============================== HIỆU ỨNG CLICK ============================== */
  function bindEffects() {
    document.addEventListener('pointerdown', function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      const el = e.target.closest ? e.target.closest('.ripple') : null;
      if (!el || el.disabled) return;
      const rect = el.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height) * 2.2;
      const ink = document.createElement('span');
      ink.className = 'ripple-ink';
      ink.style.width = ink.style.height = size + 'px';
      ink.style.left = (e.clientX - rect.left - size / 2) + 'px';
      ink.style.top = (e.clientY - rect.top - size / 2) + 'px';
      el.appendChild(ink);
      setTimeout(function () { ink.remove(); }, 680);
    }, { passive: true });

    document.addEventListener('pointermove', function (e) {
      const el = e.target.closest ? e.target.closest('.spotlight') : null;
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mxa', (e.clientX - r.left) + 'px');
      el.style.setProperty('--mya', (e.clientY - r.top) + 'px');
    }, { passive: true });

    const glow = document.getElementById('cursorGlow');
    if (glow) {
      let tx = window.innerWidth / 2, ty = window.innerHeight / 2, cx = tx, cy = ty, shown = false, rafId = 0;
      function step() {
        rafId = 0;
        cx += (tx - cx) * 0.14;
        cy += (ty - cy) * 0.14;
        glow.style.transform = 'translate(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px)';
        // Chỉ chạy tiếp khi con trỏ còn đang di chuyển → không tốn CPU lúc đứng yên
        if ((Math.abs(tx - cx) > 0.4 || Math.abs(ty - cy) > 0.4) && !isLite()) {
          rafId = requestAnimationFrame(step);
        }
      }
      window.addEventListener('pointermove', function (e) {
        if (e.pointerType === 'touch' || isLite()) return;
        tx = e.clientX; ty = e.clientY;
        if (!shown) {
          shown = true; glow.classList.add('on');
          if (!rafId) rafId = requestAnimationFrame(step);
        }
        if (!rafId) rafId = requestAnimationFrame(step);
      }, { passive: true });
    }
  }

  /* ============================== CHẾ ĐỘ NHẸ CHO MÁY YẾU ============================== */
  function isLite() { return document.documentElement.classList.contains('lite'); }
  // Đo FPS thật lúc khởi động; nếu máy quá chậm (GPU yếu, remote desktop...) thì tự tắt
  // các hiệu ứng nặng (blob động, backdrop blur) để thao tác vẫn mượt.
  function startPerfWatch() {
    if (prefersReducedMotion()) return;
    let frames = 0, start = 0, running = false;
    function tick(now) {
      if (isLite() || document.hidden) { running = false; start = 0; frames = 0; return; }
      if (!start) start = now;
      frames++;
      const span = now - start;
      if (span >= 1400) {
        const fps = (frames - 1) * 1000 / span;
        if (fps < 24) document.documentElement.classList.add('lite');
        running = false;
        return;
      }
      requestAnimationFrame(tick);
    }
    function begin() {
      if (running || isLite() || document.hidden) return;
      start = 0; frames = 0; running = true;
      requestAnimationFrame(tick);
    }
    setTimeout(begin, 700);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { running = false; start = 0; frames = 0; }
      else setTimeout(begin, 500);
    });
  }

  /* ============================== SỰ KIỆN TOÀN CỤC ============================== */
  function bindGlobal() {
    window.addEventListener('hashchange', function () {
      const next = getRoute();
      if (state.session && state.route.name === 'quiz') {
        const same = next.name === 'quiz' && state.session.exam && next.id === state.session.exam.id;
        if (!same) clearSession();
      }
      renderRoute();
    });

    document.addEventListener('click', async function (e) {
      const t = e.target.closest ? e.target.closest('[data-action]') : null;
      if (!t) return;
      const act = t.dataset.action;

      if (act === 'toggle-theme') { toggleTheme(); return; }

      if (act === 'edit-exam') { navigate('#/edit/' + encodeURIComponent(t.dataset.id)); return; }

      if (act === 'delete-exam') {
        const exam = state.exams.find(function (x) { return x.id === t.dataset.id; });
        if (!exam) return;
        const ok = await confirmDialog({
          title: 'Xoá đề thi?',
          message: 'Đề "' + exam.title + '" sẽ bị xoá khỏi thư viện. Lịch sử làm bài của đề vẫn được giữ lại.',
          confirmText: 'Xoá đề', cancelText: 'Giữ lại', danger: true
        });
        if (!ok) return;
        state.exams = state.exams.filter(function (x) { return x.id !== exam.id; });
        saveExams();
        if (state.ui.filterSubject !== 'all' && !state.exams.some(function (x) { return (x.subject || 'Khác') === state.ui.filterSubject; })) {
          state.ui.filterSubject = 'all';
        }
        toast('Đã xoá đề thi.', 'success');
        renderCurrent();
        return;
      }

      if (act === 'delete-attempt') {
        const ok = await confirmDialog({
          title: 'Xoá lượt làm này?',
          message: 'Kết quả này sẽ bị xoá khỏi lịch sử làm bài.',
          confirmText: 'Xoá', cancelText: 'Giữ lại', danger: true
        });
        if (!ok) return;
        state.history = state.history.filter(function (h) { return h.id !== t.dataset.id; });
        saveHistory();
        toast('Đã xoá kết quả.', 'success');
        renderCurrent();
        return;
      }

      if (act === 'clear-history') {
        if (!state.history.length) return;
        const ok = await confirmDialog({
          title: 'Xoá toàn bộ lịch sử?',
          message: 'Tất cả ' + state.history.length + ' lượt làm bài sẽ bị xoá khỏi lịch sử. Đề thi vẫn được giữ nguyên.',
          confirmText: 'Xoá lịch sử', cancelText: 'Giữ lại', danger: true
        });
        if (!ok) return;
        state.history = [];
        saveHistory();
        toast('Đã xoá lịch sử làm bài.', 'success');
        renderCurrent();
        return;
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (state.modalOpen) { if (modalEscHandler) modalEscHandler(); return; }
        if (state.route.name === 'quiz' && state.session && state.session.active && Views.askExitQuiz) { Views.askExitQuiz(); return; }
      }
      if (state.modalOpen) return;
      if (state.route.name === 'quiz' && state.session && state.session.active && Views.handleQuizKey) {
        Views.handleQuizKey(e);
      }
    });

    window.addEventListener('beforeunload', function (e) {
      if (state.session && state.session.active) {
        e.preventDefault();
        e.returnValue = '';
        return '';
      }
    });
  }

  /* ============================== INIT ============================== */
  function init() {
    loadAll();
    applyTheme(state.theme);
    bindEffects();
    bindGlobal();
    if (!location.hash || location.hash === '#') {
      try { history.replaceState(null, '', location.pathname + location.search + '#/'); }
      catch (e) { location.hash = '#/'; }
    }
    renderRoute();
    startPerfWatch();
  }

  window.App = {
    state: state, Views: Views, KEYS: KEYS, LETTERS: LETTERS, Parser: Parser,
    esc: esc, $: $, $$: $$, uid: uid, pad2: pad2,
    formatClock: formatClock, formatDurationVi: formatDurationVi, formatDate: formatDate,
    subjectHue: subjectHue, subjectBadge: subjectBadge,
    toast: toast, confirmDialog: confirmDialog,
    readStore: readStore, writeStore: writeStore, saveExams: saveExams, saveHistory: saveHistory, sanitizeExam: sanitizeExam,
    getRoute: getRoute, navigate: navigate, renderRoute: renderRoute, renderCurrent: renderCurrent, clearSession: clearSession,
    applyTheme: applyTheme, toggleTheme: toggleTheme, prefersReducedMotion: prefersReducedMotion
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
