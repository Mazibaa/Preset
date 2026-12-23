package com.tinagodhani.pyqapp;
import android.app.Activity;
import android.content.Context;
import android.print.PrintManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.webkit.WebViewClient;

public class SecurityBridge {
  private final Activity activity;
  private WebView printView;
  public SecurityBridge(Activity activity) { this.activity = activity; }
  @JavascriptInterface public void enableFlagSecure() {}
  @JavascriptInterface public void printHtml(String html) {
    activity.runOnUiThread(() -> {
      printView = new WebView(activity);
      printView.setWebViewClient(new WebViewClient() {
        @Override public void onPageFinished(WebView v, String url) {
          PrintManager pm = (PrintManager) activity.getSystemService(Context.PRINT_SERVICE);
          pm.print("PYQ-Test", v.createPrintDocumentAdapter("PYQ-Test"), null);
        }
      });
      printView.loadDataWithBaseURL("https://localhost/", html, "text/html", "UTF-8", null);
    });
  }
}
