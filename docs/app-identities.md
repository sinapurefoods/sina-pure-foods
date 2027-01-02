# Standalone application identities

These identities keep the two products separately installable. They are proposed for the clean native build and must be registered in the existing Firebase/Google project before release.

| Product | Android application ID | Windows product identity | Display name |
|---|---|---|---|
| Accounts | `com.sinapurefoods.daftarhesab` | `SinaPureFoods.Accounts` | دفتر الحساب |
| Daily ledger | `com.sinapurefoods.daftaralyawmia` | `SinaPureFoods.DailyLedger` | دفتر اليومية |

## Compatibility notes
- The accounts Android ID matches the legacy Android wrapper's application ID. This preserves the package identity, but installing an update over the old app is possible only if the signing certificate also matches. The new build must not claim it can update the old install until signing continuity is verified.
- The daily ledger ID is separate so Android can install both products side by side.
- Windows uses separate executable/product names and independent user-data namespaces. The two apps must not overwrite each other's local database, cache, backup, or credentials.
- The Firebase project remains `sina-pure`; separate app registrations may be added to that same project. Do not create another Firebase project.
- The four existing owner accounts and viewer permissions remain server-authorized through the existing Worker.

## Release signing and identity checklist
- [ ] Confirm the original accounts app signing certificate fingerprint if in-place upgrade is required.
- [ ] Register both Android application IDs in the existing Firebase project.
- [ ] Add SHA-1 and SHA-256 fingerprints for debug and release signing certificates.
- [ ] Confirm Google OAuth web/server client ID for Android native sign-in.
- [ ] Create/confirm a Google OAuth Desktop client ID for Windows PKCE.
- [ ] Configure independent Windows app display names, icons, shortcuts, and data directories.
- [ ] Verify both Android apps install simultaneously and retain separate data.
- [ ] Verify both Windows packages install simultaneously and retain separate data.

No signing private key, OAuth client secret, or service-account credential belongs in Git.
