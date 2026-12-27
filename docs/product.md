# Product

Summary of the brief, pitch, Blueprint 1 (product) and Blueprint 2 (commercial). Blueprint 2 wins where they differ.

## What it is

One calm, organised library of the best learning material on the internet, picked by people. It is not an LMS, a course marketplace or an endless feed. Most resources link to the original source, and Wayfinders never implies it hosts what it does not own.

## Who uses it

| Role              | Can do                                                                    |
| ----------------- | ------------------------------------------------------------------------- |
| Guest             | Browse public resources                                                   |
| Learner           | Save, collect, take notes, follow pathways                                |
| Teacher           | Recommend collections to their own students                               |
| Institution admin | Manage their own institution: users, cohorts, branding, aggregate reports |
| Editor / Reviewer | Create resources / review them                                            |
| Admin             | Categories, publishing, content operations                                |
| Super admin       | Everything, including users and plans                                     |

Premium, beta and institutional access are **entitlements**, not roles.

## Plans

Free covers all courses, basic resources, search, pathways, collections and the personal library. Free users see Premium items as locked previews.

| Term      | Price   |
| --------- | ------- |
| 1 month   | ₹5,000  |
| 3 months  | ₹10,000 |
| 6 months  | ₹18,000 |
| 12 months | ₹35,000 |

Premium adds extended editions in every category, audiobooks, research papers, documentaries and ATEION ecosystem perks. Prices live in the `plans` table, never in code. Until payments go live, "Upgrade" joins a waitlist and charges nothing.

## Institutions

- Flow: licence → roster CSV → one code per username → student redeems → Premium until the licence ends.
- A code is single use and works only for its own username and institution.
- The value shown after redeeming must equal real list prices.
- Institutions never see an individual's notes, collections or history.
- Rosters are deleted after provisioning.

## Content

- Workflow: draft → in review → rights check → approved → published → archived.
- 20 starting categories, editable by admins.
- Being free to watch is not permission to resell. Every Premium item needs a recorded rights status.

## Design

The founder's direction (Dec 2026) replaced the white and navy look: a vivid, illustrated world, edge to edge, with paper `--background`, deep green for dark sections, clay for actions and gold `#EDB057` as a highlight. Headings use Gloock, text Hanken Grotesk. The landing page opens with a scroll story (a traveller and a fox walk from a question, through a storm of twenty tabs, and through the arch to their own night sky; the arch stands for Wayfinders, the doorway out of the noise) drawn on one canvas in `client/src/features/landing/world/`; the reader picks the question, closes tabs and adds stars. The arch is the signature and returns on the sign-in pages. Colours live in `client/src/app/globals.css`. The tagline is "The world has more to teach you."

Starting targets: LCP within 2.5 s on mobile, INP within 200 ms, most searches under 1 s.
