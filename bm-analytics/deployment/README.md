# Malaysia deployment and validation

Created 3 December 2026. Only Malaysia 76.13.218.53 is authorized. Use the protected SSH route documented in the parent docs/DEPLOYMENT.md; never copy private keys or print private environment values.

## Independent runtime

| Resource | BM Analytics |
| --- | --- |
| Canonical HTTPS | https://bm-analytics.agrinexus.ai |
| System account | bm_analytics |
| API service / loopback port | bm-analytics.service / 8032 |
| Code symlink | /home/bm_analytics/app/current |
| Initial release | /home/bm_analytics/app/releases/20261203-oban |
| Private environment | /home/bm_analytics/app/bm.env |
| Writable data | /home/bm_analytics/app/data |
| MongoDB service / loopback port | mongod-bm-analytics.service / 27032 |
| MongoDB data | /var/lib/mongodb-bm-analytics |
| Database | BMAnalytics |
| Database privilege | Dedicated readWrite user for BMAnalytics only |
| Session cookie | __Host-bm-analytics-session; Secure, HttpOnly, SameSite=Strict, host-only |
| Static frontend | /var/www/bm-analytics.agrinexus.ai/public |
| Nginx site | /etc/nginx/sites-available/bm-analytics.agrinexus.ai |
| Certificate | Dedicated Let's Encrypt certificate with automatic renewal |
| QGIS wrapper | /home/bm_analytics/app/tools/render-qgis |

Node 24.22.3 and QGIS binaries are shared immutable tools under /home/deploy_mapping/app/tools. A restricted traversal/read ACL permits BM to execute these tools. BM has its own QGIS wrapper, project files, configuration and writable QGIS profile. The BM service explicitly blocks MapIntel's data, private environment, current code and MongoDB files. No MapIntel database credentials, external feed tokens, AI API keys or sessions were copied. AI features requiring a separately configured credential are therefore not enabled. Document import uses the existing read-only Python tool with separate BM configuration and BM-only writable storage.

## Data and access

Oban estate ID: f7b09538-fd0c-4ac3-b3ba-b6bf90e400ae. Only estate-scoped mapping collections were copied; historical DAFA staging collections and unrelated users were excluded. Admin and Test retain their password hashes and roles; estate lists are restricted to Oban. All source sessions were excluded. Leslie remains unchanged in MapIntel and is absent in BM. Source Oban data files were copied to independent inodes on the same server; no hard links or storage symlinks were used. Seven Oban-specific import source/backup JSON files were also retained server-side after excluding all other estate identifiers. Blank or unrelated imports were omitted. All 383 estate files passed SHA256 comparisons.

The user authorized adding Alaf Baru on 4 December 2026. Normal estate access checks apply; Test remains restricted to Test Estate. Source archives, data and environments never passed through the Mac or entered Git.

## Verification

The server-side validation script reports 159 passing checks and zero failures: collection counts and isolation, Admin/Test password preservation, single estate visibility, anonymous rejection, cross-estate rejection, rejection of the original MapIntel cookie, production, wages, HTS fertiliser analysis, trial-balance metadata, imagery/vector downloads, mosaic tiles and QGIS terrain for both users. Temporary validation sessions were deleted. Private count and validation receipts remain under /home/bm_analytics/app; they are not published.

Web build passed. Three PDF tests passed, including exactly two pages for selected-block reports and refusal of estate-wide output. Ten web state/permission tests and sixteen native Android analytics/map-selection tests passed. Mobile UI/viewer bundle builds passed. The React Native offline Jest run stalled in the local dependency environment and was stopped; it is not counted as a pass. No new mobile installer has been distributed or tested on a physical device as part of this copy.

MapIntel kept its original backend PID/start time and frontend HTML hash. Its four estates and three accounts remain in the original database. No MapIntel service restart, data replacement, frontend publication or user change was performed.

## Future publication

