# Employee portal redesign: plan (step 1, audit)

Status: **waiting for approval. No web code has been changed.**
Source: static read of the code. Nothing was run, so runtime behaviour, server permissions and responsive layout are unverified.

## 1. Stack
Next.js 16 App Router (JSX) with Express and Socket.IO in a custom `server.js`, MongoDB (mongoose). Plain global CSS plus inline styles (no Tailwind), lucide-react, recharts. State and most API calls live in `src/context/AppContext.jsx`. Checks: `npm run lint`, `npm run build`.

## 2. Decisions needed before coding

| # | Question | My recommendation |
|---|---|---|
| 1 | Shell, shared components, `styles/index.css` and the views are **shared with admin and manager**. Restyle those roles too? | No. Scope the new look to the employee branch under one wrapper class. |
| 2 | Where do I test? Work Reports autosaves a real draft every 30 s. I will not open `.env` to find which database a local run uses. | You give a local or staging database. Without it: lint and build only, no live screenshots. |
| 3 | `login-redesign` holds uncommitted mobile work. | A separate git worktree and branch `web-redesign` from `main`. Your files stay untouched. |
| 4 | Spec asks for things the employee Attendance page does not have: punch button, month calendar, correction cancel/resubmit. | Add all three, reusing the existing punch modal, loaded records and correction handlers. No API change. |
| 5 | Spec asks for new UI-only controls: "Show amounts", identity reveal, `.env` warning banner. | Add them. They need no backend. Note: hiding is visual only; the data still reaches the browser. |
| 6 | Company branding and user accent colour override CSS variables at runtime. | The employee wrapper uses the fixed design colours. |
| 7 | Theme default is dark today; mockups are light. | Keep the toggle and saved choice; build dark equivalents. |

## 3. Design tokens (from `design/screens`)
Font Instrument Sans. Page `#E4E5E8`, card `#FFFFFF`, ink `#17181D`, muted `#55565E`, subtle `#ECEDF0`, blue `#1D42F5`, hero `#3457FF → #1530C9`, dark card `#2A2F4A → #14151B`, yellow `#FBD94F`, sky `#BBDBFC`, green `#52D698`, pink `#FFD9D9`, red `#C92A2A`.
Radius: sidebar 28, card 24, field 14, buttons and tabs round. Sidebar 240. Page padding and column gap 18, 12-column grid gap 14. Card padding 22 (stat tile 18/20). Button 44, field 46. H1 36 / -0.03em, stat number 36/700. Card shadow `0 8px 20px rgba(23,24,29,.07)`.

## 4. Order of work
Tokens → shared components (AppShell, Sidebar, Topbar, Card, StatTile, Button, Pill, SegmentedTabs, Table, Field, Modal, Toast, EmptyState, ErrorState, Skeleton, chart wrappers; extend `components/common` where one exists) → shell → Dashboard → Attendance → Leave → Tasks → Projects → Work Reports → Documents → Profile → Login. After each page: lint, build, compare at 1440 (also 1024, 768, 390), tick the checklist, commit.

No page has a real error state or retry today, and most "skeletons" are a 50 ms timer. Both get added with each page.

## 5. Pages
API paths are under `/api/v1` unless shown in full. Shared load after login: `/employees /roles /branches /departments /teams /settings /projects /attendance /leaves /leaves/policies /holidays /notifications /documents /work-reports /attendance-corrections /activity-logs /payroll/all` plus socket sync.

### Shell (`components/AppShell, Sidebar, Topbar, CommandPalette, GlobalSearch`)
API: `POST /auth/logout`, `GET /api/events/upcoming`, `GET/PUT/DELETE /notifications…`, sockets `notification:new`, `event:sync`, `force_logout`.
- [ ] Sidebar: logo/company, employee menu (Dashboard, Attendance, Leave, My Tasks, My Projects, Work Reports, Documents), active state
- [ ] Disabled items stay disabled: Announcements, Notifications, Chat, KPI, Payroll, Meetings & Calendar
- [ ] Collapse, hover-expand, dense setting, mobile drawer
- [ ] Quick actions (6), profile link, logout (add confirm)
- [ ] Top bar: toggle, breadcrumb, search (Ctrl+K), theme, bell + unread badge, notification panel and drawer (tabs, mark read, delete with confirm, infinite scroll), meetings popover, profile menu
- [ ] Toasts, confirm dialog, skeleton, error boundary, emergency banner, welcome modal

### Dashboard (`views/EmployeeDashboard.jsx`, `components/employeeDashboard/*`)
API: `/payroll/all`, `/attendance/payroll-summary`, `/api/events`, `POST|PUT /attendance`, `POST /leaves`.
- [ ] Greeting card, 5 stat tiles linking to pages
- [ ] Attendance card with live hours and punch modal (mode, notes)
- [ ] Leave balance table and Apply Leave modal
- [ ] Today's tasks (5 counters, priority, top 5); active projects
- [ ] Performance summary + download; work report status
- [ ] Payroll block with "Show amounts"
- [ ] Productivity analytics + 3 charts + download; today's schedule; company updates (4 tabs)
- [ ] Floating quick button, mobile bottom bar, footer stats, Ctrl+K search

