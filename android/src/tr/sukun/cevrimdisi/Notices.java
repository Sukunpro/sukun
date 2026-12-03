package tr.sukun.cevrimdisi;

import android.Manifest;
import android.app.Activity;
import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import android.service.notification.StatusBarNotification;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.Collection;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Phone notifications prepared by the page on this device. The page sends the
 * upcoming notices it computed; they are kept in private app storage and
 * Android's alarm service wakes {@link NoticeAlarm} at the planned, inexact
 * times. Nothing is fetched or sent anywhere: there is no server and no push
 * service, and the app still has no internet permission.
 */
final class Notices {
    static final String ACTION_DUE = "tr.sukun.cevrimdisi.NOTICES_DUE";
    static final String ACTION_OPEN = "tr.sukun.cevrimdisi.OPEN_NOTICE";
    static final String EXTRA_ID = "notice";
    static final int NOTICE = 1282, SUMMARY = 1283;
    private static final String PREFS = "sukun-notices";
    private static final int MAX_SCHEDULE = 240, MAX_DELIVERED = 120, MAX_DATA = 4000, MAX_POST_PER_RUN = 3;
    private static final long DELIVERED_TTL = 3L * 24 * 60 * 60 * 1000;
    private static final long MAX_HOLD = 30L * 60 * 1000;
    private static volatile boolean foreground;

    private Notices() { }

