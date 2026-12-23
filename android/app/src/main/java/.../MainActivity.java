package com.tinagodhani.pyqapp;

import android.os.Bundle;
import android.view.WindowManager;
import android.webkit.WebView;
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

    WebView webView = getBridge().getWebView();
    webView.addJavascriptInterface(new SecurityBridge(), "AndroidSecurity");
    webView.addJavascriptInterface(new BillingBridge(), "AndroidBilling");
  }
}
