# 17 — Zasady inżynierskie: kod i architektura

Forma ma być zbudowana jak dzieło rzemieślnika: czytelna, testowalna, łatwa do zmiany za rok. Ten dokument przekłada zasady najlepszych autorów na konkretne reguły **dla tej aplikacji**. Obowiązuje w każdej sesji. Gdy reguła koliduje z prostotą w konkretnym miejscu — patrz §14 (pragmatyzm).

## 1. Na kim się opieramy i co z tego bierzemy

| Autor / dzieło | Co stosujemy w Formie |
|---|---|
| Robert C. Martin — *Clean Code* | nazwy ujawniające intencję, małe funkcje robiące jedną rzecz, jeden poziom abstrakcji w funkcji, brak efektów ubocznych w ukryciu, zasada skauta |
| R. C. Martin — *Clean Architecture* | reguła zależności (do środka), domena niezależna od frameworków, przypadki użycia, porty i adaptery, granice |
| R. C. Martin — SOLID | §4 z przykładami z Formy |
| Kent Beck — *TDD by Example*, *XP* | czerwony → zielony → refaktor dla domeny i przypadków użycia; 4 zasady prostego projektu |
| Martin Fowler — *Refactoring* | małe, bezpieczne kroki przy zielonych testach; katalog zapachów kodu jako lista kontrolna |
| Hunt & Thomas — *Pragmatyczny programista* | DRY (wiedza, nie tekst), ortogonalność, pociski smugowe (najpierw cienki przekrój end-to-end), „nie toleruj wybitych szyb” |
| Sandro Mancuso — *Software Craftsman* | profesjonalizm: kod, który sami chcielibyśmy utrzymywać, ciągła nauka, jakość jest nienegocjowalna |
| John Ousterhout — *A Philosophy of Software Design* | głębokie moduły (proste interfejsy, dużo ukrytej złożoności), strategiczne myślenie zamiast taktycznego, „definiuj błędy tak, by nie istniały” |
| Eric Evans — *DDD* (lekko) | wszechobecny język (słownik §3), obiekty wartości, agregaty tam, gdzie chronią niezmienniki |
| Michael Feathers — *Working Effectively with Legacy Code* | szwy do testowania, testy charakteryzujące przed zmianą starego kodu |
| HackSoft Django Styleguide | serwisy i selektory w Django, cienkie widoki i modele |

## 2. Architektura aplikacji mobilnej: Clean Architecture + pionowe wycinki

### 2.1 Reguła zależności
Kod jest podzielony na warstwy. **Zależności wskazują wyłącznie do środka.** Domena nie wie, że istnieje React, SQLite, Expo ani serwer.

```
presentation  →  application  →  domain
      ↓               ↓
infrastructure ──────→ (implementuje porty zdefiniowane w application/domain)
```
- **domain** — encje, obiekty wartości, czyste reguły (rekordy, progresja, walidacja planu, parser). Zero importów z React/Expo/Drizzle. 100% czysty TypeScript.
- **application** — przypadki użycia (np. `logSet`, `finishSession`, `generatePlan`, `acceptProposal`) i **porty** (interfejsy): `SessionRepository`, `PlanRepository`, `Clock`, `IdGenerator`, `HealthGateway`, `Haptics`, `SyncQueue`, `ContentSource`, `SpeechRecognizer`. Orkiestrują domenę i porty, definiują transakcje.
- **infrastructure** — adaptery portów: repozytoria Drizzle/SQLite, klient API, mosty natywne (HealthKit, App Intents, widżety, mowa, OCR), zegar systemowy, haptyka Expo.
- **presentation** — ekrany Expo Router, komponenty UI, hooki-modele widoku (`useSetEntryViewModel`). Wywołują przypadki użycia, nigdy repozytoria bezpośrednio.

### 2.2 Pionowe wycinki (feature slices)
Warstwy są wewnątrz funkcjonalności, żeby kod zmieniający się razem leżał razem:

