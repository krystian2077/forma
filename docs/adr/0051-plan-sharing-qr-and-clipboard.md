# 0051. Plan sharing: a QR code drawn with react-native-svg, expo-clipboard, a page that opens the app

- Status: accepted (working decision R-177)
- Date: 2026-12-07

## Context
Module 19 (planSharing, docs/06) sends a plan as a link: the sheet UdostepnijPlan shows the plan, a QR
code, "Kopiuj link" and "Wyślij" (docs/04). The server part already existed (`backend/apps/sharing`:
`POST /plans/share`, public `GET /plans/share/{token}`, `DELETE`). The phone needed a way to draw a
code, to put text on the clipboard, and an address that a camera or a message opens in Forma, while
the app has no domain of its own yet.

## Decision
- **QR code:** `qrcode` 1.5.4 (pure JavaScript, no native part) encodes the link; `ui/QrCode` draws all
  dark modules as **one SVG path** with `react-native-svg`, which the app already has. Black on white in
  every theme (`codeColors`), error correction M, whole points per module so that no seams show.
- **Clipboard:** `expo-clipboard` (~58.0.4), the only maintained clipboard for Expo; React Native no
  longer has one. "Wyślij" uses React Native's own `Share` with the URL, as the CSV export does
  (ADR 0045).
- **The link:** the server answers with `https://<api host>/p/<token>`: a small Django page without
  JavaScript that redirects to `forma://plan/share/<token>` and has a button for the same. It reads no
  database, so it does not tell whether a token exists; only the app's `GET` counts an opening. Universal
  links wait for a domain (`TODO(krystian): domena` in `apps/sharing/views.py`).
- **Where the code lives:** the logic is a feature, `features/planSharing` (domain: the snapshot, an
  allow-list field by field, and the copy for the recipient; application: `PlanSharing`; infrastructure:
  the API gateway). The module `modules/planSharing` only fills the new slot `plan.end` with the row
  "Udostępnij plan", so the core does not import it. The sheet also hides itself with the module off.
- **Receiving** works with the module off: somebody tapped a link meant for them, nothing pops up
  (product rule 1). The copy goes to the **archive** (`plans.source = 'shared'`), never in place of the
  plan in use (rule 5); an exercise of the library is found by its key, one of the sender's own by its
  name, and what the recipient's library does not know is left out and said so before "Dodaj kopię".

## Considered
- `react-native-qrcode-svg`: a component on top of the same `qrcode`, plus `text-encoding` and
  prop-types, for what one path of twenty lines does.
- Drawing the code with Skia: works, but a Skia canvas for a static picture costs more than an SVG.
- Putting `forma://` straight into the code: the camera shows nothing useful when Forma is not
  installed, and messengers do not make such links tappable.
- A 302 redirect on `/p/<token>`: Safari shows an error page when the app is missing; the page explains
  what it is instead.

## Consequences
- `expo-clipboard` is a native module: the next development build must be made with EAS (Expo Go has
  it already). `qrcode` and the server page need nothing native.
- A link made once is reused while the plan is the same and the link is valid (memory of the running
  app), so opening the sheet again does not use up the server's limit of 50 active links.
- No UI to revoke a link yet; the API has it. Links expire after 90 days.
- A deep link that arrives before sign-in or during onboarding lands on the screens that person can
  see; the plan is not kept for later.
