#!/usr/bin/env python3
"""Fresh current-source acceptance; release numbers never select an old UI suite.

--scope source is a fast development check and explicitly NOT full acceptance.
CI must use --scope full, including native worker upgrade/offline/rollback.
Missing tests, failed processes, changed production bytes or partial browser
evidence fail closed. Evidence is generated in this invocation, never reused.
"""
from pathlib import Path
import argparse, concurrent.futures, hashlib, json, re, subprocess, time
from html.parser import HTMLParser
from urllib.parse import urljoin, urlsplit

ROOT = Path(__file__).resolve().parents[2]
SOURCE_SUITES = [
    ('r1284-root-has-source', 'tests/r1284/root-has-source.cjs'),
    ('r1285-a11y-name-fastpath', 'tests/r1285/a11y-name-fastpath.cjs'),
    ('r1286-style-merge-source', 'tests/r1286/style-merge-source.cjs'),
    ('r1288-android-renderer-source', 'tests/r1288/android-renderer-source.cjs'),
    ('r1295-notice-hold-source', 'tests/r1295/notice-hold-source.cjs'),
    ('r1300-tekrar-source', 'tests/r1300/tekrar-source.cjs'),
    ('r1327-acilis-yazi-source', 'tests/r1327/acilis-yazi-source.cjs'),
    ('r1329-hizb3-source', 'tests/r1329/hizb3-source.cjs'),
    ('r1330-temizlik-source', 'tests/r1330/temizlik-source.cjs'),
    ('r1333-kapi-gorselleri-source', 'tests/r1333/kapi-gorselleri-source.cjs'),
    ('voice-ring-capture', 'tests/r1274/voice-ring.cjs'),
    ('health-report', 'tests/r1272/health.cjs'),
    ('r1249-buzurk-source', 'tests/r1249/buzurk-source.cjs'),
    ('r1248-journey-loop-order', 'tests/r1248/journey-loop-order.cjs'),
    ('r1248-startup-progress', 'tests/r1248/startup-progress.cjs'),
    ('ai-router-contract', 'tests/ai-router/contract.cjs'),
    ('source-heading-contract', 'tests/source-heading/contract.cjs'),
    ('arrangement-fit-contract', 'tests/arrangement-fit/contract.cjs'),
    ('wheel-heading-contract', 'tests/wheel-select/contract.cjs'),
    ('r1242-easy-controls-source', 'tests/r1242/easy-controls-source.cjs'),
    ('r1242-settings-auto-hide', 'tests/r1242/settings-auto-hide.cjs'),
    ('r1241-navigation-ui', 'tests/r1241/navigation-ui.cjs'),
    ('r1241-navigation-state', 'tests/r1241/navigation-state.cjs'),
    ('r1241-intro-preload', 'tests/r1241/intro-preload.cjs'),
    ('r1241-frequency-set-backup', 'tests/r1241/frequency-set-backup.cjs'),
    ('r1241-frequency-save-lock', 'tests/r1241/frequency-set-controlled.cjs'),
    ('frequency-help', 'tests/frequency-help/contract.cjs'),
    ('seyir-controls', 'tests/seyir-controls/contract.cjs'),
    ('tefekkur-help', 'tests/tefekkur-help/contract.cjs'),
    ('frequency-screenshot-fit', 'tests/frequency-screenshot-fit/contract.cjs'),
    ('saver-mouse-idle', 'tests/screensaver-mouse/contract.cjs'),
    ('dashboard-tab-style', 'tests/dashboard-style/contract.cjs'),
    ('r1237-lower-statistics', 'tests/lower-stats/contract.cjs'),
    ('r1235-frequency-fit-center', 'tests/ui-audit/frequency-fit-center.cjs'),
    ('r1234-klasik-feyz', 'tests/ui-audit/klasik-feyz-accessibility.cjs'),
    ('r1234-onboarding', 'tests/ui-audit/onboarding-accessibility.cjs'),
    ('r1234-search-readability', 'tests/ui-audit/search-readability.cjs'),
    ('r1233-audit-regressions', 'tests/r1233/audit-regressions.cjs'),
    ('r1233-ui-source', 'tests/r1233/ui-source.cjs'),
    ('r1233-integrity-network', 'tests/r1233/integrity-network.cjs'),
    ('r1233-collector-state', 'tests/r1233/collector-state.cjs'),
    ('r1230-module-syntax', 'tests/r1230/release-js-syntax.cjs'),
    # Retired feature contracts are replaced by removal/owner and packaging checks.
    ('cymatics-removal', 'tests/cymatics-removal/contract.cjs'),
    ('cymatics-removal-finalizer', 'tests/cymatics-removal/finalizer.cjs'),
    ('cymatics-removal-native-shape', 'tests/cymatics-removal/browser-source.cjs'),
    ('r1230-signal-visualizer', 'tests/visualizer/contract.cjs'),
    ('r1230-binaural-profile', 'tests/binaural-profile/contract.cjs'),
    ('r1230-frequency-settings', 'tests/frequency-effects/settings.cjs'),
    ('r1230-frequency-dsp', 'tests/frequency-effects/dsp-contract.cjs'),
    ('r1230-frequency-engine', 'tests/r1121/frequency-engine-contract.cjs'),
    ('r1230-frequency-onset', 'tests/r1122/frequency-onset-contract.cjs'),
    ('r1230-frequency-handoff', 'tests/r1121/frequency-handoff-contract.cjs'),
    ('r1230-frequency-handoff-historic', 'tests/r1121/frequency-handoff-regressions.cjs'),
    ('r1227-completion-haptics', 'tests/r1227/completion-haptics.cjs'),
    ('r1227-current-timing', 'tests/r1227/current-timing.cjs'),
    ('r1227-direct-count', 'tests/r1227/direct-count.cjs'),
    ('r1225-repetition-upgrade', 'tests/r1225/repetition-upgrade.cjs'),
    ('r1225-recording-races', 'tests/r1225/recording-races.cjs'),
    ('r1225-repetition-validation', 'tests/r1225/repetition-validation.cjs'),
    ('r1225-delail-errors', 'tests/r1225/delail-errors.cjs'),
    ('r1225-modal-lifecycle', 'tests/r1225/modal-lifecycle.cjs'),
    ('r1219-reading-navigation', 'tests/r1219/reading-navigation.cjs'),
    ('r1219-vikaye-continuation', 'tests/r1219/vikaye-continuation.cjs'),
    ('r1219-atlas-keyboard', 'tests/r1219/atlas-keyboard-contract.cjs'),
    ('r1215-atlas', 'tests/r1215/atlas-contract.cjs'),
    ('r1215-stability', 'tests/r1215/stability.cjs'),
    ('r1215-audio-races', 'tests/r1215-audio-races.cjs'),
    ('r1348-okuma-kayit-yedek', 'tests/r1348/okuma-kayit-yedek.cjs'),
    ('r1215-premium-layout', 'tests/r1215/premium-layout.cjs'),
    ('r1215-cinematic', 'tests/r1215/cinematic.cjs'),
    ('r1215-home-private', 'tests/r1215/home-private-contract.cjs'),
    ('practice-owner', 'tests/r1211/practice-owner.cjs'),
    ('session-access', 'tests/r1211/session-access.cjs'),
    ('ebced-values-and-restore', 'tests/r1191/ebced-journey-contract.cjs'),
    ('target-intent', 'tests/r1194/target-intent.cjs'),
    ('journey-permissions', 'tests/r1191/journey-permissions.cjs'),
    ('restart-session', 'tests/r1191/restart-session.cjs'),
    ('restart-journey', 'tests/r1191/restart-journey.cjs'),
    ('restart-states', 'tests/r1192/restart-states.cjs'),
    ('saver-state', 'tests/r1194/saver-state.cjs'),
    ('saver-actions', 'tests/r1193/card-actions.cjs'),
    ('dock-restore', 'tests/r1198/dock-restore.cjs'),
    ('lock-state', 'tests/r1210/lock-state.cjs'),
    ('mini-door-audio', 'tests/r1210/mini-door-audio.cjs'),
    ('practice-flow', 'tests/r1213/practice-flow.cjs'),
    ('saver-content', 'tests/r1213/saver-content.cjs'),
    ('update-offline', 'tests/r1213/update-offline.cjs'),
]
# Retain transport and audio invariants that remain relevant to the current
# native owners. Retired r1149 visual-selector suites are not called current UI.
INHERITED_SUITES = [
    ('r1231-cross-control-pause', 'tests/r1062/dhikr-pause-scope.cjs'),
    ('r1231-smart-dock-resume', 'tests/r1088/dock-resume.cjs'),
    ('r1231-pending-stop-holds', 'tests/r1074/session-holds.cjs'),
    ('r1231-resume-labels', 'tests/r1124/global-pause-feedback.cjs'),
    ('dhikr-lifecycle', 'tests/r1121/dhikr-lifecycle-contract.cjs'),
    ('dhikr-source', 'tests/r1121/dhikr-source-regressions.cjs'),
    ('navigation-routing', 'tests/r1122/dhikr-navigation-route-contract.cjs'),
    ('media-fallback', 'tests/r1124/media-fallback-contract.cjs'),
    ('delail-recorded', 'tests/r1128/delail-recorded-contract.cjs'),
    ('delail-tts', 'tests/r1128/delail-tts-lifecycle.cjs'),
]

