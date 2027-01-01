package com.sinapurefoods.dailyledger;

import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import androidx.appcompat.app.AppCompatActivity;
import androidx.browser.customtabs.CustomTabsIntent;

public class MainActivity extends AppCompatActivity {
    private static final String APP_URL = "https://daily-ledger.sinapurefoods.workers.dev/";
    @Override protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().setStatusBarColor(Color.rgb(8, 19, 33));
        getWindow().setNavigationBarColor(Color.rgb(8, 19, 33));
        CustomTabsIntent tabs = new CustomTabsIntent.Builder()
            .setShowTitle(true).setToolbarColor(Color.rgb(8, 19, 33)).build();
        tabs.launchUrl(this, Uri.parse(APP_URL));
        finish();
    }
}
