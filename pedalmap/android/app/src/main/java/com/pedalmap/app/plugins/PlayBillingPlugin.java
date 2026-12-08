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
        // "subs" (suscripción) o "inapp" (compra única, p. ej. la tarjeta regalo).
        String type = "inapp".equals(call.getString("productType", "subs"))
            ? BillingClient.ProductType.INAPP
            : BillingClient.ProductType.SUBS;
        whenReady(call, () -> {
            QueryProductDetailsParams params = QueryProductDetailsParams.newBuilder()
                .setProductList(Collections.singletonList(
                    QueryProductDetailsParams.Product.newBuilder()
                        .setProductId(productId)
                        .setProductType(type)
                        .build()))
                .build();
            billingClient.queryProductDetailsAsync(params, (result, queryResult) -> {
                if (result.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                    call.reject("No se pudieron cargar los planes (" + result.getResponseCode() + ")", "query_failed");
                    return;
                }
                JSArray offers = new JSArray();
                for (ProductDetails details : queryResult.getProductDetailsList()) {
                    cacheDetails(details);
                    List<ProductDetails.SubscriptionOfferDetails> list = details.getSubscriptionOfferDetails();
                    if (list != null) {
                        for (ProductDetails.SubscriptionOfferDetails offer : list) {
                            JSObject o = new JSObject();
                            o.put("productId", details.getProductId());
                            o.put("basePlanId", offer.getBasePlanId());
                            o.put("offerId", offer.getOfferId());
                            o.put("offerToken", offer.getOfferToken());
                            JSArray phases = new JSArray();
                            for (ProductDetails.PricingPhase phase : offer.getPricingPhases().getPricingPhaseList()) {
                                JSObject ph = new JSObject();
                                ph.put("formattedPrice", phase.getFormattedPrice());
                                ph.put("priceAmountMicros", phase.getPriceAmountMicros());
                                ph.put("currency", phase.getPriceCurrencyCode());
                                ph.put("billingPeriod", phase.getBillingPeriod());
                                ph.put("recurrenceMode", phase.getRecurrenceMode());
                                phases.put(ph);
                            }
                            o.put("pricingPhases", phases);
                            offers.put(o);
                        }
                    }
                    ProductDetails.OneTimePurchaseOfferDetails oneTime = details.getOneTimePurchaseOfferDetails();
                    if (oneTime != null) {
                        JSObject o = new JSObject();
                        o.put("productId", details.getProductId());
                        o.put("basePlanId", "");
                        o.put("offerToken", "");
                        JSArray phases = new JSArray();
                        JSObject ph = new JSObject();
                        ph.put("formattedPrice", oneTime.getFormattedPrice());
                        ph.put("priceAmountMicros", oneTime.getPriceAmountMicros());
                        ph.put("currency", oneTime.getPriceCurrencyCode());
                        ph.put("billingPeriod", "");
                        ph.put("recurrenceMode", 0);
                        phases.put(ph);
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

    private void cacheDetails(ProductDetails details) {
        for (int i = 0; i < cachedDetails.size(); i++) {
            if (cachedDetails.get(i).getProductId().equals(details.getProductId())) {
                cachedDetails.set(i, details);
                return;
            }
        }
        cachedDetails.add(details);
    }

    @PluginMethod
    public void purchase(PluginCall call) {
        String productId = call.getString("productId");
        String offerToken = call.getString("offerToken", "");
        String accountId = call.getString("obfuscatedAccountId");
        if (productId == null || accountId == null) {
            call.reject("Faltan datos de la compra", "bad_request");
            return;
        }
        ProductDetails selected = null;
        for (ProductDetails details : cachedDetails) {
            if (productId.equals(details.getProductId())) selected = details;
        }
        if (selected == null) {
            call.reject("Producto no encontrado; recarga los precios", "offer_not_found");
            return;
        }
        BillingFlowParams.ProductDetailsParams.Builder item = BillingFlowParams.ProductDetailsParams.newBuilder()
            .setProductDetails(selected);
        if (offerToken != null && !offerToken.isEmpty()) item.setOfferToken(offerToken);
        BillingFlowParams flowParams = BillingFlowParams.newBuilder()
            .setProductDetailsParamsList(Collections.singletonList(item.build()))
            .setObfuscatedAccountId(accountId)
            .build();
        whenReady(call, () -> {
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
        String type = "inapp".equals(call.getString("productType", "subs"))
            ? BillingClient.ProductType.INAPP
            : BillingClient.ProductType.SUBS;
        whenReady(call, () -> billingClient.queryPurchasesAsync(
            QueryPurchasesParams.newBuilder().setProductType(type).build(),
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
