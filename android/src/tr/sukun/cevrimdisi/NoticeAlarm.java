package tr.sukun.cevrimdisi;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Woken by Android's alarm service at the next planned notice. Not exported. */
public final class NoticeAlarm extends BroadcastReceiver {
    @Override public void onReceive(Context context, Intent intent) {
        if (intent == null || !Notices.ACTION_DUE.equals(intent.getAction())) return;
        Notices.deliverDue(context.getApplicationContext());
    }
}
