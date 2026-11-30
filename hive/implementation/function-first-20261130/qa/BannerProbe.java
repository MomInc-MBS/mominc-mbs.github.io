package com.mominc.hive.bannerprobe;

import android.app.Activity;
import android.app.Instrumentation;
import android.content.Intent;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.widget.TextView;
import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.lang.reflect.Proxy;
import java.util.concurrent.atomic.AtomicBoolean;

/** QA trigger only: calls the existing private banner, without modifying the target APK. */
public final class BannerProbe extends Instrumentation {
  private final AtomicBoolean tapped = new AtomicBoolean(false);
  private Bundle args;

  @Override public void onCreate(Bundle supplied) {
    args = supplied == null ? new Bundle() : supplied;
    super.onCreate(supplied);
    start();
  }

  @Override public void onStart() {
    Bundle result = new Bundle();
    try {
      final String pkg = "com.mominc.alarm2048";
      Activity activity = startActivitySync(new Intent(Intent.ACTION_MAIN)
          .setClassName(pkg, pkg + ".AlarmActivity").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
      if ("true".equals(args.getString("landscape"))) {
        runOnMainSync(() -> activity.setRequestedOrientation(android.content.pm.ActivityInfo.SCREEN_ORIENTATION_LANDSCAPE));
      }
      waitForIdleSync();
      final TextView[] view = new TextView[1];
      runOnMainSync(() -> {
        try {
          Field field = activity.getClass().getDeclaredField("banner");
          field.setAccessible(true);
          view[0] = (TextView) field.get(activity);
          ClassLoader loader = activity.getClassLoader();
          Class<?> function = loader.loadClass("kotlin.jvm.functions.Function0");
          Object callback = Proxy.newProxyInstance(loader, new Class<?>[]{function}, (proxy, method, values) -> {
            if (method.getName().equals("invoke")) {
              tapped.set(true);
              return loader.loadClass("kotlin.Unit").getField("INSTANCE").get(null);
            }
            if (method.getName().equals("toString")) return "HIVE QA tap callback";
            return null;
          });
          Method show = activity.getClass().getDeclaredMethod("showBanner", String.class, function);
          show.setAccessible(true);
          show.invoke(activity, "Update available (HIVE visual probe). Tap to verify.", callback);
        } catch (Exception e) { throw new RuntimeException(e); }
      });
      waitForIdleSync();
      Thread.sleep(500);
      runOnMainSync(() -> {
        TextView banner = view[0];
        int[] xy = new int[2];
        banner.getLocationOnScreen(xy);
        WindowInsets insets = activity.getWindow().getDecorView().getRootWindowInsets();
        int top = insets == null ? -1 : insets.getInsets(WindowInsets.Type.statusBars()).top;
        android.graphics.Insets cutout = insets == null ? android.graphics.Insets.NONE : insets.getInsets(WindowInsets.Type.displayCutout());
        result.putInt("status_bar_top_px", top);
        result.putInt("banner_y_px", xy[1]);
        result.putInt("padding_top_px", banner.getPaddingTop());
        result.putInt("text_top_px", xy[1] + banner.getPaddingTop());
        result.putInt("banner_height_px", banner.getHeight());
        result.putInt("tap_x_px", xy[0] + banner.getWidth() / 2);
        result.putInt("tap_y_px", xy[1] + banner.getHeight() / 2);
        result.putBoolean("text_clear_of_status_bar", top >= 0 && xy[1] + banner.getPaddingTop() >= top + 20);
        result.putBoolean("visible", banner.getVisibility() == View.VISIBLE);
        result.putInt("cutout_left_px", cutout.left);
        result.putInt("cutout_right_px", cutout.right);
        result.putInt("padding_left_px", banner.getPaddingLeft());
        result.putInt("padding_right_px", banner.getPaddingRight());
        result.putBoolean("sides_clear_of_cutout", banner.getPaddingLeft() >= 24 + cutout.left && banner.getPaddingRight() >= 24 + cutout.right);
      });
      result.putString("phase", "READY_FOR_SCREENSHOT_AND_AGENT_DEVICE_TAP");
      sendStatus(1, result);
      int seconds = Math.min(45, Math.max(1, Integer.parseInt(args.getString("wait_seconds", "30"))));
      long until = System.currentTimeMillis() + seconds * 1000L;
      while (!tapped.get() && System.currentTimeMillis() < until) Thread.sleep(100);
      result.putBoolean("tap_callback_received", tapped.get());
      boolean cutoutPass = !"true".equals(args.getString("require_cutout")) ||
          ((result.getInt("cutout_left_px") > 0 || result.getInt("cutout_right_px") > 0) && result.getBoolean("sides_clear_of_cutout"));
      result.putBoolean("passed", result.getBoolean("text_clear_of_status_bar") && result.getBoolean("visible") && tapped.get() && cutoutPass);
      result.putString("trigger", "QA reflection invokes existing showBanner; update-feed/network/download flow not exercised");
      if (tapped.get()) Thread.sleep(2500); // let the device driver observe the successful tap before Instrumentation closes the Activity
      finish(result.getBoolean("passed") ? Activity.RESULT_OK : Activity.RESULT_CANCELED, result);
    } catch (Throwable e) {
      result.putString("error", e.toString());
      finish(Activity.RESULT_CANCELED, result);
    }
  }
}
