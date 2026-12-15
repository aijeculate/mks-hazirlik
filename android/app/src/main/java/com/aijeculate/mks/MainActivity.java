package com.aijeculate.mks;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ContentValues;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONArray;
import org.json.JSONObject;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.speech.tts.Voice;

import java.util.Locale;

public class MainActivity extends Activity {
    private WebView web;
    private TextToSpeech tts;
    private volatile boolean ttsReady = false;
    private ValueCallback<Uri[]> fileCb;
    private static final int PICK_FILE = 41;

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setBackgroundColor(Color.TRANSPARENT);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);       // ilerleme localStorage'da tutulur
        s.setAllowFileAccess(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        s.setUserAgentString(s.getUserAgentString() + " MKSApp");
        web.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if ("file".equals(u.getScheme())) return false;
                startActivity(new Intent(Intent.ACTION_VIEW, u));   // dış bağlantılar tarayıcıda açılır
                return true;
            }
        });

        // Yedek yükleme için dosya seçici
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams params) {
                if (fileCb != null) fileCb.onReceiveValue(null);
                fileCb = cb;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("*/*");
                try { startActivityForResult(Intent.createChooser(i, "Yedek dosyasını seç"), PICK_FILE); }
                catch (Exception e) { fileCb = null; return false; }
                return true;
            }
        });

        // Sesli dinleme: Android'in metin okuma motoru. Seçilen motor hatırlanır.
        prefs = getSharedPreferences("mks", MODE_PRIVATE);
        initTts(prefs.getString("engine", null));
        web.addJavascriptInterface(new Bridge(), "MKSNative");

        setContentView(web);
        if (state != null) web.restoreState(state);
        else web.loadUrl("file:///android_asset/www/index.html");
    }

    private SharedPreferences prefs;
    private String curVoice = "";
    private static final String GOOGLE_TTS = "com.google.android.tts";

    private void initTts(String engine) {
        ttsReady = false;
        curVoice = "";
        if (tts != null) { try { tts.stop(); tts.shutdown(); } catch (Exception e) { } }
        TextToSpeech.OnInitListener l = status -> {
            if (status == TextToSpeech.SUCCESS) {
                int r = tts.setLanguage(new Locale("tr", "TR"));
                ttsReady = r != TextToSpeech.LANG_MISSING_DATA && r != TextToSpeech.LANG_NOT_SUPPORTED;
            }
            web.post(() -> web.evaluateJavascript("window.__ttsInit && window.__ttsInit(" + ttsReady + ")", null));
        };
        tts = engine == null || engine.isEmpty() ? new TextToSpeech(this, l) : new TextToSpeech(this, l, engine);
        tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
            @Override public void onStart(String id) { }
            @Override public void onDone(String id) { done(id); }
            @Override public void onError(String id) { done(id); }
            @Override public void onStop(String id, boolean interrupted) { done(id); }
        });
    }

    private boolean installed(String pkg) {
        try { getPackageManager().getPackageInfo(pkg, 0); return true; } catch (PackageManager.NameNotFoundException e) { return false; }
    }

    private void open(Intent i) {
        runOnUiThread(() -> { try { startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); } catch (Exception e) { } });
    }

    private String currentEngine() {
        String saved = prefs.getString("engine", null);
        if (saved != null && !saved.isEmpty()) return saved;
        return tts != null && tts.getDefaultEngine() != null ? tts.getDefaultEngine() : "";
    }

    private void done(String id) {
        web.post(() -> web.evaluateJavascript("window.__ttsDone && window.__ttsDone(" + JSONObject.quote(id) + ")", null));
    }

    private class Bridge {
        @JavascriptInterface public boolean ttsAvailable() { return ttsReady; }
        @JavascriptInterface public void speak(String id, String text, float rate) { speak2(id, text, rate, 1f, ""); }
        @JavascriptInterface public void speak2(String id, String text, float rate, float pitch, String voice) {
            if (!ttsReady) { done(id); return; }
            try {
                if (voice != null && !voice.equals(curVoice)) {
                    if (voice.isEmpty()) tts.setLanguage(new Locale("tr", "TR"));
                    else if (tts.getVoices() != null) for (Voice v : tts.getVoices()) if (v.getName().equals(voice)) { tts.setVoice(v); break; }
                    curVoice = voice;
                }
            } catch (Exception e) { }
            tts.setSpeechRate(rate);
            tts.setPitch(pitch);
            tts.speak(text, TextToSpeech.QUEUE_FLUSH, new Bundle(), id);
        }
        // Motorlar ve Türkçe sesler, JSON olarak
        @JavascriptInterface public String ttsInfo() {
            JSONObject o = new JSONObject();
            try {
                o.put("ready", ttsReady);
                o.put("engine", tts != null && tts.getDefaultEngine() != null ? currentEngine() : "");
                o.put("google", installed(GOOGLE_TTS));
                JSONArray es = new JSONArray();
                if (tts != null) for (TextToSpeech.EngineInfo e : tts.getEngines()) es.put(new JSONObject().put("name", e.name).put("label", e.label));
                o.put("engines", es);
                JSONArray vs = new JSONArray();
                if (ttsReady && tts.getVoices() != null) for (Voice v : tts.getVoices()) {
                    if (v.getLocale() == null || !"tr".equals(v.getLocale().getLanguage())) continue;
                    boolean missing = v.getFeatures() != null && v.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED);
                    vs.put(new JSONObject().put("name", v.getName()).put("q", v.getQuality()).put("net", v.isNetworkConnectionRequired()).put("missing", missing));
                }
                o.put("voices", vs);
            } catch (Exception e) { }
            return o.toString();
        }
        @JavascriptInterface public void setEngine(String pkg) {
            prefs.edit().putString("engine", pkg).apply();
            runOnUiThread(() -> initTts(pkg));
        }
        @JavascriptInterface public void openTtsSettings() { open(new Intent("com.android.settings.TTS_SETTINGS")); }
        @JavascriptInterface public void installVoices() {
            Intent i = new Intent(TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA);
            String e = currentEngine(); if (!e.isEmpty()) i.setPackage(e);
            open(i);
        }
        @JavascriptInterface public void getGoogleTts() {
            Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=" + GOOGLE_TTS));
            if (i.resolveActivity(getPackageManager()) == null) i = new Intent(Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store/apps/details?id=" + GOOGLE_TTS));
            open(i);
        }
        @JavascriptInterface public void stop() { if (tts != null) tts.stop(); }
        // Yedeği İndirilenler klasörüne yazar; yeri döndürür, olmazsa boş metin
        @JavascriptInterface public String saveBackup(String name, String text) {
            byte[] data = text.getBytes(StandardCharsets.UTF_8);
            try {
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues cv = new ContentValues();
                    cv.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                    cv.put(MediaStore.MediaColumns.MIME_TYPE, "application/json");
                    cv.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                    Uri uri = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, cv);
                    if (uri == null) return "";
                    try (OutputStream os = getContentResolver().openOutputStream(uri)) { os.write(data); }
                    return "İndirilenler/" + name;
                } else {
                    File dir = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
                    File f = new File(dir, name);
                    try (FileOutputStream os = new FileOutputStream(f)) { os.write(data); }
                    return f.getAbsolutePath();
                }
            } catch (Exception e) { return ""; }
        }
        @JavascriptInterface public void keepAwake(boolean on) {
            runOnUiThread(() -> {
                if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        if (req == PICK_FILE && fileCb != null) {
            Uri u = (res == RESULT_OK && data != null) ? data.getData() : null;
            fileCb.onReceiveValue(u != null ? new Uri[]{u} : null);
            fileCb = null;
            return;
        }
        super.onActivityResult(req, res, data);
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    protected void onDestroy() {
        if (tts != null) { tts.stop(); tts.shutdown(); }
        super.onDestroy();
    }

    // Geri tuşu: sayfanın kendi geçmişi (onay penceresi, ana sayfaya dönüş) önce çalışır,
    // geçmiş bitince uygulama kapanır.
    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }
}
