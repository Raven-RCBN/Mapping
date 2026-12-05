# BM Android mosaic clarity — 5 December 2026

Version 36.82.108 / 3682108, package ai.agrinexus.bmanalytics. The original issue was confirmed: the phone used 2,048-pixel overviews of a much larger imagery matrix. At close zoom these enlarged overview pixels hid the available source detail. An extracted tile from the user-provided original also showed some optical softness, so the app does not claim to improve the source beyond its recorded detail.

The app now keeps the overview underneath authenticated source tiles, with exact GeoPackage transforms. Legacy tiled mosaics also use their declared grid. The native tile route accepts only a source registered in the active permitted estate, verifies the route/revision and limits responses. Credentials remain native. Cache isolation includes estate/asset/revision, with a 256 MB / 4,096-tile bound. Account clearing and tile writes share the store lock to prevent writes after clearing.

19 geometry/map/analytics tests passed; Android assembly and lint passed. The connected Samsung phone, signed in as TEST, passed 33 online and 33 offline checks. The test zoomed into group B eight steps and required detailed tile rendering plus real 256×256 source imagery at native zoom 9/10, not merely a loaded overview. It also verified cache reuse after an offline cold start, rejected an unregistered source, checked all A–D detail/source/review-note screens, switched estates and retained Test Estate production.

Original airplane mode and Wi-Fi settings were restored. Separate MapIntel remains version 36.82.104, last updated 17 November 2026 22:33:10. No MapIntel code/package/service/data was changed. No BM server application restart or database edit was needed. The exact installed/shared APK SHA256 is 5c4a8b63174dcdc52c890c7b7bc550ff05ae0858e798c4a0a27b0aabbb99d133. The temporary BM test runner was removed afterward.

Sanitized check results: outputs/bm-analytics-android-20261205/detail-tile-device-tests.json (excluded from Git). Unvisited offline areas can still show the overview; full estate original files are not automatically downloaded.
