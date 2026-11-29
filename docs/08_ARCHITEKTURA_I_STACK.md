# 08 — Architektura i stack

> Wersje: w chwili pisania (listopad 2026) aktualne jest **Expo SDK 58** (React Native 0.88, React 19.2, wsparcie iOS 27). Przed startem sprawdź najnowsze stabilne SDK (`npx create-expo-app@latest`) i używaj go. Pakiety Expo instaluj zawsze przez `npx expo install`, żeby wersje pasowały do SDK. Expo udostępnia „skills” dla agentów — zainstaluj je (docs.expo.dev/skills), pomagają przy aktualizacjach.

## 1. Struktura repozytorium

```
forma/
├── CLAUDE.md
├── docs/                         # dokumentacja (ten folder)
├── makieta/                      # referencje wizualne
├── apps/
│   ├── mobile/                   # Expo (iOS)
│   │   ├── app/                  # trasy Expo Router (docs/05)
│   │   ├── src/                  # Clean Architecture + pionowe wycinki — szczegóły docs/17 §2.2
│   │   │   ├── core/             # jądro domeny: obiekty wartości, Result, porty wspólne
│   │   │   ├── features/<x>/     # workout, plan, history, library, onboarding, insights, personalization, settings, account, sync
│   │   │   │   ├── domain/       # czysta logika + testy (TDD)
│   │   │   │   ├── application/  # przypadki użycia + porty
│   │   │   │   ├── infrastructure/ # adaptery (Drizzle, API, natywne)
│   │   │   │   └── presentation/ # ekrany, modele widoku (hooki), komponenty funkcjonalności
│   │   │   ├── modules/          # 19 modułów-wtyczek (manifest + sloty), registry.ts
│   │   │   ├── platform/         # db (Drizzle, migracje), api, native/*, i18n, theme, sentry
│   │   │   ├── ui/               # design system (bez logiki biznesowej)
│   │   │   └── composition/      # korzeń kompozycji (łączy porty z adapterami)
│   │   ├── targets/              # natywne cele iOS (@bacons/apple-targets): watch/, widgets/ (jeśli SwiftUI)
│   │   ├── modules/              # lokalne moduły Expo (Swift) np. forma-speech, forma-ocr, forma-liveactivity
│   │   ├── assets/               # fonty, ikony apki (8 wariantów), obrazy
│   │   ├── app.config.ts
│   │   └── eas.json
│   └── web/                      # Next.js – panel (Etap 3)
├── backend/                      # Django + Ninja
│   ├── config/                   # settings (base/dev/prod), urls, asgi
│   ├── apps/
│   │   ├── accounts/             # User, Apple auth, JWT, usuwanie konta
│   │   ├── sync/                 # push/pull, server_seq
│   │   ├── training/             # modele danych użytkownika (lustro SQLite)
│   │   ├── content/              # Exercise, Program, komendy import_exercises / load_programs
│   │   └── sharing/              # udostępnianie planów
│   ├── tests/
│   ├── pyproject.toml            # uv
│   └── Dockerfile
├── content/
│   ├── exercises/                # *.json (jedno ćwiczenie = jeden plik albo pliki per partia)
│   ├── programs/                 # *.json (szablony planów)
│   ├── schema/                   # JSON Schema dla walidacji
│   └── scripts/                  # import z free-exercise-db, walidacja planów
├── packages/
│   ├── design/                   # tokens.ts (kolory, typografia, odstępy, radiusy, animacje) — wspólne dla mobile i web
│   └── api/                      # klient TS wygenerowany z OpenAPI (orval albo openapi-typescript)
├── .github/workflows/            # CI: lint, typecheck, testy mobile i backend, walidacja treści
├── package.json                  # pnpm workspaces
└── pnpm-workspace.yaml
```

## 2. Mobile — biblioteki

