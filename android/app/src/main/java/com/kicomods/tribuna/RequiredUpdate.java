package com.kicomods.tribuna;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.widget.Toast;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

import org.json.JSONArray;
import org.json.JSONObject;

final class RequiredUpdate {
    private static final String REPO = "masterth978/Prueba";
    private static final String TAG_PREFIX = "tribuna-v";
    private static final String RELEASES = "https://github.com/" + REPO + "/releases/download/";
    private static final String LATEST_API = "https://api.github.com/repos/" + REPO + "/releases/latest";
    private final Activity activity;
    private final SharedPreferences preferences;
    private final int installedVersion;
    private final Runnable stopPlayback;
    private AlertDialog dialog;
    private boolean checking;

    RequiredUpdate(Activity activity, Runnable stopPlayback) {
        this.activity = activity;
        this.stopPlayback = stopPlayback;
        preferences = activity.getSharedPreferences("required_update", Activity.MODE_PRIVATE);
        try {
            installedVersion = activity.getPackageManager()
                    .getPackageInfo(activity.getPackageName(), 0).versionCode;
        } catch (android.content.pm.PackageManager.NameNotFoundException e) {
            throw new IllegalStateException(e);
        }
    }

    void check() {
        showIfRequired();
        if (checking) return;
        checking = true;
        new Thread(() -> {
            int latest = fetchLatest();
            activity.runOnUiThread(() -> {
                checking = false;
                if (activity.isFinishing() || activity.isDestroyed()) return;
                if (latest > Math.max(installedVersion, requiredVersion())) {
                    preferences.edit().putInt("version", latest).apply();
                }
                showIfRequired();
            });
        }, "tribuna-update").start();
    }

    private int requiredVersion() {
        return preferences.getInt("version", 0);
    }

    private void showIfRequired() {
        if (requiredVersion() <= installedVersion || dialog != null) return;
        stopPlayback.run();
        dialog = new AlertDialog.Builder(activity)
                .setTitle("Actualización obligatoria")
                .setMessage("Hay una nueva versión de Tribuna. Descarga el APK y ábrelo para instalarlo. Después podrás volver a usar la aplicación.")
                .setCancelable(false)
                .setPositiveButton("Descargar APK", null)
                .create();
        dialog.show();
        dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(view -> {
            try {
                activity.startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(downloadUrl(requiredVersion()))));
            } catch (ActivityNotFoundException e) {
                Toast.makeText(activity, "No se encontró un navegador para descargar la actualización.", Toast.LENGTH_LONG).show();
            }
        });
    }

    void close() {
        if (dialog != null) dialog.dismiss();
    }

    static String downloadUrl(int version) {
        return RELEASES + TAG_PREFIX + version + "/Tribuna.apk";
    }

    static int parseRelease(String response) throws org.json.JSONException {
        JSONObject release = new JSONObject(response);
        if (release.optBoolean("draft") || release.optBoolean("prerelease")) return 0;
        String tag = release.optString("tag_name");
        if (!tag.matches(TAG_PREFIX + "[1-9][0-9]{0,9}")) return 0;
        long version = Long.parseLong(tag.substring(TAG_PREFIX.length()));
        if (version > 2100000000) return 0;
        JSONArray assets = release.optJSONArray("assets");
        if (assets == null) return 0;
        for (int i = 0; i < assets.length(); i++) {
            JSONObject asset = assets.optJSONObject(i);
            if (asset != null && "uploaded".equals(asset.optString("state"))
                    && "Tribuna.apk".equals(asset.optString("name"))
                    && downloadUrl((int) version).equals(asset.optString("browser_download_url"))) {
                return (int) version;
            }
        }
        return 0;
    }

    private static int fetchLatest() {
        HttpURLConnection connection = null;
        try {
            connection = (HttpURLConnection) new URL(LATEST_API).openConnection();
            connection.setInstanceFollowRedirects(false);
            connection.setConnectTimeout(5000);
            connection.setReadTimeout(5000);
            connection.setRequestProperty("Accept", "application/vnd.github+json");
            connection.setRequestProperty("User-Agent", "Tribuna-Android");
            if (connection.getResponseCode() != 200) return 0;
            try (InputStream input = connection.getInputStream();
                 ByteArrayOutputStream output = new ByteArrayOutputStream()) {
                byte[] buffer = new byte[4096];
                int count;
                while ((count = input.read(buffer)) != -1) {
                    if (output.size() + count > 262144) return 0;
                    output.write(buffer, 0, count);
                }
                return parseRelease(new String(output.toByteArray(), StandardCharsets.UTF_8));
            }
        } catch (java.io.IOException | org.json.JSONException invalidOrUnavailable) {
            return 0;
        } finally {
            if (connection != null) connection.disconnect();
        }
    }
}
