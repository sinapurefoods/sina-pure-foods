package com.sinapurefoods.daftarhesab;

import android.content.Intent;
import android.graphics.Color;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.activity.OnBackPressedCallback;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.appcompat.app.AppCompatActivity;
import androidx.webkit.WebViewAssetLoader;

import com.google.android.gms.auth.api.signin.GoogleSignIn;
import com.google.android.gms.auth.api.signin.GoogleSignInAccount;
import com.google.android.gms.auth.api.signin.GoogleSignInClient;
import com.google.android.gms.auth.api.signin.GoogleSignInOptions;
import com.google.android.gms.common.api.ApiException;

import org.json.JSONObject;

public class MainActivity extends AppCompatActivity {
    private WebView webView;
    private GoogleSignInClient googleSignInClient;
    private WebViewAssetLoader assetLoader;
    private ActivityResultLauncher<Intent> signInLauncher;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().setStatusBarColor(Color.rgb(8, 19, 33));
        getWindow().setNavigationBarColor(Color.rgb(8, 19, 33));

        GoogleSignInOptions options = new GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN)
            .requestEmail()
            .requestIdToken(getString(R.string.default_web_client_id))
            .build();
        googleSignInClient = GoogleSignIn.getClient(this, options);

        signInLauncher = registerForActivityResult(
            new ActivityResultContracts.StartActivityForResult(),
            result -> {
                try {
                    if (result.getData() == null) {
                        sendNativeError("لم تُرجع نافذة Google بيانات الحساب (نتيجة النشاط: "
                            + result.getResultCode() + "). أغلق نافذة الاختيار وأعد المحاولة، وإذا تكرر الخطأ أرسل هذه الرسالة.");
                        return;
                    }
                    GoogleSignInAccount account = GoogleSignIn
                        .getSignedInAccountFromIntent(result.getData())
                        .getResult(ApiException.class);
                    String idToken = account == null ? null : account.getIdToken();
                    if (idToken == null || idToken.isEmpty()) {
                        sendNativeError("Google لم يرجع رمز تسجيل الدخول. راجع إعداد OAuth وبصمة SHA-1.");
                        return;
                    }
                    if (webView != null) {
                        String js = "window.onNativeGoogleToken && window.onNativeGoogleToken("
                            + JSONObject.quote(idToken) + ")";
                        webView.post(() -> webView.evaluateJavascript(js, null));
                    }
                } catch (ApiException e) {
                    sendNativeError("تعذر تسجيل الدخول عبر Google: " + e.getStatusCode()
                        + " - " + e.getMessage());
                } catch (Exception e) {
                    sendNativeError("تعذر إكمال تسجيل الدخول: " + e.getMessage());
                }
            }
        );

        assetLoader = new WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
            .build();

        webView = new WebView(this);
        webView.setBackgroundColor(Color.rgb(8, 19, 33));
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        webView.addJavascriptInterface(new AndroidAuthBridge(), "AndroidAuth");
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public android.webkit.WebResourceResponse shouldInterceptRequest(
                WebView view, android.webkit.WebResourceRequest request) {
                return assetLoader.shouldInterceptRequest(request.getUrl());
            }
        });
        setContentView(webView);
        webView.loadUrl("https://appassets.androidplatform.net/assets/index.html");

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (webView != null && webView.canGoBack()) webView.goBack();
                else finish();
            }
        });
    }

    private void sendNativeError(String message) {
        if (webView == null) return;
        String js = "window.onNativeGoogleError && window.onNativeGoogleError({message:"
            + JSONObject.quote(message == null ? "خطأ غير معروف" : message) + "})";
        webView.post(() -> webView.evaluateJavascript(js, null));
    }

    private final class AndroidAuthBridge {
        @JavascriptInterface
        public void signIn() {
            runOnUiThread(() -> signInLauncher.launch(googleSignInClient.getSignInIntent()));
        }

        @JavascriptInterface
        public void signOut() {
            runOnUiThread(() -> googleSignInClient.signOut());
        }
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.removeJavascriptInterface("AndroidAuth");
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
