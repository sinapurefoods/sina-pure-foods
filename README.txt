Sina Pure Foods — updated package (V23)

Files
- index.html: updated original application.
- manifest.webmanifest: original PWA manifest retained.
- service-worker.js: app-shell cache version bumped to v23.
- icons/: original app icons retained.

Changes in this package
- Removed the sales-card camera/OCR UI and OCR code. Manual sales entry remains.
- Saved operation prices now take precedence over all scheduled/seasonal prices.
- Scheduled/retroactive prices are written only into blank price fields. Existing prices are never overwritten by the new backfill routine.
- Added overlap protection for the main sales, purchases, jalaba, nawala and nafar price-period editors.
- Added explicit pending/unknown-price handling: missing prices are not treated as zero in account totals, recent activity, or the global report; pending counts are displayed.
- Added separate navigation views for collections and payments, based on existing payment records. Existing records remain in their original per-account structure in Firebase. Debt settlements are included in the collections view; operating expenses appear in the cash-out view.
- Added a linked quick-price editor (section → item → type/grade/details), current price/history display, period editing/stopping, optional open-ended end dates, and overlap checks for its supported price groups. Purchase pricing can now be grade-specific while retaining legacy product-level fallback.
- Kept the original Firebase authentication, Firestore document structure, PWA manifest, icons and service worker behavior.

Important accounting limitation
- The application does not track inventory quantities or inventory valuation. The displayed operating result is sales minus the recorded purchase/operating costs and expenses; it is not an inventory-costing profit calculation. Confirm the business accounting treatment of purchases and period matching before using it as a statutory/net profit figure.
- The collections/payments pages are views over existing payment entries, not a migration to a new cash-ledger database. New receipts/payments are still entered from the relevant account page, then appear in the corresponding ledger view.
- Existing historical records are not bulk-migrated. Prices already stored on operations are preserved; only blank prices are eligible for the new backfill routine when a new price period is saved.

Deployment
Upload the contents of this folder to the existing HTTPS website document root, replacing the old application files. Keep index.html at the root. Open the app online once so the v23 service worker can install and activate.

Testing
Static JavaScript syntax checks and local calculation/backfill checks were performed during packaging. A live Firebase sign-in/Firestore write/read test was not performed in this environment. PDF generation, physical printer output, and real-device mobile UI behavior require testing on the deployed site and target phone.


V23 targeted fix
- Hardened the quick-price save action (the “إضافة سعر جديد” card) so it reports validation/overlap errors clearly, always re-enables the save button after a failed attempt, and confirms successful additions.
- Corrected the jalaba quick-price save path to validate the selected local/French period against the underlying period list before inserting it, rather than relying on a filtered list for the write.


V23 additions (prepared; Firebase deployment steps required)
- Added a multi-image album to each sales customer profile. Images are stored under the owner's Firebase Storage path, with labels and timestamps; image uploads are limited to 8 MB each.
- Added linked Gmail viewer/print accounts. Each viewer is mapped to exactly one of the four existing owner accounts and can read/print that owner's book only. Viewer write requests are denied by the supplied Firestore rules; viewer image writes/deletes are denied by Storage rules.
- Added firestore.rules and storage.rules as replacement security rules, and cors.json for authorized browser image reads. Review and publish these rules in the Firebase console before enabling the V23 app.
- The original four administrator emails and their independent notebooks are retained. The app code cannot publish Firebase rules or enable the Storage product automatically.

Required Firebase setup before production use
1. In Firebase Console, enable Storage for project sina-pure and confirm the bucket is sina-pure.firebasestorage.app.
2. Replace Firestore Rules with firestore.rules and publish. This retains the four existing approved email/UID checks and adds read-only viewer links.
3. Replace Storage Rules with storage.rules and publish.
4. Apply cors.json to the bucket using Google Cloud Storage tooling (gsutil cors set cors.json gs://sina-pure.firebasestorage.app). Add any other actual website origins to cors.json before applying.
5. Test sign-in, read/write, viewer access, revoke, photo upload/view/delete using a test account and test customer before using production data.

Verification limitation
- Static code checks can be run locally, but this package has not been connected to the live Firebase project in this environment. Therefore live sign-in, deployed security-rule evaluation, Storage CORS, cross-device photo sync, and actual account revocation cannot be certified here. Do not treat V23 as production-verified until the Firebase setup and acceptance tests above are completed.
