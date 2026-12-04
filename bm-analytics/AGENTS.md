# BM Analytics

This is an independent application inside the existing Raven-RCBN/Mapping Git repository. Do not initialize a nested repository. Work only in this folder for BM changes; preserve unrelated parent working-tree changes.

Production is https://bm-analytics.agrinexus.ai on Malaysia 76.13.218.53 only. Never use India. Read deployment/README.md before publication. BM uses bm-analytics.service, port 8032, its own MongoDB service/port 27032, /home/bm_analytics/app, and a separate Nginx site. Never restart or publish MapIntel to deploy BM.

Preserve Test Estate (copied from Oban Nigeria), estate f7b09538-fd0c-4ac3-b3ba-b6bf90e400ae. The user authorized Alaf Baru on 4 December 2026. Its A–D labels are provisional imagery groups until management boundaries are verified. All imported records must be keyed by estate and block/group. Initial accounts are Admin and Test; Leslie is excluded. Preserve authentication, estate access checks and the distinct __Host-bm-analytics-session cookie. No live data, credentials, sessions, keys, environment files or backups belong in Git. Server-local copying only; never relay production data through the Mac.

Both apps/mobile (React Native Android/iOS) and MapIntelApp (native Android plus UI) are included. Keep their BM origin, cookie and distinct application identifiers when changing mobile code.
