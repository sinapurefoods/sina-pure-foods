package com.sinapurefoods.daftarhesab;

import android.content.Intent;
import android.net.Uri;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintDocumentInfo;
import android.print.PrintManager;
import android.os.CancellationSignal;
import android.os.ParcelFileDescriptor;
import android.print.PageRange;
import android.util.Base64;
import androidx.core.content.FileProvider;
import java.io.FileOutputStream;
import android.graphics.Color;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.File;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;

import androidx.activity.OnBackPressedCallback;
import androidx.appcompat.app.AppCompatActivity;
import androidx.webkit.WebViewAssetLoader;

import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CustomCredential;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.GetCredentialException;
import androidx.credentials.exceptions.NoCredentialException;
import com.google.android.libraries.identity.googleid.GetGoogleIdOption;
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;

import org.json.JSONObject;

public class MainActivity extends AppCompatActivity {
    private static final int RC_GOOGLE_SIGN_IN = 7104;
    private WebView webView;
    private CredentialManager credentialManager;
    private WebViewAssetLoader assetLoader;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().setStatusBarColor(Color.rgb(8, 19, 33));
        getWindow().setNavigationBarColor(Color.rgb(8, 19, 33));

        credentialManager = CredentialManager.create(this);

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
            @Override public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                view.evaluateJavascript("(function(){if(window.__androidBackInstalled||!window.go)return;window.__androidBackInstalled=true;var originalGo=window.go,stack=[],current='home';window.go=function(next){if(current!==next)stack.push(current);current=next;return originalGo(next)};window.handleAndroidBack=function(){var modal=document.querySelector('.md');if(modal){modal.remove();return true}if(stack.length){var previous=stack.pop();current=previous||'home';originalGo(current);return true}if(current!=='home'){current='home';originalGo('home');return true}if(window.AndroidAuth&&window.AndroidAuth.exitApp)window.AndroidAuth.exitApp();return true}})();", null);
            }
            @Override
            public android.webkit.WebResourceResponse shouldInterceptRequest(WebView view, android.webkit.WebResourceRequest request) {
                return assetLoader.shouldInterceptRequest(request.getUrl());
            }
        });
        setContentView(webView);
        webView.loadUrl("https://appassets.androidplatform.net/assets/index.html");

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override public void handleOnBackPressed() {
                if (webView != null) webView.evaluateJavascript("window.handleAndroidBack&&window.handleAndroidBack()", null);
                else finish();
            }
        });
    }

    private void handleGoogleCredential(GetCredentialResponse response) {
        try {
            Credential credential = response.getCredential();
            if (credential instanceof CustomCredential &&
                GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL.equals(credential.getType())) {
                GoogleIdTokenCredential google = GoogleIdTokenCredential.createFrom(((CustomCredential) credential).getData());
                String token = google.getIdToken();
                if (token == null || token.isEmpty()) throw new IllegalStateException("Google لم يرجع رمز تسجيل الدخول.");
                String quoted = JSONObject.quote(token);
                if (webView != null) webView.post(() -> webView.evaluateJavascript(
                    "window.onNativeGoogleToken && window.onNativeGoogleToken(" + quoted + ")", null));
            } else {
                showNativeSignInError("نوع بيانات اعتماد Google غير مدعوم.");
            }
        } catch (Exception e) {
            showNativeSignInError("تعذر قراءة بيانات حساب Google: " + e.getMessage());
        }
    }

    private void showNativeSignInError(String error) {
        String message = JSONObject.quote(error == null ? "تعذر تسجيل الدخول عبر Google." : error);
        runOnUiThread(() -> {
            if (webView != null) webView.evaluateJavascript(
                "document.getElementById('gateStatus') && (document.getElementById('gateStatus').textContent = " + message + ")", null);
        });
    }

    private final class AndroidAuthBridge {
        @JavascriptInterface
        public void signIn() {
            runOnUiThread(() -> {
                try {
                    GetGoogleIdOption googleOption = new GetGoogleIdOption.Builder()
                        .setFilterByAuthorizedAccounts(false)
                        .setServerClientId(getString(R.string.default_web_client_id))
                        .setAutoSelectEnabled(false)
                        .build();
                    GetCredentialRequest request = new GetCredentialRequest.Builder()
                        .addCredentialOption(googleOption)
                        .build();
                    credentialManager.getCredentialAsync(
                        MainActivity.this, request, new CancellationSignal(), getMainExecutor(),
                        new androidx.credentials.CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                            @Override public void onResult(GetCredentialResponse response) {
                                try {
                                    handleGoogleCredential(response);
                                } catch (Exception e) { showSignInError("تعذر قراءة بيانات حساب Google: " + e.getMessage()); }
                            }
                            @Override public void onError(GetCredentialException e) {
                                if (e instanceof NoCredentialException) {
                                    // Some devices suppress the Credential Manager bottom sheet.
                                    // Retry with Google's explicit Sign in with Google button flow.
                                    try {
                                        GetSignInWithGoogleOption buttonOption =
                                            new GetSignInWithGoogleOption.Builder(getString(R.string.default_web_client_id))
                                                .build();
                                        GetCredentialRequest fallbackRequest = new GetCredentialRequest.Builder()
                                            .addCredentialOption(buttonOption)
                                            .build();
                                        credentialManager.getCredentialAsync(
                                            MainActivity.this, fallbackRequest, new CancellationSignal(), getMainExecutor(),
                                            new androidx.credentials.CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                                                @Override public void onResult(GetCredentialResponse fallbackResponse) {
                                                    handleGoogleCredential(fallbackResponse);
                                                }
                                                @Override public void onError(GetCredentialException fallbackError) {
                                                    showSignInError("Google: لا توجد بيانات اعتماد متاحة. تأكد من وجود حساب Google على الجهاز وتفعيل خدمات Google، ثم حاول مرة أخرى. (" + fallbackError.getMessage() + ")");
                                                }
                                            });
                                    } catch (Exception fallbackStartError) {
                                        showSignInError("تعذر فتح اختيار حساب Google: " + fallbackStartError.getMessage());
                                    }
                                } else {
                                    showSignInError("تعذر تسجيل الدخول عبر Google: " + e.getMessage());
                                }
                            }
                        });
                } catch (Exception e) { showSignInError("تعذر بدء تسجيل الدخول عبر Google: " + e.getMessage()); }
            });
        }

        private void showSignInError(String error) {
            String message = JSONObject.quote(error == null ? "تعذر تسجيل الدخول عبر Google." : error);
            runOnUiThread(() -> {
                if (webView != null) webView.evaluateJavascript(
                    "document.getElementById('gateStatus') && (document.getElementById('gateStatus').textContent = " + message + ")", null);
            });
        }

        @JavascriptInterface
        public void saveBackup(String json) {
            if (json == null || json.isEmpty()) return;
            try {
                File target = new File(getFilesDir(), "sina-auto-backup.json");
                File temp = new File(getFilesDir(), "sina-auto-backup.tmp");
                try (FileOutputStream out = new FileOutputStream(temp)) {
                    out.write(json.getBytes(StandardCharsets.UTF_8));
                    out.getFD().sync();
                }
                if (target.exists() && !target.delete()) throw new java.io.IOException("Cannot replace backup");
                if (!temp.renameTo(target)) throw new java.io.IOException("Cannot finalize backup");
            } catch (Exception e) { android.util.Log.e("SinaBackup", "Automatic local backup failed", e); }
        }

        @JavascriptInterface
        public void sharePdf(String base64, String filename) {
            try {
                byte[] bytes = Base64.decode(base64, Base64.DEFAULT);
                File dir = new File(getCacheDir(), "shared");
                if (!dir.exists() && !dir.mkdirs()) throw new java.io.IOException("Cannot create share directory");
                String safe = (filename == null ? "Sina-Report.pdf" : filename).replaceAll("[^A-Za-z0-9._-]", "_");
                if (!safe.toLowerCase().endsWith(".pdf")) safe += ".pdf";
                File file = new File(dir, safe);
                try (FileOutputStream out = new FileOutputStream(file)) { out.write(bytes); out.flush(); }
                Uri uri = FileProvider.getUriForFile(MainActivity.this, getPackageName() + ".fileprovider", file);
                Intent intent = new Intent(Intent.ACTION_SEND);
                intent.setType("application/pdf");
                intent.putExtra(Intent.EXTRA_STREAM, uri);
                intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                runOnUiThread(() -> startActivity(Intent.createChooser(intent, "مشاركة ملف PDF")));
            } catch (Exception e) { android.util.Log.e("SinaShare", "PDF share failed", e); }
        }

        @JavascriptInterface
        public void printPdf(String base64, String filename, int pageCount) {
            try {
                byte[] bytes = Base64.decode(base64, Base64.DEFAULT);
                runOnUiThread(() -> {
                    PrintManager manager = (PrintManager) getSystemService(PRINT_SERVICE);
                    String name = filename == null ? "Sina-Report" : filename.replaceAll("[^A-Za-z0-9._-]", "_");
                    manager.print(name, new PdfPrintAdapter(bytes, Math.max(1, Math.min(10, pageCount))), new PrintAttributes.Builder().build());
                });
            } catch (Exception e) { android.util.Log.e("SinaPrint", "PDF print failed", e); }
        }

        @JavascriptInterface
        public void exitApp() { runOnUiThread(() -> finish()); }

        @JavascriptInterface
        public void signOut() {
            // Firebase sign-out is handled by the web app; Google credentials are requested interactively next time.
        }
    }

    private static final class PdfPrintAdapter extends PrintDocumentAdapter {
        private final byte[] pdf;
        private final int pageCount;
        PdfPrintAdapter(byte[] pdf, int pageCount) { this.pdf = pdf; this.pageCount = pageCount; }
        @Override public void onLayout(android.print.PrintAttributes oldAttributes, android.print.PrintAttributes newAttributes,
                CancellationSignal cancellationSignal, LayoutResultCallback callback, Bundle extras) {
            if (cancellationSignal.isCanceled()) { callback.onLayoutCancelled(); return; }
            PrintDocumentInfo info = new PrintDocumentInfo.Builder("Sina-Report.pdf")
                .setContentType(PrintDocumentInfo.CONTENT_TYPE_DOCUMENT)
                .setPageCount(pageCount).build();
            callback.onLayoutFinished(info, true);
        }
        @Override public void onWrite(PageRange[] pages, ParcelFileDescriptor destination, CancellationSignal cancellationSignal,
                WriteResultCallback callback) {
            try (FileOutputStream out = new FileOutputStream(destination.getFileDescriptor())) {
                if (cancellationSignal.isCanceled()) { callback.onWriteCancelled(); return; }
                out.write(pdf); out.flush(); callback.onWriteFinished(new PageRange[]{PageRange.ALL_PAGES});
            } catch (Exception e) { callback.onWriteFailed(e.getMessage()); }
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
