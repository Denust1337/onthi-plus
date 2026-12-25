/* QuizParser — nhận diện đề thi từ văn bản, JSON và file Word (.docx) */
(function (global) {
  'use strict';

  const LETTERS = 'ABCDEFGH';

  const RE_TITLE = /^\s*#{1,3}\s+(.+?)\s*$/;
  const RE_SUBJECT = /^\s*(?:Môn(?:\s*học)?|Subject)\s*[:：]\s*(.+?)\s*$/i;
  const RE_DURATION = /^\s*(?:Thời\s*gian(?:\s*làm\s*bài)?|Thời\s*lượng|Time|Duration)\s*[:：]\s*(\d+)\s*(?:phút|min(?:ute)?s?)?\s*$/i;
  const RE_DESC = /^\s*(?:Mô\s*tả|Description|Ghi\s*chú)\s*[:：]\s*(.+?)\s*$/i;
  const RE_QUESTION = /^\s*(?:Câu(?:\s*hỏi)?|Question|Bài)\s*(\d+)\s*(?:[:.\)\-–—]\s*|\s+)(.*)$/i;
  const RE_NUM_QUESTION = /^\s*(\d+)\s*[\.\)]\s+(.+)$/;
  const RE_OPTION = /^\s*([A-Ha-h])\s*[\.\)\]:\-–—]\s*(.+?)\s*$/;
  const RE_ANSWER = /^\s*(?:Đáp\s*án(?:\s*đúng)?|ĐA|Answer|Correct(?:\s*answer)?|Key)\s*[:：]\s*(.+?)\s*$/i;
  const RE_EXPLAIN = /^\s*(?:Giải\s*thích|Lời\s*giải|Giải|Explanation|Explain)\s*[:：]\s*(.*)$/i;

  function cleanLine(line) {
    return String(line || '')
      .replace(/\u00a0/g, ' ')
      .replace(/\*\*/g, '')
      .replace(/^\s*>\s?/, '')
      .trim();
  }

  function emptyResult() {
    return {
      title: '',
      subject: '',
      description: '',
      duration: 15,
      questions: [],
      errors: []
    };
  }

  function resolveAnswer(raw, optionEntries) {
    const value = String(raw || '').trim();
    if (!value) return -1;

    // 1) Chữ cái A-H (kể cả dạng "A. nội dung", "B - ...", "C)")
    const letterMatch = value.match(/^([A-Ha-h])(?:\b|[\.\):])/);
    if (letterMatch) {
      const idx = LETTERS.indexOf(letterMatch[1].toUpperCase());
      if (optionEntries.some((o) => o.index === idx)) return idx;
    }

    // 2) Số thứ tự (1-based): "1", "2." ...
    const numMatch = value.match(/^(\d+)\s*[\.\)]?$/);
    if (numMatch && optionEntries.length) {
      const pos = parseInt(numMatch[1], 10) - 1;
      if (pos >= 0 && pos < optionEntries.length) return optionEntries[pos].index;
    }

    // 3) Nội dung đáp án trùng khớp
    const norm = (s) => s.toLowerCase().replace(/\s+/g, ' ').trim();
    const target = norm(value.replace(/^[A-Ha-h]\s*[\.\)\]:\-–—]\s*/, ''));
    const exact = optionEntries.find((o) => norm(o.text) === target);
    if (exact) return exact.index;

    return -1;
  }

  function parseText(input) {
    const res = emptyResult();
    const lines = String(input || '').replace(/\r\n?/g, '\n').split('\n');

    let current = null;
    let mode = 'none'; // none | question | options | explanation
    let preLines = [];
    let seenHeader = false;

    const finalize = () => {
      if (!current) return;
      const text = (current.text || '').trim();
      const entries = Object.keys(current.optMap)
        .map((k) => ({ index: parseInt(k, 10), text: (current.optMap[k] || '').trim() }))
        .sort((a, b) => a.index - b.index);

      if (!text) {
        res.errors.push({ line: current.startLine, message: 'Câu hỏi bị thiếu nội dung.' });
        current = null;
        return;
      }
      if (entries.length < 2) {
        res.errors.push({ line: current.startLine, message: 'Câu ' + current.number + ' cần ít nhất 2 lựa chọn (A, B...).' });
        current = null;
        return;
      }
      if (current.correct === null || !entries.some((e) => e.index === current.correct)) {
        res.errors.push({ line: current.startLine, message: 'Câu ' + current.number + ' thiếu hoặc sai dòng "Đáp án:" (ví dụ: Đáp án: B).' });
        current = null;
        return;
      }
      const correctPos = entries.findIndex((e) => e.index === current.correct);
      res.questions.push({
        text,
        options: entries.map((e) => e.text),
        correct: correctPos,
        explanation: (current.explanation || '').trim()
      });
      current = null;
    };

    for (let i = 0; i < lines.length; i++) {
      const lineNo = i + 1;
      const line = cleanLine(lines[i]);
      if (!line) continue;

      // --- Tìm bắt đầu câu hỏi mới (ưu tiên trước mọi thứ) ---
      let qMatch = line.match(RE_QUESTION);
      let qText = '';
      let qNumber = 0;
      if (qMatch) {
        qNumber = parseInt(qMatch[1], 10) || (res.questions.length + 1);
        qText = qMatch[2] || '';
      } else {
        const nMatch = line.match(RE_NUM_QUESTION);
        // Chỉ coi là câu hỏi số khi không phải đang ở phần giải thích và chuỗi không giống đáp án số
        if (nMatch && mode !== 'explanation') {
          qNumber = parseInt(nMatch[1], 10);
          qText = nMatch[2] || '';
          qMatch = nMatch;
        }
      }

      if (qMatch) {
        finalize();
        current = {
          number: qNumber,
          startLine: lineNo,
          text: qText.trim(),
          optMap: {},
          correct: null,
          explanation: ''
        };
        mode = 'question';
        continue;
      }

      // --- Header (chỉ nhận khi chưa có câu hỏi nào) ---
      if (!current && res.questions.length === 0) {
        let m;
        if ((m = line.match(RE_TITLE))) {
          res.title = m[1].trim();
          seenHeader = true;
          continue;
        }
        if ((m = line.match(RE_SUBJECT))) {
          res.subject = m[1].trim();
          seenHeader = true;
          continue;
        }
        if ((m = line.match(RE_DURATION))) {
          res.duration = parseInt(m[1], 10);
          seenHeader = true;
          continue;
        }
        if ((m = line.match(RE_DESC))) {
          res.description = m[1].trim();
          seenHeader = true;
          continue;
        }
        preLines.push({ lineNo, text: line });
        continue;
      }

      if (!current) continue;

      // --- Trong một câu hỏi ---
      let m;
      if ((m = line.match(RE_OPTION)) && mode !== 'explanation') {
        const idx = LETTERS.indexOf(m[1].toUpperCase());
        if (idx >= 0 && idx < 6) {
          current.optMap[idx] = m[2].trim();
          mode = 'options';
          continue;
        }
      }

      if ((m = line.match(RE_ANSWER)) && current.correct === null) {
        const entries = Object.keys(current.optMap)
          .map((k) => ({ index: parseInt(k, 10), text: current.optMap[k] }))
          .sort((a, b) => a.index - b.index);
        const resolved = resolveAnswer(m[1], entries);
        if (resolved >= 0) current.correct = resolved;
        else res.errors.push({ line: lineNo, message: 'Không hiểu đáp án "' + m[1] + '" ở câu ' + current.number + '.' });
        mode = 'explanation';
        continue;
      }

      if ((m = line.match(RE_EXPLAIN))) {
        current.explanation = (m[1] || '').trim();
        mode = 'explanation';
        continue;
      }

      // Dòng thường: nối tiếp ngữ cảnh đang có
      if (mode === 'explanation') {
        current.explanation = (current.explanation ? current.explanation + '\n' : '') + line;
      } else if (mode === 'options') {
        const keys = Object.keys(current.optMap);
        if (keys.length) {
          const lastKey = keys[keys.length - 1];
          current.optMap[lastKey] = (current.optMap[lastKey] + ' ' + line).trim();
        } else {
          current.text = (current.text ? current.text + '\n' : '') + line;
        }
      } else {
        current.text = (current.text ? current.text + '\n' : '') + line;
      }
    }

    finalize();

    // Suy ra tiêu đề nếu người dùng không ghi "# Tiêu đề"
    if (!res.title) {
      if (preLines.length) {
        res.title = preLines[0].text;
        if (!res.description && preLines.length > 1) {
          res.description = preLines.slice(1).map((p) => p.text).join(' ');
        }
      } else if (seenHeader) {
        res.title = 'Đề thi mới';
      }
    }

    if (!res.subject) res.subject = 'Khác';
    if (!res.duration && res.duration !== 0) res.duration = 15;
    if (res.duration > 600) res.duration = 600;

    return res;
  }

  function normalizeOptions(rawOptions) {
    if (!Array.isArray(rawOptions)) return [];
    return rawOptions.map((opt) => {
      if (opt && typeof opt === 'object') {
        return String(opt.text ?? opt.content ?? opt.label ?? opt.value ?? '').trim();
      }
      return String(opt ?? '').replace(/^\s*[A-Ha-h]\s*[\.\)\]:\-–—]\s*/, '').trim();
    });
  }

  function normalizeQuestion(rawQ) {
    const q = rawQ && typeof rawQ === 'object' ? rawQ : {};
    const text = String(q.question ?? q.text ?? q.q ?? q.cauHoi ?? q.content ?? q.title ?? '').trim();
    const options = normalizeOptions(q.options ?? q.answers ?? q.choices ?? q.luaChon ?? q.dapAnList);
    const explanation = String(q.explanation ?? q.explain ?? q.giaiThich ?? q.loiGiai ?? q.solution ?? '').trim();
    return { text, options, correctRaw: q.correct ?? q.answer ?? q.correctAnswer ?? q.dapAn ?? q.answerIndex ?? q.correctIndex, explanation };
  }

  function parseJSON(input) {
    const res = emptyResult();
    let data;
    try {
      data = JSON.parse(String(input || '').trim());
    } catch (err) {
      res.errors.push({ line: 0, message: 'JSON không hợp lệ: ' + err.message });
      return res;
    }

    let list = [];
    let meta = {};
    if (Array.isArray(data)) {
      list = data;
    } else if (data && typeof data === 'object') {
      meta = data;
      list = data.questions || data.cauHoi || data.items || data.data || [];
      if (!Array.isArray(list) && list && typeof list === 'object') {
        // Dạng object: { "1": {...}, "2": {...} }
        list = Object.values(list);
      }
    }

    res.title = String(meta.title ?? meta.tenDe ?? meta.name ?? 'Đề thi nhập từ JSON').trim();
    res.subject = String(meta.subject ?? meta.mon ?? meta.monHoc ?? meta.category ?? 'Khác').trim() || 'Khác';
    res.description = String(meta.description ?? meta.moTa ?? '').trim();
    const dur = parseInt(meta.duration ?? meta.time ?? meta.thoiGian ?? meta.minutes, 10);
    res.duration = Number.isFinite(dur) && dur >= 0 ? Math.min(dur, 600) : 15;

    if (!Array.isArray(list) || list.length === 0) {
      res.errors.push({ line: 0, message: 'Không tìm thấy danh sách câu hỏi trong JSON (cần trường "questions").' });
      return res;
    }

    list.forEach((raw, i) => {
      const item = normalizeQuestion(raw);
      if (!item.text) {
        res.errors.push({ line: i + 1, message: 'Câu ' + (i + 1) + ': thiếu nội dung câu hỏi.' });
        return;
      }
      const options = item.options.filter((o) => o !== '');
      if (options.length < 2) {
        res.errors.push({ line: i + 1, message: 'Câu ' + (i + 1) + ': cần ít nhất 2 lựa chọn.' });
        return;
      }
      // Giải đáp án
      let correct = -1;
      const rawAns = item.correctRaw;
      if (typeof rawAns === 'number' && Number.isInteger(rawAns)) {
        if (rawAns >= 0 && rawAns < options.length) correct = rawAns;
        else if (rawAns === options.length) correct = rawAns - 1;
      } else if (typeof rawAns === 'string') {
        const s = rawAns.trim();
        if (/^[A-Ha-h]$/.test(s)) {
          const idx = LETTERS.indexOf(s.toUpperCase());
          if (idx >= 0 && idx < options.length) correct = idx;
        } else if (/^\d+$/.test(s)) {
          const n = parseInt(s, 10);
          if (n >= 0 && n < options.length) correct = n;
          else if (n === options.length) correct = n - 1;
        } else {
          const norm = (v) => v.toLowerCase().replace(/\s+/g, ' ').trim();
          const idx = options.findIndex((o) => norm(o) === norm(s));
          if (idx >= 0) correct = idx;
        }
      }
      if (correct < 0) {
        res.errors.push({ line: i + 1, message: 'Câu ' + (i + 1) + ': đáp án không hợp lệ (dùng "A" hoặc chỉ số 0-based, ví dụ 0 = A).' });
        return;
      }
      res.questions.push({ text: item.text, options, correct, explanation: item.explanation });
    });

    return res;
  }

  function parseExamInput(text) {
    const trimmed = String(text || '').trim();
    if (!trimmed) {
      const res = emptyResult();
      res.errors.push({ line: 0, message: 'Nội dung đề đang trống.' });
      return res;
    }
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      const res = parseJSON(trimmed);
      if (res.questions.length || res.errors.some((e) => !/JSON không hợp lệ/.test(e.message))) return res;
      if (res.errors.some((e) => /JSON không hợp lệ/.test(e.message))) {
        // Có thể là văn bản thường bắt đầu bằng dấu [ hoặc { -> thử parse dạng text
        const textRes = parseText(trimmed);
        if (textRes.questions.length) return textRes;
        return res;
      }
    }
    return parseText(trimmed);
  }

  function decodeXmlEntities(str) {
    return String(str).replace(/&(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos);/g, (all, code) => {
      switch (code) {
        case 'amp': return '&';
        case 'lt': return '<';
        case 'gt': return '>';
        case 'quot': return '"';
        case 'apos': return "'";
        default:
          if (code[0] === '#') {
            const num = code[1] === 'x' || code[1] === 'X' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
            try { return String.fromCodePoint(num); } catch (e) { return all; }
          }
          return all;
      }
    });
  }

  /* Đọc văn bản từ file .docx (ZIP + word/document.xml) bằng Web API có sẵn của trình duyệt */
  async function extractDocx(arrayBuffer) {
    const bytes = new Uint8Array(arrayBuffer);
    const dv = new DataView(arrayBuffer);

    if (bytes.length < 22) throw new Error('File .docx không hợp lệ (file quá nhỏ).');

    let eocd = -1;
    const minPos = Math.max(0, bytes.length - 22 - 65535);
    for (let i = bytes.length - 22; i >= minPos; i--) {
      if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error('File .docx không hợp lệ (không tìm thấy cấu trúc ZIP). Có thể file đang bị lỗi hoặc là định dạng .doc cũ.');

    const totalEntries = dv.getUint16(eocd + 10, true);
    const cdSize = dv.getUint32(eocd + 12, true);
    const cdOffset = dv.getUint32(eocd + 16, true);
    if (cdOffset + cdSize > bytes.length) throw new Error('File .docx bị lỗi cấu trúc (central directory).');

    const decoder = new TextDecoder('utf-8');
    let p = cdOffset;
    let target = null;
    for (let i = 0; i < totalEntries; i++) {
      if (p + 46 > bytes.length || dv.getUint32(p, true) !== 0x02014b50) break;
      const method = dv.getUint16(p + 10, true);
      const compSize = dv.getUint32(p + 20, true);
      const nameLen = dv.getUint16(p + 28, true);
      const extraLen = dv.getUint16(p + 30, true);
      const commentLen = dv.getUint16(p + 32, true);
      const localOffset = dv.getUint32(p + 42, true);
      const name = decoder.decode(bytes.subarray(p + 46, p + 46 + nameLen));
      if (name === 'word/document.xml') {
        target = { method, compSize, localOffset };
        break;
      }
      p += 46 + nameLen + extraLen + commentLen;
    }
    if (!target) throw new Error('Không tìm thấy nội dung văn bản trong file .docx.');

    const lo = target.localOffset;
    if (lo + 30 > bytes.length || dv.getUint32(lo, true) !== 0x04034b50) throw new Error('File .docx bị lỗi cấu trúc (local header).');
    const lNameLen = dv.getUint16(lo + 26, true);
    const lExtraLen = dv.getUint16(lo + 28, true);
    const dataStart = lo + 30 + lNameLen + lExtraLen;
    const comp = bytes.subarray(dataStart, dataStart + target.compSize);

    let xmlBuf;
    if (target.method === 0) {
      xmlBuf = comp.buffer.slice(comp.byteOffset, comp.byteOffset + comp.byteLength);
    } else if (target.method === 8) {
      if (typeof DecompressionStream === 'undefined') {
        throw new Error('Trình duyệt này chưa hỗ trợ đọc .docx. Hãy mở file Word, copy nội dung và dán vào ô nhập đề.');
      }
      try {
        const ds = new DecompressionStream('deflate-raw');
        const stream = new Blob([comp]).stream().pipeThrough(ds);
        xmlBuf = await new Response(stream).arrayBuffer();
      } catch (e) {
        throw new Error('Không giải nén được file .docx: ' + e.message);
      }
    } else {
      throw new Error('Định dạng nén của .docx không được hỗ trợ (method ' + target.method + ').');
    }

    const xml = new TextDecoder('utf-8').decode(xmlBuf);
    const paragraphs = [];
    const pRegex = /<w:p(?:\s[^>]*)?>([\s\S]*?)<\/w:p>/g;
    let pm;
    while ((pm = pRegex.exec(xml)) !== null) {
      let inner = pm[1];
      inner = inner.replace(/<w:tab\s*\/>/g, '\t').replace(/<w:br[^>]*\/>/g, '\n');
      let text = '';
      const tRegex = /<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g;
      let tm;
      while ((tm = tRegex.exec(inner)) !== null) text += tm[1];
      paragraphs.push(decodeXmlEntities(text));
    }

    if (!paragraphs.length) throw new Error('File .docx không có nội dung văn bản.');
    return paragraphs.join('\n');
  }

  global.QuizParser = {
    parseText,
    parseJSON,
    parseExamInput,
    extractDocx,
    LETTERS
  };
})(typeof window !== 'undefined' ? window : globalThis);