```
apps/mobile/src/
├── core/                         # wspólne jądro domeny (bez frameworków)
│   ├── domain/                   # Weight, Reps, Duration, Muscle, SetType, Id<T>, Result, LocalDate, Units
│   └── application/              # wspólne porty: Clock, IdGenerator, Logger, Haptics, Transaction
├── features/
│   ├── workout/                  # trening: sesja, serie, timer
│   │   ├── domain/               # Session (agregat), SetEntry, setEntryMachine (klawiatura), volume, comparisons
│   │   ├── application/          # startSession, logSet, editSet, deleteSet, skipExercise, finishSession, resumeSession
│   │   ├── infrastructure/       # DrizzleSessionRepository
│   │   └── presentation/         # ekrany-komponenty, useSetEntryViewModel, SetGrid, Keypad
│   ├── plan/        (domain: Plan, PlanDay, PlanItem, planRules, planGenerator; ...)
│   ├── history/     (domain: records, badges, weeklyComparison; ...)
│   ├── library/     (domain: exerciseSearch; ...)
│   ├── onboarding/  (domain: quickWorkoutGenerator, planTextParser; ...)
│   ├── insights/    (domain: balance, readiness, proposals, recovery, missedDay)
│   ├── personalization/ (domain: layouts, card catalog, limits)
│   ├── settings/    (rejestr ustawień, wyszukiwanie ustawień)
│   ├── account/     (auth, eksport/import CSV, usuwanie konta)
│   └── sync/        (outbox, push/pull — application + infrastructure)
├── modules/                      # 19 modułów jako wtyczki (§2.4)
├── platform/                     # adaptery wspólne: db (klient Drizzle, migracje), api, native/*, i18n, theme, sentry
├── ui/                           # design system (komponenty bez logiki biznesowej)
└── composition/                  # kompozycja zależności (container): łączy porty z adapterami
apps/mobile/app/                  # trasy Expo Router — cienkie: renderują ekran z features/*/presentation
```

### 2.3 Kompozycja zależności
- Jeden **korzeń kompozycji** (`src/composition/container.ts`) tworzy adaptery i przypadki użycia; udostępniany przez React Context (`useUseCases()`).
- Testy podmieniają adaptery na **fałszywki w pamięci** (`InMemorySessionRepository`, `FixedClock`, `SequentialIdGenerator`).
- Bez bibliotek DI — proste funkcje-fabryki wystarczą (YAGNI).

### 2.4 Moduły jako wtyczki (zasada otwarte-zamknięte)
- Rdzeń definiuje **sloty** (punkty rozszerzeń): `workout.belowHeader`, `workout.keypadShortcut`, `summary.records`, `summary.badges`, `home.cards`, `history.cards`, `plan.sections`, `settings.moduleScreens`, `tabbar.tabs`.
- Moduł dostarcza manifest + komponenty dla slotów + własną logikę (w swoim folderze, z tymi samymi warstwami). **Rdzeń nie importuje żadnego modułu.** Dodanie modułu = nowy folder + wpis w rejestrze.
- Moduł może zależeć od `core` i od publicznego API innej funkcjonalności (`features/<x>/index.ts`), nigdy od jej wnętrza.

### 2.5 Publiczne API funkcjonalności
Każdy `features/<x>/index.ts` eksportuje tylko to, czego potrzebują inni (przypadki użycia, typy, komponenty ekranów). Import głębszych plików z zewnątrz jest błędem lintera.

### 2.6 Egzekwowanie granic
- `eslint-plugin-boundaries` (lub `dependency-cruiser`) w CI: domain ↛ application/infrastructure/presentation; application ↛ infrastructure/presentation; features ↛ wnętrze innych features; brak cykli (`import/no-cycle`).
- Test architektury w CI (dependency-cruiser) — złamanie reguły zależności = czerwony build.

## 3. Wszechobecny język (słownik)

Te same słowa w rozmowach, dokumentacji, kodzie i UI. Kod po angielsku, UI po polsku.

