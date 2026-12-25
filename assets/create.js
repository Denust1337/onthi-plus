/* ÔnThi+ — Tạo / chỉnh sửa đề thi: nhập nhanh (dán, .docx, .txt, .json) + tự nhập câu hỏi */
(function () {
  'use strict';

  const App = window.App;
  const Views = App.Views;
  const state = App.state;
  const esc = App.esc;
  const icon = window.icon;
  const Parser = App.Parser;
  const LETTERS = App.LETTERS;
  const $ = App.$;
  const $$ = App.$$;

  const SAMPLE_TEXT = '' +
    '# Đề kiểm tra Toán 10 – Chương 1\n' +
    'Môn: Toán\n' +
    'Thời gian: 15\n\n' +
    'Câu 1: Tập nghiệm của bất phương trình x + 1 > 0 là?\n' +
    'A. x > -1\n' +
    'B. x < -1\n' +
    'C. x > 1\n' +
    'D. x < 1\n' +
    'Đáp án: A\n' +
    'Giải thích: x + 1 > 0 ⇔ x > -1.\n\n' +
    'Câu 2: Phương trình x² - 5x + 6 = 0 có hai nghiệm là:\n' +
    'A. 1 và 6\n' +
    'B. 2 và 3\n' +
    'C. -2 và -3\n' +
    'D. -1 và -6\n' +
    'Đáp án: B\n' +
    'Giải thích: x² - 5x + 6 = (x - 2)(x - 3) = 0 nên x = 2 hoặc x = 3.\n\n' +
    'Câu 3: Trong mặt phẳng Oxy, vectơ u = (3; -4) có độ dài bằng:\n' +
    'A. 5\n' +
    'B. 7\n' +
    'C. 25\n' +
    'D. 1\n' +
    'Đáp án: A\n' +
    'Giải thích: |u| = √(3² + (-4)²) = √25 = 5.\n\n' +
    'Câu 4: Đỉnh của parabol y = x² - 2x + 3 là điểm nào?\n' +
    'A. I(1; 2)\n' +
    'B. I(-1; 6)\n' +
    'C. I(2; 3)\n' +
    'D. I(1; 3)\n' +
    'Đáp án: A\n' +
    'Giải thích: Tọa độ đỉnh I(-b/2a; -Δ/4a) = (1; 2).\n';

  const FORMAT_SAMPLE = '' +
    '# Đề kiểm tra Toán 10\n' +
    'Môn: Toán\n' +
    'Thời gian: 15\n\n' +
    'Câu 1: Tập nghiệm của x + 1 > 0 là?\n' +
    'A. x > -1\n' +
    'B. x < -1\n' +
    'C. x > 1\n' +
    'D. x < 1\n' +
    'Đáp án: A\n' +
    'Giải thích: x + 1 > 0 ⇔ x > -1.\n\n' +
    'Câu 2: ...';

  function blankQuestion() {
    return { id: App.uid(), text: '', options: ['', '', '', ''], correct: -1, explanation: '' };
  }
  function blankManual() {
    return { title: '', subject: '', duration: 15, description: '', questions: [blankQuestion()] };
  }

  function initCreateState(editingExam) {
    state.create = {
      editingId: editingExam ? editingExam.id : null,
      tab: editingExam ? 'manual' : 'quick',
      parsed: null,
      manual: editingExam ? {
        title: editingExam.title || '',
        subject: editingExam.subject || '',
        duration: typeof editingExam.duration === 'number' ? editingExam.duration : 15,
        description: editingExam.description || '',
        questions: editingExam.questions.map(function (q) {
          return { id: App.uid(), text: q.text, options: q.options.slice(), correct: q.correct, explanation: q.explanation || '' };
        })
      } : blankManual()
    };
  }

  /* ============================== GIAO DIỆN TRANG TẠO ĐỀ ============================== */
  function createShellHTML(editing) {
    const tab = state.create.tab;
    const subjectOptions = ['Toán', 'Ngữ văn', 'Tiếng Anh', 'Vật lý', 'Hóa học', 'Sinh học', 'Lịch sử', 'Địa lý', 'Tin học', 'GDCD', 'Tổng hợp', 'Khác']
      .map(function (s) { return '<option value="' + s + '"></option>'; }).join('');

    return '' +
      '<div class="page create-page">' +
        '<header class="page-head">' +
          '<div>' +
            '<span class="eyebrow">' + icon('sparkles') + (editing ? ' Chỉnh sửa đề thi' : ' Tạo đề của riêng bạn') + '</span>' +
            '<h1>' + (editing ? 'Chỉnh sửa đề thi' : 'Tạo đề thi mới') + '</h1>' +
            '<p class="page-sub">Nhập đề bằng cách dán văn bản, kéo thả file Word hoặc tự soạn từng câu hỏi. Mọi thứ được lưu ngay trên máy bạn.</p>' +
          '</div>' +
        '</header>' +

        (editing ? '' : '' +
          '<div class="segmented" role="tablist" aria-label="Cách tạo đề">' +
            '<button type="button" class="seg-btn ripple ' + (tab === 'quick' ? 'active' : '') + '" data-tab="quick" role="tab" aria-selected="' + (tab === 'quick') + '">' + icon('upload') + ' Nhập đề nhanh</button>' +
            '<button type="button" class="seg-btn ripple ' + (tab === 'manual' ? 'active' : '') + '" data-tab="manual" role="tab" aria-selected="' + (tab === 'manual') + '">' + icon('edit') + ' Tự nhập câu hỏi</button>' +
          '</div>') +

        (editing ? '' : '' +
          '<section id="tabQuick" class="tab-panel ' + (tab === 'quick' ? '' : 'hidden') + '">' +
            '<div class="create-grid">' +
              '<div class="glass panel import-panel">' +
                '<div class="dropzone ripple" id="dropzone" tabindex="0" role="button" aria-label="Chọn file đề thi .docx, .txt, .md hoặc .json">' +
                  '<div class="dz-icon">' + icon('upload') + '</div>' +
                  '<div class="dz-text"><strong>Kéo thả đề vào đây</strong><span>hoặc bấm để chọn file · .docx, .txt, .md, .json</span></div>' +
                  '<input type="file" id="fileInput" accept=".docx,.txt,.md,.markdown,.json,.text,application/json,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document" hidden />' +
                '</div>' +
                '<div class="or-line"><span>hoặc dán nội dung đề vào bên dưới</span></div>' +
                '<textarea id="importText" class="import-textarea" spellcheck="false" placeholder="Dán đề thi vào đây...&#10;&#10;Ví dụ:&#10;# Đề kiểm tra Toán 10&#10;Môn: Toán&#10;Thời gian: 15&#10;&#10;Câu 1: Nội dung câu hỏi?&#10;A. Lựa chọn A&#10;B. Lựa chọn B&#10;C. Lựa chọn C&#10;D. Lựa chọn D&#10;Đáp án: A&#10;Giải thích: ..."></textarea>' +
                '<div class="import-actions">' +
                  '<button type="button" class="btn btn-glass ripple" id="fillSampleBtn">' + icon('sparkles') + ' Điền ví dụ mẫu</button>' +
                  '<button type="button" class="btn btn-primary ripple" id="parseBtn">' + icon('sparkles') + ' Phân tích đề</button>' +
                '</div>' +
                '<details class="format-help">' +
                  '<summary>' + icon('book') + ' Xem định dạng đề được hỗ trợ</summary>' +
                  '<div class="help-body">' +
                    '<p>Mỗi câu bắt đầu bằng <code>Câu 1:</code> (hoặc <code>1.</code>). Các lựa chọn viết <code>A.</code> <code>B.</code> <code>C.</code> <code>D.</code> (tối đa A–F), sau đó là <code>Đáp án:</code> (chữ cái hoặc nội dung đáp án) và <code>Giải thích:</code> (không bắt buộc).</p>' +
                    '<pre>' + esc(FORMAT_SAMPLE) + '</pre>' +
                    '<p>File <code>.docx</code>: web tự đọc từng đoạn văn trong Word, bạn chỉ cần gõ mỗi dòng như mẫu trên. File JSON: <code>{ "title": "...", "duration": 15, "questions": [{ "text": "...", "options": ["..."], "correct": "A", "explanation": "..." }] }</code>.</p>' +
                  '</div>' +
                '</details>' +
              '</div>' +
              '<aside class="glass panel tips-panel">' +
                '<h3>' + icon('lightbulb') + ' Mẹo nhập đề nhanh</h3>' +
                '<ul class="tips-list">' +
                  '<li>Copy trực tiếp từ Word hoặc Google Docs rồi dán vào ô bên cạnh.</li>' +
                  '<li>Đáp án ghi được cả chữ cái (<code>A</code>) lẫn nội dung đáp án.</li>' +
                  '<li>Không cần ghi tiêu đề — web tự đặt tên, bạn sửa lại ở bước xem trước.</li>' +
                  '<li>Mỗi câu hỗ trợ 2–6 lựa chọn; đề có thể có bao nhiêu câu cũng được.</li>' +
                  '<li>Sau khi phân tích, kiểm tra lại danh sách rồi bấm lưu là xong.</li>' +
                '</ul>' +
                '<div class="tips-note">' + icon('shield') + ' Đề thi chỉ nằm trên máy bạn, không gửi lên mạng.</div>' +
              '</aside>' +
            '</div>' +
            '<div id="importPreview"></div>' +
          '</section>') +

        '<section id="tabManual" class="tab-panel ' + (tab === 'manual' ? '' : 'hidden') + '">' +
          '<div class="glass panel manual-panel">' +
            '<div class="form-grid meta-grid">' +
              '<label class="field field-title"><span>Tiêu đề đề thi <em>*</em></span><input id="mTitle" class="input" type="text" placeholder="VD: Đề thi giữa kỳ I – Toán 10" autocomplete="off" /></label>' +
              '<label class="field"><span>Môn học</span><input id="mSubject" class="input" list="subjectList" placeholder="VD: Toán" autocomplete="off" /><datalist id="subjectList">' + subjectOptions + '</datalist></label>' +
              '<label class="field"><span>Thời gian làm bài (phút)</span><input id="mDuration" class="input" type="number" min="0" max="600" step="1" /><small>Nhập 0 nếu không giới hạn thời gian</small></label>' +
              '<label class="field field-desc"><span>Mô tả ngắn</span><input id="mDesc" class="input" type="text" placeholder="Ghi chú thêm về đề (không bắt buộc)" autocomplete="off" /></label>' +
            '</div>' +
            '<div class="manual-toolbar"><h3>Câu hỏi</h3><span id="qCountBadge" class="count-badge"></span></div>' +
            '<div id="manualQuestions" class="manual-questions"></div>' +
            '<button type="button" class="btn btn-dashed ripple" id="addQuestionBtn">' + icon('plus') + ' Thêm câu hỏi</button>' +
            '<div class="manual-actions">' +
              '<a href="#/" class="btn btn-glass ripple">Huỷ</a>' +
              '<button type="button" class="btn btn-primary btn-lg ripple" id="saveManualBtn">' + icon('check') + ' ' + (state.create.editingId ? 'Lưu thay đổi' : 'Lưu đề thi') + '</button>' +
            '</div>' +
          '</div>' +
        '</section>' +
      '</div>';
  }

  Views.renderCreate = function (route) {
    const view = document.getElementById('view');
    let editing = null;
    if (route.name === 'edit') {
      editing = state.exams.find(function (e) { return e.id === route.id; });
      if (!editing) {
        view.innerHTML = '' +
          '<div class="empty-state glass">' +
            '<div class="empty-icon">' + icon('alert') + '</div>' +
            '<h3>Không tìm thấy đề cần sửa</h3>' +
            '<p>Đề này có thể đã bị xoá hoặc không còn trong thư viện.</p>' +
            '<a href="#/" class="btn btn-primary ripple">' + icon('home') + ' Về trang chủ</a>' +
          '</div>';
        return;
      }
    }
    initCreateState(editing);
    view.innerHTML = createShellHTML(!!editing);

    const m = state.create.manual;
    const mTitle = document.getElementById('mTitle');
    const mSubject = document.getElementById('mSubject');
    const mDuration = document.getElementById('mDuration');
    const mDesc = document.getElementById('mDesc');
    mTitle.value = m.title;
    mSubject.value = m.subject;
    mDuration.value = m.duration;
    mDesc.value = m.description;
    mTitle.addEventListener('input', function () { m.title = mTitle.value; });
    mSubject.addEventListener('input', function () { m.subject = mSubject.value; });
    mDuration.addEventListener('input', function () { m.duration = mDuration.value; });
    mDesc.addEventListener('input', function () { m.description = mDesc.value; });

    renderManualQuestions();
    bindCreateEvents(editing);
  };

  function switchTab(tab) {
    if (!state.create) return;
    state.create.tab = tab;
    $$('.seg-btn').forEach(function (b) {
      const on = b.dataset.tab === tab;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    const quick = document.getElementById('tabQuick');
    const manual = document.getElementById('tabManual');
    if (!quick || !manual) return;
    quick.classList.toggle('hidden', tab !== 'quick');
    manual.classList.toggle('hidden', tab !== 'manual');
    const active = tab === 'quick' ? quick : manual;
    active.classList.remove('panel-enter');
    void active.offsetWidth;
    active.classList.add('panel-enter');
  }

  function bindCreateEvents(editing) {
    $$('.seg-btn').forEach(function (btn) {
      btn.addEventListener('click', function () { switchTab(btn.dataset.tab); });
    });

    if (!editing) {
      const dropzone = document.getElementById('dropzone');
      const fileInput = document.getElementById('fileInput');
      const textarea = document.getElementById('importText');

      if (dropzone && fileInput) {
        dropzone.addEventListener('click', function () { fileInput.click(); });
        dropzone.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInput.click(); }
        });
        ['dragenter', 'dragover'].forEach(function (evt) {
          dropzone.addEventListener(evt, function (e) { e.preventDefault(); e.stopPropagation(); dropzone.classList.add('dragover'); });
        });
        ['dragleave', 'drop'].forEach(function (evt) {
          dropzone.addEventListener(evt, function (e) { e.preventDefault(); e.stopPropagation(); dropzone.classList.remove('dragover'); });
        });
        dropzone.addEventListener('drop', function (e) {
          const files = e.dataTransfer && e.dataTransfer.files;
          if (files && files.length) handleImportFile(files[0], dropzone);
        });
        fileInput.addEventListener('change', function () {
          if (fileInput.files && fileInput.files[0]) handleImportFile(fileInput.files[0], dropzone);
          fileInput.value = '';
        });
      }

      const fillBtn = document.getElementById('fillSampleBtn');
      if (fillBtn) fillBtn.addEventListener('click', function () {
        if (!textarea) return;
        textarea.value = SAMPLE_TEXT;
        parseAndPreview(true);
      });

      const parseBtn = document.getElementById('parseBtn');
      if (parseBtn) parseBtn.addEventListener('click', function () { parseAndPreview(true); });
    }

    const addBtn = document.getElementById('addQuestionBtn');
    if (addBtn) addBtn.addEventListener('click', function () {
      state.create.manual.questions.push(blankQuestion());
      renderManualQuestions();
      const cards = $$('#manualQuestions .mq-card');
      const last = cards[cards.length - 1];
      if (last) {
        last.scrollIntoView({ behavior: App.prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' });
        const ta = last.querySelector('.mq-text');
        if (ta) ta.focus();
      }
    });

    const saveBtn = document.getElementById('saveManualBtn');
    if (saveBtn) saveBtn.addEventListener('click', saveManualExam);
  }

  /* Kéo thả file ở bất kỳ đâu trong trang tạo đề (khi đang ở tab Nhập đề nhanh) */
  function isFileDrag(e) {
    const dt = e.dataTransfer;
    if (!dt) return false;
    if (dt.types && typeof dt.types.length === 'number') {
      for (let i = 0; i < dt.types.length; i++) if (dt.types[i] === 'Files') return true;
      return false;
    }
    return !!(dt.files && dt.files.length);
  }
  window.addEventListener('dragover', function (e) {
    if (!state.create || state.create.tab !== 'quick' || state.create.editingId) return;
    if (!isFileDrag(e)) return;
    e.preventDefault();
  });
  window.addEventListener('drop', function (e) {
    if (!state.create || state.create.tab !== 'quick' || state.create.editingId) return;
    if (!isFileDrag(e)) return;
    e.preventDefault();
    const files = e.dataTransfer && e.dataTransfer.files;
    const dz = document.getElementById('dropzone');
    if (dz) dz.classList.remove('dragover');
    if (files && files.length) handleImportFile(files[0], dz);
  });

  /* ============================== NHẬP NHANH ============================== */
  function setDropBusy(busy, text) {
    const dz = document.getElementById('dropzone');
    if (!dz) return;
    dz.classList.toggle('busy', !!busy);
    const strong = dz.querySelector('.dz-text strong');
    const span = dz.querySelector('.dz-text span');
    if (busy && strong && span) {
      if (!dz.dataset.origStrong) {
        dz.dataset.origStrong = strong.textContent;
        dz.dataset.origSpan = span.textContent;
      }
      strong.textContent = text || 'Đang đọc file...';
      span.textContent = 'Vui lòng chờ trong giây lát';
    } else if (!busy && strong && span && dz.dataset.origStrong) {
      strong.textContent = dz.dataset.origStrong;
      span.textContent = dz.dataset.origSpan;
      delete dz.dataset.origStrong;
      delete dz.dataset.origSpan;
    }
  }

  async function handleImportFile(file, dropzone) {
    if (!file) return;
    const name = String(file.name || '').toLowerCase();
    const ext = name.indexOf('.') !== -1 ? name.split('.').pop() : '';
    const isText = ext === 'txt' || ext === 'md' || ext === 'markdown' || ext === 'json' || ext === 'text' || (file.type && file.type.indexOf('text/') === 0) || file.type === 'application/json';
    try {
      let text = '';
      if (ext === 'docx') {
        setDropBusy(true, 'Đang đọc file Word...');
        const buf = await file.arrayBuffer();
        text = await Parser.extractDocx(buf);
      } else if (ext === 'doc') {
        App.toast('File .doc (Word đời cũ) chưa hỗ trợ. Hãy lưu lại thành .docx hoặc copy nội dung rồi dán vào ô nhập.', 'error');
        return;
      } else if (isText) {
        text = await file.text();
      } else {
        App.toast('Chỉ hỗ trợ file .docx, .txt, .md hoặc .json.', 'error');
        return;
      }
      const ta = document.getElementById('importText');
      if (!ta) return;
      ta.value = text;
      App.toast(ext === 'docx' ? 'Đã đọc xong file Word, đang phân tích đề...' : 'Đã tải nội dung file, đang phân tích đề...', 'info');
      parseAndPreview(true);
    } catch (err) {
      App.toast(err && err.message ? err.message : 'Không đọc được file.', 'error');
    } finally {
      setDropBusy(false);
    }
  }

  function parseAndPreview(scrollToPreview) {
    const ta = document.getElementById('importText');
    if (!ta || !state.create) return;
    const text = ta.value.trim();
    if (!text) {
      App.toast('Hãy dán nội dung đề hoặc chọn file trước nhé.', 'error');
      ta.focus();
      return;
    }
    state.create.parsed = Parser.parseExamInput(text);
    renderImportPreview();
    if (scrollToPreview) {
      const prev = document.getElementById('importPreview');
      if (prev) setTimeout(function () {
        prev.scrollIntoView({ behavior: App.prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
      }, 60);
    }
  }

  function renderImportPreview() {
    const wrap = document.getElementById('importPreview');
    const p = state.create && state.create.parsed;
    if (!wrap) return;
    if (!p) { wrap.innerHTML = ''; return; }
    const valid = p.questions || [];
    const errors = p.errors || [];

    const errorsHTML = errors.length
      ? '<div class="alert-box danger">' +
          '<strong>' + icon('alert') + ' Có ' + errors.length + ' lỗi cần lưu ý:</strong>' +
          '<ul>' + errors.map(function (e) { return '<li>' + (e.line ? 'Dòng ' + e.line + ': ' : '') + esc(e.message) + '</li>'; }).join('') + '</ul>' +
          '<p>Các câu bị lỗi sẽ được bỏ qua khi lưu. Bạn có thể sửa lại văn bản rồi bấm “Phân tích đề” một lần nữa.</p>' +
        '</div>'
      : '';

    const listHTML = valid.length
      ? '<div class="preview-list">' + valid.map(function (q, i) {
          return '' +
            '<div class="preview-q">' +
              '<div class="pq-head"><span class="pq-num">Câu ' + (i + 1) + '</span><span class="pq-ans">' + icon('check') + ' Đáp án: ' + (LETTERS[q.correct] || (q.correct + 1)) + '</span></div>' +
              '<div class="q-text">' + esc(q.text) + '</div>' +
              '<div class="pq-opts">' + q.options.map(function (o, oi) {
                return '<div class="pq-opt ' + (oi === q.correct ? 'correct' : '') + '"><b>' + LETTERS[oi] + '</b><span>' + esc(o) + '</span></div>';
              }).join('') + '</div>' +
              (q.explanation ? '<div class="pq-explain">' + icon('lightbulb') + '<span>' + esc(q.explanation) + '</span></div>' : '') +
            '</div>';
        }).join('') + '</div>'
      : '<div class="alert-box info">' + icon('info') + ' Chưa nhận diện được câu hỏi nào. Hãy xem lại định dạng mẫu hoặc thử “Điền ví dụ mẫu” để xem cách viết.</div>';

    wrap.innerHTML = '' +
      '<div class="glass panel preview-panel">' +
        '<div class="preview-head">' +
          '<div>' +
            '<span class="eyebrow">' + icon('sparkles') + ' Kết quả phân tích</span>' +
            '<h2>Đã nhận diện <span class="grad-text">' + valid.length + '</span> câu hỏi</h2>' +
          '</div>' +
          '<span class="count-badge">' + valid.length + ' câu hợp lệ' + (errors.length ? ' · ' + errors.length + ' lỗi' : '') + '</span>' +
        '</div>' +
        errorsHTML +
        '<div class="form-grid preview-meta">' +
          '<label class="field field-title"><span>Tiêu đề đề thi</span><input id="pTitle" class="input" type="text" value="' + esc(p.title || 'Đề thi mới') + '" /></label>' +
          '<label class="field"><span>Môn học</span><input id="pSubject" class="input" type="text" value="' + esc(p.subject || 'Khác') + '" /></label>' +
          '<label class="field"><span>Thời gian (phút)</span><input id="pDuration" class="input" type="number" min="0" max="600" value="' + (Number.isFinite(Number(p.duration)) ? Number(p.duration) : 15) + '" /><small>0 = không giới hạn</small></label>' +
        '</div>' +
        listHTML +
        '<div class="preview-actions">' +
          '<button type="button" class="btn btn-glass ripple" id="cancelPreviewBtn">' + icon('arrowLeft') + ' Nhập lại</button>' +
          '<button type="button" class="btn btn-primary btn-lg ripple" id="saveParsedBtn" ' + (valid.length ? '' : 'disabled') + '>' + icon('check') + ' Lưu đề thi (' + valid.length + ' câu)</button>' +
        '</div>' +
      '</div>';

    const cancelBtn = document.getElementById('cancelPreviewBtn');
    if (cancelBtn) cancelBtn.addEventListener('click', function () {
      if (state.create) state.create.parsed = null;
      wrap.innerHTML = '';
      const ta = document.getElementById('importText');
      if (ta) {
        ta.scrollIntoView({ behavior: App.prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' });
        ta.focus();
      }
    });
    const saveBtn = document.getElementById('saveParsedBtn');
    if (saveBtn) saveBtn.addEventListener('click', saveParsedExam);
  }

  function saveParsedExam() {
    const p = state.create && state.create.parsed;
    if (!p || !p.questions || !p.questions.length) return;
    const title = (($('#pTitle') || {}).value || '').trim() || 'Đề thi mới';
    const subject = (($('#pSubject') || {}).value || '').trim() || 'Khác';
    const durInput = $('#pDuration');
    let duration = parseInt(durInput ? durInput.value : '15', 10);
    if (!Number.isFinite(duration)) duration = 15;
    duration = Math.max(0, Math.min(600, duration));

    const exam = {
      id: 'ex-' + App.uid(),
      title: title,
      subject: subject,
      description: (p.description || '').trim(),
      duration: duration,
      createdAt: Date.now(),
      questions: p.questions.map(function (q) {
        return { text: q.text, options: q.options.slice(), correct: q.correct, explanation: q.explanation || '' };
      })
    };
    state.exams.unshift(exam);
    App.saveExams();
    state.create = null;
    App.toast('Đã lưu đề “' + title + '” (' + exam.questions.length + ' câu).', 'success');
    App.navigate('#/');
  }

  /* ============================== TỰ NHẬP CÂU HỎI ============================== */
  function manualQuestionHTML(q, qi) {
    const optsHTML = q.options.map(function (opt, oi) {
      const isCorrect = q.correct === oi;
      return '' +
        '<div class="mq-opt ' + (isCorrect ? 'is-correct' : '') + '" data-oi="' + oi + '">' +
          '<button type="button" class="opt-radio ripple" data-mq-correct title="Chọn làm đáp án đúng" aria-pressed="' + isCorrect + '">' + (isCorrect ? icon('check') : LETTERS[oi]) + '</button>' +
          '<input type="text" class="input mq-opt-input" value="' + esc(opt) + '" placeholder="Nội dung lựa chọn ' + LETTERS[oi] + '" autocomplete="off" />' +
          (q.options.length > 2 ? '<button type="button" class="icon-btn subtle ripple" data-mq-opt-del title="Xoá lựa chọn" aria-label="Xoá lựa chọn">' + icon('x') + '</button>' : '') +
        '</div>';
    }).join('');

    return '' +
      '<div class="mq-card" data-qi="' + qi + '">' +
        '<div class="mq-head">' +
          '<span class="mq-num">Câu ' + (qi + 1) + '</span>' +
          '<button type="button" class="icon-btn danger ripple" data-mq-del title="Xoá câu ' + (qi + 1) + '" aria-label="Xoá câu ' + (qi + 1) + '">' + icon('trash') + '</button>' +
        '</div>' +
        '<textarea class="input mq-text" rows="2" placeholder="Nhập nội dung câu hỏi...">' + esc(q.text) + '</textarea>' +
        '<div class="mq-options">' + optsHTML + '</div>' +
        '<div class="mq-bottom">' +
          '<button type="button" class="btn btn-ghost btn-sm ripple" data-mq-add-opt ' + (q.options.length >= 6 ? 'disabled' : '') + '>' + icon('plus') + ' Thêm lựa chọn</button>' +
          '<input type="text" class="input mq-explain" value="' + esc(q.explanation) + '" placeholder="Giải thích đáp án (không bắt buộc)" autocomplete="off" />' +
        '</div>' +
      '</div>';
  }

  function renderManualQuestions() {
    const wrap = document.getElementById('manualQuestions');
    if (!wrap || !state.create) return;
    const m = state.create.manual;
    wrap.innerHTML = m.questions.map(manualQuestionHTML).join('');
    const badge = document.getElementById('qCountBadge');
    if (badge) badge.textContent = m.questions.length + ' câu';

    $$('.mq-card', wrap).forEach(function (card) {
      const qi = parseInt(card.dataset.qi, 10);
      const q = m.questions[qi];
      if (!q) return;

      const textEl = card.querySelector('.mq-text');
      textEl.addEventListener('input', function () { q.text = textEl.value; });

      $$('.mq-opt', card).forEach(function (row) {
        const oi = parseInt(row.dataset.oi, 10);
        const inp = row.querySelector('.mq-opt-input');
        inp.addEventListener('input', function () { q.options[oi] = inp.value; });

        row.querySelector('[data-mq-correct]').addEventListener('click', function () {
          q.correct = oi;
          renderManualQuestions();
        });

        const del = row.querySelector('[data-mq-opt-del]');
        if (del) del.addEventListener('click', function () {
          q.options.splice(oi, 1);
          if (q.correct === oi) q.correct = -1;
          else if (q.correct > oi) q.correct -= 1;
          renderManualQuestions();
        });
      });

      card.querySelector('.mq-explain').addEventListener('input', function (e) { q.explanation = e.target.value; });

      card.querySelector('[data-mq-add-opt]').addEventListener('click', function () {
        if (q.options.length >= 6) return;
        q.options.push('');
        renderManualQuestions();
        const cards = $$('#manualQuestions .mq-card');
        const targetCard = cards[qi];
        if (targetCard) {
          const rows = $$('.mq-opt', targetCard);
          const lastRow = rows[rows.length - 1];
          if (lastRow) {
            const inp = lastRow.querySelector('.mq-opt-input');
            if (inp) inp.focus();
          }
        }
      });

      card.querySelector('[data-mq-del]').addEventListener('click', function () {
        if (m.questions.length <= 1) {
          App.toast('Đề thi cần ít nhất 1 câu hỏi.', 'error');
          return;
        }
        m.questions.splice(qi, 1);
        renderManualQuestions();
      });
    });
  }

  function focusManualQuestion(qi, selector) {
    const card = document.querySelector('#manualQuestions .mq-card[data-qi="' + qi + '"]');
    if (!card) return;
    card.scrollIntoView({ behavior: App.prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' });
    card.classList.remove('shake');
    void card.offsetWidth;
    card.classList.add('shake');
    const el = card.querySelector(selector);
    if (el) el.focus();
  }

  function saveManualExam() {
    if (!state.create) return;
    const m = state.create.manual;
    const title = m.title.trim();
    if (!title) {
      App.toast('Vui lòng nhập tiêu đề đề thi.', 'error');
      const el = document.getElementById('mTitle');
      if (el) { el.focus(); el.scrollIntoView({ behavior: App.prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' }); }
      return;
    }
    let duration = parseInt(m.duration, 10);
    if (!Number.isFinite(duration)) duration = 15;
    duration = Math.max(0, Math.min(600, duration));

    const clean = [];
    for (let i = 0; i < m.questions.length; i++) {
      const q = m.questions[i];
      const text = (q.text || '').trim();
      if (!text) {
        App.toast('Câu ' + (i + 1) + ': chưa nhập nội dung câu hỏi.', 'error');
        focusManualQuestion(i, '.mq-text');
        return;
      }
      const opts = q.options.map(function (o) { return (o || '').trim(); });
      const nonEmpty = opts.filter(Boolean);
      if (nonEmpty.length < 2) {
        App.toast('Câu ' + (i + 1) + ': cần ít nhất 2 lựa chọn có nội dung.', 'error');
        focusManualQuestion(i, '.mq-opt-input');
        return;
      }
      if (q.correct < 0 || q.correct >= opts.length || !opts[q.correct]) {
        App.toast('Câu ' + (i + 1) + ': hãy bấm chọn đáp án đúng (nút A/B/C/D bên trái lựa chọn).', 'error');
        focusManualQuestion(i, '.mq-opt-input');
        return;
      }
      const newCorrect = opts.slice(0, q.correct).filter(Boolean).length;
      clean.push({ text: text, options: nonEmpty, correct: newCorrect, explanation: (q.explanation || '').trim() });
    }

    const editingId = state.create.editingId;
    let saved;
    if (editingId) {
      const idx = state.exams.findIndex(function (e) { return e.id === editingId; });
      const old = idx >= 0 ? state.exams[idx] : null;
      saved = {
        id: editingId,
        title: title,
        subject: m.subject.trim() || 'Khác',
        description: m.description.trim(),
        duration: duration,
        createdAt: old ? old.createdAt : Date.now(),
        questions: clean
      };
      if (idx >= 0) state.exams[idx] = saved;
      else state.exams.unshift(saved);
    } else {
      saved = {
        id: 'ex-' + App.uid(),
        title: title,
        subject: m.subject.trim() || 'Khác',
        description: m.description.trim(),
        duration: duration,
        createdAt: Date.now(),
        questions: clean
      };
      state.exams.unshift(saved);
    }
    App.saveExams();
    state.create = null;
    App.toast(editingId ? 'Đã cập nhật đề thi.' : 'Đã lưu đề “' + title + '” (' + clean.length + ' câu).', 'success');
    App.navigate('#/');
  }
})();
