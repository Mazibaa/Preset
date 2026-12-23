package com.tinagodhani.pyqapp;
import android.app.Activity;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import com.android.billingclient.api.*;
import java.util.Collections;
import java.util.List;
import org.json.JSONObject;

public class BillingBridge implements PurchasesUpdatedListener {
  private final Activity activity;
  private final WebView web;
  private final BillingClient client;

  public BillingBridge(Activity activity, WebView web) {
    this.activity = activity;
    this.web = web;
    client = BillingClient.newBuilder(activity).setListener(this)
      .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build()).build();
  }

  private boolean ok(BillingResult r) { return r.getResponseCode() == BillingClient.BillingResponseCode.OK; }

  private void emit(String event, String token, String productId, String error) {
    try {
      JSONObject d = new JSONObject().put("token", token).put("productId", productId).put("error", error);
      activity.runOnUiThread(() -> web.evaluateJavascript(
        "window.dispatchEvent(new CustomEvent('" + event + "',{detail:" + d + "}))", null));
    } catch (Exception ignored) {}
  }

  private void connect(Runnable then) {
    if (client.isReady()) { then.run(); return; }
    client.startConnection(new BillingClientStateListener() {
      @Override public void onBillingSetupFinished(BillingResult r) {
        if (ok(r)) then.run(); else emit("billing:result", null, null, r.getDebugMessage());
      }
      @Override public void onBillingServiceDisconnected() {}
    });
  }

  @JavascriptInterface public void launchPurchase(String productId) {
    connect(() -> {
      QueryProductDetailsParams params = QueryProductDetailsParams.newBuilder().setProductList(Collections.singletonList(
        QueryProductDetailsParams.Product.newBuilder().setProductId(productId)
          .setProductType(BillingClient.ProductType.SUBS).build())).build();
      client.queryProductDetailsAsync(params, (r, result) -> {
        List<ProductDetails> list = result.getProductDetailsList();
        if (!ok(r) || list.isEmpty() || list.get(0).getSubscriptionOfferDetails() == null) {
          emit("billing:result", null, productId, "product_not_found");
          return;
        }
        BillingFlowParams flow = BillingFlowParams.newBuilder().setProductDetailsParamsList(Collections.singletonList(
          BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(list.get(0))
            .setOfferToken(list.get(0).getSubscriptionOfferDetails().get(0).getOfferToken()).build())).build();
        activity.runOnUiThread(() -> client.launchBillingFlow(activity, flow));
      });
    });
  }

  @Override public void onPurchasesUpdated(BillingResult r, List<Purchase> purchases) {
    if (ok(r) && purchases != null) {
      for (Purchase p : purchases) {
        if (p.getPurchaseState() == Purchase.PurchaseState.PURCHASED) {
          emit("billing:result", p.getPurchaseToken(), p.getProducts().get(0), null);
        } else {
          emit("billing:result", null, null, "purchase_pending");
        }
      }
    } else {
      emit("billing:result", null, null, "purchase_cancelled");
    }
  }

  @JavascriptInterface public void restore() {
    connect(() -> client.queryPurchasesAsync(
      QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.SUBS).build(),
      (r, purchases) -> {
        for (Purchase p : purchases) {
          if (p.getPurchaseState() == Purchase.PurchaseState.PURCHASED) {
            emit("billing:restore", p.getPurchaseToken(), p.getProducts().get(0), null);
          }
        }
      }));
  }

  @JavascriptInterface public void acknowledge(String token) {
    connect(() -> client.acknowledgePurchase(
      AcknowledgePurchaseParams.newBuilder().setPurchaseToken(token).build(), r -> {}));
  }
}
