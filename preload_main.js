// preload_main.js - Runs in MAIN world at document_start
(() => {
  'use strict';

  const BLOCKED_EVENTS = new Set([
    'visibilitychange',
    'webkitvisibilitychange',
    'mozvisibilitychange',
    'blur',
    'focusout',
    'mouseleave',
    'mouseout',
    'contextmenu',
    'selectstart',
    'copy',
    'cut'
  ]);

  try {
    Object.defineProperty(Document.prototype, 'hidden', { get: () => false, configurable: true });
    Object.defineProperty(Document.prototype, 'mozHidden', { get: () => false, configurable: true });
    Object.defineProperty(Document.prototype, 'webkitHidden', { get: () => false, configurable: true });
    Object.defineProperty(Document.prototype, 'visibilityState', { get: () => 'visible', configurable: true });
    Object.defineProperty(Document.prototype, 'webkitVisibilityState', { get: () => 'visible', configurable: true });
  } catch (_) {}

  try {
    const origHasFocus = Document.prototype.hasFocus;
    Document.prototype.hasFocus = () => true;
    Object.defineProperty(Document.prototype.hasFocus, 'toString', { value: () => origHasFocus.toString() });
  } catch (_) {}

  const originalAddEventListener = EventTarget.prototype.addEventListener;
  EventTarget.prototype.addEventListener = function(type, listener, options) {
    if (typeof type === 'string' && BLOCKED_EVENTS.has(type.toLowerCase())) {
      if (this === window || this === document || this === document.documentElement || this === document.body) {
        return;
      }
    }
    return originalAddEventListener.call(this, type, listener, options);
  };

  Object.defineProperty(EventTarget.prototype.addEventListener, 'toString', {
    value: () => originalAddEventListener.toString()
  });

  const noopSetter = { get: () => null, set: () => {}, configurable: true };
  try {
    Object.defineProperty(window, 'onblur', noopSetter);
    Object.defineProperty(window, 'onfocusout', noopSetter);
    Object.defineProperty(document, 'onvisibilitychange', noopSetter);
    Object.defineProperty(document, 'onselectstart', noopSetter);
    Object.defineProperty(document, 'oncontextmenu', noopSetter);
  } catch (_) {}
})();