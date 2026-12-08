# School system verification and demonstration

## Automated checks

`npm test` runs the retained core plus school-specific unit/API scenarios against isolated databases. The SQLite suite passes **24 tests**. Seven school scenarios cover:

- Guardian/peer isolation, subject ownership and read-only guardian behavior.
- Administrative account creation, duplicate enrolments, guardian linking/unlinking and account suspension.
- Attendance validation, future dates, duplicate students, atomic corrections and audit records.
- Assignment drafts, publication notifications, file signatures, private peer uploads, submission, scoring, review locks and closed-work visibility.
- Draft assessment privacy, complete publication requirements, mark bounds, publication locks, reopening and calculated totals/grades.
- Student feedback privacy, timetable conflicts, invalid time ranges and unsafe URLs.
- Multiple linked children and a teacher’s report access when a student belongs to more than one class.

`npm run test:e2e` uses an isolated SQLite test database and the built application. The browser suite passes **7 scenarios**:

1. Student navigation/reload, published report access and guardian-only child views.
2. Teacher attendance correction visible to the linked guardian.
3. Teacher publishes → student submits → teacher reviews → guardian reads returned feedback.
4. Administrator creates a class and reviews guardian relationships.
5. Guardian screens fit a 390px-wide phone viewport, including tables, timetable and report card containers.
6. Password recovery gives a neutral response for an unknown address.
7. Administrator creates an assessment → two teachers enter marks → administrator publishes → guardian reads the calculated result.

The production build also passes. Live MySQL verification and actual SMTP delivery are not claimed; those require their configured services.

## Manual demonstration checklist

- Open the application, explain each role, and use the four demo shortcuts.
- Show that Sunita sees only Tanisha’s roster/records; show Ramesh’s account separately for Aarav.
- Correct a lesson’s attendance and verify the report under the guardian account.
- Create and publish homework, submit written work/link/file as student, then grade it as teacher.
- Write a student-specific improvement note and show it to the student/guardian.
- Inspect the class timetable and add a non-conflicting lesson; optionally use an actual meeting link supplied by the teacher.
- Create a draft assessment, enter subject marks, demonstrate an incomplete-publication rejection, complete the remaining entries, then publish.
- Open the published marksheet as student/guardian and print/save PDF. Demonstrate that reopening hides it again.
- Inspect school audit history and explain the recorded actors/actions.

## Limits of evaluation

This is functional verification using fictional data, not a completed study of real students, teachers or guardians. Do not claim institutional adoption, improved attendance, better grades, participant satisfaction or regulatory compliance based on the automated tests. A consented usability exercise, institutional grading approval, full accessibility review and deployment-specific security review remain external evaluation work.
