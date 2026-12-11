/* r1303 · Telefonun konuşma motorları. The WebView only sees the phone's
   default text-to-speech engine; an Arabic voice installed in another engine
   (often Google's, while Samsung's is the default) stays invisible. This
   bridge keeps the standard speechSynthesis interface for the page, but lists
   the voices installed in every engine on the phone and speaks through the
   engine that owns the chosen voice. Network-only voices are never listed. */
(() => {
  'use strict';
  if (location.origin !== 'https://appassets.androidplatform.net' || window !== window.top) return;
  const original = window.speechSynthesis || null;
  const Native = window.SpeechSynthesisUtterance;
  const target = new EventTarget();
  let port = null, list = [], ready = false, seq = 0;
  let active = null, queue = [], paused = false, onvoiceschanged = null;

  class Utterance extends EventTarget {
    constructor(text = '') { super(); this.text = String(text); this.lang = ''; this.voice = null; this.rate = 1; this.pitch = 1; this.volume = 1; }
  }
  // The page builds its utterances with this class; a WebView utterance would refuse a phone voice.
  window.SpeechSynthesisUtterance = Utterance;
  function toWebView(u) {
    const n = new Native(String(u.text || ''));
    n.lang = u.lang || '';
    try { const want = u.voice; if (want) { const v = original.getVoices().find(x => x === want || (x.name === want.name && x.lang === want.lang)); if (v) n.voice = v; } } catch (_) {}
    n.rate = +u.rate || 1; n.pitch = +u.pitch || 1; n.volume = u.volume == null ? 1 : +u.volume;
    for (const t of ['start', 'end', 'error', 'pause', 'resume', 'boundary']) n.addEventListener(t, e => {
      const go = () => fire(u, t, {error: e.error, charIndex: e.charIndex || 0});
      // r1344: telefonun yerine WebView'in kendi sesi konuşuyorsa da bitiş zinciri kilitte beklemez.
      if (t === 'end' || t === 'error') { lastSpeech = Date.now(); relay(go); awakeCheck(); } else go();
    });
    return n;
  }

  function voiceObject(v) {
    return Object.freeze({name: v.name, lang: v.lang, voiceURI: v.id, localService: true, default: !!v.default, sukunEngine: v.engine});
  }
  function fire(u, type, extra = {}) {
    if (!u) return;
    const e = new Event(type);
    for (const [k, v] of Object.entries({utterance: u, charIndex: type === 'end' ? String(u.text || '').length : 0, elapsedTime: 0, name: '', ...extra}))
      try { Object.defineProperty(e, k, {value: v}); } catch (_) {}
    try { u.dispatchEvent(e); } catch (_) {}
    // Page-built utterances keep onend/onerror as plain properties; a WebView utterance runs them itself.
    if (!(typeof Native === 'function' && u instanceof Native)) try { u['on' + type]?.(e); } catch (_) {}
  }
  /* r1343 · Kilit ekranında okuma zinciri. Ekran kilitliyken (sayfa gizli) WebView sayfanın
     zamanlayıcılarını kısar: bir cümle bitince okuyucunun «300 ms sonra sıradakini oku»
     zamanlayıcısı dakikalarca bekleyebiliyor, okuma ekran açılınca sürüyordu. Telefonun sesi
     bitti/hata haberini verdiği anda, sayfa gizliyse, okuyucunun bu olay içinde kurduğu kısa
     bekleme (≤ 2 sn) zamanlayıcıya bırakılmadan hemen ardından çalıştırılır. Yalnız bu olayın
     içinde ve ardındaki ilk iş bitene kadar geçerlidir; kendini sürekli yeniden kuran bir döngü
     kilitlemesin diye en fazla 12 kez. Ekran açıkken hiçbir şey değişmez. */
  const SHORT_MS = 2000, MAX_IMMEDIATE = 12;
  const pageSetTimeout = window.setTimeout, pageClearTimeout = window.clearTimeout;
  const immediate = new Map(); let immediateSeq = 0, bridgeOpen = false, hiddenRelays = 0;
  function hiddenNow() { try { return document.visibilityState === 'hidden' || document.hidden === true; } catch (_) { return false; } }
  function relay(run) {
    if (bridgeOpen || !hiddenNow()) { run(); return; }
    bridgeOpen = true; hiddenRelays++;
    let left = MAX_IMMEDIATE;
    const shortTimer = function (fn, ms, ...args) {
      if (typeof fn !== 'function' || !(+ms <= SHORT_MS) || left <= 0) return pageSetTimeout.call(window, fn, ms, ...args);
      left--;
      const id = -(++immediateSeq);
      immediate.set(id, true);
      Promise.resolve().then(() => { if (!immediate.delete(id)) return; try { fn(...args); } catch (e) { try { console.error(e); } catch (_) {} } });
      return id;
    };
    const clear = function (id) { if (immediate.delete(id)) return; return pageClearTimeout.call(window, id); };
    window.setTimeout = shortTimer; window.clearTimeout = clear;
    const close = () => {
      if (window.setTimeout === shortTimer) window.setTimeout = pageSetTimeout;
      if (window.clearTimeout === clear) window.clearTimeout = pageClearTimeout;
      bridgeOpen = false;
    };
    try { run(); } finally {
      // Bu olayın sözleri (microtask) bitince bir sonraki işte eski zamanlayıcılar geri gelir.
      try { const mc = new MessageChannel(); mc.port1.onmessage = () => { close(); mc.port1.close(); }; mc.port2.postMessage(0); }
      catch (_) { Promise.resolve().then(close); }
    }
  }

  /* r1344 · Arka planda uyanık kalma. r1343 tek başına yetmedi: Android, gizli sayfaya kısa bir
     işlem payı tanıyıp sonra sayfayı topyekûn bekletiyor (telefonda «6 bent okudu, durdu; ekrana
     dönünce 4 bent daha»). Chromium ses çalan sayfayı arka planda kısmaz. Telefonun sesiyle okuma
     sürerken ve sayfa gizliyken, duyulamayacak kadar alçak (≈ −58 dBFS) ve kulağın duyamayacağı kadar
     pes (24 Hz) bir ton çalınır; sayfa «ses çalıyor» sayılır ve okuyucunun zamanlayıcıları kısılmaz.
     Ekran açılınca ya da okuma 8 sn boyunca sustuğunda ton kendiliğinden kapanır. */
  const AWAKE_IDLE_MS = 8000, AWAKE_HZ = 24, AWAKE_GAIN = 0.00125;
  let awakeCtx = null, awakeOsc = null, awakeGain = null, awakeTimer = 0, lastSpeech = 0, awakeStarts = 0;
  const speechBusy = () => !paused && (!!active || queue.length > 0 || (lastSpeech > 0 && Date.now() - lastSpeech < AWAKE_IDLE_MS));
  function awakeStop() {
    if (awakeTimer) { pageClearTimeout.call(window, awakeTimer); awakeTimer = 0; }
    const o = awakeOsc, g = awakeGain; awakeOsc = null; awakeGain = null;
    try { o && o.stop(); } catch (_) {}
    try { o && o.disconnect(); g && g.disconnect(); } catch (_) {}
    try { awakeCtx && awakeCtx.state === 'running' && awakeCtx.suspend(); } catch (_) {}
  }
  function awakeCheck() {
    const need = hiddenNow() && speechBusy();
    if (!need) { if (awakeOsc) awakeStop(); return; }
    if (!awakeOsc) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        if (!awakeCtx || awakeCtx.state === 'closed') awakeCtx = new AC();
        const o = awakeCtx.createOscillator(), g = awakeCtx.createGain();
        o.type = 'sine'; o.frequency.value = AWAKE_HZ; g.gain.value = AWAKE_GAIN;
        o.connect(g); g.connect(awakeCtx.destination); o.start();
        awakeOsc = o; awakeGain = g; awakeStarts++;
      } catch (_) { awakeStop(); return; }
    }
    try { if (awakeCtx.state !== 'running') awakeCtx.resume().catch(() => {}); } catch (_) {}
    if (!awakeTimer) awakeTimer = pageSetTimeout.call(window, () => { awakeTimer = 0; awakeCheck(); }, 2000);
  }
  try { document.addEventListener('visibilitychange', awakeCheck); } catch (_) {}

  function send(type, fields = {}) {
    if (!port) return false;
    try { port.postMessage(JSON.stringify({type, ...fields})); return true; } catch (_) { return false; }
  }
  const useNative = () => ready && !!port && list.length > 0;

  function next() {
    if (active || paused || !queue.length) return;
    const u = queue.shift();
    const id = 'u' + (++seq);
    active = {u, id, started: false};
    const v = u.voice && list.find(x => x.id === u.voice.voiceURI || (x.name === u.voice.name && x.lang === u.voice.lang));
    const lang = String(u.lang || u.voice?.lang || document.documentElement.lang || 'tr').replace(/_/g, '-');
    if (!send('speak', {id, text: String(u.text || ''), voice: v ? v.id : '', lang,
      rate: +u.rate || 1, pitch: +u.pitch || 1, volume: u.volume == null ? 1 : +u.volume})) {
      active = null; setTimeout(() => fire(u, 'error', {error: 'synthesis-unavailable'}), 0);
    }
  }
  function receive(raw) {
    let m; try { m = JSON.parse(raw); } catch (_) { return; }
    if (m.type === 'voices') {
      list = Array.isArray(m.voices) ? m.voices.filter(v => v && v.id && v.lang) : [];
      ready = true;
      const e = new Event('voiceschanged');
      target.dispatchEvent(e); try { onvoiceschanged?.(e); } catch (_) {}
      return;
    }
    if (!active || m.id !== active.id) return;
    const u = active.u;
    if (m.type === 'start') { active.started = true; lastSpeech = Date.now(); fire(u, 'start'); awakeCheck(); return; }
    if (m.type === 'end') { active = null; lastSpeech = Date.now(); relay(() => fire(u, 'end')); next(); awakeCheck(); return; }
    if (m.type === 'error') {
      // A pause stops the engine; the paused utterance is spoken again on resume.
      if (paused && m.error === 'interrupted') return;
      active = null; lastSpeech = Date.now(); relay(() => fire(u, 'error', {error: m.error || 'synthesis-failed'})); next(); awakeCheck();
    }
  }

  const synth = {
    getVoices() {
      if (useNative()) return list.map(voiceObject);
      try { return original ? original.getVoices() : []; } catch (_) { return []; }
    },
    speak(u) {
      if (!u) return;
      if (!useNative()) {
        if (!original || typeof Native !== 'function') return setTimeout(() => fire(u, 'error', {error: 'synthesis-unavailable'}), 0);
        lastSpeech = Date.now(); const r = original.speak(u instanceof Native ? u : toWebView(u)); awakeCheck(); return r;
      }
      lastSpeech = Date.now(); queue.push(u); next(); awakeCheck();
    },
    cancel() {
      const a = active, q = queue;
      active = null; queue = []; paused = false;
      send('cancel'); lastSpeech = 0; awakeStop();
      if (a) fire(a.u, 'error', {error: 'canceled'});
      for (const u of q) fire(u, 'error', {error: 'canceled'});
      try { original?.cancel(); } catch (_) {}
    },
    pause() {
      if (!useNative()) { try { original?.pause(); } catch (_) {} return; }
      if (paused) return;
      paused = true;
      if (active) { queue.unshift(active.u); active = null; send('cancel'); }
      awakeCheck();
    },
    resume() {
      if (!useNative()) { try { original?.resume(); } catch (_) {} return; }
      if (!paused) return;
      paused = false; lastSpeech = Date.now(); next(); awakeCheck();
    },
    get speaking() { return useNative() ? !!active : !!original?.speaking; },
    get pending() { return useNative() ? queue.length > 0 : !!original?.pending; },
    get paused() { return useNative() ? paused : !!original?.paused; },
    get onvoiceschanged() { return onvoiceschanged; },
    set onvoiceschanged(fn) { onvoiceschanged = typeof fn === 'function' ? fn : null; },
    addEventListener: (...a) => target.addEventListener(...a),
    removeEventListener: (...a) => target.removeEventListener(...a),
    dispatchEvent: e => target.dispatchEvent(e)
  };
  // Until the phone answers, the page keeps using the WebView's own speech.
  if (original) original.addEventListener?.('voiceschanged', e => { if (!useNative()) { target.dispatchEvent(new Event('voiceschanged')); try { onvoiceschanged?.(e); } catch (_) {} } });
  Object.defineProperty(window, 'speechSynthesis', {configurable: true, enumerable: true, get: () => synth});

  window.addEventListener('message', event => {
    if (event.data !== 'sukun-speech-v1' || event.ports.length !== 1 || event.source) return;
    if (port) { try { port.close(); } catch (_) {} }
    port = event.ports[0];
    port.onmessage = e => receive(e.data);
    send('voices');
  });
  Object.defineProperty(window, 'SukunPhoneSpeech', {value: Object.freeze({
    version: 'r1344',
    snapshot: () => ({connected: !!port, ready, voices: list.map(v => ({name: v.name, lang: v.lang, engine: v.engine})), speaking: !!active, queued: queue.length, paused, hiddenRelays, awake: !!awakeOsc, awakeStarts, awakeHz: AWAKE_HZ, awakeGain: AWAKE_GAIN}),
    refresh: () => send('voices')
  })});
})();
