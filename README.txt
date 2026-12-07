Sina Pure Foods — V25 premium interface refinement

V25 changes
- Refined the shared visual system across every rendered section: home, ledgers, customer/supplier lists, account profiles, pricing, settings, cash ledgers, market page, and dialogs.
- Standardized emerald-dark surfaces, champagne-gold accents, typography, cards, metrics, form controls, tables, buttons, focus states, and responsive spacing.
- Matched the browser theme color and PWA launch background to the dark emerald interface.
- Bumped the service-worker cache key to sina-pure-foods-shell-v25 so clients request the updated app shell.

Preserved from V24
- Customer photo album UI and Firebase Storage client code remain absent.
- Existing Firestore data model, account records, operations, saved prices, historical price plans, Google sign-in, and viewer-account logic were not intentionally changed.
- The chart remains part of the home dashboard only and uses recorded section totals.
- Original icons and manifest icon paths are retained.

Safety
- Changes are on branch chatgpt/premium-redesign-review.
- The main branch and live GitHub Pages deployment have not been changed.
- Do not merge or deploy until review and staging verification are complete.
- Do not replace Firestore or Storage security rules as part of this visual update.
