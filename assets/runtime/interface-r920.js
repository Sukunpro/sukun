/* One presentation for the existing single/99/28 engines. No timer advances a count. */
(()=>{'use strict';
const $=id=>document.getElementById(id),safe=(f,d=null)=>{try{return f()}catch{return d}},text=(n,v)=>{if(window.I18N?.writeText)return window.I18N.writeText(n,v);if(n&&n.textContent!==String(v))n.textContent=String(v)},attr=(n,k,v)=>{if(window.I18N?.writeAttr&&['title','aria-label','placeholder'].includes(k))return window.I18N.writeAttr(n,k,v);if(n&&n.getAttribute(k)!==String(v))n.setAttribute(k,String(v))};
// r929: idle UI refreshes must not rewrite attributes under an active pointer.
const prop=(n,k,v)=>{if(n&&n[k]!==v)n[k]=v},value=(n,v)=>{if(n&&document.activeElement!==n)prop(n,'value',String(v))};
let root,dialog,raf=0,focusTimer=0,sourceMode='',atlasMode='',atlasIndex=0,atlasQuery='',atlasFilter='all',atlasChoosing=false,lastSnapshot=null,completionKey='',renders=0,focusOrigin=null,focusGeneration=0;
let wheelNavEnabled=safe(()=>localStorage.getItem('sukun.wheel.navigation')!=='0',true);
let focusEnabled=safe(()=>localStorage.getItem('sukun.r920.focus')==='1',false);
const completed=safe(()=>JSON.parse(localStorage.getItem('sukun.r920.completed')||'{}'),{})||{};
const allowed=()=>!!window.SukunSecretPolicy?.unlocked?.();
const items=mode=>safe(()=>ZIKIR[mode]?.items||[],[]);
const scenes=()=>window.SukunR853Scene?.nameScenes||[];
const itemName=(mode,i)=>mode==='berhet'?scenes()[i]?.name||items(mode)[i]?.tr||items(mode)[i]?.t||'':items(mode)[i]?.t||items(mode)[i]?.tr||'';
const snap=()=>window.SukunSessionState?.snapshot?.();
// r978: presentation consumes the event-updated model. Commands still take a
// fresh snapshot; passive paints do not collect it repeatedly after DOM writes.
const view=()=>window.SukunSessionState?.peek?.()||snap();
function command(action,options){const result=window.SukunSessionState?.command?.(action,options);Promise.resolve(result).then(queue,queue);return result}
// r986: a section is reachable only when every enclosing disclosure is open.
// Reuse the three native buttons and the native total; neither has a new data owner.
const sectionIds=new Set(['zmgOkumalar','zmgSeyirler','zmgAraclar']);
let sectionHost=null,sectionParent=null;
function showExtras(open){
 document.body.classList.toggle('r920-details-open',open);
 if(open&&$('r616ZikirTools'))$('r616ZikirTools').open=true;
 attr($('r920More'),'aria-expanded',open);
 text($('r920More'),open?'Ek araçları kapat':'Zikir ayarları, kayıtlar ve diğer araçlar');
}
function openSection(id,options={}){
 const target=$(id),tab=$('tab-zkr');
 if(!sectionIds.has(id)||!target||!tab||!root||root.hidden||tab.hidden||document.body.classList.contains('sukun-tefekkur-mode'))return false;
 window.SukunSeyirYerlesim?.repair?.();
 // Honor intentionally hidden content; opening a disclosure is not an unlock.
 const chain=[];for(let node=target;node&&node!==tab;node=node.parentElement){if(node.hidden)return false;chain.push(node)}
 if(!chain.length||!tab.contains(target))return false;
 showExtras(true);wake();
 for(const node of chain.reverse())if(node.tagName==='DETAILS')node.open=true;
 const nav=$('r986Sections');if(nav)for(const button of nav.querySelectorAll('button')){const current=button.getAttribute('aria-controls')===id;button.classList.toggle('active',current);attr(button,'aria-expanded',$(button.getAttribute('aria-controls'))?.open===true)}
 window.dispatchEvent(new CustomEvent('sukun:practicesectionchange',{detail:{id}}));
 // A nested destination expands this group without a competing parent reveal.
 if(options.reveal===false)return true;
 const navigation=window.SukunViewportPolicy?.captureNavigation?.();
 requestAnimationFrame(()=>{
  if(!target.isConnected||tab.hidden||root.hidden||!document.body.classList.contains('r920-details-open')||document.body.classList.contains('sukun-tefekkur-mode'))return;
  if(navigation&&window.SukunViewportPolicy?.navigationCurrent?.(navigation,{includeScroll:false})===false)return;
  const summary=target.querySelector(':scope > summary');
  if(window.SukunNavigationR1066)window.SukunNavigationR1066.reveal(target,{reason:'practice-section',focus:summary,isCurrent:()=>!tab.hidden&&!root.hidden&&target.open});
  else{target.scrollIntoView({behavior:'auto',block:'start'});summary?.focus?.({preventScroll:true});}
 });
 return true;
}
function mountSectionAccess(){
 if(!root||root.hidden)return;
 // Count paints retain the same card hierarchy. Repair only when a legacy
 // placement actually changed; opening a section still repairs explicitly.
 const mega=$('zMegaHost');
 if(mega!==sectionHost||mega?.parentElement!==sectionParent){
  window.SukunSeyirYerlesim?.repair?.();sectionHost=mega;sectionParent=mega?.parentElement;
 }
 const nav=document.querySelector('.sukun-bottom-nav'),hero=$('r938Hero');
 if(nav){
  if(nav.id!=='r986Sections')nav.id='r986Sections';attr(nav,'aria-label','Zikir alt bölümleri');
  for(const [i,button] of [...nav.querySelectorAll('button')].entries()){const id=[...sectionIds][i];if(id){attr(button,'aria-controls',id);attr(button,'aria-expanded',$(id)?.open===true)}}
  const panel=$('r938Panel');
  if(panel?.parentElement===root){if(nav.parentElement!==root||nav.previousElementSibling!==panel)panel.after(nav)}
  else if(nav.parentElement!==root){if(hero)hero.after(nav);else root.append(nav)}
 }
 const total=$('totalCnt'),line=total?.closest('.statLine');
 if(line){
  if(line.id!=='r986Total')line.id='r986Total';attr(line,'role','group');attr(line,'aria-label','Bu cihazda toplam zikir');
  if(!$('r986TotalLabel')){const caption=document.createElement('span');caption.id='r986TotalLabel';caption.textContent='Toplam zikir';line.replaceChildren(caption,total)}
  // This native counter row survives layout teardown. The temporary hero
  // restores only its own anchored controls; placing totals inside it would
  // remove #totalCnt when the selected private mode becomes unavailable.
  if(!window.SukunCompactUI?.ownsTotal?.(line)){
   if(hero){if(line.parentElement!==root||line.previousElementSibling!==hero)hero.after(line)}
   else if(line.parentElement!==root)root.append(line);
  }
 }
}
function persist(){safe(()=>localStorage.setItem('sukun.r920.completed',JSON.stringify(completed)))}
function markComplete(mode,i){if(!['esma','berhet'].includes(mode)||i<0||i>=items(mode).length)return;const key=mode+':'+i;if(!completed[key]){completed[key]=Date.now();persist();if(dialog?.open)renderAtlas()}}
// Keep the wheel's status beside its transport. The mixer controls below
// delegate to their original owners; navigation and rendering never start audio.
const wheelCopy=(tr,en)=>window.I18N?.lang==='en'?en:tr;
const wheelAudioUI=(()=>{
 let actionPending=false,lastManual=null,sourceNotice='',noticeFor='';
 const currentKey=s=>s?[s.activeMode,s.activeIndex,s.journeyKind,s.epoch,safe(()=>Z.form,'')].join('|'):'';
 const ambienceIds=()=>safe(()=>Object.keys(AMB).filter(id=>id!==PREVIEW.id),[]);
 let lastPreset=null;
 function rememberPreset(name,custom=false,savedSet=false){
  if(!name)return;
  lastPreset={name,custom,c:FR.c,b:FR.b,mode:FR.mode,
   settings:savedSet?JSON.stringify(window.SukunFrequencyR1120.capture()):null};
  queue();
 }
 function validatePreset(){
  if(lastPreset&&(lastPreset.c!==FR.c||lastPreset.b!==FR.b||lastPreset.mode!==FR.mode||
   (lastPreset.settings&&lastPreset.settings!==JSON.stringify(window.SukunFrequencyR1120.capture()))))lastPreset=null;
 }
 function activeAmbiences(ids){
  const list=$('r1276ActiveAmbiences'),previous=[...list.children];
  const focused=previous.indexOf(document.activeElement);
  for(const button of previous)if(!ids.includes(button.dataset.stopAmbience))button.remove();
  for(const id of ids){
   const channel=AMB[id].def;
   let button=previous.find(node=>node.dataset.stopAmbience===id);
   if(!button){
    button=document.createElement('button');button.type='button';button.dataset.stopAmbience=id;
    const name=document.createElement('span'),close=document.createElement('span');
    close.textContent='×';close.setAttribute('aria-hidden','true');button.append(name,close);list.append(button);
   }
   const name=channel.custom?channel.name:(window.I18N?.t?.(channel.name)||channel.name);
   text(button.firstElementChild,name);attr(button,'aria-label',wheelCopy(name+' ambiyansını kapat','Turn off '+name+' ambience'));
  }
  attr(list,'aria-label',wheelCopy('Açık ambiyanslar','Active ambiences'));prop(list,'hidden',!ids.length);
  if(focused>=0&&!previous[focused].isConnected){
   const next=list.children[Math.min(focused,list.children.length-1)]||$('r1275AudioDetails').querySelector('summary');
   next.focus({preventScroll:true});
  }
 }
 const hzFormats={tr:new Intl.NumberFormat('tr-TR',{maximumFractionDigits:2}),en:new Intl.NumberFormat('en',{maximumFractionDigits:2})};
 function frequencyStatus(){
  const line=$('r1276MainFrequency'),visible=safe(()=>FR.playing||$('r1275AudioDetails').open,false);
  prop(line,'hidden',!visible);if(!visible)return;
  const c=wheelCopy,t=s=>window.I18N?.t?.(s)||s;
  validatePreset();
  const position=FR.playing&&FR._ramp?frRampPosition():FR;
  const fmt=hzFormats[window.I18N?.lang==='en'?'en':'tr'];
  const mode={bin:'Binaural',iso:c('İzokronik','Isochronic'),mono:'Monaural',mix:c('Karma','Mixed')}[FR.mode];
  const name=(jActive&&$('jName')?.textContent)||(lastPreset&&(lastPreset.custom?lastPreset.name:t(lastPreset.name)))||t(bandOf(position.b)[1]);
  const label=FR.playing?c('Ana frekans','Primary frequency'):c('Seçili ana frekans','Selected primary frequency');
  text(line,[label,name,mode,fmt.format(position.c)+' Hz '+c('taşıyıcı','carrier'),fmt.format(position.b)+' Hz '+c('vuruş','beat')].filter(Boolean).join(' · '));
 }
 const isCurrent=(s,key)=>!!s&&currentKey(s)===key&&(s.activeMode!=='berhet'||allowed());
 function recording(s){
  const voice=window.SukunVoiceSettings?.getMode?.(),failure=window.SukunRecordingFailure?.get?.();
  const failed=!!(failure?.active&&failure.cat===s.activeMode&&failure.index===s.activeIndex);
  const silent=window.SukunR698VoiceIntent?.snapshot?.().explicitOff;
  if(silent||(!failed&&voice!=='personal'))return null;
  const item=items(s.activeMode)[s.activeIndex];if(!item)return null;
  const opt={cat:s.activeMode,index:s.activeIndex,journey:s.journeyKind!=='single'};
  const keys=window.SukunRecordingPriorityLock?.candidates?.(s.activeMode,s.activeIndex,item,opt)||[];
  const absent=voice==='personal'&&keys.length>0&&safe(()=>SK_RECORDING_CATALOG.verified&&!SK_RECORDING_CATALOG.pending&&!SK_RECORDING_CATALOG.error&&!keys.some(k=>RECKEYS.has(k)),false);
  if(!failed&&!absent)return null;
  const canUse=voice!=='generic'&&s.recordingOrigin!=='generic'&&window.SukunReadingPolicy?.permissions?.(item,{...opt,source:'generic'}).generic===true&&window.SukunGenericRecordings?.hasKnown?.(keys);
  return {keys,failed,canUse:!!canUse};
 }
 function pickAmbience(){
  const select=$('r1275Ambience'),saved=select.value,active=ambienceIds();
  const options=Array.from(document.querySelectorAll('#mixer button[data-sw]'),button=>({id:button.dataset.sw,name:button.closest('.chn')?.querySelector('.chName b')?.textContent.trim()})).filter(x=>x.name);
  select.replaceChildren(new Option(wheelCopy('Ambiyans seç','Choose ambience'),''),
   ...options.map(x=>new Option(x.name,x.id)));
  select.value=options.some(x=>x.id===saved)?saved:(active.find(id=>options.some(x=>x.id===id))||'');
 }
 function silentJourney(s){
  return !!(s&&['99','28'].includes(s.journeyKind)&&!s.smartSession&&!s.globalPauseBlocked&&
   ['IDLE','PAUSED','INTERRUPTED','ERROR'].includes(s.phase)&&window.SukunR698VoiceIntent?.snapshot?.().explicitOff);
 }
 function showVoiceOptions(){
  const details=$('r1275AudioDetails');
  details.open=true;
  $('r1275EnableVoice').focus({preventScroll:true});
 }
 function bind(){
  window.addEventListener('sukun:frequencyselection',e=>{
   rememberPreset(e.detail?.name,e.detail?.custom,e.detail?.savedSet);
  });
  window.addEventListener('sukun:referencepitch',e=>{
   if(e.detail?.ok)rememberPreset(FREQ_PRESETS.find(p=>p.id===e.detail.id)?.name);
  });
  document.addEventListener('click',e=>{
   const selected=e.target.closest?.('#presets button.pre.act');
   if(!selected||e.target.closest('[data-mx]'))return;
   const custom=selected.hasAttribute('data-my');
   const preset=custom?MYFREQ[Number(selected.dataset.my)]:FREQ_PRESETS[Number(selected.dataset.p)];
   if(preset&&!preset.journey)rememberPreset(preset.name,custom);
  });
  $('r1276ActiveAmbiences').onclick=e=>{
   const button=e.target.closest('button[data-stop-ambience]'),id=button?.dataset.stopAmbience;
   if(id&&ambienceIds().includes(id)){
    // Delegate to the mixer's stop-only control. A stale second tap can never restart a channel.
    $('calanSerit')?.querySelector('[data-kapat="'+CSS.escape(id)+'"]')?.click();queue();
   }
  };
  // Mixer refreshes also originate in session presets, timers and custom channel edits.
  // Observe their native readouts so a hidden player is never the source of truth.
  const mixObserver=new MutationObserver(()=>{
   if(!document.hidden&&!root.hidden&&!$('tab-zkr').hidden)activeAmbiences(ambienceIds());
  });
  if($('calanSerit'))mixObserver.observe($('calanSerit'),{childList:true});
  const tuningObserver=new MutationObserver(()=>{
   validatePreset();
   if(!document.hidden&&!root.hidden&&!$('tab-zkr').hidden)frequencyStatus();
  });
  for(const node of [$('beatVal'),$('jInfo')])if(node)tuningObserver.observe(node,{childList:true});
  $('r1275AudioDetails').ontoggle=()=>{if($('r1275AudioDetails').open)pickAmbience();queue()};
  $('r1275LayerPlay').onclick=()=>{
   if(!silentJourney(snap()))return $('r920Play')?.click();
   if(window.SukunCountCorrection?.status?.(1)?.allowed)return manual(1);
   showVoiceOptions();
  };
  $('r1275EnableVoice').onclick=async()=>{
   const key=currentKey(snap()),settings=window.SukunVoiceSettings;
   const current=()=>isCurrent(snap(),key)&&document.visibilityState!=='hidden';
   if(actionPending||!settings||!current()||!window.SukunR698VoiceIntent?.snapshot?.().explicitOff)return;
   actionPending=true;queue();
   try{
    if(settings.getMode()==='auto'){
     await settings.edit(()=>{if(current()&&!SPK.on)$('optSpeak')?.click()});
    }else{
     await settings.setMode('auto',{isCurrent:current});
    }
    if(current()&&!window.SukunR698VoiceIntent?.snapshot?.().explicitOff){
     sourceNotice=wheelCopy('Otomatik ses seçimi açık. Sayacın korundu.','Automatic voice selection is on. Your count is kept.');noticeFor=key;
     $('r1275LayerPlay').focus({preventScroll:true});
    }
   }finally{actionPending=false;queue()}
  };
  $('r1275Ambience').onchange=queue;
  $('r1275AmbienceAction').onclick=()=>{const select=$('r1275Ambience'),id=select.value;if(!id){select.focus();return}
   document.querySelector('#mixer button[data-sw="'+CSS.escape(id)+'"]')?.click();queue()};
  $('r1275FrequencyAction').onclick=()=>{$('frToggle')?.click();queue()};
  $('r1275Undo').onclick=()=>{const s=snap();if(!sameManual(s))return;const expected=lastManual;lastManual=null;command('adjust',{delta:-1,expected,epoch:expected.epoch});queue()};
  $('r1275ReadyVoice').onclick=async()=>{
   const s=snap(),data=s&&recording(s),key=currentKey(s),archive=window.SukunGenericRecordings;
   if(!data?.canUse||actionPending)return;
   const mode=window.SukunVoiceSettings.getMode(),revision=window.SukunVoiceSettings.snapshot().revision;
   const current=()=>isCurrent(snap(),key)&&document.visibilityState!=='hidden'&&window.SukunVoiceSettings.snapshot().revision===revision&&window.SukunVoiceSettings.getMode()===mode;
   actionPending=true;sourceNotice='';queue();
   try{
    const rec=await archive.find(data.keys,{isCurrent:current,timeoutMs:3500});
    if(!current())return;
    if(!rec?.blob?.size||rec.genericEpoch!==archive.epoch()){sourceNotice=wheelCopy('Hazır kayıt şu anda açılamadı.','The recorded voice is currently unavailable.');noticeFor=key;return}
    const stillSelected=()=>isCurrent(snap(),key)&&document.visibilityState!=='hidden'&&archive.epoch()===rec.genericEpoch;
    if(await window.SukunVoiceSettings.setMode('generic',{isCurrent:stillSelected})&&stillSelected()&&window.SukunVoiceSettings.getMode()==='generic'){
     $('r1275LayerPlay').focus({preventScroll:true});
     sourceNotice=wheelCopy('Hazır kayıt seçildi. Sayacın korundu.','Recorded voice selected. Your count is kept.');noticeFor=key;
    }
   }catch(_){if(current()){sourceNotice=wheelCopy('Hazır kayıt şu anda açılamadı.','The recorded voice is currently unavailable.');noticeFor=key}}
   finally{actionPending=false;queue()}
  };
  $('r1275Silent').onclick=async()=>{
   const s=snap(),key=currentKey(s);if(!s||actionPending||!recording(s))return;
   actionPending=true;
   try{
    await window.SukunVoiceSettings.edit(()=>{
     if(!isCurrent(snap(),key))return;
     SPK.on=false;window.SukunR698VoiceIntent.explicit(false);$('optSpeak')?.classList.remove('on');
     if(window.SukunManualVoice?.enabled?.())window.SukunManualVoice.set(false);
     if(window.SukunRecordingFailure?.matches?.(s.activeMode,s.activeIndex))window.SukunRecordingFailure.clearForRetry();
     window.SukunVoiceSource?.set?.('idle','', '');
     $('r1275LayerPlay').focus({preventScroll:true});
     sourceNotice=wheelCopy('Sesli okuyuş kapalı. Sayacın korundu.','Recitation is off. Your count is kept.');noticeFor=key;
    });
   }finally{actionPending=false;queue()}
  };
 }
 function sameManual(s){return !!(s&&lastManual&&currentKey(s)===currentKey(lastManual)&&s.count===lastManual.count&&s.target===lastManual.target&&s.phase===lastManual.phase&&window.SukunCountCorrection?.status?.(-1)?.allowed)}
 function manualChange(before,after){
  lastManual=before&&after&&currentKey(before)===currentKey(after)&&after.count===before.count+1&&after.phase===before.phase?after:null;
  queue();
 }
 function render(s,action){
  const c=wheelCopy,active=ambienceIds(),mainFrequency=safe(()=>!!FR.playing,false),secondary=safe(()=>!!FR2.E,false),running=s.phase==='PLAYING'||s.phase==='PREPARING';
  const source=window.SukunAudioSourceText?.label?.(s),off=window.SukunR698VoiceIntent?.snapshot?.().explicitOff;
  const blocked=recording(s);
  const voice=off?c('Zikir sesi kapalı','Recitation off'):blocked?c('Kayıt kullanılamıyor','Recording unavailable'):s.phase==='PAUSED'?c('Zikir duraklatıldı','Dhikr paused'):s.phase==='PREPARING'?c('Ses hazırlanıyor','Preparing audio'):running&&s.sourceOrigin!=='none'?source:!running&&window.SukunR698VoiceIntent?.enabled?.()?c('Okuyuşa hazır','Ready to recite'):c('Zikir sesi kapalı','Recitation off');
  const background=secondary?c('İkinci frekans açık','Secondary frequency on'):'';
  activeAmbiences(active);frequencyStatus();
  const silent=silentJourney(s);
  const silentAction=window.SukunCountCorrection?.status?.(1)?.allowed?c('Elle say +1','Count manually +1'):c('Ses seç','Choose sound');
  text($('r1275LayerPlay'),silent?silentAction:s.globalPauseBlocked?c('Genel duraklatmadan sürdür','Resume from global pause'):action);
  text($('r1275EnableVoice'),c('Otomatik ses seçimini aç','Enable automatic voice selection'));
  prop($('r1275EnableVoice'),'hidden',!off);prop($('r1275EnableVoice'),'disabled',actionPending);
  text($('r1275LayerState'),[voice,background].filter(Boolean).join(' · '));
  text($('r1275SoundsLabel'),c('Sesler','Sounds'));
  text($('r1275SourceInfo'),source||c('Ses kapalı','Audio off'));
  text($('r1275AmbienceLabel'),c('Ambiyans','Ambience'));
  text($('r1275AmbienceAction'),active.includes($('r1275Ambience').value)?c('Ambiyansı kapat','Turn ambience off'):c('Ambiyansı aç','Turn ambience on'));
  prop($('r1275AmbienceAction'),'disabled',!$('r1275Ambience').value);
  text($('r1275FrequencyAction'),mainFrequency?c('Ana frekansı kapat','Turn primary frequency off'):c('Ana frekansı aç','Turn primary frequency on'));
  text($('r1275ReadyVoice'),c('Hazır kaydı kullan','Use recorded voice'));text($('r1275Silent'),c('Sesli okuyuşu kapat','Turn recitation off'));
  text($('r1275Issue'),blocked?.failed?c('Seçili kayıt açılamadı.','The selected recording could not be opened.'):c('Bu zikir için kişisel kayıt bulunamadı.','No personal recording was found for this dhikr.'));
  prop($('r1275Recovery'),'hidden',!blocked);prop($('r1275ReadyVoice'),'hidden',!blocked?.canUse);prop($('r1275ReadyVoice'),'disabled',actionPending);prop($('r1275Silent'),'disabled',actionPending);
  if(noticeFor!==currentKey(s))sourceNotice='';text($('r1275Notice'),sourceNotice);prop($('r1275Notice'),'hidden',!sourceNotice);
  if(lastManual&&!sameManual(s))lastManual=null;
  prop($('r1275Undo'),'hidden',!lastManual);text($('r1275Undo'),c('Son sayımı geri al','Undo last count'));
 }
 return {bind,manualChange,render,silentJourney,showVoiceOptions};
})();

function make(){
 if(root?.isConnected)return true;const tab=$('tab-zkr');if(!tab||!window.SukunSessionState)return false;
 root=document.createElement('section');root.id='r920Practice';root.setAttribute('aria-label','Zikir ve seyir');
 root.innerHTML=`<div id="r1211PracticeUnavailable" hidden><p id="r1211PracticeNotice" role="status" aria-live="polite"></p><div><button id="r1211PracticeEsma" type="button"></button><button id="r1211PracticeGate" type="button" hidden></button><button id="r1211PracticeExit" type="button" hidden></button></div></div><div class="r920Modes" role="group" aria-label="Zikir ailesi"><button id="r920ModeEsma" type="button">99 Esmâ</button><button id="r920ModeBerhet" type="button" hidden>28 Berhetiyye</button></div>
 <div class="r920Path"><button id="r920AtlasOpen" type="button">Atlas</button><label id="r920JourneyLabel"><span>Okuyuş</span><select id="r920JourneyMode" aria-label="Tekil zikir veya seyir"><option value="single">Tekil zikir</option><option value="journey">Seyir</option></select></label><button id="r920TefEnter" type="button"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false"><path d="M12 18V5a3 3 0 0 0-5.8-1 4.3 4.3 0 0 0-3.2 6.9 4.5 4.5 0 0 0 1.2 7.7 4 4 0 0 0 7.8 1.2 4 4 0 0 0 7.8-1.2 4.5 4.5 0 0 0 1.2-7.7 4.3 4.3 0 0 0-3.2-6.9A3 3 0 0 0 12 5"/><path d="M8 7c0 1.5-1 2.5-2.5 2.5M8.2 14.2C6.7 14 6 13 6 12m2 6c.4-1.5 1.6-2.4 4-2.4M16 7c0 1.5 1 2.5 2.5 2.5m-2.7 4.7C17.3 14 18 13 18 12m-2 6c-.4-1.5-1.6-2.4-4-2.4"/></svg><span>Tefekküre geç</span></button></div>
 <div class="r920Identity"><p id="r920Eyebrow"></p><button id="r920NameInfo" type="button" aria-label="Aktif ismin açıklaması"><span id="r920Arabic" lang="ar" dir="rtl"></span><span id="r920ActiveName"></span></button><p id="r920SceneTitle"></p><p id="r920VoiceSource" role="status"></p></div>
 <div id="r924WheelFrame" data-wheel-state="loading"><div id="r1029WheelClip"><div id="r925WheelRotor"><img id="r920Wheel" alt="" aria-hidden="true" decoding="async"><button id="r920Minus" class="r924Gem" type="button" aria-label="Bir azalt"><span class="r925GemLabel">−1</span></button><button id="r920Plus" class="r924Gem" type="button" aria-label="Bir artır"><span class="r925GemLabel">+1</span></button><button id="r920Stop" class="r924Gem" type="button"><span class="r925GemLabel r927GemAction"><span aria-hidden="true" class="r927GemIcon">■</span><span class="r927GemCaption">Bitir</span></span></button><button id="r920Play" class="r924Gem" type="button"><span id="r925PlayLabel" class="r925GemLabel r927GemAction"><span id="r927PlayIcon" class="r927GemIcon" aria-hidden="true">▶</span><span id="r927PlayCaption" class="r927GemCaption">Başlat</span></span></button></div></div><svg class="r920Progress" viewBox="0 0 300 300" aria-hidden="true"><defs><filter id="r921EsmaMatte" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  10 10 10 0 0"/></filter></defs><circle cx="150" cy="150" r="75" class="r920Track"></circle><circle cx="150" cy="150" r="75" class="r920Arc" pathLength="100"></circle><circle cx="150" cy="150" r="75" class="r959LightCore" pathLength="100"></circle></svg><button id="r920Counter" type="button" aria-label="Bir zikir say"><span class="r920CounterCore"><small id="r1082CountLabel">TEKRAR</small><span class="wheelCountUX"><strong id="r920Count">0</strong><span id="wheelTargetUX" hidden aria-hidden="true"></span></span><span id="r920Percent">%0</span><span id="wheelRemainingUX" hidden aria-hidden="true"></span></span></button><button id="r959WheelPrevious" class="r959WheelNav" type="button" aria-label="Önceki zikre geç" title="Önceki zikre geç"><svg class="r925GemLabel r962NavGlyph" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M7 5v14M18 5L9 12l9 7Z"/></svg></button><button id="r959WheelNext" class="r959WheelNav" type="button" aria-label="Sonraki zikre geç" title="Sonraki zikre geç"><svg class="r925GemLabel r962NavGlyph" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M17 5v14M6 5l9 7-9 7Z"/></svg></button><div id="r920Phase" role="status" aria-live="polite" aria-atomic="true"></div></div>
 <div id="r1275WheelAudio" data-noi18n><div class="r1275Transport"><button id="r1275LayerPlay" type="button"></button><details id="r1275AudioDetails"><summary><span id="r1275SoundsLabel">Sesler</span></summary><div id="r1275AudioOptions"><p id="r1275SourceInfo"></p><button id="r1275EnableVoice" type="button" hidden></button><label for="r1275Ambience" id="r1275AmbienceLabel">Ambiyans</label><select id="r1275Ambience"></select><button id="r1275AmbienceAction" type="button"></button><button id="r1275FrequencyAction" type="button"></button></div></details></div><p id="r1275LayerState"></p><div id="r1276ActiveAmbiences" role="group" hidden></div><p id="r1276MainFrequency" hidden></p><div id="r1275Recovery" hidden><p id="r1275Issue"></p><button id="r1275ReadyVoice" type="button" hidden></button><button id="r1275Silent" type="button"></button></div><p id="r1275Notice" role="status" hidden></p><button id="r1275Undo" type="button" hidden></button></div>
 <div class="r920Stats"><span><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/></svg><i id="r1082TargetLabel" style="font-style:normal">Hedef</i> <b id="r920Target"></b></span><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12M6 21h12M7 3v4l5 5-5 5v4m10-18v4l-5 5 5 5v4"/></svg>Kalan <b id="r920Remaining"></b></span></div>

 <div class="r920Transport"><button id="r920Previous" type="button">Önceki</button><button id="r920Restart" type="button">Baştan başla</button><button id="r920Next" type="button">Sonraki</button><button id="r920JourneyRestartAll" type="button" style="grid-column:1/-1" hidden>Tüm seyri ilk isimden başlat</button></div>
 <div id="r920RecordingError" role="alert" hidden><p>Kendi kaydın açılamadı. Oturum duraklatıldı.</p><button id="r920RecordingRetry" type="button">Kaydı yeniden dene</button></div>
 <div id="r920SceneError" role="status" hidden><span>Sahne açılamadı.</span><button id="r920SceneRetry" type="button">Yeniden dene</button></div>
 <p id="r968ManualHint" role="status" aria-live="polite"></p><div id="r920Actions"></div>
 <details id="r920JourneySettings" hidden><summary>Seyir tekrarları ve ara</summary><label>Her isim<select id="r920RepeatMode"></select></label><label id="r920RepeatCustomLabel" hidden>Özel tekrar<input id="r920RepeatCustom" type="number" min="1" max="9999" step="1" inputmode="numeric" aria-describedby="r1225RepeatError"></label><span id="r1225RepeatError" role="status" hidden></span><label>Ara<select id="r920RepeatGap"></select></label></details>
 <details id="r920ViewOptions"><summary>İsim, çark ve görünüm</summary><label>İsim<select id="r920NameSelect"></select></label><div id="r924WheelOptions"><label><span id="r924WheelFamily">Esmâ çarkı</span><select id="r920WheelSelect" aria-describedby="r924WheelStatus"></select></label><p id="r924WheelStatus" role="status"></p><button id="r924WheelRetry" type="button" hidden>Çarkı yeniden yükle</button><details id="r924WheelGalleryDetails"><summary>Çarkları görerek seç</summary><div id="r924WheelGallery" role="group" aria-label="Çark seçenekleri"></div></details></div><div id="r920BerhetOptions"><label>Sahne<select id="r920SceneSelect"><option value="auto">İsme göre otomatik</option><option value="palace">Billur Saray</option><option value="seal">Mühr-ü Süleyman</option><option value="wind">Rüzgâr</option><option value="crystal">Billur Geçit</option><option value="night">Gece Sarayı</option><option value="hudhud">Hüdhüd Yolu</option></select></label></div><div id="r923EsmaOptions"><label>Esmâ sahnesi<select id="r923EsmaSceneSelect" aria-describedby="r923SceneStatus"></select></label><div id="r923ScenePreview"><img id="r923SceneThumb" alt="Seçilen sahnenin önizlemesi" loading="lazy" decoding="async"><div><strong id="r923SceneName"></strong><p id="r923SceneStatus" role="status"></p><button id="r923SceneRetry" type="button" hidden>Sahneyi yeniden yükle</button></div></div><details id="r923SceneNotes"><summary>Sahne hakkında ve kaynaklar</summary><p id="r923SceneNote"></p><div id="r923SceneSources"></div></details></div><label>Görsel kalite<select id="r920Performance"><option value="cinematic">Sinematik</option><option value="balanced">Dengeli</option><option value="saving">Tasarruf</option></select></label><label class="r920FocusLabel"><input id="r925WheelMotion" type="checkbox" checked>Çark dönüşü</label><label class="r920FocusLabel"><input id="r962WheelNavToggle" type="checkbox">Çark içi önceki–sonraki düğmeleri</label><button id="r962OfflineScenes" type="button">Çarkları ve arka planları çevrimdışı kaydet</button><p id="r962OfflineStatus" role="status" aria-live="polite"></p><label class="r920FocusLabel"><input id="r920Focus" type="checkbox">Otomatik odak görünümü</label></details>
 <button id="r920More" type="button" aria-expanded="false">Zikir ayarları, kayıtlar ve diğer araçlar</button>
 <button id="r920TefExit" type="button" aria-label="Tefekkürden çık" data-tip="Tefekkürden çıkmak için tıkla" hidden><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M10 4H5v16h5M9 12h11M16 8l4 4-4 4"/></svg><span id="r920TefExitHint" aria-hidden="true">Tefekkürden çıkmak için tıkla</span></button>`;
 tab.prepend(root);wheelAudioUI.bind();
 for(const id of ['r959WheelPrevious','r959WheelNext'])$('r925WheelRotor').append($(id));root.addEventListener('focusout',queue,{passive:true});
 dialog=document.createElement('dialog');dialog.id='r920Atlas';dialog.className='r1215Atlas';dialog.setAttribute('aria-labelledby','r920AtlasTitle');
 dialog.innerHTML='<div class="r920AtlasHead"><h2 id="r920AtlasTitle">Atlas</h2><button id="r920AtlasClose" type="button">Kapat</button></div><p id="r920AtlasCaption"></p><div class="r1215AtlasTools"><label for="r1215AtlasSearch"><span id="r1215AtlasSearchLabel">İsim veya anlam ara</span><input id="r1215AtlasSearch" type="search" autocomplete="off" inputmode="search" placeholder="İsim, anlam veya numara" aria-controls="r920AtlasNodes"></label><label for="r1215AtlasFilter"><span id="r1215AtlasFilterLabel">Durum</span><select id="r1215AtlasFilter" aria-controls="r920AtlasNodes"><option value="all">Tümü</option><option value="remaining">Tamamlanmayanlar</option><option value="completed">Tamamlananlar</option><option value="active">Aktif isim</option></select></label></div><p id="r1215AtlasResults" role="status" aria-live="polite" aria-atomic="true"></p><div class="r1215AtlasBody"><div class="r1215AtlasList"><div id="r920AtlasNodes" role="group" aria-label="Duraklar" aria-describedby="r1219AtlasKeyboardHint"></div><div id="r1215AtlasEmpty" hidden><p id="r1215AtlasEmptyText">Bu aramaya uygun isim bulunamadı.</p><button id="r1215AtlasClear" type="button">Aramayı temizle</button></div></div><article id="r920AtlasDetail" aria-labelledby="r920AtlasName"><h3 id="r920AtlasName"></h3><p id="r920AtlasMeaning"></p><dl><div><dt>Ebced</dt><dd id="r920AtlasEbced"></dd></div><div><dt>Seyir durumu</dt><dd id="r920AtlasProgress"></dd></div></dl><p id="r920AtlasScene"></p><small id="r920AtlasNote"></small><button id="r920AtlasChoose" type="button">Bu isme geç</button><p id="r1215AtlasError" role="alert" hidden></p></article></div><p class="r920AtlasLegend">✓ Tamamlandı · ● Aktif · İsim seçimi yalnız ayrıntıyı gösterir. <span id="r1219AtlasKeyboardHint">Ok tuşlarıyla gez; Tab ile ayrıntıya geç.</span></p>';
 document.body.append(dialog);
 $('r920ModeEsma').onclick=()=>select('esma');$('r920ModeBerhet').onclick=()=>select('berhet');
 $('r1211PracticeEsma').onclick=()=>select('esma',undefined,false);
 $('r1211PracticeGate').onclick=()=>window.SukunBerhetGate?.open?.({trigger:$('r1211PracticeGate')});
 $('r1211PracticeExit').onclick=()=>{window.SUKUN_TEFEKKUR?.exit?.();queue()};
 $('r920JourneyMode').onchange=e=>select(snap()?.activeMode||'esma',undefined,e.target.value==='journey');
 $('r920RepeatMode').onchange=e=>writeJourneySetting('Mode',e.target.value,'change');
 $('r920RepeatCustom').oninput=e=>writeJourneySetting('Custom',e.target.value,'input');
 $('r920RepeatGap').onchange=e=>writeJourneySetting('Gap',e.target.value,'change');
 $('r920NameSelect').onchange=e=>select(snap()?.activeMode||'esma',Number(e.target.value));
 $('r920Counter').onclick=()=>manual(1);$('r920Plus').onclick=()=>manual(1);$('r920Minus').onclick=()=>manual(-1);
 $('r920Play').onclick=()=>{wake();const s=snap();if(wheelAudioUI.silentJourney(s))return wheelAudioUI.showVoiceOptions();command(s?.phase==='PLAYING'||s?.phase==='PREPARING'?'pause':s?.phase==='PAUSED'?'resume':'start')};
 $('r959WheelPrevious').onclick=()=>{const source=$('r920Previous');if(source&&!source.disabled)source.click()};$('r959WheelNext').onclick=()=>{const source=$('r920Next');if(source&&!source.disabled)source.click()};
 $('r920Previous').onclick=()=>command('previous');$('r920Next').onclick=()=>command('next');$('r920Restart').onclick=()=>{const s=snap();if(s?.activeMode==='berhet'&&s.journeyKind!=='single'&&Number(s.count)>0&&!window.confirm(window.I18N?.t?.('Bu zikrin sayacı sıfırlanacak. Baştan başlamak istiyor musun?')||'Bu zikrin sayacı sıfırlanacak. Baştan başlamak istiyor musun?'))return;command('restart')};$('r920Stop').onclick=()=>command('stop');
 $('r920JourneyRestartAll').onclick=async()=>{
  const s=snap(),kind=['28','99'].includes(s?.journeyKind)?s.journeyKind:s?.activeMode==='berhet'?'28':s?.activeMode==='esma'?'99':null;if((kind==='28'&&!allowed())||!kind||s?.smartSession)return;
  const english=window.I18N?.lang==='en',question=journeyRestartQuestion(s,kind); /* r1213: exact destination and progress, before any selection command. */
  if(!window.confirm(question))return;
  if(s.journeyKind!==kind){const selected=await command('select',{mode:kind==='28'?'berhet':'esma',journeyKind:kind});if(!selected?.accepted||selected?.stale){window.toast?.(english?'Could not select the journey.':'Seyir seçilemedi.');return;}}
  const result=await command('restart-journey',{journeyKind:kind});
  if(!result?.accepted||result?.stale)window.toast?.(english?'Could not restart the journey. Check the session and try again.':'Seyir yeniden başlatılamadı. Oturum durumunu kontrol edip tekrar dene.');
  wake();queue();
 };
 $('r920TefEnter').onclick=()=>{wake();const summary=$('r470SessionSummary');if(summary)summary.hidden=true;window.SUKUN_TEFEKKUR?.enter?.();queue();setTimeout(()=>$('r938PanelToggle')?.focus({preventScroll:true}),100)};
 $('r920TefExit').onclick=()=>{window.dockTipGizle?.();window.SUKUN_TEFEKKUR?.exit?.();wake();queue()};
 window.dockTipBagla?.($('r920TefExit'));
 $('r920NameInfo').onclick=()=>{safe(()=>$('r611CurrentZikirName')?.click());wake()};
 $('r920More').onclick=()=>showExtras(!document.body.classList.contains('r920-details-open'));
 window.SukunWheels?.connect?.(root);
 window.SukunWheelMotion?.connect?.(root);
 $('r920WheelSelect').onchange=e=>{window.SukunWheels?.choose?.(snap()?.activeMode||'esma',e.target.value);queue()};
 $('r920SceneSelect').onchange=e=>{window.SukunR918Visual?.setScene(e.target.value);queue()};
 const esmaSelect=$('r923EsmaSceneSelect');let group;
 const autoOption=document.createElement('option');autoOption.value='auto';autoOption.textContent=window.SukunEsmaScenePolicy.autoOption.title;esmaSelect.append(autoOption);
 for(const scene of window.SukunSceneEngine.esmaScenes){if(group?.label!==scene.group){group=document.createElement('optgroup');group.label=scene.group;esmaSelect.append(group)}const option=document.createElement('option');option.value=scene.id;option.textContent=scene.title;group.append(option)}
 esmaSelect.onchange=e=>{window.SukunSceneEngine.setEsmaScene(e.target.value);queue()};
 $('r923SceneRetry').onclick=()=>{window.SukunSceneEngine.retry();queue()};
 $('r923SceneThumb').onerror=e=>{e.currentTarget.style.visibility='hidden'};
 $('r923SceneThumb').onload=e=>{e.currentTarget.style.visibility='visible'};
 $('r920SceneRetry').onclick=()=>{window.SukunSceneEngine?.retry?.();queue()};
 $('r920Performance').onchange=e=>{window.SukunSceneEngine?.setProfile?.(e.target.value);queue()};
 $('r962WheelNavToggle').checked=wheelNavEnabled;
 $('r924WheelFrame').dataset.navigation=wheelNavEnabled?'on':'off';
 $('r962WheelNavToggle').onchange=e=>{wheelNavEnabled=e.target.checked;safe(()=>localStorage.setItem('sukun.wheel.navigation',wheelNavEnabled?'1':'0'));$('r924WheelFrame').dataset.navigation=wheelNavEnabled?'on':'off';for(const id of ['r959WheelPrevious','r959WheelNext'])prop($(id),'hidden',!wheelNavEnabled);queue()};
 $('r962OfflineScenes').onclick=()=>window.SukunOfflineScenes?.download?.();
 for(const id of ['r959WheelPrevious','r959WheelNext'])prop($(id),'hidden',!wheelNavEnabled);
 $('r920Focus').checked=focusEnabled;$('r920Focus').onchange=e=>{focusEnabled=e.target.checked;safe(()=>localStorage.setItem('sukun.r920.focus',focusEnabled?'1':'0'));wake()};
 $('r920RecordingRetry').onclick=()=>{window.SukunRecordingFailure?.retry?.();queue()};
 $('r920AtlasOpen').onclick=()=>{const s=snap();atlasMode=s?.activeMode||'esma';if(atlasMode==='berhet'&&!allowed())return;atlasIndex=Number(s?.activeIndex)||0;atlasQuery='';atlasFilter='all';value($('r1215AtlasSearch'),'');value($('r1215AtlasFilter'),'all');prop($('r1215AtlasError'),'hidden',true);renderAtlas();if(!dialog.open)dialog.showModal();wake()};
 $('r920AtlasClose').onclick=()=>dialog.close();dialog.addEventListener('close',()=>{$('r920AtlasOpen')?.focus({preventScroll:true})});
 $('r920AtlasNodes').onclick=e=>{const b=e.target.closest('[data-index]');if(b){atlasIndex=Number(b.dataset.index);renderAtlas()}};
 $('r920AtlasNodes').onkeydown=atlasKeydown;
 $('r1215AtlasSearch').oninput=e=>{atlasQuery=e.target.value;renderAtlas()};
 $('r1215AtlasFilter').onchange=e=>{atlasFilter=e.target.value;renderAtlas()};
 $('r1215AtlasClear').onclick=()=>{atlasQuery='';atlasFilter='all';value($('r1215AtlasSearch'),'');value($('r1215AtlasFilter'),'all');renderAtlas();$('r1215AtlasSearch').focus({preventScroll:true})};
 // Keep the dialog and its selection until the canonical command succeeds.
 // A double tap, stale audio preparation or a relock must never close it as success.
 $('r920AtlasChoose').onclick=async()=>{
  if(atlasChoosing)return;atlasChoosing=true;const mode=atlasMode,index=atlasIndex;
  prop($('r920AtlasChoose'),'disabled',true);prop($('r1215AtlasError'),'hidden',true);
  try{const result=await select(mode,index);if(result?.accepted&&!result?.stale){if(dialog.open)dialog.close()}else{prop($('r1215AtlasError'),'hidden',false);text($('r1215AtlasError'),window.I18N?.lang==='en'?'The name could not be selected. Try again.':'İsim seçilemedi. Yeniden dene.')}}
  catch(_){prop($('r1215AtlasError'),'hidden',false);text($('r1215AtlasError'),window.I18N?.lang==='en'?'The name could not be selected. Try again.':'İsim seçilemedi. Yeniden dene.')}
  finally{atlasChoosing=false;prop($('r920AtlasChoose'),'disabled',false)}
 };
 // Move existing action controls with their listeners intact; do not duplicate their handlers.
 const bar=$('zBar');if(bar)$('r920Actions').append(bar);
 const settings=$('r679ZikirAyarBox');if(settings)$('r920More').before(settings);
 window.SukunSessionState.subscribe(queue);
 return true;
}
async function select(mode,index,journey){
 if(mode==='berhet'&&!allowed())return false;wake();
 const s=snap(),isJourney=['esma','berhet'].includes(mode)&&(journey??(s?.journeyKind&&s.journeyKind!=='single'));
 const result=await command('select',{mode,index,journeyKind:isJourney?(mode==='berhet'?'28':'99'):'single'});queue();return result;
}
function manual(delta){
 const before=snap();if(!before)return;
 wheelAudioUI.manualChange(null,null);
 const onCommit=delta===1?after=>wheelAudioUI.manualChange(before,after):undefined;
 command('adjust',{delta,expected:before,epoch:before.epoch,onCommit});wake();queue();
}
function writeJourneySetting(suffix,value,event){
 const s=snap();if(!journeySettingsAllowed(s))return;
 const prefix=s.activeMode==='berhet'?'bs':'es99',native=$(prefix+suffix);if(!native)return;
 const custom=$('r920RepeatCustom');
 if(suffix==='Custom'){
  const n=Number(value),valid=Number.isSafeInteger(n)&&n>=1&&n<=9999;
  custom?.setCustomValidity(valid?'':'1–9999 arasında tam sayı girin.');custom?.setAttribute('aria-invalid',String(!valid));
  const error=$('r1225RepeatError');if(error){error.hidden=valid;error.textContent=valid?'':'1–9999 arasında tam sayı girin. Son geçerli hedef korunuyor.';}
  if(!valid)return; // Editing text is a draft, never a target or journal value.
 }else if(suffix==='Mode'&&custom){
  custom.value=$(prefix+'Custom')?.value||'33';custom.setCustomValidity('');custom.setAttribute('aria-invalid','false');const error=$('r1225RepeatError');if(error)error.hidden=true;
 }
 native.value=value;native.dispatchEvent(new Event(event,{bubbles:true}));window.SukunSessionState.refresh('journey-settings');queue();
}
// Public Esmâ settings never require private Berhetiyye access.
function journeyModeAllowed(mode){return mode==='esma'||(mode==='berhet'&&allowed())}
function journeySettingsAllowed(s){return !!s&&journeyModeAllowed(s.activeMode)&&((s.activeMode==='esma'&&s.journeyKind==='99')||(s.activeMode==='berhet'&&s.journeyKind==='28'))}
// r1213: describe the active target's owner, never infer Ebced from a number.
// Saved journey previews use their own native mode control, not the single
// counter's targetMode. Presentation performs no setting/count mutation.
function targetInfo(s=view()){
 const english=window.I18N?.lang==='en';let mode='unknown';
 if(s?.smartSession){
  const direct=safe(()=>window.currentZikirState?.snapshot?.(),{})||{};
  const matching=direct.cat===s.activeMode&&Number(direct.idx)===Number(s.activeIndex);
  const value=matching?direct.targetMode:s.smartSession.targetMode;
  mode=value==='duration'?'duration':value==='manual'?'free':'fixed';
 }else if(s?.journeyKind==='28'||s?.journeyKind==='99'){
  const value=$((s.journeyKind==='28'?'bs':'es99')+'Mode')?.value;
  mode=value==='ebced'?'ebced':value==='custom'?'free':value?'fixed':'unknown';
 }else if(s){
  const direct=safe(()=>window.currentZikirState?.snapshot?.(),{})||{};
  const value=direct.cat===s.activeMode&&Number(direct.idx)===Number(s.activeIndex)?direct.targetMode:null;
  mode=value==='ebced'?'ebced':['manual','free','custom'].includes(value)?'free':value==='fixed'?'fixed':'unknown';
 }
 const labels={ebced:['Ebced hedefi','Abjad target'],free:['Serbest hedef','Custom target'],fixed:['Sabit hedef','Fixed target'],duration:['Süre','Duration'],unknown:['Hedef','Target']};
 return Object.freeze({mode,label:labels[mode][english?1:0]});
}
function journeyRestartQuestion(s,kind){
 const english=window.I18N?.lang==='en',api=kind==='28'?window.SukunBerhetiyyeSeyir:window.SukunEsma99Seyir;
 const stored=safe(()=>api?.state?.(),{})||{},display=safe(()=>api?.display?.(),{})||{},same=s?.journeyKind===kind;
 const index=Math.min(Number(kind),Math.max(0,Number(same?s.journeyIndex??s.activeIndex:stored.i??display.index)||0));
 const count=Math.max(0,Number(same?s.count:stored.rep??display.count)||0),target=Math.max(0,Number(same?s.target:display.target)||0);
 const name=kind==='28'?'Berhetiyye':'Esmâü’l-Hüsnâ',position=Math.min(Number(kind),index+1);
 const progress=english?`${position}/${kind} · ${count} / ${target||'∞'} repetitions in this name`:`${position}/${kind} · bu isimde ${count} / ${target||'∞'} tekrar`;
 return english?`${name} journey (${kind}) will restart from the first name.\nCurrent position: ${progress}.\nOnly this journey's progress will be reset; other journeys, total dhikr, recordings and settings are kept.\nRestart?`:`${name} seyri (${kind}) ilk isimden yeniden başlayacak.\nKaldığın yer: ${progress}.\nYalnız bu seyrin ilerlemesi sıfırlanır; diğer seyirler, toplam zikir, kayıtlar ve ayarlar korunur.\nBaştan başlatılsın mı?`;
}
window.SukunTargetInfo=Object.freeze({version:'r1213',describe:targetInfo});
function syncJourneySettings(s){
 const enabled=journeySettingsAllowed(s),prefix=s.activeMode==='berhet'?'bs':'es99';prop($('r920JourneySettings'),'hidden',!enabled);if(!enabled)return;
 for(const [suffix,id] of [['Mode','r920RepeatMode'],['Gap','r920RepeatGap']]){const native=$(prefix+suffix),control=$(id);if(!native)continue;const key=prefix+':'+Array.from(native.options,o=>o.value+'='+o.textContent).join('|');if(control.dataset.options!==key){control.replaceChildren(...Array.from(native.options,o=>{const option=document.createElement('option');option.value=o.value;option.textContent=o.textContent;return option}));control.dataset.options=key}value(control,native.value)}
 const native=$(prefix+'Custom'),control=$('r920RepeatCustom');prop($('r920RepeatCustomLabel'),'hidden',$(prefix+'Mode')?.value!=='custom');if(native){value(control,native.value);if(control&&document.activeElement!==control){control.setCustomValidity('');control.setAttribute('aria-invalid','false');const error=$('r1225RepeatError');if(error)error.hidden=true;}}
}
function wake(){clearTimeout(focusTimer);if(document.body.classList.contains('r920-focus-rest'))document.body.classList.remove('r920-focus-rest');if(focusEnabled&&view()?.phase==='PLAYING')focusTimer=setTimeout(()=>{if(view()?.phase==='PLAYING')document.body.classList.add('r920-focus-rest')},4500)}
// Search reads the existing catalogue; it never selects a name or changes a count.
function atlasFold(value){return String(value??'').toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f\u064b-\u065f\u0670]/g,'').replace(/ı/g,'i').replace(/[’'ʻʼ]/g,'').replace(/-/g,' ').replace(/\s+/g,' ').trim()}
function atlasMatches(query,filter,entry){
 const status=filter==='completed'?entry.done:filter==='remaining'?!entry.done:filter==='active'?entry.active:true;
 const needle=atlasFold(query),haystack=atlasFold([entry.index+1,entry.name,entry.meaning,entry.arabic].join(' '));
 return !!status&&(!needle||needle.split(' ').every(part=>haystack.includes(part)));
}
// One Tab stop keeps a 99-name catalogue traversable. Arrow navigation only
// previews a name; the existing confirmation button owns session selection.
function atlasTabstop(nodes){
 const visible=Array.from(nodes.children).filter(b=>!b.hidden),focused=document.activeElement;
 const stop=visible.find(b=>Number(b.dataset.index)===atlasIndex)||visible.find(b=>b===focused)||visible[0];
 for(const b of nodes.children)prop(b,'tabIndex',b===stop?0:-1);
 // A status filter can hide a focused card after a completion update.
 if(focused&&Array.from(nodes.children).includes(focused)&&focused.hidden)(stop||$('r1215AtlasSearch'))?.focus({preventScroll:true});
}
function atlasKeydown(event){
 if(event.altKey||event.ctrlKey||event.metaKey||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(event.key))return;
 const nodes=$('r920AtlasNodes'),button=event.target.closest('button[data-index]');
 const visible=Array.from(nodes.children).filter(b=>!b.hidden),index=visible.indexOf(button);if(index<0)return;
 const firstTop=visible[0].getBoundingClientRect().top;
 let columns=1;while(columns<visible.length&&Math.abs(visible[columns].getBoundingClientRect().top-firstTop)<2)columns++;
 const rtl=getComputedStyle(nodes).direction==='rtl',step=event.key==='ArrowRight'?(rtl?-1:1):event.key==='ArrowLeft'?(rtl?1:-1):event.key==='ArrowDown'?columns:-columns;
 const next=event.key==='Home'?0:event.key==='End'?visible.length-1:Math.max(0,Math.min(visible.length-1,index+step));
 event.preventDefault();const target=visible[next];atlasIndex=Number(target.dataset.index);renderAtlas();target.focus({preventScroll:true});target.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
}
function renderAtlas(){
 if(!dialog)return;if(atlasMode==='berhet'&&!allowed()){if(dialog.open)dialog.close();return}
 const list=items(atlasMode),s=snap();text($('r920AtlasTitle'),atlasMode==='berhet'?'Berhetiyye Atlası':'Esmâ Atlası');text($('r920AtlasCaption'),`${list.length} durak · Bu cihazda gözlenen tamamlanmalar`);
 const english=window.I18N?.lang==='en',nodes=$('r920AtlasNodes');
 if(nodes.dataset.mode!==atlasMode){nodes.replaceChildren();list.forEach((it,i)=>{const b=document.createElement('button');b.type='button';b.dataset.index=i;b.innerHTML='<span class="r1215AtlasNumber" aria-hidden="true"></span><span class="r1215AtlasName"></span><span class="r1215AtlasMark" aria-hidden="true"></span>';text(b.children[0],i+1);text(b.children[1],itemName(atlasMode,i));nodes.append(b)});nodes.dataset.mode=atlasMode}
 let matches=0;
 for(const b of nodes.children){const i=Number(b.dataset.index),it=list[i]||{},done=!!completed[atlasMode+':'+i],active=s?.activeMode===atlasMode&&s?.activeIndex===i,name=itemName(atlasMode,i);attr(b,'aria-pressed',i===atlasIndex);attr(b,'data-complete',done?'1':'0');attr(b,'data-active',active?'1':'0');attr(b,'aria-label',`${i+1}. ${name}${done?(english?', completed':', tamamlandı'):''}${active?(english?', active':', aktif'):''}`);text(b.children[1],name);text(b.children[2],done?'✓':active?'●':'');const match=atlasMatches(atlasQuery,atlasFilter,{index:i,name,meaning:it.m||it.mean||it.serh||it.meaning||it.anlam||'',arabic:it.a||it.ar||'',done,active});prop(b,'hidden',!match);if(match)matches++}
 atlasTabstop(nodes);
 const keyboardHint=$('r1219AtlasKeyboardHint');if(keyboardHint)text(keyboardHint,english?'Use arrow keys to browse; Tab for details.':'Ok tuşlarıyla gez; Tab ile ayrıntıya geç.');
 text($('r1215AtlasSearchLabel'),english?'Search name or meaning':'İsim veya anlam ara');attr($('r1215AtlasSearch'),'placeholder',english?'Name, meaning or number':'İsim, anlam veya numara');text($('r1215AtlasFilterLabel'),english?'Status':'Durum');
 for(const option of $('r1215AtlasFilter').options){const labels={all:['Tümü','All'],remaining:['Tamamlanmayanlar','Not completed'],completed:['Tamamlananlar','Completed'],active:['Aktif isim','Active name']};text(option,labels[option.value][english?1:0])}
 text($('r1215AtlasResults'),english?`${matches} of ${list.length} names`:`${list.length} isimden ${matches} sonuç`);prop($('r1215AtlasEmpty'),'hidden',matches!==0);text($('r1215AtlasEmptyText'),english?'No names match this search.':'Bu aramaya uygun isim bulunamadı.');text($('r1215AtlasClear'),english?'Clear search':'Aramayı temizle');
 const item=list[atlasIndex]||{},scene=atlasMode==='berhet'?scenes()[atlasIndex]:null;
 text($('r920AtlasName'),`${atlasIndex+1}. ${itemName(atlasMode,atlasIndex)}`);text($('r920AtlasMeaning'),item.m||item.mean||item.serh||item.meaning||item.anlam||'Ayrıntılar isim kartında.');
 const eb=safe(()=>typeof zEbcedDegeri==='function'?zEbcedDegeri(item):null);
 text($('r920AtlasEbced'),item.ebced||item.eb||eb||'İsim kartında');
 const active=s?.activeMode===atlasMode&&s?.activeIndex===atlasIndex,rate=active&&s.target?Math.min(100,Math.floor(100*s.count/s.target)):null;
 text($('r920AtlasProgress'),active?`Aktif · ${s.count} / ${s.target||'∞'}${rate!==null?' · %'+rate:''}`:completed[atlasMode+':'+atlasIndex]?'Tamamlandı':'Henüz tamamlanmadı');
 const esma=window.SukunSceneEngine?.esmaSceneFor?.(atlasIndex);text($('r920AtlasScene'),scene?`Sahne: ${scene.title}`:'Sahne: '+(esma?.title||'Klasik Mevlevî'));text($('r920AtlasNote'),scene?[scene.layer,scene.note].filter(Boolean).join(' · '):esma?.note||'');
}
/* r1056: reuse the current read model and cadence explanation. No measurement
   loop, transport listener or replacement of a touched control is introduced. */
function readingSummary(s){
 let summary=$('r1056ReadingSummary');
 if(!summary){
  summary=document.createElement('div');summary.id='r1056ReadingSummary';summary.className='r1056-reading-summary';summary.setAttribute('data-noi18n','');
  summary.innerHTML='<button id="r1056ReadingSource" type="button" aria-expanded="false" aria-controls="r1056ReadingExplanation"></button><span id="r1056ReadingTempo"></span><p id="r1056ReadingExplanation" hidden></p>';
  summary.querySelector('#r1056ReadingSource').onclick=()=>{
   const button=$('r1056ReadingSource'),detail=$('r1056ReadingExplanation');if(!button||!detail)return;
   const expanded=button.getAttribute('aria-expanded')!=='true';attr(button,'aria-expanded',expanded);detail.hidden=!expanded;
  };
  const identity=root.querySelector('.r920Identity');if(identity)identity.after(summary);else root.prepend(summary);
 }
 const source=$('r1056ReadingSource'),tempo=$('r1056ReadingTempo'),labels=window.SukunAudioSourceText;
 const label=labels?.label?.(s)||s.sourceLabel||'Ses kaynağı hazır olduğunda gösterilir';
 const sourceEnglish=window.I18N?.lang==='en',origin=labels?.origin?.(s)||'none';
 const sourceLabel=(sourceEnglish?'Sound source: ':'Ses kaynağı: ')+(label===(sourceEnglish?'Audio off':'Ses kapalı')?(sourceEnglish?'Off':'Kapalı'):label);
 text(source,sourceLabel);attr(source,'data-source-origin',origin);
 const sourceReason=[labels?.chain?.(),labels?.explanation?.(s)].filter(Boolean).join(' · ');
 attr(source,'title',sourceReason);text($('r1056ReadingExplanation'),sourceReason);
 const en=window.I18N?.lang==='en',cadence=safe(()=>window.SukunCadenceUI?.snapshot?.(),null),base=safe(()=>window.SukunCadence?.snapshot?.(),{});
 const journey=['28','99'].includes(s.journeyKind);
 const raw=journey?cadence?.gapMs:cadence?.requestedMs??base?.requestedMs;
 const ms=typeof raw==='number'&&Number.isFinite(raw)&&raw>=0?raw:null;
 const seconds=ms===null?'—':(ms/1000).toLocaleString(en?'en-GB':'tr-TR',{maximumFractionDigits:2})+(en?' s':' sn');
 text(tempo,(journey?(en?'After recitation: ':'Okuyuş sonrası: '):(en?'Selected tempo: ':'Seçili tempo: '))+seconds);
 const explanation=cadence?safe(()=>window.SukunCadenceUI.view(cadence),null):null;
 attr(tempo,'title',explanation?.reason||(en?'The selected interval does not cut off a recording or device recitation.':'Seçili aralık, kayıt veya cihaz okuyuşunu yarıda kesmez.'));
}
// The modern renderer owns this surface after mounting. A temporarily missing
// or locked selection must not remove that ownership and uncover retired DOM.
// This is presentation only; choosing Esma or opening the gate needs a click.
function presentationAvailable(s,tef){
 const mode=s?.activeMode,valid=items(mode).length>0&&(mode!=='berhet'||allowed());
 if(!document.body.classList.contains('r920-practice-on'))document.body.classList.add('r920-practice-on');
 prop(root,'hidden',false);attr(root,'data-r1211-state',valid?'ready':'unavailable');
 const notice=$('r1211PracticeUnavailable'),wasUnavailable=!notice.hidden;
 prop(notice,'hidden',valid);
 if(!valid){
  const locked=mode==='berhet'&&!allowed(),en=window.I18N?.lang==='en';
  text($('r1211PracticeNotice'),locked?(en?'The Hidden Sciences gate is closed. Continue with Esma or open the gate.':'Gizli İlimler Kapısı kapalı. Esmâ’dan devam edebilir veya kapıyı açabilirsin.'):(en?'Choose a dhikr to continue.':'Devam etmek için bir zikir seç.'));
  text($('r1211PracticeEsma'),en?'Choose Esma':'Esmâ seç');
  text($('r1211PracticeGate'),en?'Open the gate':'Kapıyı aç');
  text($('r1211PracticeExit'),en?'Leave contemplation':'Tefekkürden çık');
  prop($('r1211PracticeGate'),'hidden',!locked||typeof window.SukunBerhetGate?.open!=='function');
  prop($('r1211PracticeExit'),'hidden',!tef);
  if(document.body.classList.contains('r920-details-open'))showExtras(false);
  if(dialog.open)dialog.close();
  if(root.contains(document.activeElement)&&!notice.contains(document.activeElement))$('r1211PracticeEsma')?.focus({preventScroll:true});
 }else if(wasUnavailable&&notice.contains(document.activeElement))$('r920NameInfo')?.focus({preventScroll:true});
 return valid;
}
function render(){raf=0;if(document.hidden)return;if(!make())return;const s=view();renders++;
 const tef=!!window.SUKUN_TEFEKKUR?.active?.();if(!presentationAvailable(s,tef))return;
 const mode=s.activeMode;
 mountSectionAccess();
 attr(root,'data-mode',mode);attr(root,'data-phase',s.phase);const journey=s.journeyKind&&s.journeyKind!=='single';
 prop($('r920JourneyRestartAll'),'hidden',!journeyModeAllowed(mode)||!!s.smartSession);text($('r920JourneyRestartAll'),window.I18N?.lang==='en'?(mode==='berhet'?'Restart entire Berhetiyye journey':'Restart entire Esma journey'):(mode==='berhet'?'Tüm Berhetiyye seyrini baştan başlat':'Tüm Esmâ seyrini baştan başlat'));text($('r920Restart'),journey?(window.I18N?.lang==='en'?'Restart this name':'Bu ismi baştan'):(window.I18N?.lang==='en'?'Restart':'Baştan başla'));
 prop($('r920ModeBerhet'),'hidden',!allowed());prop($('r920JourneyLabel'),'hidden',!journeyModeAllowed(mode));attr($('r920ModeEsma'),'aria-pressed',mode==='esma');attr($('r920ModeBerhet'),'aria-pressed',mode==='berhet');
 value($('r920JourneyMode'),journey?'journey':'single');prop($('r920TefExit'),'hidden',!tef);prop($('r920TefEnter'),'hidden',tef);
 const exitHint=window.I18N?.lang==='en'?'Click to leave reflection':'Tefekkürden çıkmak için tıkla';
 text($('r920TefExitHint'),exitHint);attr($('r920TefExit'),'data-tip',exitHint);attr($('r920TefExit'),'aria-label',window.I18N?.lang==='en'?'Leave reflection':'Tefekkürden çık');
 syncJourneySettings(s);
 const i=Number(s.activeIndex)||0,it=items(mode)[i]||{},name=s.activeName||itemName(mode,i),scene=mode==='berhet'?scenes()[i]:null;
 const smart=window.currentZikirState?.snapshot?.(),smartSession=s.smartSession||(smart?.session?.presentation&&smart.cat===mode&&smart.idx===i?smart.session:null);
 const smartActive=!!smartSession,nonReading=smartActive&&!smartSession.reading;
 attr(root,'data-smart-step',smartSession?.stepType||'');
 text($('r920Eyebrow'),mode==='berhet'?(journey?'BERHETİYYE SEYRİ':'BERHETİYYE ZİKRİ'):(mode==='esma'?(journey?'99 ESMÂ SEYRİ':'ESMÂÜ’L-HÜSNÂ'):safe(()=>ZIKIR[mode].n||ZIKIR[mode].t,mode==='terkip'?'ESMÂ TERKİBİ':'ZİKİR')));
 text($('r920ActiveName'),nonReading||mode!=='esma'||/^y[aâ]/i.test(name)?name:'Yâ '+name);safe(()=>window.SukunTerkipAdlari?.bagla?.($('r920ActiveName'),nonReading?'esma':mode,$('r920NameInfo')));text($('r920Arabic'),nonReading?'':it.a||it.ar||'');text($('r920SceneTitle'),nonReading?'':scene?.title||it.m||'');prop($('r920SceneTitle'),'hidden',nonReading||!safe(()=>Z.mean,true));
 const source=window.SukunAudioSourceText;
 text($('r920VoiceSource'),source?.label?.(s)||s.sourceLabel||'Ses kaynağı hazır olduğunda gösterilir');
 attr($('r920VoiceSource'),'title',source?.explanation?.(s)||'');readingSummary(s);
 const english=window.I18N?.lang==='en',timed=smartActive&&smart.targetMode==='duration';
 const clock=ms=>{const n=Math.max(0,Math.ceil((Number(ms)||0)/1000));return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')};
 const count=Math.max(0,Number(s.count)||0),target=Math.max(0,Number(s.target)||0),pct=timed?Math.max(0,Math.min(100,100*(smartSession.elapsedMs||0)/Math.max(1,(smartSession.elapsedMs||0)+(smartSession.remainingMs||0)))):target?Math.min(100,count/target*100):0;
 text($('r1082CountLabel'),nonReading?(english?'SESSION':'SEANS'):smartActive?(english?'COMPLETED':'TAMAMLANAN'):(english?'REPEAT':'TEKRAR'));
 const targetDescription=targetInfo(s);
 text($('r1082TargetLabel'),timed?(english?'Duration':'Süre'):targetDescription.label);attr(root,'data-target-mode',timed?'duration':targetDescription.mode);
 attr($('r924WheelFrame'),'data-count-digits',String(count).length);attr(root.querySelector('.r920Stats'),'data-digits',String(Math.max(count,target)).length>5?'large':'normal');text($('r920Count'),nonReading?'—':count);text($('r920Target'),nonReading?'—':timed?clock((smartSession.elapsedMs||0)+(smartSession.remainingMs||0)):target||'∞');text($('r920Remaining'),nonReading?'—':timed?clock(smartSession.remainingMs):target?Math.max(0,target-count):'∞');text($('r920Percent'),nonReading?(smartSession.stepType==='silence'?(english?'Silence':'Sükût'):(english?'Frequency':'Frekans')):timed?(english?'Remaining ':'Kalan ')+clock(smartSession.remainingMs):target?'%'+Math.floor(pct):smartActive?(english?'Until next step':'Sen geçene kadar'):(english?'Free':'Serbest'));
 if($('r924WheelFrame').style.getPropertyValue('--r920-progress')!==String(pct))$('r924WheelFrame').style.setProperty('--r920-progress',pct);attr($('r924WheelFrame'),'data-near',pct>=90?'1':'0');attr($('r920Counter'),'aria-label',nonReading?name:`${name}, ${count} / ${target||'serbest'}. ${journey?'Seyir sayacı':'Bir zikir say'}`);
 const visual=window.SukunR918Visual?.snapshot?.()||{};
 window.SukunWheels?.render?.(mode);
 // Geometry-only changes (including gallery selection and async fallback)
 // switch these readouts in CSS; the original percent remains intact.
 const wheelContext=!nonReading&&!timed&&target>0&&Math.max(count,target)<=9999;
 prop($('wheelTargetUX'),'hidden',!wheelContext);text($('wheelTargetUX'),wheelContext?' / '+target:'');
 attr($('r924WheelFrame'),'data-context-digits',wheelContext?String(Math.max(count,target)).length:'0');
 prop($('wheelRemainingUX'),'hidden',!wheelContext);text($('wheelRemainingUX'),wheelContext?(english?'Remaining ':'Kalan ')+Math.max(0,target-count):'');
 window.SukunWheelMotion?.render?.(s);
 const busy=s.phase==='PLAYING'||s.phase==='PREPARING',globalHeld=!!s.globalPauseBlocked,resumable=globalHeld||s.phase==='PAUSED';text($('r927PlayIcon'),busy?'Ⅱ':'▶');text($('r927PlayCaption'),busy?(english?'Pause':'Duraklat'):resumable?(english?'Continue':'Devam'):s.phase==='ERROR'?(english?'Retry':'Yeniden dene'):smartSession?.terminal?(english?'Restart':'Yeniden başlat'):(english?'Start':'Başlat'));
 const actionNames={r920Play:busy?(english?'Pause dhikr':'Zikri duraklat'):resumable?(english?'Continue dhikr':'Zikre devam et'):s.phase==='ERROR'?(english?'Retry audio':'Sesi yeniden dene'):smartSession?.terminal?(english?'Restart session':'Seansı yeniden başlat'):(english?'Start dhikr':'Zikri başlat'),r920Stop:'Zikri bitir',r920Minus:'Bir azalt',r920Plus:'Bir artır'};
 if(wheelAudioUI.silentJourney(s)){
  actionNames.r920Play=wheelCopy('Ses seç','Choose sound');
  text($('r927PlayCaption'),actionNames.r920Play);
 }
 wheelAudioUI.render(s,actionNames.r920Play);
 for(const [id,label]of Object.entries(actionNames)){attr($(id),'aria-label',label);attr($(id),'title',label)}
 for(const [button,source] of [['r959WheelPrevious','r920Previous'],['r959WheelNext','r920Next']])prop($(button),'disabled',!!$(source)?.disabled);
 const labels={PREPARING:'Ses hazırlanıyor',PAUSED:'Duraklatıldı',COMPLETING:'Tamamlanıyor',COMPLETED:smartSession?(smartSession.result?.status==='ended'?'Seans sona erdi':'Seans tamamlandı'):'Seyir tamamlandı',INTERRUPTED:'Ses kesintisi',RECOVERING:'Ses yeniden hazırlanıyor',ERROR:'Ses açılamadı'};text($('r920Phase'),globalHeld?(english?'Paused':'Duraklatıldı'):labels[s.phase]||(s.phase==='PLAYING'?(nonReading?(smartSession.stepType==='silence'?'Sükût sürüyor':'Frekans sürüyor'):'Zikir sürüyor'):''));
 window.SukunWheels?.fitPhase?.();
 for(const [id,delta]of [['r920Plus',1],['r920Minus',-1],['r920Counter',1]]){const gate=window.SukunCountCorrection?.status?.(delta);prop($(id),'disabled',!gate?.allowed);attr($(id),'title',gate?.reason||actionNames[id]||'Bir zikir say');attr($(id),'aria-describedby','r968ManualHint')}
 text($('r968ManualHint'),window.SukunCountCorrection?.status?.(1)?.reason||'');
 window.SukunWheelQuickControls?.render?.();
 prop($('r923EsmaOptions'),'hidden',mode!=='esma');
 if(mode==='esma'&&visual.esmaScene){const scene=visual.esmaScene;
  value($('r923EsmaSceneSelect'),visual.esmaChoice);text($('r923SceneName'),scene.title);
  const canonicalEsma=s.canonical.mode==='esma';
  text($('r923SceneStatus'),!canonicalEsma?'Esmâ zikri seçildiğinde kullanılacak.':visual.sceneLoad==='loading'?'Sahne yükleniyor…':visual.sceneLoad==='error'?'Görsel açılamadı; sakin renk zemini kullanılıyor.':visual.resolvedSceneId==='mevlevi-fallback'?'Bu görsel açılamadı; Klasik Mevlevî gösteriliyor.':visual.fallbackLevel>0?'Hafif sürüm gösteriliyor.':visual.esmaChoice==='auto'?'İsme göre otomatik · '+scene.title:'Zikir ve Tefekkür için seçildi.');
  prop($('r923SceneRetry'),'hidden',!(canonicalEsma&&(visual.sceneLoad==='error'||visual.fallbackLevel>0)));
  const thumb=$('r923SceneThumb');if(thumb.getAttribute('src')!==scene.lite){thumb.style.visibility='visible';thumb.src=scene.lite}
  if($('r923SceneNotes').dataset.scene!==visual.esmaChoice+':'+scene.id){$('r923SceneNotes').dataset.scene=visual.esmaChoice+':'+scene.id;text($('r923SceneNote'),(visual.esmaChoice==='auto'?window.SukunEsmaScenePolicy.autoOption.note+' ':'')+scene.note);$('r923SceneSources').replaceChildren(...scene.sources.map(source=>{const a=document.createElement('a');a.href=source.url;a.textContent=source.title;a.target='_blank';a.rel='noopener noreferrer';return a}))}
 }
 prop($('r920BerhetOptions'),'hidden',mode!=='berhet');value($('r920SceneSelect'),visual.scene||'auto');
 const perf=window.SukunSceneEngine?.snapshot?.().profile||'balanced';value($('r920Performance'),perf);
 prop($('r920SceneError'),'hidden',visual.sceneLoad!=='error');const failure=window.SukunRecordingFailure?.get?.();
 const recordingError=!!failure?.active&&s.recordingSource==='USER_RECORDING_FAILED';
 prop($('r920RecordingError'),'hidden',!recordingError);
 if(recordingError)text($('r920RecordingError')?.querySelector('p'),failure.message||'Kendi kaydın açılamadı. Oturum duraklatıldı.');
 if(sourceMode!==mode){const sel=$('r920NameSelect');sel.replaceChildren();items(mode).forEach((it,j)=>{const option=document.createElement('option');option.value=j;option.textContent=`${j+1}. ${itemName(mode,j)}`;sel.append(option)});sourceMode=mode} value($('r920NameSelect'),i);
 if(target&&count>=target)markComplete(mode,i);
 if(lastSnapshot?.phase!==s.phase)wake();lastSnapshot=s;
 window.SukunBerhetLayout?.sync(root,tef);
 if(dialog.open)renderAtlas();
}
function queue(){if(!document.hidden&&!raf)raf=requestAnimationFrame(render)}
// Entry/exit is a presentation boundary. Save the ordinary reading position
// once, paint the focus layout immediately and settle only the current entry.
function beginFocus(){if(!focusOrigin)focusOrigin={x:window.scrollX||0,y:window.scrollY||0,tab:$('tab-zkr')?.scrollTop||0}}
function settleFocus(active){
 const generation=++focusGeneration,policy=window.SukunViewportPolicy,ticket=policy?.captureNavigation?.();restorePresentation();
 const origin=focusOrigin;if(!active)focusOrigin=null;
 const settle=(delayed=false)=>{
  if(generation!==focusGeneration||document.hidden||!!window.SUKUN_TEFEKKUR?.active?.()!==active||ticket&&policy.navigationCurrent(ticket,{includeScroll:false})===false||delayed&&window.SukunInteractionGateR732?.active?.())return;
  const tab=$('tab-zkr');if(tab)tab.scrollTop=active?0:origin?.tab||0;
  window.scrollTo({left:active?0:origin?.x||0,top:active?0:origin?.y||0,behavior:'instant'});
 };
 settle();requestAnimationFrame(()=>settle(true));
}
// r979: bounded foreground repair can paint synchronously if a suspended
// requestAnimationFrame handle survived restoration. No transport command.
function restorePresentation(){if(document.hidden)return false;if(raf)cancelAnimationFrame(raf);raf=0;render();return !!root?.isConnected&&!root.hidden}
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(raf)cancelAnimationFrame(raf);raf=0;clearTimeout(focusTimer)}else queue()},{passive:true});
['DOMContentLoaded','pageshow','sukun:sessionchange','sukun:currentzikirchange','sukun:languagechange','sukun:scenechange','sukun:performancechange','sukun:tefekkurchange','sukun:secretaccesschange','sukun:voicesource','sukun:voicesettingschange','sukun:backgroundmix','sukun:frequencychange','sukun:tabchange','sukun:genericrecordingschange','sukun:genericrecordingsstatus','sukun:recordingcatalogchange','sukun:recordingerror','sukun:recordingrecovered'].forEach(event=>addEventListener(event,queue,{passive:true}));
addEventListener('sukun:journey-advance',e=>{const mode=e.detail?.owner==='journey28'?'berhet':e.detail?.owner==='journey99'?'esma':null;if(mode)markComplete(mode,Number(e.detail.index)-1);queue()});
document.addEventListener('pointerdown',()=>{if(root&&!root.hidden)wake()},{passive:true});document.addEventListener('keydown',wake,{passive:true});
new MutationObserver(queue).observe(document.body,{attributes:true,attributeFilter:['class']});
// Re-render after the native setting handler; never duplicate the native toggle.
document.addEventListener('click',e=>{if(e.target.closest('#optMean'))queue()},{passive:true});
window.SukunPracticeUI=Object.freeze({version:'r988',refresh:queue,restorePresentation,beginFocus,settleFocus,openSection,select,atlas:()=>{if(root)$('r920AtlasOpen').click()},snapshot:()=>({mode:snap()?.activeMode,renders,focusEnabled,tef:!!window.SUKUN_TEFEKKUR?.active?.(),renderer:'one-session-presentation'})});
queue();
})();

