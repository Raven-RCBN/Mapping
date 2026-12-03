# BM Analytics

Independent Oban Nigeria copy of the current live MapIntel implementation, created 3 December 2026. Public URL: https://bm-analytics.agrinexus.ai.

This folder is tracked in the parent Mapping repository; it has no separate .git directory. Future changes belong here. Original MapIntel source and live data remain separate.

## Source provenance

- Backend source was copied directly from the live Malaysia current release, resolved to /home/deploy_mapping/app/releases/20261101-estate-excel (release marker c75c114), rather than assuming the local checkout was the live backend.
- Web source is the committed 56fdb3aa8ac13b898eb37a3970aee7d9f597a7f2 implementation. A clean build reproduced the live frontend entry assets index-BbdavaUx.js and index-dZiqEYBA.css. Initial publication copied the actual current live static files directly on the server. The live HTML SHA256 was 84fa5acfafb0252b03567386a67d531eeed6dfa7f8eabbcbda70aa7b6b1c01db.
- Mobile source includes the current local React Native and native Android implementations, including existing local mobile/offline fixes. Originals were preserved. Defaults point to BM Analytics; Android and iOS identifiers are distinct from MapIntel. The native Android cookie parser accepts the BM cookie.
- The current web and native Android identity is Behn Meyer Agri Analytics. The estate display name is Test Estate; its stable estate ID is preserved.

## Development

Use Node 22.13–24 and the pinned pnpm version. Run pnpm install --frozen-lockfile from this folder. pnpm build builds the web app. The web publication uses VITE_BASE_PATH=/, VITE_API_BASE=/api/EstateAtlas, VITE_AGRINEXUS_SESSION=true, VITE_LOCAL_SIGN_IN=true and VITE_STATIC_BRANDING_LOGO=/branding/minor-logo.png.

Mobile source locations: apps/mobile and MapIntelApp. Build the React Native embedded viewer with node scripts/build-mobile-viewer.mjs; build the native Android UI with node MapIntelApp/build-ui.mjs. Generated bundles, dependencies and installers are not versioned. Production data is never included.

See deployment/README.md for runtime and verification details.