| Polski (UI, docs) | Kod | Znaczenie |
|---|---|---|
| Plan | `Plan` | zestaw dni treningowych użytkownika; jeden aktywny |
| Dzień planu / trening w planie | `PlanDay` | np. „Góra”; może przypadać na kilka dni tygodnia |
| Pozycja planu | `PlanItem` | ćwiczenie w dniu z seriami i zakresem |
| Trening (wykonany) | `Session` | jedno wykonanie treningu z datą i godziną |
| Ćwiczenie w treningu | `SessionExercise` | |
| Seria | `WorkingSet` / `WarmupSet` (wspólny typ `SetEntry`) | |
| Strona | `Side` (`both`/`left`/`right`) | L/P |
| Typ serii | `SetType` | weight_reps, reps_only, bodyweight, time, cardio |
| Rekord | `PersonalRecord` | |
| Odznaka | `Badge` | |
| Szacowany maks | `EstimatedOneRepMax` | |
| Moduł | `Module` | dodatek z flagą |
| Karta / sekcja | `Card`, `PlanSection` | element personalizacji ekranu |
| Propozycja | `Proposal` | zmiana planu czekająca na zgodę |
| Podpowiedź | `Hint` | powrót po przerwie, opuszczony dzień, wykres |
| Suplement, odhaczenie | `Supplement`, `SupplementLog` | |
| Przepis | `Recipe` | |
| Gotowy plan | `Program` | szablon z treści |

Nowe pojęcie = najpierw wpis w tej tabeli.

## 4. SOLID w Formie

- **S — jedna odpowiedzialność.** `logSet` tylko zapisuje serię i zwraca wynik; wykrywanie rekordu to osobna funkcja domeny `detectRecord`; haptyka i animacja to sprawa warstwy prezentacji reagującej na wynik. Ekran nie liczy objętości.
- **O — otwarte na rozszerzenia.** Nowy typ serii = nowa gałąź unii `SetType` + strategia `SetTypeBehavior` (pola, walidacja, objętość, rekord) zarejestrowana w mapie; nie dopisujemy `if` w pięciu miejscach. Moduły przez sloty (§2.4).
- **L — podstawialność.** Każda implementacja portu (`DrizzleSessionRepository`, `InMemorySessionRepository`) przechodzi **ten sam zestaw testów kontraktowych**.
- **I — małe interfejsy.** Przypadek użycia zależy tylko od metod, których używa (`SessionWriter` vs `SessionReader`), nie od „wszechmocnego repozytorium”.
- **D — odwrócenie zależności.** Domena i aplikacja definiują porty; infrastruktura je implementuje. `Clock` zamiast `Date.now()`, `IdGenerator` zamiast `uuidv7()` w logice.

## 5. Modelowanie domeny

- **Obiekty wartości** zamiast gołych liczb: `Weight` (wewnętrznie **całkowite gramy**, żeby uniknąć błędów zmiennoprzecinkowych; konwersja kg/lb tylko na granicy UI), `Reps`, `Duration`, `Distance`, `LocalDate`, `Percent`. Niezmienne, z walidacją w fabryce (`Weight.fromKg(22.5)` zwraca `Result`).
- **Identyfikatory z markerem typu** (branded types): `SessionId`, `ExerciseId` — kompilator nie pozwoli pomylić.
- **Unie dyskryminowane i wyczerpujący `switch`** (`assertNever`) dla `SetType`, `ProposalKind`, `ModuleId`.
- **Agregat `Session`** pilnuje niezmienników: seria należy do ćwiczenia w sesji, numeracja serii, rozgrzewka przed seriami roboczymi, sesja zakończona nie przyjmuje serii (poza trybem poprawki). Zmiany przez metody agregatu, nie przez grzebanie w polach.
- **Czas:** zapisujemy `instant` (UTC ms) + `localDate` treningu (dzień w strefie użytkownika w chwili startu) — tydzień, kalendarz i podpowiedzi liczą się po `localDate`.
- **Błędy domeny jako wartości:** `Result<T, DomainError>` (np. `{ ok: false, error: 'SessionAlreadyFinished' }`). Wyjątki tylko dla sytuacji naprawdę wyjątkowych (błąd programisty, awaria infrastruktury).
- **„Definiuj błędy tak, by nie istniały”** (Ousterhout): np. usunięcie nieistniejącej serii to no-op, nie wyjątek; formatowanie przyjmuje każdą poprawną wartość.

