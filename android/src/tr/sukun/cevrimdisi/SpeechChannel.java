package tr.sukun.cevrimdisi;

import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import android.webkit.WebMessage;
import android.webkit.WebMessagePort;
import android.webkit.WebView;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * r1303: the page's speech goes to the phone's own text-to-speech engines.
 *
 * The WebView only sees the default engine. On many phones that engine (for
 * example Samsung's) has no Arabic voice even after the user installed Arabic
 * in Google's engine. This channel opens every installed engine, lists only
 * voices that are installed on the phone (no network voices), and speaks with
 * the engine that owns the chosen voice. Text never leaves the phone.
 */
final class SpeechChannel {
    private static final int MAX_MESSAGE = 200_000;
    private static final String GOOGLE = "com.google.android.tts";
    private final MainActivity activity;
    private final Handler main = new Handler(Looper.getMainLooper());
    private final Map<String, TextToSpeech> engines = new HashMap<>();
    private final Map<String, String> labels = new HashMap<>();
    private final Map<String, Voice> voices = new HashMap<>();
    private final Map<String, String> voiceEngine = new HashMap<>();
    private String defaultEngine = "";
    private int pendingInit = 0;
    private WebMessagePort current;
    private boolean started;

    SpeechChannel(MainActivity activity) { this.activity = activity; }

    void connect(WebView view) {
        if (current != null) return;
        WebMessagePort[] ports = view.createWebMessageChannel();
        current = ports[0];
        current.setWebMessageCallback(new WebMessagePort.WebMessageCallback() {
            @Override public void onMessage(WebMessagePort source, WebMessage message) {
                if (source == current && message != null) handle(message.getData());
            }
        });
        view.postWebMessage(new WebMessage("sukun-speech-v1", new WebMessagePort[]{ports[1]}),
                Uri.parse(LocalContent.ORIGIN));
        start();
    }

    void disconnected() {
        WebMessagePort old = current;
        current = null;
        stopAll();
        if (old != null) old.close();
    }

    void close() {
        disconnected();
        for (TextToSpeech t : engines.values()) {
            try { t.shutdown(); } catch (RuntimeException ignored) { }
        }
        engines.clear();
        started = false;
    }

    /** Open every installed engine once; the voice list is sent when all have answered. */
    private void start() {
        if (started) { sendVoices(); return; }
        started = true;
        final TextToSpeech probe = new TextToSpeech(activity, status -> { });
        List<TextToSpeech.EngineInfo> list;
        try {
            list = probe.getEngines();
            defaultEngine = String.valueOf(probe.getDefaultEngine());
        } catch (RuntimeException e) {
            list = new ArrayList<>();
        }
        try { probe.shutdown(); } catch (RuntimeException ignored) { }
        if (list.isEmpty()) {
            TextToSpeech.EngineInfo info = new TextToSpeech.EngineInfo();
            info.name = defaultEngine.isEmpty() ? null : defaultEngine;
            info.label = "";
            list.add(info);
        }
        pendingInit = list.size();
        for (TextToSpeech.EngineInfo info : list) {
            final String name = info.name == null ? "" : info.name;
            labels.put(name, info.label == null ? name : info.label);
            final TextToSpeech[] holder = new TextToSpeech[1];
            TextToSpeech.OnInitListener ready = status -> main.post(() -> {
                if (status == TextToSpeech.SUCCESS && holder[0] != null) {
                    holder[0].setOnUtteranceProgressListener(new Progress());
                    engines.put(name, holder[0]);
                } else if (holder[0] != null) {
                    try { holder[0].shutdown(); } catch (RuntimeException ignored) { }
                }
                if (--pendingInit <= 0) collectVoices();
            });
            try {
                holder[0] = name.isEmpty() ? new TextToSpeech(activity, ready) : new TextToSpeech(activity, ready, name);
            } catch (RuntimeException e) {
                if (--pendingInit <= 0) collectVoices();
            }
        }
    }

    private void collectVoices() {
        voices.clear();
        voiceEngine.clear();
        for (Map.Entry<String, TextToSpeech> e : engines.entrySet()) {
            Set<Voice> set;
            try { set = e.getValue().getVoices(); } catch (RuntimeException ex) { set = null; }
            if (set == null) continue;
            for (Voice v : set) {
                if (v == null || v.getLocale() == null) continue;
                if (v.isNetworkConnectionRequired()) continue;
                Set<String> features = v.getFeatures();
                if (features != null && features.contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)) continue;
                String id = e.getKey() + "|" + v.getName();
                voices.put(id, v);
                voiceEngine.put(id, e.getKey());
            }
        }
        sendVoices();
    }

    private void sendVoices() {
        JSONArray list = new JSONArray();
        try {
            for (Map.Entry<String, Voice> e : voices.entrySet()) {
                Voice v = e.getValue();
                String engine = voiceEngine.get(e.getKey());
                Locale l = v.getLocale();
                String lang = l.getLanguage() + (l.getCountry().isEmpty() ? "" : "-" + l.getCountry());
                String label = labels.get(engine);
                list.put(new JSONObject()
                        .put("id", e.getKey())
                        .put("name", (label == null || label.isEmpty() ? "" : label + " · ") + l.getDisplayName(Locale.forLanguageTag("tr")) + " · " + v.getName())
                        .put("lang", lang)
                        .put("engine", engine)
                        .put("quality", v.getQuality())
                        .put("default", engine != null && engine.equals(defaultEngine)));
            }
            post(new JSONObject().put("type", "voices").put("voices", list)
                    .put("defaultEngine", defaultEngine).put("engines", new JSONArray(engines.keySet())));
        } catch (JSONException ignored) { }
    }

    private void handle(String raw) {
        if (raw == null || raw.length() > MAX_MESSAGE) return;
        JSONObject m;
        try { m = new JSONObject(raw); } catch (JSONException e) { return; }
        switch (m.optString("type")) {
            case "voices":
                if (pendingInit <= 0 && started) collectVoices(); else start();
                break;
            case "speak":
                speak(m);
                break;
            case "cancel":
                stopAll();
                break;
            default:
        }
    }

    private void speak(JSONObject m) {
        final String id = m.optString("id");
        String text = m.optString("text");
        if (id.isEmpty() || text.isEmpty()) { send("error", id, "invalid-argument"); return; }
        String voiceId = m.optString("voice");
        String engine = voiceEngine.get(voiceId);
        Voice voice = voices.get(voiceId);
        if (voice == null) {
            String lang = m.optString("lang");
            String want = lang.replace('_', '-').toLowerCase(Locale.ROOT);
            String base = want.contains("-") ? want.substring(0, want.indexOf('-')) : want;
            // Prefer the default engine, then Google, then any engine with an installed voice.
            int best = -1;
            for (Map.Entry<String, Voice> e : voices.entrySet()) {
                Locale l = e.getValue().getLocale();
                if (!l.getLanguage().equalsIgnoreCase(base)) continue;
                String eng = voiceEngine.get(e.getKey());
                int score = (eng.equals(defaultEngine) ? 4 : 0) + (GOOGLE.equals(eng) ? 2 : 0) + (e.getValue().getQuality() >= Voice.QUALITY_HIGH ? 1 : 0);
                if (score > best) { best = score; voice = e.getValue(); engine = eng; }
            }
        }
        TextToSpeech tts = engine == null ? null : engines.get(engine);
        if (tts == null || voice == null) { send("error", id, "voice-unavailable"); return; }
        try {
            tts.setVoice(voice);
            tts.setSpeechRate((float) Math.max(0.1, Math.min(4.0, m.optDouble("rate", 1.0))));
            tts.setPitch((float) Math.max(0.1, Math.min(4.0, m.optDouble("pitch", 1.0))));
            Bundle params = new Bundle();
            params.putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME, (float) Math.max(0, Math.min(1, m.optDouble("volume", 1.0))));
            int max = TextToSpeech.getMaxSpeechInputLength() - 16;
            List<String> parts = split(text, max);
            for (int i = 0; i < parts.size(); i++) {
                String uid = i == parts.size() - 1 ? id : id + "#part" + i;
                int r = tts.speak(parts.get(i), i == 0 ? TextToSpeech.QUEUE_FLUSH : TextToSpeech.QUEUE_ADD, params, uid);
                if (r != TextToSpeech.SUCCESS) { send("error", id, "synthesis-failed"); return; }
            }
            for (Map.Entry<String, TextToSpeech> e : engines.entrySet()) {
                if (e.getValue() != tts) try { e.getValue().stop(); } catch (RuntimeException ignored) { }
            }
        } catch (RuntimeException e) {
            send("error", id, "synthesis-failed");
        }
    }

    private static List<String> split(String text, int max) {
        List<String> out = new ArrayList<>();
        String rest = text;
        while (rest.length() > max) {
            int cut = Math.max(rest.lastIndexOf(' ', max), rest.lastIndexOf('،', max));
            if (cut < max / 2) cut = max;
            out.add(rest.substring(0, cut));
            rest = rest.substring(cut).trim();
        }
        if (!rest.isEmpty()) out.add(rest);
        return out;
    }

    private void stopAll() {
        for (TextToSpeech t : engines.values()) {
            try { t.stop(); } catch (RuntimeException ignored) { }
        }
    }

    private final class Progress extends UtteranceProgressListener {
        @Override public void onStart(String id) {
            if (id != null && !id.contains("#part")) main.post(() -> send("start", id, null));
            else if (id != null && id.endsWith("#part0")) main.post(() -> send("start", id.substring(0, id.indexOf("#part")), null));
        }
        @Override public void onDone(String id) {
            if (id != null && !id.contains("#part")) main.post(() -> send("end", id, null));
        }
        @Override public void onError(String id) {
            if (id != null) main.post(() -> send("error", id.contains("#part") ? id.substring(0, id.indexOf("#part")) : id, "synthesis-failed"));
        }
        @Override public void onError(String id, int code) {
            if (id != null) main.post(() -> send("error", id.contains("#part") ? id.substring(0, id.indexOf("#part")) : id,
                    code == TextToSpeech.ERROR_NOT_INSTALLED_YET ? "voice-unavailable" : "synthesis-failed"));
        }
        @Override public void onStop(String id, boolean interrupted) {
            if (id != null && !id.contains("#part")) main.post(() -> send("error", id, "interrupted"));
        }
    }

    private void send(String type, String id, String error) {
        try {
            JSONObject p = new JSONObject().put("type", type).put("id", id == null ? "" : id);
            if (error != null) p.put("error", error);
            post(p);
        } catch (JSONException ignored) { }
    }

    private void post(JSONObject packet) {
        WebMessagePort port = current;
        if (port == null) return;
        try {
            port.postMessage(new WebMessage(packet.toString()));
        } catch (RuntimeException ignored) { }
    }
}
