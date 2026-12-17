package com.dystoffline.mobilecutpro;

import android.app.Activity;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Handler;
import android.os.Looper;
import android.text.TextUtils;
import android.util.DisplayMetrics;
import android.util.Log;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;

import androidx.annotation.NonNull;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.ads.AdError;
import com.google.android.gms.ads.AdListener;
import com.google.android.gms.ads.AdLoader;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.AdSize;
import com.google.android.gms.ads.AdView;
import com.google.android.gms.ads.FullScreenContentCallback;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.MobileAds;
import com.google.android.gms.ads.appopen.AppOpenAd;
import com.google.android.gms.ads.interstitial.InterstitialAd;
import com.google.android.gms.ads.interstitial.InterstitialAdLoadCallback;
import com.google.android.gms.ads.nativead.NativeAd;
import com.google.android.gms.ads.nativead.NativeAdOptions;
import com.google.android.gms.ads.nativead.NativeAdView;
import com.google.android.gms.ads.rewarded.RewardedAd;
import com.google.android.gms.ads.rewarded.RewardedAdLoadCallback;
import com.google.android.gms.ads.rewardedinterstitial.RewardedInterstitialAd;
import com.google.android.gms.ads.rewardedinterstitial.RewardedInterstitialAdLoadCallback;

@CapacitorPlugin(name = "MobileCutAds")
public class MobileCutAdsPlugin extends Plugin {
    private static final String TAG = "MobileCutAds";

    // =========================================================================
    // SWITCH TO false WHEN READY TO GO LIVE WITH REAL ADS (after testing!)
    // Also update ADMOB_APP_ID in AndroidManifest.xml / build workflow.
    // =========================================================================
    private static final boolean USE_TEST_ADS = true;

    // Google Official Test Ad Unit IDs
    private static final String TEST_APP_OPEN = "ca-app-pub-3940256099942544/9257395921";
    private static final String TEST_BANNER = "ca-app-pub-3940256099942544/6300978111";
    private static final String TEST_INTERSTITIAL = "ca-app-pub-3940256099942544/1033173712";
    private static final String TEST_NATIVE = "ca-app-pub-3940256099942544/2247696110";
    private static final String TEST_REWARDED = "ca-app-pub-3940256099942544/5224354917";
    private static final String TEST_REWARDED_INT = "ca-app-pub-3940256099942544/5354046379";

    // Your Production Ad Unit IDs (App ID: ca-app-pub-1635608292099840~2514062121)
    private static final String PROD_APP_OPEN = "ca-app-pub-1635608292099840/2004081186";
    private static final String PROD_BANNER = "ca-app-pub-1635608292099840/2397290868";
    private static final String PROD_INTERSTITIAL = "ca-app-pub-1635608292099840/7458045858";
    private static final String PROD_NATIVE = "ca-app-pub-1635608292099840/6030956107";
    private static final String PROD_REWARDED = "ca-app-pub-1635608292099840/3245010669";
    private static final String PROD_REWARDED_INT = "ca-app-pub-1635608292099840/4442542261";

    private static String idAppOpen() { return USE_TEST_ADS ? TEST_APP_OPEN : PROD_APP_OPEN; }
    private static String idBanner() { return USE_TEST_ADS ? TEST_BANNER : PROD_BANNER; }
    private static String idInterstitial() { return USE_TEST_ADS ? TEST_INTERSTITIAL : PROD_INTERSTITIAL; }
    private static String idNative() { return USE_TEST_ADS ? TEST_NATIVE : PROD_NATIVE; }
    private static String idRewarded() { return USE_TEST_ADS ? TEST_REWARDED : PROD_REWARDED; }
    private static String idRewardedInt() { return USE_TEST_ADS ? TEST_REWARDED_INT : PROD_REWARDED_INT; }

    private final Handler mainHandler = new Handler(Looper.getMainLooper());

