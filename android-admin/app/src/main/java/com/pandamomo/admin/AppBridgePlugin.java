package com.pandamomo.admin;

import android.content.Context;
import android.os.Build;
import android.print.PrintAttributes;
import android.print.PrintManager;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

@CapacitorPlugin(
    name = "AppBridge",
    permissions = { @Permission(alias = "localNetwork", strings = { "android.permission.ACCESS_LOCAL_NETWORK" }) }
)
public class AppBridgePlugin extends Plugin {

    /** Opens the Android print dialog (printer or "Save as PDF") for the current screen. */
    @PluginMethod
    public void print(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            PrintManager manager = (PrintManager) getActivity().getSystemService(Context.PRINT_SERVICE);
            String job = getContext().getApplicationInfo().loadLabel(getContext().getPackageManager()).toString();
            manager.print(job, getBridge().getWebView().createPrintDocumentAdapter(job), new PrintAttributes.Builder().build());
            call.resolve();
        });
    }

    /** Android 17 (API 37) asks the user before an app can reach devices on the local network. */
    @PluginMethod
    public void ensureLocalNetwork(PluginCall call) {
        if (Build.VERSION.SDK_INT < 37 || getPermissionState("localNetwork") == PermissionState.GRANTED) {
            finish(call, true);
        } else {
            requestPermissionForAlias("localNetwork", call, "localNetworkResult");
        }
    }

    @PermissionCallback
    private void localNetworkResult(PluginCall call) {
        finish(call, getPermissionState("localNetwork") == PermissionState.GRANTED);
    }

    private void finish(PluginCall call, boolean granted) {
        JSObject result = new JSObject();
        result.put("granted", granted);
        call.resolve(result);
    }
}
