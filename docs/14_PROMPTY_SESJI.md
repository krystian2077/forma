# 14 — Prompty sesji

Każdy prompt wklejasz na start sesji w Claude Code (w folderze `D:\forma`). Prompty są długie celowo — dają pełny kontekst. Na koniec sesji zawsze `/koniec-sesji`.

Wspólny wstęp jest już w każdym prompcie. Jeśli sesja się urwie, użyj promptu „Kontynuacja” na dole.

---

## Sesja 1 — Monorepo, design system, szkielet nawigacji

```
Budujemy aplikację Forma (iOS, Expo/React Native). Przeczytaj najpierw w całości: CLAUDE.md, docs/17_ZASADY_INZYNIERSKIE.md, docs/18_WYDAJNOSC.md, docs/01_PRODUKT.md, docs/02_DECYZJE.md, docs/03_DESIGN_SYSTEM.md, docs/05_NAWIGACJA.md, docs/08_ARCHITEKTURA_I_STACK.md, docs/10_ANIMACJE_HAPTYKA.md i docs/13_PLAN_BUDOWY.md (Sesja 1). Obejrzyj też kilka obrazów referencyjnych: makieta/ekrany/01_Trening/Main.png, Seria.png, 04_Ustawienia/Ustawienia.png, 17_*/UstawieniaTrening.png, 18_*/MainDodajKarte.png oraz ich pliki .html (tam są dokładne wartości CSS).

Zadanie: Sesja 1 z docs/13 — monorepo, design system i szkielet nawigacji.

Wymagania:
1. Sprawdź w dokumentacji Expo najnowsze stabilne SDK i użyj go (npx create-expo-app@latest z TypeScriptem i Expo Router). Pakiety Expo instaluj przez npx expo install. Pracuję na Windowsie (PowerShell), iOS buduję przez EAS Build.
2. Zrób monorepo pnpm (apps/mobile, packages/design, packages/api, backend/, content/) zgodnie z docs/08.
3. W packages/design wpisz WSZYSTKIE tokeny z docs/03 i docs/10 (8 akcentów z onAccent, motyw ciemny czarny/grafit i jasny, typografia Inter z letterSpacing w pt, odstępy, radiusy, efekty, sprężyny).
4. Zbuduj komponenty z docs/03 §7 w apps/mobile/src/ui. Odwzoruj makietę piksel w piksel (px z makiety = pt). Karty z gradientem i cienką krawędzią, szkło z rozmyciem, przycisk główny z nakładką gradientu i poświatą akcentu, borderCurve 'continuous'. Przełączniki i segmenty natywne przez @expo/ui (sprawdź aktualne API), ikony SF Symbols przez expo-symbols.
5. Pływający szklany TabBar z docs/03 §6.3, z dynamiczną 4. zakładką (na razie ukrytą).
6. Ekran app/(dev)/gallery.tsx: wszystkie komponenty we wszystkich stanach, przełącznik 8 akcentów i motywu na górze. Dostępny tylko w buildzie deweloperskim.
7. Zakładki Trening/Plan/Historia na razie jako prawdziwe puste stany (StartBezPlanu i HistoriaPusta z makiety), bez napisów TODO.
8. lib/haptics.ts i lib/format.ts (polskie liczby: przecinek, spacja tysięcy, ×, –) z testami jest.
9. Architektura wg docs/17 §2.2 (core, features/<x>/{domain,application,infrastructure,presentation}, modules, platform, ui, composition) z egzekwowaniem granic (eslint-plugin-boundaries + dependency-cruiser, test architektury w CI). TypeScript strict+ i reguły ESLint z docs/17 §11, Prettier, husky + lint-staged, commitlint, gitleaks, GitHub Actions. core/domain: Weight (całkowite gramy), Reps, Duration, LocalDate, Result, branded Id — metodą TDD. eas.json (development/preview/production), app.config.ts.
9a. Repo jako wizytówka portfolio (docs/17 §15): README.md po angielsku (szkielet strony projektu), docs/adr/ z ADR-ami w formacie MADR przeniesionymi z docs/02 (T-01…T-16), docs/architecture/ z diagramami C4 (kontekst, kontenery) w Mermaid, CHANGELOG.md, propozycja licencji jako ADR.
10. Podgląd lokalny od pierwszego dnia (docs/00 §8): skrypty w głównym package.json — `pnpm dev:mobile` (Expo, z opcją --tunnel), `pnpm dev:api` (od Sesji 2), `pnpm dev` (oba), plik `apps/mobile/.env.example` z EXPO_PUBLIC_API_URL. Sprawdź, czy na tym etapie wystarczy Expo Go; jeśli nie — development build. Na koniec podaj mi dokładne komendy: development build (eas build), uruchomienie na iPhonie i co zrobić, gdy telefon nie łączy się z komputerem.

Najpierw pokaż plan w punktach (todo) i poczekaj na moją akceptację. Potem pracuj etapami, po każdym uruchamiaj typecheck, lint i testy. Jakość ma być jak w aplikacji od Apple — żadnych skrótów w wyglądzie — a kod na poziomie, którym pochwalę się przed rekruterem. Na koniec porównaj galerię z PNG makiety i wypisz różnice, które zostały.
```

