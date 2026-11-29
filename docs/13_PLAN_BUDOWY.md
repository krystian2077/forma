# 13 — Plan budowy

Krystian woli **długie sesje** w Claude Code, więc plan jest podzielony na 17 dużych sesji. Każda sesja ma cel, zakres, kryteria ukończenia (DoD) i listę do sprawdzenia na iPhonie. Gotowe prompty: `docs/14_PROMPTY_SESJI.md`.

Zasady każdej sesji:
- Kod według **docs/17_ZASADY_INZYNIERSKIE.md** (Clean Architecture, SOLID, TDD dla domeny). To projekt portfolio.
- Przed commitem `/przeglad-kodu`; decyzje techniczne jako ADR.
- Przy dużych funkcjach najpierw krótki dokument projektowy w `docs/design/` (docs/17 §16): synchronizacja (S3), wpis serii (S5), personalizacja kart (S9), generator i propozycje (S10), widżety/intents (S12), głos (S13), zegarek (S14).
- Każdy ekran od razu z animacjami z docs/10 (tabela „Animacje w całej aplikacji”) i spełniający budżety z docs/18 — animacje i wydajność nie są osobnym etapem „na koniec”.
- Na koniec sesji sekcja „Do zrozumienia” w docs/16 — Krystian ma rozumieć każdą decyzję.
- Start: przeczytaj `CLAUDE.md`, `docs/16_POSTEP.md` i dokumenty wskazane w prompcie. Pokaż plan (todo) i poczekaj na akceptację.
- **Brak ekranów tymczasowych.** Jeśli ekran powstaje, to od razu w wyglądzie z makiety. Jeśli coś jest poza zakresem sesji, nie robimy „zaślepki z napisem TODO” na widoku — po prostu nie podpinamy wejścia.
- Po każdym większym kroku: typecheck, lint, testy.
- Koniec: `/koniec-sesji` (aktualizacja POSTEP, decyzje, commit).
- Sesja może się rozciągnąć na 2 posiedzenia — wtedy kontynuacja tym samym promptem + „kontynuuj wg docs/16_POSTEP.md”.

---

## Etap 0 — Fundament

### Sesja 1 — Monorepo, design system, szkielet nawigacji
**Cel:** repozytorium gotowe do pracy; wszystkie komponenty bazowe wyglądają jak w makiecie; pierwszy development build na iPhonie.
**Zakres:**
- pnpm workspaces: `apps/mobile` (najnowsze Expo SDK, TS strict, Expo Router), `packages/design`, puste `backend/`, `content/`, `packages/api`.
- Struktura `src/` wg docs/17 §2.2 (core, features, modules, platform, ui, composition) z regułami granic (eslint-plugin-boundaries + dependency-cruiser) i testem architektury w CI.
- TypeScript strict+, ESLint z regułami z docs/17 §11, Prettier, husky + lint-staged, commitlint, gitleaks, `.gitignore`, `.editorconfig`, GitHub Actions (lint, typecheck, jest z pokryciem, architektura, sekrety).
- `core/domain`: obiekty wartości `Weight` (gramy), `Reps`, `Duration`, `LocalDate`, `Result`, branded `Id<T>` — TDD.
- Repo jako wizytówka: `README.md` (EN) ze szkieletem strony projektu, `docs/adr/` z pierwszymi ADR-ami (MADR) przeniesionymi z docs/02 T-01…T-16, `docs/architecture/` z diagramem kontekstu i kontenerów (C4, Mermaid), `CHANGELOG.md`, licencja (ADR).
- `packages/design`: tokeny z docs/03 (kolory dla 8 akcentów, motyw ciemny czarny/grafit + jasny, typografia, odstępy, radiusy, cienie) i docs/10 (ruch).
- `ThemeProvider`/`useTheme`, `Text` z wariantami, fonty Inter.
- Komponenty `src/ui`: Card, Glass, PrimaryButton, SecondaryButton, TextButton, BackButton, IconSquare, ListGroup, ListRow, Toggle (@expo/ui), Segmented (@expo/ui), Chip, DayChip, SectionHeader, SettingsSectionLabel, StatTile, ProgressSegments, Ring, MiniChart, BarChart, Note, EmptyState, Sheet (formSheet), ScreenTab, ScreenPush, TabBar (pływające szkło, dynamiczna 4. zakładka).
- `app/(dev)/gallery.tsx` — galeria wszystkich komponentów w każdym stanie, przełącznik akcentu i motywu.
- `(tabs)` z trzema zakładkami i pustymi stanami (K1/K2 jako prawdziwe ekrany puste).
- `eas.json` (development/preview/production), `app.config.ts` (bundle id, nazwa, ikona tymczasowa = kwadrat akcentu z hantlą jak w makiecie Powitanie).
- Haptyka (`lib/haptics.ts`), formatowanie liczb (`lib/format.ts`) z testami.
**DoD:** test architektury i lint granic działają (celowo złamana reguła = czerwony CI); galeria wizualnie zgodna z `makieta/ekrany/*` (porównanie 1:1 dla przycisków, kart, listy ustawień, segmentu, chipów, paska zakładek); zmiana akcentu przelicza wszystko; testy zielone; development build zainstalowany na iPhonie.
**iPhone:** galeria płynna, przełączniki natywne, haptyka działa, pasek zakładek przezroczysty z rozmyciem, fonty Inter.

