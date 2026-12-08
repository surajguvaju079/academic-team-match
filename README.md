# Classora — School & Class Management

A responsive school management application based on the supervisor’s handwritten requirements: **Admin, Teacher, Student, and Guardian** workspaces, attendance, homework/classwork, feedback, marksheets, report cards, weekly routines, and optional live-classroom links.

Classora is the current interface. The earlier Academic TeamMatch modules and database records remain preserved; the school schema is an additive migration, not a database replacement. [Previous project documentation](docs/school/TEAMMATCH_ARCHIVE.md) is retained for reference.

## Start the application

Requires Node.js **22.13+** and npm. Node 24 works with the configured CI checks.

```sh
npm install
npm run dev
```

Open **http://localhost:5173**. The Express API runs on `127.0.0.1:3001`. A persistent SQLite database at `data/teammatch.sqlite` lets the project run without a separate database server. Schema setup and fictional demonstration records are created automatically on the first run.

```sh
npm test
npm run build
npm start
```

For the built application, open **http://localhost:3001** after `npm run build` and `npm start`.

Optional configuration: copy `.env.example` to `.env`. Keep the default API port for Vite, or update the proxy target if you change it. The school timezone defaults to **Asia/Kathmandu**, configurable with `SCHOOL_TIMEZONE`. Actual assignment deadlines are stored as UTC timestamps and displayed in browser local time.

## Demo sign-in

The login page includes shortcuts for the four primary roles. All school demo accounts use password **`Classora2026!`**.

| Role | Person | Email |
| --- | --- | --- |
| Administrator | Alex Morgan | `admin@demo.classora.test` |
| Teacher — Mathematics | Maya Shrestha | `teacher@demo.classora.test` |
| Teacher — Science and English | Arjun Rai | `teacher2@demo.classora.test` |
| Student | Tanisha Thapa | `student@demo.classora.test` |
| Student | Aarav Sharma | `student2@demo.classora.test` |
| Student | Priya Patel | `student3@demo.classora.test` |
| Guardian — Tanisha’s linked parent | Sunita Thapa | `guardian@demo.classora.test` |
| Guardian — Aarav’s linked parent | Ramesh Sharma | `guardian2@demo.classora.test` |

All demonstration identities and results are fictional. Existing TeamMatch accounts still authenticate, but need school enrolments or teaching assignments to see class records. School accounts are provisioned by administrators; the school login does not offer public role selection or self-registration.

Previews: [Teacher desktop](docs/school/screenshots/teacher-desktop.png) · [Guardian phone view](docs/school/screenshots/guardian-mobile.png) · [Marksheet](docs/school/screenshots/marksheet-desktop.png) · [Synthetic demo PDF](docs/school/demo-marksheet.pdf).

## Role-specific functionality

| Role | Available workflows |
| --- | --- |
| Admin | Create/suspend accounts, create classes, assign subjects to teachers, enrol students with roll numbers, link/unlink guardians, create and publish/reopen assessments, manage school records and review audit history |
| Teacher | View assigned classes, take/correct attendance, publish homework, upload classroom files, review submissions and return scores/feedback, write student feedback, enter subject marks, manage weekly lessons and live-classroom links |
| Student | View own classes/routine/attendance, submit written work/links/files, read returned feedback and published report cards, print/save reports as PDF |
| Guardian | Read only linked children’s routine, attendance, classwork/submissions, feedback and published results; switch between linked children; no submission or academic-record editing permissions |

Assignments accept PDF, PNG and JPEG files up to **10 MB**. Files are stored outside public assets and downloaded through permission-checked routes. Late work is accepted and labelled. Reviewed submissions are locked against student edits.

Assessment results stay hidden from students and guardians until an administrator publishes them. Publication requires a recorded mark or explicit absence for every enrolled student and subject. Published marks are locked until an administrator reopens the assessment.

Live classrooms use teacher-provided HTTP/HTTPS meeting links. They open in a separate tab; this project does not host video calls.

## Demonstration workflow

1. Sign in as **Admin**. Open **School management** to inspect accounts, subject assignments, enrolments and guardian links. **My classes** provides class creation.
2. Sign in as **Teacher (Maya)**. Under **Attendance**, choose Mathematics and a date, review each row, and save. Under **Classwork**, create a published assignment.
3. Sign in as **Student (Tanisha)**. Open the assignment, write a response or upload a file, select an attachment if needed, and turn it in.
4. Return as **Maya**. Open the submission, enter a score and constructive feedback, then return the review.
5. Sign in as **Guardian (Sunita)**. Confirm Tanisha’s attendance, work, feedback and results are visible while Aarav’s records are not.
6. As **Admin**, create a new assessment for Grade 10 A. As **Maya** and **Arjun**, enter Mathematics and Science marks for both students. Use **Absent** explicitly where appropriate.
7. Return as **Admin** and publish the assessment. As Tanisha or Sunita, open **Results & marksheets**, choose the assessment, and use **Print / save PDF**.
8. Inspect **Class routine**. Teachers can add/remove lessons and optionally supply a meeting URL. Conflicting teacher or class time slots are rejected.

The included first-term assessment provides a ready-to-view example without entering marks first. For a clean demonstration, set a new `DB_FILE` path before starting; existing local demo data is deliberately retained.

## Tests and documentation

```sh
npm test
npx playwright install chromium
npm run test:e2e
```

- **24 unit/API scenarios** cover the retained core, school permissions, private files, attendance, guardian selection, assessment publication, and migration preservation.
- **7 browser scenarios** cover all four roles, teacher→student→guardian classwork, attendance corrections, assessment publication, recovery, and phone layouts.
- Playwright uses a separate `data/school-e2e.sqlite` database and local test server. Browser tests create uniquely named records so they can run repeatedly.
- GitHub Actions includes SQLite, browser and MySQL jobs. The MySQL test path creates isolated databases and requires a dedicated test account allowed to create/drop them.

See [implementation and requirement mapping](docs/school/IMPLEMENTATION.md), [API reference](docs/school/API.md), and [evaluation guide](docs/school/EVALUATION.md).

## MySQL, security and real installations

Set `DATABASE_URL` to an existing MySQL 8 database using the example in `.env.example`. Migration version 4 adds the school tables; SQL is also supplied in `backend/migrations/004_school.mysql.sql`. The current local verification uses SQLite; live MySQL verification remains pending after earlier Docker Hub download failures.

For a fresh non-demo installation, set `SEED_DEMO=false` before the first startup, configure a fresh database, and use `npm run create-admin` as described in `.env.example`. The administrator then creates school accounts and relationships. Turning off seeding does not remove existing demonstration accounts.

For actual email recovery, configure `APP_ORIGIN`, SMTP settings, and `MAIL_FROM`. Without SMTP in local non-production mode, administrators can inspect recovery messages under **My account → Development mail viewer**. Real email delivery is not asserted without an SMTP service.

Use HTTPS and secure cookies for an exposed installation. Back up both the database and upload directory. This FYP implementation does not include institutional SSO, malware scanning, video hosting, fees/payments, or admissions. Attendance percentage is present-or-late entries divided by all recorded entries; unrecorded lessons do not count as absences. Letter grades are the documented demonstration convention and should be approved by the institution before real use.