## Sesja 2 — Backend

```
Kontynuujemy Formę. Przeczytaj CLAUDE.md, docs/17_ZASADY_INZYNIERSKIE.md, docs/18_WYDAJNOSC.md, docs/10_ANIMACJE_HAPTYKA.md (sekcja „Animacje w całej aplikacji”), docs/16_POSTEP.md, docs/07_MODEL_DANYCH.md (całość), docs/08 §4, docs/12_PRYWATNOSC_BEZPIECZENSTWO_APPSTORE.md, docs/11 (schematy treści) i docs/13 Sesja 2.

Zadanie: backend Django 5 + Django Ninja + PostgreSQL wg Sesji 2.
- uv, ruff, pytest, Docker Compose z PostgreSQL 16 lokalnie (Windows + Docker Desktop).
- Aplikacje: accounts (Sign in with Apple: weryfikacja identity tokenu przez JWKS Apple, konto po `sub`, JWT access 15 min / refresh 60 dni z rotacją, usuwanie konta z wywołaniem Apple revoke), sync (push/pull z server_seq, last-write-wins, miękkie usuwanie, paczki po 200), training (modele lustrzane do SQLite z docs/07), content (Exercise, Program, endpointy z wersjonowaniem, komendy import_exercises i load_programs), sharing (tokeny planów).
- Każdy endpoint filtruje po zalogowanym użytkowniku. Testy izolacji danych dla każdego endpointu, testy auth z mockiem JWKS, testy sync (konflikty, usuwanie, paginacja kursora).
- OpenAPI i wygenerowany klient TypeScript w packages/api (wybierz openapi-typescript albo orval, uzasadnij w docs/02).
- Dockerfile produkcyjny, instrukcja wdrożenia na serwer w UE (zaproponuj Railway region EU albo Hetzner — opisz oba, ja wybiorę), Sentry, kopie bazy.
- Układ aplikacji Django: models / services / selectors / api / schemas (HackSoft, docs/17 §9), import-linter, mypy z django-stubs, wersjonowanie /api/v1, spójny format błędów.
- ADR-y dla decyzji (generator klienta, hosting, JWT) w docs/adr/, diagram sekwencji synchronizacji w docs/architecture/.
- Skrypt `pnpm dev:api` w głównym package.json (docker compose up -d + migracje + runserver na 0.0.0.0:8000), instrukcja podłączenia iPhone'a do lokalnego backendu (IP komputera, zapora Windows) w docs/00 §8.
- backend/README.md z komendami.

Każdy ekran od razu z animacjami z docs/10 i w budżetach z docs/18. Najpierw plan (todo) do akceptacji. Testy muszą być zielone, pokrycie accounts i sync ≥ 90%.
```

## Sesja 3 — Dane w apce, logowanie, rejestry

