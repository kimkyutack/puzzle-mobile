package com.cloudgarden.match;

import android.app.Activity;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.play.core.review.ReviewManager;
import com.google.android.play.core.review.ReviewManagerFactory;

@CapacitorPlugin(name = "GardenReview")
public class GardenReviewPlugin extends Plugin {
    @PluginMethod
    public void requestReview(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.resolve();
            return;
        }
        activity.runOnUiThread(() -> {
            if (activity.isFinishing() || activity.isDestroyed()) {
                call.resolve();
                return;
            }
            ReviewManager manager = ReviewManagerFactory.create(activity);
            manager.requestReviewFlow().addOnCompleteListener(request -> {
                if (!request.isSuccessful() || activity.isFinishing() || activity.isDestroyed()) {
                    call.resolve();
                    return;
                }
                manager.launchReviewFlow(activity, request.getResult())
                    .addOnCompleteListener(flow -> call.resolve());
            });
        });
    }
}
