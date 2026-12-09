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
    // r1326 · Ses odağı: başka bir uygulama (video, müzik, arama) sesi alınca sayfaya haber verilir.
    private static android.media.AudioManager audio;
    private static android.media.AudioFocusRequest focusRequest;
    private static boolean focusHeld, want;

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
        focus(c);
        PlaybackService.refresh(c);
    }

    /**
     * r1326 · Zikir ya da ses oturumu çalarken medya ses odağı istenir; oturum bitince bırakılır.
     * Duraklatılmış oturumda odak tutulur ki kısa süreli kayıptan (arama, sesli mesaj) sonra
     * Android odağı geri verdiğinde sayfa sürdürebilsin. "Kısma" (yol tarifi, okuyucu sesi)
     * bildirilmez; Sükûn'ün kendi cihaz sesi de bu türdendir.
     */
    private static void focus(Context c) {
        try {
            if (audio == null) audio = (android.media.AudioManager) c.getApplicationContext().getSystemService(Context.AUDIO_SERVICE);
            if (audio == null) return;
            if ((playing || want) && !focusHeld) {
                if (focusRequest == null) {
                    focusRequest = new android.media.AudioFocusRequest.Builder(android.media.AudioManager.AUDIOFOCUS_GAIN)
                            .setAudioAttributes(new android.media.AudioAttributes.Builder()
                                    .setUsage(android.media.AudioAttributes.USAGE_MEDIA)
                                    .setContentType(android.media.AudioAttributes.CONTENT_TYPE_MUSIC)
                                    .build())
                            .setWillPauseWhenDucked(false)
                            .setOnAudioFocusChangeListener(MediaControl::onFocus,
                                    new android.os.Handler(android.os.Looper.getMainLooper()))
                            .build();
                }
                focusHeld = audio.requestAudioFocus(focusRequest) == android.media.AudioManager.AUDIOFOCUS_REQUEST_GRANTED;
            } else if (!active && !want && focusHeld && focusRequest != null) {
                audio.abandonAudioFocusRequest(focusRequest);
                focusHeld = false;
            }
        } catch (RuntimeException ignored) { }
    }

    private static void onFocus(int change) {
        switch (change) {
            case android.media.AudioManager.AUDIOFOCUS_LOSS:
                focusHeld = false;
                send("focus-loss");
                break;
            case android.media.AudioManager.AUDIOFOCUS_LOSS_TRANSIENT: {
                int mode = audio == null ? android.media.AudioManager.MODE_NORMAL : audio.getMode();
                boolean call = mode == android.media.AudioManager.MODE_IN_CALL
                        || mode == android.media.AudioManager.MODE_RINGTONE
                        || mode == android.media.AudioManager.MODE_IN_COMMUNICATION;
                send(call ? "focus-call" : "focus-pause");
                break;
            }
            case android.media.AudioManager.AUDIOFOCUS_GAIN:
                focusHeld = true;
                send("focus-gain");
                break;
            default:
                break;
        }
    }

    /** r1326 · Okumalar da (zikir oturumu dışında) çalarken ses odağı tutulur. */
    static void wanted(Context c, boolean on) {
        want = on;
        focus(c);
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