```
Kontynuujemy Formę. Przeczytaj CLAUDE.md, docs/17_ZASADY_INZYNIERSKIE.md, docs/18_WYDAJNOSC.md, docs/10_ANIMACJE_HAPTYKA.md (sekcja „Animacje w całej aplikacji”), docs/16_POSTEP.md, docs/07 (całość), docs/06 §1–3, docs/08 §2–3 i docs/13 Sesja 3.

Zadanie: warstwa danych w apce.
- expo-sqlite + Drizzle ORM: schemat z docs/07, migracje (drizzle-kit), useMigrations przy starcie, WAL, indeksy. Repozytoria w src/db/repos z testami (zapis serii w transakcji razem z sumą sesji).
- src/sync: outbox w tej samej transakcji, worker push/pull z kursorem, backoff, NetInfo, synchronizacja przy powrocie do apki. Dane zdrowotne i zdjęcia NIGDY w outbox (test).
- Auth: expo-apple-authentication (natywny przycisk) → POST /api/auth/apple, tokeny w expo-secure-store, automatyczne odświeżanie, wylogowanie.
- Rejestr ustawień (src/settings/registry.ts) i modułów (src/modules/registry.ts, manifesty 19 modułów z docs/06, ModuleGate, system slotów powierzchni), zestawy Prosty/Na siłownię/Wszystko.
- ThemeProvider czyta akcent/motyw/tło z ustawień (natychmiast przy starcie, bez mignięcia).
- i18next: pl.json (domyślny) i en.json, wszystkie teksty dotychczasowych ekranów przeniesione.
- Sentry bez danych osobowych (docs/02 T-09), granice błędów, pigułka „Offline · wszystko zapisuje się na telefonie”.
- Ekran Powitanie (makieta/ekrany/08_*/Powitanie.png) z prawdziwym logowaniem.

Każdy ekran od razu z animacjami z docs/10 i w budżetach z docs/18. Najpierw plan (todo). Po skończeniu napisz mi scenariusz testu na iPhonie (logowanie, zapis offline, synchronizacja, ponowne logowanie).
```

## Sesja 4 — Treści

```
Kontynuujemy Formę. Przeczytaj CLAUDE.md, docs/17_ZASADY_INZYNIERSKIE.md, docs/18_WYDAJNOSC.md, docs/10_ANIMACJE_HAPTYKA.md (sekcja „Animacje w całej aplikacji”), docs/16_POSTEP.md, docs/11 (całość), docs/07 (ćwiczenia, programy), docs/09 §6.1 i §7, docs/03 §9 (mapa mięśni) i docs/13 Sesja 4. Obejrzyj makieta/ekrany/09_*/Biblioteka.png i CwiczenieBiblioteka.png.

Zadanie:
1. content/scripts/import_free_exercise_db.py: pobierz free-exercise-db (licencja Unlicense), zmapuj mięśnie i sprzęt na nasze listy, wygeneruj szkice JSON (draft: true).
2. 15 ćwiczeń przykładowego planu (docs/11) przygotuj ręcznie i dokładnie (polskie nazwy, aliasy potoczne, technika: start, 3–5 kroków, błędy; zamienniki). Potem ok. 150 najpopularniejszych ćwiczeń siłowni/hantli/masy ciała z opisami roboczymi (reviewed_by: null). Opisy pisz własnymi słowami.
3. JSON Schema i walidacja w CI.
4. 9 planów z docs/11 jako JSON + walidator reguł jakości (Python i TS w domain/planRules.ts, ta sama logika, testy).
5. Seed przykładowego planu (content/seed/example_5day_plan.json + komenda manage.py seed_user_plan).
6. W apce: pobieranie treści do SQLite z wersjonowaniem; wyszukiwarka w domain/search (normalizacja polskich znaków, aliasy, trigramy, tolerancja literówek) z testami.
7. Komponent BodyMap: własny, porządny SVG (przód i tył, 19 mięśni z docs/07), kolory z docs/03, czytelny w 40, 70 i 120 pt — to element premium, ma wyglądać lepiej niż w makiecie. ExerciseThumb na jego bazie.

Każdy ekran od razu z animacjami z docs/10 i w budżetach z docs/18. Najpierw plan (todo). Na koniec pokaż mi w galerii BodyMap w różnych rozmiarach i przykładowe wyniki wyszukiwania.
```

## Sesja 5 — Trening (rdzeń)