Back up BM state directly on the server before changes. Build this folder's intended Git revision. Publish only BM static files or a new release below BM's releases directory, preserving its external environment and data. Restart only bm-analytics.service for backend changes. Verify both domains afterward. Never run copy-oban.mjs against a nonempty target: it is a guarded initial-copy tool, not a synchronization job. validate.mjs is run with the source environment loaded and module resolution from apps/api; it keeps credentials and record contents on the server and prints only counts/results.

## Alaf Baru — 4 December 2026

MapSurveyGroup, MapSourceFile and BlockObservation records are keyed by estateId and blockCode. A–D are provisional imagery groups, not verified management blocks. Footprints represent approximate image coverage and must never supply planted area or yield denominators. Surveyed area, palm counts, flight dates and production remain unknown. Initial imagery notes are unverified; no pest/disease cases are inferred.

Private originals, coverage and overviews live under data/estates/alaf-baru. Authenticated GeoPackage tiles use Node 24 SQLite and per-axis geographic transforms. Original downloads and observation edits enforce estate and menu permissions. Confirmed observations require evidence; pest/disease records require dates.

The preparation script creates a private manifest. The initial-only BM import verifies checksums, refuses existing estates, publishes the estate last and checks Test Estate counts. User grants remain unchanged. Never rerun against an existing estate. Backups remain on the server under /home/bm_analytics/backups/before-alaf-baru-20261204.

Final focused checks passed 12/12. The regression suite excluding the unchanged AI test file passed 230/230 after restoring the inherited IoT helper. The full initial run exposed five AI checks blocked by the existing 17 November pricing expiry guard; that guard was preserved and AI remains unconfigured.

Publication must preserve the package-manager symlinks in node_modules (use cp -a, not recursive dereferencing). A first attempt with dereferenced dependencies failed to load MongoDB; the old BM release was restored before any estate import or frontend publication. Both public health endpoints returned 200 afterward. Complete checksum validation and record the live import receipt before calling Alaf Baru published.

### Completed publication

Alaf Baru was imported on 4 December 2026 at 09:55:43 UTC after all eight original-file SHA256 checks and four overview checks passed. Runtime: /home/bm_analytics/app/releases/20261204-alaf-baru-a71c772 with the d4e716b initial-import safeguard. The corrected package symlinks were verified before cutover. Live validation passed 92/92: four groups, eight sources, four imagery assets, four provisional block/name links, four unverified imagery notes, zero invented pest/disease cases, per-block filtering and CSV, original downloads, native zoom 6/10 tiles, overview tiles, Admin visibility and Test denial. Temporary validation sessions were removed. Test Estate collection counts and user grants were preserved. Private receipts: alaf-baru-import-receipt.json and alaf-baru-live-validation.json under the BM app directory.

MapIntel remained at PID 803 and frontend SHA256 84fa5acfafb0252b03567386a67d531eeed6dfa7f8eabbcbda70aa7b6b1c01db. Only BM was restarted/published; its APK download folder was retained.

## Alaf Baru report — 5 December 2026

Published only to BM in release `/home/bm_analytics/app/releases/20261205-alaf-report`. The original report is private and checksum verified; no business source rows or document content enter Git. Server-local pre-import backup: `/home/bm_analytics/backups/before-alaf-report-20261205`. The reviewed initial import adds 49 inventory Block records, 75 GeospatialRows (49 inventory + 26 growth profiles), one GeospatialReport, one explicitly classified geospatial DocumentImport and 118 source DocumentRows. Existing A–D imagery groups, Test Estate collection counts and user records were preserved. TEST has access to both estates as granted by the user on 5 December; earlier single-estate access notes above are historical.

Block details defaults to report inventory for this estate. Observations and area-based growth profiles are in Geospatial Analysis. Parent profiles retain their related inventory codes; no digital management polygons were supplied, so report codes remain unallocated to imagery groups A–D. Primary Table 1a codes/values are preserved, with aliases, rounding differences and replant-lineage conflicts flagged for review. Missing counts remain null.