    private boolean initialized = false;
    private boolean isShowingFullscreenAd = false;
    private boolean suppressNextAppOpen = false;
    private long lastAppOpenShownMs = 0L;
    private static final long APP_OPEN_COOLDOWN_MS = 25000L;

    private AppOpenAd appOpenAd = null;
    private long appOpenLoadedAt = 0L;
    private boolean loadingAppOpen = false;
    private boolean showedColdStartAppOpen = false;

    private InterstitialAd interstitialAd = null;
    private boolean loadingInterstitial = false;

    private RewardedAd rewardedAd = null;
    private boolean loadingRewarded = false;

    private RewardedInterstitialAd rewardedIntAd = null;
    private boolean loadingRewardedInt = false;

    private AdView bannerView = null;
    private FrameLayout bannerContainer = null;

    private NativeAd nativeAd = null;
    private FrameLayout nativeContainer = null;

    private int dpToPx(float dp) {
        DisplayMetrics dm = getContext().getResources().getDisplayMetrics();
        return (int) TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, dp, dm);
    }

    @PluginMethod
    public void initialize(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.resolve(new JSObject().put("initialized", false));
            return;
        }
        activity.runOnUiThread(() -> {
            if (!initialized) {
                initialized = true;
                MobileAds.initialize(getContext(), status -> {
                    Log.d(TAG, "AdMob initialized (testMode=" + USE_TEST_ADS + ")");
                    preloadAppOpen(true);
                    preloadRewarded();
                    preloadRewardedInt();
                    preloadInterstitial();
                    loadNativeAdInternal();
                });
            }
            JSObject ret = new JSObject();
            ret.put("initialized", true);
            ret.put("testMode", USE_TEST_ADS);
            call.resolve(ret);
        });
    }

    @PluginMethod
    public void getAdStatus(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("testMode", USE_TEST_ADS);
        ret.put("rewardedReady", rewardedAd != null);
        ret.put("rewardedIntReady", rewardedIntAd != null);
        ret.put("interstitialReady", interstitialAd != null);
        ret.put("appOpenReady", appOpenAd != null);
        ret.put("nativeReady", nativeAd != null);
        call.resolve(ret);
    }

    @PluginMethod
    public void suppressAppOpen(PluginCall call) {
        suppressNextAppOpen = true;
        call.resolve();
    }

    @Override
    protected void handleOnResume() {
        super.handleOnResume();
        if (!initialized) return;
        if (suppressNextAppOpen) {
            suppressNextAppOpen = false;
            return;
        }
        if (isShowingFullscreenAd) return;
        if (System.currentTimeMillis() - lastAppOpenShownMs < APP_OPEN_COOLDOWN_MS) return;
        showAppOpenIfAvailable();
    }

    private void preloadAppOpen(boolean showWhenLoadedColdStart) {
        if (loadingAppOpen || isAppOpenFresh()) return;
        loadingAppOpen = true;
        AppOpenAd.load(
            getContext(),
            idAppOpen(),
            new AdRequest.Builder().build(),
            new AppOpenAd.AppOpenAdLoadCallback() {
                @Override
                public void onAdLoaded(@NonNull AppOpenAd ad) {
                    appOpenAd = ad;
                    appOpenLoadedAt = System.currentTimeMillis();
                    loadingAppOpen = false;
                    if (showWhenLoadedColdStart && !showedColdStartAppOpen && !isShowingFullscreenAd && !suppressNextAppOpen) {
                        showedColdStartAppOpen = true;
                        showAppOpenIfAvailable();
                    }
                }
                @Override
                public void onAdFailedToLoad(@NonNull LoadAdError err) {
                    loadingAppOpen = false;
                    Log.w(TAG, "AppOpen failed: " + err.getMessage());
                }
            }
        );
    }

    private boolean isAppOpenFresh() {
        return appOpenAd != null && (System.currentTimeMillis() - appOpenLoadedAt) < (4L * 3600L * 1000L);
    }

    private void showAppOpenIfAvailable() {
        Activity activity = getActivity();
        if (activity == null || activity.isFinishing() || !isAppOpenFresh() || isShowingFullscreenAd) {
            preloadAppOpen(false);
            return;
        }
        isShowingFullscreenAd = true;
        appOpenAd.setFullScreenContentCallback(new FullScreenContentCallback() {
            @Override public void onAdDismissedFullScreenContent() {
                appOpenAd = null;
                isShowingFullscreenAd = false;
                lastAppOpenShownMs = System.currentTimeMillis();
                preloadAppOpen(false);
            }
            @Override public void onAdFailedToShowFullScreenContent(@NonNull AdError adError) {
                appOpenAd = null;
                isShowingFullscreenAd = false;
                preloadAppOpen(false);
            }
        });
        appOpenAd.show(activity);
    }

    private void preloadInterstitial() {
        if (loadingInterstitial || interstitialAd != null) return;
        loadingInterstitial = true;
        InterstitialAd.load(
            getContext(),
            idInterstitial(),
            new AdRequest.Builder().build(),
            new InterstitialAdLoadCallback() {
                @Override public void onAdLoaded(@NonNull InterstitialAd ad) {
                    interstitialAd = ad;
                    loadingInterstitial = false;
                }
                @Override public void onAdFailedToLoad(@NonNull LoadAdError err) {
                    interstitialAd = null;
                    loadingInterstitial = false;
                }
            }
        );
    }

    @PluginMethod
    public void showInterstitial(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.resolve(new JSObject().put("shown", false));
            return;
        }
        activity.runOnUiThread(() -> {
            if (interstitialAd == null || isShowingFullscreenAd) {
                preloadInterstitial();
                call.resolve(new JSObject().put("shown", false));
                return;
            }
            isShowingFullscreenAd = true;
            suppressNextAppOpen = true;
            interstitialAd.setFullScreenContentCallback(new FullScreenContentCallback() {
                @Override public void onAdDismissedFullScreenContent() {
                    interstitialAd = null;
                    isShowingFullscreenAd = false;
                    lastAppOpenShownMs = System.currentTimeMillis();
                    preloadInterstitial();
                    call.resolve(new JSObject().put("shown", true));
                }
                @Override public void onAdFailedToShowFullScreenContent(@NonNull AdError err) {
                    interstitialAd = null;
                    isShowingFullscreenAd = false;
                    preloadInterstitial();
                    call.resolve(new JSObject().put("shown", false));
                }
            });
            interstitialAd.show(activity);
        });
    }

    private void preloadRewarded() {
        if (loadingRewarded || rewardedAd != null) return;
        loadingRewarded = true;
        RewardedAd.load(
            getContext(),
            idRewarded(),
            new AdRequest.Builder().build(),
            new RewardedAdLoadCallback() {
                @Override public void onAdLoaded(@NonNull RewardedAd ad) {
                    rewardedAd = ad;
                    loadingRewarded = false;
                }
                @Override public void onAdFailedToLoad(@NonNull LoadAdError err) {
                    rewardedAd = null;
                    loadingRewarded = false;
                    Log.w(TAG, "Rewarded failed: " + err.getMessage());
                }
            }
        );
    }

    @PluginMethod
    public void preloadRewardedAds(PluginCall call) {
        Activity activity = getActivity();
        if (activity != null) {
            activity.runOnUiThread(() -> {
                preloadRewarded();
                preloadRewardedInt();
            });
        }
        call.resolve();
    }

    @PluginMethod
    public void showRewarded(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.resolve(new JSObject().put("rewarded", false).put("reason", "no_activity"));
            return;
        }
        activity.runOnUiThread(() -> {
            if (rewardedAd != null && !isShowingFullscreenAd) {
                presentRewarded(activity, call);
                return;
            }
            // Wait up to 4.5s for load instead of deadlocking
            final boolean[] done = { false };
            final Runnable timeout = () -> {
                if (!done[0]) {
                    done[0] = true;
                    call.resolve(new JSObject().put("rewarded", false).put("reason", "not_ready"));
                }
            };
            mainHandler.postDelayed(timeout, 4500L);
            loadingRewarded = true;
            RewardedAd.load(
                getContext(),
                idRewarded(),
                new AdRequest.Builder().build(),
                new RewardedAdLoadCallback() {
                    @Override public void onAdLoaded(@NonNull RewardedAd ad) {
                        rewardedAd = ad;
                        loadingRewarded = false;
                        if (!done[0] && !isShowingFullscreenAd) {
                            done[0] = true;
                            mainHandler.removeCallbacks(timeout);
                            presentRewarded(activity, call);
                        }
                    }
                    @Override public void onAdFailedToLoad(@NonNull LoadAdError err) {
                        loadingRewarded = false;
                        if (!done[0]) {
                            done[0] = true;
                            mainHandler.removeCallbacks(timeout);
                            call.resolve(new JSObject().put("rewarded", false).put("reason", err.getMessage()));
                        }
                    }
                }
            );
        });
    }

    private void presentRewarded(Activity activity, PluginCall call) {
        isShowingFullscreenAd = true;
        suppressNextAppOpen = true;
        final boolean[] earned = { false };
        RewardedAd ad = rewardedAd;
        rewardedAd = null;
        ad.setFullScreenContentCallback(new FullScreenContentCallback() {
            @Override public void onAdDismissedFullScreenContent() {
                isShowingFullscreenAd = false;
                lastAppOpenShownMs = System.currentTimeMillis();
                preloadRewarded();
                call.resolve(new JSObject().put("rewarded", earned[0]));
            }
            @Override public void onAdFailedToShowFullScreenContent(@NonNull AdError err) {
                isShowingFullscreenAd = false;
                preloadRewarded();
                call.resolve(new JSObject().put("rewarded", false).put("reason", err.getMessage()));
            }
        });
        ad.show(activity, rewardItem -> earned[0] = true);
    }

    private void preloadRewardedInt() {
        if (loadingRewardedInt || rewardedIntAd != null) return;
        loadingRewardedInt = true;
        RewardedInterstitialAd.load(
            getContext(),
            idRewardedInt(),
            new AdRequest.Builder().build(),
            new RewardedInterstitialAdLoadCallback() {
                @Override public void onAdLoaded(@NonNull RewardedInterstitialAd ad) {
                    rewardedIntAd = ad;
                    loadingRewardedInt = false;
                }
                @Override public void onAdFailedToLoad(@NonNull LoadAdError err) {
                    rewardedIntAd = null;
                    loadingRewardedInt = false;
                }
            }
        );
    }

    @PluginMethod
    public void showRewardedInterstitial(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.resolve(new JSObject().put("rewarded", false));
            return;
        }
        activity.runOnUiThread(() -> {
            if (rewardedIntAd != null && !isShowingFullscreenAd) {
                presentRewardedInt(activity, call);
                return;
            }
            // Fallback immediately to regular Rewarded ad if ready so user never waits!
            if (rewardedAd != null && !isShowingFullscreenAd) {
                presentRewarded(activity, call);
                return;
            }
            final boolean[] done = { false };
            final Runnable timeout = () -> {
                if (!done[0]) {
                    done[0] = true;
                    call.resolve(new JSObject().put("rewarded", false).put("reason", "not_ready"));
                }
            };
            mainHandler.postDelayed(timeout, 4000L);
            loadingRewardedInt = true;
            RewardedInterstitialAd.load(
                getContext(),
                idRewardedInt(),
                new AdRequest.Builder().build(),
                new RewardedInterstitialAdLoadCallback() {
                    @Override public void onAdLoaded(@NonNull RewardedInterstitialAd ad) {
                        rewardedIntAd = ad;
                        loadingRewardedInt = false;
                        if (!done[0] && !isShowingFullscreenAd) {
                            done[0] = true;
                            mainHandler.removeCallbacks(timeout);
                            presentRewardedInt(activity, call);
                        }
                    }
                    @Override public void onAdFailedToLoad(@NonNull LoadAdError err) {
                        loadingRewardedInt = false;
                        if (!done[0]) {
                            done[0] = true;
                            mainHandler.removeCallbacks(timeout);
                            call.resolve(new JSObject().put("rewarded", false).put("reason", err.getMessage()));
                        }
                    }
                }
            );
        });
    }

    private void presentRewardedInt(Activity activity, PluginCall call) {
        isShowingFullscreenAd = true;
        suppressNextAppOpen = true;
        final boolean[] earned = { false };
        RewardedInterstitialAd ad = rewardedIntAd;
        rewardedIntAd = null;
        ad.setFullScreenContentCallback(new FullScreenContentCallback() {
            @Override public void onAdDismissedFullScreenContent() {
                isShowingFullscreenAd = false;
                lastAppOpenShownMs = System.currentTimeMillis();
                preloadRewardedInt();
                call.resolve(new JSObject().put("rewarded", earned[0]));
            }
            @Override public void onAdFailedToShowFullScreenContent(@NonNull AdError err) {
                isShowingFullscreenAd = false;
                preloadRewardedInt();
                call.resolve(new JSObject().put("rewarded", false).put("reason", err.getMessage()));
            }
        });
        ad.show(activity, rewardItem -> earned[0] = true);
    }

    @PluginMethod
    public void showBanner(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) { call.resolve(); return; }
        String position = call.getString("position", "bottom");
        float topDp = call.getFloat("topDp", 0f);
        float bottomDp = call.getFloat("bottomDp", 0f);

        activity.runOnUiThread(() -> {
            ViewGroup root = activity.findViewById(android.R.id.content);
            if (root == null) { call.resolve(); return; }

            if (bannerContainer == null) {
                bannerContainer = new FrameLayout(getContext());
                bannerContainer.setBackgroundColor(Color.parseColor("#0D0D0F"));
                root.addView(bannerContainer);
            }
            if (bannerView == null) {
                bannerView = new AdView(getContext());
                bannerView.setAdUnitId(idBanner());
                bannerView.setAdSize(AdSize.BANNER);
                bannerView.setAdListener(new AdListener() {
                    @Override public void onAdFailedToLoad(@NonNull LoadAdError err) {
                        Log.w(TAG, "Banner failed: " + err.getMessage());
                    }
                });
                FrameLayout.LayoutParams adParams = new FrameLayout.LayoutParams(
                    ViewGroup.LayoutParams.WRAP_CONTENT,
                    ViewGroup.LayoutParams.WRAP_CONTENT,
                    Gravity.CENTER
                );
                bannerContainer.addView(bannerView, adParams);
                bannerView.loadAd(new AdRequest.Builder().build());
            }

            FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                dpToPx(52)
            );
            if ("top".equals(position)) {
                lp.gravity = Gravity.TOP | Gravity.CENTER_HORIZONTAL;
                lp.topMargin = dpToPx(topDp);
                lp.bottomMargin = 0;
            } else {
                lp.gravity = Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL;
                lp.bottomMargin = dpToPx(bottomDp);
                lp.topMargin = 0;
            }
            bannerContainer.setLayoutParams(lp);
            bannerContainer.setVisibility(View.VISIBLE);
            bannerContainer.bringToFront();
            call.resolve(new JSObject().put("heightDp", 52));
        });
    }

    @PluginMethod
    public void hideBanner(PluginCall call) {
        Activity activity = getActivity();
        if (activity != null) {
            activity.runOnUiThread(() -> {
                if (bannerContainer != null) bannerContainer.setVisibility(View.GONE);
            });
        }
        call.resolve();
    }

    private void loadNativeAdInternal() {
        AdLoader loader = new AdLoader.Builder(getContext(), idNative())
            .forNativeAd(ad -> {
                if (nativeAd != null) nativeAd.destroy();
                nativeAd = ad;
                notifyListeners("nativeAdReady", new JSObject().put("ready", true));
            })
            .withAdListener(new AdListener() {
                @Override public void onAdFailedToLoad(@NonNull LoadAdError err) {
                    Log.w(TAG, "Native failed: " + err.getMessage());
                }
            })
            .withNativeAdOptions(new NativeAdOptions.Builder()
                .setAdChoicesPlacement(NativeAdOptions.ADCHOICES_TOP_RIGHT)
                .build())
            .build();
        loader.loadAd(new AdRequest.Builder().build());
    }

    @PluginMethod
    public void showNativeCard(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) { call.resolve(new JSObject().put("shown", false)); return; }
        float topDp = call.getFloat("topDp", 120f);
        float leftDp = call.getFloat("leftDp", 16f);
        float rightDp = call.getFloat("rightDp", 16f);
        float heightDp = call.getFloat("heightDp", 118f);

        activity.runOnUiThread(() -> {
            if (nativeAd == null) {
                loadNativeAdInternal();
                call.resolve(new JSObject().put("shown", false));
                return;
            }
            ViewGroup root = activity.findViewById(android.R.id.content);
            if (root == null) { call.resolve(new JSObject().put("shown", false)); return; }

            if (nativeContainer == null) {
                nativeContainer = new FrameLayout(getContext());
                root.addView(nativeContainer);
            }
            nativeContainer.removeAllViews();
            NativeAdView adView = buildStyledNativeView(nativeAd);
            nativeContainer.addView(adView, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            ));

            FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                dpToPx(heightDp)
            );
            lp.gravity = Gravity.TOP;
            lp.topMargin = dpToPx(topDp);
            lp.leftMargin = dpToPx(leftDp);
            lp.rightMargin = dpToPx(rightDp);
            nativeContainer.setLayoutParams(lp);
            nativeContainer.setVisibility(View.VISIBLE);
            nativeContainer.bringToFront();
            call.resolve(new JSObject().put("shown", true));
        });
    }

    @PluginMethod
    public void updateNativeCardPosition(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null || nativeContainer == null) { call.resolve(); return; }
        boolean visible = call.getBoolean("visible", false);
        float topDp = call.getFloat("topDp", 120f);
        activity.runOnUiThread(() -> {
            if (!visible) {
                nativeContainer.setVisibility(View.GONE);
            } else {
                FrameLayout.LayoutParams lp = (FrameLayout.LayoutParams) nativeContainer.getLayoutParams();
                lp.topMargin = dpToPx(topDp);
                nativeContainer.setLayoutParams(lp);
                nativeContainer.setVisibility(View.VISIBLE);
            }
        });
        call.resolve();
    }

    @PluginMethod
    public void hideNativeCard(PluginCall call) {
        Activity activity = getActivity();
        if (activity != null) {
            activity.runOnUiThread(() -> {
                if (nativeContainer != null) nativeContainer.setVisibility(View.GONE);
            });
        }
        call.resolve();
    }

    private NativeAdView buildStyledNativeView(NativeAd ad) {
        NativeAdView adView = new NativeAdView(getContext());
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(Color.parseColor("#18181D"));
        bg.setCornerRadius(dpToPx(14));
        bg.setStroke(dpToPx(1), Color.parseColor("#353540"));
        adView.setBackground(bg);
        int pad = dpToPx(12);
        adView.setPadding(pad, pad, pad, pad);

        LinearLayout row = new LinearLayout(getContext());
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setGravity(Gravity.CENTER_VERTICAL);

        ImageView iconView = new ImageView(getContext());
        int iconSize = dpToPx(56);
        LinearLayout.LayoutParams iconLp = new LinearLayout.LayoutParams(iconSize, iconSize);
        iconLp.rightMargin = dpToPx(10);
        if (ad.getIcon() != null) {
            iconView.setImageDrawable(ad.getIcon().getDrawable());
            iconView.setScaleType(ImageView.ScaleType.CENTER_CROP);
            iconView.setVisibility(View.VISIBLE);
        } else {
            iconView.setVisibility(View.GONE);
        }
        adView.setIconView(iconView);
        row.addView(iconView, iconLp);

        LinearLayout textCol = new LinearLayout(getContext());
        textCol.setOrientation(LinearLayout.VERTICAL);
        LinearLayout.LayoutParams textColLp = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f);

        LinearLayout badgeRow = new LinearLayout(getContext());
        badgeRow.setOrientation(LinearLayout.HORIZONTAL);
        badgeRow.setGravity(Gravity.CENTER_VERTICAL);

        TextView adBadge = new TextView(getContext());
        adBadge.setText("AD");
        adBadge.setTextColor(Color.parseColor("#0D0D0F"));
        adBadge.setTextSize(TypedValue.COMPLEX_UNIT_SP, 9);
        adBadge.setTypeface(null, Typeface.BOLD);
        GradientDrawable bBg = new GradientDrawable();
        bBg.setColor(Color.parseColor("#FFD600"));
        bBg.setCornerRadius(dpToPx(4));
        adBadge.setBackground(bBg);
        adBadge.setPadding(dpToPx(5), dpToPx(1), dpToPx(5), dpToPx(1));
        LinearLayout.LayoutParams badgeLp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        badgeLp.rightMargin = dpToPx(6);
        badgeRow.addView(adBadge, badgeLp);

        TextView headline = new TextView(getContext());
        headline.setText(ad.getHeadline());
        headline.setTextColor(Color.parseColor("#FFFFFF"));
        headline.setTextSize(TypedValue.COMPLEX_UNIT_SP, 14);
        headline.setTypeface(null, Typeface.BOLD);
        headline.setSingleLine(true);
        headline.setEllipsize(TextUtils.TruncateAt.END);
        adView.setHeadlineView(headline);
        badgeRow.addView(headline);
        textCol.addView(badgeRow);

        TextView body = new TextView(getContext());
        body.setText(ad.getBody() != null ? ad.getBody() : "");
        body.setTextColor(Color.parseColor("#B5B5C2"));
        body.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12);
        body.setMaxLines(2);
        body.setEllipsize(TextUtils.TruncateAt.END);
        LinearLayout.LayoutParams bodyLp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        bodyLp.topMargin = dpToPx(3);
        adView.setBodyView(body);
        textCol.addView(body, bodyLp);

        row.addView(textCol, textColLp);

        Button cta = new Button(getContext());
        cta.setText(ad.getCallToAction() != null ? ad.getCallToAction() : "OPEN");
        cta.setTextColor(Color.parseColor("#0D0D0F"));
        cta.setTextSize(TypedValue.COMPLEX_UNIT_SP, 11);
        cta.setTypeface(null, Typeface.BOLD);
        cta.setAllCaps(false);
        GradientDrawable cBg = new GradientDrawable();
        cBg.setColor(Color.parseColor("#FFD600"));
        cBg.setCornerRadius(dpToPx(8));
        cta.setBackground(cBg);
        cta.setPadding(dpToPx(12), dpToPx(6), dpToPx(12), dpToPx(6));
        LinearLayout.LayoutParams ctaLp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, dpToPx(36));
        ctaLp.leftMargin = dpToPx(8);
        adView.setCallToActionView(cta);
        row.addView(cta, ctaLp);

        adView.addView(row, new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            ViewGroup.LayoutParams.WRAP_CONTENT,
            Gravity.CENTER_VERTICAL
        ));
        adView.setNativeAd(ad);
        return adView;
    }

    @Override
    protected void handleOnDestroy() {
        if (bannerView != null) bannerView.destroy();
        if (nativeAd != null) nativeAd.destroy();
        super.handleOnDestroy();
    }
}
