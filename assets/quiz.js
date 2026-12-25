/* ÔnThi+ — Phòng thi: đồng hồ, bảng câu hỏi, phím tắt, nộp bài */
(function () {
  'use strict';

  const App = window.App;
  const Views = App.Views;
  const state = App.state;
  const esc = App.esc;
  const icon = window.icon;
  const LETTERS = App.LETTERS;
  const RING_C = 2 * Math.PI * 24;

  function createSession(exam) {
    const total = exam.questions.length;
    const hasLimit = exam.duration > 0;
    return {
      exam: exam,
      answers: new Array(total).fill(null),
      flagged: new Set(),
      index: 0,
      startedAt: Date.now(),
      hasLimit: hasLimit,
      totalSeconds: hasLimit ? exam.duration * 60 : 0,
      remaining: hasLimit ? exam.duration * 60 : 0,
      elapsed: 0,
      timerId: null,
      active: true
    };
  }

  function quizShellHTML(exam) {
    return '' +
      '<div class="quiz-page">' +
        '<header class="quiz-top glass">' +
          '<button type="button" class="btn btn-glass ripple quiz-exit" id="quizExit">' + icon('arrowLeft') + ' Thoát</button>' +
          '<div class="quiz-heading">' +
            App.subjectBadge(exam.subject) +
            '<h1>' + esc(exam.title) + '</h1>' +
          '</div>' +
          '<div class="timer-pill" id="timerPill" title="Thời gian làm bài">' +
            '<svg viewBox="0 0 56 56" aria-hidden="true">' +
              '<circle class="ring-bg" cx="28" cy="28" r="24"/>' +
              '<circle class="ring-fg" id="timerRing" cx="28" cy="28" r="24" transform="rotate(-90 28 28)"/>' +
            '</svg>' +
            '<span id="timerText">00:00</span>' +
          '</div>' +
        '</header>' +
        '<div class="quiz-progress"><span id="quizProgressBar"></span></div>' +
        '<div class="quiz-grid">' +
          '<section class="quiz-main">' +
            '<div class="q-meta">' +
              '<span id="qCounter" class="q-counter">Câu 1 <em>/ ' + exam.questions.length + '</em></span>' +
              '<button type="button" class="flag-btn ripple" id="flagBtn">' + icon('flag') + ' <span>Đánh dấu</span></button>' +
            '</div>' +
            '<div id="questionWrap" class="question-wrap"></div>' +
            '<div class="quiz-controls">' +
              '<button type="button" class="btn btn-glass ripple" id="prevBtn">' + icon('chevronLeft') + ' Câu trước</button>' +
              '<div class="keyhint">Phím <kbd>1</kbd>–<kbd>6</kbd> hoặc <kbd>A</kbd>–<kbd>F</kbd> để chọn nhanh</div>' +
              '<button type="button" class="btn btn-primary ripple" id="nextBtn">Câu tiếp ' + icon('chevronRight') + '</button>' +
            '</div>' +
          '</section>' +
          '<aside class="quiz-side glass">' +
            '<div class="side-head"><h3>Bảng câu hỏi</h3><span id="answeredCount">0/' + exam.questions.length + ' đã làm</span></div>' +
            '<div class="palette" id="palette"></div>' +
            '<div class="legend">' +
              '<span><i class="dot answered"></i>Đã làm</span>' +
              '<span><i class="dot flagged"></i>Đánh dấu</span>' +
              '<span><i class="dot"></i>Chưa làm</span>' +
            '</div>' +
            '<button type="button" class="btn btn-submit ripple" id="submitBtn">' + icon('check') + ' Nộp bài</button>' +
          '</aside>' +
        '</div>' +
      '</div>';
  }

  Views.renderQuiz = function (route) {
    const view = document.getElementById('view');
    const exam = state.exams.find(function (e) { return e.id === route.id; });
    if (!exam) {
      view.innerHTML = '' +
        '<div class="empty-state glass">' +
          '<div class="empty-icon">' + icon('alert') + '</div>' +
          '<h3>Không tìm thấy đề thi</h3>' +
          '<p>Đề này có thể đã bị xoá khỏi thư viện.</p>' +
          '<a href="#/" class="btn btn-primary ripple">' + icon('home') + ' Về trang chủ</a>' +
        '</div>';
      return;
    }
    if (!exam.questions.length) {
      view.innerHTML = '' +
        '<div class="empty-state glass">' +
          '<div class="empty-icon">' + icon('alert') + '</div>' +
          '<h3>Đề thi chưa có câu hỏi</h3>' +
          '<a href="#/edit/' + encodeURIComponent(exam.id) + '" class="btn btn-primary ripple">' + icon('edit') + ' Sửa đề</a>' +
        '</div>';
      return;
    }

    if (!state.session || !state.session.exam || state.session.exam.id !== exam.id || !state.session.active) {
      App.clearSession();
      state.session = createSession(exam);
    }

    view.innerHTML = quizShellHTML(exam);

    const s = state.session;
    document.getElementById('quizExit').addEventListener('click', Views.askExitQuiz);
    document.getElementById('flagBtn').addEventListener('click', toggleFlag);
    document.getElementById('prevBtn').addEventListener('click', prevQuestion);
    document.getElementById('nextBtn').addEventListener('click', function () {
      if (!state.session) return;
      if (state.session.index === state.session.exam.questions.length - 1) openSubmitModal();
      else nextQuestion();
    });
    document.getElementById('submitBtn').addEventListener('click', openSubmitModal);
    document.getElementById('palette').addEventListener('click', function (e) {
      const btn = e.target.closest ? e.target.closest('.pal-btn') : null;
      if (btn) jumpTo(parseInt(btn.dataset.jump, 10));
    });

    const ring = document.getElementById('timerRing');
    if (ring) ring.style.strokeDasharray = RING_C.toFixed(2);

    renderQuizQuestion(0);
    startTimer();
    return s;
  };

  function renderQuizQuestion(direction) {
    const s = state.session;
    if (!s || !s.active) return;
    const q = s.exam.questions[s.index];
    const selected = s.answers[s.index];
    const wrap = document.getElementById('questionWrap');
    if (!wrap || !q) return;

    const anim = direction > 0 ? 'q-from-right' : direction < 0 ? 'q-from-left' : 'q-in';
    wrap.innerHTML = '' +
      '<div class="question-card glass ' + anim + '">' +
        '<div class="q-text">' + esc(q.text) + '</div>' +
        '<div class="options">' +
          q.options.map(function (opt, i) {
            const on = selected === i;
            return '' +
              '<button type="button" class="option ripple ' + (on ? 'selected' : '') + '" data-opt="' + i + '" style="--i:' + i + '" aria-pressed="' + on + '">' +
                '<span class="opt-letter">' + (LETTERS[i] || (i + 1)) + '</span>' +
                '<span class="opt-text">' + esc(opt) + '</span>' +
                '<span class="opt-check">' + icon('check') + '</span>' +
              '</button>';
          }).join('') +
        '</div>' +
      '</div>';

    wrap.querySelectorAll('.option').forEach(function (btn) {
      btn.addEventListener('click', function () { selectOption(parseInt(btn.dataset.opt, 10)); });
    });
    updateQuizChrome();
  }

  function selectOption(i) {
    const s = state.session;
    if (!s || !s.active) return;
    const q = s.exam.questions[s.index];
    if (!q || i < 0 || i >= q.options.length) return;
    s.answers[s.index] = i;
    const wrap = document.getElementById('questionWrap');
    if (wrap) {
      wrap.querySelectorAll('.option').forEach(function (btn, idx) {
        const on = idx === i;
        btn.classList.toggle('selected', on);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        if (on) {
          btn.classList.remove('picked');
          void btn.offsetWidth;
          btn.classList.add('picked');
        }
      });
    }
    updateQuizChrome();
  }

  function updateQuizChrome() {
    const s = state.session;
    if (!s) return;
    const n = s.exam.questions.length;
    const counter = document.getElementById('qCounter');
    if (counter) counter.innerHTML = 'Câu ' + (s.index + 1) + ' <em>/ ' + n + '</em>';

    const flagBtn = document.getElementById('flagBtn');
    if (flagBtn) {
      const on = s.flagged.has(s.index);
      flagBtn.classList.toggle('active', on);
      const span = flagBtn.querySelector('span');
      if (span) span.textContent = on ? 'Đã đánh dấu' : 'Đánh dấu';
    }

    const prevBtn = document.getElementById('prevBtn');
    if (prevBtn) prevBtn.disabled = s.index === 0;

    const nextBtn = document.getElementById('nextBtn');
    if (nextBtn) {
      const last = s.index === n - 1;
      nextBtn.innerHTML = last ? (icon('check') + ' Nộp bài') : ('Câu tiếp ' + icon('chevronRight'));
      nextBtn.classList.toggle('btn-finish', last);
    }

    const bar = document.getElementById('quizProgressBar');
    if (bar) bar.style.width = (((s.index + 1) / n) * 100) + '%';

    const answered = s.answers.filter(function (v) { return v !== null && v !== undefined; }).length;
    const ac = document.getElementById('answeredCount');
    if (ac) ac.textContent = answered + '/' + n + ' đã làm';

    renderPalette();
  }

  function renderPalette() {
    const s = state.session;
    const pal = document.getElementById('palette');
    if (!s || !pal) return;
    pal.innerHTML = s.exam.questions.map(function (_, i) {
      const cls = [];
      if (s.answers[i] !== null && s.answers[i] !== undefined) cls.push('answered');
      if (s.flagged.has(i)) cls.push('flagged');
      if (i === s.index) cls.push('current');
      return '<button type="button" class="pal-btn ripple ' + cls.join(' ') + '" data-jump="' + i + '" aria-label="Đến câu ' + (i + 1) + '">' + (i + 1) + '</button>';
    }).join('');
  }

  function jumpTo(i) {
    const s = state.session;
    if (!s || !s.active) return;
    const n = s.exam.questions.length;
    if (!Number.isFinite(i) || i < 0 || i >= n || i === s.index) return;
    const dir = i > s.index ? 1 : -1;
    s.index = i;
    renderQuizQuestion(dir);
  }

  function nextQuestion() {
    const s = state.session;
    if (!s || !s.active) return;
    if (s.index < s.exam.questions.length - 1) {
      s.index++;
      renderQuizQuestion(1);
    }
  }

  function prevQuestion() {
    const s = state.session;
    if (!s || !s.active) return;
    if (s.index > 0) {
      s.index--;
      renderQuizQuestion(-1);
    }
  }

  function toggleFlag() {
    const s = state.session;
    if (!s || !s.active) return;
    if (s.flagged.has(s.index)) s.flagged.delete(s.index);
    else s.flagged.add(s.index);
    updateQuizChrome();
  }

  /* ============================== ĐỒNG HỒ ============================== */
  function startTimer() {
    const s = state.session;
    if (!s) return;
    if (s.timerId) clearInterval(s.timerId);
    updateTimerUI();
    s.timerId = setInterval(function () {
      if (!state.session || state.session !== s || !s.active) return;
      updateTimerUI();
    }, 250);
  }

  function updateTimerUI() {
    const s = state.session;
    if (!s || !s.active) return;
    const elapsedMs = Date.now() - s.startedAt;
    let text;
    let urgent = false;

    if (s.hasLimit) {
      const remain = Math.max(0, s.totalSeconds - elapsedMs / 1000);
      s.remaining = remain;
      text = App.formatClock(Math.ceil(remain));
      urgent = remain <= Math.min(60, s.totalSeconds * 0.2);
      const ring = document.getElementById('timerRing');
      if (ring) ring.style.strokeDashoffset = String(RING_C * (1 - Math.min(1, remain / s.totalSeconds)));
      if (remain <= 0) {
        if (s.timerId) { clearInterval(s.timerId); s.timerId = null; }
        if (state.modalOpen) {
          const cancel = document.querySelector('#modalRoot [data-modal="cancel"]');
          if (cancel) cancel.click();
        }
        finishQuiz(true);
        return;
      }
    } else {
      s.elapsed = Math.floor(elapsedMs / 1000);
      text = App.formatClock(s.elapsed);
      const ring = document.getElementById('timerRing');
      if (ring) ring.style.strokeDashoffset = '0';
    }

    const txt = document.getElementById('timerText');
    if (txt) txt.textContent = text;
    const pill = document.getElementById('timerPill');
    if (pill) pill.classList.toggle('urgent', urgent);
  }

  /* ============================== NỘP BÀI ============================== */
  function openSubmitModal() {
    const s = state.session;
    if (!s || !s.active) return;
    const n = s.exam.questions.length;
    const unanswered = s.answers.filter(function (v) { return v === null || v === undefined; }).length;
    const flagged = s.flagged.size;
    let msg;
    if (unanswered > 0) {
      msg = 'Bạn còn ' + unanswered + ' câu chưa làm' + (flagged ? ' và ' + flagged + ' câu đang đánh dấu' : '') + '. Vẫn nộp bài chứ?';
    } else {
      msg = 'Bạn đã hoàn thành tất cả ' + n + ' câu' + (flagged ? ' (còn ' + flagged + ' câu đánh dấu)' : '') + '. Nộp bài để xem kết quả nhé!';
    }
    App.confirmDialog({
      title: 'Nộp bài thi?',
      message: msg,
      confirmText: 'Nộp bài',
      cancelText: 'Làm tiếp',
      icon: 'check'
    }).then(function (ok) {
      if (ok) finishQuiz(false);
    });
  }

  Views.askExitQuiz = function () {
    const s = state.session;
    if (!s || !s.active) return;
    App.confirmDialog({
      title: 'Thoát bài thi?',
      message: 'Bài làm hiện tại sẽ không được lưu lại. Bạn có chắc muốn thoát không?',
      confirmText: 'Thoát bài thi',
      cancelText: 'Ở lại làm tiếp',
      danger: true
    }).then(function (ok) {
      if (!ok) return;
      App.clearSession();
      App.navigate('#/');
    });
  };

  function finishQuiz(auto) {
    const s = state.session;
    if (!s || !s.active) return;
    s.active = false;
    if (s.timerId) { clearInterval(s.timerId); s.timerId = null; }

    const exam = s.exam;
    const total = exam.questions.length;
    let correct = 0;
    const questions = exam.questions.map(function (q, i) {
      const selected = (s.answers[i] === undefined) ? null : s.answers[i];
      if (selected === q.correct) correct++;
      return {
        text: q.text,
        options: q.options.slice(),
        correct: q.correct,
        explanation: q.explanation || '',
        selected: selected
      };
    });

    const elapsedMs = Date.now() - s.startedAt;
    const rawSec = Math.max(1, Math.round(elapsedMs / 1000));
    const timeTaken = s.hasLimit ? Math.min(s.totalSeconds, rawSec) : rawSec;
    const score = total ? Math.round((correct / total) * 100) / 10 : 0;

    const attempt = {
      id: 'att-' + App.uid(),
      examId: exam.id,
      examTitle: exam.title,
      subject: exam.subject,
      date: new Date().toISOString(),
      correct: correct,
      total: total,
      score: score,
      timeTaken: timeTaken,
      duration: exam.duration,
      questions: questions
    };

    state.session = null;
    state.history.unshift(attempt);
    if (state.history.length > 200) state.history.length = 200;
    App.saveHistory();

    if (auto) App.toast('Hết giờ! Bài làm đã được nộp tự động.', 'info');
    App.navigate('#/result/' + encodeURIComponent(attempt.id));
  }

  Views.handleQuizKey = function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const s = state.session;
    if (!s || !s.active) return;
    const tag = e.target && e.target.tagName ? e.target.tagName : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const q = s.exam.questions[s.index];
    if (!q) return;
    const key = e.key;

    if (key.length === 1 && key >= '1' && key <= '6') {
      const idx = parseInt(key, 10) - 1;
      if (idx < q.options.length) { e.preventDefault(); selectOption(idx); }
      return;
    }
    if (key.length === 1 && /[a-fA-F]/.test(key)) {
      const idx = 'abcdef'.indexOf(key.toLowerCase());
      if (idx >= 0 && idx < q.options.length) { e.preventDefault(); selectOption(idx); }
      return;
    }
    if (key === 'ArrowRight') { e.preventDefault(); nextQuestion(); return; }
    if (key === 'ArrowLeft') { e.preventDefault(); prevQuestion(); return; }
  };
})();
