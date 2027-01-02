# Sina Pure Foods — Native Rebuild

This branch is a clean implementation workspace for the standalone Android and Windows applications.

## Product scope
- **دفتر الحساب** — standalone Android and Windows applications.
- **دفتر اليومية** — standalone Android and Windows applications.
- No browser-based/PWA user interface and no GitHub Pages runtime dependency.
- Reuse the existing Firebase Google Authentication identity and the existing production data services only after their contracts and access rules are verified.
- Preserve existing business data; this rebuild must not migrate, overwrite, or delete production records.

## Architecture principles
- Native application shells: Android and Windows desktop.
- Shared, tested business rules and data contracts where practical.
- Offline-first local storage with explicit, reliable synchronization.
- Google sign-in through supported native authentication flows; no embedded Chrome login workaround.
- Separate app identities and icons for دفتر الحساب and دفتر اليومية.

## Reference
The original `main` branch is reference-only for workflows, labels, calculations, and existing service configuration. Do not copy its browser/PWA implementation into this branch.

## Initial status
Clean rebuild workspace created. No application code or production configuration has been copied yet.
