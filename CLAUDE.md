# CLAUDE.md — Forma

Ten plik czytasz na początku każdej sesji. To mapa projektu i zasady pracy. Szczegóły są w `docs/`.

## Czym jest Forma

Forma to aplikacja na iPhone'a (plus Apple Watch) do zapisywania treningów na siłowni. Ma być **prosta i szybka w trakcie treningu, a bogata w progres po treningu**. Pierwsza użytkowniczka testuje ją przez TestFlight. Apka jest darmowa dla wszystkich: bez reklam, bez wersji premium, bez limitów.

Standard wykonania: **ma wyglądać i działać jak aplikacja zrobiona przez Apple**. Premium, nowoczesna, intuicyjna, dopracowana w każdym pikselu. **Szybka i wydajna** (budżety w docs/18: start ≤ 1 s, reakcja w tej samej klatce, 120 Hz) i **płynnie animowana wszędzie** — każda zmiana stanu jest animowana sprężyście, z haptyką (docs/10, sekcja „Animacje w całej aplikacji”). Jeśli coś wygląda „jak tutorial z internetu”, to jest źle.

## Najważniejsze zasady produktu (nie łam ich nigdy)

1. **Nic nie wyskakuje.** Żadnych banerów, popupów, dymków z samouczkiem, sugestii do przeklikania, ocen apki, powiadomień, o które użytkownik nie prosił. Propozycje mają jedno miejsce: Plan → Propozycje.
2. **Prosta po instalacji, rozbudowa na życzenie.** Każdy dodatek to moduł albo ustawienie, które użytkownik sam włącza. Wyłączony moduł znika z ekranów całkowicie (nie jest wyszarzony), a jego dane zostają.
3. **Puste pola przy serii.** W trakcie treningu pola kg i powtórzeń są puste. Stare wyniki widać w Historii, a opcjonalnie w postaci „Jak seria 1” i małego wykresu.
4. **Rdzeń jest zawsze ten sam:** plan → trening (seria) → podsumowanie → historia. Moduły się do niego doklejają, nigdy go nie przebudowują.
5. **Apka proponuje, użytkownik decyduje.** Żadna inteligentna funkcja nie zmienia planu bez zgody. Każdą zmianę da się cofnąć.
6. **Offline-first.** Wszystko działa bez internetu. Telefon jest źródłem prawdy, serwer to kopia i synchronizacja.
7. **Dane z Apple Zdrowie i zdjęcia sylwetki nigdy nie trafiają na serwer.**

## Gdzie co jest

| Plik | Po co |
|---|---|
| `docs/00_JAK_ZACZAC.md` | Instalacja, konta, pierwsza sesja (dla człowieka) |
| `docs/01_PRODUKT.md` | Wizja, użytkownicy, priorytety, czego NIE robimy |
| `docs/02_DECYZJE.md` | Wszystkie podjęte decyzje z uzasadnieniem (ADR) |
| `docs/03_DESIGN_SYSTEM.md` | **Tokeny, kolory, typografia, komponenty — dokładne wartości** |
| `docs/04_EKRANY.md` | Specyfikacja każdego ekranu: zawartość, zachowanie, stany |
| `docs/05_NAWIGACJA.md` | Mapa ekranów, zakładki, przepływy |
| `docs/06_MODULY_USTAWIENIA_PERSONALIZACJA.md` | 19 modułów, drzewo ustawień, karty na ekranach |
| `docs/07_MODEL_DANYCH.md` | Encje, SQLite na telefonie, PostgreSQL, synchronizacja |
| `docs/08_ARCHITEKTURA_I_STACK.md` | Technologie, struktura repo, biblioteki |
| `docs/09_LOGIKA_I_INTELIGENCJA.md` | Algorytmy: rekordy, progresja, generator planu, podpowiedzi, parser |
| `docs/10_ANIMACJE_HAPTYKA.md` | Każda animacja i wibracja z parametrami |
| `docs/11_TRESCI_CWICZENIA_PLANY.md` | Baza ćwiczeń, gotowe plany, ich walidacja |
| `docs/12_PRYWATNOSC_BEZPIECZENSTWO_APPSTORE.md` | RODO, Apple, usuwanie konta, nazwa |
| `docs/13_PLAN_BUDOWY.md` | Etapy i sesje z kryteriami ukończenia |
| `docs/14_PROMPTY_SESJI.md` | Gotowe prompty startowe dla każdej sesji |
| `docs/15_JAKOSC_I_TESTY.md` | Testy, checklisty jakości „jak od Apple” |
| `docs/16_POSTEP.md` | **Dziennik postępu — aktualizuj na końcu każdej sesji** |
| `docs/18_WYDAJNOSC.md` | **Budżety wydajności i techniki: start ≤ 1 s, 120 Hz, animacje na wątku UI** |
| `docs/17_ZASADY_INZYNIERSKIE.md` | **Zasady kodu i architektury (Clean Architecture, SOLID, TDD, portfolio) — obowiązują zawsze** |
| `docs/adr/` | Decyzje techniczne w formacie MADR (od Sesji 1) |
| `docs/architecture/` | Diagramy C4 w Mermaid |
| `docs/21_ANALIZA_I_KIERUNEK.md` | Analiza konkurencji, opinii i badań; propozycje dalszych etapów |
| `docs/22_KONCEPCJA.md` | **Koncepcja: co wyróżnia Formę, jeden silnik, wyniki symulacji, kolejność** |
| `docs/23_AUDYT.md` | Pełny audyt 2.12.2026: co sprawdzono, wnioski, otwarte problemy |
| `docs/20_ZALACZNIK_TEKSTY_EKRANOW.md` | Wszystkie teksty i linki z makiety, ekran po ekranie |
| `makieta/ekrany/**.png` | **Obraz referencyjny każdego ekranu (110 ekranów)** |
| `makieta/ekrany/**.html` | Ten sam ekran jako statyczny HTML (dokładne style CSS) |
| `makieta/index.html` | Galeria wszystkich ekranów |