## 6. Czysty kod — reguły

### Nazwy
- Ujawniają intencję: `findLastSessionOfPlanDay`, nie `getData2`. Bez skrótów poza ogólnie znanymi (`id`, `url`, `kg`).
- Funkcje = czasowniki, wartości = rzeczowniki, booleany = `is/has/can/should`.
- Te same pojęcia tymi samymi słowami (słownik §3).

### Funkcje
- Robią jedną rzecz, na jednym poziomie abstrakcji. Wytyczna: ≤ 20–30 linii, ≤ 3 parametry (więcej → obiekt parametrów).
- Bez parametrów-flag (`save(set, true)`) — dwie funkcje albo obiekt opcji z nazwanymi polami.
- Rozdzielenie poleceń i zapytań: funkcja albo zmienia stan, albo zwraca dane.
- Bez ukrytych efektów ubocznych. Czyste funkcje w domenie; efekty na brzegach (infrastruktura, prezentacja).
- Wczesny powrót zamiast głębokich zagnieżdżeń; złożoność cyklomatyczna ≤ 10 (ESLint `complexity`).

### Komentarze
- Kod ma tłumaczyć „co”, komentarz „dlaczego” (np. odwołanie do decyzji: `// D-05: pola zostają puste, patrz docs/02`).
- Zero zakomentowanego kodu, zero `TODO` bez numeru w docs/16.

### Struktura
- Plik ≤ ~300 linii, komponent ≤ ~150 linii JSX — większe dzielimy (zapach: *Large Class*).
- Magiczne liczby → stałe nazwane albo tokeny (`DEFAULT_REST = Duration.minutes(6)`).
- DRY dotyczy **wiedzy**: jedna reguła w jednym miejscu (np. `planRules` współdzielone przez generator, walidator CI i ekran sprawdzenia planu). Podobny tekst w dwóch miejscach to jeszcze nie duplikacja — zasada trzech powtórzeń.
- Zasada skauta: zostawiaj kod czystszym, niż go zastałeś (małe poprawki w ramach zadania).

### Obsługa błędów
- Domena: `Result`. Infrastruktura: łapie wyjątki bibliotek i tłumaczy na błędy portu. Prezentacja: pokazuje spokojny stan błędu z docs/04 (nigdy surowy komunikat).
- Nigdy nie połykamy błędów po cichu — logujemy (Sentry, bez danych osobowych) albo zwracamy.

## 7. React Native — dobre praktyki dla Formy

- **Ekran = kompozycja.** Logika w hooku modelu widoku (`useSetEntryViewModel` zwraca stan i akcje), komponenty prezentacyjne bez logiki biznesowej, sterowane propsami.
- **Własność stanu:** dane trwałe → SQLite (źródło prawdy, odczyt przez live queries); stan efemeryczny UI (aktywne pole, bufor klawiatury) → Zustand/`useState`; dane serwerowe tylko w sync/treściach. Bez duplikowania tego samego stanu w dwóch miejscach.
- **`useEffect` tylko do synchronizacji z systemami zewnętrznymi**, nie do wyliczania danych pochodnych (te liczymy w renderze/`useMemo`).
- Stabilne callbacki i `memo` tam, gdzie mierzalnie pomagają (listy, klawiatura), nie odruchowo.
- Animacje na wątku UI (Reanimated worklets); żadnych animacji przez `setState` w pętli.
- Dostępność wbudowana od początku (`accessibilityLabel`, role, `accessibilityValue`), nie doklejana na końcu.
- Komponenty UI z `src/ui` nie znają domeny (przyjmują teksty i liczby), dzięki czemu są wielokrotnego użytku w apce, galerii i panelu web (tokeny).

## 8. Testy (Beck, Fowler, Feathers)