    /** While the app is on screen the page shows its own alerts; the phone stays quiet. */
    static void setForeground(boolean shown) { foreground = shown; }

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE); }

    static boolean validId(String id) {
        if (id == null || id.isEmpty() || id.length() > 200) return false;
        for (int i = 0; i < id.length(); i++) if (Character.isISOControl(id.charAt(i))) return false;
        return true;
    }

    private static String kind(String value) {
        if ("esma".equals(value) || "berhet".equals(value) || "warning".equals(value) || "reminder".equals(value)) return value;
        return null;
    }

    private static String clip(String value, int max) {
        String text = value == null ? "" : value.trim();
        return text.length() <= max ? text : text.substring(0, max - 1) + "…";
    }

    // ── configuration ────────────────────────────────────────────────────────

    static void configure(Context c, JSONObject message) {
        boolean on = message.optBoolean("enabled", false);
        JSONObject quiet = message.optJSONObject("quiet");
        SharedPreferences.Editor edit = prefs(c).edit().putBoolean("enabled", on);
        if (quiet != null) {
            edit.putBoolean("quietOn", quiet.optBoolean("on", false))
                .putInt("quietStart", minutes(quiet.optInt("start", 23 * 60)))
                .putInt("quietEnd", minutes(quiet.optInt("end", 7 * 60)));
        }
        edit.apply();
        if (on) {
            ensureChannels(c);
            return;
        }
        // Turning the feature off removes everything it planned or showed.
        prefs(c).edit().remove("schedule").remove("delivered").apply();
        arm(c, new JSONArray());
        NotificationManager m = c.getSystemService(NotificationManager.class);
        if (m == null) return;
        for (StatusBarNotification s : m.getActiveNotifications()) {
            if (s.getId() == NOTICE || s.getId() == SUMMARY) m.cancel(s.getTag(), s.getId());
        }
    }

    private static int minutes(int value) { return Math.max(0, Math.min(24 * 60 - 1, value)); }

    /** Replaces the plan with the page's latest one. Only future notices are accepted. */
    static void replaceSchedule(Context c, JSONArray items) {
        JSONArray keep = new JSONArray();
        long now = System.currentTimeMillis();
        if (items != null && prefs(c).getBoolean("enabled", false)) {
            List<JSONObject> valid = new ArrayList<>();
            Set<String> ids = new LinkedHashSet<>();
            for (int i = 0; i < items.length() && valid.size() < MAX_SCHEDULE; i++) {
                JSONObject item = sanitize(items.optJSONObject(i));
                if (item == null || item.optLong("until") <= now || !ids.add(item.optString("id"))) continue;
                valid.add(item);
            }
            Collections.sort(valid, (a, b) -> Long.compare(a.optLong("at"), b.optLong("at")));
            for (JSONObject item : valid) keep.put(item);
        }
        prefs(c).edit().putString("schedule", keep.toString()).apply();
        deliverDue(c);
    }

    /** Copies only known fields with bounded sizes; anything else is dropped. */
    static JSONObject sanitize(JSONObject in) {
        if (in == null) return null;
        String id = in.optString("id", null), kind = kind(in.optString("kind"));
        long at = in.optLong("at", 0), until = in.optLong("until", 0);
        if (!validId(id) || kind == null || at <= 0 || until <= at) return null;
        JSONObject out = new JSONObject();
        try {
            out.put("id", id).put("kind", kind).put("at", at).put("until", until)
                .put("topic", clip(in.optString("topic"), 16))
                .put("title", clip(in.optString("title"), 120))
                .put("body", clip(in.optString("body"), 600));
            JSONObject data = in.optJSONObject("data");
            if (data != null && data.toString().length() <= MAX_DATA) out.put("data", data);
        } catch (JSONException e) {
            return null;
        }
        return out;
    }

    // ── delivery ─────────────────────────────────────────────────────────────

    /** Posts every notice that is due, waits through quiet hours and plans the next wake-up. */
    static void deliverDue(Context c) {
        SharedPreferences p = prefs(c);
        if (!p.getBoolean("enabled", false)) {
            p.edit().remove("schedule").apply();
            arm(c, new JSONArray());
            return;
        }
        long now = System.currentTimeMillis();
        JSONArray keep = new JSONArray();
        List<JSONObject> due = split(read(p, "schedule"), now, quietEnd(p, now), holdEnd(p, now), keep);
        p.edit().putString("schedule", keep.toString()).apply();
        if (!due.isEmpty() && !foreground) {
            Collections.sort(due, (a, b) -> Long.compare(a.optLong("at"), b.optLong("at")));
            // Android drops bursts; the newest few are shown and the app lists the rest.
            List<JSONObject> shown = due.subList(Math.max(0, due.size() - MAX_POST_PER_RUN), due.size());
            Map<String, Map<String, String>> posted = new LinkedHashMap<>();
            for (JSONObject item : shown) {
                if (!show(c, item)) continue;
                Map<String, String> ofKind = posted.get(item.optString("kind"));
                if (ofKind == null) posted.put(item.optString("kind"), ofKind = new LinkedHashMap<>());
                ofKind.put(item.optString("id"), item.optString("title"));
            }
            for (Map.Entry<String, Map<String, String>> e : posted.entrySet())
                refreshSummary(c, e.getKey(), e.getValue(), Collections.<String>emptySet());
            remember(c, due, now);
        }
        arm(c, keep);
    }

    /**
     * Separates the notices to show at {@code now} from those to keep. Expired
     * ones are dropped. During quiet hours a notice waits for {@code quietEnd}
     * if it is still meaningful then; a daily suggestion is at a time the user
     * chose, so it ignores quiet hours.
     */
    static List<JSONObject> split(JSONArray schedule, long now, long quietEnd, JSONArray keep) {
        return split(schedule, now, quietEnd, 0, keep);
    }

    /**
     * r1295: while a dhikr plays in contemplation every notice, reminders too,
     * waits until {@code holdEnd}; quiet hours still apply after that.
     */
    static List<JSONObject> split(JSONArray schedule, long now, long quietEnd, long holdEnd, JSONArray keep) {
        List<JSONObject> due = new ArrayList<>();
        for (int i = 0; i < schedule.length(); i++) {
            JSONObject item = schedule.optJSONObject(i);
            if (item == null) continue;
            long at = item.optLong("at"), until = item.optLong("until");
            if (until <= now) continue;
            if (at > now) { keep.put(item); continue; }
            if (holdEnd > now) {
                if (until > holdEnd) {
                    try { item.put("at", holdEnd); item.put("held", true); } catch (JSONException ignored) { continue; }
                    keep.put(item);
                }
                continue;
            }
            if (quietEnd > 0 && !"reminder".equals(item.optString("kind"))) {
                if (until > quietEnd) {
                    try { item.put("at", quietEnd); } catch (JSONException ignored) { continue; }
                    keep.put(item);
                }
                continue;
            }
            due.add(item);
        }
        return due;
    }

    /** Shown immediately, for example when the audio stops while the screen is off. */
    static void postNow(Context c, JSONObject raw) {
        if (!prefs(c).getBoolean("enabled", false) || raw == null) return;
        long now = System.currentTimeMillis();
        try {
            raw.put("at", now);
            raw.put("until", now + 60_000);
        } catch (JSONException e) {
            return;
        }
        JSONObject item = sanitize(raw);
        if (item == null) return;
        if (show(c, item)) {
            refreshSummary(c, item.optString("kind"),
                    Collections.singletonMap(item.optString("id"), item.optString("title")),
                    Collections.<String>emptySet());
        }
    }

    static void test(Context c) {
        JSONObject item = new JSONObject();
        try {
            item.put("id", "test").put("kind", "reminder").put("title", "Sükûn")
                .put("body", "Telefon bildirimleri çalışıyor.");
        } catch (JSONException e) {
            return;
        }
        postNow(c, item);
    }

    private static boolean show(Context c, JSONObject item) {
        NotificationManager m = c.getSystemService(NotificationManager.class);
        if (m == null) return false;
        ensureChannels(c);
        String id = item.optString("id"), kind = item.optString("kind");
        String title = item.optString("title"), body = item.optString("body");
        Notification.Builder b = new Notification.Builder(c, channel(kind))
                .setSmallIcon(icon(c))
                .setContentTitle(title.isEmpty() ? "Sükûn" : title)
                .setContentText(body)
                .setStyle(new Notification.BigTextStyle().bigText(body))
                .setContentIntent(open(c, id))
                .setAutoCancel(true)
                .setWhen(item.optLong("at", System.currentTimeMillis()))
                .setShowWhen(true)
                .setGroup(group(kind))
                .setColor(0xFF103B2D)
                .setCategory("warning".equals(kind) ? Notification.CATEGORY_STATUS : Notification.CATEGORY_REMINDER)
                .setVisibility(visibility(kind));
        if (!"warning".equals(kind)) b.setPublicVersion(publicVersion(c, kind));
        try {
            m.notify(id, NOTICE, b.build());
            return true;
        } catch (RuntimeException e) {
            return false;
        }
    }

    /**
     * Keeps one summary per kind once two or more of its notices are shown.
     * Android reports new notices with a delay, so callers pass what they just
     * posted or removed.
     */
    private static void refreshSummary(Context c, String kind, Map<String, String> added, Set<String> removed) {
        NotificationManager m = c.getSystemService(NotificationManager.class);
        if (m == null) return;
        String group = group(kind), tag = "summary:" + kind;
        Map<String, String> shown = new LinkedHashMap<>();
        boolean summary = false;
        for (StatusBarNotification s : m.getActiveNotifications()) {
            Notification n = s.getNotification();
            if (!group.equals(n.getGroup())) continue;
            if (s.getId() == SUMMARY) { summary = true; continue; }
            if (s.getId() != NOTICE || s.getTag() == null || removed.contains(s.getTag())) continue;
            CharSequence t = n.extras.getCharSequence(Notification.EXTRA_TITLE);
            shown.put(s.getTag(), t == null ? "Sükûn" : t.toString());
        }
        shown.putAll(added);
        Collection<String> titles = shown.values();
        if (titles.isEmpty()) {
            if (summary) m.cancel(tag, SUMMARY);
            return;
        }
        if (titles.size() < 2 && !summary) return;
        Notification.InboxStyle style = new Notification.InboxStyle();
        int lines = 0;
        for (String t : titles) { if (lines++ == 5) break; style.addLine(t); }
        String text = titles.size() + " " + label(kind);
        Notification.Builder b = new Notification.Builder(c, channel(kind))
                .setSmallIcon(icon(c))
                .setContentTitle("Sükûn")
                .setContentText(text)
                .setStyle(style.setSummaryText(text))
                .setGroup(group)
                .setGroupSummary(true)
                .setGroupAlertBehavior(Notification.GROUP_ALERT_CHILDREN)
                .setContentIntent(open(c, tag))
                .setAutoCancel(true)
                .setColor(0xFF103B2D)
                .setVisibility(visibility(kind));
        if (!"warning".equals(kind)) b.setPublicVersion(publicVersion(c, kind));
        try { m.notify(tag, SUMMARY, b.build()); } catch (RuntimeException ignored) { }
    }

    /** Removes the phone copies of notices that are read or gone in the app. */
    static void keepOnly(Context c, Set<String> unread) {
        NotificationManager m = c.getSystemService(NotificationManager.class);
        if (m == null) return;
        Set<String> kinds = new LinkedHashSet<>(), removed = new LinkedHashSet<>();
        for (StatusBarNotification s : m.getActiveNotifications()) {
            String tag = s.getTag();
            if (s.getId() != NOTICE || tag == null || unread.contains(tag)) continue;
            // Suggestions, audio-stop and test notices are not entries of the in-app list.
            if (tag.equals("test") || tag.startsWith("daily:") || tag.startsWith("stop:")) continue;
            m.cancel(s.getTag(), NOTICE);
            removed.add(s.getTag());
            String group = s.getNotification().getGroup();
            if (group != null && group.startsWith("sukun-")) kinds.add(group.substring(6));
        }
        for (String kind : kinds) refreshSummary(c, kind, Collections.<String, String>emptyMap(), removed);
    }

    // ── notices the app has not listed yet ───────────────────────────────────

    private static void remember(Context c, List<JSONObject> due, long now) {
        SharedPreferences p = prefs(c);
        JSONArray old = read(p, "delivered"), next = new JSONArray();
        Set<String> ids = new LinkedHashSet<>();
        for (JSONObject item : due) {
            String kind = item.optString("kind");
            if ("reminder".equals(kind)) continue;          // not an entry of the in-app list
            try {
                JSONObject copy = new JSONObject(item.toString()).put("deliveredAt", now);
                if (ids.add(copy.optString("id"))) next.put(copy);
            } catch (JSONException ignored) { }
        }
        for (int i = 0; i < old.length() && next.length() < MAX_DELIVERED; i++) {
            JSONObject item = old.optJSONObject(i);
            if (item == null || now - item.optLong("deliveredAt") > DELIVERED_TTL || !ids.add(item.optString("id"))) continue;
            next.put(item);
        }
        p.edit().putString("delivered", next.toString()).apply();
    }

    static JSONArray delivered(Context c) {
        JSONArray all = read(prefs(c), "delivered"), out = new JSONArray();
        long now = System.currentTimeMillis();
        for (int i = 0; i < all.length(); i++) {
            JSONObject item = all.optJSONObject(i);
            if (item != null && now - item.optLong("deliveredAt") <= DELIVERED_TTL) out.put(item);
        }
        return out;
    }

    static JSONObject findDelivered(Context c, String id) {
        JSONArray all = delivered(c);
        for (int i = 0; i < all.length(); i++) {
            JSONObject item = all.optJSONObject(i);
            if (item != null && id.equals(item.optString("id"))) return item;
        }
        return null;
    }

    static void acknowledge(Context c, Collection<String> ids) {
        if (ids.isEmpty()) return;
        JSONArray all = read(prefs(c), "delivered"), keep = new JSONArray();
        for (int i = 0; i < all.length(); i++) {
            JSONObject item = all.optJSONObject(i);
            if (item != null && !ids.contains(item.optString("id"))) keep.put(item);
        }
        prefs(c).edit().putString("delivered", keep.toString()).apply();
    }

    // ── status for the page ──────────────────────────────────────────────────

    static JSONObject status(Activity a, boolean asking) {
        JSONObject s = new JSONObject();
        SharedPreferences p = prefs(a);
        NotificationManager m = a.getSystemService(NotificationManager.class);
        try {
            s.put("type", "status").put("sdk", Build.VERSION.SDK_INT)
                .put("permission", permission(a, p))
                .put("asking", asking)
                .put("appEnabled", m != null && m.areNotificationsEnabled())
                .put("enabled", p.getBoolean("enabled", false))
                .put("scheduled", read(p, "schedule").length())
                .put("next", p.getLong("next", 0))
                .put("delivered", delivered(a))
                .put("callAccess", CallQuiet.access(a))
                .put("callActive", CallQuiet.active(a));
            JSONObject channels = new JSONObject();
            for (String kind : new String[]{"esma", "berhet", "warning", "reminder"}) {
                NotificationChannel ch = m == null ? null : m.getNotificationChannel(channel(kind));
                channels.put(kind, ch == null || ch.getImportance() != NotificationManager.IMPORTANCE_NONE);
            }
            s.put("channels", channels);
        } catch (JSONException ignored) { }
        return s;
    }

    private static String permission(Activity a, SharedPreferences p) {
        if (Build.VERSION.SDK_INT < 33
                || a.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED)
            return "granted";
        boolean asked = p.getBoolean("asked", false)
                || a.getSharedPreferences("sukun-android", Context.MODE_PRIVATE).getBoolean("notificationsAsked", false);
        return asked && !a.shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS) ? "denied" : "prompt";
    }

    // ── helpers ──────────────────────────────────────────────────────────────

    static void ensureChannels(Context c) {
        NotificationManager m = c.getSystemService(NotificationManager.class);
        if (m == null) return;
        create(m, "esma", "Esmâ ve vakitler", "Günün Esmâsı, vakit zikirleri ve gezegen saatleri. Sessiz gelir.",
                NotificationManager.IMPORTANCE_LOW, Notification.VISIBILITY_PRIVATE);
        create(m, "berhet", "Berhetiyye dönemleri", "Berhetiyye dönemleri. Kilit ekranında gösterilmez.",
                NotificationManager.IMPORTANCE_LOW, Notification.VISIBILITY_SECRET);
        create(m, "warning", "Uyarılar", "Neuro önerileri ve ekran kapalıyken beklenmedik ses durması.",
                NotificationManager.IMPORTANCE_DEFAULT, Notification.VISIBILITY_PUBLIC);
        create(m, "reminder", "Günlük öneri", "Seçtiğin saatte günün önerisi.",
                NotificationManager.IMPORTANCE_DEFAULT, Notification.VISIBILITY_PRIVATE);
    }

    private static void create(NotificationManager m, String kind, String name, String description,
                               int importance, int visibility) {
        if (m.getNotificationChannel(channel(kind)) != null) return;
        NotificationChannel ch = new NotificationChannel(channel(kind), name, importance);
        ch.setDescription(description);
        ch.setLockscreenVisibility(visibility);
        if (importance < NotificationManager.IMPORTANCE_DEFAULT) {
            ch.setSound(null, null);
            ch.enableVibration(false);
        }
        m.createNotificationChannel(ch);
    }

    static String channel(String kind) { return "sukun-notice-" + kind; }

    private static String group(String kind) { return "sukun-" + kind; }

    private static String label(String kind) {
        switch (kind) {
            case "esma": return "Esmâ bildirimi";
            case "berhet": return "Berhetiyye bildirimi";
            case "warning": return "uyarı";
            default: return "öneri";
        }
    }

    private static int visibility(String kind) {
        if ("berhet".equals(kind)) return Notification.VISIBILITY_SECRET;
        return "warning".equals(kind) ? Notification.VISIBILITY_PUBLIC : Notification.VISIBILITY_PRIVATE;
    }

    /** What the lock screen shows instead of the content. */
    private static Notification publicVersion(Context c, String kind) {
        return new Notification.Builder(c, channel(kind)).setSmallIcon(icon(c)).setContentTitle("Sükûn")
                .setContentText("Yeni bildirim").setColor(0xFF103B2D).build();
    }

    private static PendingIntent open(Context c, String id) {
        // Started from the notification shade, outside any activity of the app.
        Intent intent = new Intent(c, MainActivity.class).setAction(ACTION_OPEN).putExtra(EXTRA_ID, id)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(c, id.hashCode(), intent,
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    /** The build has no generated R class; resolve the bundled vector by name. */
    private static int icon(Context c) {
        int id = c.getResources().getIdentifier("ic_stat_sukun", "drawable", c.getPackageName());
        return id != 0 ? id : c.getApplicationInfo().icon;
    }

    /** r1295: end of the dhikr hold, or 0. A hold is at most 30 minutes, renewed by the page. */
    private static long holdEnd(SharedPreferences p, long now) {
        long until = p.getLong("holdUntil", 0);
        return until > now ? Math.min(until, now + MAX_HOLD) : 0;
    }

    /**
     * r1295: holds notices while a dhikr plays in contemplation. {@code until} 0
     * releases the hold: notices it delayed are shown now (unless quiet hours apply).
     */
    static void hold(Context c, long until) {
        SharedPreferences p = prefs(c);
        long now = System.currentTimeMillis();
        if (until > now) {
            p.edit().putLong("holdUntil", Math.min(until, now + MAX_HOLD)).apply();
            return;
        }
        if (!p.contains("holdUntil")) return;
        p.edit().remove("holdUntil").apply();
        JSONArray schedule = read(p, "schedule"), next = new JSONArray();
        for (int i = 0; i < schedule.length(); i++) {
            JSONObject item = schedule.optJSONObject(i);
            if (item == null) continue;
            if (item.optBoolean("held", false)) {
                item.remove("held");
                try { item.put("at", now); } catch (JSONException ignored) { }
            }
            next.put(item);
        }
        p.edit().putString("schedule", next.toString()).apply();
        deliverDue(c);
    }

    private static long quietEnd(SharedPreferences p, long now) {
        return quietEnd(p.getBoolean("quietOn", false), p.getInt("quietStart", 23 * 60), p.getInt("quietEnd", 7 * 60), now);
    }

    /** End of the quiet period if {@code now} is inside it, otherwise 0. Local time. */
    static long quietEnd(boolean on, int start, int end, long now) {
        if (!on || start == end) return 0;
        Calendar cal = Calendar.getInstance();
        cal.setTimeInMillis(now);
        int minute = cal.get(Calendar.HOUR_OF_DAY) * 60 + cal.get(Calendar.MINUTE);
        boolean quiet = start < end ? minute >= start && minute < end : minute >= start || minute < end;
        if (!quiet) return 0;
        cal.set(Calendar.HOUR_OF_DAY, end / 60);
        cal.set(Calendar.MINUTE, end % 60);
        cal.set(Calendar.SECOND, 0);
        cal.set(Calendar.MILLISECOND, 0);
        if (cal.getTimeInMillis() <= now) cal.add(Calendar.DAY_OF_YEAR, 1);
        return cal.getTimeInMillis();
    }

    /** One inexact alarm for the earliest planned notice; no exact-alarm permission is used. */
    private static void arm(Context c, JSONArray schedule) {
        long next = Long.MAX_VALUE;
        for (int i = 0; i < schedule.length(); i++) {
            JSONObject item = schedule.optJSONObject(i);
            if (item != null) next = Math.min(next, item.optLong("at", Long.MAX_VALUE));
        }
        AlarmManager alarms = c.getSystemService(AlarmManager.class);
        PendingIntent wake = PendingIntent.getBroadcast(c, 0,
                new Intent(c, NoticeAlarm.class).setAction(ACTION_DUE),
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        if (alarms == null) return;
        if (next == Long.MAX_VALUE) {
            alarms.cancel(wake);
            prefs(c).edit().remove("next").apply();
            return;
        }
        long when = Math.max(next, System.currentTimeMillis() + 5_000);
        alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, when, wake);
        prefs(c).edit().putLong("next", when).apply();
    }

    private static JSONArray read(SharedPreferences p, String key) {
        try {
            return new JSONArray(p.getString(key, "[]"));
        } catch (JSONException e) {
            return new JSONArray();
        }
    }
}