# Keep new audio/graphics native evidence in the mandatory full release gate.
# These suites run sequentially, apart from the parallel source contracts.
NATIVE_BROWSER_SUITES = [
    ('r1280-navigation-readability-native', 'tests/r1280/navigation-readability.cjs'),
    ('r1281-defaults-reset-native', 'tests/r1281/defaults-reset.cjs'),
    ('r1282-android-notices-native', 'tests/r1282/android-notices.cjs'),
    ('r1284-root-has-native', 'tests/r1284/root-has-browser.cjs'),
    ('r1287-berhet-tab-gems-native', 'tests/r1287/berhet-tab-gems.cjs'),
    ('r1288-jewel-fit-native', 'tests/r1288/jewel-fit.cjs'),
    ('r1289-settings-panel-native', 'tests/r1289/settings-panel.cjs'),
    ('r1290-tefekkur-layout-native', 'tests/r1290/tefekkur-layout.cjs'),
    ('r1292-berhet-polish-native', 'tests/r1292/berhet-polish.cjs'),
    ('r1300-okuma-tekrar-native', 'tests/r1300/okuma-tekrar.cjs'),
    ('r1301-hizb-arapca-native', 'tests/r1301/hizb-arapca.cjs'),
    ('r1302-celcelutiye-native', 'tests/r1302/celcelutiye.cjs'),
    ('r1303-phone-speech-native', 'tests/r1303/phone-speech.cjs'),
    ('r1306-mezcelin-recording-native', 'tests/r1306/mezcelin-recording.cjs'),
    ('r1307-mezcelin-cark-native', 'tests/r1307/mezcelin-cark.cjs'),
    ('r1307-celcelutiye-pause-native', 'tests/r1307/celcelutiye-pause.cjs'),
    ('r1307-evrensel-kontrol-native', 'tests/r1307/evrensel-kontrol.cjs'),
    ('r1308-mezcelin-cark-ekran-native', 'tests/r1308/mezcelin-cark-ekran.cjs'),
    ('r1309-secim-ortala-native', 'tests/r1309/secim-ortala.cjs'),
    ('r1310-seriu-duzen-native', 'tests/r1310/seriu-duzen.cjs'),
    ('r1311-seriu-ebced-native', 'tests/r1311/seriu-ebced.cjs'),
    ('r1312-titreme-native', 'tests/r1312/titreme.cjs'),
    ('r1313-devrulala-kayit-native', 'tests/r1313/devrulala-kayit.cjs'),
    ('r1314-tek-dugme-native', 'tests/r1314/tek-dugme.cjs'),
    ('r1315-duzen-native', 'tests/r1315/duzen.cjs'),
    ('r1315-sorumluluk-kapisi-native', 'tests/r1315/sorumluluk-kapisi.cjs'),
    ('r1316-ceviri-native', 'tests/r1316/ceviri.cjs'),
    ('r1317-anlam-native', 'tests/r1317/anlam.cjs'),
    ('r1318-delail-kart-native', 'tests/r1318/delail-kart.cjs'),
    ('r1319-delail-arapca-native', 'tests/r1319/delail-arapca.cjs'),
    ('r1320-tek-kart-native', 'tests/r1320/tek-kart.cjs'),
    ('r1321-duzeltme-native', 'tests/r1321/duzeltme.cjs'),
    ('r1322-sade-native', 'tests/r1322/sade.cjs'),
    ('r1323-okuma-ekrani-native', 'tests/r1323/okuma-ekrani.cjs'),
    ('r1325-duraklat-devam-native', 'tests/r1325/duraklat-devam.cjs'),
    ('r1326-ses-odagi-native', 'tests/r1326/ses-odagi.cjs'),
    ('r1328-acilis-ses-soz-native', 'tests/r1328/acilis-ses-soz.cjs'),
    ('r1331-surum-notlari-native', 'tests/r1331/surum-notlari.cjs'),
    ('r1332-ses-islev-native', 'tests/r1332/ses-islev.cjs'),
    ('r1333-delail-notlar-native', 'tests/r1333/delail-notlar.cjs'),
    ('r1334-kapi-melek-native', 'tests/r1334/kapi-melek.cjs'),
    ('r1335-ikon-tas-genislik-native', 'tests/r1335/ikon-tas-genislik.cjs'),
    ('r1336-webp-kayipsiz-native', 'tests/r1336/webp-kayipsiz.cjs'),
    ('r1337-arapca-dil-kodu-native', 'tests/r1337/arapca-dil-kodu.cjs'),
    ('r1338-acik-hatalar-native', 'tests/r1338/acik-hatalar.cjs'),
    ('r1339-okuma-dili-native', 'tests/r1339/okuma-dili.cjs'),
    ('r1340-frekans-20k-native', 'tests/r1340/frekans-20k.cjs'),
    ('r1341-okuma-kartlari-native', 'tests/r1341/okuma-kartlari.cjs'),
    ('r1342-tas-basliklar-native', 'tests/r1342/tas-basliklar.cjs'),
    ('r1343-kilit-okuma-native', 'tests/r1343/kilit-okuma.cjs'),
    ('r1344-uyanik-native', 'tests/r1344/uyanik.cjs'),
    ('r1345-oynatici-duzen-native', 'tests/r1345/oynatici-duzen.cjs'),
    ('r1346-oynatici-yer-native', 'tests/r1346/oynatici-yer.cjs'),
    ('r1347-premium-taslar-native', 'tests/r1347/premium-taslar.cjs'),
    ('r1348-esma-panel-ipucu-native', 'tests/r1348/esma-panel-ipucu.cjs'),
    ('r1349-tovbe-oneri-native', 'tests/r1349/tovbe-oneri.cjs'),
    ('r1350-liste-secim-native', 'tests/r1350/liste-secim.cjs'),
    ('r1351-mezcelin-ikili-native', 'tests/r1351/mezcelin-ikili.cjs'),
    ('r1352-hedef-oturumu-native', 'tests/r1352/hedef-oturumu.cjs'),
    ('r1353-sifa-salavati-native', 'tests/r1353/sifa-salavati.cjs'),
    ('r1354-tekke-uzun-metin-native', 'tests/r1354/tekke-uzun-metin.cjs'),
    ('r1355-tekke-titreme-native', 'tests/r1355/tekke-titreme.cjs'),
    ('r1356-tekke-gorunen-yukseklik-native', 'tests/r1356/tekke-gorunen-yukseklik.cjs'),
    ('r1358-tekke-alt-sayfa-native', 'tests/r1358/tekke-alt-sayfa.cjs'),
    ('r1359-sure-carki-native', 'tests/r1359/sure-carki.cjs'),
    ('r1360-sure-on-plan-native', 'tests/r1360/sure-on-plan.cjs'),
    ('r1362-kaldigin-yer-native', 'tests/r1362/kaldigin-yer.cjs'),
    ('r1363-sukun-ai-native', 'tests/r1363/sukun-ai.cjs'),
    ('r1364-okuma-dili-native', 'tests/r1364/okuma-dili.cjs'),
    ('r1365-arapca-meal-native', 'tests/r1365/arapca-meal.cjs'),
    ('mobile-practice-home', 'tests/r1275/home-practice.cjs'),
    ('wheel-audio-status', 'tests/r1275/wheel.cjs'),
    ('player-control-layout', 'tests/r1276/player-layout.cjs'),
    ('wheel-sound-mixer', 'tests/r1276/wheel-mix.cjs'),
    ('wheel-sound-layout', 'tests/r1276/wheel-visual.cjs'),
    ('first-visit-choices', 'tests/r1275/onboarding.cjs'),
    ('first-visit-pending-recovery', 'tests/r1270/recovery-startup-browser.cjs'),
    ('journal-backup-native', 'tests/r1272/journal-backup.cjs'),
    ('short-voice-recording-native', 'tests/r1274/short-voice-browser.cjs'),
    ('tekke-keyboard-native', 'tests/r1274/tekke-keyboard.cjs'),
    ('r1249-buzurk-native', 'tests/r1249/buzurk-browser.cjs'),
    ('source-heading-native', 'tests/source-heading/browser.cjs'),
    ('tefekkur-glass-native', 'tests/tefekkur-glass/browser.cjs'),
    ('arrangement-fit-native', 'tests/arrangement-fit/browser.cjs'),
    ('wheel-heading-native', 'tests/wheel-select/browser.cjs'),
    ('frequency-help-native', 'tests/frequency-help/browser.cjs'),
    ('seyir-controls-native', 'tests/seyir-controls/browser.cjs'),
    ('tefekkur-help-native', 'tests/tefekkur-help/browser.cjs'),
    ('frequency-screenshot-fit-native', 'tests/frequency-screenshot-fit/browser.cjs'),
    ('saver-mouse-idle-native', 'tests/screensaver-mouse/browser.cjs'),
    ('dashboard-tab-style-native', 'tests/dashboard-style/browser.cjs'),
    ('r1231-media-wheel-native', 'tests/r1124/media-wheel-native-browser.cjs'),
    ('r1231-session-transitions-native', 'tests/r1070/session-transition-matrix.cjs'),
    ('cymatics-removal-native', 'tests/cymatics-removal/browser.cjs'),
    ('r1230-signal-visualizer-native', 'tests/visualizer/browser.cjs'),
    ('r1230-frequency-dsp-native', 'tests/frequency-effects/dsp-browser.cjs'),
]
NATIVE_BROWSER_NAMES = {name for name, _ in NATIVE_BROWSER_SUITES} | {'native-upgrade-offline'}

