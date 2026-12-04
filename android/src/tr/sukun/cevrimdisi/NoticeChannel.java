package tr.sukun.cevrimdisi;

import android.net.Uri;
import android.webkit.WebMessage;
import android.webkit.WebMessagePort;
import android.webkit.WebView;
import java.util.LinkedHashSet;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Two-way channel for phone notifications, posted only to the packaged origin
 * like the export and playback channels. The page sends its settings and the
 * notices it computed; the host answers with the permission state and tells
 * the page which notice the user opened. Messages arrive on the UI thread.
 */
final class NoticeChannel {
    private static final int MAX_MESSAGE = 600_000;
    private final MainActivity activity;
    private WebMessagePort current;
    private String pendingOpen;

    NoticeChannel(MainActivity activity) { this.activity = activity; }

    void connect(WebView view) {
        if (current != null) return;
        WebMessagePort[] ports = view.createWebMessageChannel();
        current = ports[0];
        current.setWebMessageCallback(new WebMessagePort.WebMessageCallback() {
            @Override public void onMessage(WebMessagePort source, WebMessage message) {
                if (source == current && message != null) handle(message.getData());
            }
        });
        // r1295: a new page starts quiet-free; it asks again if a dhikr is still playing.
        CallQuiet.end(activity);
        view.postWebMessage(new WebMessage("sukun-notices-v1", new WebMessagePort[]{ports[1]}),
                Uri.parse(LocalContent.ORIGIN));
    }

    /** A new document starts without a channel; the old port is no longer trusted. */
    void disconnected() {
        WebMessagePort old = current;
        current = null;
        if (old != null) old.close();
    }

    void close() { disconnected(); }

    /** The user tapped a notice; the page opens it once it is connected. */
    void open(String id) {
        if (!Notices.validId(id)) return;
        pendingOpen = id;
        flushOpen();
    }

    void sendStatus() {
        if (current != null) post(Notices.status(activity, activity.isAskingNoticePermission()));
    }

    private void handle(String raw) {
        if (raw == null || raw.length() > MAX_MESSAGE) return;
        JSONObject message;
        try {
            message = new JSONObject(raw);
        } catch (JSONException e) {
            return;
        }
        switch (message.optString("type")) {
            case "status":
                sendStatus();
                flushOpen();
                break;
            case "config":
                Notices.configure(activity, message);
                sendStatus();
                break;
            case "schedule":
                Notices.replaceSchedule(activity, message.optJSONArray("items"));
                sendStatus();
                break;
            case "hold":
                Notices.hold(activity, message.optLong("until", 0));
                break;
            case "calls":
                if (message.optBoolean("on", false)) CallQuiet.begin(activity, message.optString("mode", "all"));
                else CallQuiet.end(activity);
                break;
            case "calls-settings":
                CallQuiet.openSettings(activity);
                break;
            case "tts-settings":
                DeviceVoice.open(activity, false);
                break;
            case "tts-install":
                DeviceVoice.open(activity, true);
                break;
            case "post":
                Notices.postNow(activity, message.optJSONObject("item"));
                break;
            case "sync":
                Notices.keepOnly(activity, ids(message.optJSONArray("unread")));
                break;
            case "ack":
                Notices.acknowledge(activity, ids(message.optJSONArray("ids")));
                break;
            case "permission":
                activity.requestNoticePermission();
                break;
            case "settings":
                activity.openNoticeSettings();
                break;
            case "test":
                Notices.test(activity);
                sendStatus();
                break;
            default:
                // Unknown packets are ignored.
        }
    }

    private static Set<String> ids(JSONArray list) {
        Set<String> out = new LinkedHashSet<>();
        if (list == null) return out;
        for (int i = 0; i < list.length() && i < 600; i++) {
            String id = list.optString(i, null);
            if (Notices.validId(id)) out.add(id);
        }
        return out;
    }

    private void flushOpen() {
        if (current == null || pendingOpen == null) return;
        JSONObject packet = new JSONObject();
        try {
            packet.put("type", "open").put("id", pendingOpen);
            JSONObject item = Notices.findDelivered(activity, pendingOpen);
            if (item != null) packet.put("item", item);
        } catch (JSONException e) {
            return;
        }
        pendingOpen = null;
        post(packet);
    }

    private void post(JSONObject packet) {
        WebMessagePort port = current;
        if (port == null) return;
        try {
            port.postMessage(new WebMessage(packet.toString()));
        } catch (RuntimeException ignored) {
            // The page may be navigating; it asks for the status again when it reconnects.
        }
    }
}