## Jak pracujesz w tym repo

- **Zanim zaczniesz ekran, otwórz jego PNG** (`makieta/ekrany/...`) i przeczytaj jego HTML. HTML ma dokładne wartości CSS (odstępy, rozmiary, kolory). Odwzoruj je w React Native wiernie. PNG to cel wizualny.
- Wartości bierz z `docs/03_DESIGN_SYSTEM.md` i z tokenów w kodzie (`packages/design`). **Nigdy nie wpisuj kolorów i odstępów na sztywno w komponentach ekranów.**
- Makieta to HTML 402×874 pt (iPhone 16 Pro / 17 Pro). Jednostka px w makiecie = pt w React Native.
- Ikony w makiecie to szkice. W apce używaj **SF Symbols** (`expo-symbols`) w odpowiedniku.
- Pasek statusu i Dynamic Island w makiecie to tylko rysunek. W apce zapewnia je system (safe area).
- Dane w makiecie (imiona, ciężary, daty) są przykładowe.
- Najpierw plan, potem kod. Przy większych zadaniach zrób listę kroków (todo), pracuj etapami, po każdym etapie uruchom typecheck, lint i testy.
- Po zakończeniu ekranu porównaj zrzut z symulatora/urządzenia z PNG z makiety (komenda `/porownaj`). Na Windowsie: porównaj z opisem w specyfikacji i poproś Krystiana o zrzut z iPhone'a.
- Każdy etap ma działać w podglądzie lokalnym na iPhonie (`pnpm dev`). Na koniec sesji podaj Krystianowi, czy trzeba nowego buildu EAS i co sprawdzić na telefonie.
- Na koniec sesji: zaktualizuj `docs/16_POSTEP.md` (co zrobione, co dalej, znane problemy) i zrób commit (komenda `/koniec-sesji`).
- Jeśli specyfikacja jest niejasna albo sprzeczna: wybierz rozwiązanie zgodne z zasadami produktu, zapisz decyzję w `docs/02_DECYZJE.md` jako „decyzja robocza” i zaznacz to w podsumowaniu sesji.
- Gdy biblioteka lub API mogło się zmienić (Expo, React Native, Apple), **sprawdź aktualną dokumentację**, zanim napiszesz kod. Nie zgaduj wersji. Expo ma swoje „skills” dla agentów: `docs.expo.dev/skills`.

## Stack (skrót, szczegóły w docs/08)

- **Mobile:** Expo (najnowsze stabilne SDK, w chwili pisania SDK 58 / React Native 0.88), TypeScript strict, Expo Router, Reanimated 4, Gesture Handler, expo-sqlite + Drizzle ORM, Zustand, expo-haptics, expo-symbols, expo-blur, @expo/ui (natywne kontrolki SwiftUI), Skia (wykresy), i18next.
- **iOS natywnie:** widżety i Live Activity (`expo-widgets` albo `@bacons/apple-targets` + SwiftUI), Apple Watch (SwiftUI przez `@bacons/apple-targets`), App Intents, HealthKit.
- **Backend:** Python 3.12+, Django 5, Django Ninja, PostgreSQL 16, pytest. Logowanie przez Apple → własne tokeny JWT.
- **Web (później):** Next.js na tym samym API.
- **Treści:** ćwiczenia i plany jako wersjonowane pliki JSON w `content/`.

