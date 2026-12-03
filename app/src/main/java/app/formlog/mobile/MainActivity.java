package app.formlog.mobile;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.res.AssetManager;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Collections;

public final class MainActivity extends Activity {
    private static final String ORIGIN = "https://formlog.invalid/";
    private WebView browser;
    private static final int PICK_EXERCISES = 1;
    private ValueCallback<Uri[]> pendingFile;

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().setStatusBarColor(0xfff7f7f0);
        getWindow().setNavigationBarColor(0xfff7f7f0);
        getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        browser = new WebView(this);
        browser.setBackgroundColor(0xfff7f7f0);
        browser.getSettings().setJavaScriptEnabled(true);
        browser.getSettings().setDomStorageEnabled(true);
        browser.getSettings().setAllowFileAccess(false);
        browser.getSettings().setAllowContentAccess(false);
        browser.setWebViewClient(new LocalAssets(getAssets()));
        browser.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
                                                       FileChooserParams params) {
                if (pendingFile != null) pendingFile.onReceiveValue(null);
                pendingFile = callback;
                Intent picker = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                picker.addCategory(Intent.CATEGORY_OPENABLE);
                // Providers use several MIME types for CSV, including application/octet-stream.
                picker.setType("*/*");
                try {
                    startActivityForResult(picker, PICK_EXERCISES);
                } catch (ActivityNotFoundException e) {
                    pendingFile = null;
                    callback.onReceiveValue(null);
                }
                return true;
            }
        });
        setContentView(browser);
        browser.loadUrl(ORIGIN + "index.html");
    }

    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request != PICK_EXERCISES || pendingFile == null) return;
        Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
        ValueCallback<Uri[]> callback = pendingFile;
        pendingFile = null;
        callback.onReceiveValue(uri != null && "content".equals(uri.getScheme()) ? new Uri[]{uri} : null);
    }

    private static final class LocalAssets extends WebViewClient {
            private final AssetManager assets;
            LocalAssets(AssetManager assets) { this.assets = assets; }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return true;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                String address = request.getUrl().toString();
                if (address.startsWith(ORIGIN)) {
                    String name = address.substring(ORIGIN.length());
                    if (name.matches("[A-Za-z0-9_.-]+")) {
                        try {
                            return new WebResourceResponse(mimeType(name), null, assets.open(name));
                        } catch (IOException ignored) { }
                    }
                }
                return new WebResourceResponse("text/plain", "UTF-8", 404, "Missing",
                        Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
            }
    }

    private static String mimeType(String name) {
        if (name.endsWith(".html")) return "text/html";
        if (name.endsWith(".js")) return "application/javascript";
        if (name.endsWith(".css")) return "text/css";
        if (name.endsWith(".ttf")) return "font/ttf";
        return "image/png";
    }

    @Override public void onBackPressed() {
        browser.evaluateJavascript("typeof goBack === 'function' && goBack()", result -> {
            if (!"true".equals(result)) finish();
        });
    }
}
