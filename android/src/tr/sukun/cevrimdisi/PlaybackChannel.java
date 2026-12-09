package tr.sukun.cevrimdisi;

import android.content.Intent;
import android.net.Uri;
import android.webkit.WebMessage;
import android.webkit.WebMessagePort;
import android.webkit.WebView;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Receives one bit from the trusted main frame: whether a playback session is
 * active. Messages arrive on the UI thread through a port that is posted only
 * to the packaged origin, like the export channel.
 */
final class PlaybackChannel {
    private final MainActivity activity;
    private WebMessagePort current;
    private boolean wanted;
    private boolean visible;
    /** False after the first page of this process has connected. */
    private static boolean freshProcess = true;

    PlaybackChannel(MainActivity activity) { this.activity = activity; }

    void connect(WebView view) {
        if (current != null) return;
        WebMessagePort[] ports = view.createWebMessageChannel();
        current = ports[0];
        current.setWebMessageCallback(new WebMessagePort.WebMessageCallback() {
            @Override public void onMessage(WebMessagePort source, WebMessage message) {
                if (source == current && message != null) handle(message.getData());
            }
        });
        view.postWebMessage(new WebMessage("sukun-playback-v1", new WebMessagePort[]{ports[1]}),
                Uri.parse(LocalContent.ORIGIN));
        // r1296: kulaklık / kilit ekranı tuşları bu sayfaya "media" paketi olarak gelir.
        MediaControl.attach(activity, action -> {
            WebMessagePort port = current;
            if (port == null) return;
            try {
                port.postMessage(new WebMessage(new JSONObject().put("type", "media").put("action", action).toString()));
            } catch (JSONException | IllegalStateException ignored) { }
        });
        sendRendererReceipt();
    }

    boolean wanted() { return wanted; }

    /**
     * If the previous page's renderer ended while a session was playing, tell the
     * reloaded page once, so "Ses neden durdu?" can name the cause. Only a time and
     * a crash flag are sent; receipts older than 12 hours are dropped.
     */
    private android.content.SharedPreferences prefs() {
        return activity.getSharedPreferences("sukun-android", android.content.Context.MODE_PRIVATE);
    }

    private void sendRendererReceipt() {
        android.content.SharedPreferences prefs = prefs();
        boolean fresh = freshProcess;
        freshProcess = false;
        long at = prefs.getLong("rendererGoneAt", 0L);
        boolean crashed = prefs.getBoolean("rendererCrashed", false);
        boolean killed = false;
        // A new process that finds the "left while playing" mark was ended by Android
        // in the background (the page itself never reported a stop).
        long left = prefs.getLong("playingLeftAt", 0L);
        if (at <= 0L && fresh && left > 0L) { at = left; killed = true; }
        prefs.edit().remove("rendererGoneAt").remove("rendererCrashed").remove("playingLeftAt").apply();
        if (at <= 0L) return;
        long age = System.currentTimeMillis() - at;
        if (age < 0L || age > 12L * 60L * 60L * 1000L || current == null) return;
        try {
            JSONObject receipt = new JSONObject()
                    .put("type", "renderer-gone").put("at", at).put("crashed", crashed).put("killed", killed);
            current.postMessage(new WebMessage(receipt.toString()));
        } catch (JSONException | IllegalStateException ignored) { }
    }

    /** A new document starts without a session; the old port is no longer trusted. */
    void disconnected() {
        WebMessagePort old = current;
        current = null;
        if (old != null) old.close();
        MediaControl.detach(activity);
        setWanted(false);
    }

    void visibility(boolean shown) {
        visible = shown;
        // Remember when the user left while a session was playing; if Android ends
        // the whole process in the background, the next start can say so.
        if (!shown && wanted) prefs().edit().putLong("playingLeftAt", System.currentTimeMillis()).apply();
        // A start refused while the screen was off is retried once the user returns.
        if (shown && wanted && !PlaybackService.isRunning()) start();
    }

    void close() { disconnected(); }

    private void handle(String raw) {
        if (raw == null || raw.length() > 1024) return;
        try {
            JSONObject message = new JSONObject(raw);
            if ("media-state".equals(message.optString("type"))) {
                MediaControl.update(activity, message.optBoolean("active", false),
                        message.optBoolean("playing", false), message.optString("title", ""),
                        message.optString("sub", ""), message.optString("count", ""), message.optString("art", ""));
                return;
            }
            if (!"playback".equals(message.optString("type"))) return;
            setWanted(message.getBoolean("playing"));
        } catch (JSONException ignored) {
            // Malformed packets are ignored; only the boolean above is accepted.
        }
    }

    private void setWanted(boolean playing) {
        wanted = playing;
        MediaControl.wanted(activity, playing);
        if (!playing) prefs().edit().remove("playingLeftAt").apply();
        if (playing) {
            if (!PlaybackService.isRunning() && visible) start();
        } else if (PlaybackService.isRunning()) {
            Intent stop = new Intent(activity, PlaybackService.class).setAction(PlaybackService.ACTION_STOP);
            try { activity.startService(stop); } catch (RuntimeException ignored) { }
        }
    }

    private void start() {
        activity.askNotificationsOnce();
        Intent start = new Intent(activity, PlaybackService.class).setAction(PlaybackService.ACTION_START);
        try {
            activity.startForegroundService(start);
        } catch (RuntimeException ignored) {
            // Not allowed right now (for example ForegroundServiceStartNotAllowedException);
            // visibility(true) retries when the activity is shown again.
        }
    }
}
