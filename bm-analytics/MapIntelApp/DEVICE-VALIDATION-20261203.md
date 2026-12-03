# Behn Meyer Android device validation — 3 December 2026

Tested on the user's USB-connected Samsung SM-A076B. Installed version: 36.82.106 / 3682106; package ai.agrinexus.bmanalytics. The installed APK SHA256 exactly matched the published download: 0ee0f9c2363d27bee563f6a08ad4123db01507eb10503a7c33491527d64251f7.

The user entered their credentials directly on the phone. Tests used the resulting authorized session; no password was requested, read or stored in the test report. Every inspected snapshot reported Test Estate and https://bm-analytics.agrinexus.ai.

## Passed

- Launch, remembered authenticated workspace, live BM domain and renamed estate.
- Online map and imagery rendered, with Map, Production and Analytics navigation.
- Production rendered its summary cards and block production view.
- Annual block fertiliser rendered all six summary cards through the actual mobile dropdown controls.
- Fertiliser Show on map rendered the map, imagery and floating key. The key remained clear of the zoom controls.
- Selecting a mapped block opened the corresponding fertiliser detail flow.
- A true offline cold start reopened the saved map and imagery without signing in again.
- Production and all six fertiliser summary cards remained available offline.
- Boundary and fertiliser content digests matched between online and offline runs.
- The phone's original airplane-mode and Wi-Fi settings were restored (airplane mode 1, Wi-Fi state 2).
- MapIntel remained version 36.82.104 / 3682104 with last update 17 November 2026 22:33:10. It was neither updated nor cleared.

The separate BM test-runner APK was removed afterward. The production BM app was left installed, signed in and open. No server deployment, account/permission change or business-data edit was needed. No application defect requiring a replacement APK was found. GPS permission/fix behavior was not tested in this session.

## Test runner notes

The on-device runner now waits for startup synchronization before inspecting UI, and records the estate display name and API origin. Mobile analytics selectors use the custom dropdown rather than a native HTML select. These runner changes do not change the production APK. Local Android test assembly was performed outside iCloud after iCloud introduced a duplicate generated resource file. Sanitized machine-readable results are saved locally in outputs/bm-analytics-android-20261203/device-tests.json (excluded from Git); no financial values or credentials are included.
