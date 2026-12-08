package com.pedalmap.app.plugins;

import android.util.Log;

import com.android.billingclient.api.AcknowledgePurchaseParams;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.PurchasesUpdatedListener;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * Google Play Billing (Billing Library 8) para la suscripción Premium.
 *
 * - getProducts: precios localizados de cada plan base/oferta.
 * - purchase: abre la hoja de pago de Google Play y resuelve con el purchaseToken.
 * - restore: compras activas del usuario en este dispositivo.
 *
 * La verificación y el reconocimiento (acknowledge) los hace el Worker; el
 * plugin solo reconoce como respaldo si el JS se lo pide tras verificar.
 */
@CapacitorPlugin(name = "PlayBilling")
public class PlayBillingPlugin extends Plugin implements PurchasesUpdatedListener {
    private static final String TAG = "PlayBilling";

    private BillingClient billingClient;
    private PluginCall pendingPurchaseCall;
    private final List<ProductDetails> cachedDetails = new ArrayList<>();

    @Override
    public void load() {
        billingClient = BillingClient.newBuilder(getContext())
            .setListener(this)
            .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
            .enableAutoServiceReconnection()
            .build();
    }

    private interface Ready { void run(); }

    private void whenReady(PluginCall call, Ready action) {
        if (billingClient.isReady()) {
            action.run();
            return;
        }
        billingClient.startConnection(new BillingClientStateListener() {
            @Override
            public void onBillingSetupFinished(BillingResult result) {
                if (result.getResponseCode() == BillingClient.BillingResponseCode.OK) {
                    action.run();
                } else {
                    call.reject("Google Play no está disponible (" + result.getResponseCode() + ")", "unavailable");
                }
            }

            @Override
            public void onBillingServiceDisconnected() {
                Log.w(TAG, "billing service disconnected");
            }
        });
    }

    @PluginMethod
    public void getProducts(PluginCall call) {
        String productId = call.getString("productId", "pedalmap_premium");
        whenReady(call, () -> {
            QueryProductDetailsParams params = QueryProductDetailsParams.newBuilder()
                .setProductList(Collections.singletonList(
                    QueryProductDetailsParams.Product.newBuilder()
                        .setProductId(productId)
                        .setProductType(BillingClient.ProductType.SUBS)
                        .build()))
                .build();
            billingClient.queryProductDetailsAsync(params, (result, queryResult) -> {
                if (result.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                    call.reject("No se pudieron cargar los planes (" + result.getResponseCode() + ")", "query_failed");
                    return;
                }
                cachedDetails.clear();
                cachedDetails.addAll(queryResult.getProductDetailsList());
                JSArray offers = new JSArray();
                for (ProductDetails details : cachedDetails) {
                    List<ProductDetails.SubscriptionOfferDetails> list = details.getSubscriptionOfferDetails();
                    if (list == null) continue;
                    for (ProductDetails.SubscriptionOfferDetails offer : list) {
                        JSObject o = new JSObject();
                        o.put("productId", details.getProductId());
                        o.put("basePlanId", offer.getBasePlanId());
                        o.put("offerId", offer.getOfferId());
                        o.put("offerToken", offer.getOfferToken());
                        JSArray phases = new JSArray();
                        for (ProductDetails.PricingPhase phase : offer.getPricingPhases().getPricingPhaseList()) {
                            JSObject p = new JSObject();
                            p.put("formattedPrice", phase.getFormattedPrice());
                            p.put("priceAmountMicros", phase.getPriceAmountMicros());
                            p.put("currency", phase.getPriceCurrencyCode());
                            p.put("billingPeriod", phase.getBillingPeriod());
                            p.put("recurrenceMode", phase.getRecurrenceMode());
                            phases.put(p);
                        }
                        o.put("pricingPhases", phases);
                        offers.put(o);
                    }
                }
                JSObject ret = new JSObject();
                ret.put("offers", offers);
                call.resolve(ret);
            });
        });
    }

