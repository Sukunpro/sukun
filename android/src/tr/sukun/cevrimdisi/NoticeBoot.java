package tr.sukun.cevrimdisi;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/**
 * Android clears alarms when the phone restarts. These system broadcasts only
 * re-plan the next wake-up from the notices already saved on the phone.
 */
public final class NoticeBoot extends BroadcastReceiver {
    @Override public void onReceive(Context context, Intent intent) {
        String action = intent == null ? null : intent.getAction();
        if (!Intent.ACTION_BOOT_COMPLETED.equals(action) && !Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)) return;
        Notices.deliverDue(context.getApplicationContext());
    }
}
