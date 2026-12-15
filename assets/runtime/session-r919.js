/* r919: a read model and command boundary for existing session owners.
 * This module never increments a counter, starts a scheduler, or owns media.
 * Async preparation/cancellation remains with the r698 transport/registry.
 */
(() => {
  'use strict';
  /* r1056: shared presentation text; no storage, transport or audio mutation.
   * Preserve the historic audioSource enum for cadence/registry consumers;
   * explicit origin describes whose recorded voice is actually selected. */
  window.SukunAudioSourceText = Object.freeze((() => {
    const clean = value => String(value ?? '').replace(/\s+/g, ' ').trim();
    const language = value => value === 'en' || value == null && window.I18N?.lang === 'en' ? 'en' : 'tr';
    const kinds = value => clean(value).toUpperCase().replace(/-/g, '_');
    function origin(value = {}) {
      const kind = kinds(value.audioSource || value.kind || value.sourceMetadata?.kind || 'NONE');
      if (['SILENCE','SILENT','NONE','IDLE','PREPARING'].includes(kind)) return 'none';
      if (/^(TTS|SPEECH|SES)/.test(kind)) return 'device';
      const explicit = value.recordingOrigin || value.sourceOrigin || value.sourceMetadata?.origin;
      if (['personal','generic','bundled','device','none','error','other'].includes(explicit)) return explicit;
      // Compatibility for existing producers. Native explicit origin always
      // wins over a stale resolver label or a differently translated reason.
      const recorded = /RECORD|LOCAL|FILE|SAMPLE|READER/.test(kind);
      const failure = /ERROR|FAIL/.test(kind);
      const generic = value.generic === true || /jenerik|generic|hazır kayıt|genel ses arşivi|general voice archive/i.test(clean(value.sourceLabel || value.label) + ' ' + clean(value.reason));
      if (recorded || failure) {
        if (generic) return 'generic';
        if (failure) return /kendi kay|your recording|own recording/i.test(clean(value.sourceLabel || value.label)) ? 'personal' : 'error';
        if (/LOCAL|FILE|SAMPLE|READER/.test(kind)) return 'other';
        return 'personal';
      }
      return 'other';
    }
    function label(value = {}, lang) {
      const english = language(lang) === 'en', from = origin(value);
      const failed = /ERROR|FAIL/.test(kinds(value.audioSource || value.kind)) || value.phase === 'ERROR';
      if (!failed && (value.phase === 'PREPARING' || kinds(value.audioSource || value.kind) === 'PREPARING')) {
        const preparing = {bundled:['Gömülü Arapça kayıt hazırlanıyor','Preparing bundled Arabic recording'],personal:['Kendi kaydın hazırlanıyor','Preparing your recording'],generic:['Hazır kayıt hazırlanıyor','Preparing generic recording'],device:['Cihaz sesi hazırlanıyor','Preparing device voice'],none:['Ses hazırlanıyor','Preparing audio'],error:['Ses hazırlanıyor','Preparing audio'],other:['Ses hazırlanıyor','Preparing audio']};
        return preparing[from][english ? 1 : 0];
      }
      const labels = failed ? {bundled:['Gömülü Arapça kayıt açılamadı','Bundled Arabic recording is unavailable'],personal:['Kendi kaydın açılamadı','Your recording is unavailable'],generic:['Hazır kayıt açılamadı','Generic recording is unavailable'],device:['Cihaz sesi açılamadı','Device voice is unavailable'],none:['Ses açılamadı','Audio is unavailable'],error:['Ses açılamadı','Audio is unavailable'],other:['Ses açılamadı','Audio is unavailable']} :
        {bundled:['Gömülü Arapça kayıt','Bundled Arabic recording'],personal:['Kendi kaydın','Your recording'],generic:['Hazır kayıt','Generic recording'],device:['Cihaz sesi','Device voice'],none:['Ses kapalı','Audio off'],error:['Ses açılamadı','Audio is unavailable'],other:['Diğer ses','Other audio']};
      if (!failed && from === 'other') {
        const kind = kinds(value.audioSource || value.kind);
        if (/READER/.test(kind)) return english ? 'Recorded reader' : 'Kayıtlı okuyucu';
        if (/LOCAL|FILE|SAMPLE/.test(kind)) return english ? 'Local recording' : 'Yerel kayıt';
      }
      return labels[from][english ? 1 : 0];
    }
    const chain = lang => language(lang) === 'en' ? 'Your recording → enabled generic archive → device voice' : 'Kendi kaydın → etkin hazır kayıt → cihaz sesi';
    function modeNote(mode = 'auto', lang) {
      const english = language(lang) === 'en';
      const meaning = window.SukunVoiceSettings?.getContent?.() === 'meaning';
      if (mode === 'personal') return english ? 'Only your recording for the selected content is used. Missing or unclassified audio is reported; another source is not substituted.' : 'Yalnız seçilen içeriğe ait kendi kaydın kullanılır. Eksik veya içeriği belirsiz ses belirtilir; başka kaynak kendiliğinden çalmaz.';
      if (mode === 'generic') return english ? 'Only a matching enabled generic recording is used. Your recordings and device voices are not substituted.' : 'Yalnız eşleşen etkin hazır kayıt kullanılır. Kendi kayıtların veya cihaz sesi kendiliğinden onun yerine çalmaz.';
      if (mode === 'arabic') return english ? 'Arabic text is read with your selected Arabic device voice.' : 'Arapça metin, seçtiğin Arapça cihaz sesiyle okunur.';
      if (mode === 'turkish' && meaning) return english ? 'The Turkish meaning is read with your selected Turkish device voice.' : 'Türkçe anlam, seçtiğin Türkçe cihaz sesiyle okunur.';
      if (mode === 'turkish') return english ? 'The Turkish recitation is read with your selected Turkish device voice.' : 'Türkçe okunuş, seçtiğin Türkçe cihaz sesiyle okunur.';
      return english ? 'Your recording plays first. Otherwise an enabled generic recording is used, then a suitable device voice.' : 'Kendi kaydın varsa önce o çalar; yoksa etkin hazır kayıt, o da yoksa uygun cihaz sesi kullanılır.';
    }
    function explanation(value = {}, lang) {
      const english = language(lang) === 'en', from = origin(value);
      if (value.phase === 'ERROR' || /ERROR|FAIL/.test(kinds(value.audioSource || value.kind))) return english ? 'Audio could not complete. Your count is kept; use the existing Retry control.' : 'Ses tamamlanamadı. Sayacın korunur; mevcut Yeniden dene düğmesini kullanabilirsin.';
      if (from === 'bundled') return english ? 'The bundled Arabic recitation plays in its original recording form.' : 'Gömülü Arapça kıraat özgün kayıt biçimiyle çalar.';
      if (from === 'personal') return window.SukunVoiceSettings?.getMode?.() === 'personal' ? modeNote('personal',lang) : english ? 'Your own recording has priority over the archive and device voice.' : 'Kendi kaydın, arşivden ve cihaz sesinden önce kullanılır.';
      if (from === 'generic') return window.SukunVoiceSettings?.getMode?.() === 'generic' ? modeNote('generic',lang) : english ? 'No own recording was found for this name; the enabled archive recording is used.' : 'Bu isim için kendi kaydın bulunmadı; etkin arşivdeki kayıt kullanılıyor.';
      if (from === 'device') return modeNote(value.voiceMode || window.SukunVoiceSettings?.getMode?.() || 'auto', lang);
      return english ? 'The source is shown when a recitation is prepared; no audio is started by this indicator.' : 'Okuyuş hazırlandığında kaynak burada gösterilir; bu gösterge sesi başlatmaz.';
    }
    return {version:'r1056',revision:'r1064',origin,label,chain,modeNote,explanation};
  })());
  if (window.SukunSessionState?.version === 'r919') return;
  const read = (fn, fallback = null) => { try { return fn() ?? fallback; } catch (_) { return fallback; } };
  const clean = value => String(value ?? '').replace(/\s+/g, ' ').trim();
  const number = (value, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback;
  const freeze = Object.freeze;
  const listeners = new Set();
  const errors = [], commands = [], missingAssets = new Set();
  const bootId = Date.now().toString(36);
  let epoch = 0, requestId = 0, revision = 0, state = null, identity = '', signature = '';
  let pendingStart = null, refreshQueued = false, collecting = false, commandFailure = null;
  let completion = null, lastReason = 'boot', establishedEpoch = -1;
  let voiceCycle = Object.freeze({phase:'IDLE',revision:0}), voiceSignature = '';
  /* r1089 smart-source presentation receipt. This observes the existing
   * caller-scoped onset callback; it never admits audio or credits a read.
   * A new attempt epoch retires late callbacks even within the same step. */
  function createSmartSourcePresentation(getPlayer, notify) {
    let receipt=null, epoch=0;
    function current(r) {
      const p=getPlayer();
      if(!r||r!==receipt||p!==r.player||!p.playing||p.paused||p.token!==r.token||p.queue!==r.queue||p.i!==r.index||p.queue?.[p.i]!==r.step||r.step._r1082Id!==r.stepId)return false;
      try{return typeof r.isCurrent!=='function'||r.isCurrent();}catch(_){return false;}
    }
    function stage(r,value){if(!current(r)||r.stage===value)return;r.stage=value;try{notify();}catch(_){}}
    function snapshot(){const r=receipt;if(!current(r)){receipt=null;return null;}return Object.freeze({stage:r.stage,epoch:r.epoch,token:r.token,index:r.index,stepId:r.stepId,cat:r.step.cat,idx:+r.step.idx});}
    function observe(resolver) {
      const original=resolver?.play;if(typeof original!=='function'||original.__r1089Presentation)return false;
      const wrapped=function(cat,idx,item,opt={}) {
        const p=getPlayer(),step=p?.queue?.[p.i];
        if(!opt.session||opt.journey||!p?.playing||p.paused||step?.type!=='zikir'||step.cat!==cat||+step.idx!==+idx)return original.apply(this,arguments);
        const r=receipt={player:p,queue:p.queue,step,stepId:step._r1082Id,token:p.token,index:p.i,epoch:++epoch,stage:'preparing',isCurrent:opt.isCurrent};
        try{notify();}catch(_){}
        const previous=opt.onPreviewStarted;
        const onPreviewStarted=function(...args){stage(r,'playing');return typeof previous==='function'?previous.apply(this,args):undefined;};
        const settle=()=>stage(r,'gap');
        try{return Promise.resolve(original.call(this,cat,idx,item,{...opt,onPreviewStarted})).then(value=>{settle();return value;},error=>{settle();throw error;});}
        catch(error){settle();throw error;}
      };
      Object.assign(wrapped,original);wrapped.__r1089Presentation=true;resolver.play=wrapped;return true;
    }
    return Object.freeze({snapshot,observe});
  }
  /* r1089 smart-source presentation receipt end. */
  const smartSourcePresentation=createSmartSourcePresentation(()=>window.R170?.Player,()=>schedule('smart-source-presentation'));
  smartSourcePresentation.observe(window.AudioResolver);
  // r1073: one cached control receipt, separate from playback state. A provider
  // accepting a command does not verify counter progress or audible sound.
  let commandDiagnosticSequence = 0, latestCommandDiagnostic = null;
  function beginCommandDiagnostic(action, id, token) {
    const context = { sequence: ++commandDiagnosticSequence, action, requestId: id, epoch: token, reason: null };
    latestCommandDiagnostic = freeze({at:Date.now(),action,requestId:id,epoch:token,accepted:null,stale:false,outcome:'pending',reason:'pending'});
    return context;
  }
  function settleCommandDiagnostic(context, accepted, stale, reason) {
    const detail = freeze({at:Date.now(),action:context.action,requestId:context.requestId,epoch:context.epoch,
      accepted:accepted === true,stale:stale === true,
      outcome:stale ? 'cancelled' : accepted ? 'accepted' : 'not-accepted',
      reason:stale ? reason === 'stale-session' ? reason : 'superseded-command' : accepted ? 'accepted' : reason || 'transport-not-accepted'});
    if (context.sequence === commandDiagnosticSequence) latestCommandDiagnostic = detail;
    window.dispatchEvent(new CustomEvent('sukun:sessioncommandresult',{detail}));
  }

  function journeys() {
    const selected = clean(read(() => window.SukunJourneyController?.target(), 'single'));
    const candidates = [['28', window.SukunBerhetiyyeSeyir], ['99', window.SukunEsma99Seyir]]
      .map(([kind, api]) => ({ kind, api, state: read(() => api?.state(), {}), display: read(() => api?.display()) }));
    const owner = clean(read(() => window.SukunForegroundArbiter?.snapshot()?.owner?.type, ''));
    const active = candidates.find(j => owner === 'journey' + j.kind && (j.state.run || j.state.paused || j.state.systemHold)) ||
      candidates.find(j => j.state.run || j.state.paused || j.state.systemHold);
    const preview = candidates.find(j => j.kind === selected && j.display);
    const direct = read(() => window.currentZikirState?.snapshot(), {});
    const directPlaying = direct.auto || direct.paused || direct.session?.active;
    return { active, selected, view: active || (!directPlaying && preview) || null };
  }

  function derive(reason) {
    const flow = read(() => window.currentFlowState?.snapshot(), {});
    const z = read(() => window.currentZikirState?.snapshot(), flow.zikir || {});
    const np = read(() => window.SukunNowPlayingStore?.get(), {});
    const truth = read(() => window.SukunAudioTruth?.snapshot(), {});
    const arb = read(() => window.SukunForegroundArbiter?.snapshot(), {});
    const registry = read(() => window.SukunAudioSessionRegistry?.aggregateSnapshot(), {});
    const transport = read(() => window.SukunR698Transport?.presentation(), {});
    const transportState = read(() => window.SukunR698Transport?.snapshot(), {});
    const source = read(() => window.SukunVoiceSource?.snapshot(), flow.voice || {});
    const scene = read(() => window.SukunSceneEngine?.snapshot(), read(() => window.SukunR918Visual?.snapshot(), {}));
    const life = read(() => window.AudioLife?.snapshot(), {});
    const smart = z.session?.presentation ? z.session : null;
    // A live smart step (including silence) and its retained result outrank
    // an idle journey preview. Its values already carry their own count fence.
    const journey = journeys();
    // r1211: an inaccessible saved/paused Berhetiyye journey must not replace
    // the visible Esma selection. Keep the raw owner in journeys() so Stop and
    // selection can still retire it through its existing transport, preserving
    // its saved index/count. This changes presentation, never stored progress.
    const privateJourneyHidden = journey.view?.kind === '28' &&
      !read(() => window.SukunSecretPolicy?.unlocked(), false);
    const j = smart || privateJourneyHidden ? { ...journey, active:null, view:null } : journey;
    const jd = j.view?.display, js = j.active?.state;
    const selectedMode = jd ? (j.view.kind === '28' ? 'berhet' : 'esma') : clean(z.cat || 'esma');
    const mode = j.active ? (j.active.kind === '28' ? 'berhet' : 'esma') : selectedMode;
    const index = jd ? number(jd.index, -1) : number(z.idx, -1);
    const name = clean(jd?.name || z.name || np.sectionTitle || '');
    const count = Math.max(0, number(jd?.count ?? z.count));
    const target = Math.max(0, number(jd?.target ?? z.target));
    const owner = clean(arb.owner?.type || truth.owner?.type || '');
    const failure = read(() => window.SukunRecordingFailure?.get());
    const matchingFailure = failure && failure.active !== false && (!failure.cat || failure.cat === mode) &&
      (failure.index == null || Number(failure.index) === index) ? failure : null;
    const hasZikirOwner = !!(js || z.auto || z.paused || z.session?.active || transport.running || transport.paused || transportState.direct?.auto || transportState.direct?.paused ||
      transportState.direct?.starting || transportState.pendingStart ||
      /^(auto-zikir|journey28|journey99|smart-session)$/.test(clean(arb.owner?.type || truth.owner?.type)) ||
      read(() => typeof MINI !== 'undefined' && MINI.wasAuto, false));
    const paused = !!(js?.paused || js?.systemHold || z.paused || z.session?.paused || transportState.direct?.paused ||
      hasZikirOwner && (registry.paused || transport.paused || truth.paused));
    const smartSource=smart?.active&&smart.reading?smartSourcePresentation.snapshot():null;
    const smartSourcePreparing=!!(smartSource?.stage==='preparing'&&smartSource.cat===mode&&smartSource.idx===index);
    const preparing = !!(smartSourcePreparing || pendingStart?.waitingStop && pendingStart.epoch === epoch || transportState.pendingStart || transportState.direct?.starting ||
      hasZikirOwner && (transport.preparing || truth.pendingPhysical));
    // Ambient music is not proof that the selected zikr counter is playing.
    const playing = !paused && !!(js?.run || transportState.direct?.auto || z.auto || z.session?.playing || transport.running);
    const route = j.active ? 'journey' + j.active.kind : owner || flow.playback?.id || 'zikir';
    const nextIdentity = [mode, index, j.view?.kind || 'single'].join(':');
    if (identity && identity !== nextIdentity) { epoch++; completion = null; commandFailure = null; }
    identity = nextIdentity;
    const failed = !!(matchingFailure || transport.failed || commandFailure);
    const bg = read(() => window.SukunBackgroundAudioOwner?.snapshot());
    // The accepted single-loop media remains authoritative between words and
    // while paused. A stale resolver badge cannot relabel that same source as
    // silence/TTS. Only a live owner with the current canonical key qualifies;
    // a primed zero carrier or an old/different recording never supplies proof.
    const single = read(() => window.SukunLockAudio?.snapshot());
    const singleKey = clean(read(() => window.SukunLockAudio?.anahtar(), ''));
    const expectedSingleKey = clean(read(() => window.SukunLockAudio?.beklenenAnahtar(), ''));
    const matchingSingleRecording = !j.view && hasZikirOwner && bg?.active && bg.owner === 'single' &&
      single?.active && single.path === 'single-recording' && ['baked','recording'].includes(single.sourceKind) &&
      singleKey && singleKey === expectedSingleKey;
    const singleSource = read(() => window.SukunSourceState);
    const observedSource = matchingSingleRecording ? {kind:'recording',
      recordingOrigin: ['personal','generic','bundled'].includes(single.recordingOrigin) ? single.recordingOrigin : null,
      label:singleSource?.kind === 'recording' && clean(singleSource.reason) || 'Kendi kayıt'} : source;
    const interrupted = !!(hasZikirOwner && bg?.active && (bg.blocked || bg.phase === 'INTERRUPTED'));
    if(playing && !preparing && !interrupted && !failed) establishedEpoch = epoch;
    const cyclePhase = failed ? 'ERROR' : paused ? 'PAUSED' : interrupted ? 'INTERRUPTED' : preparing ? 'PREPARING' : playing ? 'PLAYING' : 'ENDED';
    const cycleSig = [epoch,cyclePhase,observedSource.kind || 'idle'].join('|');
    if(cycleSig !== voiceSignature){voiceSignature=cycleSig;voiceCycle=freeze({phase:cyclePhase,revision:voiceCycle.revision+1,epoch,at:Date.now()});const detail=voiceCycle;queueMicrotask(()=>window.dispatchEvent(new CustomEvent('sukun:voicecyclechange',{detail})));}
    let phase = failed ? 'ERROR' : paused ? 'PAUSED' : interrupted ? 'INTERRUPTED' : smartSourcePreparing ? 'PREPARING' : playing && establishedEpoch === epoch ? 'PLAYING' : preparing ? 'PREPARING' :
      playing ? 'PLAYING' : hasZikirOwner && ['interrupted', 'recovering'].includes(life.state) ? 'INTERRUPTED' :
      (smart?.terminal || jd?.complete || completion?.identity === identity) ? 'COMPLETED' : 'IDLE';
    const rawKind = clean(observedSource.kind && observedSource.kind !== 'idle' ? observedSource.kind : flow.source?.kind || np.sourceKind || 'none').toLowerCase().replace(/_/g, '-');
    let audioSource = smartSourcePreparing ? 'PREPARING' : smart && !smart.reading ? 'SILENCE' : /error|fail/.test(rawKind) ? 'ERROR' :
      /local|file|sample/.test(rawKind) ? 'LOCAL_RECORDING' :
      /tts|speech/.test(rawKind) || rawKind === 'ses' ? 'TTS' :
      /^reader/.test(rawKind) ? 'READER_RECORDING' :
      /^(recording|user-recording|own-recording|user-record)$/.test(rawKind) ? 'USER_RECORDING' :
      /^(silent|silence|none|idle)$/.test(rawKind) ? 'SILENCE' : rawKind.toUpperCase();
    // An idle per-word source during a running session is not a new source selection.
    const retainedSource = !(smart && !smart.reading) && phase === 'PLAYING' && establishedEpoch === epoch && state?.epoch === epoch && ['SILENCE','PREPARING'].includes(audioSource) && state.audioSource !== 'SILENCE';
    if(retainedSource) audioSource=state.audioSource;
    const originInput = retainedSource ? state : {audioSource,
      recordingOrigin: observedSource.recordingOrigin,
      sourceLabel: observedSource.label || flow.source?.label || '',
      reason: observedSource.reason || observedSource.detail || ''};
    const sourceOrigin = window.SukunAudioSourceText.origin(originInput);
    const recordingOrigin = ['personal','generic','bundled'].includes(sourceOrigin) ? sourceOrigin : null;
    const sourceMetadata = freeze({kind:audioSource,origin:sourceOrigin,recorded:recordingOrigin !== null,
      provenance:smartSourcePreparing ? 'smart-preparation' : retainedSource ? 'retained' : matchingSingleRecording ? 'native-single' : 'resolver'});
    const activeName = name;
    const total = j.view ? Number(j.view.kind) : Math.max(0, number(z.length));
    return {
      version: 'r919', build: clean(window.SUKUN_BUILD || document.querySelector('meta[name="sukun-build"]')?.content || ''),
      revision: revision + 1, reason, sessionId: bootId + ':' + epoch, epoch, requestId,
      activeMode: mode, activeName, activeIndex: index, arabic: clean(z.cat === mode && z.idx === index ? z.arabic : ''),
      // The display may preview a saved idle journey. Scenes and voice continue
      // to use the existing canonical selection, never that preview.
      canonical: freeze({ mode: clean(z.cat || ''), index: number(z.idx, -1), name: clean(z.name || ''),
        count: Math.max(0, number(z.count)), target: Math.max(0, number(z.target)) }),
      smartSession: smart ? freeze({ ...smart }) : null,
      count, countRaw: Math.max(0, number(jd?.count ?? z.countRaw ?? z.count)), target,
      remaining: target > 0 ? Math.max(0, target - count) : null,
      progress: target > 0 ? Math.max(0, Math.min(1, count / target)) : null,
      journeyIndex: j.view ? index : null,
      journeyKind: j.view?.kind || 'single', journeyRunning: !!(js?.run && !js?.paused),
      journeyPaused: !!(js?.paused || js?.systemHold), journeyComplete: !!jd?.complete,
      presentationOnly: !!(j.view && !j.active),
      journey: freeze({ kind: j.view?.kind || null, active: !!j.active, selected: j.selected,
        total, index: j.view ? index : null, complete: !!jd?.complete, paused: !!js?.paused }),
      owner, provider: clean(np.id || flow.playback?.id || ''),
      phase, playbackState: phase.toLowerCase(), playing: phase === 'PLAYING', paused: phase === 'PAUSED',
      globalPauseBlocked: !['PLAYING','PREPARING'].includes(phase) && !!(registry.paused || window.AudioLife?.userPaused && !window.AudioLife?._terminalIntent),
      preparing: phase === 'PREPARING', audioSource, sourceOrigin, recordingOrigin, sourceMetadata,
      recordingSource: matchingFailure ? 'USER_RECORDING_FAILED' : audioSource === 'USER_RECORDING' ? 'USER_RECORDING' : null,
      sourceLabel: smartSourcePreparing ? '' : clean(observedSource.label || flow.source?.label || (phase === 'PLAYING' && state?.epoch === epoch ? state?.sourceLabel : '') || ''),
      sceneId: scene.activeSceneId || scene.sceneId || null,
      resolvedSceneId: scene.resolvedSceneId || null,
      backgroundState: scene.sceneLoad || scene.backgroundState || 'unknown',
      isForeground: document.visibilityState === 'visible',
      isTefekkur: !!document.body?.classList.contains('sukun-tefekkur-mode'),
      error: matchingFailure ? clean(matchingFailure.reason || matchingFailure.message || 'Kayıt açılamadı') :
        commandFailure || (transport.failed ? 'Ses başlatılamadı' : null),
      consistency: freeze({ dualJourney: !!(read(() => window.SukunBerhetiyyeSeyir.state().run, false) &&
        read(() => window.SukunEsma99Seyir.state().run, false)), audioIssues: freeze([...(truth.issues || [])]) })
    };
  }

  function refresh(reason = 'refresh') {
    if (collecting) return state;
    collecting = true;
    try {
      const next = derive(reason);
      const comparable = { ...next }; delete comparable.reason; delete comparable.revision;
      const sig = JSON.stringify(comparable);
      if (!state || sig !== signature) {
        signature = sig; state = freeze({ ...next, revision: ++revision });
        for (const fn of listeners) { try { fn(state); } catch (error) { logError('subscriber', error); } }
        window.dispatchEvent(new CustomEvent('sukun:sessionchange', { detail: state }));
      }
      return state;
    } finally { collecting = false; }
  }
  function schedule(reason = 'event') {
    lastReason = reason;
    if (refreshQueued) return;
    refreshQueued = true;
    queueMicrotask(() => { refreshQueued = false; refresh(lastReason); });
  }
  function snapshot() { return refresh('snapshot'); }
  function subscribe(fn, options = {}) {
    if (typeof fn !== 'function') return () => {};
    const initial = snapshot();
    listeners.add(fn);
    if (options.immediate !== false) { try { fn(initial); } catch (e) { logError('subscriber', e); } }
    return () => listeners.delete(fn);
  }

  function clearSmartResult() {
    const api=window.SukunSmartSessionR1082;
    if(!read(()=>api?.terminal?.()))return;
    read(()=>api.clearTerminal());
    read(()=>window.R170?.Player?.save?.());
  }

  function pendingSmartContinuation() {
    const player=window.R170?.Player;
    return read(()=>player?.hasPendingContinuation?.(),false)?player:null;
  }

  function route(action, before, reject = () => false, options = {}) {
    const j = journeys(), active = j.active, choice = active || (!before.smartSession?.terminal ? j.view : null);
    const pc = window.PlaybackController, registry = window.SukunAudioSessionRegistry;
    const direct = window.SukunR698Transport, pendingSmart=pendingSmartContinuation();
    // A current navigation receipt retains only its existing smart owner while
    // cleanup/source preparation temporarily makes the scheduler look idle.
    if (pendingSmart&&['next','previous','restart'].includes(action)) {
      if(action==='next')pendingSmart.next();
      else if(action==='previous')pendingSmart.prev();
      else pendingSmart.restartStep();
      return true;
    }
    if (action === 'stop') {
      if(pendingSmart)pendingSmart.stop(false);
      clearSmartResult();
      // Wheel and local Finish end only dhikr. Global dock Stop owns stopAll.
      if (direct?.stopDhikr) return direct.stopDhikr('r919-command');
      if (active?.api?.stop) return active.api.stop();
      const local = window.SukunDirectZikirTransportR698;
      return typeof local?.stop === 'function' ? local.stop() !== false : false;
    }
    if (action === 'pause') {
      if(pendingSmart){pendingSmart.pause({localDhikr:true});return true;}
      if (before.phase === 'IDLE' || before.phase === 'COMPLETED') return true;
      // Wheel/easy/local controls hold only their dhikr owner. Ambient and
      // frequency media keep their own scheduler and aggregate state.
      if (direct?.pauseDhikr) return direct.pauseDhikr('r919-command');
      read(() => window.SukunJourneyAudioMachine?.intent?.('pause', 'local:r919-command'));
      if (active?.api.pause) return active.api.pause();
      return window.SukunDirectZikirTransportR698?.pause?.() ?? false;
    }
    if (action === 'restart-journey') {
      if (!choice || !['28','99'].includes(options.journeyKind) || choice.kind !== options.journeyKind || before.journeyKind !== choice.kind || before.smartSession) return reject('selection-unavailable');
      if (choice.kind === '28' && !read(() => window.SukunSecretPolicy?.unlocked(), false)) return reject('locked');
      if (window.SukunVoiceSettings?.checkReady?.() === false || before.recordingSource === 'USER_RECORDING_FAILED') return reject('voice-not-ready');
      // A deliberate restart retires the old capture instead of briefly
      // resuming the old journey before restarting its first name.
      if (read(() => registry?.aggregateSnapshot()?.paused, false) || window.AudioLife?.userPaused && !window.AudioLife?._terminalIntent) {
        if (registry?.releasePauseGate?.('r919-restart-journey') !== true) return reject('resume-unavailable');
      }
      return choice.api.restartAll?.() ?? reject('selection-unavailable');
    }
    if (action === 'play' || action === 'start' || action === 'resume') {
      if (window.SukunVoiceSettings?.checkReady?.() === false) return reject('voice-not-ready');
      if (before.playing || before.preparing) return true;
      if (before.recordingSource === 'USER_RECORDING_FAILED') return reject('recording-unavailable');
      if (choice?.kind === '28' && !before.smartSession?.terminal && !read(() => window.SukunSecretPolicy?.unlocked(), false)) return reject('locked');
      // Explicit Play from either surface shares the existing transport owner.
      // Captured providers resume through the registry exactly once; passive
      // lifecycle recovery still respects native pause/terminal guards.
      if ((before.presentationOnly || pendingSmart || before.smartSession?.terminal) &&
          (read(() => registry?.aggregateSnapshot()?.paused, false) || window.AudioLife?.userPaused && !window.AudioLife?._terminalIntent)) {
        const resumed = direct?.resumeGlobalPause?.('r919-command');
        if (!resumed?.accepted) return reject('resume-unavailable');
        if (resumed.resumedDhikr) return resumed.work || true;
      }
      // The completed wheel still represents the queue. Its Start replays
      // that owner; it must not start the last item with an old direct target.
      if(pendingSmart||before.smartSession?.terminal)return pc?.play?.('smart-session') ?? false;
      clearSmartResult();
      if (direct?.resumeDhikr && !before.presentationOnly) return direct.resumeDhikr('r919-command');
      read(() => window.SukunJourneyAudioMachine?.intent?.('play', 'local:r919-command'));
      if (choice) {
        if (choice.kind === '28' && !read(() => window.SukunSecretPolicy?.unlocked(), false)) return reject('locked');
        return choice.state.paused ? choice.api.resume({ system: false, reason: 'r919-command' }) : choice.api.play();
      }
      if (direct?.playPause && read(() => !!ZIKIR[before.activeMode]?.items, false)) return direct.playPause('r919-command');
      return pc?.play?.(before.provider || undefined);
    }
    if (action === 'retry') {
      const failed = read(() => window.SukunRecordingFailure?.get());
      if (!failed || failed.cat !== before.activeMode || Number(failed.index) !== before.activeIndex) return reject('recording-unavailable');
      window.SukunRecordingFailure?.clearForRetry?.();
      // Clearing the held error is not playback. Exactly one existing owner resumes.
      return route('resume', { ...before, recordingSource: null, phase: 'PAUSED', paused: true }, reject);
    }
    if(action==='restart'&&before.smartSession?.terminal)return route('play',before,reject);
    if (choice) {
      if (choice.kind === '28' && !read(() => window.SukunSecretPolicy?.unlocked(), false)) return reject('locked');
      if (action === 'next') return choice.api.next();
      if (action === 'previous') return choice.api.previous();
      if (action === 'restart') return choice.api.jumpTo(Math.max(0, number(choice.state.i)));
    }
    // A globally paused single lives in MINI's mix capture after autoStop.
    // Its wheel still navigates names even if Now Playing now says "audio".
    // Active smart sessions and journeys keep their own navigation authority.
    const capturedSingle = !choice && before.journeyKind === 'single' &&
      !read(() => window.currentZikirState?.snapshot?.()?.session?.active, false) &&
      read(() => typeof MINI === 'object' && MINI?.wasAuto === true, false);
    if (capturedSingle) {
      const native = window.__SUKUN_FLOW_NAV_OPS__;
      if (action === 'next') return native?.navigateDirect?.(1);
      if (action === 'previous') return native?.navigateDirect?.(-1);
      if (action === 'restart') return native?.restartDirect?.();
    }
    /* r1359: Sûre okunurken önceki/sonraki onay ister; vazgeçilirse okuma sürer. */
    if (['next', 'previous'].includes(action) && before.activeMode === 'sure' && before.playing && !choice) {
      const ad = read(() => ZIKIR.sure.items[before.activeIndex].tr, 'Sûre');
      let onay = true; try { onay = window.confirm(ad + ' okunuyor. Geçilsin mi?'); } catch (_) {}
      if (!onay) return false;
    }
    const nav = window.SukunFlowNavigation;
    if(['next','previous','restart'].includes(action))clearSmartResult();
    // Local single-name controls retain the existing flow navigation effects,
    // but do not borrow idle/unrelated-audio context at a zero repeat count.
    // The flow boundary independently validates this narrowly scoped override.
    const localNameNavigation = !choice && before.journeyKind === 'single' &&
      ['next', 'previous'].includes(action) && ['esma', 'berhet'].includes(before.activeMode) &&
      !read(() => window.currentZikirState?.snapshot?.()?.session?.active, false) &&
      !read(() => { const nefs = window.currentZikirState?.snapshot?.()?.nefs; return nefs?.active && nefs.linked; }, false);
    const navigationOptions = localNameNavigation ? { surface: 'r919', contextOverride: 'zikir' } : { surface: 'r919' };
    if (action === 'next') return nav?.nextContext?.(navigationOptions);
    if (action === 'previous') return nav?.previousContext?.(navigationOptions);
    if (action === 'restart') return nav?.restartContext?.({ surface: 'r919' });
    return false;
  }

  async function select(options, token, commandId, reject = () => false) {
    const mode = clean(options.mode), kind = clean(options.journeyKind || 'single');
    if (!read(() => !!ZIKIR[mode]?.items, false) || !['single', '99', '28'].includes(kind)) return reject('selection-unavailable');
    if (mode === 'berhet' && !read(() => window.SukunSecretPolicy?.unlocked(), false)) return reject('locked');
    if (kind === '28' && mode !== 'berhet' || kind === '99' && mode !== 'esma') return reject('selection-unavailable');
    const index = options.index == null ? null : Number(options.index), max = read(() => ZIKIR[mode].items.length, 0);
    if (index != null && (!Number.isInteger(index) || index < 0 || index >= max)) return reject('selection-unavailable');
    const category = document.querySelector('#zCats [data-c="' + mode + '"]');
    if (!category) return reject('selection-unavailable');
    // Cancel the native owner's queued Start as well as this boundary's token.
    // A selected name must not inherit the preceding owner's delayed start.
    read(() => window.SukunOpening?.cancel?.());
    read(() => window.SukunR698Transport?.cancelPending?.('r919-selection'));
    const pendingSmart=pendingSmartContinuation();if(pendingSmart)pendingSmart.stop(false);
    const current = snapshot(), oldJourney = journeys().active;
    if (current.playing || current.preparing || current.paused || oldJourney) {
      // A paused old journey remains an active owner in the legacy engines.
      // Retire just that foreground owner; stop() saves i/rep without resetting.
      let retired;
      if (oldJourney) retired = oldJourney.api.stop();
      else if (read(() => !!ZIKIR[current.activeMode]?.items, false))
        retired = window.SukunDirectZikirTransportR698?.stop?.();
      else retired = window.PlaybackController?.stop?.(current.provider || undefined);
      if (retired && typeof retired.then === 'function') {
        retired = await retired;
        if (token !== epoch || commandId !== requestId) return reject('superseded-command');
      }
      if (retired === false) return reject('stop-not-complete');
      if (token !== epoch || commandId !== requestId) return reject('superseded-command');
      if (oldJourney) read(() => window.SukunAudioSessionRegistry?.retireJourneyPauseGate?.(oldJourney.kind,'r1073-selection'));
      // Retire only the old single capture; independently paused layers
      // keep their global Resume path. Selection never fabricates Play.
      read(() => window.SukunAudioSessionRegistry?.retireSinglePauseGate?.('r919-selection'));
    }
    // Native handlers are selection authority. No independent Z/count writes.
    clearSmartResult();
    // r1350: Liste tıklaması bu seçimin parçasıdır; listenin seyir dalı yeniden komut başlatmasın.
    window.__r919Selecting = true;
    try {
    category.click();
    const journeyApi = kind === '28' ? window.SukunBerhetiyyeSeyir : kind === '99' ? window.SukunEsma99Seyir : null;
    const displayIndex = index ?? (journeyApi ? number(read(() => journeyApi.display()?.index), 0) : null);
    if (displayIndex != null) {
      const item = document.querySelector('#zList [data-i="' + displayIndex + '"]');
      if (!item) return reject('selection-unavailable');
      item.click();
      // Merely opening a saved journey must not erase its stored repeat count.
      if (index != null && journeyApi?.jumpTo?.(index) === false) return reject('selection-unavailable');
    }
    } finally { window.__r919Selecting = false; }
    if (window.SukunJourneyController?.select?.(kind) === false) return reject('selection-unavailable');
    read(() => window.currentZikirState?.refresh?.('r919-select', true));
    read(() => window.currentFlowState?.refresh?.('r919-select', true));
    schedule('selection'); return true;
  }

  function command(action, options = {}) {
    action = clean(action).toLowerCase();
    if (!['start', 'play', 'pause', 'resume', 'stop', 'next', 'previous', 'restart', 'restart-journey', 'retry', 'select', 'adjust', 'set-count', 'set-remaining'].includes(action))
      return Promise.resolve({ accepted: false, reason: 'unsupported-action', snapshot: snapshot() });
    if(typeof options.isCurrent==='function'&&!read(options.isCurrent,false))return Promise.resolve({accepted:false,reason:'cancelled-edit',snapshot:snapshot()});
    const before = snapshot();
    if (options.epoch != null && Number(options.epoch) !== epoch) {
      settleCommandDiagnostic(beginCommandDiagnostic(action,requestId,epoch),false,true,'stale-session');
      return Promise.resolve({ accepted: false, stale: true, reason: 'stale-session', epoch, requestId, snapshot: before });
    }
    const wheelAdjustment=action==='adjust'&&(options.expected||typeof options.onCommit==='function');
    if((action==='set-count'||action==='set-remaining'||wheelAdjustment)&&window.SukunTabOwner&&!window.SukunTabOwner.owns()){
      // Fence the selected count across lease acquisition. A voiced +1 can prime audio.
      const expected=options.expected||before,editEpoch=epoch;
      const current=()=>{const s=snapshot();return epoch===editEpoch&&!document.hidden&&(typeof options.isCurrent!=='function'||read(options.isCurrent,false))&&['activeMode','activeIndex','journeyKind','count','target','phase'].every(k=>s[k]===expected[k]);};
      const prime=!!(wheelAdjustment&&options.delta===1&&window.SukunManualVoice?.enabled?.());
      return Promise.resolve(window.SukunTabOwner.run('manual',()=>command(action,{...options,expected,epoch:editEpoch}),{prime,releaseAfter:true,isCurrent:current})).then(result=>result&&typeof result==='object'?result:freeze({accepted:false,reason:'owner-unavailable',epoch,requestId,snapshot:snapshot()}));
    }
    if(action==='adjust'||action==='set-count'||action==='set-remaining'){
      // A correction cannot supersede a queued Start or manufacture a new audio epoch.
      const diagnostic = beginCommandDiagnostic(action,requestId,epoch);
      let value;
      try {
        const current=snapshot();
        const expected=options.expected;
        const same=!expected||['activeMode','activeIndex','journeyKind','count','target','phase'].every(key=>expected[key]===current[key]);
        value=same&&(action==='set-remaining'?window.SukunCountCorrection?.setRemaining?.(options.value):action==='set-count'?window.SukunCountCorrection?.set?.(options.value):window.SukunCountCorrection?.adjust?.(options.delta,typeof options.onCommit==='function'?()=>options.onCommit(refresh('manual-credit')):undefined));
      }
      catch (error) { settleCommandDiagnostic(diagnostic,false,false,'command-error'); throw error; }
      if((action==='set-count'||action==='set-remaining')&&value===true){
        // Cancel a pending boot restore, then persist through the native memory owner.
        window.dispatchEvent(new CustomEvent('sukun:sessioncommand',{detail:freeze({action,requestId,epoch})}));
        read(()=>window.SukunSessionMemory?.save?.());
        read(()=>window.SukunProgressJournal?.commit?.('manual-correction'));
      }
      settleCommandDiagnostic(diagnostic,value===true,false);
      return Promise.resolve(freeze({accepted:value===true,epoch,requestId,snapshot:refresh('manual-correction')}));
    }
    const isStart = ['start', 'play', 'resume', 'retry', 'restart-journey'].includes(action);
    if (isStart && action !== 'restart-journey' && pendingStart?.epoch === epoch) {
      // A Pause/Stop from the other surface can supersede this request
      // without passing through the session command boundary.
      const held = read(() => window.SukunAudioSessionRegistry?.aggregateSnapshot()?.paused, false) || window.AudioLife?.userPaused || window.AudioLife?._terminalIntent;
      const nativeEpoch = read(() => window.SukunR698Transport?.snapshot()?.intentEpoch, null);
      if (!held && pendingStart.nativeEpoch === nativeEpoch) return pendingStart.promise;
      pendingStart = null;
    }
    // Pause supersedes a queued Start. An immediate Resume must get a fresh
    // request, while both requests still wait for the native stop barrier.
    if (action === 'pause' && pendingStart) {
      pendingStart = null;
      read(() => window.SukunR698Transport?.cancelPending?.('r973-pause-pending-start'));
    }
    if (action === 'stop' || action === 'next' || action === 'previous' || action === 'restart' || action === 'restart-journey' || action === 'select') {
      epoch++; pendingStart = null; completion = null;
    }
    const id = ++requestId, token = epoch;
    const diagnostic = beginCommandDiagnostic(action,id,token);
    const reject = reason => {
      diagnostic.reason = reason;
      return false;
    };
    commandFailure = null;
    commands.push({ at: Date.now(), action, requestId: id, epoch: token });
    if (commands.length > 40) commands.shift();
    window.dispatchEvent(new CustomEvent('sukun:sessioncommand', { detail: freeze({ action, requestId: id, epoch: token }) }));
    // Invoke within the user's gesture, before Promise scheduling (audio unlock).
    let result, waitingStop = false;
    try {
      waitingStop = isStart && !!journeys().view && !!read(() => window.SukunR698Transport?.snapshot()?.pendingStop, false);
      if (waitingStop) {
        // The native Stop owns its asynchronous cleanup. Starting a new journey
        // before this barrier settles lets old cleanup terminate the new voice.
        const globallyHeld = read(() => window.SukunAudioSessionRegistry?.aggregateSnapshot()?.paused, false) || window.AudioLife?.userPaused && !window.AudioLife?._terminalIntent;
        if (globallyHeld && !window.SukunR698Transport?.resumeGlobalPause?.('r919-pending-start')?.accepted) result = reject('resume-unavailable');
        else {
          read(() => window.SukunDirectZikirTransportR698?.primeGesture?.());
          read(() => window.AudioLife?.markUserPlay?.('local:r919-pending-start'));
          const barrier = window.SukunR698Transport?.whenStopped?.();
          const nativeEpoch = read(() => window.SukunR698Transport?.snapshot()?.intentEpoch, null);
          result = barrier ? Promise.resolve(barrier).then(ok => {
            if (token !== epoch || id !== requestId || nativeEpoch !== read(() => window.SukunR698Transport?.snapshot()?.intentEpoch, null)) return reject('superseded-command');
            if (ok === false) return reject('stop-not-complete');
            if (read(() => window.SukunAudioSessionRegistry?.aggregateSnapshot()?.paused, false) || window.AudioLife?.userPaused) return reject('superseded-command');
            if (window.AudioLife?._terminalIntent) return reject('superseded-command');
            return route(action, before, reject, options);
          }) : reject('stop-wait-unavailable');
        }
      } else result = action === 'select' ? select(options, token, id, reject) : route(action, before, reject, options);
    }
    catch (error) { result = Promise.reject(error); }
    const promise = Promise.resolve(result).then(value => {
      const after = refresh('command:' + action);
      // Successful selection/navigation may itself advance the selection epoch.
      // Request ordering, rather than that expected change, defines staleness.
      settleCommandDiagnostic(diagnostic,value !== false && value !== undefined,id !== requestId || diagnostic.reason === 'superseded-command',diagnostic.reason);
      return freeze({ accepted: value !== false && value !== undefined, stale: id !== requestId,
        requestId: id, epoch: token, snapshot: after });
    }, error => {
      logError('command:' + action, error);
      settleCommandDiagnostic(diagnostic,false,id !== requestId || token !== epoch,'command-error');
      if (token === epoch) commandFailure = clean(error?.message || 'İşlem tamamlanamadı');
      return freeze({ accepted: false, stale: token !== epoch, requestId: id, epoch: token, snapshot: refresh('command-error') });
    }).finally(() => { if (pendingStart?.id === id) { pendingStart = null; schedule('command-settled'); } });
    if (isStart) pendingStart = { id, epoch: token, promise, waitingStop, nativeEpoch:read(() => window.SukunR698Transport?.snapshot()?.intentEpoch, null) };
    schedule('command-pending');
    return promise;
  }

  function logError(kind, error) {
    errors.push({ at: Date.now(), kind, message: clean(error?.message || error).slice(0, 300) });
    if (errors.length > 50) errors.shift();
  }
  async function health() {
    if (window.SukunHealthR940) return window.SukunHealthR940.read();
    const s = snapshot(), controller = navigator.serviceWorker?.controller;
    let registration = null, cacheNames = null;
    try { registration = await navigator.serviceWorker?.getRegistration(); } catch (_) {}
    try { cacheNames = await caches.keys(); } catch (_) {}
    const truth = read(() => window.SukunAudioTruth?.snapshot(), {});
    return {
      schema: 'sukun-health-r919', generatedAt: new Date().toISOString(), session: s,
      measured: {
        build: s.build, serviceWorker: controller ? 'CONTROLLED' : registration?.active ? 'ACTIVE_UNCONTROLLED' : 'NOT_CONTROLLED',
        workerScript: controller?.scriptURL?.split('/').pop() || null,
        cacheNames, cacheReadStatus: cacheNames ? 'READ' : 'UNAVAILABLE',
        audioEngine: window.PlaybackController ? 'API_PRESENT' : 'UNAVAILABLE',
        audible: truth.tangible === true ? 'PHYSICAL_ACTIVITY_OBSERVED' : 'NOT_CONFIRMED',
        wakeLock: 'NOT_MEASURED', droppedAudio: null,
        missingAssetsObservedSinceMonitorStart: [...missingAssets],
        jsErrorsObservedSinceMonitorStart: errors.length,
        assetsFullAudit: 'NOT_RUN', backgroundHardwareTest: 'NOT_RUN'
      },
      errors: errors.map(x => ({ ...x })), commands: commands.map(x => ({ ...x })),
      scene: read(() => window.SukunSceneEngine?.snapshot(), read(() => window.SukunR918Visual?.snapshot(), null))
    };
  }
  async function exportHealth() {
    if (window.SukunHealthR940) return window.SukunHealthR940.exportReport();
    const report = await health();
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = 'sukun-health-' + (report.session.build || 'r919') + '-' + Date.now() + '.json';
    a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); return report;
  }
  function mountHealth() {
    if (new URLSearchParams(location.search).get('diag') !== '1' || document.getElementById('r919Health')) return;
    const box = document.createElement('details'); box.id = 'r919Health';
    box.innerHTML = '<summary>SÜKÛN Health · Tanılama</summary><pre aria-live="polite">Ölçümler bekleniyor.</pre><button type="button" data-health="refresh">Yenile</button><button type="button" data-health="export">Tanılama Raporunu Dışa Aktar</button>';
    box.addEventListener('click', async event => {
      const action = event.target.closest('[data-health]')?.dataset.health;
      if (!action) return;
      const report = action === 'export' ? await exportHealth() : await health();
      box.querySelector('pre').textContent = JSON.stringify(report, null, 2);
    });
    document.body.append(box);
  }
  window.SukunVoiceCycle = freeze({version:'r949',snapshot:()=>voiceCycle});
  window.SukunSessionState = freeze({ version: 'r919', snapshot, peek: () => state, refresh, subscribe, command, health, exportHealth,
    commandDiagnostics: () => latestCommandDiagnostic,
    token: () => freeze({ sessionId: snapshot().sessionId, epoch }), isCurrent: token => token?.epoch === snapshot().epoch });
  if (!window.SessionState) window.SessionState = window.SukunSessionState;
  const events = ['sukun:backgroundownerchange', 'sukun:currentzikirchange', 'sukun:currentflowchange', 'sukun:nowplayingchange', 'sukun:playbackchange',
    'sukun:audioaggregatechange', 'sukun:audiotruthchange', 'sukun:voicesource', 'sukun:voicesettingschange', 'sukun:foregroundqueuechange',
    'sukun:journey-advance', 'sukun:sessiondraftchange', 'sukun:tefekkurchange', 'sukun:recordingerror', 'sukun:recordingretry',
    'sukun:scenechange', 'sukun:scenestate', 'sukun:recordingrecovered', 'sukun:tabchange', 'sukun:zikirtransportgate', 'sukun:languagechange'];
  events.forEach(event => window.addEventListener(event, () => schedule(event), { passive: true }));
  // The practice renderer uses peek(). Publish the access boundary immediately
  // rather than letting it paint an old private journey for another frame.
  ['sukun:secretaccesschange', 'sukun:secretpolicyready'].forEach(event =>
    window.addEventListener(event, () => refresh(event), { passive: true }));
  // renderZikir also emits selection changes during startup/hydration. Only
  // a commit nested in an actively dispatching trusted input is a new native
  // user intent. eventPhase returns to zero after that dispatch; no elapsed
  // time window can accidentally classify a later hydration as a user choice.
  let nativeSelectionIntent=null;
  for(const type of ['click','change'])document.addEventListener(type,event=>{
    if(event.isTrusted)nativeSelectionIntent=event;
  },{capture:true,passive:true});
  window.addEventListener('sukun:zikirselectionchange',()=>{
    const userCommit=nativeSelectionIntent?.isTrusted&&nativeSelectionIntent.eventPhase>0;
    if(userCommit&&!read(()=>window.R170?.Player?.playing||window.R170?.Player?.paused,false))clearSmartResult();
    schedule('selection-intent');
  },{passive:true});
  window.addEventListener('sukun:zikirtransportgate',()=>{
    if(read(()=>Z.auto||window.SukunDirectZikirTransportR698?.state?.()?.auto,false))clearSmartResult();
  },{passive:true});

  window.addEventListener('sukun:journey-complete', () => { completion = { identity }; schedule('complete'); }, { passive: true });
  document.addEventListener('visibilitychange', () => schedule('visibility'), { passive: true });
  window.addEventListener('pageshow', () => schedule('pageshow'), { passive: true });
  window.addEventListener('error', event => {
    if (event.target !== window && event.target?.tagName) {
      const path = event.target.getAttribute?.('src') || event.target.getAttribute?.('href');
      if (path && !path.startsWith('blob:') && !path.startsWith('data:')) missingAssets.add(path.split('?')[0]);
    } else logError('javascript', event.error || event.message);
  }, true);
  window.addEventListener('unhandledrejection', event => logError('promise', event.reason));
  read(() => window.SukunLifecycleHub?.onBodyClass?.(() => schedule('body-class'), { immediate: false }));
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountHealth, { once: true }); else mountHealth();
  refresh('boot');
})();
