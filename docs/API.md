# API reference

All routes below are prefixed by `/api`. Request and response bodies are JSON. Authenticate with `POST /auth/login`, then send the returned `tm_session` cookie. Browser clients automatically handle this cookie for same-origin requests. Errors have `{ "error": "Human-readable message" }` with an appropriate 400, 401, 403, 404, 409, 413, or 429 status.

## Accounts and discovery

| Method | Endpoint | Access | Body / result |
| --- | --- | --- | --- |
| GET | `/health` | Public | Server status and database dialect |
| POST | `/auth/register` | Public, rate limited | `{name,email,password}`; always creates student role, returns `{user}` and session cookie |
| POST | `/auth/login` | Public, rate limited | `{email,password}`; returns `{user}` and session cookie |
| GET | `/auth/me` | Signed in | `{user}` including own email/profile |
| POST | `/auth/logout` | Signed in | `{}`; revokes current session and clears cookie |
| PUT | `/profile` | Signed in | Full profile object; returns updated `{user}` |
| GET | `/projects` | Signed in | Projects with requirements, teacher name, eligibility, fit components, weights, coverage, and explanations |
| POST | `/projects` | Teacher | Project object; creates open project |
| PUT | `/projects/:id` | Owning teacher | Project object including status; blocked after team formation |
| GET | `/teachers` | Signed in | Active public teacher profiles, shared topics and availability; no email |

Profile body:

```json
{
  "headline": "Computer Science · Year 3",
  "bio": "Interested in accessible education.",
  "skills": [{ "name": "React", "level": 3, "evidence": "Coursework portfolio" }],
  "courses": ["Web Development"],
  "interests": ["Education"],
  "roles": ["Frontend developer"],
  "availability": ["Mon afternoon", "Wed afternoon"],
  "expertise": [],
  "goals": "Ship a full-stack product."
}
```

Project body:

```json
{
  "title": "Learning without limits",
  "description": "An accessible peer learning platform.",
  "category": "Education",
  "status": "open",
  "requirements": {
    "skills": [{ "name": "React", "level": 3 }],
    "courses": ["Web Development"],
    "roles": ["Frontend developer", "Researcher"],
    "availability": ["Mon afternoon"],
    "minSize": 2,
    "maxSize": 4,
    "hours": 6,
    "duration": "12 weeks",
    "milestones": ["Research", "Prototype", "Evaluation"]
  }
}
```

## Teams

| Method | Endpoint | Access | Body / behavior |
| --- | --- | --- | --- |
| GET | `/teams` | Signed in | Student’s team, supervising teacher’s teams, or all teams for admin; members, coverage, invitations, milestones |
| POST | `/teams` | Eligible student without team | `{projectId,name}` |
| GET | `/teams/:id/candidates` | Leader of forming team | Public candidate profiles, eligibility, complementarity and reasons |
| POST | `/teams/:id/invitations` | Leader of forming team | `{userId}`; checks prerequisites, capacity, duplicate pending invite and membership |
| GET | `/invitations` | Signed in | Invitations addressed to current user |
| POST | `/invitations/:id/respond` | Student recipient | `{action:"accepted"}` or `{action:"rejected"}` |
| POST | `/invitations/:id/withdraw` | Student sender | `{}`; pending invitations only |
| POST | `/teams/:id/leave` | Non-leader student member | `{}`; forming teams only |
| POST | `/teams/:id/submit` | Leader | `{}`; validates all prerequisites and team size |
| POST | `/teams/:id/review` | Supervising teacher | `{decision:"approved",feedback:"..."}` or `changes_requested` with nonempty feedback |
| PUT | `/milestones/:id` | Approved team member or supervisor | `{status:"in_progress",note:"..."}`; statuses: pending / in_progress / completed |

## Guidance, communication, and moderation

