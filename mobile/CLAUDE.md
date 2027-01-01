@AGENTS.md

# Gatecode OMS mobile app: UI rules

This project is an employee app that shares its backend with the live OMS portal.
The task is a UI redesign. Behaviour, APIs and data stay as they are.

## Hard rules
- Do not change backend code, database schema, API contracts, auth or environment config.
- Every value on screen comes from the real API. No mock, sample or hardcoded data. The names, dates and numbers in `design/` are placeholders for layout only.
- If the design shows something the API cannot provide, do not invent it. Hide it and list it in `UI_GAPS.md`.
- Never remove an existing feature, field, validation or permission check. If the design has no place for it, add one in the same visual language and note it in `UI_GAPS.md`.
- The backend is production. A punch, leave request, report or upload made while testing creates a real record. Ask before any write against a real account.
- Never print, log or commit passwords, tokens, keys or `.env` values.
- Never uninstall the app or clear its data on the phone, and never change the applicationId or signing key, without asking.

## Design source of truth
`design/` holds the screens (open `design/index.html` in a browser; read the `*.dc.html` files for exact sizes, colours and SVG icon paths). The layout is drawn at 390x844. Treat px as dp/sp.

| Screen | File |
|---|---|
| Home + punch | Main.dc.html |
| Attendance | Attendance.dc.html |
| Leave | Leave.dc.html |
| Tasks / Projects / Daily report | Tasks / Projects / Report .dc.html |
| Salary | Payroll.dc.html |
| Notifications | Alerts.dc.html |
| Documents | Documents.dc.html |
| Profile and menu | More.dc.html |

`Web.dc.html` is the web portal layout. It is out of scope for the app.

## Tokens (define once in a theme module; no raw values in screens)
Colours
- ink `#17181D`, muted `#55565E`, surface `#FFFFFF`, subtle `#ECEDF0`
- background: vertical gradient `#EEF0F6` to `#DEE0E7`
- blue `#1D42F5`; blue hero gradient 135deg `#3457FF` to `#1530C9`
- dark card: radial `#2A2F4A` to `#14151B`
- yellow `#FBD94F`, sky `#BBDBFC`, green `#52D698`, pink `#FFD9D9`, red `#C92A2A`
- punch ring: in `#7F97FF`, success `#52D698`, out `#FF7A7A`

Type: Instrument Sans 400/500/600/700, bundled in the app (not loaded from the network).
- Home greeting 24/700, screen title 30/700, hero number 40-56/700, card title 17/700
- row title 14/600, caption 12/400, tile label 11/600
- Times and counts use tabular figures. Respect system font scaling without clipping.

Spacing and shape
- Screen padding 20 top/bottom, 18 sides. Gap between cards 14. Grid gap 10-12.
- Radius: hero 28, card 24, tile 22, icon chip 12-13, buttons and tabs fully round.
- Card shadow: y 8, blur 20, ink at 7%. Blue and dark heroes use a stronger shadow of their own colour.
- Touch targets at least 44.

Icons: 24x24 viewBox, 2px stroke, round caps and joins, no fills. Copy the paths from the design files or use Lucide for any that are missing. Do not mix icon families. Where the design repeats one icon down a list (for example the rupee rows in Salary), choose a distinct icon per meaning from the same family.

## Shared components (build these first, then screens)
ScreenScaffold (background, safe areas, scroll), AppHeader (back, title, bell with unread badge, avatar), BottomNav (Home, Time, Leave, Work, More), HeroCard, Card, StatTile, ListRow (icon chip, title, caption, status pill), StatusPill, PrimaryButton, SegmentedTabs, FormField, BottomSheet, Toast, Skeleton, EmptyState, ErrorState, HoldToPunchButton, AnalogClock.
A screen that needs a variant extends the shared component. No one-off copies.

## Press-and-hold punch (see design/Main.dc.html)
- The user presses and HOLDS. A tap does nothing except show "Hold until the circle completes".
- Ring and fingerprint ridges fill over 1700 ms. Releasing or sliding off early cancels and resets; no request is sent.
- When the ring completes: one haptic tick, then device biometric confirmation (Android BiometricPrompt, with device PIN/pattern fallback), then the punch API call.
- Apps cannot read an in-display sensor during their own hold animation. The hold is on the on-screen button; identity is confirmed by the system biometric sheet. Do not fake a sensor.
- If the existing app already has a location, face, network or shift check, keep it in the same order before the API call.
- States: idle, holding, verifying, sending, success, failed, offline. Success and the green check appear only after the server confirms.
- The button is locked while a request is in flight, so one hold makes at most one punch. On timeout, re-fetch today's attendance before allowing a retry.
- Times shown come from the server record. The phone clock only drives the live clock.
- No offline punch queue unless the backend already supports one.
- After success show a toast: "Punched in at 09:32" / "Punched out at 18:31".
- Accessibility: with a screen reader on, offer a double-tap action that opens a confirm dialog, then the biometric step. Reduced motion still requires the hold.

## Premium, not generic
- One accent per element. Only the two gradients above plus the page background.
- No emoji, no glassmorphism, no neon glow beyond the punch button, no decorative blobs, no stock illustrations.
- No invented metrics, greetings or filler copy. Short plain labels, sentence case.
- Motion: cards rise 14 and fade in, 600 ms, cubic-bezier(.2,.8,.2,1), 60-70 ms stagger, once per screen visit. Pressed state scales to 0.96. 60 fps on the phone; animate only transform and opacity.
- Loading is a skeleton shaped like the content. Empty and error states say what happened and offer one action.
- Salary amounts are hidden by default.

## Definition of done (every screen)
Matches the design side by side on the phone; loading, empty, error and offline states work; long names and large numbers do not clip; keyboard does not cover inputs; hardware back behaves; no crash or red warnings in logcat; existing features still work.