def digest(file):
    return hashlib.sha256(file.read_bytes()).hexdigest()

def source_files():
    paths = {ROOT / name for name in ['index.html', 'nero.html', 'sw.js', 'version.txt',
             'manifest.webmanifest', 'sukun-latest.json', 'surumler.json']}
    for folder in ['assets/runtime', 'css', 'js', 'tests', '.github/workflows']:
        paths.update(p for p in (ROOT / folder).rglob('*') if p.is_file() and
                     p.suffix in ['.js', '.cjs', '.css', '.py', '.yml', '.json', '.html'] and
                     'evidence' not in p.parts and '__pycache__' not in p.parts)
    return {str(p.relative_to(ROOT)): digest(p) for p in sorted(paths) if p.exists()}


def visual_required_sources(suite):
    required = {'nero.html', f'tests/{suite}/managed-preview.html'}
    class Assets(HTMLParser):
        def handle_starttag(self, tag, attrs):
            attrs = dict(attrs)
            if tag != 'script' and not (tag == 'link' and attrs.get('rel') == 'stylesheet'):
                return
            url = attrs.get('src' if tag == 'script' else 'href', '')
            if url and not urlsplit(url).scheme and not url.startswith('//'):
                required.add(urlsplit(urljoin('http://fixture/nero.html', url)).path.lstrip('/'))
    Assets().feed((ROOT / 'nero.html').read_text())
    return required


