// content_isolated.js - Floating Pill Widget in Closed Shadow DOM
(() => {
  'use strict';

  let isKilled = false;
  let shadowHost = null;
  let shadowRoot = null;
  let floatingCard = null;
  let hideTimer = null;

  function initStealthUI() {
    if (shadowHost || isKilled) return;

    try {
      shadowHost = document.createElement('div');
      shadowHost.style.cssText = 'all:initial;position:fixed;top:0;left:0;width:0;height:0;z-index:2147483647;pointer-events:none;';
      
      shadowRoot = shadowHost.attachShadow({ mode: 'closed' });

      // Tạo tab nổi nhỏ gọn dạng "Floating Pill"
      floatingCard = document.createElement('div');
      floatingCard.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        max-width: 320px;
        background: rgba(20, 20, 20, 0.88);
        backdrop-filter: blur(8px);
        color: #f1f1f1;
        font-family: system-ui, -apple-system, sans-serif;
        font-size: 12px;
        line-height: 1.4;
        padding: 8px 12px;
        border-radius: 8px;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
        border: 1px solid rgba(255, 255, 255, 0.12);
        pointer-events: auto;
        user-select: text;
        opacity: 0;
        transform: translateY(8px);
        transition: opacity 0.18s ease, transform 0.18s ease;
        z-index: 2147483647;
      `;
      floatingCard.innerHTML = `<div style="font-weight: 600; color: #4ade80; margin-bottom: 2px; font-size: 10px; text-transform: uppercase; letter-spacing: 0.5px;">Nick Solver</div><div id="ans-text">Đang phân tích...</div>`;

      shadowRoot.appendChild(floatingCard);
      
      const targetParent = document.body || document.documentElement;
      if (targetParent) {
        targetParent.appendChild(shadowHost);
      }
    } catch (e) {
      shadowHost = null;
      shadowRoot = null;
      floatingCard = null;
    }
  }

  function clearCard() {
    if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }
    if (floatingCard) {
      floatingCard.style.opacity = '0';
      floatingCard.style.transform = 'translateY(8px)';
    }
  }

  function destroyStealthUI() {
    clearCard();
    if (shadowHost && shadowHost.parentNode) {
      shadowHost.parentNode.removeChild(shadowHost);
    }
    shadowHost = null;
    shadowRoot = null;
    floatingCard = null;
  }

  function showFloatingAnswer(text, duration = 8000) {
    if (isKilled) return;
    if (!shadowHost || !shadowRoot || !floatingCard) {
      initStealthUI();
    }
    if (!floatingCard) return;

    clearCard();
    const textEl = floatingCard.querySelector('#ans-text');
    if (textEl) textEl.textContent = text;

    floatingCard.style.opacity = '1';
    floatingCard.style.transform = 'translateY(0)';

    if (duration > 0) {
      hideTimer = setTimeout(clearCard, duration);
    }
  }

  function getVisibleOptionCandidates(scopeEl = document) {
    // Nếu scopeEl bị null hoặc không có hàm querySelectorAll, mặc định dùng document
    const targetScope = (scopeEl && typeof scopeEl.querySelectorAll === 'function') ? scopeEl : document;

    const rawInputs = Array.from(
      targetScope.querySelectorAll(
        'input[type="radio"], input[type="checkbox"], [role="radio"], [role="checkbox"], .answer, .answer-item, .option-item, .choice-item, .quiz-answer, label, .tb_row'
      )
    );
    const visibleCandidates = [];
    for (const el of rawInputs) {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0 && rect.bottom >= 0 && rect.top <= window.innerHeight) {
        let optionText = el.innerText.trim().replace(/\s+/g, ' ');
        if (!optionText || optionText.length > 300) {
          const subTextEl = el.querySelector('label, span, p');
          if (subTextEl) {
            optionText = subTextEl.innerText.trim().replace(/\s+/g, ' ');
          }
        }
        if (optionText && optionText.length < 300) {
          visibleCandidates.push({ element: el, text: optionText, top: Math.round(rect.top) });
        }
      }
    }
    visibleCandidates.sort((a, b) => a.top - b.top);
    return visibleCandidates.slice(0, 8);
  }

  function getActiveQuestionContainer() {
    const selected = window.getSelection().toString().trim();
    if (selected.length > 5) {
      return { text: selected, element: null };
    }

    const selectors = [
      '.question', '.que', '.question-container', '.test-question', 
      '[id*="question"]', '.question-content', '.qtext', 'fieldset'
    ];

    let bestElement = null;
    let minDistanceToCenter = Infinity;
    const viewportCenterY = window.innerHeight / 2;

    for (const sel of selectors) {
      const elements = document.querySelectorAll(sel);
      for (const el of elements) {
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0 && rect.bottom >= 0 && rect.top <= window.innerHeight) {
          const elementCenterY = rect.top + rect.height / 2;
          const distance = Math.abs(elementCenterY - viewportCenterY);
          
          if (distance < minDistanceToCenter) {
            minDistanceToCenter = distance;
            bestElement = el;
          }
        }
      }
      if (bestElement) break;
    }

    if (bestElement) {
      return { text: bestElement.innerText.trim().slice(0, 1200), element: bestElement };
    }

    // Fallback cuối cùng: lấy body nếu không tìm thấy thẻ câu hỏi cụ thể
    return { text: document.body.innerText.trim().slice(0, 1200), element: null };
  }

  function buildQuestionContext() {
    const activeQ = getActiveQuestionContainer();
    
    // Nếu tìm thấy khung câu hỏi cụ thể, chỉ quét các đáp án nằm bên trong khung câu hỏi đó
    const candidates = getVisibleOptionCandidates(activeQ.element);
    
    const formattedOptions = candidates.map((c, idx) => `[OPT_${idx}] (${String.fromCharCode(65 + idx)}): ${c.text}`).join('\n');
    
    return [
      'Solve the active question visible in the current viewport.',
      activeQ.text ? `Active Question Text:\n${activeQ.text}` : '',
      formattedOptions ? `Visible options for this question:\n${formattedOptions}` : '',
      'Reply strictly with format: LETTER | SHORT_ANSWER'
    ].filter(Boolean).join('\n\n');
  }

  function triggerSolve(includeVision = true) {
    if (isKilled) return;
    showFloatingAnswer('Đang quét câu hỏi & gọi Gemini...');

    const fullPrompt = buildQuestionContext();

    try {
      if (!chrome.runtime?.id) return;
      chrome.runtime.sendMessage({ type: 'SOLVE_QUESTION', payload: fullPrompt, includeVision }, (response) => {
        if (chrome.runtime.lastError || isKilled || !response) return;
        if (response && response.answer) {
          showFloatingAnswer(response.answer, 12000); // Hiển thị 12 giây để kịp đọc
        } else {
          showFloatingAnswer('Lỗi: Không nhận được đáp án từ AI.');
        }
      });
    } catch (err) {
      showFloatingAnswer('Lỗi kết nối extension context.');
    }
  }

  window.addEventListener('keydown', (e) => {
    // Alt + X -> Tắt/Bật khẩn cấp
    if (e.altKey && (e.code === 'KeyX' || e.key === 'x' || e.key === 'X')) {
      e.preventDefault(); e.stopImmediatePropagation();
      isKilled = !isKilled;
      if (isKilled) { destroyStealthUI(); } else { initStealthUI(); showFloatingAnswer('Đã kích hoạt lại tab nổi.', 2000); }
      return;
    }
    if (isKilled) return;

    // Alt + S -> Giải multimodal (Screenshot + Text)
    if (e.altKey && (e.code === 'KeyS' || e.key === 's' || e.key === 'S')) {
      e.preventDefault(); e.stopImmediatePropagation();
      triggerSolve(true);
      return;
    }

    // Alt + D -> Giải text-only siêu tốc
    if (e.altKey && (e.code === 'KeyD' || e.key === 'd' || e.key === 'D')) {
      e.preventDefault(); e.stopImmediatePropagation();
      triggerSolve(false);
      return;
    }

    // Alt + H -> Ẩn nhanh bảng nổi
    if (e.altKey && (e.code === 'KeyH' || e.key === 'h' || e.key === 'H')) {
      e.preventDefault(); e.stopImmediatePropagation();
      clearCard();
    }
  }, true);
})();