# Feature completion implementation

The application now uses feature modules under `frontend/features`, shared components under `frontend/components`, and API routes under `backend/routes`. Existing REST routes remain compatible. The navy/indigo interface and responsive layouts are consolidated in `frontend/styles.css`; superseded duplicate declarations were removed.

## Implemented additions

- Browser history and workspace URLs, project detail URLs, reload support, visible-tab background refresh, and expired-session handling.
- Account recovery and single-use password resets, email verification, SMTP configuration, an admin-only local mail viewer, password changes, and session revocation.
- Private evidence uploads (PDF/PNG/JPEG, 10 MB), authorization on downloads, academic review requests and decisions, separate email/academic verification state.
- Version-2/3 additive migrations, normalized course/skill records, profile preference collections and project requirement collections. JSON compatibility representations remain for migration safety; normalized collections supply profile/project reads.
- Enrolled courses and weekly effort capacity; optional project skills; versioned matching weights used by project ranking.
- Project draft/open/closed/archived states and draft duplication; locked requirements after team creation.
- Leadership-transfer requests, member-removal review, forming-team dissolution, role assignments, approval history, and milestone check-in history.
- Teacher deadline editing; guidance closure/withdrawal; meeting cancellation/rescheduling and downloadable calendar invitations; conflict checks for accepted in-app meetings.
- Moderation reports with recorded resolutions; catalogue management and administrative matching configuration.
- SQLite regression tests, a repeatable Playwright suite, and SQLite/MySQL GitHub Actions jobs. MySQL uses request-scoped pooled connections and transactions; SQLite retains its single-connection request queue.

## Important operating details

- Verification/recovery links use APP_ORIGIN. Set SMTP_HOST, SMTP_PORT, MAIL_FROM and optional credentials for actual email delivery. Production must configure SMTP. Local mail content is only available to administrators through Platform settings and is disabled in production or when SMTP is configured.
- Evidence files live outside public assets under UPLOAD_DIR (default data/evidence). Back up the database and this directory together. File signatures and sizes are validated; no malware-scanning service is included.
- The API keeps the existing response shapes. Project queries accept q, category, page and limit; the browser continues to use local filtering on the returned project set.
- Pending invitations expire after seven days when acceptance is attempted. The existing notification text remains the source of display copy; new notification records also include a destination in a separate relational table.

## Remaining work from the approved plan

The following are not represented as complete:

- Removing the retained JSON compatibility representations after a separately tested migration period.
- Richer client-side pagination/search controls across every screen; array API responses are bounded and support page/limit, and notifications include workspace destinations.
- Extended evaluation analytics beyond the current supervision dashboard. Versioned recommendation snapshots, role assignments, approval history, and milestone history are included.
- Formal accessibility auditing, real SMTP delivery verification, and a consented student/teacher usability study with actual evaluation results.

The repository includes the migration and interface foundations for these changes. No participant findings or institutional verification integrations have been fabricated.
