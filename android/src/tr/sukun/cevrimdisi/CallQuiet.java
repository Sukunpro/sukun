package tr.sukun.cevrimdisi;

import android.app.Activity;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.provider.Settings;

/**
 * r1295 · İsteğe bağlı "zikirde aramaları sustur". Varsayılan kapalıdır: aramalar ve
 * WhatsApp aramaları her zaman gelir. Kullanıcı açarsa ve sistemden "Rahatsız Etmeyin
 * erişimi" verirse, tefekkürde zikir sürerken telefonun Rahatsız Etmeyin modu açılır;
 * zikir durunca, sayfa yeniden bağlanınca ya da oynatma hizmeti kapanınca önceki
 * ayar geri yüklenir. Alarmlar ve medya (zikrin sesi) her iki kipte de çalmaya devam eder.
 */
final class CallQuiet {
    private static final String PREFS = "sukun-call-quiet";

    private CallQuiet() { }

    private static NotificationManager manager(Context c) { return c.getSystemService(NotificationManager.class); }

    static boolean access(Context c) {
        NotificationManager m = manager(c);
        return m != null && m.isNotificationPolicyAccessGranted();
    }

    static boolean active(Context c) { return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getBoolean("active", false); }

    static void openSettings(Activity a) {
        try {
            a.startActivity(new Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS));
        } catch (RuntimeException ignored) { }
    }

    /** {@code mode}: "starred" lets starred contacts and repeat callers ring; "all" silences every call. */
    static void begin(Context c, String mode) {
        NotificationManager m = manager(c);
        if (m == null || !m.isNotificationPolicyAccessGranted()) return;
        SharedPreferences p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        try {
            if (!p.getBoolean("active", false)) {
                NotificationManager.Policy old = m.getNotificationPolicy();
                p.edit().putBoolean("active", true)
                    .putInt("filter", m.getCurrentInterruptionFilter())
                    .putInt("categories", old.priorityCategories)
                    .putInt("calls", old.priorityCallSenders)
                    .putInt("messages", old.priorityMessageSenders)
                    .putInt("visual", old.suppressedVisualEffects)
                    .apply();
            }
            int categories = NotificationManager.Policy.PRIORITY_CATEGORY_ALARMS
                    | NotificationManager.Policy.PRIORITY_CATEGORY_MEDIA;
            int senders = NotificationManager.Policy.PRIORITY_SENDERS_STARRED;
            if ("starred".equals(mode)) {
                categories |= NotificationManager.Policy.PRIORITY_CATEGORY_CALLS
                        | NotificationManager.Policy.PRIORITY_CATEGORY_REPEAT_CALLERS;
            }
            m.setNotificationPolicy(new NotificationManager.Policy(categories, senders, senders));
            m.setInterruptionFilter(NotificationManager.INTERRUPTION_FILTER_PRIORITY);
        } catch (RuntimeException ignored) {
            end(c);
        }
    }

    /** Restores what the phone had before. A filter the user changed meanwhile is left alone. */
    static void end(Context c) {
        SharedPreferences p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        if (!p.getBoolean("active", false)) return;
        NotificationManager m = manager(c);
        try {
            if (m != null && m.isNotificationPolicyAccessGranted()) {
                NotificationManager.Policy before = Build.VERSION.SDK_INT >= 28
                        ? new NotificationManager.Policy(p.getInt("categories", 0), p.getInt("calls", 0),
                                p.getInt("messages", 0), p.getInt("visual", 0))
                        : new NotificationManager.Policy(p.getInt("categories", 0), p.getInt("calls", 0),
                                p.getInt("messages", 0));
                m.setNotificationPolicy(before);
                if (m.getCurrentInterruptionFilter() == NotificationManager.INTERRUPTION_FILTER_PRIORITY)
                    m.setInterruptionFilter(p.getInt("filter", NotificationManager.INTERRUPTION_FILTER_ALL));
            }
        } catch (RuntimeException ignored) {
            // The phone keeps its own setting; the user can change it in system settings.
        }
        p.edit().clear().apply();
    }
}
