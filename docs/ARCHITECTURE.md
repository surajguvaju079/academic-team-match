# Current implementation note

The feature-completion release introduces modular routes/components, normalized collection tables, MySQL request-scoped transactions, verification, recovery, evidence, and additional lifecycle/history endpoints. The original design description below records the baseline; consult IMPLEMENTATION_STATUS.md and the API additions for current behavior. JSON representations remain for compatibility.

# Architecture and design

The application follows the proposal’s React / Express / relational-database architecture. It is a single deployable Node application after the Vite build, with separate development servers for the interface and API.

```mermaid
flowchart LR
  S[Student] --> UI[React interface]
  T[Teacher] --> UI
  A[Administrator] --> UI
  UI -->|Same-origin JSON and HttpOnly cookie| API[Express REST API]
  API --> AUTH[Authentication and role / ownership checks]
  API --> MATCH[Eligibility, matching and coverage]
  API --> FLOW[Team and guidance workflows]
  AUTH --> DB[(MySQL or SQLite)]
  FLOW --> DB
  API --> AUDIT[Audit events and notifications]
  AUDIT --> DB
```

## Data model

```mermaid
erDiagram
  USERS ||--o{ SESSIONS : authenticates
  USERS ||--o{ PROJECTS : teaches
  USERS ||--o{ TEAMS : leads
  PROJECTS ||--o{ TEAMS : hosts
  TEAMS ||--|{ MEMBERSHIPS : contains
  USERS ||--o| MEMBERSHIPS : joins
  TEAMS ||--o{ INVITATIONS : sends
  USERS ||--o{ INVITATIONS : receives
  TEAMS ||--o{ MILESTONES : tracks
  USERS ||--o{ GUIDANCE : participates
  GUIDANCE ||--o{ MESSAGES : contains
  GUIDANCE ||--o{ MEETINGS : proposes
  USERS ||--o{ NOTIFICATIONS : receives
  USERS ||--o{ AUDIT : performs
```

Users, sessions, projects, teams, memberships, invitations, guidance, messages, meetings, milestones, notifications, and audit records are separate tables with foreign keys. One student can have one active membership, enforced by a unique database constraint. UUIDs identify records; ISO 8601 UTC strings represent timestamps.

Profile collections (skills and evidence references, completed courses, interests, roles, availability) and project requirement collections are JSON documents stored in text columns. This is an explicit simplification from the proposal’s fully normalized course/skill/evidence catalogue. Independent course enrollment records, skill taxonomy moderation, uploaded evidence, and formal institutional verification would require additional normalized tables and workflows.

The migration runner creates the initial tables idempotently and records schema version 1 in `schema_migrations`. The exported MySQL migration is a readable reference for database tools. Future schema changes should be added as new migrations rather than editing the version-1 schema of an existing installation.

## Sequence: project to approved team

```mermaid
sequenceDiagram
  actor Student
  participant UI as React
  participant API as Express
  participant DB as Relational database
  actor Candidate
  actor Teacher
  Student->>UI: Explore projects
  UI->>API: GET /api/projects
  API->>DB: Read profile and requirements
  API-->>UI: Eligibility, score components, explanations
  Student->>API: Create team and invite candidates
  API->>DB: Store team, membership, invitations, notification
  Candidate->>API: Accept invitation
  API->>DB: Transaction: recheck eligibility and capacity, add membership
  Student->>API: Submit team
  API->>DB: Validate size and eligibility; lock pending invitations
  Teacher->>API: Review team and approve
  API->>DB: Transaction: approve, create milestones, notify members, audit
  API-->>Student: Approved team and milestone check-ins
```

## State transitions and consistency

| Entity | Permitted transitions | Who decides |
| --- | --- | --- |
| Team | forming → submitted → approved | Leader submits, supervising teacher approves |
| Team needing changes | submitted → forming | Supervising teacher, with required feedback |
| Invitation | pending → accepted / rejected | Recipient |
| Invitation | pending → withdrawn | Sender; automatically on submission or acceptance of another team |
| Guidance | pending → accepted / rejected | Target teacher |
| Meeting | pending → accepted / rejected | Other participant |
| Milestone | pending / in_progress / completed | Approved team members and supervising teacher |
| Account | active / pending / suspended | Administrator |

Every API operation is queued on a single database connection. Multi-record mutations run inside transactions. Accepting an invitation checks the current team status, member count, candidate eligibility, and existing membership before insertion. Concurrent final-slot acceptance therefore admits only one candidate. This deliberately favors correctness and a small FYP workload over throughput; a horizontally scaled service would need database row locking and a connection-aware unit-of-work design.

Membership locks during review and after approval. A non-leader may leave a forming team; leadership transfer and team dissolution are not implemented. Requirements lock once teams exist so that previously accepted prerequisites cannot silently change.

## Matching rules

Prerequisite courses and active account status are hard constraints. Team capacity is checked before inviting and again when accepting. Skills are advisory rather than hard eligibility constraints, allowing students to build complementary teams.

Project fit is the sum of normalized components with default weights:

| Component | Weight | Calculation |
| --- | --- | --- |
| Skills | 40% | Mean capped proficiency / required level |
| Academics | 15% | Fraction of prerequisite courses completed |
| Interests | 20% | Project category appears in declared interests |
| Availability | 15% | Fraction of suggested project slots shared |
| Roles | 10% | Fraction of required roles the student prefers |

`score = round(sum(componentPercent × weight))`. Weights are an exported configuration object in `backend/matching.js`, not an administrator interface. Unknown inputs earn zero points and are labeled unknown. We do not redistribute their weights. Requirements without any course, role, or time criteria are also unknown/zero for that component, so a fit percentage is not a guarantee or universal measure across differently specified projects.

Threshold skill coverage counts requirements where at least one member meets the minimum proficiency. Proficiency-weighted coverage averages `min(bestMemberLevel / requiredLevel, 1)`. These are different measures and are shown separately.

Complementarity = `round(0.7 × increaseInWeightedSkillCoverage + 20 × newlyCoveredRoles / requiredRoles + (sharedTeamTime ? 10 : 0))`. Candidates are sorted by this incremental score, rather than their individual project fit. Missing skills and roles generate invitation/guidance suggestions. No shared recurring availability generates a scheduling prompt. The system never automatically assigns a student.

## Security and privacy

- Passwords use a random salt and scrypt; comparisons are timing-safe. No password hashes enter API responses.
- Session tokens are random; only SHA-256 token hashes are stored. Cookies are HttpOnly and SameSite=Strict, with Secure configurable for HTTPS. Sessions expire after seven days.
- JSON input is bounded and validated server-side. SQL uses bound parameters. React escapes displayed text; messages do not render HTML.
- Writes check the Origin against the request Host. Vite preserves Host so browser development requests meet this check.
- Every protected resource checks role, ownership, membership, or conversation participation. Candidate and teacher discovery omit email addresses.
- Team members may see other members’ contact details. Accepted guidance participants can see each other’s email. Administrators can review account email for account management.
- Important project, team, milestone, and moderation changes create append-only API audit records. No audit editing route is exposed.
- Account moderation revokes sessions. A user cannot moderate their own administrator account. Role changes are blocked while team/project/guidance dependencies exist.

The system has no email delivery, password recovery, attachment handling, WebSockets, or background jobs. Notifications and conversations refresh after actions and on navigation/reload; they are not real-time pushes. Recurring availability uses institution-local slot names; concrete meeting timestamps are stored in UTC and shown in each participant’s browser timezone.