### Attendance (`views/Attendance.jsx`, employee branch)
API: `GET /attendance`, `/attendance/today`, `/attendance/summary`, `POST|PUT /attendance-corrections…`.
- [ ] Refresh, CSV download, Today / 7 Days / Month / Custom
- [ ] 5 stats, today card with live clock and shift progress
- [ ] Punch in/out (decision 4), month calendar (decision 4)
- [ ] 3 charts, day log with "Request Correction", activity timeline
- [ ] Correction history, form modal, detail modal, cancel/resubmit (decision 4)
- `/attendance/webportal` is an admin tool: not restyled.

### Leave (`views/LeaveManagement.jsx`, employee branch, `components/leave/*`)
API: `GET /leaves`, `/leaves/policies`, `/holidays`, `POST /leaves`, `PUT /leaves/:id`.
- [ ] Refresh, apply/edit panel (type, dates, working days, reason, balance, overlap and date checks)
- [ ] 4 stats, balance cards, Pending/Approved/Rejected/All, request cards with edit and cancel
- [ ] Usage chart, holidays

### Tasks (`views/TaskMonitoring.jsx`)
API: `PUT /projects/:id`, `PUT /tasks/:id`, `POST /documents`, `POST /notifications`.
- [ ] 5 clickable stats + completion rate; search, status, priority, project, date filters, clear
- [ ] 4-column board; drawer: accept, reject (reason), start work, attachments, timeline, comments
- [ ] Export modal (CSV / XLS / PDF), footer

### Projects (`views/projects/index.jsx`, `components/projects/*`)
API: read only (`GET /projects`).
- [ ] 5 clickable stats and filter chip; status donut, department bars, monthly chart
- [ ] Search and filters, sortable table, pagination
- [ ] Activity feed, Timeline / Calendar, detail panel (Overview, Team & Tasks, Documents)

### Work Reports (`views/WorkReports.jsx`, employee branch)
API: `GET|POST /work-reports`, `PUT /work-reports/:id`, `GET /work-reports/check`.
- [ ] Submit/edit form with date rules, 30 s autosave, locked state
- [ ] List with search, status filter, pagination, View, Edit
- [ ] Detail drawer, edit modal, export modal

### Documents (`views/Documents.jsx`, `views/documents/*`; same view for every role, see decision 1)
API: `GET|POST /documents`, `DELETE /documents/:id`, `PATCH …/download|restore|archive`, `POST …/move`, `GET /documents/folders|analytics|reports|:id/file`.
- [ ] Overview (4 stats, 2 charts, activity, popular), `.env` banner
- [ ] Project and General tabs: folders, breadcrumbs, search, filters, grid/list, preview, download, archive, delete
- [ ] Recycle Bin with bulk actions; detail drawer (edit, move, versions); upload, preview, export modals

### Profile (`views/MyProfile.jsx`)
API: `POST /chat/imagekit/upload`, `PATCH /employees/:id/avatar`, external `api.qrserver.com` for the QR.
- [ ] Hero card, photo change, QR view and download, data download (JSON/PDF/Word)
- [ ] Completeness, work and shift card, professional details
- [ ] Personal and Contact tabs, identities masked with reveal, emergency contacts, addresses, footer
- Profile has no edit form today; none is added.

### Login (`views/Login.jsx`)
API: `POST /auth/login`. Restyle only: banner, errors, show password, spinner, role redirect.

## 6. Found during the audit (not fixed: the task is UI only)
Please decide separately. The first four are security or data problems.
1. Anyone who can read a document can archive, restore or move it (no ownership check).
2. PDF exports (Work Reports, Tasks, Profile) write unescaped text into a same-origin window (stored XSS).
3. `.env` files are stored in the document vault. Remove them and rotate the keys.
4. Command palette shows admin pages to employees, and its Logout leaves the token in localStorage. `/attendance/webportal` looks reachable by URL.
5. Leave apply, edit and cancel show success even if the server rejects.
6. Documents: export likely returns 401, Recycle Bin is always empty, "Edit Metadata" save does nothing, filters ignored outside the bin.
7. Projects treats "today" as 2026-06-01; its chart and Gantt are fixed to Jan–Jun 2026.
8. Work report form has no task checklist, so productivity is always 0.

## 7. Controls with no real backend today (kept as they are)
Dashboard "Download Summary" and "Download Report" (toast only), trend and quality fallback values, "Last updated: Just now"; emergency "SMS Blast"; "Last Synced / System Operation / Synced to Cloud / Backup Status" footers; work report attachment download; document storage bar (fixed 38%); profile extension "1025" and status badges. Recommendation: keep the position but remove fabricated text where it states something false; tell me if you prefer it unchanged.