- **TDD obowiązkowe dla domeny i przypadków użycia:** najpierw test (czerwony), minimalny kod (zielony), refaktoryzacja. Przykłady z docs/09 są gotowymi przypadkami testowymi.
- **Piramida:** dużo szybkich testów jednostkowych (domena, aplikacja z fałszywkami), mniej integracyjnych (repozytoria na prawdziwym SQLite, endpointy Django na PostgreSQL), mało E2E (Maestro, 5 ścieżek).
- **Fałszywki zamiast mocków** dla portów; mocki tylko na granicach zewnętrznych (HTTP Apple, natywne moduły).
- **Testy kontraktowe portów:** jeden zestaw testów uruchamiany na każdej implementacji repozytorium.
- **FIRST:** szybkie, niezależne, powtarzalne (zero zależności od daty — `FixedClock`), samosprawdzające, pisane na czas.
- Nazwy testów opisują zachowanie: `it('keeps fields empty until quick-repeat is tapped')`. Struktura Given–When–Then.
- Testujemy zachowanie, nie implementację (żadnych testów prywatnych funkcji ani snapshotów całych ekranów).
- Pokrycie (cel, nie fetysz): domain ≥ 95%, application ≥ 90%, backend accounts/sync ≥ 90%. Okresowo testy mutacyjne (Stryker) dla `features/*/domain`.
- Błąd znaleziony ręcznie → najpierw test, który go odtwarza, potem poprawka.

## 9. Backend (Django) — dobre praktyki

- Struktura per aplikacja Django: `models.py` (dane + ograniczenia bazy), `services.py` (zapisy i logika biznesowa, transakcje), `selectors.py` (odczyty), `api.py` (Ninja: tylko walidacja wejścia/wyjścia, wywołanie serwisu/selektora), `schemas.py`, `tests/`.
- **Cienkie widoki i modele, logika w serwisach** (HackSoft). Bez logiki w sygnałach i w `save()`.
- **Integralność w bazie:** ograniczenia (`UniqueConstraint`, `CheckConstraint`), klucze obce, indeksy pod zapytania sync. Bazy nie traktujemy jak worka.
- Transakcje na granicy serwisu (`transaction.atomic`), idempotentne endpointy sync (UUID tworzone na urządzeniu, upsert).
- Typy: adnotacje wszędzie, mypy (django-stubs) w CI, ruff z szerokim zestawem reguł.
- Izolacja danych jako zasada projektowa: selektory zawsze przyjmują `user` jako pierwszy argument; brak „gołych” `Model.objects.all()` w API (test architektury: `import-linter` + test, że każdy endpoint ma test izolacji).
- Konfiguracja 12-factor (zmienne środowiskowe), jedna komenda uruchomienia, logi strukturalne (JSON) bez danych osobowych.
- Spójny format błędów API (`{ "error": { "code": "...", "message": "..." } }`) i wersjonowanie (`/api/v1/...`).
- Backend jest celowo „chudy”: przechowuje i synchronizuje. Logika produktu (rekordy, propozycje) żyje na telefonie — nie duplikujemy jej na serwerze (YAGNI), chyba że panel web będzie jej wymagał (wtedy wspólna implementacja w TS albo jasno zdefiniowany kontrakt).

## 10. Niezawodność danych (offline-first)

- **Seria nie może zginąć:** zapis do SQLite w transakcji, zanim UI pokaże ✓. Outbox w tej samej transakcji.
- Operacje idempotentne (powtórzony push nic nie psuje).
- Migracje bazy na telefonie: tylko w przód, testowane na kopii realnej bazy (fixture), z kopią bezpieczeństwa przed migracją.
- Każda zmiana schematu = migracja + test migracji + wpis w docs/07.

## 11. Proces i narzędzia

