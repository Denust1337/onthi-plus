# ÔnThi+ — Hướng dẫn nhanh

Web ôn luyện đề thi chạy hoàn toàn trên máy bạn. **Mở bằng cách nhấp đúp vào `index.html`** (dùng Edge, Chrome, Cốc Cốc… bản mới). Không cần cài đặt, không cần mạng.

---

## 1. Thêm đề thi

Vào **Tạo đề thi** ở menu bên trái, có 2 cách:

### Cách A — Nhập đề nhanh (dán văn bản hoặc tải file)

1. Kéo thả file vào khung "Kéo thả đề vào đây" (hoặc bấm để chọn file). Hỗ trợ: **`.docx`, `.txt`, `.md`, `.json`**.
   - Hoặc dán trực tiếp nội dung đề vào ô văn bản bên dưới (copy từ Word, Google Docs, web… đều được).
2. Bấm **Phân tích đề**. Web sẽ hiện bản xem trước: số câu hợp lệ, lỗi (nếu có) và toàn bộ câu hỏi.
3. Kiểm tra / sửa Tên đề, Môn học, Thời gian (phút, `0` = không giới hạn).
4. Bấm **Lưu đề thi**. Câu nào bị lỗi định dạng sẽ được bỏ qua và liệt kê rõ.

#### Định dạng văn bản được hỗ trợ

```text
# Đề kiểm tra Toán 10 — Chương 1
Môn: Toán
Thời gian: 15
Mô tả: Phương trình và bất phương trình bậc nhất.

Câu 1: Tập nghiệm của bất phương trình x + 1 > 0 là?
A. x > -1
B. x < -1
C. x > 1
D. x < 1
Đáp án: A
Giải thích: x + 1 > 0 ⇔ x > -1.

2. Phương trình x² - 5x + 6 = 0 có hai nghiệm là:
A. 1 và 6
B. 2 và 3
C. -2 và -3
D. -1 và -6
Đáp án: 2 và 3
Giải thích: x² - 5x + 6 = (x - 2)(x - 3) = 0 nên x = 2 hoặc x = 3.
```

- Phần đầu (`# Tên đề`, `Môn:`, `Thời gian:`, `Mô tả:`) **không bắt buộc** — thiếu thì web tự điền mặc định.
- Câu hỏi có thể bắt đầu bằng `Câu 1:`, `Câu 1.`, `1.`, `1)`…
- Mỗi câu có **2 đến 6 lựa chọn**: `A.` `B.` `C.` `D.` `E.` `F.` (hoặc `A)`…).
- `Đáp án:` ghi theo chữ cái (`B`), số thứ tự (`2`) hoặc nguyên văn nội dung đáp án — web đều hiểu.
- `Giải thích:` có thể viết nhiều dòng, kéo dài đến hết câu hỏi kế tiếp.

#### Định dạng JSON (nếu bạn muốn tự sinh đề bằng công cụ khác)

```json
{
  "title": "Đề kiểm tra thử",
  "subject": "Hóa học",
  "duration": 10,
  "description": "Mô tả ngắn (không bắt buộc)",
  "questions": [
    {
      "text": "Kim loại nào sau đây là kim loại kiềm?",
      "options": ["Na", "Mg", "Al", "Fe"],
      "correct": "A",
      "explanation": "Na thuộc nhóm IA."
    },
    {
      "text": "Nước có công thức hóa học là gì?",
      "options": ["CO₂", "H₂O", "O₂", "NaCl"],
      "correct": 1,
      "explanation": "Nước là H₂O."
    }
  ]
}
```

- `correct` có thể là chữ cái (`"A"`), số thứ tự (`1` = câu A) hoặc chỉ số bắt đầu từ 0 (`0` = câu A).
- File JSON có thể chỉ là một mảng câu hỏi `[ {...}, {...} ]`.

> **Lưu ý với file Word:** web đọc được file `.docx` (Word 2007 trở lên). File `.doc` kiểu cũ hãy mở bằng Word rồi *Lưu thành → .docx*. Nếu file Word có bảng biểu/định dạng phức tạp mà web đọc chưa đúng, hãy copy nội dung và dán vào ô văn bản.

### Cách B — Tự nhập từng câu hỏi

Chuyển sang tab **Tự nhập câu hỏi**, điền tên đề, môn, thời gian rồi thêm câu hỏi:

- Mỗi câu có 4 lựa chọn mặc định; bấm **Thêm lựa chọn** để có tối đa 6, bấm dấu × để bớt (tối thiểu 2).
- Bấm nút tròn bên trái lựa chọn để chọn **đáp án đúng**.
- Ô **Giải thích đáp án** không bắt buộc nhưng nên điền để xem lại sau khi làm bài.

