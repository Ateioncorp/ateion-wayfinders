---
name: security-check
description: Wayfinders security checklist for changes to auth, permissions, entitlements, institution data, access codes, payments, uploads or personal data. Use before finishing such a change.
---
# Security check

Read the changed files and the routes that reach them. Report each problem with file, line and how it could be abused. Say which sections did not apply.

**Access**
- Each route has the right `authenticate` and `authorize`, or is public on purpose.
- Changing an id in the URL cannot reach another user's data.
- Institution queries filter by `institution_id` taken from the membership, never from the request body.

**Entitlements**
- Checked on the server for each request: `active`, `starts_at <= now`, and `ends_at` empty or later than now.
- Locked responses leave out the content URL and body, not just hide them.

**Auth and codes**
- Hashed storage, rate limit, lockout, expiry and single use. Redeeming is atomic, so two requests cannot both succeed.
- A code works only for its own username and institution. Error messages do not reveal whether an account or code exists.

**Payments**
- Webhook signature verified on the raw body, and each event processed once.
- Amounts come from the `plans` table, never from the client.

**Data**
- No secrets or personal data in logs, errors or responses. Uploads check type and size.
- Institutions see aggregates only, above the minimum group size.

**Tests** exist for each refused case. This check supports the human review; it does not replace it.
