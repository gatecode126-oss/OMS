# UI redesign plan

## Stack
Expo 54 / React Native 0.81, Expo Router, TanStack Query, Zustand, axios (`src/shared/services/apiClient.ts`), socket.io, react-native-webrtc.
Auth: `POST /auth/login`, token in secure store, `x-tenant-id` header, refresh on 401. Native folders are generated (`expo prebuild`); there is no local release signing config, so the build is a **debug APK**.

## Screens

| Existing screen | Design file | Missing from design (kept, in the same visual language) or not provided by the app today |
|---|---|---|
| Home `(tabs)/index` | Main | Events list, drawer, theme toggle, QR pass entry, attendance %, overtime, status |
| Attendance `(tabs)/attendance` + `attendance-history` | Attendance | Month picker, filters, withdraw/edit correction, holidays |
| Leave `(tabs)/leave` | Leave | Edit, withdraw, per-type balances, History tab |
| Apply leave `apply-leave` | Leave (form) | Native date pickers |
| Tasks `(tabs)/work` | Tasks | Date wheel, search, filters, sort, row menu |
| Task details `task-details` | none | Whole screen |
| Projects `projects` + `project-details` | Projects | Search, filters, pagination, detail tabs |
| Daily report | Report | **The app has no daily report screen or API calls** |
| Salary `payroll` + `payroll-details` | Payroll | Slip history, PDF download and share |
| Notifications `notifications` + `[id]` | Alerts | Filters, preferences, mark read, delete |
| Documents `profile/documents` | Documents | Aadhaar/PAN numbers and uploads |
| Profile `(tabs)/profile` + `profile/*` | More | Photo, status, sessions, all edit forms, logout |
| Login, splash | none | Whole screen |
| QR pass `attendance-qr` | none | Whole screen |
| Chat (inbox, room, 10 chat screens), call | none | Whole area: restyle with the new tokens |
| Quick actions sheet, sidebar drawer | none | New bottom nav is Home, Time, Leave, Work, More; Chat moves to More with its unread badge |

## Behaviour changes required by the UI rules
- Punch becomes press-and-hold with biometric confirm (adds `expo-local-authentication`).
- Offline punch is blocked. Today the app queues it and shows success.
- The punch still sends the same request body as today.

## Backend observations (reported, not fixed)
- Every punch sends fixed coordinates 28.6139, 77.2090 (`app/(app)/(tabs)/index.tsx`, `app/(app)/_layout.tsx`).
- A second `POST /attendance` on the same day is treated as punch-out.
- Attendance percentage divides by all weekdays of the month, future days included.
- Chat attach menu sends invented Attendance, Leave and Payslip records (`ChatRoomScreen.tsx`).
- Attendance correction in the app is simulated; nothing reaches `/attendance-corrections`.
- Salary HRA, PF and TDS lines are computed in the app, not returned by the API.

## Order
Foundation, then Home + punch, Attendance, Leave, Tasks, Projects, Daily report, Salary, Notifications, Documents, Profile/More, the rest.