```
Kontynuujemy Formę. To najważniejsza sesja całego projektu. Przeczytaj CLAUDE.md, docs/17_ZASADY_INZYNIERSKIE.md, docs/18_WYDAJNOSC.md, docs/10_ANIMACJE_HAPTYKA.md (sekcja „Animacje w całej aplikacji”), docs/16_POSTEP.md, docs/04 sekcja A (całość, szczególnie A3), docs/09 §1 (algorytm wpisu serii — każdy punkt), docs/06 §1 (moduły quickRepeat, machineSetting, restTimer), docs/10 (animacje #1–4, #7, #18 i haptyka), docs/05 (przepływ treningu, przerwany trening) i docs/13 Sesja 5. Obejrzyj DOKŁADNIE makieta/ekrany/01_Trening/Main.png, Wybor.png, Seria.png, SeriaLP.png, Timer.png i ich pliki HTML.

Zadanie: Sesja 5 — Main, Wybor, Seria (z L/P), Timer.
- Logika wpisu serii jako czyste funkcje w src/domain/workout z ≥ 40 testami (wszystkie przypadki z docs/09 §1: zastępowanie pierwszą cyfrą, przecinek, limity, „Dalej: powtórzenia”, L/P, rozgrzewka, edycja, usuwanie z Cofnij, Jak seria N, Jak ostatnio, pominięcie).
- Stan sesji: Zustand + natychmiastowy zapis każdej serii do SQLite; odtworzenie po zabiciu apki.
- Ekran serii ma być natychmiastowy: zero opóźnień przy dotknięciu klawisza, animacje na wątku UI (Reanimated), żadnych przeskoków układu.
- expo-keep-awake w trakcie treningu (ustawienie), licznik czasu, przesuwanie między ćwiczeniami gestem.
- Timer przerwy jako moduł (domyślnie wyłączony), koniec = 3 wibracje.
- Karta „Trwa trening” na Main i powrót do treningu.
- Wierne odwzorowanie PNG — porównuj na bieżąco.

Każdy ekran od razu z animacjami z docs/10 i w budżetach z docs/18. Najpierw plan (todo) do akceptacji. Na koniec daj mi scenariusz testu na iPhonie: pełny trening poniedziałkowy z przykładowego planu (5 ćwiczeń × 3 serie) + czwartek z przysiadem bułgarskim L/P + zabicie apki w połowie.
```

## Sesja 6 — Podsumowanie i Historia

```
Kontynuujemy Formę. Przeczytaj CLAUDE.md, docs/17_ZASADY_INZYNIERSKIE.md, docs/18_WYDAJNOSC.md, docs/10_ANIMACJE_HAPTYKA.md (sekcja „Animacje w całej aplikacji”), docs/16_POSTEP.md, docs/04 sekcje A6, A7, C, K2, K3, docs/09 §2, §3, §4, §10, docs/10 (#5, #7, #13) i docs/13 Sesja 6. Obejrzyj PNG i HTML: 01_Trening/Podsumowanie, Dostosuj; 03_Historia-i-postepy/*; 11_*/PierwszyTrening, HistoriaPusta; 20_*/TreningPoprawka; 02_Plan/Cwiczenie.

Zadanie: Sesja 6 — podsumowanie po treningu z personalizacją sekcji, silnik rekordów i odznak (z pełnym przeliczaniem przy poprawce), Historia (kalendarz, karta przypiętego ćwiczenia, lista), szczegóły treningu, poprawianie zakończonego treningu, Rekordy, karta ćwiczenia z wykresami (Skia, własne komponenty).
Testy domeny: rekordy (remisy, L/P, rozgrzewka), tydzień do tygodnia, „3 × 12”, odznaki.
Każdy ekran od razu z animacjami z docs/10 i w budżetach z docs/18. Najpierw plan (todo). Wygląd 1:1 z makietą.
```

## Sesja 7 — Plan i biblioteka