- **TypeScript:** `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`; zakaz `any` (`@typescript-eslint/no-explicit-any: error`), `ts-expect-error` tylko z opisem.
- **ESLint:** zasady Expo + `complexity: 10`, `max-params: 3`, `max-lines: 300`, `max-depth: 3`, `import/no-cycle`, `boundaries`, `react-hooks/exhaustive-deps`, `no-restricted-imports` (np. zakaz `Date.now` i `Math.random` w `domain/`), `@typescript-eslint/switch-exhaustiveness-check`.
- **Prettier** (formatowanie bez dyskusji), **husky + lint-staged** (lint i testy dotkniętych plików przed commitem), **commitlint** (Conventional Commits).
- **Python:** ruff (E, F, I, B, UP, SIM, DJ, PT, RUF…), mypy, pytest, import-linter (warstwy: api → services/selectors → models).
- **Git:** `main` zawsze zielony; praca na gałęziach `feat/sesja-05-trening`; małe commity; scalanie po zielonym CI i samoprzeglądzie (`/przeglad-kodu`). Wersje semantyczne aplikacji, tag przy każdym TestFlight.
- **ADR:** każda istotna decyzja techniczna w docs/02 (kontekst, decyzja, konsekwencje).
- **Pociski smugowe:** nowa funkcja najpierw jako cienki przekrój przez wszystkie warstwy (UI → przypadek użycia → domena → repozytorium), potem rozbudowa — zamiast budowania warstwy po warstwie w izolacji.

## 12. Przegląd kodu przed commitem (samokontrola Claude Code)

Przed każdym commitem (`/przeglad-kodu`):
- [ ] Reguła zależności zachowana; brak importu wnętrza innej funkcjonalności; brak cykli.
- [ ] Logika biznesowa w domenie/aplikacji, nie w komponencie ani w widoku Django.
- [ ] Nazwy zgodne ze słownikiem; funkcje małe; brak flag, magicznych liczb, zakomentowanego kodu.
- [ ] Testy napisane przed/z kodem; nowe zachowanie pokryte; testy zielone.
- [ ] Typy szczelne (bez `any`, bez wymuszonych rzutowań bez potrzeby).
- [ ] Błędy obsłużone zgodnie z §6; brak cichego połykania.
- [ ] Dostępność i i18n w nowym UI.
- [ ] Brak danych osobowych w logach; dane zdrowia nie trafiają do sync.
- [ ] Zapachy kodu (Fowler): długa funkcja, duża klasa, długa lista parametrów, rozbieżne zmiany, chirurgia śrutówką, zazdrość o funkcję, grupy danych, obsesja typów prostych, instrukcje switch rozsiane po kodzie — jeśli są, refaktoryzacja teraz albo wpis w docs/16.
- [ ] Dokumentacja zaktualizowana (docs/02, 07, 16), jeśli dotyczy.

## 13. Refaktoryzacja i dług techniczny

- Refaktoryzacja tylko przy zielonych testach, małymi krokami, każdy krok kompiluje się i przechodzi testy.
- „Nie toleruj wybitych szyb”: drobny bałagan naprawiamy od razu; większy — wpis w docs/16 „Znane problemy” z planem.
- Żadnych wielkich przepisań. Zmiana architektury = ADR + migracja stopniowa.

## 14. Pragmatyzm — kiedy NIE stosować na siłę

Najlepsze praktyki służą prostocie, nie odwrotnie (Beck: najprostsze, co może działać; YAGNI; KISS).
- **Nie tworzymy abstrakcji „na zapas”.** Port powstaje tylko, gdy: (a) chroni domenę przed frameworkiem/platformą, (b) jest potrzebny do testów, albo (c) są realnie dwie implementacje.
- **Nie dzielimy na siłę** prostych ekranów (np. Pomoc) na cztery warstwy — ekran statyczny może być tylko komponentem prezentacji.
- **Nie wprowadzamy wzorców bez problemu** (CQRS, event sourcing, DI kontenery, mikroserwisy — nie w tej skali).
- **Przedwczesna optymalizacja to zło**, ale wydajność ekranu serii i list mierzymy od początku, bo to rdzeń doświadczenia.
- Gdy reguła z tego dokumentu wyraźnie pogarsza czytelność w konkretnym miejscu — wybierz czytelność i zapisz dlaczego (komentarz albo docs/02).

Celem jest kod, który za rok Krystian (albo kolejna sesja Claude Code) zrozumie w minutę i zmieni bez strachu.

## 15. Projekt jako wizytówka (portfolio i rekruterzy)

Forma jest też projektem portfolio Krystiana. Rekruter i inżynier przeglądający repozytorium ma w 5 minut zobaczyć: przemyślaną architekturę, udokumentowane decyzje, testy, CI i dbałość o produkt.

