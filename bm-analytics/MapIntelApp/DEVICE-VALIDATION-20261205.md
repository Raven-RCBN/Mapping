# BM Android multi-estate verification — 5 December 2026

Version 36.82.107 / 3682107, application ai.agrinexus.bmanalytics, tested on the connected Samsung using its existing TEST session. No password was requested, read or recorded. TEST’s existing webapp grants already included both estates; no account changes were made.

29 online and 29 offline checks passed, including a real map tap, estate chooser taps, all four A–D group detail screens, exact survey values, two source records and one review note per group. Four distinct imagery overviews rendered and passed checksum checks. All four survey records, eight source records and four observations were saved. Test Estate production remained present and its screen opened in both modes.

The offline run began after disabling Wi-Fi with airplane mode already enabled, then cold-started the app. The phone’s original airplane mode (1) and Wi-Fi setting (2) were restored. Alaf Baru remained the selected saved estate. The separate MapIntel app remains 36.82.104, last updated 17 November 2026 22:33:10. No MapIntel package, server or data was changed.

APK SHA256: 03f9b3aa343e407c7ef4cb2a99ea9eeeacf4a23eba6dc558c28423ee0f56f49f. Android assembly/lint and 16 existing mobile map/analytics checks passed. The test runner waits for the native loading overlay to disappear before tapping. The initial runner attempts exposed test timing issues, which were corrected; the completed runs passed in both modes. Sanitized results are in outputs/bm-analytics-android-20261205/device-tests.json (excluded from Git).

The offline package includes mobile imagery overviews and permitted metadata/observations; original multi-gigabyte GeoPackages and full-resolution server tiles remain on the server. Coverage and A–D group identities remain provisional; no planted area or palm counts were invented.