    @PluginMethod
    public void purchase(PluginCall call) {
        String offerToken = call.getString("offerToken");
        String accountId = call.getString("obfuscatedAccountId");
        if (offerToken == null || accountId == null) {
            call.reject("Faltan datos de la compra", "bad_request");
            return;
        }
        ProductDetails selected = null;
        for (ProductDetails details : cachedDetails) {
            List<ProductDetails.SubscriptionOfferDetails> list = details.getSubscriptionOfferDetails();
            if (list == null) continue;
            for (ProductDetails.SubscriptionOfferDetails offer : list) {
                if (offerToken.equals(offer.getOfferToken())) selected = details;
            }
        }
        if (selected == null) {
            call.reject("Plan no encontrado; recarga los precios", "offer_not_found");
            return;
        }
        final ProductDetails productDetails = selected;
        whenReady(call, () -> {
            BillingFlowParams flowParams = BillingFlowParams.newBuilder()
                .setProductDetailsParamsList(Collections.singletonList(
                    BillingFlowParams.ProductDetailsParams.newBuilder()
                        .setProductDetails(productDetails)
                        .setOfferToken(offerToken)
                        .build()))
                .setObfuscatedAccountId(accountId)
                .build();
            pendingPurchaseCall = call;
            call.setKeepAlive(true);
            getActivity().runOnUiThread(() -> {
                BillingResult result = billingClient.launchBillingFlow(getActivity(), flowParams);
                if (result.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                    finishPurchase(null, "No se pudo abrir el pago (" + result.getResponseCode() + ")", "launch_failed");
                }
            });
        });
    }

    @Override
    public void onPurchasesUpdated(BillingResult result, List<Purchase> purchases) {
        int code = result.getResponseCode();
        if (code == BillingClient.BillingResponseCode.OK && purchases != null && !purchases.isEmpty()) {
            Purchase purchase = purchases.get(0);
            JSObject ret = purchaseToJs(purchase);
            finishPurchase(ret, null, null);
        } else if (code == BillingClient.BillingResponseCode.USER_CANCELED) {
            finishPurchase(null, "Compra cancelada", "user_canceled");
        } else if (code == BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED) {
            finishPurchase(null, "Ya tienes esta suscripción", "already_owned");
        } else {
            finishPurchase(null, "El pago no se completó (" + code + ")", "purchase_failed");
        }
    }

    private void finishPurchase(JSObject ret, String error, String code) {
        PluginCall call = pendingPurchaseCall;
        pendingPurchaseCall = null;
        if (call == null) return;
        call.setKeepAlive(false);
        if (ret != null) call.resolve(ret);
        else call.reject(error, code);
    }

    @PluginMethod
    public void restore(PluginCall call) {
        whenReady(call, () -> billingClient.queryPurchasesAsync(
            QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.SUBS).build(),
            (result, purchases) -> {
                if (result.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                    call.reject("No se pudieron consultar las compras (" + result.getResponseCode() + ")", "query_failed");
                    return;
                }
                JSArray list = new JSArray();
                for (Purchase purchase : purchases) list.put(purchaseToJs(purchase));
                JSObject ret = new JSObject();
                ret.put("purchases", list);
                call.resolve(ret);
            }));
    }

    @PluginMethod
    public void acknowledge(PluginCall call) {
        String token = call.getString("purchaseToken");
        if (token == null) {
            call.reject("Falta purchaseToken", "bad_request");
            return;
        }
        whenReady(call, () -> billingClient.acknowledgePurchase(
            AcknowledgePurchaseParams.newBuilder().setPurchaseToken(token).build(),
            (result) -> call.resolve()));
    }

    private JSObject purchaseToJs(Purchase purchase) {
        JSObject o = new JSObject();
        o.put("purchaseToken", purchase.getPurchaseToken());
        o.put("products", new JSArray(purchase.getProducts()));
        o.put("purchaseState", purchase.getPurchaseState());
        o.put("acknowledged", purchase.isAcknowledged());
        o.put("autoRenewing", purchase.isAutoRenewing());
        return o;
    }
}