Geospatial Analysis includes a protected source-document library and an upload/extraction option for later analyses. Listing/download requires estate, map and geospatial viewing access. Upload requires imports-add and geospatial-add; general financial imports are excluded unless explicitly classified as geospatial sources. Original PDF SHA256: `0cdc87abc2a54aaea8caaf377c473a55b06a0b05dfc26a81f9a0d24d13b71be4`. Live Admin/TEST validation passed 66 checks including exact PDF downloads, grouped scope, denied anonymous/cross-estate access, TEST upload denial, future PDF extraction and Test Estate preservation. Local focused tests passed 11/11 and web production build passed.

BM native APK 36.82.109 adds permission-scoped report caching and a Geospatial Analysis option under Analytics. Physical TEST-account checks passed 14/14 online and 14/14 after offline cold start; Wi-Fi was restored and the temporary test helper removed. MapIntel remained at backend PID 803 and frontend SHA256 `84fa5acfafb0252b03567386a67d531eeed6dfa7f8eabbcbda70aa7b6b1c01db`; its phone package remains 36.82.104 with the original installation timestamp.

## CSI block map and division hierarchy — 5 December 2026

The user clarified that A–D are divisions and the report sub-blocks are the app’s blocks. The separately supplied CSI YPJ Ladang Alaf.pdf is a geospatial PDF with a WGS84 viewport, JUPEM-adjusted vector outlines, outlined block labels and palm-marker symbols. Exact source SHA256: e90bbbca5122b783d91597fde2b6025c11fac0467848710f82b6d3d2ccb2530a. Original source remains private and downloadable from the geospatial document library. Source geometry and business rows are kept out of Git.

47 current block polygons were extracted from source vectors, preserving multipart geometry and holes, and reconciled against the inventory. They form four division unions (A: 1 current block; B: 15; C: 28; D: 3). Two older inventory codes remain historical entries alongside their current replanting successors; no historical rows were deleted. Primary report inventory remains 49 records. Source alternate labels are retained, including P15C1/P15C2 and P21BA3.

The original report palm counts and planted hectares remain unchanged. CSI polygon areas and point-marker counts occupy separate columns. Source contains 705,069 point symbols; 701,960 marker centres fall inside the mapped blocks and 3,109 outside. These differences must not be interpreted as palm loss or diagnoses. No CSI class thresholds or class percentages are inferred from the source raster colours. Its exact survey date is unverified.

BM release: /home/bm_analytics/app/releases/20261205-csi-block-map. Server-local backup: /home/bm_analytics/backups/before-csi-block-map-20261205. Private before-state: data/estates/alaf-baru/before-csi-map.json. Import verified Test Estate counts and user records unchanged. Live Admin/TEST validation passed 92 checks, including all current block links, division-scoped registers, original CSI PDF checksums, private image downloads and cross-estate/anonymous denial. MapIntel remained at PID 803 and its original frontend hash.

CSI uses a distinct canopy-status Asset kind so older APKs do not mix it into their estate mosaic. Web map has a CSI toggle, division selector, block inventory card and links to the division register. KML estate export omits parent division unions when block children are present. Original imagery package labels A–D are retained as file provenance and are separate from the source-derived division boundaries.

All Block.TAB and All Points Final.TAB were inspected. They are native MapInfo descriptor files; matching DAT/MAP/ID companions were not found alongside them or in the supplied final-report ZIP. Field schemas are known but actual records and class-code semantics are unavailable. No fabricated TAB rows or class measurements were imported.

### Mobile completion

APK 36.82.110 was installed and verified as TEST: 18/18 online and 18/18 offline checks passed. The final physical-test helper waits for estate WebView replacement before tapping and rereads positions after scrolling. Separate mobile detail/clear controls and correct child-block counts were verified. Public APK checksum matches the installed package and build: b3d98c5828642557401dc9c02a284b3737408d014ff7b740e06fb375c3b3fb1e. Wi-Fi enabled state restored; temporary BM test helper removed.
