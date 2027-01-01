package com.sinapurefoods.daftarhesab;

import android.graphics.Color;
import android.net.Uri;
import android.content.Context;
import android.content.Intent;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.webkit.WebViewClient;
import androidx.core.content.FileProvider;
import java.io.File;
import java.io.FileOutputStream;
import android.app.AlertDialog;
import android.widget.Toast;
import android.os.Bundle;
import android.util.Base64;
import android.os.CancellationSignal;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewClientCompat;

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
    private WebView printWebView;
    private CredentialManager credentialManager;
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
        webView.addJavascriptInterface(new AndroidOutputBridge(), "AndroidOutputBridge");
        WebViewAssetLoader assetLoader = new WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
            .build();
        webView.setWebViewClient(new WebViewClientCompat() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return assetLoader.shouldInterceptRequest(request.getUrl());
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, String url) {
                return assetLoader.shouldInterceptRequest(Uri.parse(url));
            }
        });
        webView.setWebChromeClient(new WebChromeClient());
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

    private class AndroidOutputBridge {
        @JavascriptInterface public void printHtml(String html, String jobName) {
            runOnUiThread(() -> {
                try {
                    if (printWebView != null) { printWebView.destroy(); printWebView = null; }
                    printWebView = new WebView(MainActivity.this);
                    printWebView.setBackgroundColor(Color.WHITE);
                    printWebView.setWebViewClient(new WebViewClient() {
                        @Override public void onPageFinished(WebView view, String url) {
                            try {
                                PrintManager manager = (PrintManager) getSystemService(Context.PRINT_SERVICE);
                                if (manager == null) throw new IllegalStateException("خدمة الطباعة غير متاحة");
                                String title = (jobName == null || jobName.trim().isEmpty()) ? "Sina Pure Foods" : jobName.trim();
                                PrintAttributes attributes = new PrintAttributes.Builder()
                                    .setMediaSize(PrintAttributes.MediaSize.ISO_A4)
                                    .setColorMode(PrintAttributes.COLOR_MODE_MONOCHROME)
                                    .build();
                                manager.print(title, printWebView.createPrintDocumentAdapter(title), attributes);
                            } catch (Exception e) {
                                Toast.makeText(MainActivity.this, "تعذرت الطباعة: " + e.getMessage(), Toast.LENGTH_LONG).show();
                            }
                        }
                    });
                    printWebView.loadDataWithBaseURL("https://appassets.androidplatform.net/", html,
                        "text/html", "UTF-8", null);
                } catch (Exception e) {
                    Toast.makeText(MainActivity.this, "تعذرت الطباعة: " + e.getMessage(), Toast.LENGTH_LONG).show();
                }
            });
        }

        @JavascriptInterface public void sharePdf(String dataUrl, String filename) {
            runOnUiThread(() -> {
                try {
                    int comma = dataUrl == null ? -1 : dataUrl.indexOf(',');
                    if (comma < 0) throw new IllegalArgumentException("ملف PDF غير صالح");
                    byte[] bytes = Base64.decode(dataUrl.substring(comma + 1), Base64.DEFAULT);
                    File dir = new File(getCacheDir(), "shared-pdfs");
                    if (!dir.exists() && !dir.mkdirs()) throw new IllegalStateException("تعذر تجهيز ملف المشاركة");
                    String safeName = (filename == null ? "Sina-Pure.pdf" : filename)
                        .replaceAll("[\\\\/:*?\"<>|]", "_");
                    if (!safeName.toLowerCase().endsWith(".pdf")) safeName += ".pdf";
                    File file = new File(dir, safeName);
                    try (FileOutputStream out = new FileOutputStream(file)) { out.write(bytes); out.flush(); }
                    Uri uri = FileProvider.getUriForFile(MainActivity.this,
                        getPackageName() + ".fileprovider", file);
                    Intent send = new Intent(Intent.ACTION_SEND);
                    send.setType("application/pdf");
                    send.putExtra(Intent.EXTRA_STREAM, uri);
                    send.setClipData(android.content.ClipData.newUri(getContentResolver(), safeName, uri));
                    send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    startActivity(Intent.createChooser(send, "مشاركة ملف PDF"));
                } catch (Exception e) {
                    Toast.makeText(MainActivity.this, "تعذرت مشاركة PDF: " + e.getMessage(), Toast.LENGTH_LONG).show();
                }
            });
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

    @Override public void onBackPressed() {
        if (webView != null && webView.canGoBack()) webView.goBack();
        else super.onBackPressed();
    }

    @Override protected void onDestroy() {
        if (webView != null) { webView.destroy(); webView = null; }
        super.onDestroy();
    }
}
