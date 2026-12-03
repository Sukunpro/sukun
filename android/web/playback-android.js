/* Tells the Android host whether a playback session is active, so it can keep
   the app in the foreground while the screen is locked. Only a boolean leaves
   the page; nothing about the content, recordings or counters is sent.
   r1296: also whether a dhikr is playing or paused and its name, so headphone
   buttons and the lock screen can pause and resume it. */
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

  // r1296: duraklatılmış zikir 30 dakika boyunca kulaklıktan / kilit ekranından
  // sürdürülebilsin diye ön plan oturumu açık kalır; sonra kendiliğinden kapanır.
  const PAUSE_HOLD_MS = 30 * 60000;
  const snap = () => { try { return window.SukunSessionState?.snapshot?.() || {}; } catch (_) { return {}; } };
  let pausedAt = 0, pauseTimer = 0, media = '';
  const pausedHold = () => !!snap().paused && pausedAt > 0 && Date.now() - pausedAt < PAUSE_HOLD_MS;

  function mediaState() {
    const s = snap();
    if (s.paused) { if (!pausedAt) { pausedAt = Date.now(); clearTimeout(pauseTimer); pauseTimer = setTimeout(() => { mediaState(); evaluate(window.SukunAudioTruth?.snapshot?.()); }, PAUSE_HOLD_MS + 1000); } }
    else { pausedAt = 0; clearTimeout(pauseTimer); pauseTimer = 0; }
    const playing = !!s.playing, active = playing || pausedHold();
    const title = String(s.activeName || '').slice(0, 80);
    // r1297: kilit ekranı için ismin kısa açıklaması, sayaç ve o anki sahne görseli.
    let sub = '';
    try {
      const item = (typeof ZIKIR !== 'undefined' ? ZIKIR : window.ZIKIR)?.[s.activeMode]?.items?.[s.activeIndex];
      sub = String(item?.m || item?.mean || item?.serh || item?.meaning || '').replace(/\s*üzerine uygulama yorumu\.?\s*$/i, '').replace(/\.$/, '').slice(0, 120);
    } catch (_) {}
    const count = Number.isFinite(s.target) && s.target > 0 ? `${Number(s.count) || 0} / ${s.target}` : '';
    let art = '';
    try { art = (getComputedStyle(document.getElementById('r717Scene') || document.body).backgroundImage.match(/assets\/scenes\/[a-z0-9_\/-]+\.(?:webp|jpg|png)/i) || [''])[0]; } catch (_) {}
    const key = [active, playing, title, sub, count, art].join('|');
    if (!port || key === media) return;
    try { port.postMessage(JSON.stringify({type: 'media-state', active, playing, title, sub, count, art})); media = key; } catch (_) {}
  }

  // Kulaklık tuşu, kilit ekranı ya da bildirim düğmesi: yalnız istenen yöne çevirir.
  function mediaAction(action) {
    const s = snap();
    if (!s.playing && !s.paused) return;
    const want = action === 'play' ? true : action === 'pause' ? false : !s.playing;
    if (!!s.playing === want) return;
    const layer = document.getElementById('r1275LayerPlay');
    const button = layer && !layer.hidden ? layer : document.getElementById('r920Play');
    try { button?.click(); } catch (_) {}
    setTimeout(mediaState, 400);
  }

  function evaluate(state) {
    const active = (!!state && ACTIVE.has(String(state.state || ''))) || pausedHold();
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
  ['sukun:sessionchange', 'sukun:sessionstate', 'sukun:playbackchange'].forEach(ev =>
    window.addEventListener(ev, () => { mediaState(); evaluate(window.SukunAudioTruth?.snapshot?.()); }, {passive: true}));
  window.addEventListener('message', event => {
    if (event.data !== 'sukun-playback-v1' || event.ports.length !== 1 || event.source) return;
    if (port) { try { port.close(); } catch (_) {} }
    port = event.ports[0]; sent = null;
    // The host may report once that the previous page's renderer ended during
    // playback (Android memory pressure or a crash); record it as the stop reason.
    port.onmessage = message => {
      let data = null;
      try { data = JSON.parse(String(message.data || '')); } catch (_) { return; }
      if (data && data.type === 'media' && ['play', 'pause', 'toggle'].includes(data.action)) { mediaAction(data.action); return; }
      if (!data || data.type !== 'renderer-gone' || !Number.isSafeInteger(data.at)) return;
      const at = Math.min(data.at, Date.now());
      window.dispatchEvent(new CustomEvent('sukun:playbackstopped', {
        detail: {code: data.killed === true ? 'process-killed' : data.crashed === true ? 'renderer-crash' : 'renderer-gone', scope: 'all', at}
      }));
    };
    media = '';
    evaluate(window.SukunAudioTruth?.snapshot?.());
    if (wanted) send(true);
    mediaState();
  });
})();