## Zasady inżynierskie (skrót — pełne w docs/17)

To także projekt portfolio na poziomie **solidnego mida/seniora**: kod, architektura, decyzje i jakość operacyjna (obserwowalność, wydania, migracje, bezpieczeństwo) — docs/17 §15–16. Krystian musi rozumieć każdą decyzję: na końcu sesji zawsze sekcja „Do zrozumienia” w docs/16.

- **Clean Architecture z pionowymi wycinkami:** `src/features/<x>/{domain,application,infrastructure,presentation}`, wspólne jądro `src/core`, adaptery `src/platform`, design system `src/ui`, moduły-wtyczki `src/modules`, kompozycja `src/composition`. **Zależności tylko do środka**; domena bez React/Expo/Drizzle. Granice egzekwuje lint i test architektury w CI.
- **SOLID, czysty kod (Martin), TDD (Beck)** dla domeny i przypadków użycia; fałszywki zamiast mocków; testy kontraktowe portów.
- **Wszechobecny język** — słownik w docs/17 §3; te same nazwy w kodzie i dokumentach.
- **Obiekty wartości** (`Weight` w całkowitych gramach, `Reps`, `Duration`, `LocalDate`), branded ID, unie dyskryminowane z wyczerpującym `switch`, `Result` dla błędów domeny.
- **Moduły jako wtyczki przez sloty** — rdzeń nie importuje modułów.
- **Backend:** serwisy i selektory (HackSoft), cienkie API i modele, ograniczenia w bazie, izolacja danych użytkowników.
- **Pragmatyzm:** żadnych abstrakcji na zapas (docs/17 §14).
- Każda decyzja techniczna = ADR w `docs/adr/`. Przed commitem `/przeglad-kodu`.

## Konwencje kodu

- Język kodu: angielski (nazwy, commity, README repo). Język interfejsu: polski przez i18n (`pl.json`), nigdy tekst na sztywno w JSX. Dokumentacja projektowa po polsku.
- TypeScript strict (+ `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`), bez `any`. Komponenty funkcyjne. Pliki komponentów `PascalCase.tsx`, reszta `camelCase.ts`.
- Trasy w `apps/mobile/app/` są cienkie — renderują ekran z `features/<x>/presentation`.
- Każdy moduł ma `manifest.ts` i rejestruje się w `src/modules/registry.ts`.
- Python: ruff + mypy (django-stubs), pytest, import-linter. Każdy endpoint ma test (w tym izolacji danych).
- Commity: Conventional Commits, małe i logiczne. Gałęzie per sesja, PR z opisem, `main` zawsze zielony.
- Nowa zależność = uzasadnienie w ADR.

## Polecenia (uzupełniaj, gdy powstaną)

```bash
# podgląd (docs/00 §8)
pnpm dev                                     # backend + aplikacja
pnpm dev:mobile                              # tylko Expo (QR → development build na iPhonie); --tunnel gdy brak połączenia
pnpm dev:api                                 # PostgreSQL (Docker) + Django na :8000

pnpm dev:go                                  # podgląd w Expo Go (bez kont)
pnpm preview                                 # ekrany w przeglądarce na :8090, dane próbne (ADR 0044)
pnpm check:api                               # backend: ruff, mypy, import-linter, pytest, e2e
pnpm api:generate                            # OpenAPI + klient TS (po zmianie API)
pnpm check                                   # format, typy, lint, architektura, testy
pnpm bundle:check                            # paczka produkcyjna bez galerii deweloperskiej

# mobile
cd apps/mobile && npx expo start            # dev server (development build na iPhonie)
npx tsc --noEmit && npx eslint .             # typecheck + lint
npx jest                                     # testy jednostkowe
eas build -p ios --profile development       # development build (chmura, działa z Windowsa)

# backend
cd backend && uv run pytest                  # testy
uv run python manage.py runserver
uv run python manage.py import_exercises content/exercises
uv run python manage.py load_programs content/programs
```

## Środowisko właściciela

Krystian pracuje na **Windowsie**. Nie ma Xcode ani symulatora iOS. Buildy iOS robi przez **EAS Build** (chmura Expo), a testuje na prawdziwym iPhonie (development build) i przez TestFlight. Pisz instrukcje pod Windows (PowerShell) i pamiętaj, że natywnego kodu Swift nie da się tu uruchomić lokalnie (szczegóły w `docs/08` i `docs/00`).
