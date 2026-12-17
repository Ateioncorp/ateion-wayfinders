# Phases and features

(+) marks a requirement from the blueprints that the 25-day plan left out.

## 1. Core platform
- Accounts: sign up, login, Google sign-in, logout, password reset, email verification, 18+ declaration
- Admin MFA (+); account deletion and data requests (+)
- Homepage: search, category grid, handpicked, new additions; "Continue exploring" and welcome (+)
- Explore: categories with hierarchy and filters
- Search: full text, typo tolerance, synonyms, filters, topic requests; duration, language and source filters (+)
- Resource page: honest access buttons, related items; prerequisites, duration, last verified (+)
- Personal library: saves, collections, recently viewed
- Admin: resources, categories, CSV import with preview
- Premium page, locked cards, waitlist (18+); leave the waitlist (+)
- Takedown form, broken-link report, legal, error and loading pages

**Done when:** a stranger can sign up, search, save and organise on phone and laptop, an admin can add content, and the waitlist charges nothing.

## 2. Content and access
- Editorial workflow, rights and licence checks, quality labels (+), bulk edit (+)
- Curated collections, pathways, progress, notes, history, goals
- Entitlements with server-side locking, plans editor
- Waitlist admin, beta cohorts; beta feedback and surveys (+)
- Link-health checker, interdisciplinary links, random discovery
- Branded emails, permission matrix tests, aggregate analytics, zero-result search log

**Done when:** Premium is locked on the server, beta access ends cleanly, and permission tests pass.

## 3. Institutions
- Institution data isolation with tests, co-branding
- Dashboard, cohorts, aggregate reports and downloads
- Licences, seats, roster upload; upload safety (+)
- Per-username codes, redemption, win-state; revoke, re-issue, deactivate student (+)
- Teacher role, account expiry
- Consent records and under-18 handling, before any student rollout (+)

**Done when:** a code fails for any other username, and one institution can never see another's data.

## 4. Premium and payments (test mode)
- Audiobook player: chapters, speed, resume, sleep timer
- Premium editions, research papers, documentaries, ATEION Originals
- Payments, webhooks, GST invoices, auto-renewal; cancel, reminders, retries, refunds (+)
- Ecosystem perks, API imports into the review queue, rule-based recommendations
- Commercial dashboard, aggregate only (+)

**Done when:** test payments create entitlements and invoices, and an expired plan keeps the library.

## 5. Hardening and launch
- Accessibility, security and performance audits, load test
- Backup and restore drill, documentation, policies, pilot testing
- Suspicious-login alerts and breach response process (+)

## Postponed on purpose
Web crawler, SSO, AI assistant, recommendation engine, knowledge graph, browser extension, automated parental consent, Redis, microservices.
