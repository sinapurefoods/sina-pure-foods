Sina Pure Foods — updated package (V22)

Files
- index.html: updated original application.
- manifest.webmanifest: original PWA manifest retained.
- service-worker.js: app-shell cache version bumped to v20.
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
Upload the contents of this folder to the existing HTTPS website document root, replacing the old application files. Keep index.html at the root. Open the app online once so the v21 service worker can install and activate.

Testing
Static JavaScript syntax checks and local calculation/backfill checks were performed during packaging. A live Firebase sign-in/Firestore write/read test was not performed in this environment. PDF generation, physical printer output, and real-device mobile UI behavior require testing on the deployed site and target phone.


V22 targeted fix
- Hardened the quick-price save action (the “إضافة سعر جديد” card) so it reports validation/overlap errors clearly, always re-enables the save button after a failed attempt, and confirms successful additions.
- Corrected the jalaba quick-price save path to validate the selected local/French period against the underlying period list before inserting it, rather than relying on a filtered list for the write.
