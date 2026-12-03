package tr.sukun.cevrimdisi;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import java.io.InputStream;
import java.util.regex.Pattern;
import android.media.MediaMetadata;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;

/**
 * r1296 · Kulaklık ve kilit ekranı denetimi. Zikir sürerken ya da duraklatılmışken
 * bir medya oturumu açık tutulur; kulaklığın (kablolu ya da Bluetooth) oynat/duraklat
 * tuşu, kilit ekranındaki ve bildirimdeki düğme sayfaya "play"/"pause" olarak iletilir.
 * Sayfa yalnız etkin mi, çalıyor mu ve ismin başlığını bildirir; başka veri gelmez.
 */
final class MediaControl {
    interface Sink { void send(String action); }

    private static MediaSession session;
    private static Sink sink;
    private static boolean active, playing;
    private static String title = "Sükûn", subtitle = "", line = "", artPath = "";
    private static Bitmap art;
    private static final Pattern ART = Pattern.compile("assets/scenes/[a-z0-9_/-]{1,80}\\.(webp|jpg|png)");

    private MediaControl() { }

    static void attach(Context c, Sink s) {
        sink = s;
        if (session != null) return;
        session = new MediaSession(c.getApplicationContext(), "Sukun");
        session.setCallback(new MediaSession.Callback() {
            @Override public void onPlay() { send("play"); }
            @Override public void onPause() { send("pause"); }
            @Override public void onStop() { send("pause"); }
        });
    }

    static void detach(Context c) {
        sink = null;
        update(c, false, false, title);
    }

    static void update(Context c, boolean isActive, boolean isPlaying, String name) {
        update(c, isActive, isPlaying, name, null, null, null);
    }

    private static String clip(String v, int n) { return v == null ? "" : v.length() > n ? v.substring(0, n) : v; }

    /**
     * r1297: kilit ekranında ismin kısa açıklaması, sayaç satırı ve zikrin o anki
     * arka plan görseli. Görsel yalnız uygulamanın kendi sahne dosyalarından okunur.
     */
    static void update(Context c, boolean isActive, boolean isPlaying, String name, String sub, String count, String scene) {
        active = isActive;
        playing = isActive && isPlaying;
        if (name != null && !name.isEmpty()) title = clip(name, 80);
        if (sub != null) subtitle = clip(sub, 120);
        if (count != null) line = clip(count, 40);
        if (scene != null && !scene.equals(artPath) && (scene.isEmpty() || ART.matcher(scene).matches())) {
            artPath = scene;
            art = null;
            if (!scene.isEmpty()) loadArt(c.getApplicationContext(), scene);
        }
        publish(c);
    }

    private static void loadArt(Context app, String path) {
        new Thread(() -> {
            Bitmap b = null;
            try {
                BitmapFactory.Options bounds = new BitmapFactory.Options();
                bounds.inJustDecodeBounds = true;
                try (InputStream in = app.getAssets().open("sukun/" + path)) {
                    BitmapFactory.decodeStream(in, null, bounds);
                }
                BitmapFactory.Options o = new BitmapFactory.Options();
                int sample = 1;
                while (Math.max(bounds.outWidth, bounds.outHeight) / (sample * 2) >= 720) sample *= 2;
                o.inSampleSize = sample;
                try (InputStream in = app.getAssets().open("sukun/" + path)) {
                    b = BitmapFactory.decodeStream(in, null, o);
                }
            } catch (Exception | OutOfMemoryError ignored) { }
            final Bitmap done = b;
            new android.os.Handler(android.os.Looper.getMainLooper()).post(() -> {
                if (path.equals(artPath)) { art = done; publish(app); }
            });
        }, "sukun-media-art").start();
    }

    private static void publish(Context c) {
        if (session == null) return;
        try {
            session.setPlaybackState(new PlaybackState.Builder()
                    .setActions(PlaybackState.ACTION_PLAY | PlaybackState.ACTION_PAUSE
                            | PlaybackState.ACTION_PLAY_PAUSE | PlaybackState.ACTION_STOP)
                    .setState(playing ? PlaybackState.STATE_PLAYING : PlaybackState.STATE_PAUSED,
                            PlaybackState.PLAYBACK_POSITION_UNKNOWN, playing ? 1f : 0f)
                    .build());
            MediaMetadata.Builder meta = new MediaMetadata.Builder()
                    .putString(MediaMetadata.METADATA_KEY_TITLE, title)
                    .putString(MediaMetadata.METADATA_KEY_ARTIST, subtitle.isEmpty() ? "Sükûn" : subtitle)
                    .putString(MediaMetadata.METADATA_KEY_ALBUM, line.isEmpty() ? "Sükûn" : "Sükûn · " + line)
                    .putString(MediaMetadata.METADATA_KEY_DISPLAY_TITLE, title)
                    .putString(MediaMetadata.METADATA_KEY_DISPLAY_SUBTITLE, subtitle.isEmpty() ? "Sükûn" : subtitle)
                    .putString(MediaMetadata.METADATA_KEY_DISPLAY_DESCRIPTION, line);
            if (art != null) {
                meta.putBitmap(MediaMetadata.METADATA_KEY_ART, art);
                meta.putBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART, art);
            }
            session.setMetadata(meta.build());
            session.setActive(active);
        } catch (RuntimeException ignored) { }
        PlaybackService.refresh(c);
    }

    static MediaSession.Token token() { return session == null || !active ? null : session.getSessionToken(); }
    static boolean playing() { return playing; }
    static String title() { return title; }
    static void toggle() { send(playing ? "pause" : "play"); }

    private static void send(String action) {
        Sink s = sink;
        if (s != null) s.send(action);
    }
}
