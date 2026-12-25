# ÔnThi+ — Web ôn luyện đề thi

Web ôn thi hiện đại, chạy hoàn toàn phía trình duyệt (offline), không cần cài đặt hay build.
Chỉ cần mở `index.html` là dùng được ngay.

![HTML](https://img.shields.io/badge/HTML5-vanilla-e34f26?logo=html5&logoColor=white)
![CSS](https://img.shields.io/badge/CSS3-glassmorphism-1572b6?logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-vanilla-f7df1e?logo=javascript&logoColor=black)
![No dependencies](https://img.shields.io/badge/dependencies-0-34d399)

## Tính năng

- **Giao diện glassmorphism** trên nền aurora động, chế độ tối/sáng (ghi nhớ lựa chọn), hiệu ứng gợn sóng khi bấm, chuyển trang mượt bằng View Transitions, responsive máy tính & điện thoại.
- **Nhập đề linh hoạt**
  - Dán văn bản copy từ Word / Google Docs / web.
  - Kéo thả hoặc chọn file `.docx`, `.txt`, `.md`, `.json`.
  - Xem trước kết quả phân tích, báo câu lỗi, sửa tên đề / môn / thời gian trước khi lưu.
- **Tự soạn đề**: thêm câu hỏi với 2–6 lựa chọn, chọn đáp án đúng, nhập giải thích; sửa và xoá đề.
- **Phòng thi**
  - Đồng hồ đếm ngược (hết giờ tự nộp), hoặc `0` phút = không giới hạn.
  - Phím tắt `1`–`6` / `A`–`F` chọn đáp án, `←`/`→` chuyển câu, `Esc` thoát.
  - Đánh dấu câu, bảng câu hỏi nhảy nhanh, cảnh báo khi rời trang.
- **Chấm điểm & xem lại**: điểm thang 10, xếp loại, thống kê đúng/sai/bỏ qua/thời gian, xem lại từng câu kèm giải thích, lọc Đúng / Sai / Bỏ qua, pháo giấy khi ≥ 8.0.
- **Lịch sử & sao lưu**: lưu tối đa 200 lượt làm bài, xuất/nhập dữ liệu JSON để sao lưu hoặc chuyển máy.
- **Tự tối ưu**: nhận biết máy yếu và tự chuyển sang chế độ nhẹ; tôn trọng `prefers-reduced-motion`.

## Dùng ngay

1. Tải / clone kho này về máy.
2. Nhấp đúp vào **`index.html`** (Edge, Chrome, Cốc Cốc… bản mới). Không cần mạng, không cần cài đặt gì thêm.

> Toàn bộ đề thi và lịch sử được lưu trong `localStorage` của trình duyệt trên chính máy bạn — **không có dữ liệu nào được gửi lên mạng**. Nên dùng chức năng **Xuất dữ liệu** trong trang Lịch sử để sao lưu định kỳ.

Hướng dẫn chi tiết (định dạng văn bản, JSON, mẹo dùng Word, xử lý sự cố): xem [`HUONG-DAN.md`](HUONG-DAN.md).

## Định dạng đề nhanh

```text
# Đề kiểm tra Toán 10 — Chương 1
Môn: Toán
Thời gian: 15

Câu 1: Tập nghiệm của bất phương trình x + 1 > 0 là?
A. x > -1
B. x < -1
C. x > 1
D. x < 1
Đáp án: A
Giải thích: x + 1 > 0 ⇔ x > -1.
```

- `Đáp án:` hiểu được chữ cái (`A`), số thứ tự (`1`) hoặc nguyên văn nội dung đáp án.
- Mỗi câu 2–6 lựa chọn `A.`–`F.`; phần tiêu đề (`#`, `Môn:`, `Thời gian:`, `Mô tả:`) không bắt buộc.
- Hỗ trợ thêm JSON: `{ title, subject, duration, description, questions: [{ text, options, correct, explanation }] }`.

## Cấu trúc thư mục

```text
OnThiWeb/
├─ index.html            # Khung ứng dụng
├─ HUONG-DAN.md          # Hướng dẫn sử dụng chi tiết
├─ README.md
└─ assets/
   ├─ style.css          # Biến theme, bố cục, hiệu ứng nền & chuyển trang
   ├─ views.css          # Giao diện từng trang (tạo đề, phòng thi, kết quả, lịch sử)
   ├─ fonts.css + fonts/ # Font Be Vietnam Pro (SIL OFL 1.1), nhúng sẵn để dùng offline
   ├─ parser.js          # Bộ phân tích văn bản / JSON / DOCX (ZIP + DecompressionStream)
   ├─ icons.js           # Bộ icon SVG nội tuyến
   ├─ core.js            # State, localStorage, router, toast, modal, hiệu ứng, chế độ nhẹ
   ├─ home.js            # Trang chủ + thư viện đề
   ├─ create.js          # Nhập đề nhanh + tự soạn câu hỏi + chỉnh sửa đề
   ├─ quiz.js            # Phòng thi, đồng hồ, phím tắt, nộp bài
   ├─ result.js          # Trang kết quả, xem lại bài, confetti
   └─ history.js         # Lịch sử làm bài, xuất / nhập sao lưu
```

Không dùng framework, không có bước build, không phụ thuộc thư viện ngoài — chỉ HTML, CSS và JavaScript thuần.

## Ghi chú kỹ thuật

- Đọc file `.docx` ngay trên trình duyệt bằng bộ đọc ZIP viết tay + `DecompressionStream('deflate-raw')` (hỗ trợ cả file lưu không nén). File `.doc` kiểu cũ cần lưu lại thành `.docx`, hoặc copy nội dung dán trực tiếp.
- Dữ liệu lưu trong `localStorage` với các khoá: `onthi.exams.v1`, `onthi.history.v1`, `onthi.theme.v1`, `onthi.seeded.v1`.
- Khi chạy qua `file://`, dữ liệu gắn với trình duyệt và đường dẫn mở file. Nếu triển khai lên GitHub Pages, dữ liệu sẽ nằm ở origin riêng của trang đó (không dùng chung với bản mở bằng `file://`).
- Font **Be Vietnam Pro** được nhúng sẵn theo giấy phép SIL Open Font License 1.1 (xem `assets/fonts/OFL.txt`).
