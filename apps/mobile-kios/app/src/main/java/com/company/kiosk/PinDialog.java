package com.company.kiosk;

import android.app.Dialog;
import android.content.Context;
import android.os.Bundle;
import android.view.WindowManager;
import android.view.inputmethod.InputMethodManager;
import android.widget.Button;
import android.widget.EditText;
import android.widget.Toast;

public class PinDialog extends Dialog {

    private EditText pin;
    private Button exit;

    public PinDialog(Context context) {
        super(context);
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {

        super.onCreate(savedInstanceState);
        setContentView(R.layout.pin_dialog);

        pin = findViewById(R.id.pin);
        exit = findViewById(R.id.btnExit);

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
                ((MainActivity) getContext()).allowExit();

            } else {

                pin.setText("");
                Toast.makeText(getContext(), "Wrong PIN", Toast.LENGTH_SHORT).show();

            }

        });
        // 🔥 ปรับขนาด dialog ให้เหมือน AlertDialog
        WindowManager.LayoutParams params = new WindowManager.LayoutParams();
        params.copyFrom(getWindow().getAttributes());

// กว้าง ~85% ของหน้าจอ
        params.width = (int) (getContext().getResources().getDisplayMetrics().widthPixels * 0.4);
        params.height = WindowManager.LayoutParams.WRAP_CONTENT;

        getWindow().setAttributes(params);
    }
}

