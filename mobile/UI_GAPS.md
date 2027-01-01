# UI gaps

## In the design, hidden because the API does not provide it
- Performance: Productivity, Project contribution and Work quality bars are not stored. Only `performanceScore.*` values above 0 show.
- Documents: the "secret config files" warning (no such flag).
- Alerts: "Meetings and events" card.

## Made-up values removed from the old app
- Attendance: breaks card, timeline, gate/geofencing text, "Day Shift (WFO)", seeded correction requests.
- QR pass: the old QR was a random pattern, not scannable. A QR shows only when the profile has `qrCodeUrl`. Fallback employee values removed.
- Leave: "Paid Leave 2" fallback, annual-cycle text, "Active" badge.
- Tasks/Projects: static checklist, "Admin User", estimate and time spent, fallback dates and sizes, guessed member roles, fake download.
- Salary: app-calculated HRA/PF/TDS lines and zero-value slips.
- Profile/Help: "Jaipur Office", packet loss, build numbers, support phone and email, "0 Active Issues".
- Login/splash: test-account quick login, language selector, tagline, fake progress.
- Chat: Attendance/Leave/Payslip attachments (sent invented records), cloud backup, fake storage sizes, "Report User" (sent nothing), shared-media quota.
- Home events: sample events shown when the request failed.

## Removed controls that did nothing
Project filter and card menu, deadline/timeline "View all", payroll filter and history, biometric-lock switch.

## Added beyond the design (existing features kept)
Events, attendance % and overtime on Home; leave balances, edit, withdraw, history; task search, filters, sort; project search and pages; slip history and PDF; notification filters and preferences; Aadhaar/PAN; all profile forms; QR pass, Chat, Settings, Help, logout under More.

## Now calls existing APIs the app did not use before
`/attendance-corrections`, `/work-reports`, `/documents`. Submitting or uploading creates real records.

## Not ported
- Daily report: draft auto-save, list search, filter, export.
- Document upload: "Selected employees" and "Custom users" visibility; 10 MB cap.
- Theme toggle in Home and Projects headers: theme is set under More > Settings.
- Chat and call screens: new colours, font and icons only; layout unchanged, no skeletons or entrance motion.

## Behaviour changes
- Punch is press-and-hold plus device lock. A phone with no screen lock cannot punch.
- Offline punch is blocked (it was queued and shown as success).
- Punch requests are no longer retried automatically.
- The quick-actions sheet and side drawer are replaced by the bottom nav and More.

## Backend issues noticed (not fixed)
- Punch sends fixed coordinates 28.6139, 77.2090.
- A second punch-in on the same day is treated as punch-out.
- **Check before release:** `backend/` requires `majorAccomplishments` on a work report; `src/server` does not. If the live host runs `backend/`, new daily reports fail with 400.
- Work reports can be read and edited by any signed-in user by id.
- An approved attendance correction can be cancelled; approval writes `--:--` over a punch that was not sent.
- `GET /payroll/all` may return other people's slips to admins and branch managers, so "current slip" could be someone else's.
- `GET /documents/:id/file` skips the token blacklist; ImageKit URLs are public.
- Password change checks the current password only in the app.
- Attendance percentage counts future weekdays; holidays are not excluded.
- Task status writes replace the whole project task list; a task with no project falls back to `PRJ-001`.
- "Overdue" counts tasks due today.
- Hidden-chat PIN falls back to `1234`.

## Changes asked for later
- Accent colours are softer than the values in `design/` and `CLAUDE.md` (see `src/shared/theme/tokens.ts`).
- "More" tab removed from the bottom bar; the same screen opens from the header avatar.
- Login redesigned to the new reference. No mobile/OTP tab: the backend has no send/verify OTP endpoints.
- The app points at `https://oms-yo-506c.vercel.app`; the old server is gone.
- Team-wise weekly off does not exist in the backend (team model, API and web admin would need it).
- Home: the Leave / Tasks / Projects / Absent tiles were removed on request. Leave and Work are in the bottom bar; Projects is in the profile screen (header avatar).
- Time: the Present / Absent / Late / Rate tiles are shown only on the History screen, removed from the Time tab on request.
- Leave: the Pending / Approved / Rejected count tiles were removed on request; the request tabs still filter the list.
