<div align="center">

# Quiz Auto Answer (Chrome Extension MV3)

**Multimodal quiz & question helper powered by Google Gemini API with a lightweight Floating Pill UI and API key rotation.**

<p>
  <a href="./README.md"><strong>English</strong></a> ·
  <a href="./README.vi.md">Tiếng Việt</a>
</p>

![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4?logo=googlechrome&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-Vanilla-F7DF1E?logo=javascript&logoColor=black)
![Gemini API](https://img.shields.io/badge/AI-Gemini%20API-8E75B2?logo=googlegemini&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)

</div>

> **Disclaimer:** This repository is built for educational purposes, personal study assistance, and experimenting with Chrome Extension Manifest V3 architecture (`MAIN` vs `ISOLATED` worlds, Closed Shadow DOM, and multimodal LLM API integration). Do not use this tool to violate academic integrity policies or platform terms of service.

---

## ✨ Features

- **Dual Solving Modes**
  - **Multimodal Mode (`Alt + S`):** Captures a JPEG screenshot of the visible viewport combined with extracted DOM question text and answer candidates, sending both to Gemini for higher accuracy on diagrams, equations, and formatted questions.
  - **Fast Text-Only Mode (`Alt + D`):** Skips screenshot capture and queries Gemini using only the selected text or active question container in the viewport.
- **Closed Shadow DOM Floating Pill UI:** Renders a compact, translucent answer card (`bottom-right`) inside a `closed` Shadow DOM so host page stylesheets do not interfere with the widget.
- **Smart Question & Option Detection:** Prioritizes user-highlighted text; otherwise locates the visible question container closest to the vertical center of the viewport (`.question`, `.que`, `.qtext`, `fieldset`, etc.) and collects up to 8 visible option candidates.
- **API Key Rotation & Cooldown:** Supports multiple Gemini API keys with round-robin rotation. Keys hitting `429` (rate limit), `403`, `5xx`, or network timeouts are automatically placed on cooldown while requests fail over to the next available key.
- **MAIN World Event & Visibility Helper:** Runs at `document_start` in the `MAIN` world to keep document visibility state reporting as visible and filter selected window/document events.
- **Quick Hide & Toggle:** Hide the floating card immediately (`Alt + H`) or toggle/destroy the widget completely (`Alt + X`).

---

## 🎬 Demo

Quick demo run: **5/5** attempted questions answered correctly (the test had 24 total questions; 5 were answered in 2m 53s to demonstrate speed and accuracy).

![Demo GIF](./docs/demo.gif)

### Screenshots

| Question 1 — `A \| TT chỉ cần vừa đủ không thừa không thiếu` | Question 2 — `B \| Đúng` |
| :---: | :---: |
| ![Question 1](./docs/demo-q1.png) | ![Question 2](./docs/demo-q2.png) |

| Question 3 — `C \| TPS` | Result — `5/5` Attempted Questions Correct |
| :---: | :---: |
| ![Question 3](./docs/demo-q3.png) | ![Result](./docs/demo-result.png) |

---

## 🏗️ Architecture

```mermaid
flowchart LR
    subgraph Page["Browser Tab"]
        PM["preload_main.js<br/>(MAIN world · document_start)"]
        CI["content_isolated.js<br/>(ISOLATED world · Closed Shadow DOM)"]
    end

    subgraph Ext["Extension Background"]
        BG["background.js<br/>(Service Worker + Key Rotation)"]
        CFG["config.js<br/>(Gitignored API Keys)"]
    end

    API["Google Gemini API<br/>(generateContent)"]

    PM -->|"Visibility & event hooks"| Page
    CI -->|"Hotkey (Alt+S / Alt+D)<br/>DOM context"| BG
    CFG -.->|"importScripts"| BG
    BG -->|"Optional viewport screenshot<br/>+ prompt payload"| API
    API -->|"LETTER | SHORT_ANSWER"| BG
    BG -->|"Render in Floating Pill"| CI
```

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Alt + S` | Solve active question (**Multimodal**: viewport screenshot + DOM text) |
| `Alt + D` | Solve active question (**Text-only**: faster, no screenshot) |
| `Alt + H` | Immediately hide the floating answer card |
| `Alt + X` | Emergency toggle (destroy / re-enable the floating widget) |

> **Tip:** Highlight any text before pressing `Alt + S` or `Alt + D` to override automatic question container detection.

---

## 📁 Project Structure

```text
Quiz_Auto_Answer/
├── docs/                 # Demo GIF and screenshots
│   ├── demo.gif
│   ├── demo-q1.png
│   ├── demo-q2.png
│   ├── demo-q3.png
│   └── demo-result.png
├── manifest.json         # Chrome Extension Manifest V3 configuration
├── preload_main.js       # MAIN world script (runs at document_start)
├── content_isolated.js   # ISOLATED world script (UI widget + DOM scraper)
├── background.js         # Service Worker (screenshot capture + Gemini API rotation)
├── config.example.js     # Template for local Gemini API configuration
├── config.js             # Local API keys (gitignored — do not commit)
├── .gitignore            # Excludes private configs, packages, and OS files
├── LICENSE               # MIT License
├── README.md             # English documentation
└── README.vi.md          # Vietnamese documentation
```

---

## 🚀 Installation & Setup

### 1. Clone the repository

```bash
git clone https://github.com/khoanguyen8386/Quiz_Auto_Answer.git
cd Quiz_Auto_Answer
```

### 2. Configure your Gemini API keys

Copy the example config file and insert your API key(s) from [Google AI Studio](https://aistudio.google.com/apikey):

```bash
cp config.example.js config.js
```

On Windows PowerShell:

```powershell
Copy-Item config.example.js config.js
```

Edit `config.js`:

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

> **Security Note:** `config.js` is listed in `.gitignore`. Never commit your real API keys to a public repository.

### 3. Load into Chrome (Developer Mode)

1. Open `chrome://extensions/` in Google Chrome (or any Chromium-based browser).
2. Enable **Developer mode** in the top-right corner.
3. Click **Load unpacked**.
4. Select the `Quiz_Auto_Answer` project folder.
5. Open any page with a question and press `Alt + S` or `Alt + D`.

---

## 🗺️ Roadmap

- [x] Manifest V3 scaffold (`MAIN` + `ISOLATED` world split)
- [x] Closed Shadow DOM floating pill UI
- [x] Viewport-centered question & option extraction
- [x] Gemini multimodal & text-only service worker with key rotation
- [x] Separate API keys into gitignored `config.js`
- [x] Record and attach `docs/demo.gif` & screenshots
- [ ] Options popup page for configuring API keys & model name via `chrome.storage`
- [ ] Customizable hotkeys and card display duration
- [ ] Better multi-language and math equation formatting support

---

## 📄 License

This project is licensed under the [MIT License](./LICENSE).