### Sửa / xoá đề

- Trong **Trang chủ**, mỗi thẻ đề có nút bút chì (sửa) và thùng rác (xoá). Sửa đề dùng lại trang Tạo đề với dữ liệu đã điền sẵn.
- Xoá đề không xoá lịch sử làm bài của đề đó.

---

## 2. Làm bài thi

Bấm **Bắt đầu làm** trên thẻ đề (hoặc **Làm lại** ở trang kết quả).

- **Đồng hồ đếm ngược** ở góc trên; hết giờ web **tự động nộp bài**. Đề có thời gian `0` sẽ đếm tiến và không giới hạn.
- Chọn đáp án bằng chuột hoặc phím tắt:

| Phím | Tác dụng |
| --- | --- |
| `1`–`6` hoặc `A`–`F` | Chọn đáp án A–F |
| `←` / `→` | Câu trước / câu sau |
| `Esc` | Mở hộp thoại thoát bài |

- **Đánh dấu** câu cần xem lại (cờ vàng trong Bảng câu hỏi).
- **Bảng câu hỏi** bên phải giúp nhảy nhanh tới câu bất kỳ; màu xanh = đã làm, viền vàng = đang đánh dấu.
- **Nộp bài**: hiện hộp thoại xác nhận (báo rõ còn bao nhiêu câu chưa làm / đang đánh dấu). Thoát giữa chừng sẽ không lưu kết quả.
- Trên điện thoại: bảng câu hỏi nằm ngay dưới các nút điều hướng.

---

## 3. Kết quả & xem lại

Sau khi nộp bài, web chấm ngay và hiện:

- Điểm thang 10 (ví dụ `8.3`), xếp loại (Xuất sắc / Rất tốt / Tốt / Đạt / Cần cố gắng thêm), số câu đúng – sai – bỏ qua, thời gian làm bài.
- **Xem lại bài làm**: từng câu hỏi kèm đáp án bạn chọn, đáp án đúng (màu xanh), đáp án sai (màu đỏ) và phần giải thích. Có bộ lọc **Tất cả / Đúng / Sai / Bỏ qua**.
- Điểm từ 8.0 trở lên sẽ có màn pháo giấy chúc mừng.

---

## 4. Lịch sử & sao lưu dữ liệu

Vào **Lịch sử làm bài**:

- Mỗi lượt làm bài được lưu kèm toàn bộ câu hỏi, đáp án đã chọn và giải thích (tối đa 200 lượt gần nhất). Bấm **Xem lại** để mở lại trang kết quả; có thể xoá từng lượt hoặc **Xoá lịch sử**.
- **Xuất dữ liệu**: tải về một file `onthi-backup-YYYYMMDD.json` chứa toàn bộ đề thi + lịch sử. Hãy dùng để sao lưu hoặc chuyển sang máy/trình duyệt khác.
- **Nhập dữ liệu**: chọn file backup `.json` đã xuất trước đó. Đề/lượt làm trùng mã sẽ được cập nhật, dữ liệu mới sẽ được thêm vào (không ghi đè mất dữ liệu đang có).

---

## 5. Lưu ý quan trọng về dữ liệu

- Toàn bộ đề thi và lịch sử được lưu trong **bộ nhớ cục bộ của trình duyệt** (`localStorage`) trên chính máy này. Web **không gửi dữ liệu lên mạng**.
- Dữ liệu gắn với trình duyệt và đường dẫn mở file: đổi trình duyệt, dùng chế độ Ẩn danh, xoá "dữ liệu duyệt web" hoặc di chuyển thư mục có thể làm mất dữ liệu. Vì vậy thỉnh thoảng hãy **Xuất dữ liệu** để sao lưu.
- Nên giữ nguyên cả thư mục `OnThiWeb` (gồm `index.html` và thư mục `assets`) khi sao chép sang máy khác.
- Nút **Giao diện** ở cuối menu bên trái để chuyển giữa nền tối và nền sáng; lựa chọn được ghi nhớ.

## 6. Xử lý sự cố nhanh

- **File Word không đọc được**: kiểm tra đuôi file phải là `.docx` (không phải `.doc`); nếu vẫn lỗi, mở file trong Word, copy nội dung và dán vào ô văn bản của tab Nhập đề nhanh.
- **Không thấy nút chọn file / kéo thả không hoạt động**: bấm trực tiếp vào khung "Kéo thả đề vào đây" để chọn file từ máy.
- **Máy chạy chậm / giật**: web tự nhận biết và chuyển sang chế độ nhẹ (tắt nền chuyển động và hiệu ứng kính mờ) sau vài giây đầu; không cần thao tác gì thêm.
