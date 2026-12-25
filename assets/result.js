/* ÔnThi+ — Trang kết quả, xem lại bài giải, confetti */
(function () {
  'use strict';

  const App = window.App;
  const Views = App.Views;
  const state = App.state;
  const esc = App.esc;
  const icon = window.icon;
  const LETTERS = App.LETTERS;

  function gradeInfo(score) {
    if (score >= 9) return { label: 'Xuất sắc', cls: 'great', msg: 'Tuyệt vời! Bạn nắm kiến thức rất chắc. Tiếp tục phát huy nhé!' };
    if (score >= 8) return { label: 'Rất tốt', cls: 'great', msg: 'Làm rất tốt! Chỉ còn vài điểm nhỏ để đạt điểm tuyệt đối.' };
    if (score >= 6.5) return { label: 'Tốt', cls: 'good', msg: 'Khá tốt! Xem lại các câu sai để củng cố thêm kiến thức nhé.' };
    if (score >= 5) return { label: 'Đạt', cls: 'ok', msg: 'Bạn đã vượt qua ngưỡng đạt. Luyện thêm để nâng điểm cao hơn nhé!' };
    return { label: 'Cần cố gắng thêm', cls: 'bad', msg: 'Đừng nản! Đọc kỹ phần giải thích rồi làm lại lần nữa, bạn sẽ tiến bộ nhanh thôi.' };
  }

  function reviewCardHTML(q, idx) {
    const selected = (q.selected === undefined) ? null : q.selected;
    const isCorrect = selected === q.correct;
    const isSkipped = selected === null;
    const status = isCorrect ? 'correct' : isSkipped ? 'skipped' : 'wrong';
    const statusLabel = isCorrect ? 'Đúng' : isSkipped ? 'Bỏ qua' : 'Sai';
    const statusIcon = isCorrect ? 'check' : isSkipped ? 'info' : 'x';

    const opts = q.options.map(function (opt, oi) {
      let cls = '';
      let mark = '';
      let tag = '';
      if (oi === q.correct) {
        cls = 'correct';
        mark = icon('check');
        if (selected === oi) tag = '<em>Bạn chọn · Đúng</em>';
        else tag = '<em>Đáp án đúng</em>';
      } else if (oi === selected) {
        cls = 'wrong';
        mark = icon('x');
        tag = '<em>Bạn chọn</em>';
      }
      return '' +
        '<div class="ropt ' + cls + '">' +
          '<span class="ropt-letter">' + (LETTERS[oi] || (oi + 1)) + '</span>' +
          '<span class="ropt-text">' + esc(opt) + tag + '</span>' +
          '<span class="ropt-mark">' + mark + '</span>' +
        '</div>';
    }).join('');

    return '' +
      '<article class="review-card glass ' + status + '" data-status="' + status + '">' +
        '<div class="review-head">' +
          '<span class="review-num">Câu ' + (idx + 1) + '</span>' +
          '<span class="status-tag ' + status + '">' + icon(statusIcon) + ' ' + statusLabel + '</span>' +
        '</div>' +
        '<div class="q-text">' + esc(q.text) + '</div>' +
        '<div class="review-options">' + opts + '</div>' +
        (q.explanation
          ? '<div class="explain"><span class="explain-ic">' + icon('lightbulb') + '</span><div><strong>Giải thích</strong><p>' + esc(q.explanation) + '</p></div></div>'
          : '') +
      '</article>';
  }

  function launchConfetti() {
    if (App.prefersReducedMotion()) return;
    const canvas = document.getElementById('confettiCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = window.innerWidth, H = window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    canvas.classList.add('active');

    const colors = ['#6366f1', '#8b5cf6', '#ec4899', '#22d3ee', '#f59e0b', '#34d399'];
    const parts = [];
    for (let i = 0; i < 150; i++) {
      const angle = (-Math.PI / 2) + (Math.random() - 0.5) * 1.7;
      const speed = 7 + Math.random() * 13;
      parts.push({
        x: W / 2 + (Math.random() - 0.5) * W * 0.25,
        y: H * 0.3 + (Math.random() - 0.5) * 60,
        vx: Math.cos(angle) * speed * (0.7 + Math.random() * 0.8),
        vy: Math.sin(angle) * speed,
        size: 5 + Math.random() * 6,
        color: colors[Math.floor(Math.random() * colors.length)],
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.3,
        shape: Math.random() > 0.45 ? 'rect' : 'circle'
      });
    }

    const start = performance.now();
    const DURATION = 3200;

    function frame(now) {
      const elapsed = now - start;
      ctx.clearRect(0, 0, W, H);
      const fade = elapsed > DURATION - 900 ? Math.max(0, 1 - (elapsed - (DURATION - 900)) / 900) : 1;
      ctx.globalAlpha = fade;
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        p.vy += 0.32;
        p.vx *= 0.992;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.shape === 'rect') ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66);
        else { ctx.beginPath(); ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2); ctx.fill(); }
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      if (elapsed < DURATION) requestAnimationFrame(frame);
      else {
        ctx.clearRect(0, 0, W, H);
        canvas.classList.remove('active');
      }
    }
    requestAnimationFrame(frame);
  }

  Views.renderResult = function (route) {
    const view = document.getElementById('view');
    const attempt = state.history.find(function (h) { return h.id === route.id; });
    if (!attempt || !Array.isArray(attempt.questions)) {
      view.innerHTML = '' +
        '<div class="empty-state glass">' +
          '<div class="empty-icon">' + icon('alert') + '</div>' +
          '<h3>Không tìm thấy kết quả</h3>' +
          '<p>Kết quả này có thể đã bị xoá khỏi lịch sử làm bài.</p>' +
          '<a href="#/" class="btn btn-primary ripple">' + icon('home') + ' Về trang chủ</a>' +
        '</div>';
      return;
    }

    state.resultFilter = 'all';
    const total = Number(attempt.total) || attempt.questions.length;
    const correct = Number(attempt.correct) || 0;
    let skipped = 0, wrong = 0;
    attempt.questions.forEach(function (q) {
      if (q.selected === null || q.selected === undefined) skipped++;
      else if (q.selected !== q.correct) wrong++;
    });
    const score = typeof attempt.score === 'number' ? attempt.score : (total ? Math.round((correct / total) * 100) / 10 : 0);
    const percent = total ? Math.round((correct / total) * 100) : 0;
    const grade = gradeInfo(score);
    const examExists = state.exams.some(function (e) { return e.id === attempt.examId; });
    const R = 58;
    const C = 2 * Math.PI * R;

    const html = '' +
      '<div class="result-page">' +
        '<section class="result-hero glass spotlight ' + grade.cls + '">' +
          '<div class="result-ring-wrap">' +
            '<svg class="score-svg" viewBox="0 0 140 140" aria-hidden="true">' +
              '<defs>' +
                '<linearGradient id="scoreGrad" x1="0" y1="0" x2="1" y2="1">' +
                  '<stop offset="0%" stop-color="#6366f1"/>' +
                  '<stop offset="55%" stop-color="#8b5cf6"/>' +
                  '<stop offset="100%" stop-color="#ec4899"/>' +
                '</linearGradient>' +
              '</defs>' +
              '<circle class="score-track" cx="70" cy="70" r="' + R + '"/>' +
              '<circle class="score-fill" id="scoreFill" cx="70" cy="70" r="' + R + '" transform="rotate(-90 70 70)" stroke-dasharray="' + C.toFixed(2) + '" stroke-dashoffset="' + C.toFixed(2) + '"/>' +
            '</svg>' +
            '<div class="score-center"><strong>' + score.toFixed(1) + '</strong><span>/ 10</span></div>' +
          '</div>' +
          '<div class="result-info">' +
            '<span class="eyebrow">' + icon('trophy') + ' Kết quả bài làm</span>' +
            '<h1>Hoàn thành! <span class="grade-chip ' + grade.cls + '">' + grade.label + '</span></h1>' +
            '<p class="result-exam">' + App.subjectBadge(attempt.subject) + ' <strong>' + esc(attempt.examTitle || 'Đề thi') + '</strong></p>' +
            '<p class="result-msg">' + esc(grade.msg) + '</p>' +
            '<div class="result-stats">' +
              '<div class="rs-item good">' + icon('check') + '<div><b>' + correct + '</b><small>Đúng</small></div></div>' +
              '<div class="rs-item bad">' + icon('x') + '<div><b>' + wrong + '</b><small>Sai</small></div></div>' +
              '<div class="rs-item skip">' + icon('info') + '<div><b>' + skipped + '</b><small>Bỏ qua</small></div></div>' +
              '<div class="rs-item time">' + icon('clock') + '<div><b>' + esc(App.formatDurationVi(attempt.timeTaken || 0)) + '</b><small>Thời gian</small></div></div>' +
            '</div>' +
            '<div class="result-actions">' +
              (examExists
                ? '<a href="#/quiz/' + encodeURIComponent(attempt.examId) + '" class="btn btn-primary btn-lg ripple">' + icon('refresh') + ' Làm lại</a>'
                : '<span class="btn btn-glass btn-lg disabled" title="Đề gốc đã bị xoá">' + icon('info') + ' Đề gốc đã xoá</span>') +
              '<a href="#/" class="btn btn-glass btn-lg ripple">' + icon('home') + ' Về trang chủ</a>' +
              '<a href="#/history" class="btn btn-ghost btn-lg ripple">' + icon('history') + ' Lịch sử</a>' +
            '</div>' +
          '</div>' +
        '</section>' +

        '<section class="review-section">' +
          '<div class="section-head review-head-row">' +
            '<div>' +
              '<h2>Xem lại bài làm</h2>' +
              '<p class="section-sub">Đối chiếu đáp án và đọc giải thích để nhớ lâu hơn.</p>' +
            '</div>' +
            '<div class="review-filters" id="reviewFilters">' +
              '<button type="button" class="rf-chip active ripple" data-filter="all">Tất cả <em>' + total + '</em></button>' +
              '<button type="button" class="rf-chip ripple" data-filter="correct">Đúng <em>' + correct + '</em></button>' +
              '<button type="button" class="rf-chip ripple" data-filter="wrong">Sai <em>' + wrong + '</em></button>' +
              '<button type="button" class="rf-chip ripple" data-filter="skipped">Bỏ qua <em>' + skipped + '</em></button>' +
            '</div>' +
          '</div>' +
          '<div id="reviewList" class="review-list"></div>' +
        '</section>' +
      '</div>';

    view.innerHTML = html;

    function renderReviewList() {
      const list = document.getElementById('reviewList');
      if (!list) return;
      const filter = state.resultFilter;
      const items = [];
      attempt.questions.forEach(function (q, idx) {
        const sel = (q.selected === undefined) ? null : q.selected;
        const st = sel === q.correct ? 'correct' : sel === null ? 'skipped' : 'wrong';
        if (filter !== 'all' && st !== filter) return;
        items.push(reviewCardHTML(q, idx));
      });
      if (!items.length) {
        list.innerHTML = '<div class="alert-box info">' + icon('info') + ' Không có câu hỏi nào trong mục này. Chúc mừng bạn!</div>';
      } else {
        list.innerHTML = items.join('');
      }
    }

    const filters = document.getElementById('reviewFilters');
    if (filters) {
      filters.addEventListener('click', function (e) {
        const chip = e.target.closest ? e.target.closest('.rf-chip') : null;
        if (!chip) return;
        state.resultFilter = chip.dataset.filter;
        filters.querySelectorAll('.rf-chip').forEach(function (c) { c.classList.toggle('active', c === chip); });
        renderReviewList();
      });
    }
    renderReviewList();

    // Hiệu ứng vòng điểm
    const fill = document.getElementById('scoreFill');
    if (fill) {
      const target = C * (1 - percent / 100);
      if (App.prefersReducedMotion()) {
        fill.style.strokeDashoffset = target.toFixed(2);
      } else {
        requestAnimationFrame(function () {
          requestAnimationFrame(function () {
            fill.style.strokeDashoffset = target.toFixed(2);
          });
        });
      }
    }

    if (percent >= 80) {
      setTimeout(function () {
        if (state.route.name === 'result' && state.route.id === attempt.id) launchConfetti();
      }, 280);
    }
  };
})();
