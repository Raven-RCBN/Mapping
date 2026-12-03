# Behn Meyer Agri Analytics — Android 36.82.106

This app connects only to https://bm-analytics.agrinexus.ai. Android application ID: ai.agrinexus.bmanalytics. Launcher label: Behn Meyer Agri Analytics. It installs alongside MapIntel with separate sessions, encrypted credentials, private files and offline storage.

[Download APK](https://bm-analytics.agrinexus.ai/downloads/Behn-Meyer-Agri-Analytics-36.82.106.apk)

The APK is a debug-signed testing build, matching the earlier app's distribution type. SHA256: 0ee0f9c2363d27bee563f6a08ad4123db01507eb10503a7c33491527d64251f7.

## Access and data

Use the same Admin or Test username and password as the BM webapp. The app uses BM's /api/v1/users/login and logout, the __Host-bm-analytics-session cookie, and /api/EstateAtlas data routes. Server-side account, estate and menu permissions remain authoritative. Leslie is absent from BM. No credentials or estate data are bundled in the APK.

The allowed estate is selected by its fixed ID f7b09538-fd0c-4ac3-b3ba-b6bf90e400ae, so the display-name change from Oban Nigeria to Test Estate does not prevent sign-in or synchronization. The name shown in the app comes from the live webapp.

The existing app behavior is retained: Map, Production and Analytics; optional encrypted remembered sessions; private verified downloads; atomic offline snapshots; foreground GPS; sign-out clears account data. The app has no data-edit/upload endpoint. Native API credentials never enter the JavaScript UI. HTTPS certificate verification is retained, redirects are disabled, and the public MapIntel domain is absent from the packaged native API code.

## Build

With JDK 17 and Android SDK 35, run npm ci, npm run build:ui, then ./android/gradlew -p android :app:assembleDebug :app:lintDebug. Set JAVA_HOME and ANDROID_HOME for your own installation. Generated APK: android/app/build/outputs/apk/debug/app-debug.apk. Build assets, SDK paths, dependencies and signing keys are excluded from Git.

Java source and instrumentation are under ai/agrinexus/bmanalytics. The UI is bundled from ui/ using build-ui.mjs. apps/mobile remains a separate React Native scaffold in the parent application directory.

## Verification on 3 December 2026

Android assembly and lint passed. APK signature, launcher label, version 36.82.106 / 3682106, application ID, BM domain, BM cookie and fixed estate ID were verified from the built APK. All sixteen existing map/analytics regression tests passed. Both Admin and Test passed the six exact mobile API endpoint checks for maps, imagery, monthly/yearly production and fertiliser, and returned their existing permission scopes and Test Estate. Temporary test sessions were removed. The APK subsequently passed physical-phone checks on the user’s Samsung SM-A076B. See DEVICE-VALIDATION-20261203.md for online, offline, map, production and fertiliser results.

The earlier source application's device history in VALIDATION.md is historical; the current BM device evidence is in DEVICE-VALIDATION-20261203.md. No MapIntel app, server, users or data were changed for this release.