| Obszar | Wybór | Uwagi |
|---|---|---|
| Framework | Expo SDK (najnowsze), New Architecture | TypeScript strict |
| Nawigacja | Expo Router | `formSheet` z detentami dla arkuszy, `fullScreenModal` dla treningu |
| Animacje | `react-native-reanimated` 4 + `react-native-worklets` | sprężyny, przejścia, drżenie kart |
| Gesty | `react-native-gesture-handler` | przesuwanie ćwiczeń, przeciąganie kart, linijka wagi |
| Listy | `@shopify/flash-list` | biblioteka ćwiczeń, historia |
| Lista z przeciąganiem | `react-native-reorderable-list` albo `react-native-draggable-flatlist` (sprawdzić zgodność z Reanimated 4) | edycja treningu, karty |
| Grafika | `@shopify/react-native-skia` | pierścienie, wykresy, poświaty, mapa mięśni (lub `react-native-svg`) |
| Gradienty | `expo-linear-gradient` | karty, przyciski |
| Rozmycie | `expo-blur` | szkło; na iOS 26+ sprawdzić `expo-glass-effect` / Liquid Glass w `@expo/ui` |
| Natywne kontrolki | `@expo/ui` (SwiftUI) | Switch, segmented Picker, ContextMenu, DatePicker, Slider — dla prawdziwie natywnego dotyku i dostępności |
| Ikony | `expo-symbols` | SF Symbols |
| Fonty | `expo-font` + `@expo-google-fonts/inter` | wagi 400–800 |
| Haptyka | `expo-haptics` | docs/10 |
| Ekran nie gaśnie | `expo-keep-awake` | tylko w trakcie treningu i trybu gotowania |
| Baza | `expo-sqlite` + `drizzle-orm` + `drizzle-kit` | migracje, live queries |
| Stan UI | `zustand` | stan sesji treningowej w pamięci + zapis do SQLite |
| Zapytania serwera | `@tanstack/react-query` | tylko treści i operacje online (sync ma własny worker) |
| Bezpieczne przechowywanie | `expo-secure-store` | tokeny |
| Logowanie | `expo-apple-authentication` | przycisk natywny |
| Powiadomienia | `expo-notifications` | tylko lokalne (przypomnienia) |
| i18n | `i18next` + `react-i18next` + `expo-localization` | pl domyślnie |
| Daty | `date-fns` z locale `pl` | |
| Sieć/online | `@react-native-community/netinfo` | pigułka „Offline” |
| Awarie | `@sentry/react-native` | bez danych osobowych |
| Udostępnianie | `expo-sharing`, `expo-file-system` | eksport CSV |
| Zdjęcia | `expo-image-picker`, `expo-image` | przepisy, sylwetka (lokalnie) |
| Aparat/OCR | Live Text / Vision przez lokalny moduł Expo (Swift) | zdjęcie kartki z planem |
| HealthKit | `@kingstinct/react-native-healthkit` (sprawdzić aktualność) | tętno, kalorie, waga, zapis treningu |
| App Intents / Przycisk czynności | `expo-app-intents` (dostępne od SDK 58) | „Zapisz serię głosem”, „Rozpocznij trening” |
| Widżety, Live Activity | `expo-widgets` (widżety jako komponenty React; sprawdzić dojrzałość) albo `@bacons/apple-targets` + SwiftUI | docs/02 O-03 |
| Zegarek | `@bacons/apple-targets` (typ `watch`) + SwiftUI | wymaga Maca do debugowania |
| Mowa | spike: `expo-speech-recognition` (SFSpeechRecognizer, `pl-PL`, `requiresOnDeviceRecognition`) → jeśli słabo: `whisper.rn` lub `whisper-kit-expo` (WhisperKit) | docs/09 §8 |
| Testy | `jest` + `@testing-library/react-native`; E2E: Maestro (działa z iPhone'em przez build) | |
| Lint | ESLint (konfiguracja Expo) + Prettier | |

**Nie używamy:** UI kitów z gotowym wyglądem (NativeBase, Paper, Tamagui themes), bibliotek wykresów z domyślnym wyglądem, Redux.

## 3. Wzorce w aplikacji

Pełne zasady: **docs/17 (obowiązkowe)**. Skrót:
- **Reguła zależności:** presentation → application → domain; infrastructure implementuje porty. Granice egzekwowane (eslint-plugin-boundaries / dependency-cruiser) w CI.
- **Sesja treningowa:** agregat `Session` w domenie; przypadki użycia `startSession`, `logSet`, `finishSession`, `resumeSession`; stan efemeryczny UI (aktywne pole, bufor klawiatury) w modelu widoku (Zustand/`useState`); każda seria trafia natychmiast do SQLite przez `SessionRepository` (wznowienie po zabiciu apki).
- **Moduły:** sloty powierzchni (`<Slot name="workout.belowHeader" />`); rdzeń nie importuje modułów.
- **Motyw:** `useTheme()` wszędzie; style z fabryki `makeStyles(theme)`, memoizowane.
- **Tekst:** komponent `<Text variant="largeTitle">`; żadnego surowego `<Text>` RN w ekranach.
- **Liczby:** formatowanie w `platform/format` (przecinek dziesiętny, spacja tysięcy); w domenie obiekty wartości (`Weight` w gramach).
- **Haptyka:** port `Haptics` z adapterem Expo; respektuje ustawienia użytkownika.
- **Błędy:** `Result` w domenie, tłumaczenie wyjątków w infrastrukturze, granica błędu na poziomie ekranu z łagodnym widokiem; Sentry bez danych osobowych.

## 4. Backend

- Python 3.12+, Django 5.x, Django Ninja (API + OpenAPI, wersjonowane `/api/v1`), PostgreSQL 16, `uv` do zależności.
- Układ każdej aplikacji Django: `models.py` (dane + ograniczenia), `services.py` (zapisy, transakcje), `selectors.py` (odczyty, zawsze z `user`), `api.py` (cienkie), `schemas.py`, `tests/`. import-linter pilnuje warstw (docs/17 §9).
- Auth: weryfikacja `identity_token` Apple (pobranie JWKS `https://appleid.apple.com/auth/keys`, sprawdzenie `iss`, `aud` = bundle id, `exp`), utworzenie użytkownika po `sub`. Własne JWT (PyJWT): access 15 min, refresh 60 dni z rotacją i listą unieważnionych. Usuwanie konta: wywołanie Apple `https://appleid.apple.com/auth/revoke` (wymaga klucza Sign in with Apple — client secret JWT z kluczem .p8).
- Sync: licznik `server_seq` na użytkownika pod blokadą (ADR 0025); endpointy push/pull (docs/07).
- Treści: modele `Exercise`, `Program`; komendy `import_exercises`, `load_programs`; panel admina do poprawek.
- Testy: pytest + pytest-django, schemathesis. Testy izolacji danych (użytkownik A nie widzi B) dla każdego endpointu.
- Wdrożenie: Docker; Hetzner + Docker Compose (ADR 0029, `deploy/`). Kopie bazy codziennie. HTTPS. Sentry dla backendu.
- Konfiguracja przez zmienne środowiskowe (`.env` lokalnie, nigdy w repo): `DATABASE_URL`, `SECRET_KEY`, `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY_BASE64`, `APPLE_BUNDLE_ID`, `SENTRY_DSN` i pozostałe z `deploy/.env.example`.

## 5. iOS natywnie — co i jak

| Funkcja | Technologia | Gdzie | Etap |
|---|---|---|---|
| Widżety (ekran główny, blokady) | `expo-widgets` albo SwiftUI WidgetKit w `targets/widgets` | dane przez App Group (`group.<bundle>.forma`) — apka zapisuje JSON stanu (dzisiejszy trening, tydzień, przypięte ćwiczenie) | 2 |
| Live Activity / Dynamic Island | ActivityKit (przez `expo-widgets`/`expo-live-activity`/własny moduł) | trwający trening: ćwiczenie, seria, przerwa (odliczanie po stronie systemu `Text(timerInterval:)`) | 2 |
| Przycisk czynności, Skróty | `expo-app-intents` | intencje: StartWorkout, LogSetByVoice, OpenSupplements | 2 |
| Zegarek | SwiftUI watchOS w `targets/watch` | HKWorkoutSession (tętno, kalorie), WatchConnectivity, Digital Crown do kg | 2 |
| Zdrowie na iPhonie | HealthKit przez bibliotekę RN | odczyt tętna (z zegarka), wagi, kroków; zapis HKWorkout (trening siłowy) | 2 |
| Mowa | moduł Expo / biblioteka | docs/09 §8 | 2 |
| OCR kartki | Vision `VNRecognizeTextRequest` (język pl) w lokalnym module Expo | onboarding „Zdjęcie kartki” | 2 |
| Alternatywne ikony | moduł/biblioteka alternatywnych ikon | Wygląd | 3 |
| Podsumowanie pisane | Apple Foundation Models (Apple Intelligence na urządzeniu) przez lokalny moduł Swift, zapas: szablon | opcjonalne | 3 |

**Windows:** wszystkie powyższe kompilują się w EAS Build. Debugowanie Swifta wymaga Maca. Strategia: najpierw pełna logika i UI w React Native, natywne cele dodawane jako cienkie warstwy z prostą komunikacją (JSON przez App Group / WatchConnectivity), testowane na urządzeniu przez TestFlight/development build. Zegarek najlepiej robić z dostępem do Maca (patrz docs/00).

## 6. EAS i środowiska

- `eas.json` profile: `development` (development client, dystrybucja wewnętrzna), `preview` (TestFlight wewnętrzny), `production` (App Store).
- `app.config.ts`: `ios.bundleIdentifier`, `usesAppleSignIn`, `entitlements` (HealthKit, App Groups), `infoPlist` (NSHealthShareUsageDescription, NSHealthUpdateUsageDescription, NSMicrophoneUsageDescription, NSSpeechRecognitionUsageDescription, NSCameraUsageDescription, NSPhotoLibraryUsageDescription — wszystkie po polsku i angielsku przez `locales`).
- Zmienne: `EXPO_PUBLIC_API_URL`, `SENTRY_DSN` (przez EAS secrets).
- Aktualizacje JS bez App Store: `expo-updates` (EAS Update) — kanały `preview` i `production`.

## 7. Wydajność
Budżety i techniki: **docs/18**. W skrócie: New Architecture + Hermes, React Compiler (jeśli stabilny), animacje i gesty tylko na wątku UI (Reanimated, Gesture Handler, Skia), FlashList, expo-image, SQLite WAL z indeksami, ciężkie obliczenia poza renderem, splash do gotowości pierwszego ekranu.

## 8. CI (GitHub Actions)

- `mobile`: install (pnpm), `tsc --noEmit`, `eslint` (z regułami granic), `jest` z pokryciem, test architektury (dependency-cruiser).
- `security`: gitleaks (sekrety), `npm audit`, `pip-audit`.
- `backend`: uv sync, ruff, pytest z PostgreSQL w kontenerze.
- `content`: walidacja JSON Schema ćwiczeń i planów + reguły jakości planów (docs/11).
- Build iOS: ręcznie przez `eas build` (albo EAS Workflows przy tagu).
