/* r1282 · Telefon bildirimleri. The page computes the upcoming notices on this
   device and gives them to the Android host, which shows them at the planned
   times with Android's own alarm service. There is no server, push service or
   network use; only the notices the user turned on leave the page, and only to
   the app's private storage on the phone. */
(() => {
  'use strict';
  if (location.origin !== 'https://appassets.androidplatform.net' || window !== window.top) return;
  const KEY = 'sukun.android.notices.v1';
  const MIN = 60000, HOUR = 60 * MIN, DAY = 24 * HOUR;
  const TOPICS = ['day', 'vakit', 'hour', 'berhet', 'warning', 'daily'];
  const DEFAULTS = {enabled: false, topics: {day: true, vakit: true, hour: false, berhet: false, warning: true, daily: false},
    daily: '09:00', quiet: {on: true, start: '23:00', end: '07:00'}};
  // Only stops Sükûn did not ask for are reported; a pause, timer or natural end is not.
  const UNEXPECTED = {
    watchdog: ['Seyir oynatıcısı beklediği yanıtı alamayınca sesi durdurdu.', 'The journey player stopped after its response timeout.'],
    'media-error': ['Oynatıcı bir medya hatası bildirdi.', 'The player reported a media error.'],
    unknown: ['Sükûn sesin durduğunu gördü; nedeni belirlenemedi.', 'Sükûn saw the audio stop; the cause is unknown.']
  };
  const SCOPES = {zikir: ['Zikir', 'Dhikr'], journey: ['Seyir', 'Journey'], background: ['Arka plan sesi', 'Background audio'],
    frequency: ['Frekans', 'Frequency'], ambience: ['Ambiyans', 'Ambience'], reading: ['Okuma', 'Reading'],
    recording: ['Ses kaydı', 'Recording']};
  const validTime = t => typeof t === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(t);
  const minutes = t => +t.slice(0, 2) * 60 + +t.slice(3);
  const en = () => window.I18N?.lang === 'en';
  const L = pair => pair[en() ? 1 : 0];
  const byId = id => document.getElementById(id);
  let port = null, status = null, wantPermission = false, importing = false, lastStop = 0;
  let scheduleTimer = 0, syncTimer = 0, refreshTimer = 0, lastPlan = '';

  function clean(value) {
    const out = JSON.parse(JSON.stringify(DEFAULTS));
    if (!value || typeof value !== 'object') return out;
    out.enabled = value.enabled === true;
    for (const t of TOPICS) if (typeof value.topics?.[t] === 'boolean') out.topics[t] = value.topics[t];
    if (validTime(value.daily)) out.daily = value.daily;
    const q = value.quiet;
    if (q && typeof q === 'object') {
      if (typeof q.on === 'boolean') out.quiet.on = q.on;
      if (validTime(q.start)) out.quiet.start = q.start;
      if (validTime(q.end)) out.quiet.end = q.end;
    }
    return out;
  }
  let settings = (() => { try { return clean(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (_) { return clean(null); } })();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch (_) {} }

  function send(type, fields = {}) {
    if (!port) return false;
    try { port.postMessage(JSON.stringify({type, ...fields})); return true; } catch (_) { return false; }
  }
  function sendConfig() {
    const q = settings.quiet;
    send('config', {enabled: settings.enabled, quiet: {on: q.on, start: minutes(q.start), end: minutes(q.end)}});
  }

  // ── what the app already lists ───────────────────────────────────────────
  const center = () => window.SukunAlertCenter;
  const listed = () => { try { return center()?.snapshot?.()?.items || []; } catch (_) { return []; } };
  const appSetting = (key, fallback) => { try { const v = localStorage.getItem(key); return v == null ? fallback : JSON.parse(v); } catch (_) { return fallback; } };
  const esmaInApp = () => appSetting('sukun.notify.esma', true) !== false;
  const berhetOpen = () => { try { return !!window.SukunSecretPolicy?.unlocked?.(); } catch (_) { return false; } };
  const hasPlace = () => { const g = appSetting('sukun.geo', null); return !!g && Number.isFinite(+g.lat) && Number.isFinite(+g.lon); };
  const dayKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  // ── the plan handed to Android ───────────────────────────────────────────
  function plan(now = Date.now()) {
    if (!settings.enabled) return [];
    const items = [], known = new Set(listed().map(x => x.id));
    const forecast = window.SukunSacredTiming?.forecast;
    // Planetary hours are frequent, so they are planned for a shorter time.
    const groups = [[['day', 'vakit'], 7 * DAY], [['hour'], 3 * DAY], [['berhet'], 30 * DAY]];
    if (typeof forecast === 'function') {
      for (const [topics, horizon] of groups) {
        const wanted = topics.filter(t => settings.topics[t] && (t !== 'berhet' || berhetOpen()));
        if (!wanted.length) continue;
        let list = [];
        try { list = forecast(now, now + horizon, wanted) || []; } catch (_) {}
        for (const f of list) {
          const x = f?.item;
          if (!x?.id || known.has(x.id)) continue;
          items.push({id: String(x.id), kind: x.kind, topic: f.topic, title: String(x.title || ''), body: String(x.body || ''),
            at: Math.round(f.at), until: Math.round(f.until),
            data: {source: String(x.source || ''), actionLabel: String(x.actionLabel || ''), meta: x.meta && typeof x.meta === 'object' ? x.meta : {}}});
        }
      }
    }
    const suggest = window.SukunDailySuggestion?.at;
    if (settings.topics.daily && typeof suggest === 'function') {
      for (let i = 0; i < 8; i++) {
        const d = new Date(now);
        d.setDate(d.getDate() + i);
        d.setHours(+settings.daily.slice(0, 2), +settings.daily.slice(3), 0, 0);
        if (+d <= now || +d > now + 7 * DAY) continue;
        const s = suggest(d, en());
        items.push({id: 'daily:' + dayKey(d), kind: 'reminder', topic: 'daily', title: s.title, body: s.text, at: +d, until: +d + 6 * HOUR});
      }
    }
    return items.sort((a, b) => a.at - b.at).slice(0, 200);
  }
  function schedule(force = false) {
    clearTimeout(scheduleTimer); scheduleTimer = 0;
    if (!port) return;
    const items = plan();
    const signature = JSON.stringify([settings.enabled, items.map(x => [x.id, x.at, x.title])]);
    if (!force && signature === lastPlan) return;
    if (send('schedule', {items})) lastPlan = signature;
  }
  const scheduleSoon = (delay = 400) => { clearTimeout(scheduleTimer); scheduleTimer = setTimeout(() => schedule(false), delay); };

  // ── keeping the phone and the app in step ────────────────────────────────
  function sync() {
    clearTimeout(syncTimer); syncTimer = 0;
    if (!port || document.hidden) return;
    const items = listed();
    send('sync', {unread: items.filter(x => !x.read).map(x => x.id).slice(0, 300)});
  }
  const syncSoon = () => { clearTimeout(syncTimer); syncTimer = setTimeout(sync, 250); };

  /* Notices shown while the app was closed become entries of the in-app list. */
  function importDelivered(list, tries = 0) {
    if (!Array.isArray(list) || !list.length) return;
    if (typeof center()?.push !== 'function') {
      if (tries < 20) setTimeout(() => importDelivered(list, tries + 1), 500);
      return;
    }
    const ids = [];
    importing = true;
    try {
      for (const d of list) {
        if (!d || typeof d.id !== 'string') continue;
        ids.push(d.id);
        const data = d.data && typeof d.data === 'object' ? d.data : {};
        try {
          center().push({id: d.id, kind: d.kind, title: d.title, body: d.body, source: data.source || '',
            actionLabel: data.actionLabel || '', meta: data.meta && typeof data.meta === 'object' ? data.meta : {},
            at: +d.deliveredAt || +d.at || Date.now()});
        } catch (_) {}
      }
    } finally { importing = false; }
    if (ids.length) send('ack', {ids});
    syncSoon();
  }

  function openNotice(message, tries = 0) {
    const c = center();
    if (typeof c?.openCenter !== 'function') {
      if (tries < 20) setTimeout(() => openNotice(message, tries + 1), 500);
      return;
    }
    const id = String(message.id || '');
    if (message.item) importDelivered([message.item]);
    const tab = () => document.querySelector('.tab[data-t="ntf"]')?.click();
    if (id.startsWith('summary:')) {
      const kind = id.slice(8);
      if (['esma', 'berhet', 'warning'].includes(kind)) c.openCenter(kind); else tab();
    } else if (id.startsWith('stop:')) {
      c.openCenter('warning');
      setTimeout(() => byId('r1263StopReasonNotifications')?.click(), 350);
    } else if (id.startsWith('daily:') || id === 'test') {
      tab();
    } else {
      const item = listed().find(x => x.id === id);
      if (item) { try { c.markRead(id); } catch (_) {} c.openCenter(item.kind); } else c.openCenter('all');
    }
    syncSoon();
  }

  function receive(raw) {
    let m;
    try { m = JSON.parse(raw); } catch (_) { return; }
    if (!m || typeof m !== 'object') return;
    if (m.type === 'status') {
      status = m;
      // The host reports whether its permission request is still open.
      if (wantPermission && !m.asking) {
        wantPermission = false;
        schedule(true);
      }
      importDelivered(m.delivered);
      render();
      // r1296: izin sonradan verildiyse ya da geri alındıysa zikir sürerken hemen uygula.
      if (typeof calls === 'function') calls(document.documentElement.hasAttribute('data-sukun-quiet'));
      try { window.dispatchEvent(new CustomEvent('sukun:callquietstatus')); } catch (_) {}
    } else if (m.type === 'open') openNotice(m);
  }

  window.addEventListener('message', event => {
    if (event.data !== 'sukun-notices-v1' || event.ports.length !== 1 || event.source) return;
    if (port) { try { port.close(); } catch (_) {} }
    port = event.ports[0];
    port.onmessage = e => receive(e.data);
    lastPlan = '';
    sendConfig();
    send('status');
    schedule(true);
    if (holding) send('hold', {until: Date.now() + 20 * MIN});
  });

  // Warnings created while the screen is off are shown by the phone as well.
  window.addEventListener('sukun:alert', event => {
    const x = event.detail;
    if (importing || !x) return;
    if (document.hidden && settings.enabled && settings.topics.warning && x.kind === 'warning' && !document.documentElement.hasAttribute('data-sukun-quiet')) {
      send('post', {item: {id: String(x.id), kind: 'warning', title: String(x.title || ''), body: String(x.body || '')}});
    } else syncSoon();
    scheduleSoon(2000);
  });
  window.addEventListener('sukun:playbackstopreason', event => {
    const d = event.detail, reason = d && UNEXPECTED[d.code];
    if (!reason || !document.hidden || !settings.enabled || !settings.topics.warning || Date.now() - lastStop < 2 * MIN) return;
    lastStop = Date.now();
    const scope = SCOPES[d.scope];
    send('post', {item: {id: 'stop:' + d.at, kind: 'warning',
      title: L(['Ses durdu', 'Audio stopped']) + (scope ? ' · ' + L(scope) : ''),
      body: L(reason) + ' ' + L(['Açmak için dokun.', 'Tap to open.'])}});
  });
  document.addEventListener('visibilitychange', () => {
    if (!port) return;
    // Leaving the app is the best moment to hand over a fresh plan.
    if (document.hidden) { schedule(false); return; }
    send('status');
    syncSoon();
    scheduleSoon(1500);
  });
  document.addEventListener('click', event => {
    if (event.target?.closest?.('.r554NotifyCenter,#r554AlertDrawer')) syncSoon();
  }, {capture: true, passive: true});
  window.addEventListener('sukun:secretaccesschange', () => { lastPlan = ''; scheduleSoon(); render(); });
  window.addEventListener('sukun:languagechange', () => { lastPlan = ''; scheduleSoon(); render(); });
  refreshTimer = setInterval(() => { if (port && !document.hidden) schedule(false); }, 30 * MIN);

  // ── the settings card in Bildirimler ─────────────────────────────────────
  const TEXT = {
    title: ['Telefon bildirimleri', 'Phone notifications'],
    lead: ['Seçtiklerin uygulama kapalıyken de telefonuna gelir. Hepsi bu cihazda hazırlanır; sunucu, Firebase ya da internet kullanılmaz.',
      'What you choose also reaches your phone while the app is closed. Everything is prepared on this device; no server, Firebase or internet is used.'],
    master: ['Telefona da gönder', 'Send to my phone too'],
    masterNote: ['Android bildirim alanında göster', 'Show in Android’s notification shade'],
    day: ['Günün Esmâsı', 'Esmâ of the day'], dayNote: ['sabah 08.00’de bir kez', 'once, at 08:00'],
    vakit: ['Vakit zikirleri', 'Time-of-day dhikr'], vakitNote: ['günde birkaç kez, vakit başlarken', 'a few times a day, as each period begins'],
    hour: ['Gezegen saatleri', 'Planetary hours'], hourNote: ['gün boyu sık gelir', 'frequent throughout the day'],
    berhet: ['Berhetiyye dönemleri', 'Berhetiyye periods'], berhetNote: ['kilit ekranında gösterilmez', 'never shown on the lock screen'],
    warning: ['Uyarılar', 'Warnings'], warningNote: ['Neuro önerileri ve ekran kapalıyken beklenmedik ses durması', 'Neuro suggestions and unexpected audio stops while the screen is off'],
    daily: ['Günlük öneri', 'Daily suggestion'], dailyNote: ['seçtiğin saatte günün önerisi', 'the day’s suggestion at a time you choose'],
    time: ['Saat', 'Time'],
    quiet: ['Sessiz saatler', 'Quiet hours'], quietNote: ['bu aralıkta Esmâ bildirimleri bekler; süresi geçen atlanır', 'Esmâ notices wait until it ends; expired ones are skipped'],
    from: ['Başlangıç', 'From'], to: ['Bitiş', 'To'],
    test: ['Deneme bildirimi', 'Test notice'], settings: ['Telefon ayarları', 'Phone settings']
  };
  const switches = [['day', 'dayNote'], ['vakit', 'vakitNote'], ['hour', 'hourNote'], ['berhet', 'berhetNote'], ['warning', 'warningNote']];

  function style() {
    if (byId('sukunPhoneNoticesStyle')) return;
    const css = document.createElement('style');
    css.id = 'sukunPhoneNoticesStyle';
    css.textContent = '#sukunPhoneNotices .sukunPhoneLead{font-size:13.5px;line-height:1.5;margin:4px 0 8px;opacity:.9}' +
      '#sukunPhoneNotices .sukunPhoneRow{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:52px;padding:6px 0;border-top:1px solid color-mix(in srgb,var(--gold,#c9a45c) 18%,transparent)}' +
      '#sukunPhoneNotices .sukunPhoneRow>span{flex:1;min-width:0;font-size:14px;line-height:1.35}' +
      '#sukunPhoneNotices .sukunPhoneRow small{display:block;font-size:12px;line-height:1.4;opacity:.78;margin-top:2px}' +
      '#sukunPhoneNotices .sukunPhoneTimes{display:flex;flex-wrap:wrap;gap:10px 16px;padding:2px 0 10px}' +
      '#sukunPhoneNotices .sukunPhoneTimes label{display:flex;align-items:center;gap:8px;font-size:13px}' +
      '#sukunPhoneNotices input[type=time]{min-height:44px;min-width:112px;padding:4px 10px;border-radius:12px;border:1px solid color-mix(in srgb,var(--gold,#c9a45c) 45%,transparent);background:rgba(0,0,0,.22);color:inherit;font:inherit;font-size:15px;color-scheme:dark}' +
      '#sukunPhoneNotices .sukunPhoneHint{font-size:12.5px;line-height:1.45;margin:8px 0 0;color:var(--goldh,#e7cf98)}' +
      '#sukunPhoneNotices .sukunPhoneStatus{font-size:13px;line-height:1.45;margin:10px 0 0}' +
      '#sukunPhoneNotices .btnRow{margin-top:10px}#sukunPhoneNotices .btnRow .btn{min-height:44px!important}' +
      // The app draws 46×26 switches, so the whole row is the touch target.
      '#sukunPhoneNotices .sw{flex:none}#sukunPhoneNotices .sukunPhoneRow{cursor:pointer;-webkit-tap-highlight-color:transparent}' +
      'body[data-tema="sabah"] #sukunPhoneNotices input[type=time]{background:#fffaf0;color:#3c3122;color-scheme:light}' +
      'body[data-tema="sabah"] #sukunPhoneNotices .sukunPhoneHint{color:#6b4e1d}';
    document.head.append(css);
  }

  function row(key, note, id) {
    const div = document.createElement('div');
    div.className = 'sukunPhoneRow';
    const label = document.createElement('span');
    label.id = id + 'Label';
    const small = document.createElement('small');
    label.append(L(TEXT[key]), small);
    small.textContent = L(TEXT[note]);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'sw';
    button.id = id;
    button.setAttribute('role', 'switch');
    button.setAttribute('aria-labelledby', label.id);
    div.append(label, button);
    return div;
  }
  function timeField(key, id, value) {
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'time';
    input.id = id;
    input.value = value;
    input.required = true;
    label.append(L(TEXT[key]), input);
    return label;
  }

  function build() {
    const panel = byId('tab-ntf'), anchor = byId('r1277Suggestions');
    if (!panel) return null;
    style();
    const card = document.createElement('section');
    card.className = 'card';
    card.id = 'sukunPhoneNotices';
    card.setAttribute('data-noi18n', '');
    card.setAttribute('aria-labelledby', 'sukunPhoneTitle');
    const h3 = document.createElement('h3');
    h3.id = 'sukunPhoneTitle';
    const lead = document.createElement('p');
    lead.className = 'sukunPhoneLead';
    lead.id = 'sukunPhoneLead';
    const body = document.createElement('div');
    body.id = 'sukunPhoneBody';
    for (const [key, note] of switches) {
      const r = row(key, note, 'sukunPhone_' + key);
      r.dataset.topic = key;
      body.append(r);
    }
    const daily = row('daily', 'dailyNote', 'sukunPhone_daily');
    daily.dataset.topic = 'daily';
    const dailyTime = document.createElement('div');
    dailyTime.className = 'sukunPhoneTimes';
    dailyTime.id = 'sukunPhoneDailyTime';
    dailyTime.append(timeField('time', 'sukunPhoneDaily', settings.daily));
    const quiet = row('quiet', 'quietNote', 'sukunPhoneQuiet');
    const quietTimes = document.createElement('div');
    quietTimes.className = 'sukunPhoneTimes';
    quietTimes.id = 'sukunPhoneQuietTimes';
    quietTimes.append(timeField('from', 'sukunPhoneQuietStart', settings.quiet.start), timeField('to', 'sukunPhoneQuietEnd', settings.quiet.end));
    body.append(daily, dailyTime, quiet, quietTimes);
    const hint = document.createElement('p');
    hint.className = 'sukunPhoneHint';
    hint.id = 'sukunPhoneHint';
    const buttons = document.createElement('div');
    buttons.className = 'btnRow';
    for (const [id, key] of [['sukunPhoneTest', 'test'], ['sukunPhoneSettings', 'settings']]) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn';
      b.id = id;
      b.dataset.text = key;
      buttons.append(b);
    }
    const state = document.createElement('p');
    state.className = 'sukunPhoneStatus';
    state.id = 'sukunPhoneStatus';
    state.setAttribute('role', 'status');
    state.setAttribute('aria-live', 'polite');
    card.append(h3, lead, row('master', 'masterNote', 'sukunPhoneMaster'), body, hint, buttons, state);
    if (anchor?.parentElement === panel) anchor.before(card); else panel.append(card);
    wire(card);
    return card;
  }

  function wire(card) {
    card.addEventListener('click', event => {
      // A tap anywhere on a row operates its switch.
      const button = event.target.closest('button') || event.target.closest('.sukunPhoneRow')?.querySelector('button.sw');
      if (!button || button.disabled) return;
      if (button.id === 'sukunPhoneMaster') {
        settings.enabled = !settings.enabled;
        save();
        // Asked first, so every answer the host sends from now on says whether the request is open.
        if (settings.enabled && status?.permission !== 'granted') { wantPermission = true; send('permission'); }
        sendConfig();
        lastPlan = '';
        schedule(true);
      } else if (button.id === 'sukunPhoneQuiet') {
        settings.quiet.on = !settings.quiet.on;
        save(); sendConfig(); lastPlan = ''; schedule(true);
      } else if (button.id?.startsWith('sukunPhone_')) {
        const topic = button.id.slice(11);
        if (!TOPICS.includes(topic)) return;
        settings.topics[topic] = !settings.topics[topic];
        save(); schedule(true);
      } else if (button.id === 'sukunPhoneTest') send('test');
      else if (button.id === 'sukunPhoneSettings') send('settings');
      try { if (typeof vib === 'function') vib(8); } catch (_) {}
      render();
    });
    card.addEventListener('change', event => {
      const input = event.target;
      if (!(input instanceof HTMLInputElement) || !validTime(input.value)) { render(); return; }
      if (input.id === 'sukunPhoneDaily') settings.daily = input.value;
      else if (input.id === 'sukunPhoneQuietStart') settings.quiet.start = input.value;
      else if (input.id === 'sukunPhoneQuietEnd') settings.quiet.end = input.value;
      else return;
      save(); sendConfig(); lastPlan = ''; schedule(true); render();
    });
  }

  function setSwitch(id, on, disabled = false) {
    const b = byId(id);
    if (!b) return;
    b.classList.toggle('on', on);
    b.setAttribute('aria-checked', String(on));
    b.disabled = disabled;
  }
  const clock = t => new Date(t).toLocaleTimeString(en() ? 'en-GB' : 'tr-TR', {hour: '2-digit', minute: '2-digit'});
  const dayLabel = t => {
    const d = new Date(t), today = new Date();
    const sameDay = d.toDateString() === today.toDateString();
    const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1).toDateString() === d.toDateString();
    if (sameDay) return clock(t);
    if (tomorrow) return L(['yarın ', 'tomorrow ']) + clock(t);
    return d.toLocaleDateString(en() ? 'en-GB' : 'tr-TR', {day: 'numeric', month: 'short'}) + ' ' + clock(t);
  };

  function statusText() {
    if (!port) return L(['Android bağlantısı bekleniyor…', 'Waiting for the Android app…']);
    if (!settings.enabled) return L(['Kapalı. Bildirimler yalnız uygulamanın içinde görünür.', 'Off. Notifications appear only inside the app.']);
    if (!status) return L(['Durum okunuyor…', 'Reading the status…']);
    if (wantPermission || status.asking) return L(['Android bildirim izni isteniyor…', 'Asking Android for permission…']);
    if (status.permission !== 'granted' || status.appEnabled === false)
      return L(['Android bildirim izni kapalı. «Telefon ayarları» ile açabilirsin.', 'Android notifications are off for Sükûn. Turn them on in “Phone settings”.']);
    if (!status.scheduled) return L(['Açık. Şu an planlanmış bildirim yok.', 'On. Nothing is planned right now.']);
    return L(['Açık · sonraki bildirim ', 'On · next notice ']) + dayLabel(status.next) + ' · ' +
      (en() ? status.scheduled + ' planned on this phone' : status.scheduled + ' bildirim bu telefonda planlandı');
  }
  function hintText() {
    if (!settings.enabled) return '';
    const notes = [];
    const esmaTopics = ['day', 'vakit', 'hour'].some(t => settings.topics[t]);
    if (esmaTopics && !esmaInApp()) notes.push(L(['Esmâ bildirimleri Ayarlar › Zaman ve zikir bildirimlerinde kapalı; telefona da gelmez.', 'Esmâ notifications are off in Settings › Time & dhikr notifications, so the phone gets none either.']));
    if ((settings.topics.vakit || settings.topics.hour) && !hasPlace()) notes.push(L(['Vakit zikirleri ve gezegen saatleri için uygulamada konum seçili olmalı.', 'Time-of-day dhikr and planetary hours need a location chosen in the app.']));
    const blocked = status?.channels ? Object.entries(status.channels).filter(([, on]) => on === false).map(([k]) => k) : [];
    if (blocked.length) notes.push(L(['Bazı bildirim türleri telefon ayarlarında kapalı: ', 'Some notification types are off in the phone settings: ']) + blocked.map(k => ({esma: 'Esmâ', berhet: 'Berhetiyye', warning: L(TEXT.warning), reminder: L(TEXT.daily)})[k]).join(', ') + '.');
    notes.push(L(['Plan 7 gün ileriye kurulur; uygulamayı haftada bir açman yeter.', 'The plan covers the next 7 days; opening the app once a week is enough.']));
    return notes.join(' ');
  }

  function render() {
    let card = byId('sukunPhoneNotices');
    if (!card) card = build();
    if (!card) return;
    byId('sukunPhoneTitle').textContent = L(TEXT.title);
    byId('sukunPhoneLead').textContent = L(TEXT.lead);
    for (const [id, key, note] of [['sukunPhoneMaster', 'master', 'masterNote'], ['sukunPhoneQuiet', 'quiet', 'quietNote'], ['sukunPhone_daily', 'daily', 'dailyNote'],
      ...switches.map(([k, n]) => ['sukunPhone_' + k, k, n])]) {
      const label = byId(id + 'Label');
      if (label) { label.firstChild.textContent = L(TEXT[key]); label.querySelector('small').textContent = L(TEXT[note]); }
    }
    for (const [id, key] of [['sukunPhoneDaily', 'time'], ['sukunPhoneQuietStart', 'from'], ['sukunPhoneQuietEnd', 'to']]) {
      const input = byId(id);
      if (input?.parentElement) input.parentElement.firstChild.textContent = L(TEXT[key]);
    }
    setSwitch('sukunPhoneMaster', settings.enabled, !port);
    byId('sukunPhoneBody').hidden = !settings.enabled;
    for (const t of TOPICS) setSwitch('sukunPhone_' + t, settings.topics[t]);
    byId('sukunPhone_berhet').closest('.sukunPhoneRow').hidden = !berhetOpen();
    setSwitch('sukunPhoneQuiet', settings.quiet.on);
    byId('sukunPhoneDailyTime').hidden = !settings.topics.daily;
    byId('sukunPhoneQuietTimes').hidden = !settings.quiet.on;
    const values = {sukunPhoneDaily: settings.daily, sukunPhoneQuietStart: settings.quiet.start, sukunPhoneQuietEnd: settings.quiet.end};
    for (const [id, value] of Object.entries(values)) if (byId(id) && document.activeElement !== byId(id)) byId(id).value = value;
    const test = byId('sukunPhoneTest'), open = byId('sukunPhoneSettings');
    test.textContent = L(TEXT.test);
    open.textContent = L(TEXT.settings);
    const allowed = status?.permission === 'granted' && status?.appEnabled !== false;
    test.hidden = !settings.enabled || !allowed;
    open.hidden = !port;
    const hint = hintText();
    byId('sukunPhoneHint').textContent = hint;
    byId('sukunPhoneHint').hidden = !hint;
    byId('sukunPhoneStatus').textContent = statusText();
  }

  // r1295: tefekkürde zikir çalarken Sükûn bildirimleri bekler; zikir durunca ya da
  // tefekkürden çıkınca, ayarlarda açıksa gecikenler gösterilir. Bekletme en çok 30 dk
  // sürer ve sayfa açıkken 5 dakikada bir yenilenir; sayfa kapanırsa kendiliğinden biter.
  let holdTimer = 0, holding = false;
  function hold(on) {
    clearInterval(holdTimer); holdTimer = 0;
    if (on) {
      const renew = () => send('hold', {until: Date.now() + 20 * MIN});
      renew(); holdTimer = setInterval(renew, 5 * MIN); holding = true;
    } else if (holding) { holding = false; send('hold', {until: 0}); }
  }
  // r1296: isteğe bağlı "zikirde aramaları sustur" — varsayılan kapalı, aramalar hep gelir.
  const CALL_KEY = 'sukun.android.callquiet';
  const callMode = () => { try { const v = localStorage.getItem(CALL_KEY); return v === 'starred' || v === 'all' ? v : 'off'; } catch (_) { return 'off'; } };
  let callsOn = false;
  function calls(on) {
    const want = on && callMode() !== 'off' && !!status?.callAccess;
    if (want) { send('calls', {on: true, mode: callMode()}); callsOn = true; }
    else if (callsOn || status?.callActive) { send('calls', {on: false}); callsOn = false; }
  }
  window.addEventListener('sukun:quietchange', e => { hold(!!e.detail?.quiet); calls(!!e.detail?.quiet); });
  Object.defineProperty(window, 'SukunCallQuiet', {value: Object.freeze({
    mode: callMode,
    access: () => !!status?.callAccess,
    set(mode) {
      const v = mode === 'starred' || mode === 'all' ? mode : 'off';
      try { v === 'off' ? localStorage.removeItem(CALL_KEY) : localStorage.setItem(CALL_KEY, v); } catch (_) {}
      if (v !== 'off' && !status?.callAccess) send('calls-settings');
      calls(document.documentElement.hasAttribute('data-sukun-quiet'));
    },
    openSettings: () => send('calls-settings')
  })});
  // r1300: telefonun metin okuma (TTS) ekranları — Türkçe/Arapça çevrimdışı ses paketi kurulumu.
  Object.defineProperty(window, 'SukunPhoneVoice', {value: Object.freeze({
    open: () => send('tts-settings'),
    install: () => send('tts-install')
  })});

  const start = () => { render(); if (document.documentElement.hasAttribute('data-sukun-quiet')) hold(true); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, {once: true});
  else start();
  Object.defineProperty(window, 'SukunPhoneNotices', {value: Object.freeze({
    version: 'r1282',
    snapshot: () => ({settings: clean(settings), connected: !!port, status: status ? {...status, delivered: undefined} : null}),
    plan: () => plan()
  })});
})();