### Sesja 2 — Backend
**Cel:** API gotowe dla apki, wdrożone na serwer w UE.
**Zakres:** Django 5 + Ninja + PostgreSQL (Docker Compose lokalnie), uv, ruff, pytest. Aplikacje: accounts (Apple auth, JWT, usuwanie konta z revoke), sync (push/pull, server_seq, LWW), training (modele z docs/07), content (Exercise, Program, endpointy, komendy import/load), sharing (szkielet). OpenAPI → `packages/api` (generator TS). Testy: auth (mock JWKS), izolacja danych, sync (konflikty, usuwanie, paginacja). Dockerfile, wdrożenie (Railway EU lub Hetzner), Sentry, backup.
**DoD:** `uv run pytest` zielone (≥ 90% pokrycia w accounts i sync); `/api/docs` działa na staging; klient TS wygenerowany; instrukcja wdrożenia w `backend/README.md`.

### Sesja 3 — Warstwa danych w apce, logowanie, rejestry
**Cel:** apka ma lokalną bazę, logowanie przez Apple, synchronizację, rejestr modułów i ustawień.
**Zakres:** Drizzle schema (docs/07) + migracje, repozytoria z testami, `sync/` (outbox, worker, NetInfo, retry z backoff), auth (expo-apple-authentication → `/api/auth/apple`, secure-store, odświeżanie), rejestr ustawień (`settings/registry.ts`) i modułów (`modules/registry.ts`, `ModuleGate`, sloty), zapis motywu/akcentu, i18next (pl/en, wszystkie dotychczasowe teksty w plikach), Sentry RN (bez PII), granice błędów, pigułka Offline.
**DoD:** na iPhonie: logowanie Apple → konto na serwerze; zapis rekordu offline → po włączeniu sieci jest na serwerze; drugi „urządzenie” (czyszczenie danych + ponowne logowanie) pobiera wszystko; testy repozytoriów i sync zielone.

### Sesja 4 — Treści: ćwiczenia, mapa mięśni, plany
**Cel:** prawdziwa baza ćwiczeń i gotowe plany w apce.
**Zakres:** skrypt importu free-exercise-db → szkice; 15 ćwiczeń przykładowego planu ręcznie (pełne opisy PL), ~150 kolejnych najpopularniejszych (opisy robocze oznaczone `reviewed_by: null`); JSON Schema + walidacja w CI; `BodyMap` (SVG przód/tył, 19 mięśni, porządny rysunek premium) + `ExerciseThumb`; 9 planów z docs/11 + walidator reguł (Python + TS); seed przykładowego planu; pobieranie treści do SQLite (wersjonowane), wyszukiwanie (normalizacja PL, aliasy, trigramy) w `domain/search`.
**DoD:** walidator przechodzi wszystkie plany; wyszukiwarka znajduje „ściąganie drążka”, „lat pulldown”, „wycisk na barki” (alias), z literówką „latpuldown”; mapa mięśni wygląda dobrze w 40, 70 i 120 pt (porównanie z makietą i lepiej).

## Etap 1 — MVP na TestFlight dla testerów

### Sesja 5 — Trening: ekran główny i ekran serii (rdzeń)
**Cel:** najważniejsza część apki działa perfekcyjnie.
**Zakres:** Main (karta Dziś, Ten tydzień, Plan, karta „Trwa trening”), Wybor, Seria (cały algorytm docs/09 §1: klawiatura, pola, „Dalej: powtórzenia”, zapis, edycja, usuwanie z Cofnij, rozgrzewka, + Seria, pominięcie, menu „…”, L/P), ProgressSegments, przesuwanie między ćwiczeniami, ustawienie maszyny (moduł), „Jak seria N”/„Jak ostatnio” (moduł), keep-awake, wznowienie po zabiciu apki, licznik czasu, Timer (moduł) z wibracją; animacje #1–4, #7, #18; haptyka.
**DoD:** testy domeny wpisu serii (≥ 40 przypadków); test ręczny: cały trening z przykładowego planu (5 ćwiczeń × 3 serie + L/P) bez jednego zgrzytu; zabicie apki w połowie → wznowienie co do serii; wygląd zgodny z `Main.png`, `Wybor.png`, `Seria.png`, `SeriaLP.png`, `Timer.png`.
**iPhone:** zapis serii odczuwalnie natychmiastowy; klawisze ≥ 44 pt; nic nie skacze przy pojawieniu się klawiatury; ekran nie gaśnie.

