package com.company.kiosk;

import android.app.Dialog;
import android.content.Context;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.drawable.ColorDrawable;
import android.os.Bundle;
import android.view.WindowManager;
import android.view.inputmethod.InputMethodManager;
import android.widget.Button;
import android.widget.EditText;
import android.widget.TextView;
import android.widget.Toast;

public class PinDialog extends Dialog {

    private EditText pin;
    private Button exit;
    private Button close;
    private TextView versionText;

    private final Runnable onSuccess;

    public PinDialog(Context context) {
        this(context, null);
    }

    public PinDialog(Context context, Runnable onSuccess) {
        super(context);
        this.onSuccess = onSuccess;
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {

        super.onCreate(savedInstanceState);

        if (getWindow() != null) {
            getWindow().setBackgroundDrawable(new ColorDrawable(Color.TRANSPARENT));
        }

        setContentView(R.layout.pin_dialog);

        pin = findViewById(R.id.pin);
        exit = findViewById(R.id.btnExit);
        close = findViewById(R.id.btnClose);
        versionText = findViewById(R.id.versionText);

        versionText.setText("Version " + getAppVersion());

        pin.requestFocus();

        getWindow().setSoftInputMode(
                WindowManager.LayoutParams.SOFT_INPUT_STATE_ALWAYS_VISIBLE
        );

        InputMethodManager imm =
                (InputMethodManager) getContext().getSystemService(Context.INPUT_METHOD_SERVICE);

        imm.showSoftInput(pin, InputMethodManager.SHOW_IMPLICIT);

        exit.setOnClickListener(v -> {

            String enteredPin = pin.getText().toString();

            String savedPin = getContext()
                    .getSharedPreferences("CONFIG", Context.MODE_PRIVATE)
                    .getString("PIN", "12345");

            if (enteredPin.equals(savedPin)) {

                dismiss();

                if (onSuccess != null) {
                    onSuccess.run();
                } else {
                    ((MainActivity) getContext()).allowExit();
                }

            } else {

                pin.setText("");
                Toast.makeText(getContext(), "Wrong PIN", Toast.LENGTH_SHORT).show();

            }

        });

        close.setOnClickListener(v -> dismiss());

        WindowManager.LayoutParams params = new WindowManager.LayoutParams();
        params.copyFrom(getWindow().getAttributes());

        params.width = (int) (getContext().getResources().getDisplayMetrics().widthPixels * 0.4);
        params.height = WindowManager.LayoutParams.WRAP_CONTENT;

        getWindow().setAttributes(params);
    }

    private String getAppVersion() {
        try {
            PackageInfo info = getContext().getPackageManager()
                    .getPackageInfo(getContext().getPackageName(), 0);
            return info.versionName;
        } catch (PackageManager.NameNotFoundException e) {
            return "1.0.2";
        }
    }
}
