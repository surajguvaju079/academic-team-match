# School REST API

All paths below are prefixed by `/api/school`. The existing session cookie (`tm_session`) authenticates requests. Write requests send JSON objects. Errors return an HTTP error status and a human-readable `error` message. Student/guardian reads are checked on the server, not only hidden in the interface.

| Method | Path | Permissions and behavior |
| --- | --- | --- |
| GET | `/state?studentId=…` | Role-scoped school snapshot. Guardian selection must be one of that guardian’s linked children. Non-admins do not receive account-directory email lists. |
| POST | `/users` | Admin creates an account with `{name,email,password,role}`. Roles: admin, teacher, student, guardian. Password minimum 10 characters. |
| PUT | `/users/:id/status` | Admin sets `{status:"active"|"suspended"}`; target sessions are revoked. Self-suspension is blocked. |
| POST | `/classes` | Admin: `{name,section,academicYear,room}`; class name/section/year combination is unique. |
| POST | `/subjects` | Admin: `{classId,teacherId,name,code}`; the teacher must be active; code is unique within the class. |
| POST | `/enrolments` | Admin: `{classId,studentId,rollNumber}`; duplicate students and roll numbers within the class are rejected. |
| POST | `/guardian-links` | Admin: `{guardianId,studentId,relationship}`; no duplicate link. |
| DELETE | `/guardian-links` | Admin: `{guardianId,studentId}`; revokes access to that child’s records. |
| POST | `/schedule` | Admin/assigned teacher: `{subjectId,weekday,startTime,endTime,room,meetingUrl}`. Weekday is 1–7 (Monday–Sunday); times are HH:mm. HTTP/HTTPS URLs only. |
| DELETE | `/schedule/:id` | Admin/assigned teacher removes a recurring lesson. |
| PUT | `/attendance` | Admin/assigned teacher: `{subjectId,date,records:[{studentId,status,note}]}`. Validates all records before writing; no future dates or duplicate student entries. Replaces existing entries for the subject/date. |
| POST | `/assignments` | Admin/assigned teacher: `{subjectId,title,instructions,dueAt,maxScore,status}`; status draft/published; maximum score 1–1000. |
| PUT | `/assignments/:id/status` | Admin/assigned teacher: `{status:"published"|"closed"}`; supports publishing a draft or closing/reopening submissions. |
| PUT | `/assignments/:id/submission` | Enrolled student only: `{body,link,fileId}`. At least one is required; a selected file must belong to that student/assignment. Reviewed submissions are locked. |
| PUT | `/submissions/:id/review` | Admin/assigned teacher: `{score,feedback}`; score must fall within assignment maximum. Notifies the student and linked guardians. |
| POST | `/feedback` | Admin/assigned teacher: `{subjectId,studentId,category,body}`; category achievement/improvement/general. Student must be enrolled in the subject’s class. |
| POST | `/exams` | Admin: `{classId,title,maxScore,passScore}`; creates a draft assessment. |
| PUT | `/marks` | Admin/assigned teacher: `{examId,subjectId,records:[{studentId,score,status,remark}]}`; status graded/absent. Published assessments are locked. |
| PUT | `/exams/:id/status` | Admin: `{status:"published"|"draft"}`. Publication requires a complete class/subject/student matrix. Draft reopens an assessment and hides it from non-staff. |
| GET | `/reports/:examId/:studentId` | Authorized student, linked guardian, teacher of the assessed class, or admin. Unpublished results are staff-only. Returns subjects, total, maximum, percent, overall grade and pass/result state. |
| POST | `/files` | Admin/assigned teacher or enrolled student: `{assignmentId,name,mime,content}`; content is base64. PDF/PNG/JPEG only, max decoded size 10 MB. Guardians cannot upload. |
| GET | `/files/:id` | Permission-checked attachment download. Peer files remain private. Guardians can download a child’s submitted attachment, not an unsubmitted private upload. |
| GET | `/audit` | Admin-only school audit history, latest 100 events. |

## Attendance example

```json
{
  "subjectId": "subject-math",
  "date": "2026-12-08",
  "records": [
    { "studentId": "school-student", "status": "present", "note": "" },
    { "studentId": "school-student2", "status": "late", "note": "Arrived after assembly." }
  ]
}
```

## Marks example

```json
{
  "examId": "assessment-id",
  "subjectId": "subject-math",
  "records": [
    { "studentId": "school-student", "status": "graded", "score": 90, "remark": "Clear working" },
    { "studentId": "school-student2", "status": "absent", "score": null, "remark": "" }
  ]
}
```

The school snapshot returns only authorized classes, subjects, roster entries, attendance, assignments, submissions, feedback, exams, marks, files and school notifications. It supports the small-school/FYP dataset; large-school deployments should add database-level paged queries rather than expanding the snapshot indefinitely. The API does not expose password hashes or private file paths in the snapshot.