```
Kontynuujemy Formę. Przeczytaj CLAUDE.md, docs/17_ZASADY_INZYNIERSKIE.md, docs/18_WYDAJNOSC.md, docs/10_ANIMACJE_HAPTYKA.md (sekcja „Animacje w całej aplikacji”), docs/16_POSTEP.md, docs/04 sekcja B i J (ZamienCwiczenie) oraz U (BibliotekaBrak), docs/05 (przepływy planu), docs/07 (plany, archiwum), docs/09 §6.8 i docs/13 Sesja 7. Obejrzyj PNG i HTML z 02_Plan/* i 09_Biblioteka-*/*, 10_*/ZamienCwiczenie, 20_*/BibliotekaBrak.

Zadanie: Sesja 7 — zakładka Plan, edycja dnia (przeciąganie, steppery, typ serii, L/P, przerwa), biblioteka (FlashList, wyszukiwarka z Sesji 4, chipy, „w planie”), karta ćwiczenia z biblioteki, dodawanie do planu, własne ćwiczenie, brak wyników, katalog gotowych planów, szczegóły planu („Weź dzień”, „Użyj całego planu” z archiwizacją), zamiana ćwiczenia w trakcie treningu (tylko dziś / na stałe).
Każdy ekran od razu z animacjami z docs/10 i w budżetach z docs/18. Najpierw plan (todo). Wygląd 1:1, przeciąganie płynne z haptyką.
```

## Sesja 8 — Onboarding, Ja, Ustawienia, Moduły, Konto → TestFlight

```
Kontynuujemy Formę. Przeczytaj CLAUDE.md, docs/17_ZASADY_INZYNIERSKIE.md, docs/18_WYDAJNOSC.md, docs/10_ANIMACJE_HAPTYKA.md (sekcja „Animacje w całej aplikacji”), docs/16_POSTEP.md, docs/04 sekcje D, E, K oraz U (UsunKonto, Pomoc), docs/05 (onboarding), docs/06 (całość), docs/09 §5 i §9, docs/12, docs/15 i docs/13 Sesja 8. Obejrzyj PNG i HTML z 04_Ustawienia/*, 08_*/*, 14_*/*, 15_*/*, 16_*/*, 17_*/*, 20_*/UsunKonto i Pomoc, 11_*/SyncBlad, 12_*/WibracjeRuch.

Zadanie: Sesja 8 — pełny onboarding z trzema ścieżkami (generator treningu „na teraz” z docs/09 §5, parser wklejonego planu z docs/09 §9 z testem z makiety i ≥ 30 innymi przykładami; zdjęcie kartki zostaw na Sesję 12 — przycisk ukryj), Ja, wszystkie Ustawienia z rejestru, wyszukiwarka ustawień z synonimami, Wygląd z 8 kolorami na żywo, Wibracje i ruch, Przypomnienia (lokalne powiadomienia, zgoda przy pierwszym), Moduły z zestawami i stronami modułów, Dostępność, Konto (eksport/import CSV lokalnie, usuwanie konta), Pomoc, „Przywróć prosty układ”, stan błędu synchronizacji.
Na koniec: przejdź checklistę docs/15 dla wszystkich ekranów Etapu 1, popraw braki i przygotuj build do TestFlight (podaj mi komendy eas build i eas submit oraz co kliknąć w App Store Connect, żeby dodać testera).
Każdy ekran od razu z animacjami z docs/10 i w budżetach z docs/18. Najpierw plan (todo).
```

## Sesja 9 — Personalizacja i typy serii

```
Kontynuujemy Formę. Przeczytaj CLAUDE.md, docs/17_ZASADY_INZYNIERSKIE.md, docs/18_WYDAJNOSC.md, docs/10_ANIMACJE_HAPTYKA.md (sekcja „Animacje w całej aplikacji”), docs/16_POSTEP.md (w tym uwagi z TestFlight!), docs/06 §4 (całość), docs/04 sekcje B1–B3, C1, C6, H, J, R, docs/09 §1 (typy serii), §2 (e1RM), §7, §11, docs/10 (#8) i docs/13 Sesja 9. Obejrzyj PNG i HTML z 10_*, 18_*, 23_*, 24_*, 06_*/Bilans, 07_*/*.

Zadanie: Sesja 9 — wspólny mechanizm kart (edycja, drżenie, przeciąganie, Mała/Duża, limit 4, galeria z polecanymi, karta włącza moduł) na ekranie głównym, w Historii i w Planie (sekcje + widok Tydzień z przeciąganiem), typy serii (czas, masa ciała z obciążeniem/gumą, same powtórzenia, cardio), superserie i obwody, szacowany maks, Bilans ze spostrzeżeniami, talerze, notatka do treningu, miesiąc w skrócie.
Najpierw uwzględnij uwagi z docs/16, potem plan (todo).
```

