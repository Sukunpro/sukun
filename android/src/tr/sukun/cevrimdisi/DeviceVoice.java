package tr.sukun.cevrimdisi;

import android.app.Activity;
import android.content.Intent;
import android.provider.Settings;
import android.speech.tts.TextToSpeech;

/**
 * r1300: opens the phone's own text-to-speech screens so the user can install
 * an offline Turkish or Arabic voice. Sükûn never downloads or bundles voices.
 */
final class DeviceVoice {
    private DeviceVoice() {}

    static void open(Activity a, boolean install) {
        Intent[] tries = install
                ? new Intent[]{new Intent(TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA),
                        new Intent("com.android.settings.TTS_SETTINGS"), new Intent(Settings.ACTION_SETTINGS)}
                : new Intent[]{new Intent("com.android.settings.TTS_SETTINGS"),
                        new Intent(TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA), new Intent(Settings.ACTION_SETTINGS)};
        for (Intent intent : tries) {
            try {
                a.startActivity(intent);
                return;
            } catch (RuntimeException ignored) {
                // Try the next screen; some phones hide the direct TTS page.
            }
        }
    }
}