### Sesja 6 — Podsumowanie i Historia
**Zakres:** Podsumowanie (sekcje, tydzień do tygodnia, „3 × 12”, rekordy), Dostosuj, silnik rekordów i odznak (docs/09 §2, §10) z przeliczaniem, PierwszyTrening; Historia (kalendarz, karta przypiętego ćwiczenia, lista), SzczegolyTreningu, TreningPoprawka (z przeliczeniem rekordów), Rekordy (Ciężar | Powtórzenia, odznaki), Cwiczenie (karta z historią i wykresami ciężaru/powtórzeń), animacje #5, #13.
**DoD:** testy rekordów i porównań; poprawka treningu zmienia rekordy i wykresy; wygląd zgodny z `Podsumowanie.png`, `Dostosuj.png`, `Historia.png`, `SzczegolyTreningu.png`, `Rekordy.png`, `TreningPoprawka.png`, `PierwszyTrening.png`, `HistoriaPusta.png`.

### Sesja 7 — Plan i biblioteka
**Zakres:** Plan (Mój plan, przyciski, Odkrywaj), EdycjaTreningu (przeciąganie, steppery, typ serii, L/P, przerwa), Biblioteka (FlashList, wyszukiwanie, chipy, „w planie”), CwiczenieBiblioteka, DodajDoPlanu, WlasneCwiczenie, BibliotekaBrak, KatalogPlanow, PlanSzczegoly („Weź dzień”, „Użyj całego planu” z archiwum), ZamienCwiczenie (w trakcie treningu), archiwum planów.
**DoD:** dodanie ćwiczenia z biblioteki do dnia w ≤ 4 dotknięciach; zamiana ćwiczenia w trakcie (tylko dziś / na stałe); wygląd zgodny z PNG z `02_Plan` i `09_*`.

### Sesja 8 — Onboarding, Ja, Ustawienia, Moduły, Konto → TestFlight
**Zakres:** Powitanie, OnbImie, OnbPlan, 3 ścieżki (Zacznę od razu z generatorem §5 i OnbZapiszJakoPlan; Gotowy plan z OnbSzablony/OnbPlanPodglad/OnbPlanDni; Mój plan: ręcznie + Wklej z parserem §9 — zdjęcie kartki w Sesji 12), OnbKolor; Ja, WagaEdycja; Ustawienia (wszystkie z docs/06 §2 z rejestru), UstawieniaSzukaj, UstawieniaTrening, Wyglad (8 kolorów na żywo, czarne/grafit), WibracjeRuch, Przypomnienia (lokalne powiadomienia), Moduly + zestawy + ModulSzczegoly, UstawieniaDostepnosc, Konto (eksport CSV lokalny, import CSV, usuń konto → UsunKonto), Pomoc, „Przywróć prosty układ”, SyncBlad; przygotowanie do TestFlight (ikona, splash, nazwa robocza, `eas build/submit`).
**DoD:** nowa osoba przechodzi każdą z 3 ścieżek bez pomocy; parser przechodzi test z makiety i ≥ 30 innych przykładów; konto z zaimportowanym planem ma go od razu po zalogowaniu; **checklista jakości (docs/15) dla wszystkich ekranów Etapu 1**; build w TestFlight.
**Kamień milowy: pierwsza osoba trenuje z Formą.** Zbierz uwagi (docs/16) przed Etapem 2.

## Etap 2 — Rozbudowa

### Sesja 9 — Personalizacja i typy serii
**Zakres:** karty ekranu głównego (MainEdycja, MainDodajKarte, MainWlasny), Historii (HistoriaEdycja, HistoriaDodajKarte, PrzypnijCwiczenia), sekcje Planu (PlanEdycja, PlanWlasny, PlanTydzien z przeciąganiem), mechanika edycji (drżenie, przeciąganie, limit 4, polecane); typy serii (czas, masa ciała z obciążeniem/gumą, same powtórzenia, cardio), superserie i obwody, szacowany maks, Bilans (ekran + karta + spostrzeżenia), talerze, notatka do treningu, miesiąc w skrócie.
**DoD:** spójna edycja na 3 ekranach; dane w layoutach synchronizowane; zgodność z PNG z `10_*`, `18_*`, `23_*`, `24_*`, `06_*/Bilans`, `07_*`.

