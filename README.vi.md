<div align="center">

# Quiz Auto Answer (Chrome Extension MV3)

**Tiện ích mở rộng trình duyệt hỗ trợ giải câu hỏi đa phương thức bằng Google Gemini API với giao diện Floating Pill gọn nhẹ và cơ chế xoay vòng API key.**

<p>
  <a href="./README.md">English</a> ·
  <a href="./README.vi.md"><strong>Tiếng Việt</strong></a>
</p>

![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4?logo=googlechrome&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-Vanilla-F7DF1E?logo=javascript&logoColor=black)
![Gemini API](https://img.shields.io/badge/AI-Gemini%20API-8E75B2?logo=googlegemini&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)

</div>

> **Lưu ý:** Dự án này được xây dựng nhằm mục đích học tập, tự ôn luyện cá nhân và thực hành kiến trúc Chrome Extension Manifest V3 (tách `MAIN` / `ISOLATED` world, Closed Shadow DOM và tích hợp API LLM đa phương thức). Vui lòng không sử dụng công cụ để vi phạm quy chế học thuật hoặc điều khoản của nền tảng.

---

## ✨ Tính năng nổi bật

- **2 chế độ giải câu hỏi linh hoạt**
  - **Chế độ Multimodal (`Alt + S`):** Chụp ảnh màn hình vùng đang hiển thị (JPEG) kết hợp trích xuất nội dung câu hỏi & các đáp án từ DOM rồi gửi cho Gemini. Phù hợp cho câu hỏi có hình vẽ, biểu đồ hoặc công thức.
  - **Chế độ Text-only siêu tốc (`Alt + D`):** Bỏ qua bước chụp màn hình, chỉ gửi đoạn text đang bôi đen hoặc khung câu hỏi hiện tại để phản hồi nhanh hơn.
- **Giao diện Floating Pill trong Closed Shadow DOM:** Hiển thị thẻ đáp án nhỏ gọn ở góc dưới bên phải, cô lập bằng `closed` Shadow DOM để không bị CSS của trang web làm vỡ giao diện.
- **Tự động nhận diện câu hỏi & đáp án:** Ưu tiên đoạn văn bản người dùng bôi đen; nếu không có, tự tìm khung câu hỏi nằm gần giữa màn hình nhất (`.question`, `.que`, `.qtext`, `fieldset`,...) và lấy tối đa 8 lựa chọn đang hiển thị.
- **Xoay vòng & Cooldown API Key:** Hỗ trợ cấu hình nhiều Gemini API key theo cơ chế round-robin. Khi một key gặp lỗi `429` (rate limit), `403`, `5xx` hoặc timeout, key đó tự động tạm nghỉ (cooldown) và chuyển sang key tiếp theo.
- **MAIN World Visibility & Event Helper:** Chạy từ `document_start` trong `MAIN` world để giữ trạng thái hiển thị của trang và lọc một số sự kiện window/document.
- **Ẩn/tắt khẩn cấp:** Ẩn nhanh thẻ kết quả (`Alt + H`) hoặc bật/tắt hoàn toàn widget (`Alt + X`).

---

## 🎬 Demo

Chạy demo nhanh: trả lời đúng **5/5** câu đã làm (đề mẫu có 24 câu, làm nhanh 5 câu trong 2 phút 53 giây để minh hoạ tốc độ và độ chính xác).

![Demo GIF](./docs/demo.gif)

### Ảnh chụp màn hình

| Câu 1 — `A \| TT chỉ cần vừa đủ không thừa không thiếu` | Câu 2 — `B \| Đúng` |
| :---: | :---: |
| ![Câu 1](./docs/demo-q1.png) | ![Câu 2](./docs/demo-q2.png) |

| Câu 3 — `C \| TPS` | Kết quả — Đúng `5/5` câu đã làm |
| :---: | :---: |
| ![Câu 3](./docs/demo-q3.png) | ![Kết quả](./docs/demo-result.png) |

---

## 🏗️ Kiến trúc hệ thống

```mermaid
flowchart LR
    subgraph Page["Tab trình duyệt"]
        PM["preload_main.js<br/>(MAIN world · document_start)"]
        CI["content_isolated.js<br/>(ISOLATED world · Closed Shadow DOM)"]
    end

    subgraph Ext["Nền Extension"]
        BG["background.js<br/>(Service Worker + Xoay vòng Key)"]
        CFG["config.js<br/>(API Keys đã gitignore)"]
    end

    API["Google Gemini API<br/>(generateContent)"]

    PM -->|"Can thiệp visibility & event"| Page
    CI -->|"Phím tắt (Alt+S / Alt+D)<br/>Ngữ cảnh DOM"| BG
    CFG -.->|"importScripts"| BG
    BG -->|"Ảnh chụp vùng nhìn (tuỳ chọn)<br/>+ prompt"| API
    API -->|"LETTER | SHORT_ANSWER"| BG
    BG -->|"Hiển thị trên Floating Pill"| CI
```

---

## ⌨️ Phím tắt

| Phím tắt | Chức năng |
| :--- | :--- |
| `Alt + S` | Giải câu hỏi hiện tại (**Multimodal**: ảnh chụp màn hình + DOM text) |
| `Alt + D` | Giải câu hỏi hiện tại (**Text-only**: nhanh hơn, không chụp ảnh) |
| `Alt + H` | Ẩn nhanh bảng nổi kết quả |
| `Alt + X` | Bật/tắt khẩn cấp (hủy hoặc kích hoạt lại widget nổi) |

> **Mẹo:** Bạn có thể bôi đen trực tiếp đoạn câu hỏi trước khi bấm `Alt + S` hoặc `Alt + D` để ghi đè cơ chế tự nhận diện khung câu hỏi.

---

## 📁 Cấu trúc thư mục

```text
Quiz_Auto_Answer/
├── docs/                 # GIF demo và ảnh chụp màn hình
│   ├── demo.gif
│   ├── demo-q1.png
│   ├── demo-q2.png
│   ├── demo-q3.png
│   └── demo-result.png
├── manifest.json         # Cấu hình Chrome Extension Manifest V3
├── preload_main.js       # Script MAIN world (chạy từ document_start)
├── content_isolated.js   # Script ISOLATED world (UI widget + đọc DOM)
├── background.js         # Service Worker (chụp tab + gọi & xoay vòng Gemini API)
├── config.example.js     # File mẫu cấu hình Gemini API key
├── config.js             # File chứa API key cá nhân (đã gitignore)
├── .gitignore            # Loại trừ config riêng, file đóng gói và file hệ thống
├── LICENSE               # Giấy phép MIT
├── README.md             # Tài liệu tiếng Anh
└── README.vi.md          # Tài liệu tiếng Việt
```

---

## 🚀 Cài đặt & Sử dụng

### 1. Clone repository

```bash
git clone https://github.com/khoanguyen8386/Quiz_Auto_Answer.git
cd Quiz_Auto_Answer
```

### 2. Cấu hình Gemini API Key

Tạo file `config.js` từ file mẫu và điền API key lấy tại [Google AI Studio](https://aistudio.google.com/apikey):

```bash
cp config.example.js config.js
```

Trên Windows PowerShell:

```powershell
Copy-Item config.example.js config.js
```

Mở `config.js` và cập nhật key của bạn:

```js
self.APP_CONFIG = {
  GEMINI_API_KEYS: [
    'YOUR_GEMINI_API_KEY_1',
    'YOUR_GEMINI_API_KEY_2'
  ],
  MODEL_NAME: 'gemini-3.5-flash-lite',
  COOLDOWN_DURATION_MS: 60000
};
```

> **Bảo mật:** File `config.js` đã nằm trong `.gitignore`. Tuyệt đối không commit API key thật lên repository công khai.

### 3. Nạp vào Chrome (Developer Mode)

1. Mở `chrome://extensions/` trên Google Chrome (hoặc trình duyệt nhân Chromium).
2. Bật chế độ **Developer mode** (Chế độ cho nhà phát triển) ở góc trên bên phải.
3. Nhấn **Load unpacked** (Tải tiện ích đã giải nén).
4. Chọn thư mục `Quiz_Auto_Answer`.
5. Mở trang có câu hỏi và bấm `Alt + S` hoặc `Alt + D` để sử dụng.

---

## 🗺️ Lộ trình phát triển (Roadmap)

- [x] Khởi tạo khung Manifest V3 (tách `MAIN` + `ISOLATED` world)
- [x] Giao diện Floating Pill cô lập bằng Closed Shadow DOM
- [x] Tự động tìm câu hỏi & các lựa chọn gần giữa viewport
- [x] Service worker gọi Gemini (multimodal & text-only) kèm xoay vòng API key
- [x] Tách API key ra `config.js` (đã gitignore)
- [x] Quay và đính kèm `docs/demo.gif` cùng ảnh chụp màn hình
- [ ] Trang cài đặt (Options Popup) lưu API key & model bằng `chrome.storage`
- [ ] Cho phép tuỳ chỉnh phím tắt và thời gian hiển thị thẻ nổi
- [ ] Cải thiện hỗ trợ đa ngôn ngữ và công thức toán học

---

## 📄 Giấy phép

Dự án được phát hành theo giấy phép [MIT License](./LICENSE).
