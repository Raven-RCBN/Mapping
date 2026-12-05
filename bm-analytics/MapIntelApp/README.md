# Behn Meyer Agri Analytics — Android 36.82.108

This app connects only to https://bm-analytics.agrinexus.ai. Android application ID: ai.agrinexus.bmanalytics. Launcher label: Behn Meyer Agri Analytics. It installs alongside MapIntel with separate sessions, encrypted credentials, private files and offline storage.

[Download APK](https://bm-analytics.agrinexus.ai/downloads/Behn-Meyer-Agri-Analytics-36.82.108.apk)

The APK is a debug-signed testing build, matching the earlier app's distribution type. SHA256: 5c4a8b63174dcdc52c890c7b7bc550ff05ae0858e798c4a0a27b0aabbb99d133.

## Access and data

Use the same Admin or Test username and password as the BM webapp. The app uses BM's /api/v1/users/login and logout, the __Host-bm-analytics-session cookie, and /api/EstateAtlas data routes. Server-side account, estate and menu permissions remain authoritative. Leslie is absent from BM. No credentials or estate data are bundled in the APK.

The app refreshes the complete permitted estate list from the BM webapp and saves each supported estate separately. Tap the estate name to choose among saved estates, including offline. Newly granted estates download on synchronization; permission changes replace the saved account snapshot. Estate IDs, display names and permissions come from the live webapp. There is no fixed Test Estate restriction.

Alaf Baru saves all four imagery overviews separately, coverage outlines, survey metadata, source-file metadata and block/group observations when geospatial viewing is allowed. Tap a map group, then Map details. A–D are provisional imagery source groups; image coverage is not surveyed/planted area. Original multi-gigabyte GeoPackages stay on the server. Detailed tiles stream through the authenticated BM connection at close zoom and are cached privately, up to 256 MB or 4,096 tiles. Offline areas without cached detail use the saved overview. Unknown measurements remain unknown. Unsupported terrain/satellite modes are hidden. Test Estate production and analytics remain available under their existing grants.

The existing app behavior is retained: Map, Production and Analytics; optional encrypted remembered sessions; private verified downloads; atomic offline snapshots; foreground GPS; sign-out clears account data. The app has no data-edit/upload endpoint. Native API credentials never enter the JavaScript UI. HTTPS certificate verification is retained, redirects are disabled, and the public MapIntel domain is absent from the packaged native API code.

## Build

With JDK 17 and Android SDK 35, run npm ci, npm run build:ui, then ./android/gradlew -p android :app:assembleDebug :app:lintDebug. Set JAVA_HOME and ANDROID_HOME for your own installation. Generated APK: android/app/build/outputs/apk/debug/app-debug.apk. Build assets, SDK paths, dependencies and signing keys are excluded from Git.

Java source and instrumentation are under ai/agrinexus/bmanalytics. The UI is bundled from ui/ using build-ui.mjs. apps/mobile remains a separate React Native scaffold in the parent application directory.

## Verification on 3 December 2026

Android assembly and lint passed. APK signature, launcher label, version 36.82.106 / 3682106, application ID, BM domain, BM cookie and fixed estate ID were verified from the built APK. All sixteen existing map/analytics regression tests passed. Both Admin and Test passed the six exact mobile API endpoint checks for maps, imagery, monthly/yearly production and fertiliser, and returned their existing permission scopes and Test Estate. Temporary test sessions were removed. The APK subsequently passed physical-phone checks on the user’s Samsung SM-A076B. See DEVICE-VALIDATION-20261203.md for online, offline, map, production and fertiliser results.

The earlier source application's device history in VALIDATION.md is historical; the current BM device evidence is in DEVICE-VALIDATION-20261203.md. No MapIntel app, server, users or data were changed for this release.

## Multi-estate fix — 5 December 2026

36.82.107 removes the fixed Test Estate selector and saves all permitted mobile estates. The phone passed 58 online/offline checks under TEST, including real map taps and A–D metadata/review-note screens. See DEVICE-VALIDATION-20261205.md.

## Mosaic clarity fix — 5 December 2026

36.82.108 replaces overview-only close zoom with original detailed tile streaming. Exact GeoPackage per-axis transforms match the BM web map. Native code validates active-estate/source membership and keeps the session cookie out of JavaScript. Private cached detail is keyed by estate, asset and source revision; account clearing removes it. Recently viewed detail works offline, with the overview as fallback. Source optical softness remains; no artificial detail is generated. See DEVICE-DETAIL-VALIDATION-20261205.md.

## Alaf report update — 36.82.109

Select Alaf Baru, sync once, then open Analytics → Geospatial Analysis. Inventory and growth observations are cached for offline use under the existing estate permissions. Original source PDFs and later source-document uploads are available in the webapp. See DEVICE-REPORT-VALIDATION-20261205.md for verification.

## Division/block CSI update — 36.82.110

Map → Find a block lists divisions A–D. Open Block details to choose a block within the division, inspect its inventory and show its source boundary. Map layers → CSI canopy map displays the saved CSI derivative. Clicking a mapped block exposes its hectares, reported palm count and maturity. Inventory source counts and CSI point-marker counts remain separate. See DEVICE-CSI-VALIDATION-20261205.md.
