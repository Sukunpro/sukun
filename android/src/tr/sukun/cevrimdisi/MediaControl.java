package tr.sukun.cevrimdisi;

import android.content.Context;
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
    private static String title = "Sükûn";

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
        active = isActive;
        playing = isActive && isPlaying;
        if (name != null && !name.isEmpty()) title = name.length() > 80 ? name.substring(0, 80) : name;
        if (session == null) return;
        try {
            session.setPlaybackState(new PlaybackState.Builder()
                    .setActions(PlaybackState.ACTION_PLAY | PlaybackState.ACTION_PAUSE
                            | PlaybackState.ACTION_PLAY_PAUSE | PlaybackState.ACTION_STOP)
                    .setState(playing ? PlaybackState.STATE_PLAYING : PlaybackState.STATE_PAUSED,
                            PlaybackState.PLAYBACK_POSITION_UNKNOWN, playing ? 1f : 0f)
                    .build());
            session.setMetadata(new MediaMetadata.Builder()
                    .putString(MediaMetadata.METADATA_KEY_TITLE, title)
                    .putString(MediaMetadata.METADATA_KEY_ARTIST, "Sükûn")
                    .build());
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
