package com.sinapurefoods.daftarhesab;

import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import androidx.appcompat.app.AppCompatActivity;
import androidx.browser.customtabs.CustomTabsIntent;

public class MainActivity extends AppCompatActivity {
    private static final String APP_URL =
        "https://sinapurefoods.github.io/sina-pure-foods/";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().setStatusBarColor(Color.rgb(8, 47, 29));
        getWindow().setNavigationBarColor(Color.rgb(8, 47, 29));
        CustomTabsIntent customTabs = new CustomTabsIntent.Builder()
            .setShowTitle(true)
            .setToolbarColor(Color.rgb(8, 47, 29))
            .build();
        customTabs.launchUrl(this, Uri.parse(APP_URL));
        finish();
    }
}