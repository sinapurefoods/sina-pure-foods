# Native Google sign-in implementation plan

## Fixed Firebase project
Use the existing project only:
- Project ID: `sina-pure`
- Auth domain: `sina-pure.firebaseapp.com`
- Sender ID: `33166435438`
- Existing web Firebase app ID is present in the legacy client source.
- Existing production API: `https://sina-pure-api-2026.sinapurefoods.workers.dev`

The web Firebase API key is a public client identifier. It is not a service credential. Never place Firebase service-account keys or Google client secrets in the app.

## Why the old login flow is not reused
The current website calls Firebase's browser popup/redirect Google provider. A native Android/Windows app must not host that website login inside a WebView or depend on Chrome as its application shell.

## Android flow
1. Use Android's native Google account sign-in UI through the Google Sign-In platform integration.
2. Request an ID token for the existing Google OAuth **Web application client ID** (server client ID).
3. Exchange that Google ID token with Firebase Authentication's supported Identity Toolkit `accounts:signInWithIdp` endpoint, using the existing Firebase project's public web API key.
4. Store Firebase refresh credentials only in Android Keystore-backed secure storage; keep access ID tokens short-lived and refresh them when needed.
5. Send only Firebase ID tokens as Bearer tokens to the existing Cloudflare Worker.

## Windows flow
1. Launch the system browser for Google OAuth using an OAuth **Desktop application client ID**, authorization-code flow, PKCE, and a loopback redirect bound to 127.0.0.1.
2. Validate state, exchange the authorization code with the PKCE verifier, and obtain a Google ID token.
3. Exchange the Google ID token with the same Firebase Identity Toolkit sign-in endpoint.
4. Store refresh credentials using Windows Credential Manager/DPAPI-backed secure storage.
5. Never embed a Google OAuth client secret in the executable.

The Windows flow must be tested on a real Windows installation, including cancellation, expired sessions, account switching, and loopback port failures.

## Authorization
- The legacy source defines four owner email addresses. The app may use the same list to improve the login message, but it is not the security boundary.
- Cloudflare Worker role checks remain authoritative. A successful Firebase login does not automatically mean the user is an owner.
- Owner accounts can write; linked viewer accounts remain read-only. The server must enforce this.
- Reject unrecognized roles and do not create a new empty production account automatically until the API's first-owner initialization behavior is verified.

## Configuration still required before end-to-end sign-in
The source repository does not contain a verified Android OAuth client ID / package+SHA certificate registration or a Windows Desktop OAuth client ID. These must be confirmed in the existing Google Cloud/Firebase project, not guessed and not created under a different Firebase project.

Required values/settings:
- Android application IDs for the two apps (separate IDs recommended).
- Android SHA-1 and SHA-256 fingerprints for debug and release signing certificates.
- Google OAuth Web client ID used as Android server client ID.
- Google OAuth Desktop client ID for Windows installed-app PKCE.
- Google provider enabled in Firebase Authentication.

Do not ask the user to send private OAuth client secrets or service-account files. Public OAuth client IDs and signing fingerprints are configuration, not passwords.

## Acceptance tests
- Each of the four existing owner accounts can sign in.
- A linked viewer can sign in but cannot write.
- A non-authorized Google account is denied by the server.
- Token refresh works after expiry.
- Sign out and account switching clear local user-scoped data from the active session.
- No WebView login, Chrome-hosted UI, or GitHub Pages dependency.