### Sesja 10 — Inteligencja
**Zakres:** generator planu (docs/09 §6.1) + PlanDlaMnie + PlanGotowy + dopasowanie na żywo w OnbPlanPodglad; moduł smartPlan: progresja, zastój, deload, przegląd, zamiana, Propozycje z cofaniem; podpowiedzi: powrót po przerwie (MainPowrot), opuszczony dzień (MainPrzesun), wykres przy ćwiczeniu (SeriaWykres); sekcje Następny trening i Postęp planu (PlanGotowySekcje).
**DoD:** testy generatora (każda kombinacja dni × cel × sprzęt przechodzi walidację), testy reguł propozycji na danych przykładowych (12 tygodni symulacji); żadna funkcja nie zmienia planu bez akceptacji.

### Sesja 11 — Suplementy, przepisy, ciało, udostępnianie
**Zakres:** Suplementy (zakładka 4), SuplementSzczegoly, SuplementDodaj, przypomnienia o porze i o kończeniu się; Przepisy, PrzepisSzczegoly (przeliczanie porcji), PrzepisGotowanie (minutnik, keep-awake), PrzepisDodaj (+ parser tekstu przepisu); Pomiary (waga, zdjęcia sylwetki lokalnie); udostępnianie planu (backend + link + QR + deep link do importu kopii).
**DoD:** zgodność z PNG z `19_*`, `03_*/Pomiary`, `12_*/UdostepnijPlan`.

### Sesja 12 — iOS natywnie: widżety, Live Activity, Przycisk czynności, Zdrowie, OCR
**Zakres:** decyzja `expo-widgets` vs SwiftUI (O-03) po sprawdzeniu dokumentacji; widżety (mały, średni, duży, ekran blokady) z danymi przez App Group; Live Activity treningu (Dynamic Island: ćwiczenie, seria, przerwa); App Intents (`expo-app-intents`): Rozpocznij trening, Zapisz serię głosem (podpięte w Sesji 13), Suplementy; HealthKit na iPhonie: zapis treningu, odczyt wagi (moduł healthWeight), kroki do karty Aktywność; OCR kartki (Vision, lokalny moduł Expo); alternatywne ikony.
**DoD:** wszystko działa na iPhonie z buildu EAS; dane Zdrowia nie trafiają do sync (test).

### Sesja 13 — Wpis głosem
**Zakres:** spike silników (docs/09 §8) z zestawem testowych nagrań i raportem w docs/02; parser z ≥ 80 testami; ekran Glos (fala, „Słucham…”, rozpoznany tekst, wynik do potwierdzenia); intent Przycisku czynności.
**DoD:** ≥ 95% poprawnych liczb na zestawie testowym; działa offline.

### Sesja 14 — Apple Watch (zalecany dostęp do Maca)
**Zakres:** aplikacja watchOS (SwiftUI) przez `@bacons/apple-targets`: WatchStart, WatchSeria (koronka do kg, duży „Zapisz”), WatchPrzerwa, WatchPrzeglad, WatchKoniec, komplikacja/WatchTarcza; HKWorkoutSession (tętno, kalorie), WatchConnectivity (seria z zegarka → iPhone, stan treningu iPhone → zegarek); moduł watchSolo (kolejka offline na zegarku).
**DoD:** trening rozpoczęty na iPhonie widoczny na zegarku i odwrotnie; seria zapisana na zegarku pojawia się na iPhonie < 2 s; tętno i kalorie w podsumowaniu (lokalnie).

## Etap 3 — Dopracowanie i publikacja

### Sesja 15 — Jakość premium
**Zakres:** jasny motyw (wszystkie ekrany), angielski (pełne tłumaczenie), audyt dostępności (VoiceOver na każdym ekranie, Dynamic Type do AX3, kontrasty 8 akcentów), pełny katalog animacji docs/10 i „Spokojne/Bez”, wydajność (start < 1 s do pierwszej klatki na iPhonie 16 Pro, 120 Hz bez spadków w treningu i listach), E2E Maestro dla 5 kluczowych ścieżek, przegląd pikseli wszystkich ekranów z makietą.
**DoD:** checklista docs/15 dla 100% ekranów.

### Sesja 16 — Panel w przeglądarce
**Zakres:** `apps/web` (Next.js) na tym samym API: logowanie przez Apple (JS), Plan z kolumnami dni i przeciąganiem, gotowe plany, historia i wykresy, design zgodny z `PanelWeb.png` (te same tokeny z `packages/design`).
**DoD:** zmiana planu w przeglądarce widoczna na iPhonie po synchronizacji.

### Sesja 17 — App Store i wizytówka
**Zakres:** README projektu (zrzuty, GIF, highlights, diagramy), `docs/CASE_STUDY.md`, wideo demo, uporządkowanie ADR i diagramów C4 (komponenty, sekwencja sync, cykl treningu); decyzja o nazwie, polityka prywatności i regulamin (strony www), etykiety prywatności, opisy, zrzuty ekranu (generowane z apki), ikona finalna, TestFlight zewnętrzny z kilkoma osobami, poprawki, zgłoszenie do recenzji.
**DoD:** apka zaakceptowana w App Store.