## Sesja 10 — Inteligencja

```
Kontynuujemy Formę. Przeczytaj CLAUDE.md, docs/17_ZASADY_INZYNIERSKIE.md, docs/18_WYDAJNOSC.md, docs/10_ANIMACJE_HAPTYKA.md (sekcja „Animacje w całej aplikacji”), docs/16_POSTEP.md, docs/09 §6 (całość), docs/11 §2 (reguły jakości), docs/04 sekcje B (PlanDlaMnie, PlanGotowy, Propozycje), E (OnbPlanPodglad), S, docs/06 (smartPlan, sekcje Planu) i docs/13 Sesja 10. Obejrzyj PNG z 09_*/PlanDlaMnie, PlanGotowy, Propozycje, 15_*/*, 21_*/*, 24_*/PlanGotowySekcje.

Zadanie: generator planu z walidacją i „dlaczego”, dopasowanie gotowego planu na żywo, moduł Inteligentny plan (progresja, zastój, lżejszy tydzień, przegląd, zamiana) z ekranem Propozycje i cofaniem, podpowiedzi (powrót po przerwie, opuszczony dzień, wykres przy ćwiczeniu) z ustawieniami, sekcje Następny trening i Postęp planu.
Testy: wszystkie kombinacje generatora przechodzą walidację; symulacja 12 tygodni danych z oczekiwanymi propozycjami. Zasada: nic nie zmienia planu bez zgody, nic nie wyskakuje.
Każdy ekran od razu z animacjami z docs/10 i w budżetach z docs/18. Najpierw plan (todo).
```

## Sesja 11 — Suplementy, przepisy, ciało, udostępnianie

```
Kontynuujemy Formę. Przeczytaj CLAUDE.md, docs/17_ZASADY_INZYNIERSKIE.md, docs/18_WYDAJNOSC.md, docs/10_ANIMACJE_HAPTYKA.md (sekcja „Animacje w całej aplikacji”), docs/16_POSTEP.md, docs/04 sekcje T, C5, L (UdostepnijPlan), docs/07 (suplementy, przepisy, pomiary, shared_plans), docs/09 §12–13, docs/12 (zdjęcia tylko lokalnie) i docs/13 Sesja 11. Obejrzyj PNG i HTML z 19_*/*, 03_*/Pomiary, 04_*/WagaEdycja, 12_*/UdostepnijPlan.

Zadanie: moduł Suplementy (4. zakładka, odhaczanie, seria dni, zapas, przypomnienia), Moje przepisy (lista, szczegóły z przeliczaniem porcji, tryb gotowania z minutnikiem i keep-awake, dodawanie z parserem wklejonego przepisu), Pomiary (waga, zdjęcia sylwetki tylko lokalnie), udostępnianie planu (backend + link + QR + import kopii przez deep link).
Każdy ekran od razu z animacjami z docs/10 i w budżetach z docs/18. Najpierw plan (todo). Wygląd 1:1.
```

## Sesja 12 — iOS natywnie

