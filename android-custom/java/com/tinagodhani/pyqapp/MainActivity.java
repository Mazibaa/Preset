package com.tinagodhani.pyqapp;

import android.os.Bundle;
import android.view.WindowManager;
import android.webkit.WebView;
import android.view.View;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
  @Override
  public void onCreate(Bundle savedInstanceState) {
    super.onCreate(savedInstanceState);
    // Screenshot & Screen Recording Block
    getWindow().setFlags(
      WindowManager.LayoutParams.FLAG_SECURE,
      WindowManager.LayoutParams.FLAG_SECURE
    );

    // Android 15+ draws edge to edge: keep the app clear of system bars and keyboard
    View root = findViewById(android.R.id.content);
    ViewCompat.setOnApplyWindowInsetsListener(root, (v, insets) -> {
      Insets b = insets.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.ime());
      v.setPadding(b.left, b.top, b.right, b.bottom);
      return WindowInsetsCompat.CONSUMED;
    });

    WebView webView = getBridge().getWebView();
    webView.addJavascriptInterface(new SecurityBridge(this), "AndroidSecurity");
    webView.addJavascriptInterface(new BillingBridge(this, webView), "AndroidBilling");
  }
}
