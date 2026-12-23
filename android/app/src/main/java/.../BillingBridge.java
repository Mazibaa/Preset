package com.tinagodhani.pyqapp;
import android.webkit.JavascriptInterface;

public class BillingBridge {
  @JavascriptInterface
  public String launchPurchase(String planId) {
    // Google Play Billing Library launchBillingFlow hook
    return "pending_billing_flow_" + planId;
  }
}