/* r944: bounded, passive responsiveness evidence. No polling, layout reads,
 * synthetic input or playback commands. These slow samples are not an INP score. */
(()=>{'use strict';
 if(window.SukunInteractionDiagnostics)return;
 const limit={interactions:24,frames:16},interactions=[],frames=[],observers=[];
 const supported={eventTiming:false,loaf:false};
 let measuredInteractions=0,measuredFrames=0,ignoredDiagnostics=0;
 const round=value=>Math.max(0,Math.round((Number(value)||0)*10)/10);
 const controls=new Set(('r959WheelPrevious r959WheelNext r920Play r920Stop r920Plus r920Minus r920Counter r920Previous r920Next r920Restart r920JourneyRestartAll r920TefEnter r920TefExit r920More r920AtlasOpen r920AtlasClose r920AtlasChoose r920NameInfo r920ModeEsma r920ModeBerhet r920JourneyMode r920RepeatMode r920RepeatCustom r920RepeatGap r920NameSelect r920WheelSelect r920SceneSelect r920Performance r920Focus r925WheelMotion r923EsmaSceneSelect r923SceneRetry r932EasyPlay r932EasyStop r932EasyPlus r932EasyMinus r932WheelControls r938PanelToggle r679ZikirAyarBox r920ViewOptions r920JourneySettings optTick optVib optMean optAdv optSpeak arTgl tempoSld r829Tempo csTempo r922VoiceMode r922RecordVoice itemRecBtn spkOnce spkLoop niyetBtn favBtn helpBtn r588Play r588Pause r588Stop r588Prev r588Next r588Reset r588Hide r588Details r633DockGrip').split(' '));
 const sourceFiles=new Set(['index.html','nero.html','interface-r920.js','session-r919.js','dock-r920.js','wheels-r924.js','berhet-layout-r938.js','berhet-theme-r933.js','health-r940.js','health-view-r943.js','esma-scenes-r923.js','audio-cpu-r981.js','audio-preparation-r981.js','studio-preparation-r982.js','progress-journal-r982.js','tab-owner-r981.js','background-owner-r949.js','lifecycle-r949.js','audio-palette-r945.js','scene-picker-r945.js','presentation-r979.js','nefs-data-r948.js','nefs-model-r948.js','nefs-ui-r948.js','offline-scenes-r962.js','cadence-r981.js','tekke-sequence-r988.js','tekke-set-r990.js','tekke-ux-r992.js','tekke-journey-r993.js','recording-continuity-r1016.js','recording-inspection-r1017.js']);
 const diagnosticSelector='#r455Diag,#prDiagOverlay,#r940Health,#r940HealthDialog';
 const name=node=>{let p=node;for(let i=0;p&&i<6;i++,p=p.parentElement)if(controls.has(p.id))return '#'+p.id;const tag=String(node?.tagName||'').toLowerCase();return ['button','input','select','summary','a','textarea'].includes(tag)?tag:'other'};
 const diagnostic=(entry,target)=>!!(target?.closest?.(diagnosticSelector)||window.SukunDiagnosticWork?.owns?.(entry));
 function source(url){try{const u=new URL(url,location.href);if(u.origin!==location.origin)return '';const file=u.pathname.split('/').pop();return sourceFiles.has(file)?file:''}catch(_){return ''}}
 function scriptEvidence(script){
  const file=source(script.sourceURL);if(!file)return null;
  const fn=String(script.sourceFunctionName||'');
  return{source:file,charOffset:Number.isInteger(script.sourceCharPosition)&&script.sourceCharPosition>=0?script.sourceCharPosition:null,function:/^[A-Za-z_$][\w$]{0,79}$/.test(fn)?fn:'',durationMs:round(script.duration),forcedLayoutMs:round(script.forcedStyleAndLayoutDuration)};
 }
 // Navigation-start milliseconds. Zero denotes no rendering phase in LoAF;
 // keep absent/inconsistent phases unknown rather than inferring a duration.
 // renderDurationMs covers rendering update callbacks and style/layout, not
 // time until physical pixels are presented or a separate paint measurement.
 function framePhases(e){
  const start=e.startTime,duration=e.duration,end=start+duration;
  const validFrame=typeof start==='number'&&Number.isFinite(start)&&start>=0&&typeof duration==='number'&&Number.isFinite(duration)&&duration>=0&&Number.isFinite(end);
  const phase=at=>validFrame&&typeof at==='number'&&Number.isFinite(at)&&at>0&&at>=start&&at<=end?at:null;
  const phaseRound=value=>{const rounded=round(value);return Number.isFinite(rounded)?rounded:value};
  const render=phase(e.renderStart),style=phase(e.styleAndLayoutStart);
  return{renderStartMs:render===null?null:phaseRound(render),styleAndLayoutStartMs:render!==null&&style!==null&&style>=render?phaseRound(style):null,renderDurationMs:render===null?null:phaseRound(end-render)};
 }
 function keep(list,item,max){list.push(item);if(list.length>max)list.splice(0,list.length-max)}
 function observe(type,options,handle,key){
  try{if(!PerformanceObserver.supportedEntryTypes?.includes(type))return;const observer=new PerformanceObserver(list=>{try{handle(list.getEntries())}catch(_){/* Diagnostics must never interrupt the app. */}});observer.observe({type,buffered:false,...options});observers.push(observer);supported[key]=true}catch(_){}
 }
 observe('event',{durationThreshold:40},entries=>{for(const e of entries){
  if(!e.interactionId||!['click','pointerdown','pointerup','keydown','keyup'].includes(e.name))continue;
  if(diagnostic(e,e.target)){ignoredDiagnostics++;continue;}
  measuredInteractions++;
  keep(interactions,{at:round(e.startTime),kind:e.name,target:name(e.target),durationMs:round(e.duration),inputDelayMs:round(e.processingStart-e.startTime),handlerMs:round(e.processingEnd-e.processingStart),presentationDelayMs:round(e.startTime+e.duration-e.processingEnd)},limit.interactions);
 }},'eventTiming');
 observe('long-animation-frame',{},entries=>{for(const e of entries){
  if(diagnostic(e)){ignoredDiagnostics++;continue;}
  measuredFrames++;
  const rawScripts=Array.from(e.scripts||[]),scripts=rawScripts.map(scriptEvidence).filter(Boolean).sort((a,b)=>b.durationMs-a.durationMs).slice(0,4);
  keep(frames,{at:round(e.startTime),durationMs:round(e.duration),blockingMs:round(e.blockingDuration),...framePhases(e),scriptCount:rawScripts.length,retainedScriptCount:scripts.length,scripts},limit.frames);
 }},'loaf');
 window.SukunInteractionDiagnostics=Object.freeze({version:'r944',snapshot:()=>({version:'r944',supported:{...supported},interactions:interactions.map(e=>({...e})),frames:frames.map(e=>({...e,scripts:e.scripts.map(s=>({...s}))})),measuredInteractions,measuredFrames,ignoredDiagnostics,retention:{...limit},timeBase:'navigation-start-ms',eventThresholdMs:40,notINP:true,privacy:'known-control-ids-known-file-names-no-text-no-url-query',scope:'browser-observed-slow-samples'})});
})();
