# Production readiness checklist

Status as of this checklist. Items marked **blocked** need something outside the
code (an account, a decision, or a server) before they can be done.

## Payments (Paynow)

- [ ] **Blocked:** Paynow merchant account opened (developers.paynow.co.zw).
- [ ] **Blocked:** Sandbox integration ID and key set in the server environment, never in the repo.
- [ ] Full sandbox payment run: checkout, redirect back, callback, status check, and a repeated callback.
- [ ] Callback URL reachable over HTTPS from the internet (`PAYNOW_RESULT_URL`).
- [ ] Confirm Paynow's signing matches the SDK on live responses (the tests only cover the SDK's own signing).
- [ ] Decide on ZWG support and confirm Paynow supports it before enabling it.
- [ ] Refunds built to `docs/refunds-design.md`. Until then, Paynow "refunded" reports are logged for review, not applied.
- [ ] Reconciliation against Paynow statements.
- [ ] Live credentials stored only in the production environment.

## Refunds

- [ ] Business decisions: cancellation cutoff, partial refunds, who approves exceptions, automatic refunds for doctor cancellations.
- [ ] Confirm whether Paynow has a refund API, or whether manual refunds are used.

## Notifications and support

- [ ] Email provider chosen and wired to notifications and support tickets.
- [ ] Support inbox monitored, or ticket alerts sent to an admin.
- [ ] Admin reply workflow decided (currently replies happen in the sender's own email).

## Accounts and access

- [ ] First admin created with `npm run create:admin` on the production database.
- [ ] Doctor accounts created by an admin. Decide whether admin-created doctors should start as "Verified" (currently they do).
- [ ] Doctor consultation fees set before payments are taken.
- [ ] Password policy reviewed (admin-set passwords are at least 8 characters for doctors, 12 for admins).

## Hosting and configuration

- [ ] Deployment configuration written and committed (none exists in the repo yet).
- [ ] MongoDB Atlas (or a replica set): consultations use transactions, which a standalone server does not support.
- [ ] Production environment variables set: `JWT_SECRET`, `MONGODB_URI`, `CLIENT_ORIGIN`, and the `PAYNOW_*` settings.
- [ ] HTTPS on the API and the client.
- [ ] Backups and restore tested.

## Testing

- [ ] Server test suite passes (`npm test` in `server`).
- [ ] Client browser tests run (`npm run browsers:install`, then `npm run test:browser` in `client`). Not yet run.
- [ ] Manual checklist in `docs/TESTING.md` completed end to end on the deployed site.
- [ ] The live site on Render checked for the same flows.

## Security

- [x] Server production dependencies: no known vulnerabilities at last audit.
- [x] Client dependencies: router packages upgraded; no known vulnerabilities at last audit.
- [ ] Re-run `npm audit` before launch.
- [x] Malformed doctor IDs return 404, not 500.
- [x] Contact form rate-limited and protected against bots with a hidden field.

## Legal and compliance

- [ ] **Blocked:** legal advice on handling payments and health records in Zimbabwe, including data protection and holding patient money.
- [ ] Privacy notice and terms of use reviewed for patients and doctors.

## Known issues

- The consultation fee is not set for the seeded demo doctor, so payments cannot be created for them.
- Admin-created doctors are verified immediately.
- An appointment of unknown origin exists in the local database (12 Dec, 11:00, "General consultation"). Confirm whether it should be kept before any data is migrated.
