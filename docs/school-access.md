# Plan: school students join through their school

Decided 20 December 2026. Individual sign-up stays 18+. Under-18s get an account only through a school. This brings part of Phase 3 forward. Nothing here is built yet.

## How it works

1. A super admin adds the school and its licence (seats, start, end). No payments.
2. The school admin uploads a roster: username, class, under 18 or not. No names, emails or birth dates.
3. For each under-18, the school confirms it holds a parent's consent. No confirmation, no code.
4. The system makes one code per username, shown once, stored hashed.
5. The student enters school, username and code, then sets a password. No email needed.
6. They get Premium until the licence ends. A forgotten password is reset by the school.

## Rules for under-18 accounts (server-enforced)

- No "Recently viewed", no activity tied to the student, no ads.
- No Premium waitlist, no Google sign-in.
- Only resources a reviewer has marked suitable for students.
- Saves and collections are private. The school sees totals only, with a minimum group size.

## Build order (each a pull request, reviewed by a person)

1. Database: optional email, school username, consent record, "suitable for students" flag.
2. Schools and licences (super admin), with isolation tests.
3. Roster upload, consent confirmation, codes.
4. Redeeming a code, school login, password reset by the school.
5. Under-18 rules across library, search and resource pages.
6. School admin pages: seats, revoke and re-issue codes, deactivate a student, account expiry, totals.
7. Terms and privacy text for schools and parents.

Later: co-branding, teacher role, downloadable reports.

## To settle before step 1

| Question | Who | Suggested |
|---|---|---|
| Is the school's confirmation enough consent, or must each parent verify? | Lawyer | Ask first: it can change the flow |
| Youngest age | Founder | 12 |
| Class year for each student, or only under 18 or not? | Founder | Only under 18 or not |
| First school, and when it starts | Founder | Sets the deadline |
