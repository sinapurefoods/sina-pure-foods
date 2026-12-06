Sina Pure Foods — PWA package

Contents
- index.html: your supplied latest site, with PWA install support added
- manifest.webmanifest: app name, icon and standalone display settings
- service-worker.js: caches the app shell and successfully loaded libraries for later visits
- icons/: app icons generated from the logo embedded in the supplied site

Deployment
1. Upload the CONTENTS of this folder to the website's HTTPS document root (keep index.html at the root).
2. Ensure the hosting serves manifest.webmanifest as application/manifest+json (application/manifest+json or application/json are both commonly accepted) and service-worker.js as application/javascript.
3. Open the HTTPS website once while online. On supported browsers use “تثبيت التطبيق” or the browser menu > Install app / Add to Home Screen. On desktop Chrome/Edge use the install icon in the address bar or menu.

Important offline limitation
This is a PWA shell conversion, not a rewrite of the accounting data layer. The supplied site uses Google sign-in and Firebase Firestore for authentication and account data. The service worker can retain the site shell and cached libraries, but signing in, syncing, and accessing the live accounting book still require an internet connection. This package does NOT claim offline accounting or offline data entry. True offline accounting requires a deliberate local database + queued sync/conflict-resolution implementation and testing against the existing Firebase security model.

Store publishing
This package installs directly from the HTTPS website. Google Play / Microsoft Store publication is a separate optional packaging and review process.

Update — December 2026
- Sales pricing now supports an independent date-bounded price for each product and each grade (first/second).
- Sales and processing forms display the scheduled unit price immediately after selecting the item/grade and date; quantity changes update the calculated total.
- Processing (kharit) uses its item/date seasonal price and includes the existing Genowa option in the pricing list.
- Operations explicitly marked as automatic (and legacy operations with no saved unit price) recalculate from the applicable date-based plan. Manually entered prices remain unchanged.
- Changing a pricing plan updates calculated totals for eligible saved operations; it does not create or duplicate transactions.
- The service-worker cache version was incremented so deployed clients fetch the updated application shell.
- Firebase Authentication and Firestore integration/configuration were retained.
