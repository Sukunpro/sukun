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
    }

    /** A new document starts without a session; the old port is no longer trusted. */
    void disconnected() {
        WebMessagePort old = current;
        current = null;
        if (old != null) old.close();
        setWanted(false);
    }

    void visibility(boolean shown) {
        visible = shown;
        // A start refused while the screen was off is retried once the user returns.
        if (shown && wanted && !PlaybackService.isRunning()) start();
    }

    void close() { disconnected(); }

    private void handle(String raw) {
        if (raw == null || raw.length() > 256) return;
        try {
            JSONObject message = new JSONObject(raw);
            if (!"playback".equals(message.optString("type"))) return;
            setWanted(message.getBoolean("playing"));
        } catch (JSONException ignored) {
            // Malformed packets are ignored; only the boolean above is accepted.
        }
    }

    private void setWanted(boolean playing) {
        wanted = playing;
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