def validate_visual_evidence(evidence, suite):
    assert isinstance(evidence, dict)
    count = 4 if suite == 'tefekkur-glass' else 2
    assert all(type(evidence[key]) is int and evidence[key] == count for key in ['expectedChecks', 'total', 'passed'])
    assert all(evidence.get(key) is True for key in ['allPassed', 'browserExecuted', 'sourceUnchanged', 'servedHashesValid'])
    assert not evidence.get('error') and not evidence.get('fatal')
    required = visual_required_sources(suite)
    expected = required | {'index.html', f'tests/{suite}/browser.cjs', 'tests/r1064/browser-fixture.cjs', 'tests/r1213/visual-evidence.cjs'}
    assert set(evidence['sources']) == expected
    assert evidence['sources'] == {name: digest(ROOT / name) for name in expected}
    assert set(evidence['requiredSources']) == required and len(evidence['requiredSources']) == len(required)
    browsers = evidence['browserEvidence'] if suite == 'tefekkur-glass' else [evidence['evidence']]
    assert len(browsers) == (2 if suite == 'tefekkur-glass' else 1)
    for browser in browsers:
        assert browser['pageErrors'] == []
        assert not any(re.search(r'integrity|digest|\bSRI\b|Content Security Policy', error, re.I) for error in browser['consoleErrors'])
        assert all(browser['served'][name]['sha256'] == evidence['sources'][name] for name in required)
    if suite == 'arrangement-fit':
        matrices = evidence['reports']
        assert len(matrices) == 2 and {r['mode'] for r in matrices} == {'berhet', 'esma'}
        assert all(r.get('allPassed') is True and not r.get('error') and r['cases'] == len(r['results']) == 36 and r['nativeKeyboard'] is True and r['forcedColors'] is True and r['keyboardCycles'] == 3 and r['stateUnchanged'] is True and r['content']['explanations'] == 3 and r['content']['actions'] == 4 and r['content']['planCells'] == 6 and r['content']['steps'] == 5 and bool(r['content']['longZikir']) and all(c['ok'] is True and len(c['rows']) >= 40 and all(x['ok'] is True and not x['bad'] for x in c['rows']) for c in r['results']) for r in matrices)
        return
    if suite == 'wheel-select':
        matrices = evidence['reports']
        assert all(r['keyboardCycles'] == 3 and r['forcedColors'] is True for r in matrices)
        matrix_count = 71
    else:
        assert len(evidence['results']) == 4
        matrices = [r['report'] for r in evidence['results'] if 'report' in r]
        accessibility = [r for r in evidence['results'] if 'report' not in r]
        assert len(accessibility) == 2 and {r['mode'] for r in accessibility} == {'berhet', 'esma'}
        assert all(all(r.get(key) is True for key in ['reducedMotion', 'forcedColors', 'keyboardFocus']) for r in accessibility)
        matrix_count = 68
    assert len(matrices) == 2 and {r['mode'] for r in matrices} == {'berhet', 'esma'}
    assert all(r.get('allPassed') is True and not r.get('error') and r['total'] == len(r['results']) == matrix_count and
               all(check.get('passed') is True for check in r['results']) for r in matrices)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, required=True)
    parser.add_argument('--scope', choices=['source', 'node', 'full'], default='full')
    parser.add_argument('--upgrade-baseline', type=Path)
    parser.add_argument('--jobs', type=int, choices=[1, 2, 3], default=3)
    args = parser.parse_args()
    out = args.output.resolve()
    assert not out.is_relative_to(ROOT), 'Write fresh evidence outside the candidate checkout'
    assert not out.exists() or not any(out.iterdir()), 'Evidence directory must be new or empty'
    out.mkdir(parents=True, exist_ok=True)
    build = (ROOT / 'version.txt').read_text().strip()
    assert re.fullmatch(r'r\d+', build), 'Invalid release identity'
    if args.scope != 'source':
        assert int(build[1:]) >= 1213, 'Current acceptance requires the modern r1213+ contract'
    before = source_files()
    commands = [(name, ['node', file]) for name, file in SOURCE_SUITES]
    commands.append(('site-zip-backup', ['node', 'tests/r1027/site-backup-regression.cjs', str(ROOT), str(out / 'site-zip-backup.json')]))
    commands.append(('shell-consolidation', ['python3', 'tests/r1215/shell-consolidation.py']))
    commands.append(('visual-evidence-negative', ['python3', 'tests/r1213/visual-evidence-test.py']))
    commands += [(name, ['node', file, str(ROOT), str(out / (name + '.json'))])
                 for name, file in INHERITED_SUITES]
    if args.scope != 'source':
        commands += [('release-integrity', ['node', 'tools/release-integrity.cjs', str(ROOT)]),
                     ('health-marker', ['node', 'tests/r1120/health-marker-bytes.cjs', str(ROOT), str(out / 'health-marker.json')])]
    if args.scope == 'full':
        assert args.upgrade_baseline, 'Native upgrade baseline is mandatory'
        baseline = args.upgrade_baseline.resolve()
        baseline_build = (baseline / 'version.txt').read_text().strip()
        assert re.fullmatch(r'r\d+', baseline_build) and int(baseline_build[1:]) < int(build[1:])
        commands += [(name, ['node', file, str(ROOT), str(out / (name + '.json'))]) for name, file in NATIVE_BROWSER_SUITES]
        commands += [('native-upgrade-offline', ['node', 'tests/r1213/release-upgrade-browser.cjs', str(ROOT), str(baseline), str(out / 'native-upgrade-offline.json')])]
    for name, command in commands:
        assert (ROOT / command[1]).is_file(), 'Missing required suite: ' + command[1]
    report = {'build': build, 'scope': args.scope, 'commit': subprocess.check_output(
        ['git', 'rev-parse', 'HEAD'], cwd=ROOT, text=True).strip(), 'sourceSha256': digest(ROOT / 'nero.html'),
        'startedAt': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'checks': [],
        'limitations': ['Source suites use actual shipped functions with controlled DOM/storage/audio seams.',
                       'Full scope includes native Linux Chromium worker tests; no physical Android/iOS or acoustic acceptance.',
                       'Responsive visual inspection is recorded separately; source checks do not certify pixel layout.']}

    def execute(item):
        name, command = item
        started = time.monotonic()
        try:
            result = subprocess.run(command, cwd=ROOT, capture_output=True, text=True,
                                    timeout=600 if name in NATIVE_BROWSER_NAMES else 180)
            code, stdout, stderr = result.returncode, result.stdout, result.stderr
        except subprocess.TimeoutExpired as error:
            code, stdout, stderr = 'timeout', str(error.stdout or ''), str(error.stderr or '')
        row = {'name': name, 'command': command, 'exitCode': code, 'seconds': round(time.monotonic() - started, 3),
               'stdout': stdout[-20000:], 'stderr': stderr[-12000:]}
        evidence_path = out / (name + '.json')
        if name == 'source-heading-native' and code == 0:
            try:
                evidence = json.loads(evidence_path.read_text())
                assert evidence['expectedChecks'] == evidence['total'] == evidence['passed'] == 16
                assert evidence.get('browserExecuted') is True and evidence.get('allPassed') is True
                assert len(evidence['results']) == 16 and not evidence.get('error')
            except (OSError, ValueError, KeyError, AssertionError) as error:
                row['exitCode'] = 'invalid-evidence'
                row['evidenceError'] = str(error)
        if name in {'arrangement-fit-native', 'wheel-heading-native', 'tefekkur-glass-native'} and code == 0:
            try:
                evidence = json.loads(evidence_path.read_text())
                validate_visual_evidence(evidence, {'arrangement-fit-native':'arrangement-fit','wheel-heading-native':'wheel-select','tefekkur-glass-native':'tefekkur-glass'}[name])
            except (OSError, ValueError, KeyError, AssertionError, TypeError, AttributeError) as error:
                row['exitCode'] = 'invalid-evidence'
                row['evidenceError'] = str(error)
        if name == 'native-upgrade-offline' and code == 0:
            try:
                evidence = json.loads(evidence_path.read_text())
                assert evidence['expectedChecks'] == evidence['passed'] == 8 and not evidence.get('fatal')
            except (OSError, ValueError, KeyError, AssertionError) as error:
                row['exitCode'] = 'invalid-evidence'
                row['evidenceError'] = str(error)
        if name == 'cymatics-removal-native' and code == 0:
            try:
                evidence = json.loads(evidence_path.read_text())
                expected = 18
                assert evidence['expectedChecks'] == evidence['total'] == evidence['passed'] == expected
                assert evidence.get('browserExecuted') is True and evidence.get('allPassed') is True
                assert evidence.get('sourceUnchanged') is True and evidence.get('testUnchanged') is True
                assert evidence.get('servedHashesValid') is True and not evidence.get('fatal')
            except (OSError, ValueError, KeyError, AssertionError) as error:
                row['exitCode'] = 'invalid-evidence'
                row['evidenceError'] = str(error)
        if name == 'seyir-controls-native' and code == 0:
            try:
                evidence = json.loads(evidence_path.read_text())
                assert evidence['expectedChecks'] == evidence['total'] == evidence['passed'] == 31
                assert evidence.get('browserExecuted') is True and evidence.get('allPassed') is True
                assert evidence.get('sourceUnchanged') is True and evidence.get('testUnchanged') is True
                assert evidence.get('servedHashesValid') is True and not evidence.get('fatal')
            except (OSError, ValueError, KeyError, AssertionError) as error:
                row['exitCode'] = 'invalid-evidence'
                row['evidenceError'] = str(error)
        if name == 'frequency-help-native' and code == 0:
            try:
                evidence = json.loads(evidence_path.read_text())
                assert evidence['expectedChecks'] == evidence['total'] == evidence['passed'] == 56
                assert evidence.get('browserExecuted') is True and evidence.get('allPassed') is True
                assert evidence.get('sourceUnchanged') is True and evidence.get('testUnchanged') is True
                assert not evidence.get('fatal')
            except (OSError, ValueError, KeyError, AssertionError) as error:
                row['exitCode'] = 'invalid-evidence'
                row['evidenceError'] = str(error)
        if name == 'tefekkur-help-native' and code == 0:
            try:
                evidence = json.loads(evidence_path.read_text())
                assert evidence['expectedChecks'] == evidence['total'] == evidence['passed'] == 10
                assert evidence.get('allPassed') is True and evidence.get('sourceUnchanged') is True
            except (OSError, ValueError, KeyError, AssertionError) as error:
                row['exitCode'] = 'invalid-evidence'
                row['evidenceError'] = str(error)
        if (name.startswith('r1231-') or name == 'frequency-screenshot-fit-native') and name in NATIVE_BROWSER_NAMES and code == 0:
            try:
                evidence = json.loads(evidence_path.read_text())
                assert evidence.get('allPassed') is True and evidence.get('total', 0) > 0 and not evidence.get('fatal')
            except (OSError, ValueError, KeyError, AssertionError) as error:
                row['exitCode'] = 'invalid-evidence'
                row['evidenceError'] = str(error)
        print(f'{name}: {row["exitCode"]}', flush=True)
        if row['exitCode'] != 0:
            print(row['stdout'][-3000:] + row['stderr'][-3000:], flush=True)
        return row

    # Keep native audio/graphics and update timing independent of concurrent workloads.
    ordinary = [item for item in commands if item[0] not in NATIVE_BROWSER_NAMES]
    with concurrent.futures.ThreadPoolExecutor(max_workers=args.jobs) as pool:
        report['checks'] = list(pool.map(execute, ordinary))
    for item in commands:
        if item[0] in NATIVE_BROWSER_NAMES:
            row = execute(item)
            report['checks'].append(row)
            # New visual gates run first and fail closed before expensive audio
            # and upgrade suites. A stopped run can never claim full acceptance.
            if item[0] in {'source-heading-native', 'arrangement-fit-native', 'tefekkur-glass-native', 'wheel-heading-native'} and row['exitCode'] != 0:
                break
    report['passed'] = sum(row['exitCode'] == 0 for row in report['checks'])
    report['total'] = len(commands)
    report['sourceUnchanged'] = before == source_files()
    report['sourceHashes'] = before
    report['completeAcceptance'] = args.scope == 'full' and report['passed'] == report['total'] and report['sourceUnchanged']
    report['finishedAt'] = time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())
    (out / 'current-summary.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
    print(json.dumps({key: report[key] for key in ['build', 'scope', 'passed', 'total', 'sourceUnchanged', 'completeAcceptance']}))
    return 0 if report['passed'] == report['total'] and report['sourceUnchanged'] else 1

if __name__ == '__main__':
    raise SystemExit(main())
