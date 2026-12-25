/* ÔnThi+ — Lịch sử làm bài & sao lưu dữ liệu */
(function () {
  'use strict';

  const App = window.App;
  const Views = App.Views;
  const state = App.state;
  const esc = App.esc;
  const icon = window.icon;

  function scoreClass(score) {
    if (score >= 8) return 'great';
    if (score >= 6.5) return 'good';
    if (score >= 5) return 'ok';
    return 'bad';
  }

  function exportBackup() {
    const data = {
      app: 'OnThi+',
      version: 1,
      exportedAt: new Date().toISOString(),
      exams: state.exams,
      history: state.history
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const d = new Date();
    const stamp = '' + d.getFullYear() + App.pad2(d.getMonth() + 1) + App.pad2(d.getDate());
    const a = document.createElement('a');
    a.href = url;
    a.download = 'onthi-backup-' + stamp + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2500);
    App.toast('Đã xuất file sao lưu dữ liệu.', 'success');
  }

  async function importBackupFile(file) {
    if (!file) return;
    let data;
    try {
      data = JSON.parse(await file.text());
    } catch (e) {
      App.toast('File JSON không hợp lệ.', 'error');
      return;
    }
    if (!data || typeof data !== 'object') {
      App.toast('File sao lưu không đúng định dạng.', 'error');
      return;
    }

    const rawExams = Array.isArray(data.exams) ? data.exams : (Array.isArray(data) ? data : []);
    const exams = rawExams.map(App.sanitizeExam).filter(Boolean);
    const rawHistory = Array.isArray(data.history) ? data.history : [];
    const historyItems = rawHistory.filter(function (h) {
      return h && typeof h === 'object' && h.id && Array.isArray(h.questions) && Number.isFinite(Number(h.total)) && Number.isFinite(Number(h.correct));
    });

    if (!exams.length && !historyItems.length) {
      App.toast('Không tìm thấy đề thi hoặc lịch sử hợp lệ trong file.', 'error');
      return;
    }

    const ok = await App.confirmDialog({
      title: 'Nhập dữ liệu sao lưu?',
      message: 'Tìm thấy ' + exams.length + ' đề thi và ' + historyItems.length + ' lượt làm bài. Dữ liệu trùng ID sẽ được thay thế, dữ liệu khác được giữ nguyên.',
      confirmText: 'Nhập vào máy', cancelText: 'Huỷ', icon: 'download'
    });
    if (!ok) return;

    const examMap = new Map(state.exams.map(function (e) { return [e.id, e]; }));
    exams.forEach(function (e) { examMap.set(e.id, e); });
    state.exams = Array.from(examMap.values()).sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });

    const histMap = new Map(state.history.map(function (h) { return [h.id, h]; }));
    historyItems.forEach(function (h) { histMap.set(h.id, h); });
    state.history = Array.from(histMap.values()).sort(function (a, b) { return new Date(b.date).getTime() - new Date(a.date).getTime(); });

    App.saveExams();
    App.saveHistory();
    App.toast('Đã nhập ' + exams.length + ' đề và ' + historyItems.length + ' lượt làm bài.', 'success');
    App.renderCurrent();
  }

  function historyItemHTML(h) {
    const total = Number(h.total) || 0;
    const correct = Number(h.correct) || 0;
    const score = typeof h.score === 'number' ? h.score : (total ? Math.round((correct / total) * 100) / 10 : 0);
    const percent = total ? Math.round((correct / total) * 100) : 0;
    const cls = scoreClass(score);
    return '' +
      '<div class="history-item glass spotlight">' +
        '<div class="score-ring ' + cls + ' ripple" style="--p:' + percent + '"><span>' + score.toFixed(1) + '</span></div>' +
        '<div class="history-info">' +
          '<div class="history-top">' + App.subjectBadge(h.subject) + '<h3>' + esc(h.examTitle || 'Đề thi') + '</h3></div>' +
          '<div class="history-meta">' +
            '<span>' + icon('clock') + ' ' + esc(App.formatDate(h.date)) + '</span>' +
            '<span>' + icon('check') + ' ' + correct + '/' + total + ' câu đúng</span>' +
            '<span>' + icon('target') + ' ' + esc(App.formatDurationVi(h.timeTaken || 0)) + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="history-actions">' +
          '<a href="#/result/' + encodeURIComponent(h.id) + '" class="btn btn-glass ripple">' + icon('eye') + ' Xem lại</a>' +
          '<button type="button" class="icon-btn danger ripple" data-action="delete-attempt" data-id="' + esc(h.id) + '" title="Xoá lượt làm này" aria-label="Xoá lượt làm này">' + icon('trash') + '</button>' +
        '</div>' +
      '</div>';
  }

  Views.renderHistory = function () {
    const view = document.getElementById('view');
    const items = state.history;

    let body = '';
    if (!items.length) {
      body = '' +
        '<div class="empty-state glass">' +
          '<div class="empty-icon">' + icon('history') + '</div>' +
          '<h3>Chưa có lượt làm bài nào</h3>' +
          '<p>Hoàn thành một đề thi để lưu kết quả và xem lại tiến bộ của bạn tại đây.</p>' +
          '<a href="#/" class="btn btn-primary btn-lg ripple">' + icon('play') + ' Chọn đề để luyện tập</a>' +
        '</div>';
    } else {
      body = '<div class="history-list">' + items.map(historyItemHTML).join('') + '</div>';
    }

    view.innerHTML = '' +
      '<div class="page">' +
        '<header class="page-head page-head-row">' +
          '<div>' +
            '<span class="eyebrow">' + icon('history') + ' Theo dõi tiến bộ</span>' +
            '<h1>Lịch sử làm bài</h1>' +
            '<p class="page-sub">Mỗi lượt làm được lưu lại kèm bài giải chi tiết để bạn xem lại bất cứ lúc nào.</p>' +
          '</div>' +
          '<div class="page-actions">' +
            '<button type="button" class="btn btn-glass ripple" id="exportBackupBtn">' + icon('download') + ' Xuất dữ liệu</button>' +
            '<button type="button" class="btn btn-glass ripple" id="importBackupBtn">' + icon('upload') + ' Nhập dữ liệu</button>' +
            (items.length ? '<button type="button" class="btn btn-ghost-danger ripple" data-action="clear-history">' + icon('trash') + ' Xoá lịch sử</button>' : '') +
            '<input type="file" id="backupInput" accept=".json,application/json" hidden />' +
          '</div>' +
        '</header>' +
        body +
        '<p class="home-footnote">' + icon('shield') + ' Dữ liệu (đề thi, lịch sử) được lưu trong trình duyệt trên chính máy bạn. Hãy dùng “Xuất dữ liệu” để sao lưu hoặc chuyển sang máy khác.</p>' +
      '</div>';

    const exportBtn = document.getElementById('exportBackupBtn');
    if (exportBtn) exportBtn.addEventListener('click', exportBackup);
    const importBtn = document.getElementById('importBackupBtn');
    const fileInput = document.getElementById('backupInput');
    if (importBtn && fileInput) {
      importBtn.addEventListener('click', function () { fileInput.click(); });
      fileInput.addEventListener('change', function () {
        const f = fileInput.files && fileInput.files[0];
        importBackupFile(f);
        fileInput.value = '';
      });
    }
  };
})();
