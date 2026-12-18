package com.kicomods.tribuna;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import java.io.ByteArrayInputStream;
import java.io.FilterInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;

public class MainActivity extends Activity {
    private static final String LOCAL_HOST = "appassets.androidplatform.net";
    private static final String HOME = "https://" + LOCAL_HOST + "/index.html";
    private WebView webView;
    private RequiredUpdate requiredUpdate;
    private FrameLayout root;
    private View fullscreenView;
    private WebChromeClient.CustomViewCallback fullscreenCallback;

    @Override public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(11, 16, 14));
        if (Build.VERSION.SDK_INT >= 35) {
            root.setOnApplyWindowInsetsListener((view, insets) -> {
                android.graphics.Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return insets;
            });
        }
        webView = new WebView(this);
        root.addView(webView, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMediaPlaybackRequiresUserGesture(true);
        webView.setWebViewClient(new AppClient());
        webView.setWebChromeClient(new WebChromeClient() {
            @Override public void onShowCustomView(View view, CustomViewCallback callback) {
                if (fullscreenView != null) { callback.onCustomViewHidden(); return; }
                fullscreenView = view;
                fullscreenCallback = callback;
                webView.setVisibility(View.GONE);
                root.addView(view, new FrameLayout.LayoutParams(-1, -1));
            }
            @Override public void onHideCustomView() { closeFullscreen(); }
        });
        if (savedInstanceState == null || webView.restoreState(savedInstanceState) == null) webView.loadUrl(HOME);
        requiredUpdate = new RequiredUpdate(this, () -> {
            closeFullscreen();
            webView.evaluateJavascript("document.querySelector('#player-dialog')?.close()", null);
            webView.setVisibility(View.INVISIBLE);
        });
    }

    @Override protected void onResume() {
        super.onResume();
        requiredUpdate.check();
    }

    private void closeFullscreen() {
        if (fullscreenView == null) return;
        root.removeView(fullscreenView);
        fullscreenView = null;
        webView.setVisibility(View.VISIBLE);
        fullscreenCallback.onCustomViewHidden();
        fullscreenCallback = null;
    }

    @Override public void onBackPressed() {
        if (fullscreenView != null) { closeFullscreen(); return; }
        webView.evaluateJavascript("(function(){var d=document.querySelector('#player-dialog');if(d&&d.open){d.close();return true;}return false;})()", result -> {
            if ("true".equals(result)) return;
            if (webView.canGoBack()) webView.goBack(); else super.onBackPressed();
        });
    }

    @Override protected void onSaveInstanceState(Bundle outState) {
        webView.saveState(outState);
        super.onSaveInstanceState(outState);
    }

    @Override protected void onDestroy() {
        requiredUpdate.close();
        closeFullscreen();
        ((ViewGroup) webView.getParent()).removeView(webView);
        webView.destroy();
        super.onDestroy();
    }

    private final class AppClient extends WebViewClient {
        @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            if (!request.isForMainFrame()) return false;
            if ("https".equals(uri.getScheme()) && LOCAL_HOST.equals(uri.getHost())) return false;
            if ("https".equals(uri.getScheme()) || "http".equals(uri.getScheme()) || "mailto".equals(uri.getScheme())) {
                try { startActivity(new Intent(Intent.ACTION_VIEW, uri)); }
                catch (ActivityNotFoundException e) { Toast.makeText(MainActivity.this, "No hay una aplicación para abrir este enlace", Toast.LENGTH_SHORT).show(); }
            }
            return true;
        }

        @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            if (!"https".equals(uri.getScheme()) || !LOCAL_HOST.equals(uri.getHost())) return null;
            if (!"GET".equals(request.getMethod())) return error(405, "Method Not Allowed");
            if ("/index.html".equals(uri.getPath()) || "/".equals(uri.getPath())) {
                try { return new WebResourceResponse("text/html", "UTF-8", getAssets().open("index.html")); }
                catch (IOException e) { return error(500, "Asset Error"); }
            }
            return proxy(uri, request.getRequestHeaders());
        }
    }

    // Mirrors the fixed Netlify routes bundled with the original site.
    private WebResourceResponse proxy(Uri uri, Map<String, String> headers) {
        String path = uri.getEncodedPath();
        if (path == null || path.contains("%") || path.contains("..") || path.contains("\\")) return error(404, "Not Found");
        String destination;
        String referer = null;
        String origin = null;
        if (path.startsWith("/canal/embed1/")) destination = "https://embed.ksdjugfssddeports.com/embed/" + path.substring("/canal/embed1/".length());
        else if (path.startsWith("/canal/embed2/")) destination = "https://embed.ksdjugfssddeports.com/embed2/" + path.substring("/canal/embed2/".length());
        else {
            String host;
            String group;
            if (path.startsWith("/canal/deportes/")) { group = "deportes"; host = "deportes.ksdjugfssddeports.com"; }
            else if (path.startsWith("/canal/regionales/")) { group = "regionales"; host = "regionales.saohgdassregions.com"; }
            else return error(404, "Not Found");
            String suffix = path.substring(("/canal/" + group + "/").length());
            if (suffix.equals("stream")) {
                destination = "https://" + host + "/stream.php";
                referer = "https://embed.ksdjugfssddeports.com/";
            } else if (suffix.startsWith("media/")) {
                destination = "https://" + host + "/latam/" + suffix.substring("media/".length());
                referer = "https://" + host + "/";
                origin = "https://" + host;
            } else return error(404, "Not Found");
        }
        if (uri.getEncodedQuery() != null) destination += "?" + uri.getEncodedQuery();
        HttpURLConnection connection = null;
        try {
            connection = (HttpURLConnection) new URL(destination).openConnection();
            connection.setInstanceFollowRedirects(false);
            connection.setConnectTimeout(12000);
            connection.setReadTimeout(15000);
            if (referer != null) connection.setRequestProperty("Referer", referer);
            if (origin != null) connection.setRequestProperty("Origin", origin);
            String range = headers.get("Range");
            if (range != null) connection.setRequestProperty("Range", range);
            int code = connection.getResponseCode();
            if (code < 200 || code >= 300) { connection.disconnect(); return error(502, "Upstream Error"); }
            String contentType = connection.getContentType();
            String mime = contentType == null ? "application/octet-stream" : contentType.split(";")[0].trim();
            Map<String, String> responseHeaders = new HashMap<>();
            for (String name : new String[]{"Content-Range", "Accept-Ranges", "Content-Length"}) {
                String value = connection.getHeaderField(name);
                if (value != null) responseHeaders.put(name, value);
            }
            final HttpURLConnection opened = connection;
            InputStream body = new FilterInputStream(connection.getInputStream()) {
                @Override public void close() throws IOException { try { super.close(); } finally { opened.disconnect(); } }
            };
            return new WebResourceResponse(mime, null, code, code == 206 ? "Partial Content" : "OK", responseHeaders, body);
        } catch (IOException e) {
            if (connection != null) connection.disconnect();
            return error(502, "Upstream Error");
        }
    }

    private WebResourceResponse error(int status, String reason) {
        return new WebResourceResponse("text/plain", "UTF-8", status, reason, new HashMap<>(),
                new ByteArrayInputStream(reason.getBytes(StandardCharsets.UTF_8)));
    }
}
