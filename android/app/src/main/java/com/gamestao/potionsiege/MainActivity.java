package com.gamestao.potionsiege;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

// Capacitor's web view plus `window.PSAndroid` (docs/android.md). The bridge is a local plugin so
// it is on the page before the first load: Capacitor runs a plugin's load() before the web view
// loads anything.
public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(PSShell.class);
        super.onCreate(savedInstanceState);
    }
}