| Method | Endpoint | Access | Body / behavior |
| --- | --- | --- | --- |
| GET | `/guidance` | Signed in | Current user’s guidance requests with messages, meetings, accepted contact |
| POST | `/guidance` | Student | `{teacherId,topic,body}` |
| POST | `/guidance/:id/respond` | Target teacher | `{action:"accepted"}` or `rejected` |
| POST | `/guidance/:id/messages` | Accepted participant | `{body}` |
| POST | `/guidance/:id/meetings` | Accepted participant | `{startsAt:"2027-01-15T10:00:00.000Z",duration:30}`; future time within one year, 15–120 minutes |
| POST | `/meetings/:id/respond` | Other accepted participant | `{action:"accepted"}` or `rejected`; unexpired pending proposals only |
| GET | `/notifications` | Signed in | Latest 100 own notifications |
| POST | `/notifications/read` | Signed in | `{}`; marks own notifications as read |
| GET | `/admin/users` | Admin | Users including email, never password hashes |
| PUT | `/admin/users/:id` | Admin | `{role:"student",status:"suspended"}`; revokes target sessions, audits action |
| GET | `/admin/audit` | Admin | Latest 200 audit events with actor names |

Write requests must send a JSON object, including `{}` for bodyless actions. Registration requires at least ten password characters. Authentication allows 30 attempts per IP per 15 minutes; rate limits are in-process and intended for the local project scope.

## Feature-completion additions

The original routes remain available. Additions include:

| Endpoint | Behavior |
| --- | --- |
| `POST /auth/forgot-password`, `/auth/reset-password`, `/auth/verify-email` | Non-enumerating recovery request, single-use reset, email ownership verification |
| `GET /account`; `POST /account/password`, `/account/verify`, `/account/academic-review` | Own security state, sessions, files, password change and review requests |
| `DELETE /account/sessions/:id` | Revoke an owned session |
| `GET /account/mail` | Admin-only development mail viewer; disabled for SMTP/production |
| `GET/POST /catalogue` | Shared vocabulary; writes require administrator |
| `GET /verification`; `PUT /verification/:id`; `GET /verification/:id/files` | Teacher/admin academic review and evidence listing |
| `POST /evidence`; `GET /evidence/:id` | Private signature-validated PDF/PNG/JPEG upload and authorized attachment download |
| `GET/POST /matching/settings` | Current matching configuration and administrator-created versions |
| `POST /projects/:id/evaluate`; `GET /evaluations` | Student-owned immutable fit snapshots and history |
| `POST /projects/:id/state`, `/projects/:id/duplicate` | Owner-managed lifecycle and draft copy |
| `POST /teams/:id/requests`; `POST /team-requests/:id/respond` | Leadership transfer, dissolution and member-removal decisions |
| `GET /teams/:id/history`; `GET/PUT /teams/:id/roles` | Approval/change history and member responsibilities |
| `PUT /milestones/:id/schedule`; `GET /milestones/:id/history` | Teacher deadline editing and recorded check-in history |
| `POST /guidance/:id/close`; `PUT /meetings/:id`; `GET /meetings/:id/calendar` | Guidance closure, meeting cancellation/rescheduling and accepted-event ICS download |
| `POST /reports`; `GET /admin/reports`; `PUT /admin/reports/:id` | Report submission and audited administrator resolution |

Upload JSON: `{name,mime,content}` where `content` is base64. Maximum decoded file size is 10 MB. Email/reset requests require `{email}` and `{token,password}` respectively. Meeting cancellation uses `{action:"cancel"}`; rescheduling uses `{startsAt}` and requires the other participant to respond again. Team requests use `{kind,targetId,reason}`; kinds are `transfer`, `dissolve`, and `remove_member`. Matching weights use the original five keys and must total 1.

Project discovery accepts `q`, `category`, `page`, and `limit` (maximum 100). Team and guidance lists accept `page` and `limit` and expose pagination headers. Saved explanations retain their matching-configuration version even after settings change. New notifications carry a workspace `destination`.
