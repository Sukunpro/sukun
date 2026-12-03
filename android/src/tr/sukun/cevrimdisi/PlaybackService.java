package tr.sukun.cevrimdisi;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;

/**
 * Keeps the app process in the foreground while the user's own zikir or sound
 * session is playing, so Android does not end it when the screen is locked.
 * The web page decides when playback is active; this service only shows the
 * ongoing notification and never plays or records anything itself.
 */
public final class PlaybackService extends Service {
    static final String ACTION_START = "tr.sukun.cevrimdisi.PLAYBACK_START";
    static final String ACTION_STOP = "tr.sukun.cevrimdisi.PLAYBACK_STOP";
    static final String ACTION_TOGGLE = "tr.sukun.cevrimdisi.PLAYBACK_TOGGLE";
    private static volatile PlaybackService self;
    private static final String CHANNEL = "sukun-playback";
    private static final int NOTIFICATION = 1278;
    private static volatile boolean running;

    static boolean isRunning() { return running; }

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        String action = intent == null ? null : intent.getAction();
        // r1296: bildirimdeki / kilit ekranındaki düğme zikri duraklatır ya da sürdürür.
        if (ACTION_TOGGLE.equals(action)) {
            MediaControl.toggle();
            return START_NOT_STICKY;
        }
        if (!ACTION_START.equals(action)) {
            finish();
            return START_NOT_STICKY;
        }
        Notification notice = buildNotification();
        try {
            if (Build.VERSION.SDK_INT >= 29) {
                startForeground(NOTIFICATION, notice, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
            } else {
                startForeground(NOTIFICATION, notice);
            }
            running = true;
            self = this;
        } catch (RuntimeException e) {
            // Android refused a foreground start (for example from the background on 12+).
            // Playback continues as before; the page will ask again when it is visible.
            finish();
        }
        // The WebView document owns the session. After a process restart there is
        // nothing to resume here, so the system must not recreate this service.
        return START_NOT_STICKY;
    }

    private Notification buildNotification() {
        NotificationManager manager = getSystemService(NotificationManager.class);
        if (manager.getNotificationChannel(CHANNEL) == null) {
            NotificationChannel channel = new NotificationChannel(CHANNEL, "Zikir ve ses oturumu",
                    NotificationManager.IMPORTANCE_LOW);
            channel.setDescription("Ekran kilitliyken başlattığın zikrin sürdüğünü gösterir.");
            channel.setShowBadge(false);
            channel.setSound(null, null);
            channel.enableVibration(false);
            manager.createNotificationChannel(channel);
        }
        Intent open = new Intent(this, MainActivity.class)
                .setAction(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
                .addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent tap = PendingIntent.getActivity(this, 0, open,
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification.Builder builder = new Notification.Builder(this, CHANNEL)
                .setSmallIcon(statusIcon())
                .setContentTitle(MediaControl.token() != null ? MediaControl.title() : "Sükûn")
                .setContentText(MediaControl.token() != null && !MediaControl.playing()
                        ? "Zikir duraklatıldı · sürdürmek için ▶" : "Zikir sürüyor · açmak için dokun")
                .setContentIntent(tap)
                .setOngoing(true)
                .setOnlyAlertOnce(true)
                .setShowWhen(false)
                .setCategory(Notification.CATEGORY_SERVICE)
                .setVisibility(Notification.VISIBILITY_PUBLIC)
                .setColor(0xFF103B2D);
        if (Build.VERSION.SDK_INT >= 31) {
            builder.setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE);
        }
        // r1296: kilit ekranında ve bildirimde oynat/duraklat; kulaklık tuşu aynı oturuma gider.
        android.media.session.MediaSession.Token token = MediaControl.token();
        if (token != null) {
            PendingIntent toggle = PendingIntent.getService(this, 1,
                    new Intent(this, PlaybackService.class).setAction(ACTION_TOGGLE),
                    PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
            boolean on = MediaControl.playing();
            builder.addAction(new Notification.Action.Builder(
                    android.graphics.drawable.Icon.createWithResource(this,
                            on ? android.R.drawable.ic_media_pause : android.R.drawable.ic_media_play),
                    on ? "Duraklat" : "Sürdür", toggle).build());
            builder.setStyle(new Notification.MediaStyle().setMediaSession(token).setShowActionsInCompactView(0));
            builder.setCategory(Notification.CATEGORY_TRANSPORT);
        }
        return builder.build();
    }

    /** r1296: redraws the ongoing notification after a play/pause change. */
    static void refresh(android.content.Context c) {
        PlaybackService s = self;
        if (s == null || !running) return;
        try {
            NotificationManager m = s.getSystemService(NotificationManager.class);
            if (m != null) m.notify(NOTIFICATION, s.buildNotification());
        } catch (RuntimeException ignored) { }
    }

    /** The build has no generated R class; resolve the bundled vector by name. */
    private int statusIcon() {
        int id = getResources().getIdentifier("ic_stat_sukun", "drawable", getPackageName());
        return id != 0 ? id : getApplicationInfo().icon;
    }

    private void finish() {
        running = false;
        self = null;
        if (Build.VERSION.SDK_INT >= 24) stopForeground(STOP_FOREGROUND_REMOVE);
        else stopForeground(true);
        stopSelf();
    }

    @Override public void onTimeout(int startId, int fgsType) { finish(); }

    @Override public void onDestroy() {
        CallQuiet.end(this);
        running = false;
        if (self == this) self = null;
        super.onDestroy();
    }

    @Override public IBinder onBind(Intent intent) { return null; }
}
