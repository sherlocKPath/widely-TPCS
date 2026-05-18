package com.company.kiosk;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.text.InputType;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.EditText;
import android.widget.Toast;

public class MainActivity extends Activity {

    private WebView webView;

    private boolean allowExit = false;
    private boolean needPin = false;

    private Handler handler = new Handler(Looper.getMainLooper());
    private boolean isLongPress = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {

        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);

        getWindow().setFlags(
                WindowManager.LayoutParams.FLAG_SECURE,
                WindowManager.LayoutParams.FLAG_SECURE
        );

        hideSystemUI();

        webView = findViewById(R.id.webview);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);

        webView.setWebViewClient(new WebViewClient());

        loadSavedUrl();

        // 🔥 กดค้าง 10 วิ → ใส่ PIN → เมนู
        webView.setOnTouchListener((v, event) -> {

            switch (event.getAction()) {

                case MotionEvent.ACTION_DOWN:
                    isLongPress = true;

                    handler.postDelayed(() -> {
                        if (isLongPress) {
                            showPinForMenu();
                        }
                    }, 10000);
                    break;

                case MotionEvent.ACTION_UP:
                case MotionEvent.ACTION_CANCEL:
                    isLongPress = false;
                    handler.removeCallbacksAndMessages(null);
                    break;
            }

            return false;
        });
    }

    private void loadSavedUrl() {
        String url = getSharedPreferences("CONFIG", Context.MODE_PRIVATE)
                .getString("URL", "http://192.168.1.63:3000");

        webView.loadUrl(url);
    }

    private String getSavedPin() {
        return getSharedPreferences("CONFIG", Context.MODE_PRIVATE)
                .getString("PIN", "12345");
    }

    @Override
    protected void onStart() {
        super.onStart();
        try { startLockTask(); } catch (Exception ignored) {}
    }

    private void hideSystemUI() {
        getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                        | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_FULLSCREEN
        );
    }

    @Override
    protected void onResume() {
        super.onResume();
        hideSystemUI();

        if (needPin && !allowExit) {
            needPin = false;
            new PinDialog(this).show();
        }
    }

    @Override
    protected void onUserLeaveHint() {
        if (!allowExit) needPin = true;
    }

    @Override
    protected void onStop() {
        super.onStop();
        if (!allowExit) startActivity(new Intent(this, MainActivity.class));
    }

    @Override
    public void onBackPressed() {
        if (!allowExit) {
            new PinDialog(this).show();
        } else {
            super.onBackPressed();
        }
    }

    // ========================
    // 🔐 PIN ก่อนเข้า MENU
    // ========================
    private void showPinForMenu() {

        EditText input = new EditText(this);
        input.setInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_VARIATION_PASSWORD);

        // 🔥 เพิ่มตรงนี้
        input.setFilters(new android.text.InputFilter[]{
                new android.text.InputFilter.LengthFilter(5)
        });

        new AlertDialog.Builder(this)
                .setTitle("Enter PIN")
                .setView(input)
                .setPositiveButton("OK", (d, w) -> {

                    if (input.getText().toString().equals(getSavedPin())) {
                        showMenu();
                    } else {
                        Toast.makeText(this, "Wrong PIN", Toast.LENGTH_SHORT).show();
                    }

                })
                .show();
    }

    // ========================
    // 📋 MENU
    // ========================
    private void showMenu() {

        new AlertDialog.Builder(this)
                .setTitle("Settings")
                .setItems(new String[]{"Change IP", "Change PIN"}, (dialog, which) -> {

                    if (which == 0) {
                        showEditUrlDialog();
                    } else {
                        showChangePinDialog();
                    }

                })
                .show();
    }

    // ========================
    // 🌐 CHANGE IP
    // ========================
    private void showEditUrlDialog() {

        EditText input = new EditText(this);
        input.setText(getSharedPreferences("CONFIG", MODE_PRIVATE).getString("URL", ""));

        new AlertDialog.Builder(this)
                .setTitle("Edit IP / URL")
                .setView(input)
                .setPositiveButton("Save", (d, w) -> {

                    String newUrl = input.getText().toString();

                    if (!newUrl.startsWith("http")) {
                        newUrl = "http://" + newUrl;
                    }

                    getSharedPreferences("CONFIG", MODE_PRIVATE)
                            .edit()
                            .putString("URL", newUrl)
                            .apply();

                    webView.loadUrl(newUrl);

                })
                .show();
    }

    // ========================
    // 🔑 CHANGE PIN
    // ========================
    private void showChangePinDialog() {

        EditText input = new EditText(this);
        input.setHint("New PIN (5 digits)");
        input.setInputType(InputType.TYPE_CLASS_NUMBER);

        // 🔥 เพิ่มตรงนี้
        input.setFilters(new android.text.InputFilter[]{
                new android.text.InputFilter.LengthFilter(5)
        });

        new AlertDialog.Builder(this)
                .setTitle("Change PIN")
                .setView(input)
                .setPositiveButton("Save", (d, w) -> {

                    String newPin = input.getText().toString();

                    if (newPin.length() == 5) {

                        getSharedPreferences("CONFIG", MODE_PRIVATE)
                                .edit()
                                .putString("PIN", newPin)
                                .apply();

                        Toast.makeText(this, "PIN Updated", Toast.LENGTH_SHORT).show();

                    } else {
                        Toast.makeText(this, "PIN must be 5 digits", Toast.LENGTH_SHORT).show();
                    }

                })
                .show();
    }

    public void allowExit() {
        allowExit = true;
        try { stopLockTask(); } catch (Exception ignored) {}
        finish();
    }
}
