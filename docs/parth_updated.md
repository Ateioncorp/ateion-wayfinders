# Phase 1 • 18 December 2026

## Running locally

Use Node 24. Run `npm ci` separately in backend and client. In backend, configure the existing development environment, then run `npm run db:deploy`, `npm run db:seed` and `npm run dev`. Start `npm run dev` in client. The default origins are localhost ports 5000 and 3000. Google sign-in can stay unconfigured.

The additive migration supplies the three missing MFA fields and recovery-code table. It leaves the original migration intact. Use a disposable database named with “test” for TEST_DATABASE_URL. The integration suite truncates tables. Never point it at development or production data.

## What changed

- The homepage follows the supplied cream, navy and gold reference. Original generated artwork replaces the reference images. Premium replaces the booking link. AI chat and booking are outside Phase 1.
- Account pages cover the adult declaration, terms, email verification, sign-in, password recovery, authenticator setup, recovery-code sign-in and sign-out. Email links put tokens in URL fragments to keep them out of HTTP request paths.
- Search includes PostgreSQL full text, spelling tolerance, synonyms, subject hierarchy, format, language, difficulty, source and duration. The source and language filters use exact values. Duration and prerequisites live in resource details.
- Public cards, library entries and related items use a limited field selection. Premium stays locked in Phase 1. The waitlist uses public paid plans from the database. Only verified adults can join. Leaving removes the entry. There is no payment flow.
- Personal collections support creating, renaming, removing and organising resources. Saving and viewing are independent.
- Administrators need MFA and publishing permission. Use `npm run user:grant-role -- <email> super_admin` in backend for the first administrator. Enable verification in Account before opening /admin.
- Admin handles manual free listings, archival, two-level categories and CSV preview. Use the exact header on /admin, one record per line and category slugs. The browser previews rows and the server validates and publishes a batch atomically after rights confirmation.
- Reports store complaints, broken links and suggested topics. Account data and deletion requests use audit_log actions account.data_requested and account.deletion_requested. Staff must fulfil these manually. Submitting a request does not erase data.
- Added a CI workflow, validator tests and integration coverage for permissions, rights, search, collection isolation, Premium redaction and waitlist restrictions.

## Review before release

The seed adds 20 subjects, synonyms, four plan terms and 110 external links. The listings use original copy and link out without republishing source material. Review the selection, rights, accessibility and regional availability before public use. Automated page checks do not replace human editorial sign-off. The example plan amounts come from the supplied product brief. Confirm tax presentation before launch.

Terms and privacy text are drafts. The production mail provider, final brand assets and human review of authentication and access control remain outstanding. AI assisted implementation, tests and artwork. Review the commits separately before merging.

## Local verification

- Backend type-check, lint and build passed. All 93 tests passed with disposable PostgreSQL 17. Both migrations applied and rerunning the seed left 110 resources.
- Client type-check, lint, build and all 7 tests passed under Node 24. The installed Node 22.14 was too old for jsdom.
- Chrome showed no horizontal overflow on the homepage at 1280 and 390 pixels. At phone width, a synthetic learner searched by synonym, opened a result, registered, confirmed email, signed in, saved a resource, added it to a collection, checked history and joined and left the waitlist.
- No deployment or changes to the live database. Only use synthetic addresses with the existing development console mailer. It exposes email links in server output and must be replaced before use with real accounts.
