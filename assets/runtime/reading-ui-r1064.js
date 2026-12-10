/* r1064: the source catalogue is a view, not a second dhikr counter or recording store. */
(function(w){
 'use strict';
 const $=id=>document.getElementById(id),copy=(tr,en)=>w.I18N?.lang==='en'?en:tr;
 const safe=(f,fallback=null)=>{try{return f()}catch{return fallback}};
 const catalog=()=>w.SukunReadingCatalogR1064||w.SukunReadingSourcesR1064;
 const settings=()=>w.SukunVoiceSettings,audio=()=>w.SukunReadingAudioR1064;
 const text=(node,value)=>{if(node&&node.textContent!==String(value??''))node.textContent=String(value??'')};
 const attr=(node,key,value)=>{if(node&&node.getAttribute(key)!==String(value))node.setAttribute(key,String(value))};
 const val=(node,value)=>{if(node&&document.activeElement!==node&&node.value!==String(value))node.value=String(value)};
 let host=null,yasin=null,selected='reading:ayetelkursi',catalogSignature='',verseSignature='',scheduled=0,subscribed=null,notice='',lastLanguage='',requestSequence=0,verseSelectionSequence=0;
 let readerDialog=null,readerHome=null,readerOpener=null,readerWasOpen=false,meaningWasOpen=false;
 const contemplating=()=>document.body.classList.contains('sukun-tefekkur-mode');
 const L={
  title:['Özgün metin, okunuş ve anlam','Original text, transliteration and meaning'],
  choose:['İçerik','Reading'],content:['Dinlenecek içerik','Content to listen to'],source:['Ses kaynağı','Audio source'],
  legacy:['Önceki davranışı koru','Keep previous behavior'],arabic:['Özgün Arapça','Original Arabic'],meaning:['Türkçe anlam','Turkish meaning'],
  auto:['Otomatik · Arapça → jenerik → kendi kayıt','Automatic · Arabic → generic → personal'],arabicTTS:['Arapça cihaz sesi (TTS)','Arabic device voice (TTS)'],turkishTTS:['Türkçe cihaz sesi (TTS)','Turkish device voice (TTS)'],personal:['Yalnız kendi kaydım','My recording only'],generic:['Yalnız jenerik kayıt','Generic recording only'],
  autoListen:['Otomatik dinle','Listen automatically'],arabicListen:['Arapça dinle','Listen in Arabic'],meaningListen:['Türkçe anlamı dinle','Listen to Turkish meaning'],latin:['Latin harfli okunuş','Latin transliteration'],showMeaning:['Türkçe anlamı göster','Show Turkish meaning'],sources:['Kaynaklar ve eşleşme durumu','Sources and matching status'],
  pause:['❚❚ Duraklat','❚❚ Pause'],resume:['▶ Devam ettir','▶ Resume'],stop:['■ Durdur','■ Stop'],
  verified:['Özgün metin eşleşmesi doğrulandı.','The original text match is verified.'],partial:['Eşleşme kısmi. Eksik veya farklı nüsha, tam özgün metin olarak okunmaz.','The match is partial. Missing text or a different variant is not read as the full original.'],pending:['Özgün Arapça kaynak eşleştirmesi bekleniyor; mevcut metinler ve kayıtlar korunuyor.','Matching the original Arabic source is pending; existing texts and recordings are preserved.'],
  noArabic:['Bu içerik için doğrulanmış özgün Arapça metin yok.','No verified original Arabic text is available for this reading.'],noLatin:['Bu içerik için Latin harfli okunuş bulunmuyor.','No Latin transliteration is available for this reading.'],noMeaning:['Bu içerik için kaynaklandırılmış Türkçe anlam bulunmuyor.','No sourced Turkish meaning is available for this reading.'],
  help:['Otomatik dinle: varsa gömülü Arapça, yoksa jenerik, yoksa kendi kayıt. Eski kayıtlar yeniden sınıflandırılmaz. Arapça dinle ve Türkçe anlamı dinle, yalnız seçilen içerikle eşleşen sesi kullanır. Arapça cihaz sesi ayrı ve isteğe bağlıdır.','Listen automatically: bundled Arabic first, then generic, then your recording. Existing recordings are not reclassified. Listen in Arabic and Listen to Turkish meaning use only audio matching that content. Arabic device speech is a separate optional choice.'],
  tts:['Gömülü kıraat kendi özgün sesiyle, kayıt efektleri uygulanmadan çalar. Cihaz sesi tecvidli kıraat kaydı değildir. Erkek Arapça sesin bulunması cihazın sunduğu seslere bağlıdır; cinsiyeti bilinmeyen sesler erkek diye etiketlenmez. Sesleri Zikir ses ayarlarında seçebilirsin.','Bundled recitations play their original audio without recording effects. Device speech is not a tajwid recitation recording. A male Arabic voice is available only if the device provides one; voices of unknown gender are not labelled male. Choose voices in the dhikr voice settings.'],
  meaningRecord:['Bu bölümdeki mevcut kişisel Delâil kayıtları Türkçe anlam kaydıdır; Arapça özgün seçiminde kullanılmaz.','Existing personal Delail recordings in this section contain the Turkish meaning; they are not used for the Arabic original.'],
  unknownRecord:['Dili veya içeriği belirlenmemiş eski kayıt yeniden sınıflandırılmaz; yalnız kaynak ve içerikle eşleşen kayıt kullanılır.','An old recording with unknown language or content is not reclassified; only a recording matching the source and content is used.'],
  yasinTitle:['Yâsîn sûresi · 83 âyet','Surah Ya Sin · 83 verses'],verse:['Âyet seçimi','Verse selection'],allMeaning:['Türkçe meali göster','Show Turkish translation'],
  currentVerse:['Âyet','Verse'],goCurrentVerse:['Okunan âyete git','Go to the current verse'],trackingReady:['Dinlenen âyet burada işaretlenir.','The verse being played is highlighted here.'],trackingUnavailable:['Dinlenen bölüm için âyet eşleşmesi yok.','No verse match is available for the part being played.'],trackingBasmala:['Besmele okunuyor','Reading the basmala'],
  previous:['Önceki âyet','Previous verse'],next:['Sonraki âyet','Next verse'],repeat:['Bu âyeti tekrar dinle','Repeat this verse'],yasinOpen:['Yâsîn metnini aç','Open the Ya Sin text'],
  complete:['Âyet seçimi metindeki ilgili âyeti açar. Gömülü Arapça kayıt tam sûre olarak baştan çalar. Arapça cihaz sesi veya Türkçe anlam okuması seçili âyetten başlayabilir.','Verse selection opens that verse in the text. Bundled Arabic audio plays the complete surah from the beginning. Arabic device speech or Turkish meaning can start at the selected verse.'],
  unavailable:['Okuyucu hazırlanamadı. Yeniden dene.','The reader could not be prepared. Please retry.'],ready:['Hazır','Ready'],preparing:['Ses hazırlanıyor','Preparing audio'],playing:['Okunuyor','Playing'],paused:['Duraklatıldı','Paused'],finished:['Okuma bitti','Reading finished'],
  originalGroup:['Dua ve sûreler','Prayers and surahs'],delailGroup:['Delâilü’l-Hayrât','Dalail al-Khayrat'],salavatGroup:['Salavât-ı Şerifeler','Salawat'],istigfarGroup:['İstiğfar ve arınma','Istighfar and purification'],esmaGroup:['Esmâü’l-Hüsnâ','Beautiful names'],tevhidGroup:['Tevhid','Tawhid'],otherGroup:['Diğer zikirler','Other dhikr'],
  open:['Özgün metni ve anlamı incele','View the original text and meaning'],current:['Aktif zikrin özgün metni ve anlamı','Original text and meaning of the active dhikr'],basmala:['Besmele','Basmala'],listeningChoices:['Dinleme seçimleri','Listening choices'],meaningSource:['Türkçe anlam kaynağı','Turkish meaning source'],meaningPending:['Mevcut anlam metni korunuyor. Çevirmen veya baskı bilgisi henüz doğrulanmadı; bu okuyucuda anlam dinleme kapalı.','The existing meaning text is preserved. Its translator or edition has not yet been verified; meaning playback is unavailable in this reader.']
 };
 const label=key=>copy(...(L[key]||[key,key]));
 L.close=['Kapat','Close'];
 const reasons={
  'arabic-voice-unavailable':['Arapça cihaz sesi bulunamadı. Sesleri yenile veya uygun kaydı seç.','No Arabic device voice was found. Refresh voices or choose a matching recording.'],
  'turkish-voice-unavailable':['Türkçe cihaz sesi bulunamadı. Sesleri yenile veya uygun kaydı seç.','No Turkish device voice was found. Refresh voices or choose a matching recording.'],
  'arabic-text-unavailable':L.noArabic,'arabic-text-unverified':L.noArabic,'meaning-text-unavailable':L.noMeaning,'meaning-unavailable':L.noMeaning,
  'personal-recording-unavailable':['Seçilen içerikle eşleşen kişisel kayıt bulunamadı. Başka ses kaynağı seç.','No personal recording matches the selected content. Choose another audio source.'],
  'generic-recording-unavailable':['Seçilen içerikle eşleşen jenerik kayıt bulunamadı. Başka ses kaynağı seç.','No generic recording matches the selected content. Choose another audio source.'],
  'source-language-mismatch':['Bu ses kaynağı seçilen içerikle aynı dilde değil. Uygun cihaz sesi veya kayıt seç.','This audio source does not match the selected content language. Choose a suitable device voice or recording.'],
  'recording-content-mismatch':['Bu kayıt seçilen özgün metne veya anlama ait değil; kullanılmadı.','This recording does not contain the selected original text or meaning and was not used.'],
  'recording-playback-failed':['Ses kaydı oynatılamadı. Dinleme düğmesine tekrar dokun.','The recording could not play. Tap Listen again.'],
  'recording-content-unknown':['Kaydın özgün metne mi anlama mı ait olduğu belirsiz; bu açık seçimde kullanılmadı.','It is unknown whether this recording contains the original text or meaning; it was not used for this explicit choice.']
 };
 reasons['arabic-audio-unavailable']=['Gömülü Arapça kayıt bulunamadı. Otomatik dinle ile mevcut kayıtlarını veya isteğe bağlı Arapça cihaz sesini seç.','No bundled Arabic recording is available. Use Listen automatically for existing recordings, or choose the optional Arabic device voice.'];
 reasons['bundled-seek-unavailable']=['Gömülü kıraat tam sûre kaydıdır. Âyet seçerek dinlemek için Arapça cihaz sesi seç.','Bundled recitation is a complete surah recording. Choose Arabic device speech to listen by verse.'];
 reasons['text-unavailable']=['Bu içerik için uygun okuma metni bulunamadı.','No suitable reading text is available for this content.'];
 function message(reason){if(reason==='recording-required'){const source=settings()?.getMode?.();return source==='personal'?copy(...reasons['personal-recording-unavailable']):source==='generic'?copy(...reasons['generic-recording-unavailable']):copy('Seçilen içerikle eşleşen ses kaydı kullanılamıyor. Başka kaynak seç.','No usable recording matches the selected content. Choose another source.')}return reasons[reason]?copy(...reasons[reason]):label('unavailable')}
 function item(id=selected){return safe(()=>catalog()?.get?.(id))}
 function arabicOf(record){return String(record?.verifiedArabic??record?.arabic??'').trim()}
 function meaningOf(record){return String(record?.meaning??'').trim()}
 function canArabic(record){return record?.status==='verified'&&!!arabicOf(record)}
 function canMeaning(record){return !!meaningOf(record)&&['verified','verified-source','provided'].includes(record?.meaningStatus)}
 function group(record){const id=record.id||'';return /delail:/.test(id)?'delailGroup':/salavat:/.test(id)?'salavatGroup':/^reading:/.test(id)?'originalGroup':/^zikir:esma:/.test(id)?'esmaGroup':/^zikir:(?:istigfar|arinma):/.test(id)?'istigfarGroup':/^zikir:(?:tevhid|tawhid):/.test(id)?'tevhidGroup':'otherGroup'}
 function records(){const list=safe(()=>catalog()?.list?.()||[],[]).filter(record=>record?.id&&(!/^zikir:berhet:/.test(record.id)||w.SukunSecretPolicy?.unlocked?.()));if(selected&&!list.some(record=>record.id===selected)&&(!/^zikir:berhet:/.test(selected)||w.SukunSecretPolicy?.unlocked?.())){const context=item(selected);if(context)list.push(context)}return list}
 function selectOptions(){
  const list=records(),signature=(w.I18N?.lang||'tr')+'|'+list.map(record=>record.id+':'+(record.titleEn||record.title||'')).join('|');
  if(signature===catalogSignature)return;catalogSignature=signature;
  const select=$('r1064ReadingSelect');if(!select)return;
  const groups=new Map();for(const record of list){const key=group(record);if(!groups.has(key)){const node=document.createElement('optgroup');node.label=label(key);groups.set(key,node)}const option=document.createElement('option');option.value=record.id;option.textContent=w.I18N?.lang==='en'?(record.titleEn||record.title||record.id):(record.title||record.id);groups.get(key).append(option)}
  select.replaceChildren(...groups.values());if(!list.some(record=>record.id===selected))selected=list.find(record=>record.id==='reading:ayetelkursi')?.id||list[0]?.id||'';val(select,selected);
 }
 function localize(){
  for(const node of document.querySelectorAll('[data-r1064-label]'))text(node,label(node.dataset.r1064Label));
  for(const select of [$('r1064ReadingContent'),$('r1064ReadingSource')])if(select)for(const option of select.options)text(option,label(option.dataset.r1064Label));
  attr($('r1064ReadingSelect'),'aria-label',label('choose'));attr($('r1064ReadingContent'),'aria-label',label('content'));attr($('r1064ReadingSource'),'aria-label',label('source'));attr($('r1064YasinVerse'),'aria-label',label('verse'));
 }
 function sources(record,node=$('r1064ReadingSourceList')){
  if(!node)return;node.replaceChildren();
  const bundle=w.SukunBundledArabicR1065?.descriptor?.(record);const provenance=[...(record?.provenance||[]),...(bundle?[{source:copy('Gömülü kıraat: ','Bundled recitation: ')+bundle.reciter,url:bundle.sourcePage,locator:bundle.chapterVerses,license:bundle.license,licenseUrl:bundle.licenseUrl}]:[])],sourceList=Array.isArray(provenance)?provenance:Object.values(provenance).filter(source=>source&&typeof source==='object');
  for(const source of sourceList){const row=document.createElement('p');const name=(w.I18N?.lang==='en'?(source.nameEn||source.sourceEn):'')||source.source||source.name||'';if(source.url&&/^https:\/\//i.test(source.url)){const link=document.createElement('a');link.href=source.url;link.target='_blank';link.rel='noopener noreferrer';link.textContent=name||source.url;row.append(link)}else row.textContent=name;const details=[(w.I18N?.lang==='en'?source.locatorEn:'')||source.locator,(w.I18N?.lang==='en'?source.licenseEn:'')||(typeof source.license==='string'?source.license:'')].filter(Boolean).join(' · ');if(details)row.append(document.createTextNode(' · '+details));if(source.licenseUrl&&/^https:\/\//i.test(source.licenseUrl)){const link=document.createElement('a');link.href=source.licenseUrl;link.target='_blank';link.rel='noopener noreferrer';link.textContent=copy('Kullanım koşulları','Usage terms');row.append(document.createTextNode(' · '),link)}const note=w.I18N?.lang==='en'?source.noteEn:source.noteTr;if(note)row.append(document.createTextNode(' · '+note));node.append(row)}
  const note=document.createElement('p');note.className='r1064-note';note.textContent=label(record?.status==='verified'?'verified':record?.status==='partial'?'partial':'pending');node.append(note);
  if(record?.recordingContent==='meaning'&&/delail:/.test(record.id)){const recording=document.createElement('p');recording.textContent=label('meaningRecord');node.append(recording)}else if(record?.recordingContent==='unknown'){const recording=document.createElement('p');recording.textContent=label('unknownRecord');node.append(recording)}
  for(const value of (w.I18N?.lang==='en'?record?.notesEn:record?.notes)||[]){const extra=document.createElement('p');extra.className='r1064-note';extra.textContent=value;node.append(extra)}
  if(record?.meaningSource?.name){const row=document.createElement('p'),source=record.meaningSource;row.append(document.createTextNode(label('meaningSource')+': '));const name=(w.I18N?.lang==='en'?source.nameEn:'')||source.name;if(source.url&&/^https:\/\//i.test(source.url)){const link=document.createElement('a');link.href=source.url;link.textContent=name;link.target='_blank';link.rel='noopener noreferrer';row.append(link)}else row.append(document.createTextNode(name));const license=(w.I18N?.lang==='en'?source.licenseEn:'')||source.license;if(license)row.append(document.createTextNode(' · '+license));if(source.licenseUrl&&/^https:\/\//i.test(source.licenseUrl)){const link=document.createElement('a');link.href=source.licenseUrl;link.textContent=copy('Kullanım koşulları','Usage terms');link.target='_blank';link.rel='noopener noreferrer';row.append(document.createTextNode(' · '),link)}const note=w.I18N?.lang==='en'?source.noteEn:source.noteTr;if(note)row.append(document.createTextNode(' · '+note));node.append(row)}
 }
 function render(){
  if(!host?.isConnected)return;selectOptions();localize();const record=item();
  text($('r1064ReadingName'),w.I18N?.lang==='en'?(record?.titleEn||record?.title||''):(record?.title||''));
  const ar=$('r1064ReadingArabic');text(ar,canArabic(record)?arabicOf(record):label('noArabic'));attr(ar,'lang',canArabic(record)?'ar':w.I18N?.lang==='en'?'en':'tr');attr(ar,'dir',canArabic(record)?'rtl':'ltr');ar?.classList.toggle('r1064-missing',!canArabic(record));
  text($('r1064ReadingLatin'),record?.latin||label('noLatin'));attr($('r1064ReadingLatin'),'lang',record?.latin?'tr':w.I18N?.lang==='en'?'en':'tr');const meaning=meaningOf(record);text($('r1064ReadingMeaning'),meaning||label('noMeaning'));attr($('r1064ReadingMeaning'),'lang',meaning?'tr':w.I18N?.lang==='en'?'en':'tr');text($('r1064ReadingMeaningStatus'),meaning&&!canMeaning(record)?label('meaningPending'):'');
  text($('r1064ReadingMatch'),label(record?.status==='verified'?'verified':record?.status==='partial'?'partial':'pending'));
  val($('r1064ReadingContent'),settings()?.getContent?.()||'legacy');val($('r1064ReadingSource'),settings()?.getMode?.()||'auto');val($('r1064ReadingSelect'),selected);
  if($('r1064ArabicListen'))$('r1064ArabicListen').disabled=!canArabic(record);if($('r1064MeaningListen'))$('r1064MeaningListen').disabled=!canMeaning(record);
  sources(record);renderTransport();renderYasin();renderExtraSurahs();legacyLabels();lastLanguage=w.I18N?.lang||'tr';
 }
 function renderTransport(){
  const state=safe(()=>audio()?.snapshot?.(),{})||{};const phase=String(state.phase||state.status||'').toLowerCase();
  val($('r1064ReadingContent'),settings()?.getContent?.()||'legacy');val($('r1064ReadingSource'),settings()?.getMode?.()||'auto');
  const paused=!!state.paused||phase==='paused',playing=!!state.playing||['playing','preparing'].includes(phase);
  for(const prefix of ['r1064Reading','r1064Yasin']){paintToggle($(prefix+'Pause'),$(prefix+'Resume'),playing||paused,paused);if($(prefix+'Resume'))$(prefix+'Resume').disabled=!paused;if($(prefix+'Stop'))$(prefix+'Stop').disabled=!playing&&!paused;}
  const error=notice||(phase==='error'?state.reason:'');let status=error?message(error):paused?label('paused'):phase==='preparing'?label('preparing'):playing?label('playing'):['finished','completed','ended'].includes(phase)?label('finished'):label('ready');if((playing||paused)&&state.title)status+=' · '+state.title;if(state.sourceKind==='bundled')status+=' · '+copy('Gömülü Arapça kıraat','Bundled Arabic recitation');
  text($('r1064ReadingStatus'),status);text($('r1064YasinStatus'),status);
  // r1068: the manual text/start selection belongs to the user. Playback paints
  // its own current-verse frame without rewriting a native picker's value.
  renderYasinFollow(state);renderExtraSurahs();
 }
 function yasinFollow(state){
  const phase=String(state.phase||state.status||'').toLowerCase(),active=state.id==='reading:yasin'&&['playing','paused'].includes(phase);
  const synced=active&&((state.sourceKind==='tts'&&state.verseSync==='tts')||(state.sourceKind==='bundled'&&state.verseSync==='timestamp'));
  const verse=synced&&Number.isInteger(state.verse)&&state.verse>=1&&state.verse<=83?state.verse:0;
  return{phase,active,synced,verse,basmala:synced&&state.sourceKind==='tts'&&state.verse===0};
 }
 function renderYasinFollow(state=safe(()=>audio()?.snapshot?.(),{})||{}){
  if(!yasin?.isConnected)return;const follow=yasinFollow(state),row=follow.verse?$('r1064YasinVerse'+follow.verse):null,basmala=follow.basmala?$('r1064YasinBasmala'):null,target=row||basmala;
  // Paint only. Audio progress never opens a disclosure, moves focus or scrolls.
  for(const node of yasin.querySelectorAll('.r1067-current-verse'))if(node!==target){node.classList.remove('r1067-current-verse','r1067-current-paused');node.removeAttribute('aria-current');}
  if(target){target.classList.add('r1067-current-verse');target.classList.toggle('r1067-current-paused',follow.phase==='paused');attr(target,'aria-current','step');}
  let status=row?label('currentVerse')+' '+follow.verse+' / 83':basmala?label('trackingBasmala'):follow.active&&!follow.synced?label(state.sourceKind==='tts'?'preparing':'trackingUnavailable'):label('trackingReady');
  if(target&&follow.phase==='paused')status+=' · '+label('paused');text($('r1067YasinTrackingStatus'),status);
  if($('r1067YasinCurrentVerse'))$('r1067YasinCurrentVerse').disabled=!row;
 }
 function goCurrentVerse(){
  const follow=yasinFollow(safe(()=>audio()?.snapshot?.(),{})||{}),node=follow.verse?$('r1064YasinVerse'+follow.verse):null;
  if(!node||!yasin?.open)return false;
  const options={reason:'yasin-currentverse',block:'nearest',isCurrent:()=>yasin?.open&&yasinFollow(safe(()=>audio()?.snapshot?.(),{})||{}).verse===follow.verse};
  if(w.SukunNavigationR1066)return w.SukunNavigationR1066.reveal(node,options);
  return safe(()=>{if(w.SukunViewportPolicy?.scrollTo)return w.SukunViewportPolicy.scrollTo(node,{behavior:'instant',block:'nearest'},options.reason);node.scrollIntoView?.({behavior:'instant',block:'nearest'});return true},false);
 }
 async function play(id,content,options={}){
  const request=++requestSequence;notice='';renderTransport();
  try{const result=await audio()?.play?.({id,content,source:settings()?.getMode?.()||'auto',...options});if(request!==requestSequence||result?.cancelled)return result;if(result===false||!result)notice='unavailable';else if(result.ok===false)notice=result.reason||'unavailable';render();return result;}
  catch{if(request===requestSequence){notice='unavailable';renderTransport()}return false;}
 }
 function transport(action){const request=['stop','previous','next','repeat'].includes(action)?++requestSequence:requestSequence;notice='';try{Promise.resolve(audio()?.[action]?.()).then(result=>{if(request!==requestSequence||result?.cancelled)return;if(result?.ok===false)notice=result.reason||'unavailable';renderTransport()},()=>{if(request===requestSequence){notice='unavailable';renderTransport()}})}catch{notice='unavailable';renderTransport()}}
 function buttons(prefix){return '<div class="r1064-actions"><button id="'+prefix+'Pause" type="button" data-r1064-label="pause" disabled></button><button id="'+prefix+'Resume" type="button" data-r1064-label="resume" disabled></button><button id="'+prefix+'Stop" type="button" data-r1064-label="stop" disabled></button></div>'}
 // r1100: tefekkür hides the legacy reading group. Portal the one existing
 // reader into the top layer; viewing/closing never acquires an audio session.
 function readerState(){const button=$('r1064CurrentReadingOpen');if(!button)return;attr(button,'aria-controls',contemplating()?'r1100ReadingDialog':'r1064ReadingExplorer');if(contemplating()){attr(button,'aria-expanded',!!readerDialog?.open);attr(button,'aria-haspopup','dialog')}else{button.removeAttribute('aria-expanded');button.removeAttribute('aria-haspopup');}}
 function restoreReader(){
  if(!readerHome)return;
  const home=readerHome;readerHome=null;
  if(home.isConnected)home.replaceWith(host);else{const body=$('zmgOkumalar')?.querySelector(':scope > .zMegaBody');if(body)body.prepend(host);else host?.remove();}
  if(host)host.open=readerWasOpen;if($('r1064MeaningDetails'))$('r1064MeaningDetails').open=meaningWasOpen;
  const opener=readerOpener;readerOpener=null;readerState();
  if(opener?.isConnected&&opener.getClientRects().length)safe(()=>opener.focus({preventScroll:true}));
 }
 function closeReader(){if(readerDialog?.open)readerDialog.close();restoreReader();return true;}
 function modalReader(){
  if(!readerDialog){readerDialog=document.createElement('dialog');readerDialog.id='r1100ReadingDialog';readerDialog.setAttribute('data-noi18n','');attr(readerDialog,'aria-labelledby','r1100ReadingTitle');readerDialog.innerHTML='<div class="r1100-reading-head"><h2 id="r1100ReadingTitle" data-r1064-label="title"></h2><button id="r1100ReadingClose" type="button" data-r1064-label="close" autofocus></button></div>';document.body.append(readerDialog);$('r1100ReadingClose').onclick=closeReader;readerDialog.addEventListener('cancel',e=>{e.preventDefault();closeReader()});readerDialog.addEventListener('close',()=>{if(!readerDialog.open)restoreReader()});}
  if(readerDialog.open)return true;
  readerOpener=document.activeElement;readerWasOpen=host.open;meaningWasOpen=!!$('r1064MeaningDetails')?.open;
  readerHome=document.createComment('r1100 reading home');host.before(readerHome);readerDialog.append(host);host.open=true;if($('r1064MeaningDetails'))$('r1064MeaningDetails').open=true;
  try{readerDialog.showModal();readerDialog.scrollTop=0;localize();readerState();return true}catch{restoreReader();return false;}
 }
 function mount(){
  if(readerHome&&!readerDialog?.open)restoreReader();
  const body=$('zmgOkumalar')?.querySelector(':scope > .zMegaBody');if(!body)return false;
  if(!host?.isConnected){host=$('r1064ReadingExplorer');if(!host){host=document.createElement('details');host.id='r1064ReadingExplorer';host.className='jEd r1064-reading';host.setAttribute('data-noi18n','');host.innerHTML='<summary data-r1064-label="title"></summary><div class="r1064-content"><label class="r1064-field"><span data-r1064-label="choose"></span><select id="r1064ReadingSelect"></select></label><div class="r1064-settings"><label class="r1064-field"><span data-r1064-label="content"></span><select id="r1064ReadingContent"><option value="legacy" data-r1064-label="legacy"></option><option value="arabic" data-r1064-label="arabic"></option><option value="meaning" data-r1064-label="meaning"></option></select></label><label class="r1064-field"><span data-r1064-label="source"></span><select id="r1064ReadingSource"><option value="auto" data-r1064-label="auto"></option><option value="arabic" data-r1064-label="arabicTTS"></option><option value="turkish" data-r1064-label="turkishTTS"></option><option value="personal" data-r1064-label="personal"></option><option value="generic" data-r1064-label="generic"></option></select></label></div><p id="r1064ReadingHelp" class="r1064-note" data-r1064-label="help"></p><h3 id="r1064ReadingName"></h3><p id="r1064ReadingMatch" class="r1064-note"></p><div id="r1064ReadingArabic" class="r1064-arabic" lang="ar" dir="rtl"></div><details class="r1064-latin-view" open><summary data-r1064-label="latin"></summary><div id="r1064ReadingLatin" class="r1064-latin" lang="tr" dir="ltr"></div></details><details id="r1064MeaningDetails"><summary data-r1064-label="showMeaning"></summary><div id="r1064ReadingMeaning" class="r1064-meaning" lang="tr" dir="ltr"></div><p id="r1064ReadingMeaningStatus" class="r1064-note"></p></details><div class="r1064-actions"><button id="r1065AutoListen" type="button" data-r1064-label="autoListen"></button><button id="r1064ArabicListen" type="button" data-r1064-label="arabicListen"></button><button id="r1064MeaningListen" type="button" data-r1064-label="meaningListen"></button></div>'+buttons('r1064Reading')+'<p id="r1064ReadingStatus" role="status" aria-live="polite" aria-atomic="true"></p><p class="r1064-note" data-r1064-label="tts"></p><details id="r1064ReadingSources"><summary data-r1064-label="sources"></summary><div id="r1064ReadingSourceList"></div></details></div>';body.prepend(host);catalogSignature='';
    $('r1064ReadingSelect').onchange=e=>{requestSequence++;selected=e.target.value;notice='';render()};
    $('r1064ReadingContent').onchange=e=>{requestSequence++;notice='';Promise.resolve(settings()?.setContent?.(e.target.value)).then(render,render)};
    $('r1064ReadingSource').onchange=e=>{requestSequence++;notice='';Promise.resolve(settings()?.setMode?.(e.target.value)).then(render,render)};
    $('r1065AutoListen').onclick=async()=>{await settings()?.setMode?.('auto');void play(selected,'legacy',{source:'auto'})};
  $('r1064ArabicListen').onclick=()=>void play(selected,'arabic');$('r1064MeaningListen').onclick=()=>void play(selected,'meaning');
    for(const [suffix,action] of [['Pause','pause'],['Resume','resume'],['Stop','stop']])$('r1064Reading'+suffix).onclick=()=>transport(action);$('r1064ReadingPause').onclick=()=>toggle();
   }}
  if(!readerDialog?.open&&host.parentElement!==body)body.prepend(host);
  mountYasin(body);mountExtraSurahs(body);mountShortcuts();readerState();subscribe();render();return true;
 }

 const extraSurahs=new Map();
 // r1314: Duraklat ve Devam ettir tek düğmede; ■ Durdur ayrı. Ayrı Devam düğmesi gizli kalır (eski kimlikler korunur).
 function pausedNow(id){let st={};try{st=audio()?.snapshot?.()||{}}catch(_){}if(id&&st.id!==id)return false;return !!st.paused||String(st.phase||st.status||'').toLowerCase()==='paused'}
 function toggle(id){transport(pausedNow(id)?'resume':'pause')}
 function paintToggle(b,resume,on,paused){
  if(!b)return;b.disabled=!on;const k=paused?'resume':'pause',t=label(k);
  if(b.dataset&&b.dataset.r1064Label!==undefined&&b.dataset.r1064Label!==k)b.dataset.r1064Label=k;
  if(b.textContent!==t)b.textContent=t;
  const a=paused?copy('Okumaya devam et','Resume reading'):copy('Okumayı duraklat','Pause reading');if(b.getAttribute?.('aria-label')!==a)b.setAttribute('aria-label',a);
  if(resume){if(!resume.hidden)resume.hidden=true;if(resume.style&&resume.style.display!=='none')resume.style.display='none';}
 }

 function mountExtraSurahs(body){
  for(const key of ['abese','tarik']){
   if(extraSurahs.get(key)?.isConnected)continue;
   const record=item('reading:'+key);if(!record?.verses?.length)continue;
   const box=document.createElement('details');box.id='surah-'+key;box.className='jEd r1064-reading';box.setAttribute('data-noi18n','');
   const summary=document.createElement('summary'),content=document.createElement('div');content.className='r1064-content';box.append(summary,content);
   const note=document.createElement('p');note.className='r1064-note';content.append(note);
   const choices=document.createElement('button');choices.type='button';choices.onclick=()=>open(record.id);content.append(choices);
   const field=document.createElement('label');field.className='r1064-field';const caption=document.createElement('span'),select=document.createElement('select');field.append(caption,select);content.append(field);
   for(const verse of record.verses){const option=document.createElement('option');option.value=String(verse.number);option.textContent=String(verse.number);select.append(option)}
   const actions=document.createElement('div');actions.className='r1064-actions';content.append(actions);const controls={};
   const button=(key,fn)=>{const b=document.createElement('button');b.type='button';b.onclick=fn;controls[key]=b;actions.append(b);return b};
   button('arabicListen',()=>void play(record.id,'arabic',{startVerse:settings()?.getMode?.()==='auto'?1:Number(select.value)||1}));
   button('meaningListen',()=>void play(record.id,'meaning',{startVerse:Number(select.value)||1}));
   for(const action of ['pause','resume','stop'])button(action,()=>{if(audio()?.snapshot?.().id===record.id)transport(action)});controls.pause.onclick=()=>{if(audio()?.snapshot?.().id===record.id)toggle(record.id)};
   const status=document.createElement('p');status.setAttribute('role','status');status.setAttribute('aria-live','polite');content.append(status);
   const basmala=document.createElement('div');basmala.className='r1064-arabic';basmala.lang='ar';basmala.dir='rtl';basmala.textContent=record.basmala||'';content.append(basmala);
   const visibility=document.createElement('div');visibility.className='r1064-verse-options';content.append(visibility);
   const toggles={};
   for(const [name,checked] of [['meaning',true],['latin',false]]){
    const label=document.createElement('label');label.className='r1064-check';
    const input=document.createElement('input');input.type='checkbox';input.checked=checked;input.id='surah-'+key+'-show-'+name;
    const caption=document.createElement('span');label.append(input,caption);visibility.append(label);toggles[name]={input,caption};
    input.onchange=()=>renderExtraSurahs();
   }
   const verses=document.createElement('div');verses.className='r1064-verses';verses.id='surah-'+key+'-verses';content.append(verses);
   const rows=new Map();for(const verse of record.verses){const row=document.createElement('article');row.className='r1064-verse';row.id='surah-'+key+'-verse-'+verse.number;const number=document.createElement('span');number.className='r1064-verse-number';number.textContent=verse.number;number.setAttribute('aria-hidden','true');row.append(number);
    for(const [cls,lang,dir,value] of [['r1064-arabic','ar','rtl',verse.arabic],['r1064-latin','tr','ltr',verse.latin],['r1064-verse-meaning','tr','ltr',verse.meaning]]){if(value){const el=document.createElement(cls==='r1064-verse-meaning'?'p':'div');el.className=cls;el.lang=lang;el.dir=dir;el.textContent=value;row.append(el)}}verses.append(row);rows.set(verse.number,row)}
   select.onchange=()=>{const row=rows.get(Number(select.value));if(box.open)row?.scrollIntoView?.({block:'nearest',behavior:'instant'})};
   const source=document.createElement('details'),sourceTitle=document.createElement('summary'),sourceBody=document.createElement('div');source.append(sourceTitle,sourceBody);content.append(source);
   box._surah={record,summary,note,choices,caption,select,controls,status,rows,toggles,sourceTitle,sourceBody};extraSurahs.set(key,box);body.append(box);
  }
 }
 function renderExtraSurahs(){
  const state=audio()?.snapshot?.()||{},phase=String(state.phase||'').toLowerCase();
  for(const box of extraSurahs.values()){
   const x=box._surah,r=x.record,active=state.id===r.id;
   {const v=copy(r.title,r.titleEn)+' · '+r.verses.length+' '+copy('âyet','verses');if(x.summary.textContent!==v)x.summary.textContent=v}
   x.note.textContent=label('complete')+' '+copy('Latin harfli okunuş yardımcıdır; tecvidli kıraatin yerini tutmaz.','Transliteration is a reading aid, not a substitute for tajwid recitation.');
   x.toggles.meaning.caption.textContent=label('allMeaning');x.toggles.latin.caption.textContent=copy('Latin harfli okunuşu göster','Show Latin transliteration');
   for(const row of x.rows.values()){const meaning=row.querySelector('.r1064-verse-meaning'),latin=row.querySelector('.r1064-latin');if(meaning)meaning.hidden=!x.toggles.meaning.input.checked;if(latin)latin.hidden=!x.toggles.latin.input.checked}
   x.choices.textContent=label('listeningChoices');x.caption.textContent=label('verse');x.select.setAttribute('aria-label',label('verse')+' · '+copy(r.title,r.titleEn));
   for(const [key,b] of Object.entries(x.controls))if(key!=='pause')b.textContent=label(key);
   paintToggle(x.controls.pause,x.controls.resume,active&&['playing','paused'].includes(phase),active&&phase==='paused');x.controls.resume.disabled=!active||phase!=='paused';x.controls.stop.disabled=!active||!['preparing','playing','paused'].includes(phase);
   x.controls.meaningListen.disabled=!canMeaning(r);x.status.textContent=active?(notice?message(notice):label(phase==='ended'?'finished':phase==='idle'?'ready':phase)):label('ready');
   for(const [number,row] of x.rows){const current=active&&state.sourceKind==='tts'&&state.verseSync==='tts'&&state.verse===number;row.classList.toggle('r1067-current-verse',current);if(current)row.setAttribute('aria-current','true');else row.removeAttribute('aria-current')}
   x.sourceTitle.textContent=label('sources');sources(r,x.sourceBody);
  }
 }
 function yasinRecord(){return item('reading:yasin')}
 function yasinData(){const record=yasinRecord(),data=w.SukunYasinDataR1064||w.SUKUN_YASIN_R1064||w.SUKUN_YASIN_DATA_R1064;return {record,verses:record?.verses||data?.verses||[],basmala:record?.basmala||data?.basmala||''}}
 function mountYasin(body){
  if(yasin?.isConnected)return;yasin=$('r1064YasinBox');if(yasin)return;
  yasin=document.createElement('details');yasin.id='r1064YasinBox';yasin.className='jEd r1064-reading';yasin.setAttribute('data-noi18n','');yasin.innerHTML='<summary data-r1064-label="yasinTitle"></summary><div class="r1064-content"><p class="r1064-note" data-r1064-label="complete"></p><button id="r1064YasinChoices" type="button" data-r1064-label="listeningChoices"></button><p id="r1064YasinSourceSummary" class="r1064-note"></p><label class="r1064-field"><span data-r1064-label="verse"></span><select id="r1064YasinVerse"></select></label><div class="r1064-actions"><button id="r1064YasinArabicListen" type="button" data-r1064-label="arabicListen"></button><button id="r1064YasinMeaningListen" type="button" data-r1064-label="meaningListen"></button></div>'+buttons('r1064Yasin')+'<div class="r1064-actions"><button id="r1064YasinPrevious" type="button" data-r1064-label="previous"></button><button id="r1064YasinRepeat" type="button" data-r1064-label="repeat"></button><button id="r1064YasinNext" type="button" data-r1064-label="next"></button></div><p id="r1064YasinStatus" role="status" aria-live="polite" aria-atomic="true"></p><p id="r1067YasinTrackingStatus" role="status" aria-live="polite" aria-atomic="true"></p><div class="r1064-actions"><button id="r1067YasinCurrentVerse" type="button" data-r1064-label="goCurrentVerse" disabled></button></div><label class="r1064-check"><input id="r1064YasinShowMeaning" type="checkbox" checked><span data-r1064-label="allMeaning"></span></label><div id="r1064YasinBasmala" class="r1064-arabic" lang="ar" dir="rtl"></div><div id="r1064YasinVerses"></div><button id="r1064YasinSourceOpen" type="button" data-r1064-label="sources"></button></div>';if(host.parentElement===body)host.after(yasin);else body.prepend(yasin);verseSignature='';
  const select=$('r1064YasinVerse');for(let i=1;i<=83;i++){const option=document.createElement('option');option.value=String(i);option.textContent=String(i);select.append(option)}
  $('r1064YasinArabicListen').onclick=()=>void play('reading:yasin','arabic',{startVerse:settings()?.getMode?.()==='auto'?1:Number(select.value)||1});$('r1064YasinMeaningListen').onclick=()=>void play('reading:yasin','meaning',{startVerse:Number(select.value)||1});
  for(const [suffix,action] of [['Pause','pause'],['Resume','resume'],['Stop','stop']])$('r1064Yasin'+suffix).onclick=()=>transport(action);$('r1064YasinPause').onclick=()=>toggle();
  const move=delta=>{const state=safe(()=>audio()?.snapshot?.(),{})||{};if(state.id==='reading:yasin'&&(state.playing||state.paused||['PLAYING','PAUSED','PREPARING','playing','paused','preparing'].includes(state.phase||state.status)))transport(delta<0?'previous':'next');else{select.value=String(Math.max(1,Math.min(83,(Number(select.value)||1)+delta)));scrollVerse(Number(select.value));}};
  $('r1064YasinPrevious').onclick=()=>move(-1);$('r1064YasinNext').onclick=()=>move(1);
  $('r1064YasinRepeat').onclick=()=>{const state=safe(()=>audio()?.snapshot?.(),{})||{};if(state.id==='reading:yasin'&&(state.playing||state.paused||['playing','paused','preparing'].includes(String(state.phase||state.status).toLowerCase())))transport('repeat');else void play('reading:yasin',settings()?.getContent?.()==='meaning'?'meaning':'arabic',{startVerse:Number(select.value)||1,onlyVerse:true})};
  select.onchange=()=>queueVerseSelection(Number(select.value));$('r1064YasinShowMeaning').onchange=renderYasin;
  $('r1067YasinCurrentVerse').onclick=goCurrentVerse;
  $('r1064YasinSourceOpen').onclick=()=>{open('reading:yasin');$('r1064ReadingSources').open=true;};$('r1064YasinChoices').onclick=()=>open('reading:yasin');
 }
 function scrollVerse(number){
  const select=$('r1064YasinVerse'),node=$('r1064YasinVerse'+number);if(!node||!yasin?.open)return false;
  const options={reason:'yasin-verse-selection',block:'nearest',isCurrent:()=>yasin?.open&&Number(select?.value)===number};
  // A native picker can stay open beyond the original tap's intent window.
  // Its committed selection is explicit navigation; a later gesture cancels it.
  if(w.SukunNavigationR1066)return w.SukunNavigationR1066.reveal(node,options);
  return safe(()=>{if(w.SukunViewportPolicy?.scrollTo)return w.SukunViewportPolicy.scrollTo(node,{behavior:'instant',block:'nearest'},options.reason);node.scrollIntoView?.({behavior:'instant',block:'nearest'});return true},false);
 }
 function queueVerseSelection(number){
  const select=$('r1064YasinVerse'),token=++verseSelectionSequence;if(!select?.isConnected)return false;
  // Native select commits can emit change, then a click on the same control.
  // Finish that gesture before capturing the shared navigation ticket. A new
  // input beginning in the meantime cancels this request instead of being adopted.
  let cancelled=false;
  const starts=['pointerdown','touchstart','touchmove','wheel','keydown'];
  const cleanup=()=>{for(const type of starts)document.removeEventListener(type,cancel,true);document.removeEventListener('click',click);document.removeEventListener('visibilitychange',visibility);w.removeEventListener('blur',cancel);w.removeEventListener('pagehide',cancel);};
  const cancel=()=>{cancelled=true;cleanup();};
  const click=e=>{if(!e.isTrusted||e.target!==select)cancel();};
  const visibility=()=>{if(document.hidden)cancel();};
  for(const type of starts)document.addEventListener(type,cancel,{capture:true,passive:true});
  document.addEventListener('click',click,{passive:true});document.addEventListener('visibilitychange',visibility,{passive:true});w.addEventListener('blur',cancel,{passive:true});w.addEventListener('pagehide',cancel,{passive:true});
  requestAnimationFrame(()=>{cleanup();if(!cancelled&&token===verseSelectionSequence&&select.isConnected&&select===$('r1064YasinVerse')&&Number(select.value)===number&&!document.hidden)scrollVerse(number);});
  return true;
 }
 function renderYasin(){
  if(!yasin?.isConnected)return;const {record,verses,basmala}=yasinData();const mode=settings()?.getMode?.()||'auto';text($('r1064YasinSourceSummary'),label('source')+': '+label(mode==='arabic'?'arabicTTS':mode==='turkish'?'turkishTTS':mode));
  const valid=verses.length===83&&verses.every((verse,index)=>Number(verse.number??verse.verse??verse.ayah??index+1)===index+1&&String(verse.arabic||verse.ar||verse.text||'').trim());
  text($('r1064YasinBasmala'),valid?(typeof basmala==='string'?basmala:basmala?.arabic||basmala?.ar||''):label('pending'));attr($('r1064YasinBasmala'),'lang',valid?'ar':w.I18N?.lang==='en'?'en':'tr');attr($('r1064YasinBasmala'),'dir',valid?'rtl':'ltr');
  const signature=valid?verses.map(verse=>(verse.arabic||verse.ar||verse.text)+'|'+(verse.meaning||verse.translation||verse.tr||'')).join('\n'):'pending';
  if(signature!==verseSignature){verseSignature=signature;const list=$('r1064YasinVerses');list.replaceChildren();if(valid)verses.forEach((verse,index)=>{const row=document.createElement('article');row.id='r1064YasinVerse'+(index+1);row.className='r1064-verse';row.dataset.verse=String(index+1);const number=document.createElement('span');number.className='r1064-verse-number';number.textContent=String(index+1);number.setAttribute('aria-hidden','true');const ar=document.createElement('div');ar.className='r1064-arabic';ar.lang='ar';ar.dir='rtl';ar.textContent=verse.arabic||verse.ar||verse.text;const meaning=document.createElement('p');meaning.className='r1064-verse-meaning';meaning.lang='tr';meaning.dir='ltr';meaning.textContent=verse.meaning||verse.translation||verse.tr||'';meaning.hidden=true;row.append(number,ar,meaning);list.append(row)});}
  const show=!!$('r1064YasinShowMeaning')?.checked;for(const node of yasin.querySelectorAll('.r1064-verse-meaning'))node.hidden=!show;
  const hasMean=valid&&verses.every(verse=>String(verse.meaning||verse.translation||verse.tr||'').trim());
  const bundledMode=mode==='auto'&&settings()?.getContent?.()!=='meaning';const bundledActive=audio()?.snapshot?.().id==='reading:yasin'&&audio()?.snapshot?.().sourceKind==='bundled'&&['playing','paused','preparing'].includes(audio()?.snapshot?.().phase);
  const select=$('r1064YasinVerse');if(select.disabled!==!valid)select.disabled=!valid;
  for(const id of ['r1064YasinPrevious','r1064YasinNext','r1064YasinRepeat'])if($(id))$(id).disabled=bundledActive||(id==='r1064YasinRepeat'&&bundledMode);
  $('r1064YasinArabicListen').disabled=!valid||!canArabic(record);$('r1064YasinMeaningListen').disabled=!hasMean||!canMeaning(record);$('r1064YasinShowMeaning').disabled=!hasMean;
  renderYasinFollow();
 }
 function open(id){if(/^zikir:berhet:/.test(id)&&!w.SukunSecretPolicy?.unlocked?.())return false;if(!mount())return false;if(item(id)){selected=item(id).id||id;render()}if(contemplating())return modalReader();if(readerDialog?.open)closeReader();host.open=true;safe(()=>w.zMegaReveal?.(host,{reveal:false}));const summary=host.querySelector('summary');if(w.SukunNavigationR1066)w.SukunNavigationR1066.reveal(host,{reason:'reading-explorer',focus:summary,isCurrent:()=>host.open});else{summary?.focus?.({preventScroll:true});host.scrollIntoView?.({behavior:'auto',block:'start'});}return true;}
 function mountShortcuts(){
  for(const [parent,id] of [['niyetBox','reading:niyet'],['hzvBox','reading:vikaye'],['seyBox','reading:seyyid'],['dhBox','reading:salavat:0'],['dlBox','reading:delail:acilis'],['akBox','reading:ayetelkursi']]){const node=$(parent);if(!node||node.querySelector('[data-r1064-open]'))continue;const button=document.createElement('button');button.type='button';button.className='btn r1064-context-open';button.dataset.r1064Open=id;button.dataset.r1064Label='open';button.setAttribute('data-noi18n','');button.onclick=()=>open(id);node.querySelector(':scope > summary')?.after(button);}
  // The existing accessible active-name button is the single information entry.
  $('r1064CurrentReadingOpen')?.remove();
  for(const id of ['r611CurrentZikirName','r920NameInfo']){const trigger=$(id);
  attr(trigger,'aria-label',copy('Aktif zikrin metnini, anlamını ve kaynaklarını aç','Open active dhikr text, meaning and sources'));
  attr(trigger,'title',copy('Metin, anlam ve kaynaklar','Text, meaning and sources'));
  attr(trigger,'aria-haspopup','dialog');attr(trigger,'aria-controls','r642ZikirInfoLayer');}
 }
 // Read-only content in the existing name dialog. Never change the reader's
 // selected item, voice settings, counter, active name or playback ownership.
 function renderActiveInfo(){
  const layer=$('r642ZikirInfoLayer'),card=$('r642ZikirInfoCard');
  if(!card||!layer||layer.hidden)return;
  const state=safe(()=>w.currentZikirState?.snapshot?.());
  let section=$('r1064ActiveNameText');
  if(!state||(state.cat==='berhet'&&!w.SukunSecretPolicy?.unlocked?.())||w.SukunSecretPolicy?.secretStep?.({cat:state.cat,name:state.name})){
   section?.remove();return;
  }
  // Resolve the current category, index AND recitation form through the same
  // catalogue as the former shortcut; do not use the explorer's last selection.
  const record=safe(()=>catalog()?.getCurrent?.());
  if(!section){section=document.createElement('section');section.id='r1064ActiveNameText';section.setAttribute('data-noi18n','');section.setAttribute('aria-labelledby','r1064ActiveTextTitle');section.innerHTML='<h3 id="r1064ActiveTextTitle"></h3><p id="r1064ActiveMatch"></p><h4 id="r1064ActiveOriginalLabel"></h4><div id="r1064ActiveOriginal"></div><h4 id="r1064ActiveLatinLabel"></h4><div id="r1064ActiveLatin"></div><h4 id="r1064ActiveMeaningLabel"></h4><div id="r1064ActiveMeaning"></div><p id="r1064ActiveMeaningStatus"></p><details id="r1064ActiveSources"><summary id="r1064ActiveSourcesLabel"></summary><div id="r1064ActiveSourceList"></div></details>';card.querySelector('.r642InfoHead')?.after(section);}
  text($('r1064ActiveTextTitle'),label('title'));
  text($('r1064ActiveMatch'),label(record?.status==='verified'?'verified':record?.status==='partial'?'partial':'pending'));
  text($('r1064ActiveOriginalLabel'),label('arabic'));
  const original=$('r1064ActiveOriginal'),verified=canArabic(record);
  text(original,verified?arabicOf(record):label('noArabic'));attr(original,'lang',verified?'ar':w.I18N?.lang==='en'?'en':'tr');attr(original,'dir',verified?'rtl':'ltr');original.classList.toggle('r1064-arabic',verified);
  text($('r1064ActiveLatinLabel'),label('latin'));text($('r1064ActiveLatin'),record?.latin||label('noLatin'));
  const meaning=meaningOf(record);text($('r1064ActiveMeaningLabel'),label('meaning'));text($('r1064ActiveMeaning'),meaning||label('noMeaning'));attr($('r1064ActiveMeaning'),'lang',meaning?'tr':w.I18N?.lang==='en'?'en':'tr');
  text($('r1064ActiveMeaningStatus'),meaning&&!canMeaning(record)?label('meaningPending'):'');
  text($('r1064ActiveSourcesLabel'),label('sources'));sources(record,$('r1064ActiveSourceList'));
 }
 w.addEventListener('sukun:nameinfochange',renderActiveInfo);
 for(const event of ['sukun:currentzikirchange','sukun:journey-advance','sukun:currentflowchange','sukun:nowplayingchange'])w.addEventListener(event,renderActiveInfo,{passive:true});
 function legacyLabels(){
  // The old Turkish button speaks transliteration, not meaning. Keep the old
  // control and its handler; state the distinction without reclassifying a file.
  for(const id of ['seyTrPlay','seyArPlay','seyMeanPlay'])$(id)?.setAttribute('data-noi18n','');text($('seyTrPlay'),copy('Latin okunuşu dinle','Listen to Latin transliteration'));text($('seyArPlay'),label('arabicListen'));text($('seyMeanPlay'),label('meaningListen'));
  const sey=$('seyBox')?.querySelector(':scope > div:last-child');if(sey&&!sey.id&&/Buhârî|Seyyid|Arabic|transcription|transkripsiyon/.test(sey.textContent||'')){sey.setAttribute('data-noi18n','');text(sey,copy('Seyyidü’l-İstiğfar için Latin okunuş, özgün Arapça ve Türkçe anlam ayrı dinleme seçenekleridir. Arapça ses veya eşleşen kayıt yoksa Arapça yerine Latin metin okunmaz. Kaynak, anlam ve açık ses seçimi yukarıdaki “Özgün metni ve anlamı incele” bölümündedir.','Seyyid al-Istighfar has separate listening choices for Latin transliteration, the Arabic original and Turkish meaning. If Arabic speech or a matching recording is unavailable, Latin text is not read as Arabic. Sources, meaning and explicit source selection are available in “View the original text and meaning” above.'))}
  const ak=$('akBox')?.querySelector(':scope > div:last-child');if(ak&&!ak.id){ak.setAttribute('data-noi18n','');text(ak,copy('Bakara sûresi 255. âyet. Arapça dinleme yalnız doğrulanmış Arapça metni ve uygun Arapça sesi kullanır. Türkçe anlam ayrı dinlenir; ses veya kayıt eksikliği açıkça belirtilir.','Al-Baqarah 2:255. Arabic listening uses only verified Arabic text and a suitable Arabic voice. Turkish meaning is read separately; unavailable voices or recordings are reported.'))}
  const dl=$('dlBox')?.querySelector('.dlNot');if(dl){dl.setAttribute('data-noi18n','');text(dl,copy('Her bölümün Arapça metni ve Türkçe meali hazır gelir (✎ ile görüp düzenleyebilirsin). Arapça metin dalailalkhayrat.com nüshasının harekeli metnidir; açılış sûreleri Tanzil metnidir. Türkçe meal başka bir matbu nüshadan derlendiği için yer yer küçük farklar olabilir. Kişisel kayıtlar ve düzenlemeler korunur.','Each section comes with its Arabic text and Turkish meaning (view or edit with ✎). The Arabic is the vocalised text of the dalailalkhayrat.com edition; the opening surahs use the Tanzil text. The Turkish meaning was compiled from another printed edition, so small differences may occur. Personal recordings and edits are preserved.'))}
 }
 function subscribe(){const current=audio();if(current&&current!==subscribed){subscribed=current;safe(()=>current.subscribe?.(()=>{notice='';renderTransport()}));}}
 function schedule(){if(readerDialog?.open&&(!contemplating()||$('tab-zkr')?.hidden||(/^zikir:berhet:/.test(selected)&&!w.SukunSecretPolicy?.unlocked?.())))closeReader();if(scheduled)return;scheduled=requestAnimationFrame(()=>{scheduled=0;mount();renderActiveInfo()})}
 for(const event of ['sukun:languagechange','sukun:voicesettingschange','sukun:tabchange','sukun:r616viewchange','sukun:secretaccesschange','sukun:readingsourceschange','sukun:readingchange','sukun:tefekkurchange','pageshow'])w.addEventListener(event,schedule,{passive:true});
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',schedule,{once:true});else schedule();
 // Legacy view rebuilds can remove or reparent the reading group. Observe only
 // structural changes; our own text paints do not continuously trigger work.
 const observe=()=>{const tab=$('tab-zkr');if(!tab||typeof MutationObserver==='undefined')return;new MutationObserver(changes=>{if(changes.some(change=>Array.from(change.addedNodes).concat(Array.from(change.removedNodes)).some(node=>node.nodeType===1&&(node.id==='zmgOkumalar'||node.id==='r920Practice'||node.querySelector?.('#zmgOkumalar,#r920Practice')))))schedule()}).observe(tab,{childList:true,subtree:true})};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',observe,{once:true});else observe();
 // The canonical fullscreen/tefekkür API predates its change event. Observe
 // only transitions of that one mode flag, not every animation/body repaint.
 const observeMode=()=>{if(typeof MutationObserver==='undefined')return;let active=contemplating();new MutationObserver(()=>{const next=contemplating();if(next!==active){active=next;schedule()}}).observe(document.body,{attributes:true,attributeFilter:['class']})};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',observeMode,{once:true});else observeMode();
 w.SukunReadingUIR1064=Object.freeze({version:'r1100',mount,render,open,close:closeReader,snapshot:()=>({mounted:!!host?.isConnected,yasinMounted:!!yasin?.isConnected,selected,language:lastLanguage,modalOpen:!!readerDialog?.open})});
})(window);
