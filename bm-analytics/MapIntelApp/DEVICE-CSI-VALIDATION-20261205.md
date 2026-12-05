# Division/block map and CSI on Android — 5 December 2026

BM version 36.82.110 / 3682110, ai.agrinexus.bmanalytics, connected Samsung SM-A076B. Existing TEST sign-in preserved.

The map now contains four division unions and 47 current block polygons, backed by source georeferencing from CSI YPJ Ladang Alaf.pdf. Report data stays at 49 inventory records and 26 growth profiles; two historical inventory records are distinct from their current replacement blocks. The map’s division panel selects a block and shows reported hectares, palms, planting year, maturity and density; the selected block opens its own card. CSI area and point-marker totals are separate source measurements. The CSI image is a separate saved layer and does not replace the four detailed estate mosaics.

Physical verification: 18 checks passed online and 18 after offline cold start. Covered TEST session preservation, estate isolation, all current map structures, CSI checksum and dimensions, division inventory, selecting a child block, locating it on the map, reopening its details, nonoverlapping detail controls, CSI rendering, report counts and Test Estate production preservation. Initial automated runs raced with a WebView refresh; the helper now waits for the new screen and measures touch targets after scrolling settles. The selection card has separate detail/clear controls and counts block children rather than division unions.

UI build, 19 existing native analytical/map tests, APK build and Android lint passed. Web/API focused checks and KML hierarchy checks passed; live BM validation passed 92 Admin/TEST checks. Wi-Fi restored enabled and temporary BM test helper removed. No password was read or changed; screenshot protection remains enabled.

APK SHA256 (build, installed phone package and public HTTPS): b3d98c5828642557401dc9c02a284b3737408d014ff7b740e06fb375c3b3fb1e. Signing SHA256 remains 31cae0b8ba0c41ca8a7bd3210f791ee8924e2917d76bc8ad485a711b34a3f161.

Download: https://bm-analytics.agrinexus.ai/downloads/Behn-Meyer-Agri-Analytics-36.82.110.apk

MapIntel remained installed at 36.82.104 with its 17 November installation timestamp. Only the BM app and BM server release were updated.
