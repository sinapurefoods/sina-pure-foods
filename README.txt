Sina Pure Foods — V26 dashboard-inspired visual redesign

V26 changes
- Added a unified dark navy interface with emerald and turquoise surfaces plus restrained champagne/orange accents.
- Refined navigation, headings, cards, metric tiles, forms, buttons, tables, dialogs, customer/supplier profiles, and responsive spacing across the app.
- Updated browser and PWA theme colors to #081321.
- Bumped the service-worker cache key to sina-pure-foods-shell-v26.
- The only chart remains on the home dashboard; other sections remain operational lists, forms, and tables without charts.

Preserved
- Existing Firestore data model, account records, operations, saved prices, historical price plans, Google sign-in, and viewer-account logic.
- Existing calculation and pricing JavaScript.
- Customer photo album remains removed as in the previous version.
- Original icons and manifest icon paths are retained.

Scope and safety
- V26 is a presentation-only CSS update plus browser/PWA theme and cache-version updates.
- No Firebase configuration, Firestore rules, stored data, calculations, permissions, or authentication logic were intentionally changed.
- Browser/device visual testing and live Firebase authentication/sync testing are still required after deployment.
