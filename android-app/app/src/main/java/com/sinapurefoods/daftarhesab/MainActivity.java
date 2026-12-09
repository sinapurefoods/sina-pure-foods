package com.sinapurefoods.daftarhesab;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.view.View;
import android.widget.FrameLayout;
import android.widget.Toast;

import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.appcompat.app.AppCompatActivity;

import com.google.android.gms.auth.api.signin.GoogleSignIn;
import com.google.android.gms.auth.api.signin.GoogleSignInOptions;
import com.google.android.gms.common.api.ApiException;
import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.GoogleAuthProvider;

public class MainActivity extends AppCompatActivity {
    private static final String APP_URL = "https://sinapurefoods.github.io/sina-pure-foods/daily-app/";
    private WebView webView;
    private FirebaseAuth firebaseAuth;
    private ActivityResultLauncher<Intent> signInLauncher;

    @Override protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().setStatusBarColor(Color.rgb(8,19,33));
        getWindow().setNavigationBarColor(Color.rgb(8,19,33));
        firebaseAuth = FirebaseAuth.getInstance();

        signInLauncher = registerForActivityResult(new ActivityResultContracts.StartActivityForResult(), result -> {
            if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null) {
                toast("لم يكتمل تسجيل الدخول");
                return;
            }
            try {
                var account = GoogleSignIn.getSignedInAccountFromIntent(result.getData()).getResult(ApiException.class);
                if (account.getIdToken() == null) {
                    toast("تعذر الحصول على رمز Google. راجع إعداد Firebase.");
                    return;
                }
                firebaseAuth.signInWithCredential(GoogleAuthProvider.getCredential(account.getIdToken(), null))
                    .addOnSuccessListener(authResult -> {
                        if (firebaseAuth.getCurrentUser() == null) return;
                        firebaseAuth.getCurrentUser().getIdToken(true).addOnSuccessListener(token -> {
                            String idToken = token.getToken();
                            String email = firebaseAuth.getCurrentUser().getEmail();
                            String js = "window.nativeLogin(" + JSONObjectQuote(idToken) + "," + JSONObjectQuote(email) + ")";
                            runOnUiThread(() -> webView.evaluateJavascript(js, null));
                        });
                    })
                    .addOnFailureListener(e -> toast("فشل تسجيل الدخول: " + e.getMessage()));
            } catch (ApiException e) {
                toast("تعذر تسجيل الدخول بحساب Google");
            }
        });

        webView = new WebView(this);
        webView.setBackgroundColor(Color.rgb(8,19,33));
        webView.getSettings().setJavaScriptEnabled(true);
        webView.getSettings().setDomStorageEnabled(true);
        webView.getSettings().setDatabaseEnabled(true);
        webView.getSettings().setAllowFileAccess(false);
        webView.getSettings().setAllowContentAccess(false);
        webView.setWebViewClient(new WebViewClient() {
            @Override public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                if (url != null && url.startsWith(APP_URL) && firebaseAuth.getCurrentUser() != null) {
                    firebaseAuth.getCurrentUser().getIdToken(true).addOnSuccessListener(token -> {
                        String js = "window.nativeLogin(" + JSONObjectQuote(token.getToken()) + "," + JSONObjectQuote(firebaseAuth.getCurrentUser().getEmail()) + ")";
                        runOnUiThread(() -> webView.evaluateJavascript(js, null));
                    });
                }
            }
        });
        webView.setWebChromeClient(new WebChromeClient());
        webView.addJavascriptInterface(new NativeBridge(), "AndroidAuth");
        setContentView(webView);
        if (savedInstanceState != null) webView.restoreState(savedInstanceState);
        else webView.loadUrl(APP_URL);
    }

    private String JSONObjectQuote(String value) {
        if (value == null) return "null";
        return "\"" + value.replace("\\", "\\\\").replace("\"", "\\\"").replace("\n", "\\n").replace("\r", "\\r") + "\"";
    }

    private void toast(String message) { runOnUiThread(() -> Toast.makeText(this, message, Toast.LENGTH_LONG).show()); }

    private class NativeBridge {
        @JavascriptInterface public void signIn() {
            runOnUiThread(() -> {
                String webClientId = getString(R.string.default_web_client_id);
                GoogleSignInOptions options = new GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN)
                    .requestIdToken(webClientId).requestEmail().build();
                signInLauncher.launch(GoogleSignIn.getClient(MainActivity.this, options).getSignInIntent());
            });
        }
        @JavascriptInterface public void signOut() {
            runOnUiThread(() -> {
                firebaseAuth.signOut();
                GoogleSignIn.getClient(MainActivity.this, new GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN).build()).signOut();
            });
        }
    }

    @Override public void onBackPressed() {
        if (webView != null && webView.canGoBack()) webView.goBack();
        else super.onBackPressed();
    }
    @Override protected void onSaveInstanceState(Bundle outState) {
        if (webView != null) webView.saveState(outState);
        super.onSaveInstanceState(outState);
    }
    @Override protected void onDestroy() {
        if (webView != null) webView.destroy();
        super.onDestroy();
    }
}
