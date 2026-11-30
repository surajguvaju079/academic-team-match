# Academic TeamMatch

A working implementation of the supplied **Academic_TeamMatch_Project_Proposal_Final.docx**: project discovery, explainable project fit, complementary team formation, teacher approval, and academic guidance.

Preview: [desktop workspace](docs/screenshots/desktop.png) · [mobile workspace](docs/screenshots/mobile.png).

React 19 and Vite power the interface. Express 5 provides a session-authenticated REST API. MySQL 8 is supported; a persistent SQLite database is used by default for an easy local demonstration. There are no external AI services or paid API keys.

## Run locally

Requires **Node.js 22.13 or later** (Node 24 LTS recommended) and npm.

```sh
npm install
npm run dev
```

Open **http://localhost:5173**. The API runs on `127.0.0.1:3001`. On the first run, schema migrations and synthetic demo data are created automatically. SQLite data persists in `data/teammatch.sqlite`, which is ignored by Git.

Optional settings can be copied from `.env.example` to `.env`. The API loads `.env` automatically. Keep the default API port when using Vite, or update the proxy target in `vite.config.js` to match.

```sh
npm test
npm run build
npm start
```

`npm start` serves the production build and API together at **http://localhost:3001**. Build first. Set `HOST=0.0.0.0` only if you intend to expose the server beyond localhost.

## Demonstration accounts

Every synthetic account uses password **`TeamMatch2026!`**. The sign-in screen has shortcuts for the primary student, teacher, and administrator.

| Person | Email | Role |
| --- | --- | --- |
| Tanisha Thapa | `tanisha@demo.teammatch.test` | Student / team leader |
| Aarav Sharma | `aarav@demo.teammatch.test` | Student / backend developer |
| Priya Patel | `priya@demo.teammatch.test` | Student / researcher |
| Rohan Gurung | `rohan@demo.teammatch.test` | Student / data scientist |
| Dr. Maya Shrestha | `maya@demo.teammatch.test` | Teacher / software engineering |
| Dr. Arjun Rai | `arjun@demo.teammatch.test` | Teacher / data science |
| Alex Morgan | `admin@demo.teammatch.test` | Administrator |

These are demonstration records, not real student records. Disable seeding for real use by setting `SEED_DEMO=false` **before starting with a fresh database**. This flag does not delete existing demo records.

The development database in this workspace includes the “Learning Collective” team and a guidance conversation created during browser testing. For a fresh demonstration, set `DB_FILE=./data/fresh-demo.sqlite` before starting. A fresh clone automatically starts with the initial seed data.

## Walk through the core journey

1. Sign in as **Tanisha**. Explore the profile, project list, and fit breakdown for “Learning without limits.” The health project illustrates a missing academic prerequisite.
2. Start a team for **Learning without limits**. Open **My team → Find teammates**. Aarav adds Node.js, MySQL, and a backend role; Priya adds research and a research role.
3. Invite both students. Sign out and sign in as **Aarav**, then **Priya**, using the credentials above. Accept the invitations under **My team**. Use separate browser profiles if you want simultaneous sessions.
4. Return as **Tanisha**, review coverage and common availability, and submit for teacher review. This project requires at least three members.
5. Sign in as **Dr. Maya**. Open **Team reviews**. Approve the team or request changes with feedback. Approval creates milestone check-ins.
6. Return as a team member to update a milestone and its progress note.
7. As Tanisha, open **Find a mentor**, request Maya’s guidance, and describe a question. As Maya, accept under **Guidance & messages**. Both participants can now message and propose meetings; the other participant accepts or declines each proposal.
8. As **Alex**, inspect accounts, suspend/reactivate an account, and review audit history. Suspending an account revokes its existing sessions.

## Included functionality

- Student registration; role-aware sign-in and sign-out; scrypt password hashing; expiring, hashed server-side sessions; HttpOnly / SameSite cookies; authentication rate limiting; same-origin write checks.
- Student and teacher profiles with skill levels, evidence references, completed courses, interests, preferred roles, expertise, availability, and learning goals.
- Teacher project creation and editing, academic prerequisites, minimum skill levels, roles, team size, effort, availability, and milestone templates. Requirements lock once a team exists.
- Explainable fit rankings and explicit academic eligibility. Missing information is unknown and receives no default points.
- Complementary teammate recommendations, threshold and proficiency-weighted skill coverage, role gaps, schedule overlap, and practical next steps.
- Team creation, invitations, acceptance/decline/withdrawal, non-leader departure, submission, changes requested, approval, and milestone check-ins.
- Mentor discovery, structured guidance requests, accepted-contact visibility, private messaging, meeting proposals/responses, notifications, and read state.
- Administrator account roles/status and audit history. Ownership and role checks are enforced by the API, not just hidden UI controls.
- Responsive layouts, keyboard focus indicators, dialog focus trapping, and reduced-motion support.

## MySQL

Create an empty MySQL 8 database and a dedicated user with permissions to create and query tables in that database. Then set:

```dotenv
DATABASE_URL=mysql://teammatch:YOUR_URL_ENCODED_PASSWORD@localhost:3306/academic_teammatch
SEED_DEMO=true
```

Restart the API. It creates the schema in this database and seeds it only if there are no users. MySQL never reads or imports the SQLite file automatically. The SQL schema is also included at [`backend/migrations/001_initial.mysql.sql`](backend/migrations/001_initial.mysql.sql).

The MySQL adapter uses the same parameterized queries and transactional workflows as SQLite. Automated integration tests run against in-memory SQLite. **A live MySQL server was not available in the development environment, so the MySQL path has not been integration-tested.**

## Repository map

```text
backend/
  app.js                  REST routes, validation, permissions, workflows
  server.js               environment loading and server lifecycle
  db.js                   database adapters and versioned schema setup
  matching.js             pure eligibility, fit, coverage, complementarity
  security.js             password and session helpers
  seed.js                 synthetic demonstration data
  create-admin.js         bootstrap a clean installation without demo users
  migrations/             MySQL schema export
  tests/                  matching and API scenario tests
frontend/
  main.jsx                responsive role-aware React application
  styles.css              visual system and responsive layouts
docs/
  ARCHITECTURE.md          design, schema, state machines, matching rules
  API.md                  endpoint and permission reference
  EVALUATION.md            test scenarios, evaluation evidence, limitations
```

## Before using real institutional data

This is a final-year-project implementation for local demonstration. For a fresh non-demo installation, use `SEED_DEMO=false` and create the first administrator with `npm run create-admin` (instructions in `.env.example`). Administrators can promote registered accounts to teachers. New public registrations always receive the student role.

For deployment, use HTTPS, set `COOKIE_SECURE=true`, use a restricted database account, and configure database backups and retention. A password reset/email verification flow, institutional SSO, independently verified course/skill evidence, attachment uploads, external calendar integration, and real-user usability research are outside this implementation. See the evaluation document for precise limits. The application does not automatically assign students or guarantee team success.
