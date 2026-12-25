/* ÔnThi+ — Trang chủ & thư viện đề */
(function () {
  'use strict';

  const App = window.App;
  const Views = App.Views;
  const state = App.state;
  const esc = App.esc;
  const icon = window.icon;

  function examStats(exam) {
    let attempts = 0, best = null;
    state.history.forEach(function (h) {
      if (h.examId !== exam.id) return;
      attempts++;
      const sc = typeof h.score === 'number' ? h.score : (h.total ? (h.correct / h.total) * 10 : 0);
      if (best === null || sc > best) best = sc;
    });
    return { attempts: attempts, best: best };
  }

  function examCardHTML(exam) {
    const st = examStats(exam);
    const n = exam.questions.length;
    const bestChip = st.best !== null
      ? '<span class="meta-chip best">' + icon('trophy') + ' Cao nhất ' + st.best.toFixed(1) + '/10</span>'
      : '';
    return '' +
      '<article class="exam-card glass spotlight" style="--h:' + App.subjectHue(exam.subject) + '">' +
        '<div class="exam-card-glow"></div>' +
        '<div class="exam-card-top">' +
          App.subjectBadge(exam.subject) +
          '<div class="card-actions">' +
            '<button type="button" class="icon-btn ripple" data-action="edit-exam" data-id="' + esc(exam.id) + '" title="Sửa đề" aria-label="Sửa đề">' + icon('edit') + '</button>' +
            '<button type="button" class="icon-btn danger ripple" data-action="delete-exam" data-id="' + esc(exam.id) + '" title="Xoá đề" aria-label="Xoá đề">' + icon('trash') + '</button>' +
          '</div>' +
        '</div>' +
        '<h3 class="exam-title">' + esc(exam.title) + '</h3>' +
        '<p class="exam-desc">' + esc(exam.description || 'Chưa có mô tả cho đề này.') + '</p>' +
        '<div class="exam-meta">' +
          '<span class="meta-chip">' + icon('list') + ' ' + n + ' câu</span>' +
          '<span class="meta-chip">' + icon('clock') + ' ' + (exam.duration > 0 ? exam.duration + ' phút' : 'Không giới hạn') + '</span>' +
          bestChip +
        '</div>' +
        '<div class="exam-footer">' +
          '<a href="#/quiz/' + encodeURIComponent(exam.id) + '" class="btn btn-primary ripple exam-start">' + icon('play') + ' Bắt đầu làm</a>' +
          '<span class="attempt-count">' + (st.attempts ? st.attempts + ' lượt làm' : 'Chưa làm lần nào') + '</span>' +
        '</div>' +
      '</article>';
  }

  function distinctSubjects() {
    const set = [];
    state.exams.forEach(function (e) {
      const s = (e.subject || 'Khác').trim() || 'Khác';
      if (set.indexOf(s) === -1) set.push(s);
    });
    return set;
  }

  function filteredExams() {
    const q = (state.ui.search || '').trim().toLowerCase();
    return state.exams.filter(function (e) {
      const subj = (e.subject || 'Khác').trim() || 'Khác';
      if (state.ui.filterSubject !== 'all' && subj !== state.ui.filterSubject) return false;
      if (!q) return true;
      const hay = ((e.title || '') + ' ' + (e.description || '') + ' ' + (e.subject || '')).toLowerCase();
      return hay.indexOf(q) !== -1;
    });
  }

  function renderFilterChips() {
    const wrap = document.getElementById('subjectChips');
    if (!wrap) return;
    const subjects = distinctSubjects();
    if (subjects.length <= 1 && state.ui.filterSubject === 'all') {
      wrap.innerHTML = '';
      wrap.style.display = 'none';
      return;
    }
    wrap.style.display = '';
    const chips = [{ key: 'all', label: 'Tất cả', count: state.exams.length }].concat(
      subjects.map(function (s) {
        return { key: s, label: s, count: state.exams.filter(function (e) { return ((e.subject || 'Khác').trim() || 'Khác') === s; }).length };
      })
    );
    wrap.innerHTML = chips.map(function (c) {
      const hue = c.key === 'all' ? 250 : App.subjectHue(c.key);
      return '<button type="button" class="filter-chip ripple ' + (state.ui.filterSubject === c.key ? 'active' : '') + '" data-subject="' + esc(c.key) + '" style="--h:' + hue + '">' +
        esc(c.label) + ' <em>' + c.count + '</em></button>';
    }).join('');
    wrap.querySelectorAll('.filter-chip').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.ui.filterSubject = btn.dataset.subject;
        renderFilterChips();
        renderExamGrid();
      });
    });
  }

  function renderExamGrid() {
    const grid = document.getElementById('examGrid');
    if (!grid) return;
    if (!state.exams.length) {
      grid.innerHTML = '' +
        '<div class="empty-state glass">' +
          '<div class="empty-icon">' + icon('book') + '</div>' +
          '<h3>Thư viện đang trống</h3>' +
          '<p>Hãy tạo đề đầu tiên bằng cách dán văn bản, kéo thả file Word hoặc tự nhập câu hỏi.</p>' +
          '<a href="#/create" class="btn btn-primary btn-lg ripple">' + icon('plus') + ' Tạo đề đầu tiên</a>' +
        '</div>';
      return;
    }
    const list = filteredExams();
    if (!list.length) {
      grid.innerHTML = '' +
        '<div class="empty-state glass">' +
          '<div class="empty-icon">' + icon('search') + '</div>' +
          '<h3>Không tìm thấy đề phù hợp</h3>' +
          '<p>Thử từ khoá khác hoặc bỏ bộ lọc môn học.</p>' +
          '<button type="button" class="btn btn-glass ripple" id="clearFilterBtn">' + icon('refresh') + ' Xoá bộ lọc</button>' +
        '</div>';
      const btn = document.getElementById('clearFilterBtn');
      if (btn) btn.addEventListener('click', function () {
        state.ui.search = '';
        state.ui.filterSubject = 'all';
        const inp = document.getElementById('examSearch');
        if (inp) inp.value = '';
        renderFilterChips();
        renderExamGrid();
      });
      return;
    }
    grid.innerHTML = list.map(examCardHTML).join('');
  }

  function animateCounters() {
    document.querySelectorAll('[data-count]').forEach(function (el) {
      const target = parseFloat(el.dataset.count);
      const decimals = parseInt(el.dataset.decimals || '0', 10);
      const suffix = el.dataset.suffix || '';
      if (!isFinite(target)) { el.textContent = '—'; return; }
      if (App.prefersReducedMotion()) { el.textContent = target.toFixed(decimals) + suffix; return; }
      const start = performance.now();
      const dur = 750;
      function step(now) {
        const t = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - t, 3);
        el.textContent = (target * eased).toFixed(decimals) + suffix;
        if (t < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    });
  }

  Views.renderHome = function () {
    const view = document.getElementById('view');
    const examCount = state.exams.length;
    const questionCount = state.exams.reduce(function (a, e) { return a + e.questions.length; }, 0);
    const attemptCount = state.history.length;
    let avg = null;
    if (attemptCount) {
      let sum = 0;
      state.history.forEach(function (h) {
        sum += typeof h.score === 'number' ? h.score : (h.total ? (h.correct / h.total) * 10 : 0);
      });
      avg = sum / attemptCount;
    }

    const html = '' +
      '<section class="hero">' +
        '<div class="hero-copy">' +
          '<span class="eyebrow">' + icon('sparkles') + ' Học thông minh — nhớ lâu hơn</span>' +
          '<h1>Hôm nay bạn muốn <span class="grad-text">chinh phục</span> đề nào?</h1>' +
          '<p class="hero-sub">Nhập bất kỳ đề thi nào bằng cách dán văn bản hoặc kéo thả file Word. Luyện tập có đồng hồ, chấm điểm tức thì, xem giải thích chi tiết và theo dõi tiến bộ của bạn.</p>' +
          '<div class="hero-actions">' +
            '<a href="#/create" class="btn btn-primary btn-lg ripple">' + icon('plus') + ' Tạo đề mới</a>' +
            '<a href="#/create" class="btn btn-glass btn-lg ripple">' + icon('upload') + ' Nhập đề nhanh</a>' +
          '</div>' +
          '<div class="hero-trust">' +
            '<span>' + icon('shield') + ' Dữ liệu lưu ngay trên máy bạn</span>' +
            '<span>' + icon('sparkles') + ' Hỗ trợ .docx, .txt, .json</span>' +
          '</div>' +
        '</div>' +
        '<div class="hero-visual" aria-hidden="true">' +
          '<div class="hv-ring"></div>' +
          '<div class="hv-glow"></div>' +
          '<div class="hv-core glass">' +
            '<div class="hv-core-top"><span class="mini-badge">' + icon('flame') + ' Đang luyện</span><span class="hv-dots"><i></i><i></i><i></i></span></div>' +
            '<div class="hv-q">Câu 5 <span>/ 10</span></div>' +
            '<div class="hv-bar"><span></span></div>' +
            '<div class="hv-opts"><i class="on"></i><i></i><i></i><i></i></div>' +
          '</div>' +
          '<div class="float-card fc-1 glass">' + icon('clock') + '<div><b>14:32</b><small>Còn lại</small></div></div>' +
          '<div class="float-card fc-2 glass">' + icon('trophy') + '<div><b>+2.5</b><small>Điểm cao mới</small></div></div>' +
          '<div class="float-card fc-3 glass">' + icon('check') + '<div><b>9/10</b><small>Chính xác</small></div></div>' +
        '</div>' +
      '</section>' +

      '<section class="stats-row">' +
        '<div class="stat-card glass spotlight">' +
          '<div class="stat-icon" style="--c:255">' + icon('book') + '</div>' +
          '<div><div class="stat-value" data-count="' + examCount + '">0</div><div class="stat-label">Đề thi</div></div>' +
        '</div>' +
        '<div class="stat-card glass spotlight">' +
          '<div class="stat-icon" style="--c:190">' + icon('list') + '</div>' +
          '<div><div class="stat-value" data-count="' + questionCount + '">0</div><div class="stat-label">Câu hỏi</div></div>' +
        '</div>' +
        '<div class="stat-card glass spotlight">' +
          '<div class="stat-icon" style="--c:330">' + icon('target') + '</div>' +
          '<div><div class="stat-value" data-count="' + attemptCount + '">0</div><div class="stat-label">Lượt làm bài</div></div>' +
        '</div>' +
        '<div class="stat-card glass spotlight">' +
          '<div class="stat-icon" style="--c:45">' + icon('trophy') + '</div>' +
          '<div><div class="stat-value" ' + (avg === null ? '' : 'data-count="' + avg.toFixed(1) + '" data-decimals="1"') + '>' + (avg === null ? '—' : '0') + '</div><div class="stat-label">Điểm trung bình (thang 10)</div></div>' +
        '</div>' +
      '</section>' +

      '<section class="library">' +
        '<div class="section-head">' +
          '<div>' +
            '<h2>Thư viện đề thi</h2>' +
            '<p class="section-sub">' + (examCount ? 'Chọn một đề để bắt đầu luyện tập ngay.' : 'Các đề bạn tạo sẽ xuất hiện tại đây.') + '</p>' +
          '</div>' +
          '<div class="search-box">' + icon('search') + '<input id="examSearch" type="search" placeholder="Tìm đề theo tên, môn..." autocomplete="off" value="' + esc(state.ui.search) + '" /></div>' +
        '</div>' +
        '<div class="filter-row" id="subjectChips"></div>' +
        '<div class="exam-grid" id="examGrid"></div>' +
      '</section>';

    view.innerHTML = html;

    const searchInput = document.getElementById('examSearch');
    if (searchInput) {
      searchInput.addEventListener('input', function () {
        state.ui.search = searchInput.value;
        renderExamGrid();
      });
    }
    renderFilterChips();
    renderExamGrid();
    animateCounters();
  };
})();
