package com.sinapurefoods.daftarhesab;

import android.graphics.Color;
import android.app.AlertDialog;
import android.widget.Toast;
import android.os.Bundle;
import android.util.Base64;
import android.os.CancellationSignal;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient.FileChooserParams;
import android.content.Intent;
import android.net.Uri;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.appcompat.app.AppCompatActivity;
import androidx.credentials.ClearCredentialStateRequest;
import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.ClearCredentialException;
import androidx.credentials.exceptions.GetCredentialException;
import androidx.credentials.exceptions.NoCredentialException;

import com.google.android.libraries.identity.googleid.GetGoogleIdOption;
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;

import java.util.concurrent.Executor;

public class MainActivity extends AppCompatActivity {
    private static final String WEB_CLIENT_ID = "33166435438-t7crtign0dmn35j9mlag3eg6muvon1bb.apps.googleusercontent.com";
    private WebView webView;
    private CredentialManager credentialManager;
    private ValueCallback<Uri[]> pendingFileChooser;
    private static final int FILE_CHOOSER_REQUEST = 4107;
    private final Executor mainExecutor = command -> runOnUiThread(command);

    @Override protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().setStatusBarColor(Color.rgb(8, 19, 33));
        getWindow().setNavigationBarColor(Color.rgb(8, 19, 33));
        credentialManager = CredentialManager.create(this);
        webView = new WebView(this);
        webView.setBackgroundColor(Color.WHITE);
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(true);
        settings.setLoadsImagesAutomatically(true);
        settings.setSupportMultipleWindows(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        webView.addJavascriptInterface(new AndroidAuthBridge(), "AndroidAuth");
        webView.setWebViewClient(new WebViewClient());
        webView.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (pendingFileChooser != null) pendingFileChooser.onReceiveValue(null);
                pendingFileChooser = callback;
                try {
                    Intent intent = params != null ? params.createIntent() : new Intent(Intent.ACTION_GET_CONTENT);
                    if (intent == null) intent = new Intent(Intent.ACTION_GET_CONTENT);
                    intent.addCategory(Intent.CATEGORY_OPENABLE);
                    if (intent.getType() == null) intent.setType("*/*");
                    startActivityForResult(Intent.createChooser(intent, "اختيار صورة أو ملف"), FILE_CHOOSER_REQUEST);
                    return true;
                } catch (Exception error) {
                    pendingFileChooser = null;
                    callback.onReceiveValue(null);
                    Toast.makeText(MainActivity.this, "تعذر فتح الصور أو الملفات", Toast.LENGTH_LONG).show();
                    return false;
                }
            }
        });
        setContentView(webView);
        webView.loadUrl(BuildConfig.APP_ENTRY);
    }

    private class AndroidAuthBridge {
        @JavascriptInterface public void signIn() {
            runOnUiThread(() -> {
                Toast.makeText(MainActivity.this, "جارٍ فتح حسابات Google…", Toast.LENGTH_SHORT).show();
                beginGoogleSignIn();
            });
        }
        @JavascriptInterface public void signOut() {
            runOnUiThread(() -> credentialManager.clearCredentialStateAsync(
                new ClearCredentialStateRequest(), new CancellationSignal(), mainExecutor,
                new CredentialManagerCallback<Void, ClearCredentialException>() {
                    @Override public void onResult(Void result) {}
                    @Override public void onError(ClearCredentialException e) {}
                }));
        }
    }

    private void beginGoogleSignIn() {
        try {
        GetGoogleIdOption googleOption = new GetGoogleIdOption.Builder()
            .setServerClientId(WEB_CLIENT_ID)
            .setFilterByAuthorizedAccounts(false)
            .setAutoSelectEnabled(false)
            .build();
        GetCredentialRequest request = new GetCredentialRequest.Builder()
            .addCredentialOption(googleOption)
            .build();
        credentialManager.getCredentialAsync(this, request, new CancellationSignal(), mainExecutor,
            new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                @Override public void onResult(GetCredentialResponse response) {
                    try {
                        Credential credential = response.getCredential();
                        GoogleIdTokenCredential google = GoogleIdTokenCredential.createFrom(credential.getData());
                        String email = google.getId();
                        try {
                            String[] tokenParts = google.getIdToken().split("\\.");
                            if (tokenParts.length >= 2) {
                                byte[] payload = Base64.decode(tokenParts[1], Base64.URL_SAFE | Base64.NO_WRAP | Base64.NO_PADDING);
                                String tokenEmail = new org.json.JSONObject(new String(payload, java.nio.charset.StandardCharsets.UTF_8)).optString("email", "");
                                if (!tokenEmail.isEmpty()) email = tokenEmail;
                            }
                        } catch (Exception ignored) {}
                        String js = "window.nativeLogin && window.nativeLogin(" +
                            org.json.JSONObject.quote(google.getIdToken()) + "," +
                            org.json.JSONObject.quote(email) + ");";
                        if (webView != null) webView.evaluateJavascript(js, null);
                    } catch (Exception e) {
                        reportAuthError("تعذر قراءة بيانات حساب Google: " + e.getMessage());
                    }
                }
                @Override public void onError(GetCredentialException e) {
                    // Fall back to the explicit Google button flow when no saved credential exists.
                    if (e instanceof NoCredentialException) beginGoogleButtonFlow();
                    else reportAuthError("تعذر تسجيل الدخول بجوجل: " + e.getType() + " - " + e.getMessage());
                }
            });
        } catch (Exception e) {
            reportAuthError("تعذر تشغيل نافذة Google: " + e.getClass().getSimpleName() + " - " + e.getMessage());
        }
    }


    private void beginGoogleButtonFlow() {
        try {
            GetSignInWithGoogleOption option = new GetSignInWithGoogleOption.Builder(WEB_CLIENT_ID).build();
            GetCredentialRequest request = new GetCredentialRequest.Builder()
                .addCredentialOption(option)
                .build();
            credentialManager.getCredentialAsync(this, request, new CancellationSignal(), mainExecutor,
                new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                    @Override public void onResult(GetCredentialResponse response) {
                        try {
                            GoogleIdTokenCredential google = GoogleIdTokenCredential.createFrom(response.getCredential().getData());
                            String email = google.getId();
                            try {
                                String[] parts = google.getIdToken().split("\\.");
                                if (parts.length >= 2) {
                                    byte[] payload = Base64.decode(parts[1], Base64.URL_SAFE | Base64.NO_WRAP | Base64.NO_PADDING);
                                    String tokenEmail = new org.json.JSONObject(new String(payload, java.nio.charset.StandardCharsets.UTF_8)).optString("email", "");
                                    if (!tokenEmail.isEmpty()) email = tokenEmail;
                                }
                            } catch (Exception ignored) {}
                            String js = "window.nativeLogin && window.nativeLogin(" +
                                org.json.JSONObject.quote(google.getIdToken()) + "," +
                                org.json.JSONObject.quote(email) + ");";
                            if (webView != null) webView.evaluateJavascript(js, null);
                        } catch (Exception ex) {
                            reportAuthError("تعذر قراءة بيانات حساب Google: " + ex.getMessage());
                        }
                    }
                    @Override public void onError(GetCredentialException ex) {
                        reportAuthError("تعذر فتح اختيار حساب Google: " + ex.getType() + " - " + ex.getMessage());
                    }
                });
        } catch (Exception ex) {
            reportAuthError("تعذر تشغيل اختيار حساب Google: " + ex.getClass().getSimpleName() + " - " + ex.getMessage());
        }
    }

    private void reportAuthError(String message) {
        runOnUiThread(() -> {
            Toast.makeText(MainActivity.this, message, Toast.LENGTH_LONG).show();
            new AlertDialog.Builder(MainActivity.this)
                .setTitle("مشكلة تسجيل الدخول بجوجل")
                .setMessage(message)
                .setPositiveButton("حسنًا", (dialog, which) -> dialog.dismiss())
                .show();
            if (webView != null) webView.evaluateJavascript(
                "window.nativeLoginError && window.nativeLoginError(" +
                org.json.JSONObject.quote(message) + ");", null);
        });
    }

    @Override protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == FILE_CHOOSER_REQUEST && pendingFileChooser != null) {
            Uri[] results = null;
            if (resultCode == RESULT_OK && data != null) {
                if (data.getClipData() != null) {
                    int count = data.getClipData().getItemCount();
                    results = new Uri[count];
                    for (int i = 0; i < count; i++) results[i] = data.getClipData().getItemAt(i).getUri();
                } else if (data.getData() != null) {
                    results = new Uri[] { data.getData() };
                }
            }
            pendingFileChooser.onReceiveValue(results);
            pendingFileChooser = null;
        }
    }

    @Override public void onBackPressed() {
        if (webView != null && webView.canGoBack()) webView.goBack();
        else super.onBackPressed();
    }

    @Override protected void onDestroy() {
        if (webView != null) { webView.destroy(); webView = null; }
        super.onDestroy();
    }
}
