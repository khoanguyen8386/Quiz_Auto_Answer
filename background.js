// background.js - Multimodal Service Worker with Key Rotation & Cooldown
try {
  importScripts('config.js');
} catch (_) {
  // config.js not found — copy config.example.js to config.js and add your API keys.
}

const CONFIG = self.APP_CONFIG || {};
const GEMINI_API_KEYS = Array.isArray(CONFIG.GEMINI_API_KEYS) ? CONFIG.GEMINI_API_KEYS : [];
const MODEL_NAME = CONFIG.MODEL_NAME || 'gemini-3.5-flash-lite';
const BASE_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL_NAME}:generateContent`;

const SYSTEM_PROMPT = `You are an ultra-fast multimodal exam and quiz solver.
You receive a viewport screenshot and DOM option list.
Reply ONLY in format: LETTER | SHORT_ANSWER (under 12 words). No explanation. No markdown.`;

let currentKeyIndex = 0;
const keyCooldownMap = new Map();
const COOLDOWN_DURATION_MS = CONFIG.COOLDOWN_DURATION_MS || 60000;

function getNextAvailableKey() {
  const now = Date.now();
  const totalKeys = GEMINI_API_KEYS.length;
  for (let i = 0; i < totalKeys; i++) {
    const idx = (currentKeyIndex + i) % totalKeys;
    const key = GEMINI_API_KEYS[idx];
    const cooldownUntil = keyCooldownMap.get(key) || 0;
    if (now >= cooldownUntil && key && !key.startsWith('YOUR_GEMINI_API_KEY')) {
      currentKeyIndex = (idx + 1) % totalKeys;
      return { key, index: idx };
    }
  }
  let earliestKey = GEMINI_API_KEYS[0], earliestTime = Infinity;
  for (const key of GEMINI_API_KEYS) {
    const cooldownUntil = keyCooldownMap.get(key) || 0;
    if (cooldownUntil < earliestTime) { earliestTime = cooldownUntil; earliestKey = key; }
  }
  return { key: earliestKey, index: 0 };
}

function markKeyCooldown(key, duration = COOLDOWN_DURATION_MS) {
  keyCooldownMap.set(key, Date.now() + duration);
}

function captureTabScreenshot(windowId) {
  return new Promise((resolve) => {
    chrome.tabs.captureVisibleTab(windowId, { format: 'jpeg', quality: 65 }, (dataUrl) => {
      if (chrome.runtime.lastError || !dataUrl) { resolve(null); return; }
      resolve(dataUrl.split(',')[1] || null);
    });
  });
}

async function fetchGeminiWithRotation(requestBodyObject) {
  const maxAttempts = Math.max(GEMINI_API_KEYS.length, 1);
  let lastError = 'no_valid_key';

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const { key } = getNextAvailableKey();
    if (!key || key.startsWith('YOUR_GEMINI_API_KEY')) {
      lastError = 'missing_api_key';
      continue;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8500);

    try {
      const response = await fetch(`${BASE_API_URL}?key=${key}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify(requestBodyObject)
      });
      clearTimeout(timeoutId);

      if (response.status === 429 || response.status === 403 || response.status >= 500) {
        markKeyCooldown(key, response.status === 429 ? COOLDOWN_DURATION_MS : 15000);
        lastError = `http_${response.status}`;
        continue;
      }

      const data = await response.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (rawText) { return { answer: rawText.trim().replace(/\n+/g, ' ') }; }
      lastError = data?.error?.message || 'empty_response';
    } catch (err) {
      clearTimeout(timeoutId);
      lastError = err.name === 'AbortError' ? 'timeout' : 'net_err';
      markKeyCooldown(key, 10000);
    }
  }
  return { error: lastError };
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type !== 'SOLVE_QUESTION') return false;
  (async () => {
    try {
      const windowId = sender?.tab?.windowId ?? chrome.windows.WINDOW_ID_CURRENT;
      const base64Image = message.includeVision !== false ? await captureTabScreenshot(windowId) : null;
      const userParts = [];
      if (base64Image) { userParts.push({ inline_data: { mime_type: 'image/jpeg', data: base64Image } }); }
      userParts.push({ text: message.payload || 'Solve question.' });

      const result = await fetchGeminiWithRotation({
        system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [{ role: 'user', parts: userParts }],
        generationConfig: { temperature: 0.0, maxOutputTokens: 50 }
      });
      sendResponse(result);
    } catch (err) {
      sendResponse({ error: 'worker_err' });
    }
  })();
  return true;
});