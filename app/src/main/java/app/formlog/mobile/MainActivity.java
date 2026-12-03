package app.formlog.mobile;

import android.app.Activity;
import android.content.res.AssetManager;
import android.os.Bundle;
import android.view.View;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Collections;

public final class MainActivity extends Activity {
    private static final String ORIGIN = "https://formlog.invalid/";
    private WebView browser;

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
        setContentView(browser);
        browser.loadUrl(ORIGIN + "index.html");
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
