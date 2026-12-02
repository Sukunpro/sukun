/* Tells the Android host whether a playback session is active, so it can keep
   the app in the foreground while the screen is locked. Only a boolean leaves
   the page; nothing about the content, recordings or counters is sent. */
(() => {
  'use strict';
  if (location.origin !== 'https://appassets.androidplatform.net' || window !== window.top) return;
  // "interrupted" covers the short gap between two recitations in a journey.
  const ACTIVE = new Set(['playing', 'interrupted']);
  // Ending the foreground state too early would let Android close the app between
  // two steps of a journey, so a stop is confirmed only after a quiet period.
  const QUIET_VISIBLE_MS = 8000, QUIET_HIDDEN_MS = 45000;
  let port = null, sent = null, wanted = false, quietTimer = 0;

  function send(playing) {
    if (!port || sent === playing) return;
    try { port.postMessage(JSON.stringify({type: 'playback', playing})); sent = playing; } catch (_) {}
  }

  function evaluate(state) {
    const active = !!state && ACTIVE.has(String(state.state || ''));
    if (active) {
      clearTimeout(quietTimer); quietTimer = 0; wanted = true; send(true);
      return;
    }
    if (!wanted || quietTimer) return;
    quietTimer = setTimeout(() => {
      quietTimer = 0;
      const now = window.SukunAudioTruth?.snapshot?.();
      if (now && ACTIVE.has(String(now.state || ''))) return;
      wanted = false; send(false);
    }, document.hidden ? QUIET_HIDDEN_MS : QUIET_VISIBLE_MS);
  }

  window.addEventListener('sukun:audiotruthchange', event => evaluate(event.detail), {passive: true});
  window.addEventListener('message', event => {
    if (event.data !== 'sukun-playback-v1' || event.ports.length !== 1 || event.source) return;
    if (port) { try { port.close(); } catch (_) {} }
    port = event.ports[0]; sent = null;
    // The host may report once that the previous page's renderer ended during
    // playback (Android memory pressure or a crash); record it as the stop reason.
    port.onmessage = message => {
      let data = null;
      try { data = JSON.parse(String(message.data || '')); } catch (_) { return; }
      if (!data || data.type !== 'renderer-gone' || !Number.isSafeInteger(data.at)) return;
      const at = Math.min(data.at, Date.now());
      window.dispatchEvent(new CustomEvent('sukun:playbackstopped', {
        detail: {code: data.killed === true ? 'process-killed' : data.crashed === true ? 'renderer-crash' : 'renderer-gone', scope: 'all', at}
      }));
    };
    evaluate(window.SukunAudioTruth?.snapshot?.());
    if (wanted) send(true);
  });
})();