### Co musi być w repozytorium
- **`README.md` w korzeniu jako strona projektu** (po angielsku, z krótką wersją PL): jedno zdanie o produkcie, zrzuty ekranu i GIF z apki, „Highlights” (offline-first z synchronizacją, Clean Architecture z egzekwowanymi granicami, system modułów jako wtyczek, design system, natywne iOS: widżety/Live Activity/Watch, rozpoznawanie mowy na urządzeniu), diagram architektury, stack, jak uruchomić, linki do ADR i dokumentacji, odznaki CI i pokrycia testami.
- **Diagramy C4 w Mermaid** (`docs/architecture/`): kontekst systemu (użytkownik, iPhone, Watch, API, Apple), kontenery (apka mobilna, watch, widżety, API Django, PostgreSQL, panel web), komponenty apki mobilnej (warstwy i funkcjonalności), przepływ synchronizacji (sekwencja push/pull), cykl życia treningu.
- **ADR w formacie MADR** (`docs/adr/0001-*.md`): kontekst, rozważane opcje, decyzja, konsekwencje. Od Sesji 1 każda decyzja techniczna to osobny plik ADR; `docs/02_DECYZJE.md` zostaje spisem treści i decyzjami produktowymi. Pierwsze ADR-y: wybór Expo zamiast natywnego SwiftUI (z uczciwym omówieniem kompromisów i ograniczenia Windows), offline-first z outboxem, Clean Architecture z pionowymi wycinkami, moduły jako wtyczki przez sloty, wagi jako całkowite gramy, Django Ninja i chudy backend, reguły zamiast AI w logice planu, rozpoznawanie mowy na urządzeniu.
- **CI widoczne i zielone:** lint, typecheck, testy, test architektury (granice), walidacja treści, raport pokrycia (np. Codecov), build backendu w Dockerze.
- **Historia commitów czytelna:** Conventional Commits, małe kroki, gałęzie i PR-y z opisami (nawet przy pracy solo — PR to dokumentacja zmiany).
- **`CHANGELOG.md`** generowany z commitów, wersje i tagi przy każdym TestFlight.
- **Studium przypadku** (`docs/CASE_STUDY.md`, Sesja 17): problem (zapisywanie treningów, irytujące apki), badania, ranking priorytetów, decyzje projektowe, architektura, trudne problemy i ich rozwiązania (offline sync, klawiatura serii, polski głos bez Siri, Watch z Windowsa), wyniki, czego się nauczyłem.
- **Demo:** krótkie wideo (60–90 s) z iPhone'a: start treningu, zapis serii, podsumowanie, personalizacja, zegarek.

### Czego w publicznym repo NIE może być
- Sekretów (klucze Apple .p8, `.env`, DSN-y) — tylko w zmiennych środowiskowych/EAS secrets; skan sekretów w CI (gitleaks).
- Danych osobowych testerów: plan seedowy w repo jest **przykładowy**, prawdziwe dane tylko na koncie danej osoby. Bez imion, e-maili i zrzutów z prawdziwą historią.
- Treści z niejasną licencją (zdjęcia ćwiczeń tylko z free-exercise-db/Unlicense albo własne).
- Licencja projektu: wybrać świadomie (np. MIT dla kodu, a treści/opisy ćwiczeń z zastrzeżeniem) — decyzja w ADR.

### Poziom, który pokazujemy
Kod ma wyglądać jak w dobrym zespole produktowym: każdy plik ma oczywiste miejsce, każda decyzja ma uzasadnienie, każde zachowanie ma test, a produkt jest dopracowany jak u Apple. To jest główny argument w rozmowie rekrutacyjnej: „zbudowałem i wydałem w App Store aplikację, z której ktoś naprawdę korzysta, i potrafię wyjaśnić każdą decyzję”.

## 16. Poziom solidnego mida / seniora — co to znaczy w praktyce

Senior różni się od juniora nie liczbą wzorców, tylko tym, że **myśli o całym cyklu życia systemu i świadomie wybiera kompromisy**. W Formie widać to tak:

