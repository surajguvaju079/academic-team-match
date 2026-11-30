# Current verification status

The expanded implementation passes 17 SQLite unit/API scenarios and includes five repeatable Playwright scenarios covering role-aware screens, browser history/reload, mobile fit, and non-enumerating recovery. A MySQL CI job is included; the local MySQL container download timed out, so live MySQL verification is pending. SMTP delivery and a consented participant study require external configuration/participants. See IMPLEMENTATION_STATUS.md for the precise completed and remaining scope.

The baseline evaluation record follows; its limitations describe the initial release and are superseded where the implementation-status document records completed additions.

# Evaluation and test evidence

The proposal calls for unit, integration, functional, security, scenario, and usability evaluation. This implementation includes automated unit/API scenarios and browser checks. It does **not** claim a completed institutional usability study or measured improvement in real team performance.

## Automated scenarios

Run `npm test`. Tests use an isolated, in-memory SQLite database and temporary HTTP server per scenario, never the local demonstration database.

| Scenario | Evidence / expected result |
| --- | --- |
| Hard academic prerequisites | Missing required courses make a project ineligible even if other components are strong |
| Inactive account | Eligibility fails for suspended accounts |
| Cold start | Empty profile has zero points and five unknown fit components |
| Transparent weighting | Known synthetic profile produces the expected 75% weighted fit |
| Weak skills | Level 2 against level 3 gives partial proficiency coverage but fails threshold coverage |
| Complementary candidates | Backend candidate adds Node.js and backend role; ranks above a duplicate designer |
| Common schedule | One member with incompatible slots removes team-wide common availability |
| Authentication and input | Wrong password, anonymous reads, invalid JSON shapes, invalid skill entries, cross-origin writes, and unauthorized admin/project writes fail |
| Role escalation | Public registration ignores an attempted administrator role |
| Contact privacy | Mentor discovery and candidates omit email; pending guidance hides contact |
| Team journey | Create → invite → accept → submit → changes requested → resubmit → approve → update milestone |
| Duplicate and stale actions | Duplicate invites and repeated acceptance/review fail; milestone templates are created once |
| Capacity race | Two simultaneous accepts compete for one slot; exactly one succeeds and team count remains two |
| Guidance consent | Messaging is denied before acceptance and to outsiders; accepted participants can exchange messages |
| Meeting consent | Proposer cannot accept own meeting; invited participant can |
| Moderation | Suspension revokes existing session; audit history records the change |

The source contains six matching unit tests and five broader HTTP integration tests. All 11 pass. Assertions within the integration scenarios cover multiple endpoint transitions. Passing these is evidence of the tested rules, not an exhaustive security certification.

## Synthetic recommendation example

Tanisha’s initial profile has React, UI/UX Design, and JavaScript. “Learning without limits” additionally needs Node.js, MySQL, and Research. Aarav supplies Node.js/MySQL; Priya supplies Research. Together they cover every required skill at the specified minimum level and share Monday afternoon availability. The health project requires Machine Learning coursework, which Tanisha has not listed, so it remains academically ineligible.

This scenario checks whether the system explains complementarity and eligibility correctly. It cannot demonstrate causal improvements in grades, fairness, retention, workload balance, or satisfaction.

## Browser and manual evaluation checklist

Browser verification used the installed Chromium browser against both the Vite development proxy and the built application served by Express. The student → invitation acceptance by two other students → teacher approval journey succeeded through the interface and created four milestones. A separate browser journey verified guidance acceptance, a teacher message visible to the student, and a student meeting proposal. The production build served by Express successfully saved a completed milestone check-in with no browser errors. All six student workspace pages were checked at 390px width without document overflow; the overview was also checked at 768px and 1440px. Screenshots are saved in `docs/screenshots/`.

- Open the sign-in page and use the student, teacher, and administrator demo shortcuts.
- Explore projects; filter category, search, eligible-only, and sorting; inspect an eligible and ineligible fit breakdown.
- Build a team and check candidate explanations. Accept an invitation as a different student, then review as the supervising teacher.
- Edit a profile, including skill levels and evidence; confirm recommendations update after saving.
- Create/edit a teacher-owned project. Attempt to edit it after team formation and confirm the lock message.
- Request guidance, accept as teacher, exchange a message, propose a future meeting, and respond as the other person.
- Mark notifications read and inspect audit entries after administrative changes.
- At desktop and mobile widths, check horizontal overflow, readable content, navigation, forms, and dialog controls. Check Escape, focus trapping, and keyboard focus return.

For a formal usability study, recruit consenting students and teachers, set tasks before testing, record completion/time/errors, ask participants to explain recommendation reasons, and report sample size, selection bias, negative feedback, and limitations. Do not replace this with invented participant results.

## Scope and limitations

- The MySQL adapter and SQL schema are provided, but no live MySQL service was available for integration testing. SQLite is the verified local runtime.
- Course records are declared completed-course names rather than institution-verified enrollments. Skills and evidence are self-reported; the UI labels this clearly.
- Profiles and project requirements use JSON collections rather than normalized skill/course/evidence catalogues. The remaining workflow entities use relational tables and foreign keys.
- Fit weights are configurable in code, not learned or exposed through an administrator control panel. Weights have not been calibrated with outcomes or audited for demographic fairness.
- Team complementarity uses maximum skill proficiency per requirement and ignores skill distribution, interpersonal preferences, workload assignment, confidence in evidence, and long-term outcomes.
- Single active team per student; no leadership transfer or team dissolution flow. Administrators can moderate accounts, but cannot override team composition through the UI.
- Teacher registration is controlled by administrator promotion. Student registration is immediately active; formal academic verification is not connected to institutional systems.
- No password recovery, email verification, SSO, file attachments, external calendar/video integration, real-time chat transport, push delivery, or external notifications.
- Milestone dates are initially spaced at 14-day intervals after approval; teachers cannot edit these due dates in this version.
- Shared availability is institution-local. Concrete meeting proposals use UTC timestamps displayed in browser local time. No automatic conflict checking or calendar booking is claimed.
- Guidance messaging is one-to-one after consent. There is no separate group-chat feature for teams.
- API requests serialize through one connection, suitable for a small demonstration and correctness checks. High-volume deployment needs a connection-aware transaction design and database-level locking.
- UI review does not constitute a complete WCAG audit. Formal accessibility testing and real-user research remain future work.

## Traceability to proposal releases

| Proposed release | Implemented |
| --- | --- |
| Release 1 | Authentication, roles, student/teacher profiles, skills/evidence references, completed courses, project management |
| Release 2 | Hard eligibility, weighted fit, complementarity, coverage/gaps, invitation lifecycle, teacher review |
| Release 3 | Mentor discovery, guidance requests, notifications, consent-based one-to-one messages |
| Release 4 | Meeting proposal/response, approved-team milestone check-ins, synthetic evaluation and technical documentation |

The application and documentation are the technical artefact. The proposal’s final academic report, ethics approvals, and participant study require the student’s own institution-specific work and evidence.
