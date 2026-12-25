# AKSYORA Authentication Design

## Status

Design specification only. The current frontend and API do not yet authenticate users or protect business data.

## Building blocks

1. **Identity record:** a stable internal user ID, normalized unique email, display name, account status, and timestamps.
2. **Password storage:** store only a modern password hash generated with a deliberately expensive password-hashing algorithm (Argon2id preferred). Never store or log plaintext passwords.
3. **Email verification:** new accounts remain unverified until a single-use, expiring verification token is confirmed. Store only a hash of the token.
4. **Access token:** short-lived signed token containing only the minimum identity and authorization claims. Signing keys come from a secret manager or environment configuration, never source control.
5. **Refresh session:** high-entropy random refresh token, stored only as a cryptographic hash with expiry, device/session metadata and revocation timestamp. Rotate on every refresh and detect reuse.
6. **Authorization:** deny by default. Check account status, tenant membership, role and resource permissions on every protected request. A UI role or hidden button is not a security boundary.
7. **Recovery:** single-use, short-lived password reset token; invalidate existing sessions after a successful reset.
8. **Audit:** record security events such as sign-in success/failure, verification, reset, refresh reuse and session revocation. Do not log passwords, raw tokens or sensitive request bodies.

## Request flows

### Sign up

Browser -> API validates input -> create pending user with password hash -> create hashed verification token -> send verification message -> user verifies -> account becomes active.

### Sign in

Browser -> API applies rate limit -> find normalized email -> verify password hash -> confirm account is active -> create short-lived access token and refresh session -> return credentials using secure transport and appropriately protected cookie/session handling.

### Refresh

Browser sends refresh credential -> API hashes and looks up active session -> checks expiry/revocation -> rotates token and stored hash atomically -> flags reuse and revokes the affected token family -> returns new credentials.

### Sign out

Browser requests sign out -> API revokes the current refresh session -> browser clears local session state.

## Minimum production controls

- HTTPS only; secure, HttpOnly, SameSite cookies where cookie-based refresh is selected.
- CSRF protection for cookie-authenticated state-changing requests.
- Login, registration and reset rate limits; generic login error messages.
- Input validation, output minimization and parameterized database queries.
- Multi-tenant isolation enforced server-side in every query.
- MFA support for administrators and sensitive actions.
- Dependency scanning, secret scanning, audit retention policy and security tests.

## Implementation gate

Before real user accounts are enabled, choose the database and deployment secret manager, implement verification and recovery delivery, write integration tests for token rotation/revocation and tenant isolation, and complete a security review. No production credentials belong in GitHub.
