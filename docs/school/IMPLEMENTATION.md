# Classora implementation and supervisor requirement mapping

## Agreed interpretation

The supplied handwritten note replaces the earlier project/team-matching brief with a school/class management system. The four school roles are Admin, Teacher, Student and Guardian. Classora is the working application name.

Guardian accounts have read-only academic access to explicitly linked children. Student accounts submit their own classwork. “Student feedback” is implemented as teacher-authored feedback about an individual student, visible to that student and their linked guardians. “Live classroom?” is implemented as an optional meeting link on a timetable lesson; video itself is hosted externally.

## Delivered stages

1. **School records:** additive version-4 migration, classes, subjects, teacher assignments, student enrolments and guardian links.
2. **Teacher workflows:** attendance and corrections, classwork publishing, classroom uploads, submission reviews, personal feedback, subject marks and weekly scheduling.
3. **Student and guardian access:** scoped dashboards, routine, attendance, classwork, returned feedback and published results, plus a child switcher for guardians with multiple linked children.
4. **Assessment/reporting:** administrator-created assessments, teacher marks entry, publication completeness checks, locked published results, reopening for correction, and printable report cards/marksheets.
5. **Verification and handoff:** API/regression tests, role-based browser journeys, phone layouts, schema export, demo documentation and screenshots.

## Requirement-to-feature mapping

| Supervisor note | Implemented screen / behavior |
| --- | --- |
| Admin → Teachers, Students, Guardians | School management → Accounts; admin creates accounts and suspends/restores access |
| Student/guardian connections | School management → Guardian links; server-enforced relationships and unlinking |
| Teacher attendance take + report view | Attendance → subject/date register and filterable report; printable report |
| Homework assign + feedback | Classwork → draft/publish/close/reopen; student response, link or file; teacher score and written review |
| Student feedback | Student feedback → achievement, improvement or general teacher feedback |
| Marks entry + report card + marksheet | Results & marksheets → subject entry; admin publishes/reopens; student-specific printable report |
| Class routine / schedule | Class routine → weekday, start/end, room, teacher; overlap validation |
| Student classwork/assignment view/submit | Published/closed classwork list and private individual submissions |
| Student/guardian attendance report | Own/linked-child attendance history and date/subject filters |
| Student feedback view | Own/linked-child teacher feedback, filterable by subject |
| Marksheet/results view | Published assessments only, calculated totals/grades/result and print/save-PDF |
| Live classroom? | Optional meeting URL on lessons, opened in a new tab |

## Architecture

```mermaid
flowchart LR
  Admin[Administrator] --> UI[React school workspaces]
  Teacher[Teacher] --> UI
  Student[Student] --> UI
  Guardian[Guardian] --> UI
  UI --> API[Express authenticated REST API]
  API --> Access[Role, subject, enrolment and guardian-link checks]
  Access --> DB[(SQLite or MySQL)]
  Access --> Files[Private assignment files]
  API --> History[Audit events and school notifications]
```

The frontend is separated into dashboard, classes/management, attendance, classwork, feedback, results, routine, account and shared UI components. The school API is separated into directory, teaching, assessment and file route modules. Existing authentication, password hashing, expiring server-side sessions, recovery, audit records and notifications are reused.

```mermaid
erDiagram
  USERS ||--o{ SCHOOL_SUBJECTS : teaches
  SCHOOL_CLASSES ||--o{ SCHOOL_SUBJECTS : contains
  SCHOOL_CLASSES ||--o{ SCHOOL_ENROLMENTS : enrols
  USERS ||--o{ SCHOOL_ENROLMENTS : attends
  USERS ||--o{ SCHOOL_GUARDIANS : links
  SCHOOL_SUBJECTS ||--o{ SCHOOL_SCHEDULE : schedules
  SCHOOL_SUBJECTS ||--o{ SCHOOL_ATTENDANCE : records
  SCHOOL_SUBJECTS ||--o{ SCHOOL_ASSIGNMENTS : assigns
  SCHOOL_ASSIGNMENTS ||--o{ SCHOOL_SUBMISSIONS : receives
  SCHOOL_ASSIGNMENTS ||--o{ SCHOOL_FILES : attaches
  SCHOOL_SUBJECTS ||--o{ SCHOOL_FEEDBACK : contextualizes
  SCHOOL_CLASSES ||--o{ SCHOOL_EXAMS : assesses
  SCHOOL_EXAMS ||--o{ SCHOOL_MARKS : contains
  SCHOOL_SUBJECTS ||--o{ SCHOOL_MARKS : grades
```

## Important decisions and limits

- Original TeamMatch code and data are retained. School tables are added, not substituted for existing tables. The original source can be reviewed in Git at pre-school commit `3bfa7f8` and in the retained modules. The default frontend now renders the school workspaces.
- Teachers write only their assigned subjects. Class reports require an actual teaching relationship to the assessed class. Students/guardians cannot bypass permissions by changing record IDs or query parameters.
- Guardians cannot upload classwork or submit assignments. Their own account-security controls remain available.
- Attendance statuses are present, absent, late and excused. Rate = (present + late) / all recorded entries. Unrecorded lessons are unknown, not automatically absent.
- Timetables are weekly and institution-local (default Asia/Kathmandu). Assignment deadlines are concrete UTC instants shown in the viewer’s browser timezone.
- Schedule entries reject class/teacher overlaps. Room double-booking across different classes is not independently checked. Live links do not guarantee a meeting provider admits a participant.
- Late work is accepted and labelled. A teacher can close submissions. Student edits stop once work is reviewed; reopening the assignment alone does not unlock an already reviewed submission.
- An administrator publishes assessment results only after every enrolled student/subject has a mark or explicit absence. Reopening hides results from students/guardians until republished.
- Grade labels use the displayed demonstration thresholds. Pass marks are configurable per assessment. Passing requires meeting the pass threshold in every subject; absent entries do not pass.
- Recovery SMTP delivery requires configuration. A local administrator-only mail viewer supports development without sending email.
- Files are signature-validated and size-limited but not scanned by an external malware service. Uploads are private HTTP attachments, not executable public assets.
- Account/class creation, enrolment, assignment and result workflows are included. Admissions, billing, automatic promotion between school years, integrated video hosting and institutional SSO are outside the note’s implemented scope.
- The local runtime is verified with SQLite. The MySQL adapter and version-4 schema export are supplied; a live MySQL run has not been verified in this environment.