```
Kontynuujemy Formę. Przeczytaj CLAUDE.md, docs/17_ZASADY_INZYNIERSKIE.md, docs/18_WYDAJNOSC.md, docs/10_ANIMACJE_HAPTYKA.md (sekcja „Animacje w całej aplikacji”), docs/16_POSTEP.md, docs/08 §5–6, docs/04 sekcja F, docs/02 (O-03), docs/12 (HealthKit) i docs/13 Sesja 12. Obejrzyj PNG z 06_*/PozaApka, Widzety, EkranBlokady.

Zadanie: sprawdź aktualną dokumentację expo-widgets, expo-app-intents, @bacons/apple-targets, bibliotek HealthKit dla RN i opisz decyzję w docs/02. Potem: widżety (mały, średni, duży, ekran blokady) zasilane JSON-em z App Group, Live Activity trwającego treningu (Dynamic Island), App Intents (Rozpocznij trening, Otwórz suplementy, szkielet „Zapisz serię głosem”), HealthKit na iPhonie (zapis treningu, waga z Zdrowia jako moduł, kroki do karty Aktywność — wszystko lokalnie, nigdy do sync, z testem), OCR zdjęcia kartki (Vision, lokalny moduł Expo w Swift) podpięty w onboardingu, alternatywne ikony w 8 kolorach.
Pamiętaj: pracuję na Windowsie — Swift kompiluje się tylko w EAS Build. Pisz kod natywny ostrożnie, małymi krokami, z logowaniem, i daj mi listę rzeczy do sprawdzenia na iPhonie po każdym buildzie.
Każdy ekran od razu z animacjami z docs/10 i w budżetach z docs/18. Najpierw plan (todo).
```

## Sesja 13 — Wpis głosem

```
Kontynuujemy Formę. Przeczytaj CLAUDE.md, docs/17_ZASADY_INZYNIERSKIE.md, docs/18_WYDAJNOSC.md, docs/10_ANIMACJE_HAPTYKA.md (sekcja „Animacje w całej aplikacji”), docs/16_POSTEP.md, docs/09 §8 (całość), docs/02 (D-20, O-02), docs/04 G (Glos) i docs/13 Sesja 13. Obejrzyj makieta/ekrany/07_*/Glos.png.

Zadanie: (1) spike — zaimplementuj cienką warstwę z 2–3 silnikami (SFSpeechRecognizer pl-PL na urządzeniu przez expo-speech-recognition; Whisper na urządzeniu przez whisper.rn albo whisper-kit-expo), przygotuj ekran testowy w (dev) do nagrywania zestawu fraz i mierzenia trafności i opóźnienia; zapisz wyniki i decyzję w docs/02. (2) parser parseSetUtterance z ≥ 80 testami (liczby słownie, „i pół”, „na”, „kilo”, strony, rozgrzewka, „tak samo”). (3) ekran Glos z potwierdzeniem, (4) intent dla Przycisku czynności.
Każdy ekran od razu z animacjami z docs/10 i w budżetach z docs/18. Najpierw plan (todo).
```

## Sesja 14 — Apple Watch

```
Kontynuujemy Formę. Przeczytaj CLAUDE.md, docs/17_ZASADY_INZYNIERSKIE.md, docs/18_WYDAJNOSC.md, docs/10_ANIMACJE_HAPTYKA.md (sekcja „Animacje w całej aplikacji”), docs/16_POSTEP.md, docs/04 sekcja F, docs/07 (zegarek, WatchConnectivity), docs/10 (zegarek) i docs/13 Sesja 14. Obejrzyj PNG z 05_Apple-Watch/* i 12_*/WatchSolo.

Zadanie: aplikacja watchOS w SwiftUI przez @bacons/apple-targets (typ watch): ekrany Start, Seria (Digital Crown do kg, duży „Zapisz” — minimum to Apple Watch SE, bez Double Tap), Przerwa, Przegląd, Koniec, komplikacja; HKWorkoutSession (tętno, kalorie — tylko lokalnie), WatchConnectivity w obie strony, moduł zegarek-bez-telefonu z kolejką offline. Kolory akcentu z apki.
[Jeśli mam dostęp do Maca: powiem Ci — wtedy możemy korzystać z symulatora i Xcode.]
Każdy ekran od razu z animacjami z docs/10 i w budżetach z docs/18. Najpierw plan (todo).
```

## Sesja 15 — Jakość premium

