Sina Pure Foods — premium redesign package (V24)

Package contents
- index.html: updated application.
- manifest.webmanifest: retained original PWA manifest.
- service-worker.js: app-shell cache version bumped to v24.
- icons/: original application icons retained.
- firestore.rules: retained viewer/admin Firestore access rules.
- firebase.json: deploy configuration includes Firestore rules only; Firebase Storage is no longer used by this version.

V24 changes
1. Removed the customer photo album from customer account pages, including the upload controls, photo gallery, preview, and delete controls.
2. Removed Firebase Storage imports, initialization, and photo upload/list/delete code. This release does not require enabling Firebase Storage or upgrading the Firebase plan for customer photos.
3. Existing files that may already be stored in the Firebase Storage bucket are intentionally not deleted.
4. Applied a unified premium dark emerald-green and champagne-gold visual theme throughout all pages: navigation, dashboard, account pages, forms, lists, cards, customer profiles, settings, dialogs, and sign-in screen.
5. Rebuilt the home-page section comparison chart as a responsive SVG chart. It uses actual recorded totals and does not fabricate values or time-series data.
6. Kept the four primary Google accounts, linked read-only viewer/print accounts, Firestore data layout, existing customer/supplier records, operations, and historical prices intact.
7. Updated the service-worker cache key to v24 so browsers request the new app shell after deployment.

Deployment
- Keep index.html at the website document root with manifest.webmanifest, service-worker.js, and the icons folder.
- Firestore rules are retained in firestore.rules. Do not publish replacement rules unless you have reviewed them against the live Firebase project.
- No Firebase Storage setup or CORS configuration is needed for this release because the customer photo album has been removed.
- Do not overwrite or delete the original V22/V23 backup archives.

Verification limits
- Local checks cover ZIP integrity, HTML parsing, JavaScript syntax, removal of photo-album/Storage code, and key static package settings.
- Live Google sign-in, Firestore read/write, viewer-account access/revocation, cross-device sync, and actual printer/device behavior require the live Firebase project and target devices. These cannot honestly be certified from a local ZIP alone.