### Decyzje i kompromisy
- Przy każdej większej funkcji najpierw krótki **dokument projektowy** (`docs/design/NNN-nazwa.md`, 1–2 strony): problem, wymagania, rozważane opcje z wadami i zaletami, wybór, ryzyka, plan testów. Potem ADR z decyzją. Dotyczy: synchronizacji, wpisu serii, generatora planu, głosu, zegarka, personalizacji kart.
- Kompromisy nazywane wprost (np. „last-write-wins jest prostsze niż CRDT; akceptujemy ryzyko utraty edycji przy równoczesnej zmianie na dwóch urządzeniach, bo jeden użytkownik rzadko edytuje to samo na dwóch urządzeniach naraz”).

### Wydajność jako wymaganie
- Budżety z docs/18 traktujemy jak testy: przekroczenie = błąd do naprawy przed wydaniem. Pomiar przed i po optymalizacji, decyzje optymalizacyjne z liczbami w PR.

### Jakość operacyjna (produkcja, nie tylko kod)
- **Obserwowalność:** Sentry (błędy i wydajność) w apce i backendzie, logi strukturalne, identyfikator żądania przez całe API, metryki: odsetek sesji bez awarii (cel ≥ 99,5%), czas startu, czas zapisu serii, błędy synchronizacji.
- **Budżety wydajności** sprawdzane przed wydaniem (docs/15 §4) — pomiar, nie wrażenie.
- **Wydania:** wersjonowanie semantyczne, kanały EAS Update (preview → production), TestFlight przed App Store, możliwość szybkiego wycofania aktualizacji JS, notatki wydania z CHANGELOG.
- **Flagi funkcji:** moduły już są flagami; dodatkowo zdalna flaga awaryjna (prosty endpoint konfiguracji) do wyłączenia wadliwej funkcji bez wydania.
- **Migracje:** wstecznie zgodne zmiany API (stare wersje apki działają z nowym backendem przez min. 2 wersje), migracje bazy w dwóch krokach przy zmianach niekompatybilnych (expand → migrate → contract).
- **Kopie i odtwarzanie:** codzienne kopie, comiesięczny test odtworzenia, krótki runbook (`docs/runbooks/`): „baza niedostępna”, „masowe błędy synchronizacji”, „wyciek klucza”.
- **Bezpieczeństwo:** prosty model zagrożeń (STRIDE w 1 stronie) dla auth, sync i udostępniania planów; rate limiting; rotacja kluczy; zależności skanowane w CI.
- **Kontrakt API:** OpenAPI jako źródło prawdy, klient generowany, testy kontraktowe/property-based endpointów (np. schemathesis) w CI backendu.

### Kod, który skaluje się na zespół
- Każdy pakiet i funkcjonalność ma krótki README (po co, publiczne API, jak testować).
- Spójne wzorce w całym repo — nowa osoba (albo nowa sesja Claude Code) zgaduje, gdzie co jest.
- Rejestr długu technicznego (docs/16) z priorytetem i planem, nie tylko listą żali.
- Przeglądy kodu przez PR nawet przy pracy solo; opis PR: co, dlaczego, jak testowane, zrzuty ekranu.

### Własne zrozumienie (najważniejsze przy rekrutacji)
Projekt jest wiarygodny w portfolio tylko wtedy, gdy Krystian **rozumie i potrafi obronić** każdą decyzję. Dlatego:
- Na końcu każdej sesji Claude Code dopisuje w docs/16 sekcję **„Do zrozumienia”**: 3–5 najważniejszych decyzji i technik z tej sesji, każda w 2–3 zdaniach (co, dlaczego, jaka była alternatywa), plus pytania, które mógłby zadać rekruter.
- Krystian czyta kod i ADR-y z każdej sesji; jeśli czegoś nie rozumie — prosi o wyjaśnienie, zanim przejdzie dalej.
- Trudne fragmenty (sync, maszyna stanów klawiatury, generator planu) warto raz napisać lub zmodyfikować samodzielnie, z Claude Code jako recenzentem.
- `docs/CASE_STUDY.md` pisany na bieżąco (notatki po sesjach), a nie na końcu z pamięci.