```
Kontynuujemy Formę. Przeczytaj CLAUDE.md, docs/17_ZASADY_INZYNIERSKIE.md, docs/18_WYDAJNOSC.md, docs/10_ANIMACJE_HAPTYKA.md (sekcja „Animacje w całej aplikacji”), docs/16_POSTEP.md, docs/15 (całość), docs/03 (jasny motyw, dostępność), docs/10 (cały katalog) i docs/13 Sesja 15.

Zadanie: jasny motyw na wszystkich ekranach (MainJasny.png jako wzór), pełny angielski, audyt dostępności (VoiceOver, Dynamic Type do AX3, kontrasty), pełny katalog animacji z trybami Spokojne/Bez, wydajność (pomiary startu i klatek, optymalizacje), testy E2E Maestro dla 5 ścieżek (pierwsze uruchomienie, trening, poprawka treningu, dodanie ćwiczenia do planu, personalizacja kart), przegląd każdego ekranu z PNG makiety.
Wynik: tabela w docs/16 — każdy ekran × checklista docs/15, z zaznaczeniem.
Każdy ekran od razu z animacjami z docs/10 i w budżetach z docs/18. Najpierw plan (todo).
```

## Sesja 16 — Panel w przeglądarce

```
Kontynuujemy Formę. Przeczytaj CLAUDE.md, docs/17_ZASADY_INZYNIERSKIE.md, docs/18_WYDAJNOSC.md, docs/10_ANIMACJE_HAPTYKA.md (sekcja „Animacje w całej aplikacji”), docs/16_POSTEP.md, docs/04 sekcja M, docs/07 (API), docs/03 i docs/13 Sesja 16. Obejrzyj makieta/ekrany/13_*/PanelWeb.png i PanelWeb.html.
Zadanie: apps/web w Next.js (App Router, TypeScript) na istniejącym API: Sign in with Apple (JS), Plan z kolumnami dni i przeciąganiem, gotowe plany, historia z wykresami, tokeny z packages/design. Wygląd 1:1 z PanelWeb.png. Wdrożenie (Vercel albo ten sam hosting).
Każdy ekran od razu z animacjami z docs/10 i w budżetach z docs/18. Najpierw plan (todo).
```

## Sesja 17 — App Store

```
Kontynuujemy Formę. Przeczytaj CLAUDE.md, docs/17_ZASADY_INZYNIERSKIE.md, docs/18_WYDAJNOSC.md, docs/10_ANIMACJE_HAPTYKA.md (sekcja „Animacje w całej aplikacji”), docs/16_POSTEP.md, docs/12 (cała checklista) i docs/13 Sesja 17.
Zadanie: przygotuj publikację: pomóż mi wybrać nazwę w sklepie (sprawdź dostępność i konflikty), strony polityki prywatności i regulaminu (PL/EN), etykiety prywatności, opisy PL/EN, słowa kluczowe, zrzuty ekranu generowane z apki (6,9" i 6,5"), ikonę finalną, notatki dla recenzenta, TestFlight zewnętrzny. Przejdź checklistę docs/12 punkt po punkcie.
Każdy ekran od razu z animacjami z docs/10 i w budżetach z docs/18. Najpierw plan (todo).
```

---

## Prompty pomocnicze

### Kontynuacja przerwanej sesji
```
Kontynuujemy sesję N Formy. Przeczytaj CLAUDE.md i docs/16_POSTEP.md (ostatni wpis), sprawdź git log i git status, przypomnij sobie zakres Sesji N z docs/13 i dokończ to, co zostało. Najpierw krótko wypisz, co zostało do zrobienia.
```

### Poprawki wyglądu ze zrzutu z iPhone'a
```
[przeciągnij zrzut z iPhone'a]
To jest ekran X na moim iPhonie. Porównaj go dokładnie z makieta/ekrany/<obszar>/<X>.png i <X>.html. Wypisz każdą różnicę (odstępy, rozmiary, kolory, fonty, zaokrąglenia, wyrównanie, ikony) i popraw wszystkie. Wartości bierz z HTML i z docs/03.
```

### Uwagi z TestFlight
```
Osoba testująca sprawdziła Formę. Uwagi: [wklej]. Przeczytaj CLAUDE.md, docs/01 i docs/02. Dla każdej uwagi: czy to błąd, zmiana wyglądu czy nowa funkcja; zaproponuj rozwiązanie zgodne z zasadami produktu (prosto, nic nie wyskakuje, dodatki jako moduły). Zapisz decyzje w docs/02 i plan w docs/16, potem — po mojej akceptacji — wdroż.
```

### Przegląd jakości jednego obszaru
```
/przeglad-jakosci <obszar, np. Trening>
```
