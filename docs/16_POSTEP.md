# 16 — Dziennik postępu

Aktualizowany na końcu każdej sesji (komenda `/koniec-sesji`). Najnowszy wpis na górze.

## Stan ogólny

| Sesja | Zakres | Status |
|---|---|---|
| 0 | Dokumentacja i makieta (110 ekranów) | ✅ gotowe (29.11.2026) |
| 1 | Monorepo, design system, szkielet nawigacji | 🟡 kod gotowy; czeka: development build (konto Apple), reszta sprawdzenia na iPhonie |
| 2 | Backend | 🟡 kod gotowy; czeka: staging na Hetznerze, prawdziwe Apple (konto) |
| 3 | Dane w apce, logowanie, rejestry | 🟡 kod gotowy; czeka: sprawdzenie na iPhonie (lista we wpisie) |
| 4 | Treści: ćwiczenia, mapa mięśni, plany | 🟡 kod gotowy; czeka: ocena na iPhonie, przegląd opisów przez trenera |
| 5 | Trening (rdzeń) | 🟡 kod gotowy; czeka: scenariusz na iPhonie (wpis) |
| 6 | Podsumowanie i Historia | 🟡 kod gotowy; czeka: scenariusz na iPhonie (wpisy) |
| 7 | Plan i biblioteka | 🟡 kod gotowy; czeka: scenariusz na iPhonie (wpis) |
| 8 | Onboarding, Ustawienia, Moduły, Konto → TestFlight | 🟡 kod gotowy; czeka: konto Apple Developer, TestFlight, scenariusze na iPhonie, polityka prywatności |
| 9 | Personalizacja i typy serii | 🟡 kod gotowy; czeka: scenariusze na iPhonie (5 wpisów) |
| 10 | Inteligencja | 🟡 kod gotowy: generator, podpowiedzi, propozycje (na pozycję planu, kroki sprzętu, ciężar dodatkowy z masą ciała), lżejszy tydzień, postęp planu; czeka: iPhone |
| 11 | Suplementy, przepisy, ciało, udostępnianie | 🟡 kod gotowy: suplementy, przepisy, udostępnianie planu, ekran Ciało ze zdjęciami; czeka: iPhone |
| 12 | iOS natywnie | 🟡 kod gotowy: skróty (App Intents), Apple Zdrowie (waga, treningi), zdjęcie kartki (Vision), ikony w kolorze; widżety i Live Activity już były; czeka: build EAS i iPhone |
| 13 | Wpis głosem | 🟡 kod gotowy: parser, panel Glos, rozpoznawanie Apple na iPhonie, 60 zdań testowych, ekran pomiaru; czeka: build EAS i pomiar trafności na iPhonie |
| 14 | Apple Watch | ⬜ |
| 15 | Jakość premium | 🟡 kod gotowy: kontrast jasnego motywu, treści po angielsku, strażnik etykiet VoiceOver, duży tekst, ruch (tryb „Bez”, pierścień przerwy, kolor ikon), 5 ścieżek Maestro; czeka: pierwsze uruchomienie Maestro na EAS, iPhone |
| 16 | Panel w przeglądarce | ⬜ |
| 17 | App Store | ⬜ |

## Uwagi z testów (TestFlight)
_(wpisuj tutaj, z datą)_

## Znane problemy / dług techniczny
| Priorytet | Problem | Plan |
|---|---|---|
| średni | Na iPhonie niesprawdzone: zamykanie i pełna wysokość arkusza, „Ogranicz ruch”, VoiceOver, większy tekst, płynność animacji | Krystian: lista z wpisu Sesji 1 |
| wysoki | Brak konta Apple Developer, więc brak development buildu (konto Expo jest) | komendy w docs/00 §8 |
| niski | Kontrast poniżej 4,5:1. Biały na akcencie: niebieski 3,84, różowy 3,11, fioletowy 3,15, czerwony 3,41. Indygo jako tekst: 4,15 na czarnym, 3,73 na grafitowym. Jasny motyw: wszystkie poza indygo | kolory zostają (D-21); test w `packages/design` pilnuje listy, przegląd w Sesji 15 |
| wysoki | Wymiana kodu i revoke w Apple sprawdzone tylko na fałszywym Apple | po założeniu konta Apple Developer, przed TestFlight |
| wysoki | Brak stagingu, więc kopie, Sentry i TLS od Let's Encrypt nie działały jeszcze na prawdziwym serwerze | `backend/README.md`, gdy będzie konto Hetzner |
| średni | Limit zapytań jest przybliżony (Ninja, liczniki nieatomowe), a Caddy bez wtyczki go nie ma | zapora Hetznera; ocenić przed publicznym wydaniem |
| średni | Brak monitoringu, czy kopia z dziś istnieje | przy wdrożeniu |
| niski | `minimatch` (umiarkowana podatność) przez narzędzia Expo | przy aktualizacji Expo |
| niski | Brak Dependabota (docs/12 §4); `pip-audit` i `pnpm audit` są w CI | Sesja 8 |
| niski | Brak zdalnej flagi awaryjnej (docs/17 §16) | Sesja 8 |
| wysoki | Opisy 283 ćwiczeń i 10 planów (po polsku i po angielsku) to wersje robocze (`reviewed_by: null`), pisane bez trenera | przegląd przed App Store |
| niski | Publikacja treści na serwerze jest ręczna; obraz Dockera nie zawiera `content/` | przy wdrożeniu |
| średni | Sentry: 1,5 MB kodu JS w paczce, nawet bez DSN; brak map źródeł; wysyłka niesprawdzona | przed TestFlight: `includeWebReplay: false`, projekt Sentry |
| średni | Wygasła sesja: ponowne logowanie tylko z panelu deweloperskiego | Sesja 8 (Konto) |
| niski | Jeden przedmiot w „…”: usunięcie ostatniej serii; przenoszenie ćwiczeń i notatki do serii później | Sesje 7 i 9 |
| niski | `glob` (umiarkowana podatność) przez narzędzia Sentry | przy aktualizacji Sentry |
| niski | ESLint 9 (ADR 0017), `expo-updates` nieobecne (R-07) | przy najbliższej okazji |
| niski | Zmiana odrzucona za limit miejsca (`quota`, R-179) wraca do kolejki dopiero po edycji rekordu albo odtworzeniu serwera, nie po podniesieniu limitu | gdy czyjekolwiek konto zbliży się do limitu: ponowna próba parkowanych `quota` po wdrożeniu |

| średni | Ścieżki Maestro napisane według podglądu; jeszcze nie uruchomione na symulatorze EAS | `eas workflow:run .eas/workflows/e2e-ios.yml` przed TestFlight; poprawić teksty po pierwszym uruchomieniu |
| niski | Linijka wagi (docs/10 #15) nie istnieje: waga ustawiana przyciskami ±0,1/±1 kg | razem z ekranem Pomiary, jeśli trenerka zechce |
| niski | Katalog ruchu, drobne różnice (audyt 10.12): #2 wartości w wierszu wjeżdżają z góry zamiast 4 pt; #3 nowe ćwiczenie 250 ms timing zamiast `smooth` 0,45 s i brak lekkiej haptyki przy auto-przejściu; #4 cyfry przerwy bez przewijania i bez pogrubienia pierścienia w ostatnich 3 s; #7 licznik czasu i „2/3” bez przewijanych cyfr; #8 haptyka edycji kart (złapanie `selection` zamiast lekkiej, brak przy upuszczeniu), brak cienia; #16 usunięcie serii bez zwijania wysokości i bez haptyki; tryb „Spokojne” skraca ruch do 150 ms zamiast zamieniać go na przenikanie | ocenić na iPhonie; poprawiać razem z tymi ekranami |
| niski | Liczby w angielskiej wersji mają przecinek dziesiętny (`60,5 kg`) | decyzja o formacie liczb dla angielskiego |
| średni | Przegląd pikseli z makietą zrobiony dla głównych ekranów (Trening, Plan, Historia, Ustawienia, sesja), nie dla wszystkich 110 | `/porownaj` ekran po ekranie, najlepiej na zrzutach z iPhone'a (podgląd nie rysuje natywnych kontrolek ani części poświat) |
---

## Wpisy

### 10.12.2026 — Etap 10: jakość premium (Sesja 15)
**Zrobione (gałąź `feat/premium-quality`, R-205–R-208, ADR 0059):**
- **Kontrast:** ciche teksty czytelne w każdym motywie (drugorzędny ≥ 4,5:1, trzeciorzędny ≥ 3:1), pola jasnego motywu odcinają się od tła, „Zwiększ kontrast” daje wszystkim tekstom 4,5:1. Pilnuje test w `packages/design`.
- **Angielski:** daty według języka apki, parser „Wklej” rozumie angielskie dni tygodnia, angielski przykład. Każde z 283 ćwiczeń ma `technique_en`, 10 planów ma angielskie opisy i nazwy dni (wersje robocze, `reviewed_by: null`). Apka po angielsku pokazuje angielską nazwę i technikę, wyszukiwanie zostaje przy polskiej. Wersje treści podniesione, żeby telefony je wzięły.
- **Dostępność:** strażnik w Jest: po każdym teście, który coś wyrenderował, każdy przycisk musi mieć nazwę dla VoiceOver (sprawdza ok. 3100 kontrolek w 414 testach). Przycisk przy dużym tekście łamie napis. Limit tekstu miejsca i stylu daje mniejszy z nich, a podgląd go uwzględnia.
- **Ruch:** ikony i poświata w akcencie przechodzą kolorem 250 ms (#11), pierścień przerwy opada równo zamiast skakać (#4), karta „Trwa trening” wchodzi sprężyście (#14), tryb „Bez” obejmuje każdą animację Reanimated (`ReducedMotionConfig`) i zatrzymuje mruganie kursora. Audyt całego katalogu docs/10: drobne różnice w „Znanych problemach”.
- **Maestro:** build `e2e-test` dla symulatora wchodzi bez Apple i serwera, 5 ścieżek w `apps/mobile/.maestro/`, workflow `apps/mobile/.eas/workflows/e2e-ios.yml` uruchamiany ręcznie.

**Sprawdzone:** `pnpm check` (5000 testów), `pnpm check:api` (485 testów, `check_content` 283 ćwiczenia i 10 planów), `pnpm bundle:check` (bez wejścia e2e), paczka e2e ma podmieniony korzeń; podgląd przy tekście 160% i 310% (Trening, Plan, Historia, Ustawienia, trening); poświata w podglądzie.
**Nie sprawdzone:** ścieżki Maestro na symulatorze, przenikanie ikon SF i animowany `boxShadow` na iPhonie.
**Sprawdź na iPhonie (nowy build EAS niepotrzebny: tylko JS i treść, wystarczy `pnpm dev`):**
1. Wygląd → Jasny: pola i przyciski drugorzędne widać na tle; teksty szare czytelne.
2. Wygląd → zmień kolor: ikony i poświata przycisku przechodzą płynnie, bez skoku.
3. Trening → zapisz serię → przerwa: pierścień opada równo; „+15 s” przesuwa go bez skoku.
4. Ustawienia iPhone'a → Język → English: daty, nazwy i technika ćwiczeń po angielsku.
5. Ustawienia iPhone'a → Dostępność → Większy tekst na maksimum: przyciski łamią napis, nic się nie ucina.
6. Wibracje i ruch → Bez: nic się nie rusza, kursor nie mruga.
7. Raz przed TestFlight: `cd apps/mobile; eas workflow:run .eas/workflows/e2e-ios.yml`.

**Do zrozumienia:**
- *Strażnik w `jest.setupAfterEnv` zamiast osobnego testu ekranów:* każdy test już renderuje jakiś ekran, więc jedna reguła sprawdza wszystkie naraz i nie trzeba pamiętać o nowym ekranie. To ten sam pomysł co z `console.error`, który już wywala test.
- *Przenikanie dwóch ikon zamiast animacji koloru:* `SymbolView` to natywny widok. Reanimated animuje style, a `tintColor` jest jego własnym propem. Zmiana przezroczystości działa z każdym widokiem i na wątku UI.
- *Pierścień jednym `withTiming` do zera:* znamy koniec przerwy, więc wątek UI dostaje jedną animację na całą przerwę. Odświeżanie stanu co 250 ms przez React to praca JS i schodki, o których docs/18 mówi „nie animuj przez setState”.
- *Build e2e podmienia tylko korzeń kompozycji:* to jedyne miejsce, gdzie porty spotykają adaptery. Testowane jest więc to samo, co trafia do sklepu, poza logowaniem, a `bundle:check` pilnuje, żeby wejście testowe nie wyciekło.
- *Wersja treści w górę:* telefon bierze treść z paczki tylko wtedy, gdy wersja jest wyższa od tej, którą ma. Bez podbicia stare instalacje nie zobaczyłyby tłumaczeń.

### 9.12.2026 — Etap 9: iOS natywnie (Sesja 12 bez widżetów)
**Zrobione (gałąź `feat/ios-native`, R-201–R-204, ADR 0055–0058):**
- **Ikony w kolorze aplikacji:** 7 dodatkowych ikon (`scripts/build_icons.py`), `expo-alternate-app-icons`, przełącznik w Wyglądzie. Zmiana tylko po stuknięciu, bo iOS pokazuje własny komunikat (R-201).
- **Skróty:** `expo-app-intents`; trzy intencje w Swift (`app-intents/FormaIntents.swift`) tylko przekazują nazwę. O tym, co zrobić, decyduje czysta funkcja `composition/appIntents/intentAction.ts`; most `AppIntentsBridge` działa dopiero po wejściu do apki, więc skrót z zamkniętej apki czeka w kolejce iOS. Obraz EAS `latest` (Xcode 27).
- **Apple Zdrowie:** wycinek `features/health` (port `AppleHealth`, `HealthImport`, `dailyWeights`, zapis `health_local` z pominięciem kolejki), adapter `platform/health/appleHealth.ts` na `@kingstinct/react-native-healthkit`. Wykres wagi pokazuje dni ze Zdrowia przy włączonym module (dzień ręczny wygrywa). Zakończony trening idzie do Zdrowia jako trening siłowy. Moduł wydany (17 w „Wszystko”).
- **Zdjęcie kartki:** moduł inline w Swift `native/PlanOcrModule.swift` (Vision), składanie wierszy tabeli w `onboarding/domain/paperLines.ts`, wiersz w „Twój plan” → menu systemowe → Wklej z tekstem.

**Sprawdzone:** `pnpm check` (typy, lint, architektura, testy), testy: decyzje skrótów (7), most skrótów z kolejką (2), waga dzienna, import (pojedynczy odczyt, moduł wyłączony, błąd Zdrowia), zapis bez kolejki i z zastąpieniem dni, wykres z danymi Zdrowia, skrót końca treningu (prawdziwy `WorkoutStore`), składanie wierszy, ścieżka zdjęcie → Wklej (aparat, biblioteka, brak zgody, brak tekstu, telefon bez modułu).
**Nie sprawdzone:** cały Swift (intencje, Vision), prawdziwy HealthKit, komunikat zmiany ikony: Windows bez Xcode.
**Sprawdź na iPhonie (po nowym buildzie EAS: dochodzą `expo-app-intents`, HealthKit, `expo-alternate-app-icons`, moduł Vision; profil musi mieć capability HealthKit, EAS ją synchronizuje):**
1. Wygląd → kolor różowy → komunikat iOS → ikona różowa; wyłącz „Ikona w kolorze aplikacji” i zmień kolor: ikona zostaje.
2. Aplikacja Skróty → Forma: trzy skróty. „Rozpocznij trening” przy zamkniętej apce → dzisiejszy trening; drugi raz → ten sam trening. „Zapisz serię głosem” z modułem voice → trening + panel Głos. Przypisz skrót do przycisku czynności.
3. Moduły → „Waga z Apple Zdrowie” → prośba iOS → wykres wagi w Ja → Ciało ma dni z wagi łazienkowej. Zakończ trening → Zdrowie → Treningi: „Trening siłowy” z Formy.
4. Plan → Ułóż własny → „Zdjęcie kartki” → zdjęcie kartki z planem → Wklej z rozpoznanym tekstem.

**Zostało:** kroki do karty Aktywność (z modułem watch), kalorie treningu (z zegarkiem), usunąć `expo.install.exclude` po dniu od patchy Expo (Etap 7).

**Do zrozumienia:** wszystkie cztery funkcje mają tę samą budowę: cienka natywna warstwa, która tylko przekazuje dane, a cała decyzja w TypeScripcie z testami. Skrót w Swift nic nie wie o treningu, przekazuje tylko nazwę; Vision zwraca kawałki tekstu z położeniem, a składanie wierszy jest w czystej funkcji. Na Windowsie nie da się uruchomić Swifta, więc im mniej logiki w Swifcie, tym mniej rzeczy, które sprawdzimy dopiero na telefonie. Druga lekcja to prywatność wymuszona w dwóch miejscach: dane ze Zdrowia omijają kolejkę synchronizacji z założenia (`createSqliteHealthWeights` nie używa `local.save`), a gdyby ktoś to kiedyś zmienił, baza i tak odrzuci wiersz (`sync_outbox_no_health_data`). Trzecia to „dostarczenie co najmniej raz”: iOS może podać skrót drugi raz po awarii, więc każda akcja musi być bezpieczna do powtórzenia.

### 9.12.2026 — Etap 8: wpis głosem (Sesja 13)
**Zrobione (gałąź `feat/voice-entry`, R-195–R-200, ADR 0054, zamyka O-02 decyzją roboczą):**
- Domena `features/voice/domain`: `polishNumbers.ts` (liczebniki do setek, „i pół”, „i ćwierć”, „przecinek”, „półtora”, cyfry z rozpoznawania), `parseSetUtterance.ts` (ciężar, powtórzenia, „na”/„razy”/„x”, strona, rozgrzewka, „tak samo”, „pomiń”, pewność), `fitSet.ts` (co pasuje do pól tej serii). Ponad 140 testów, plus 60 zdań z `content/voice-test/phrases.json`.
- Przypadek użycia `VoiceEntry` (zamknięty → słucha → usłyszał | problem) z portem `SpeechRecognizer`; adapter `platform/speech/speechRecognizer.ts` na `expo-speech-recognition` (pl-PL, tylko na urządzeniu, muzyka ściszona zamiast zatrzymania, głośność co 50 ms).
- Panel Glos (`VoicePanel` w slocie `workout.overlay`): fala z głośności na wątku UI (Reanimated, bez przerysowań Reacta), „SŁUCHAM…”, zdanie na żywo, chipy „60 kg × 10”, „Zapisz serię N” tą samą drogą co główny przycisk, „Anuluj”. Stany: brak ciężaru/powtórzeń, niezrozumiane, cisza, brak zgody („Otwórz Ustawienia”), brak polskiego offline, przerwane. Wjazd sprężyną, zmiana wysokości sprężyną, z „Ogranicz ruch” bez animacji.
- Mikrofon obok „Jak seria” (makieta SeriaPelna), rząd skrótów tylko przy dwóch skrótach (`useContributions`). Brak mikrofonu dla czasu i dystansu.
- `WorkoutStore.useRepeat()` → `fill(values?)`: ten sam wpis dla „Jak seria” i głosu. `fill` w `setDraft` przy jednej stronie zostawia drugą stronę. `PrimaryActionProvider` udostępnia główną akcję ekranu modułom.
- Moduł voice wydany (`stage: 'mvp'`, domyślnie wyłączony); preset „Wszystko” ma 16 modułów. Teksty zgód (mikrofon, rozpoznawanie mowy) po polsku w `app.config.ts`.
- Galeria deweloperska: sekcja „Głos: trafność (60 zdań)”: czytasz zdanie, ekran liczy trafione i medianę opóźnienia, pokazuje, czy iPhone ma polski offline.

**Sprawdzone:** `pnpm check` (4934 testy), `pnpm bundle:check` (galeria i zdania nie trafiają do paczki), symulacja (0 naruszeń). Testy ekranu (12): zapis po potwierdzeniu, „Anuluj”, brak ciężaru → „Powtórz”, niezrozumiane i cisza, „tak samo”, „pomiń” z pytaniem, strona po stronie, rozgrzewka, same powtórzenia, brak mikrofonu dla czasu i bez modułu, brak zgody → Ustawienia. Podgląd 402×874 z udawanym rozpoznawaniem: panel zgodny z PNG Glos (poza wartościami w siatce, R-199).
**Nie sprawdzone:** prawdziwe rozpoznawanie, zgody, ściszanie muzyki i AirPods (natywny moduł, tylko na iPhonie).
**Sprawdź na iPhonie (po nowym buildzie EAS: dochodzi natywny `expo-speech-recognition`):** Ustawienia → Moduły → „Wpis głosem”; trening → mikrofon → „sześćdziesiąt na dziesięć” → „Zapisz serię 1”; „tak samo”; „lewa dwadzieścia na osiem” przy ćwiczeniu na strony; z muzyką w AirPods. Potem galeria deweloperska → „Głos: trafność”: przeczytaj 60 zdań, najlepiej na siłowni, i zapisz wynik w docs/02 (cel ≥ 95%, ≤ 1,5 s). Jeśli „pl-PL: nie”: Ustawienia → Ogólne → Klawiatura → dodaj polską klawiaturę i włącz dyktowanie.

**Zostało:** pomiar trafności na iPhonie (z Krystianem); App Intent „Zapisz serię głosem” (Etap 9); czas i dystans głosem (świadomie później).

**Do zrozumienia:** głos to dwa różne problemy. Pierwszy to zamiana dźwięku na tekst, której nie umiemy zrobić lepiej niż Apple. Dlatego jest za portem `SpeechRecognizer` i zamiana na Whisper to nowy adapter, a nie przepisywanie funkcji. Drugi to zamiana tekstu na serię, czyli zwykła, deterministyczna logika, którą da się przetestować bez telefonu: ponad 200 testów i 60 zdań. Zasada „nigdy nie zgaduj” jest ważniejsza niż wygoda: jedna źle usłyszana liczba zapisana bez pytania to zły rekord i zła propozycja za tydzień. Stąd potwierdzenie zawsze i „Nie zrozumiałem” zamiast najlepszego strzału. Trzecia rzecz to wydajność: głośność przychodzi 20 razy na sekundę, więc nie idzie przez stan Reacta, tylko przez osobny słuchacz do wartości współdzielonej Reanimated. Fala rusza się na wątku UI, a ekran się nie przerysowuje.

### 8.12.2026 — Etap 5: zdjęcia sylwetki (moduł body, ekran Ciało)
**Zrobione (gałąź `feat/body-photos`, R-192–R-194, ADR 0053):**
- Ekran Ciało (C5, makieta `03_*/Pomiary`): karta wagi (ostatni pomiar, pełna data, wykres 14 pomiarów, zmiana z 8 tygodni w akcencie: `recentChange`), „Dodaj pomiar wagi”, siatka zdjęć po 3 z datą i kaflem „Dodaj”, „Porównaj”, karta „Zdjęcia zostają tylko na tym iPhonie”. Wejście: Ja → Moje → Ciało, tylko z modułem.
- Dodawanie: arkusz z pozą (przód, bok, tył), „Zrób zdjęcie” / „Wybierz z biblioteki” (`expo-image-picker`). Brak zgody na aparat: notka i „Otwórz Ustawienia”, bez alertu; błąd zapisu: notka.
- Zdjęcie: duży podgląd, zmiana pozy, usuwanie z potwierdzeniem. Porównanie: pierwsze i ostatnie zdjęcie pozy obok siebie, strzałki do sąsiadów tej samej pozy, „n dni między zdjęciami”.
- Warstwy: domena `bodyPhoto.ts`, `BodyPhotoStore` z portami (`PhotoPicker`, `PhotoFiles`, `BodyPhotoRepository`), SQLite z pominięciem kolejki, `platform/photos` (aparat i pliki), fałszywki w `profile/testing/fakePhotos.ts`. Usunięcie konta i „Usuń dane” kasują folder zdjęć.
- Moduł body wydany (`stage: 'mvp'`, R-194); preset „Wszystko” ma 15 modułów.
- Przy okazji: `scopeConnection.ts` wydzielony z `AccountScope.ts` (limit 300 linii) z własnym typem zależności, bez cyklu importów.

**Sprawdzone:** `pnpm check` (format, typy, lint, architektura, 4675 testów), `pnpm bundle:check`, symulacja (0 naruszeń). Testy: domena (para do porównania, sąsiad), magazyn (anulowanie, brak zgody, błąd pliku, usuwanie, nazwa pliku zamiast ścieżki), SQLite (nic w kolejce, nic w kopii), ekrany (siatka, licznik, „Porównaj”, arkusz dodawania, brak zgody, usuwanie, porównanie, wiersz w Ja tylko z modułem). Podgląd 402×874: karta wagi i siatka zgodne z PNG Pomiary.
**Nie sprawdzone:** prawdziwy aparat, wybór z biblioteki i pliki na iPhonie (natywny moduł). Podgląd w przeglądarce nie pokazuje kafli ze zdjęciami.
**Sprawdź na iPhonie (po nowym buildzie EAS: dochodzi natywny `expo-image-picker`):** Ustawienia → Moduły → włącz „Waga i zdjęcia sylwetki”; Ja → Ciało; „Dodaj” → „Zrób zdjęcie” (prośba o aparat z tekstem „…zostaje tylko na tym iPhonie”), potem „Wybierz z biblioteki” (bez prośby); dwa zdjęcia jednej pozy → „Porównaj”; zmiana pozy i usunięcie. Po aktualizacji z TestFlight zdjęcia mają zostać.

**Zostało:** nakładka-obrys sylwetki przy robieniu zdjęcia (wymagałaby własnej kamery), obwody na ekranie Ciało, zdjęcia nie przechodzą na drugi telefon (świadomie, zasada 7).

**Do zrozumienia:** na iOS apka nie ma stałej ścieżki do swoich plików. Folder `Documents` leży w kontenerze o identyfikatorze, który system zmienia przy aktualizacji, a pliki przenosi. Dlatego baza trzyma samą nazwę pliku, a pełną ścieżkę składa się przy odczycie (`uriOf`). Pierwsza wersja zapisywała `file:///…` i po pierwszym update z TestFlight wszystkie zdjęcia by „zniknęły”, a testy na jednym uruchomieniu by tego nie złapały. Druga lekcja to porty po stronie aplikacji: `BodyPhotoStore` nie wie, że istnieje aparat czy system plików. Dzięki temu cała logika (anulowanie, brak zgody, pełny dysk) jest testowana fałszywkami bez telefonu, a jedyny kod, którego nie da się tu uruchomić, to 60 linii w `platform/photos`.

### 8.12.2026 — Etap 4: lżejszy tydzień i postęp planu (koniec Sesji 10)
**Zrobione (gałąź `feat/deload-progress`, R-184–R-188, zamyka R-120):**
- Propozycja „Lżejszy tydzień?” w Plan → Propozycje (tylko tam): `features/proposals/domain/deload.ts`. Warunek z docs/09 §6.4 zaostrzony po symulacji (R-184): ≥ 28 dni treningów i ≥ 3 ćwiczenia słabsze (i ≥ połowa porównywalnych) albo dwa tygodnie z rzędu > 10% mniej powtórzeń przy tym samym ciężarze.
- „Od poniedziałku” włącza tryb na cały następny tydzień (R-185): połowa serii (w górę, min 1), te same ciężary, puste pola. Liczone przy starcie treningu w `begin` tym samym `fewer`, co „Mam 30 minut”, więc Historia zapisuje, co zrobiono. Linijka dnia: „Lżejszy tydzień: połowa serii, ten sam ciężar · Zakończ”. Propozycje milczą w tym tygodniu; „Cofnij” 10 s; powrót po przerwie wygrywa, bez modułu nie ma trybu. Tryb wynika z odpowiedzi w tabeli propozycji, więc bez migracji.
- Jedno miejsce trybu: `composition/recoveryNow.ts` → `composition/modeNow.ts` (powrót + lżejszy tydzień, R-143).
- Przy okazji: zamiana ćwiczenia w trakcie gubiła „mniej serii” (także przy „Mam 30 minut”); `swappedProgress` to naprawia. Złapała to symulacja.
- Sekcja Planu „Postęp planu” (R-186): tydzień x z y, paski tygodni, kamień milowy, treningi zrobione z zaplanowanych. Tylko dla gotowego planu z długością (`Plan.length` z `source = 'program'`, `length_weeks`, `start_date`); domena `features/plan/domain/progress.ts`.
- PlanEdycja wyszarza sekcję, która nie pasuje do planu, z dopiskiem dlaczego (R-187, D-11); token `effects.unavailableOpacity`, `ReorderItem.content`.
- Symulacja ludzi liczy lżejsze tygodnie i ma nowe naruszenia: propozycja w lżejszym tygodniu, lżejszy tydzień bez połowy serii, tydzień nie od poniedziałku, tydzień po „Cofnij”.

**Sprawdzone:** `pnpm check` (format, typy, lint, architektura, wszystkie testy z pokryciem). Symulacja 300 osób × 26 tygodni (55 parami + 245 losowych, `SIM_RANDOM=245`): 0 naruszeń, 0 błędów; 20 propozycji lżejszego tygodnia (9 przez słabsze ćwiczenia, 11 przez spadek powtórzeń) u 15 osób: 6 ze 188 robiących postęp (3,2%), 9 ze 112 stojących w miejscu (8%); 10 treningów w lżejszym tygodniu na 17 799. Podgląd (`pnpm preview`, 402×874): Postęp planu zgodny z PNG PlanGotowySekcje (poza tekstem kamienia, R-186), wyszarzenie w PlanEdycja. Karta propozycji to ten sam komponent co pozostałe; jej tekst i przyciski sprawdza test ekranu (podgląd nie ma danych, z których wyszłaby ta propozycja).
**Nie sprawdzone:** iPhone. Symulacja nie ma modelu zmęczenia: mówi, jak często apka myli się u osób, którym lżejszy tydzień niepotrzebny, nie mówi, czy trafia u zmęczonych.
**Sprawdź na iPhonie:** Plan → Dostosuj: „Postęp planu” wyszarzony przy własnym planie; wybierz gotowy plan (np. Góra / Dół), włącz sekcję i obejrzyj kartę. Lżejszy tydzień trudno wywołać na żywo (4 tygodnie danych) — wystarczy obejrzeć w podglądzie. Nowy build EAS niepotrzebny (sam JavaScript).

**Zostało:** zakres 6–8 przy zastoju, automatyczny cel, stosowanie `weekly_changes` gotowych planów (wtedy kamień milowy jak w makiecie). Po „Zakończ” przerwa 28 dni przed kolejnym lżejszym tygodniem nie obowiązuje (odpowiedź jest „nie”), zostaje tylko klucz bloku.

**Do zrozumienia:** reguła z dokumentu („3 ćwiczenia bez poprawy”) brzmiała rozsądnie, a w symulacji zaczepiała 40% osób, które robią postęp. Postęp siłowy jest schodkowy: dwa płaskie tygodnie to norma, nie sygnał. Dlatego reguła porównuje średnie dwóch okien z marginesem (2,5%, mniej więcej jedno powtórzenie albo jeden krok ciężaru) i wymaga, żeby słabło większość ćwiczeń, a nie trzy z dwunastu. Druga lekcja to „tryb zamiast zmiany”: lżejszy tydzień nie dotyka planu. Jest wyliczany z przyjętej odpowiedzi i daty, więc nie ma czego „pamiętać cofnąć”, „Cofnij” i „Zakończ” to tylko zmiana odpowiedzi, a synchronizacja dostaje go za darmo, bo odpowiedzi już się synchronizują.

### 8.12.2026 — Etap 3: serwer przed publicznym wydaniem
**Zrobione (R-179–R-183, ADR 0052, gałąź `fix/backend-hardening`):**
- Limit miejsca na konto: liczba wierszy na tabelę (`SYNC_ROW_LIMITS`), nowa odmowa `quota`. Telefon parkuje taką zmianę i liczy ją w Konto → Kopia na koncie (test bramki API w apce).
- Panel admina pod `ADMIN_PATH` (produkcja nie wstaje bez ścieżki ≥ 16 znaków), Caddy daje 404 spoza `ADMIN_IPS`. Nowe zmienne w `deploy/.env.example`; CI sprawdza Caddyfile (`caddy validate`).
- Na produkcji nie ma `/api/v1/docs` ani `/api/v1/openapi.json`; przekierowanie `/api/docs` usunięte (lokalnie: `/api/v1/docs`).
- RODO: `DeletedAccount` (skrót identyfikatora Apple + data, 35 dni), `restore.sh` zapisuje listę z obecnej bazy, `forget_deleted_accounts` usuwa ponownie wskrzeszone konta. Runbook `database-unavailable.md` i docs/12 poprawione.
- Token odświeżania: 30 s łaski na zgubioną odpowiedź, potem kradzież i unieważnienie urządzenia. Osobne limity logowania (30/min) i odświeżania (60/min) na adres; 10/min wywróciło E2E z wieloma telefonami — to samo spotkałoby siłownię na jednym wifi.

**Sprawdzone:** `check:api` (ruff, mypy, import-linter, 487 testów, pokrycie accounts+sync ≥ 90%), backendowy E2E, `caddy validate` z przykładowymi zmiennymi, testy synchronizacji w apce. **Nie sprawdzone:** na prawdziwym serwerze (brak stagingu); `restore.sh` tylko składniowo (`bash -n`) — do comiesięcznego testu odtworzenia.
**Na serwerze przy wdrożeniu:** dopisać `ADMIN_PATH` i `ADMIN_IPS` do `.env`, migracja `accounts 0002` przejdzie sama. Nowy build EAS niepotrzebny.

**Do zrozumienia:** kopia zapasowa to maszyna czasu — przywraca też to, co ktoś kazał zapomnieć. Dlatego lista usuniętych musi przeżyć odtworzenie: bierzemy ją z bazy *przed* podmianą, a trzymamy tylko skrót identyfikatora, żeby sama lista nie była daną osobową do usunięcia. Okno łaski tokenu to kompromis bezpieczeństwo ↔ wygoda: bez okna zgubiona odpowiedź wylogowuje, z oknem bez końca skradziony token żyje, dopóki telefon nie odświeży. Pytanie: „Dlaczego limit wierszy, a nie bajtów?” → wiersze są małe i podobne, a policzenie ich to jeden `COUNT` po indeksie na tabelę w pushu.

### 8.12.2026 — Etap 7: drobne szlify (haptyka, głos apki, łatki Expo)
**Zrobione (R-189–R-191):**
- Haptyka: nowe zdarzenia `success` (zmiana poza treningiem się udała) i `timerEnd` (koniec minutnika w przepisie). Plan, propozycje, biblioteka, wklejony plan, udostępniony plan i formularze nie używają już `setSaved` ani `workoutEnd`; odhaczenie suplementu to lekka `press` (docs/10 #12). `setSaved`, `record`, `restEnd`, `workoutEnd` grają tylko w treningu. docs/10 ma tabelę „moment poza treningiem → haptyka”.
- Głos apki (docs/03 §11): apka mówi o sobie w 1. osobie liczby pojedynczej, „rekord” zamiast „PR”, bez wykrzykników. Poprawione „Usunę”, „Nie dotykam”, „Imię biorę z konta Apple”, odznaka rekordu „kg” zamiast „PR” (pl i en), docs/20 i docs/04 tak samo.
- Expo 58.1.1 i łatki (`@expo/ui` 58.1.0, `expo-router` 58.0.34, `expo-notifications` 58.1.11, `expo-file-system` 58.0.16, `@expo/metro-runtime` 58.0.18), `expo-widgets` przypięte do 58.0.31 (ADR 0048). Wszystkie wydane 2.12, więc starsze niż minimalny wiek; `expo.install.exclude` usunięte, wiersz w „Znanych problemach” zamknięty. `expo-doctor`: 20/20.

**Sprawdzone:** `pnpm check` (4519 testów), `pnpm bundle:check`, `npx expo-doctor`, `/przeglad-kodu`.
**Nie sprawdzone:** na iPhonie (odczucie nowych wibracji).
**Sprawdź na iPhonie:** weź dzień z gotowego planu, przyjmij propozycję, zapisz suplement — krótka wibracja „sukces”; wyłącz Ustawienia → Wibracje → „Zapis serii”: plan dalej wibruje, seria w treningu nie; włącz minutnik w przepisie — na końcu trzy mocne impulsy także przy wyłączonym „Końcu przerwy”. **Potrzebny nowy build EAS** (podbite natywne wersje Expo, w tym `expo-widgets`).

**Do zrozumienia:** port `Haptics` nazywa zdarzenia tym, co się stało, a nie tym, jak drga telefon. Gdy plan używał `setSaved`, zdarzenie zaczęło znaczyć dwie rzeczy, a jedno ustawienie („Zapis serii”) wyciszało obie — to ten sam zapach co pole bazy używane do dwóch celów. Osobne zdarzenie kosztuje jedną linijkę w adapterze, a ustawienia i znaczenie zostają czyste. Przy łatkach: minimalny wiek paczek to obrona przed przejętą paczką (atak łańcucha dostaw zwykle wykrywa się w ciągu godzin–dni), dlatego czekamy, zamiast dopisywać wyjątek.

### 7.12.2026 — Synchronizacja dwóch telefonów (etap 1 planu domknięcia)
**Zrobione (R-178, ADR 0049, docs/design/005):**
- Trening zakończony na jednym telefonie zostaje zakończony, nawet gdy drugi telefon zapisze później serię. Reguła działa na serwerze i na telefonie: koniec treningu idzie tylko do przodu.
- Sumy treningu liczy każdy telefon sam ze swoich serii, także po pobraniu serii z drugiego telefonu. Zapis serii nie wysyła już całego wiersza treningu.
- Seria odrzucona, bo jej ćwiczenie jeszcze nie dotarło na serwer, wraca do kolejki, gdy ćwiczenie dotrze (najwyżej 5 razy). Usunięty rodzic liczy się jako brak.
- Trening zakończony na drugim telefonie znika z ekranu treningu sam, bez pytania.
- Konto → „Kopia na koncie” mówi, ile zmian nie dotarło na konto na stałe (bez alertu).
- ESLint pomija `.claude/` (worktree równoległych sesji wywracały `pnpm check`).

**Sprawdzone:** `pnpm check` (4386 testów), `check:api` (468 testów, pokrycie 99%), E2E telefon ↔ serwer (12 scenariuszy, w tym nowy: A trenuje offline, B kończy, A zapisuje serię), backendowy scenariusz E2E, paczka produkcyjna. Nowy test losowy: 40 przebiegów dwóch telefonów z przesuniętymi zegarami i zgubionymi odpowiedziami; po wyłączeniu reguły końca nie przechodzi.
**Nie sprawdzone:** na iPhonie. Symulacja ludzi nadal ma jeden telefon (dwa sprawdza test losowy).
**Sprawdź na iPhonie (dwa urządzenia jednego konta):** zacznij trening na jednym, zakończ na drugim, zapisz serię na pierwszym w trybie samolotowym, włącz sieć: trening na pierwszym powinien się zamknąć, a w Historii obu telefonów ta sama liczba serii. Nowy build EAS niepotrzebny (migracja bazy telefonu 0005 wchodzi sama).

**Do zrozumienia:** „nowszy wygrywa” na całym wierszu myli dwie różne rzeczy: dane, które człowiek wpisał (notatka, status), i dane wyliczone z innych wierszy (sumy). Wyliczonych nie warto synchronizować wcale: każdy telefon policzy je sam, a gdy jadą razem z wierszem, ciągną ze sobą stare pola, tu status. Druga lekcja: niektóre pola mają kierunek. Koniec treningu jest jak podpis pod dokumentem; późniejszy zapis bez podpisu nie może go wymazać, więc dla tych trzech pól scalamy po polu, a nie po czasie.
### 7.12.2026 — Etap 6: udostępnianie planu (telefon)
**Zrobione (gałąź `feat/plan-sharing`, R-177, ADR 0051):**
- Moduł 19 „Udostępnianie planu” wydany (był w etapie 3, niewidoczny). Z modułem włączonym pod planem pojawia się wiersz „Udostępnij plan” (nowy slot `plan.end`); wyłączony nie zostawia śladu (test).
- Arkusz UdostepnijPlan jak w makiecie: karta planu („Mój plan · 5 dni”, treningi tygodnia z „×2”), kod QR, „Kopiuj link” (z chwilowym „Skopiowano”), „Wyślij” (arkusz systemowy), dopisek o kopii. Stany: tworzenie linku, bez internetu (sam ponawia po powrocie sieci), limit 50 linków, błąd serwera.
- Odbiór `forma://plan/share/<token>`: podgląd dni i ćwiczeń, „Dodaj kopię” kładzie plan do archiwum (`source = 'shared'`), nie zamiast obecnego; stany: bez internetu, link nieważny (wygasł albo wyłączony), błąd. Ćwiczenia nieznane bibliotece odbiorcy są pomijane z informacją przed dodaniem.
- Serwer: link to teraz `https://<host>/p/<token>`, mała strona bez JavaScriptu i bez zaglądania do bazy, która otwiera Formę (testy). `TODO(krystian): domena` na universal links.
- Kod: `features/planSharing` (domena: migawka pole po polu i kopia dla odbiorcy; aplikacja: `PlanSharing`; infrastruktura: brama API), `modules/planSharing` (tylko wiersz w slocie), `ui/QrCode` (jedna ścieżka SVG). Przy okazji: przypomnienia wydzielone z `AccountScope` do `createReminders` (plik był na limicie 300 linii).

**Sprawdzone:** `pnpm check` (format, typy, lint, architektura, wszystkie testy), `pnpm check:api` (465 testów, e2e). Podgląd w przeglądarce (`pnpm preview`, 402×874): arkusz zgodny z PNG makiety, odbiór i „Dodaj kopię” przeklikane; porównanie w `docs/design/udostepnij-plan-porownanie.jpg`.
**Nie sprawdzone:** nic na iPhonie: skanowanie kodu aparatem, schowek, arkusz systemowy, otwarcie linku z Wiadomości (strona `/p/` → `forma://`).

**Sprawdź na iPhonie:** Moduły → Udostępnianie planu → Plan → Udostępnij plan; zeskanuj kod drugim telefonem; „Kopiuj link” i wklej w Notatkach; „Wyślij” przez Wiadomości i stuknij link na drugim telefonie z Formą → „Dodaj kopię” → Plan → Archiwum planów. **Potrzebny nowy development build EAS** (`expo-clipboard` to nowy moduł natywny; Expo Go go ma).

**Zostało:** cofanie linku w apce (API ma `DELETE`), universal links po zakupie domeny, link otwarty przed zalogowaniem nie jest zapamiętywany na później.

**Do zrozumienia:** pierwsza wersja migawki rozkładała pozycję planu operatorem `...item` i wysłałaby na serwer także jej `id` i notatkę — serwer odrzuciłby to (422), a notatka to dane, które nie mają opuszczać telefonu. Dopiero test ekranu z prawdziwymi danymi to pokazał, bo typ TypeScriptu pozwala na dodatkowe pola. Stąd zasada przy danych wychodzących na zewnątrz: lista dozwolonych pól wypisana jawnie, nigdy rozkładanie obiektu.

### 7.12.2026 — Etap 2: poprawność inteligencji (propozycje na pozycję, ciężar dodatkowy, kroki sprzętu)
**Zrobione (gałąź `fix/proposals-per-item`):**
- R-174: propozycja ciężaru i cel na **pozycję planu**, nie na ćwiczenie. Historia pozycji = serie zrobione na niej + serie tego ćwiczenia spoza innych jego pozycji (wolny trening, stary plan, zamiana „tylko dziś”). Dwie pozycje idące w tę samą stronę do tego samego ciężaru → jedna karta; inaczej dwie, z nazwą dnia. Stare odpowiedzi dostają przy odczycie klucz pozycji (`upgradeKey`), więc odłożone nie wracają.
- R-175 (robocza): seria z ciężarem dodatkowym liczy siłę jako masa ciała (ostatnie ważenie w dniu serii lub wcześniej) + obciążenie — w 1RM i propozycjach. Rekord „najciężej” i objętość bez zmian. Nowe ważenie przelicza rekordy (`RULES = 2`, odcisk z ważeniami).
- R-176: `stepFor(equipment, grams)` w `core/domain/weightStep.ts` dla propozycji, ± (etykieta pokazuje krok) i „lżej po przerwie”. Kettle 4 kg, hantle 1/2 kg, reszta 2,5 kg.
- Symulacja nie startowała w worktree (`testMatch` z bezwzględną ścieżką gubi folder `.claude`); wzorzec względny. Sprawdzian „propozycja w złą stronę” porównuje teraz z serią z tej samej pozycji.

**Sprawdzone:** `pnpm check` (4385 testów, pokrycie, architektura). Symulacja 55 osób × 26 tygodni (`pnpm --filter mobile simulate`, domyślna populacja): przed 0 naruszeń, za ciężkie propozycje 5,71% (70/1226); po 0 naruszeń, 5,08% (71/1397). Propozycji więcej, bo ćwiczenie w dwóch dniach dostaje dwie.
**Nie sprawdzone:** iPhone (karta z nazwą dnia, etykieta ±). Nie trzeba nowego buildu EAS — sam JavaScript.

**Zostało:** etap 4 (lżejszy tydzień) buduje na tym. R-175 do oceny na ludziach (czy ważą się dość często).

**Do zrozumienia:** klucz propozycji to jej tożsamość: od niego zależy, co jest „już odpowiedziane”. Zmiana klucza (ćwiczenie → pozycja) bez migracji wyskoczyłaby ludziom ze wszystkimi odłożonymi propozycjami naraz, łamiąc zasadę „nic nie wyskakuje”. Migracja przy odczycie (a nie w bazie) jest idempotentna i nie wymaga wersji schematu ani synchronizacji — stary wiersz zostaje, tylko czytamy go po nowemu. Druga lekcja: krok ciężaru musiał trafić do `core/domain`, bo reguła zależności zabrania domenie jednej funkcjonalności importować domenę innej — wspólne pojęcie należy do wspólnego jądra.

### 2.12.2026 (dzień) — Reszta etapów C, D, F, G oraz I i J
**Zrobione (PR 49–55):**
- C (R-165): moduły mówią w linijce dnia przez własne linie: suplementy na tę porę, rekord z dzisiaj.
- D (R-166): przyciski ±2,5 kg / ±1 powtórzenie przy klawiaturze i ostatni wynik przy ćwiczeniu, oba do włączenia w Ustawienia → Trening.
- F (R-167): obwody ciała (klatka, ramię, talia, pas, pośladki, udo, łydka) w Ja → Obwody; migracja na serwerze (0003) i w telefonie (0004).
- G (R-168): wykresy czytane palcem i przez VoiceOver, linia średniej przy wadze, wykres dla każdego obwodu.
- I (R-169, R-170, R-172): suplementy bez serii dni („x z y dawek w 4 tygodnie”), dopisywanie do 7 dni wstecz; opis „kg na jeden hantel / razem ze sztangą”; 120 nowych ćwiczeń (283 razem), wersje robocze.
- J (R-171, ADR 0048): widżet „Forma: dziś” i trening na ekranie blokady (Live Activity, do włączenia) przez `expo-widgets` 58.0.30.

**Jak scalone:** GitHub Actions miał przez cały dzień poważną awarię i nie uruchamiał CI. Na prośbę Krystiana („jak coś to sam scalaj PR”) PR 49–54 scaliłem bez CI. Każdy przeszedł przedtem lokalnie `pnpm check`, paczkę produkcyjną, testy E2E i kontrolę prywatnych słów, a obwody także `check:api` na prawdziwym PostgreSQL. Po scaleniu cały `main` przeszedł tę samą bramkę; jeden test serwera trzeba było poprawić (PR 55).

**Sprawdzone:** symulacja 140 osób × 26 tygodni na końcowym `main`: 0 naruszeń, za ciężkie propozycje 2,6%; testy serwera 460 i scenariusz E2E.
**Nie sprawdzone:** nic z tego na iPhonie. Widżet, Live Activity, ± i wybór kropek suplementów działają tylko na telefonie; widżet i Live Activity wymagają nowego development buildu EAS (nowy moduł natywny). App Group `group.pl.krystianpotaczek.forma` musi powstać na koncie Apple Developer (EAS robi to przy credentials).

**Zostało:** J: zegarek (potrzebny Mac), App Intents i skróty, HealthKit, OCR. I: przepisy z linku i lista zakupów (natywne), karty „Co wiadomo” o suplementach (dietetyk), przegląd 283 opisów ćwiczeń (trener). Starsza wersja apki, poprawiając wagę tego samego dnia, wyzeruje obwody z tego dnia (R-167).

**Do zrozumienia:** `expo install` sam dopisał wyjątki od minimalnego wieku paczek, bo najnowsza wersja wyszła tego samego dnia. To zasada przeciw atakom na łańcuch dostaw: świeża paczka może być podmieniona, zanim ktoś to zauważy. Zamiast wyjątku przypiąłem wersję sprzed tygodnia.

### 2.12.2026 (noc) — Etapy A–H z docs/22, pierwsze części
**Zrobione (PR 35–47, każdy scalony po czterech zielonych sprawdzeniach):**
- Mapa mięśni policzona z modelu anatomicznego BodyParts3D (ADR 0047, R-138), trzy sylwetki do wyboru w Wyglądzie, podpis licencji w Pomocy.
- Etap A2 (R-139…R-142): „Zapisz serię” na stałym miejscu na dole, ochrona przed podwójnym dotknięciem po ostatniej serii, przerwa 2:00/3:00 zależnie od ćwiczenia, powiadomienie o końcu przerwy na życzenie, zapas suplementu przy zerze.
- Etap B (R-143…R-148): jeden tryb „powrót po przerwie” (tydzień, każde ćwiczenie lżejsze raz), cisza propozycji w tym tygodniu, propozycja ciężaru w dół, duży krok tylko zapracowany, jedna propozycja na ćwiczenie.
- Etap C (R-149…R-152): karta „Dziś” z przyciskiem w tym samym miejscu w każdym stanie, plan bez dni tygodnia proponuje najdawniej zrobiony trening, linijka dnia, pigułka offline pod kartą, poprawiony limit 4 kart.
- Etap D (R-153): zapas powtórzeń (RIR 0–4+) po zapisanej serii, na życzenie; widać go w Historii.
- Etap E (R-154, R-155): generator trzyma się wybranego czasu; „Mam 30 minut” w Innym treningu.
- Etap F (R-156, R-157): średnia wagi i poranne przypomnienie o wadze na życzenie.
- Etap G (R-158): „Zwiększ kontrast” w iOS daje czytelny akcent we wszystkich kolorach.
- Etap H (R-159): pełna kopia w pliku i przywracanie bez konta.
- Wiadomość na następny raz (R-160): notatka z ostatniego razu wraca w linijce dnia; „Dlaczego to widzę” i wyłącznik linijki (R-161).
- Niezależny przegląd całego nocnego kodu (agent czytający bez założeń autora): 9 uwag, 8 poprawionych (R-162), m.in. alarm przerwy dzwoniący po zakończonym treningu i kopia wskrzeszająca trwający trening.
- Łydki w planach (R-163): plany bez łydek 45% → 26%.

**Sprawdzone:** ok. 4230 testów, E2E, paczka produkcyjna, słowa prywatne. Symulacja 140 osób × 26 tygodni po etapie B: 0 naruszeń, za ciężkie propozycje 2,5%. Wszystkie 737 280 odpowiedzi „Plan dla mnie”: dni dłuższe niż wybrany czas 218 349 → 0, priorytet bez skutku 39% → 31%, plany łamiące regułę objętości 0,1% → 4,2% (głównie mało sprzętu albo dwa krótkie dni; plan to mówi). Podgląd w przeglądarce: mapa, ekran serii, karta „Dziś” w trzech stanach, zapas, arkusz wagi.
**Nie sprawdzone:** nic z tego na iPhonie. Powiadomienia (koniec przerwy, waga), wybór pliku przy przywracaniu i „Zwiększ kontrast” działają tylko na telefonie.

**Zostało z etapów:** C: waga, suplementy i rekord w linijce, przypinanie wybranej rzeczy. D: pasek przerwy, rząd ±, ostatni wynik zawsze widoczny, trwałe cofanie. E: nowe plany, poziom, wersja minimum. F: obwody (migracja na serwerze), wpis wagi w powiadomieniu. G: wykresy, przegląd dużego tekstu. I i J bez zmian.

**Sprawdź na iPhonie:** Wygląd → Sylwetka (trzy figury); seria do końca ćwiczenia i szybkie podwójne dotknięcie „Dalej”; Moduły → Timer przerwy → Powiadomienie o końcu przerwy, zablokuj telefon w przerwie; Ustawienia → Trening → Zapas powtórzeń; Inny trening → „Mam 30 minut”; arkusz wagi → przypomnienie; Konto → Zapisz pełną kopię → Przywróć z kopii; Ustawienia iPhone'a → Dostępność → Zwiększ kontrast. Nowy build EAS niepotrzebny (bez nowych modułów natywnych).

**Do zrozumienia:** reguła „+2 powtórzenia ponad zakres” wyglądała rozsądnie i przeszła testy, a w symulacji dawała dwa razy więcej za ciężkich propozycji. Zamieniona na rachunek: czy z najsłabszej serii (wzór Epleya) nowy ciężar mieści się w zakresie. Testy mówią, że kod robi, co napisano; tylko świat ze znaną prawdą (symulowana osoba) mówi, czy to, co napisano, jest dobre.

### 1.12.2026 — Etap A (docs/22), część 1: naprawy
**Zrobione:** R-130…R-137. Wszystkie wyszły z badań i symulacji; dwie serie z dwóch urządzeń, odczyt miar i sól odtworzone przed poprawką.
**Zostało z etapu A:** stałe miejsce przycisku „Zapisz serię” i ochrona przed podwójnym dotknięciem, powiadomienie o końcu przerwy, stan zapasu suplementu przy zerze, dziennik dawek.
**Sprawdź na iPhonie:** przerwa jako pigułka nie zasłania pól; „…” → Zamień po pierwszej serii; przepis z „pół szklanki” i przeliczanie porcji; kreatyna bez wpisanej dawki.
**Do zrozumienia:** testy i mutacje nie złapały zastoju, bo pilnowały reguły, a nie tego, czy reguła ma sens. Sens sprawdza dopiero świat, w którym znamy prawdę: wirtualna osoba, o której wiemy, że robi postęp.

### 30.11.2026 — Przegląd kodu z nocy i test na żywym serwerze
**Zrobione:** niezależny przegląd nowego kodu (sesje 9–11) i poprawki: przesunięcie tygodnia przeciekało na następny tydzień i na nowy plan; nowy plan pytał o „opuszczone” dni sprzed swojego powstania; propozycja zamiany zmieniała nie ten dzień, gdy ćwiczenie jest w dwóch; przepis po zmianie porcji pokazywał złe ilości; licznik rund stał, gdy jedno ćwiczenie superserii pominięto; minutnik czytał „1,5 godziny” jako 5 godzin; doba nie zmieniała się o północy przy otwartej apce; propozycje nie pojawiały się z samym upływem czasu. Nowy E2E: suplementy i przepisy na dwóch telefonach i żywym serwerze.
**Znane, zostawione:** odhaczenie i cofnięcie suplementu przy zerowym zapasie daje jedną porcję; generator przy 45 minutach potrafi ułożyć trening na ok. 65–72 min (reguły objętości wygrywają z czasem, do decyzji); lżejsze ciężary po przerwie trwają jeden trening, a docs/09 §6.5 mówi o jednym na każdy dzień (R-114; naprawione 2.12, R-144).
**Sprawdź na iPhonie:** Plan → zmień plan w środku tygodnia: Główna nie pyta o opuszczony dzień.
**Do zrozumienia:** te błędy nie wyszły w mutacjach, bo mutacje sprawdzają, czy testy pilnują napisanego kodu, a nie czy kod przewiduje sytuację, o której nikt nie pomyślał. Do tego potrzebny jest ktoś, kto czyta kod bez założeń autora.

### 30.11.2026 — Sesja 11, część 2: przepisy
**Zrobione:** moduł Moje przepisy (domyślnie wyłączony): lista z wyszukiwarką i kategoriami, polecany po treningu, szczegóły z przeliczaniem porcji i odhaczaniem, tryb gotowania z minutnikami i składnikami do kroku, formularz z wklejaniem całego przepisu. Wspólne pola formularzy przeniesione do `ui/FormParts`. Bez nowych zależności.
**Nie powstało:** zdjęcia przepisów (R-127).
**Sprawdź na iPhonie:** Moduły → Moje przepisy → Włącz; Ja → Moje przepisy; wklej prawdziwy przepis z notatek i zobacz, czy składniki i kroki trafiły na miejsce; tryb gotowania: minutnik, inny krok, powrót, zablokowanie telefonu na minutę; czy ekran nie gaśnie. Nowy build EAS niepotrzebny.
**Do zrozumienia:** minutnik nie odejmuje sekund, tylko pamięta godzinę końca i co ćwierć sekundy liczy różnicę. Dlaczego tak: iOS usypia JavaScript w tle, więc „−1 co sekundę” po minucie blokady pokazałoby nieprawdę, a zapisana godzina końca zawsze się zgadza. Tak samo działa przerwa w treningu.

### 30.11.2026 — Sesja 11, część 1: suplementy
**Zrobione:** moduł Suplementy (domyślnie wyłączony): czwarta zakładka, odhaczanie, dni z rzędu, ostatnie 7 dni, szczegóły z 4 tygodniami, formularz, zapas w opakowaniu, przypomnienia o porze, karta na Głównej. Wyłączony moduł: nie ma zakładki ani przypomnień, dane zostają. Pasek zakładek mieści cztery nazwy także na iPhonie SE z dużym tekstem. Przy okazji ustabilizowany jeden test generatora, który zależał od szybkości komputera.
**Nie powstało:** przypomnienie o kończącym się opakowaniu (R-123); przepisy, zdjęcia sylwetki, udostępnianie.
**Sprawdź na iPhonie:** Ustawienia → Moduły → Suplementy → Włącz; dodaj kreatynę z „Licz porcje” i przypomnieniem za 2 minuty; odhacz i cofnij; zablokuj telefon i poczekaj na przypomnienie; wyłącz moduł (zakładka znika, przypomnienie nie przychodzi). Nowy build EAS niepotrzebny.
**Do zrozumienia:** moduł nie wie nic o przypomnieniach, a `ReminderStore` nic o suplementach. Łączy je `composition`: daje magazynowi funkcję `others()`, czyli „co jeszcze ma dzwonić”. Dlaczego tak: iOS trzyma jedną wspólną listę powiadomień i podmieniamy ją w całości, więc musi ją układać jedno miejsce; dwa magazyny kasowałyby sobie nawzajem wpisy.

### 30.11.2026 — Sesja 10, część 3: moduł Inteligentny plan
**Zrobione:** Plan → Propozycje: progresja, zastój (zamiana na zamiennik), częsta zamiana na stałe, przegląd co 6 tygodni; przyjęcie z „Cofnij” przez 10 s, „Później”, sekcja w Planie (włączenie sekcji włącza moduł), cel w „Następnym treningu”. Moduł domyślnie wyłączony.

**Sprawdzone:** ok. 45 nowych testów, w tym symulacja 12 tygodni kogoś, kto idzie do przodu (ani jednej propozycji zmiany), i kogoś, kto stoi; 26 mutacji (7 przeżyło, 5 domknięte testami), podgląd.
**Nie sprawdzone:** iPhone; czas liczenia przy kilkuletniej historii.

**Nie powstało z zakresu Sesji 10:** lżejszy tydzień, postęp planu, zmiana zakresu przy zastoju, „Dopasuj do siebie” na gotowym planie (R-120).

**Scenariusz na iPhonie:** Moduły → Inteligentny plan; zrób ćwiczenie 3 × 12 → Plan → „1 propozycja do planu” → Przyjmij → Cofnij.

**Do zrozumienia:** reguły są czystą funkcją faktów (`proposalsFrom`). Skąd fakty pochodzą, wie tylko `createProposals`, więc 12 tygodni symuluje się w teście bez bazy i bez zegara.

### 30.11.2026 — Sesja 10, część 2: podpowiedzi
**Zrobione:** powrót po przerwie (lżejsze „Jak ostatnio”, arkusz wyboru), opuszczony dzień (Przesuń/Zostaw, tylko w tym tygodniu), mały wykres przy ćwiczeniu; trzy przełączniki w Ustawienia → Trening → Podpowiedzi.

**Sprawdzone:** ok. 75 nowych testów, mutacje, podgląd na dniu z opuszczonym poniedziałkiem.
**Nie sprawdzone:** na iPhonie; miejsce nad klawiaturą na najmniejszym telefonie z wykresem i superserią naraz (seria przewija się sama).

**Do zrozumienia:** „przesunięcie” to jedna notatka w ustawieniach, a tydzień liczy się z planu i tej notatki od nowa. Dlatego nic nie trzeba odkręcać: w nowym tygodniu notatka po prostu nie pasuje.

### 30.11.2026 — Sesja 10, część 1: plan dla mnie
**Zrobione:** generator planu (2–6 dni, 45/60/90 min, siła/sylwetka/sprawność, priorytety, sprzęt, ograniczenia), ekrany „Ułóż plan dla mnie” i „Twój plan jest gotowy” z rozkładem, seriami na partię i „dlaczego”; wejścia w Planie i na ekranach bez planu.

**Sprawdzone:** ok. 520 nowych testów na prawdziwej bazie ćwiczeń: wszystkie 45 kombinacji × 6 zestawów sprzętu spełniają te same reguły co gotowe plany (wyjątek: sam ciężar ciała, gdzie pilnowany jest kształt i sprzęt), priorytety, ograniczenia, determinizm. Najdłuższy plan liczy się 0,13 s na komputerze; na iPhonie nie zmierzone.
**Nie sprawdzone:** jakość planów okiem trenera; czas na iPhonie.

**Scenariusz na iPhonie:** Plan → Ułóż plan dla mnie → 4 dni, Pośladki i Plecy → Ułóż plan → przeczytaj „dlaczego” → Zacznij ten plan. Stary plan jest w Archiwum.

**Do zrozumienia:** reguły jakości są jedne. Te same funkcje sprawdzają gotowe plany w CI, liczą koszt w generatorze i piszą uczciwe „nie każda partia dostanie tyle serii”.

### 30.11.2026 — Sesja 9, część 5: superserie i obwody (koniec Sesji 9)
**Zrobione:** moduł Superserie: łączenie ćwiczeń w dniu planu (A1, A2…, obwody 3+), rozłączanie i porządkowanie przy przesuwaniu i usuwaniu; w treningu runda, pasek uczestników, automatyczna kolej, przerwa po rundzie. Zestaw „Na siłownię” ma teraz 9 modułów, „Wszystko” 10.

**Sesja 9 — czego z zakresu nie ma:** sekcje Propozycje i Postęp planu (Sesja 10), karty Suplementy/Aktywność (Sesje 11–12), nachylenie i tętno w cardio (zegarek), rekordy czasu i dystansu.

**Sprawdzone:** ok. 45 nowych testów, 22 mutacje (3 przeżyły: jedna domknięta, dwie równoważne), podgląd.
**Nie sprawdzone:** cała Sesja 9 na iPhonie.

**Scenariusz na iPhonie:** Moduły → Superserie → Plan → dzień → pierwsze ćwiczenie → „Superseria z następnym” → Zapisz → trening: po każdej serii apka przechodzi A1 → A2 → A1, a przerwa pojawia się dopiero po A2.

**Do zrozumienia:** kolej to jedna reguła („najmniej serii, przy remisie wcześniejszy”), więc pary, obwody, nierówne serie, pominięcia i start od środka nie potrzebują osobnych przypadków.

### 30.11.2026 — Sesja 9, część 4: rodzaje serii
**Zrobione:** masa ciała (sama, z obciążeniem, z gumą), czas (pierścień, Start/Zakończ, +15 s, wpisanie ręczne), cardio (czas i dystans), wszystko także na strony, w poprawce treningu, w szczegółach i w CSV. Do tej pory 18 z 163 ćwiczeń w bazie nie dało się w ogóle zapisać.

**Sprawdzone:** ok. 75 nowych testów (w tym zabicie apki w trakcie mierzenia i telefon, który zna tylko serie), 30 mutacji (3 przeżyły; dwie domknięte testami, trzecia nieistotna), podgląd.
**Nie sprawdzone:** wibracja po celu i przełącznik SwiftUI na iPhonie.

**Scenariusz na iPhonie:** w trakcie treningu „…” → Dodaj ćwiczenie → Deska → Start, zablokuj telefon na 20 s, odblokuj → Zakończ serię. Potem Podciąganie nachwytem → „+ obciążenie” → 10 × 8 → „z gumą” → 15 × 6. Historia → ten trening: wszystkie serie w swoich słowach.

**Do zrozumienia:** rodzaj serii to kształt (`DraftShape`), z którego wynikają pola, klawisze i kolejność. Siatka, poprawka i skrót pytają kształt, więc nowy rodzaj nie wymagał nowych ekranów.

### 30.11.2026 — Sesja 9, część 3: talerze, szacowany maks, notatka, miesiąc
**Zrobione:** cztery moduły etapu 2: Talerze na sztangę (gryf do wyboru), Szacowany maks (Epley/Brzycki, karta ćwiczenia i karta Historii), Notatka do treningu (podsumowanie, szczegóły, karta), Miesiąc w skrócie (ekran, karta). Wszystkie domyślnie wyłączone; zestaw „Na siłownię” ma teraz 8 modułów, „Wszystko” 9.

**Sprawdzone:** ok. 75 nowych testów, 22 mutacje (3 przeżyły, drobne), podgląd.
**Nie sprawdzone:** pisanie notatki na iPhonie (klawiatura nie może jej zasłonić).

**Do zrozumienia:** moduł nie zna kompozycji. Gdy potrzebuje „dzisiejszego miesiąca”, dostaje hook od funkcjonalności (`useCurrentMonth`), a granicy pilnuje lint.

### 30.11.2026 — Sesja 9, część 2: sekcje Planu, widok Tydzień, moduł Bilans
**Zrobione:** Plan → Lista | Tydzień (bloki z czasem, przeciąganie po przytrzymaniu, zamiana miejsc), sekcje (Następny trening, Bilans planu, Mapa mięśni, Czas tygodnia) z edycją i widokiem domyślnym; moduł Bilans tygodnia: ekran, spostrzeżenia, karta. „Nowy trening” jest teraz przyciskiem pod listą.

**Sprawdzone:** ok. 75 nowych testów, 21 mutacji (5 przeżyło, 3 domknięte testami), podgląd.
**Nie sprawdzone:** przeciąganie bloków na iPhonie. Wyłączony przełącznik przy komplecie sekcji (natywny).

**Do zrozumienia:** widoki nie liczą nic same. `loadOf` i `moveInWeek` to czyste funkcje, więc reguły da się sprawdzić bez ekranu, a ekran tylko je rysuje.

### 30.11.2026 — Sesja 9, część 1: karty ekranu głównego i Historii
**Zrobione:** wspólny mechanizm kart (tabela `screen_layouts`, synchronizacja, limit 4, Mała/Duża, kolejność, usuwanie, „Przywróć”), tryb edycji z drżeniem, galeria, 7 kart ekranu głównego, 5 kart Historii, przypięte ćwiczenia. Karty modułów dokłada manifest (`cards`). Poprawka: ekrany zakładek mają wysokość ekranu, a nie treści (w podglądzie koniec dłuższego ekranu chował się pod paskiem).
**Przegląd Etapu 1** na 375×667 z tekstem ×1,6: poprawione paski formularzy, nagłówki, steppery, kafle ustawień, wiersze biblioteki.

**Sprawdzone:** ok. 125 nowych testów, 29 mutacji (10 przeżyło, po dopisaniu testów zostały 3 drobne: kolejność i liczba ostatnich rekordów, kolejność listy przypinania, niewydany moduł), podgląd.
**Nie sprawdzone:** drżenie, przeciąganie i przytrzymanie karty na iPhonie.

**Scenariusz na iPhonie:** przytrzymaj kartę „Plan” → zmień na Małą, dodaj „Cel tygodnia” → przeciągnij → Gotowe. Historia → Dostosuj → Przypięte ćwiczenia → Wybierz → 3 ćwiczenia.

**Do zrozumienia:** karta to definicja (`CardDefinition`): komponent, hook z podsumowaniem i podgląd. Siatka nic nie wie o treści kart, a karta nic nie wie o siatce, dlatego nowa karta to jeden obiekt w jednym miejscu.

### 30.11.2026 — Sesja 8, część 3: przypomnienia
**Zrobione:** Ustawienia → Przypomnienia (treść, godzina, dni, przełącznik, usuwanie), lokalne powiadomienia, zgoda przy pierwszym, stan odmowy; instrukcja TestFlight w docs/00 §6.

**Sprawdzone:** ok. 40 nowych testów, 23 mutacje (3 przeżyły, po testach żadna), podgląd. **Nowa zależność:** `expo-notifications` (ADR 0046), więc potrzebny będzie build z tą biblioteką; w Expo Go jest.
**Nie sprawdzone:** czy powiadomienie naprawdę dzwoni na iPhonie; liczba znaków i dźwięk.

**Scenariusz na iPhonie:** Ustawienia → Przypomnienia → „Kreatyna”, za 2 minuty, dzisiejszy dzień → zgoda → zablokuj telefon i poczekaj. Potem wyłącz zgodę w Ustawieniach iPhone'a i wróć do apki: ma być jedna spokojna linijka.

**Do zrozumienia:** podmiany harmonogramu idą jedna po drugiej w kolejce. Dwie naraz zostawiłyby na telefonie obie listy powiadomień.

### 30.11.2026 — Sesja 8, część 2: pierwsze uruchomienie
**Zrobione:** imię, kolor i trzy drogi na start; wklejanie planu z rozpoznawaniem dni, ćwiczeń, serii i ciężarów; „Zacznę od razu” (generator treningu na teraz: partia, miejsce, czas, zamiana ćwiczeń); pusty trening; dodawanie ćwiczenia w trakcie; „Zapisz w planie” po treningu spoza planu.

**Sprawdzone:** ok. 330 nowych testów, w tym parser (38 zapisów ćwiczenia, 22 nagłówki dnia, plan z makiety, 500 losowych tekstów) i generator we wszystkich 72 kombinacjach na prawdziwej bazie; 47 mutacji (7 przeżyło, po testach zostały dwie nieistotne); router prawdziwy; E2E: nowe konto dostaje pytania, odpowiedź z jednego telefonu liczy się na drugim. Cała droga obejrzana w podglądzie (`?reset&plan=no&start`).
**Nie sprawdzone:** cokolwiek na iPhonie, w tym pierwsze logowanie prawdziwym kontem Apple.

**Scenariusz na iPhonie (świeże konto albo po „Usuń konto”):**
1. Zaloguj się: chwila „Pobieram Twoje dane…”, potem imię → kolor → „Jak chcesz zacząć?”.
2. „Wpiszę swój plan” → Wklej tekst → wklej własny plan z notatek.
3. Drugie konto: „Zacznę od razu” → Pośladki i nogi → zamień jedno ćwiczenie → zrób 2 serie → Zakończ → „Zapisz w planie”.
4. Na koncie z planem po ponownym zalogowaniu pytań nie ma.

**Do zrozumienia:**
- **Zapadka.** `Arrival` raz wpuszcza do środka i przestaje obserwować, więc reszta apki nic za to nie płaci i nikt nie wróci do pytań.
- **Parser osobno od dopasowania.** Parser zna tylko tekst, biblioteka tylko nazwy; łączy je mała funkcja, którą testuje się bez ekranu.

### 30.11.2026 — Sesja 8, część 1: Ja, Ustawienia, Moduły, Konto
**Zrobione:** Ja (imię, wzrost, cel, waga z wykresem, sumy), Ustawienia z wyszukiwarką i synonimami, Trening, Wygląd (8 kolorów na żywo, motyw, tło), Wibracje i ruch, Moduły z zestawami i stronami modułów, Konto (stan kopii, ponowne logowanie, eksport CSV, wylogowanie, usunięcie konta), Pomoc, „Przywróć prosty układ”.

**Sprawdzone:** ok. 130 nowych testów, 35 mutacji (5 przeżyło, po testach została jedna para zabezpieczeń robiących to samo), E2E na żywym Django: profil i waga na drugim telefonie, usunięcie konta, odmowa dla drugiego telefonu, ponowna rejestracja na pustym koncie. Ekrany obejrzane w podglądzie.
**E2E znalazło błąd:** serwer nie tworzy profilu, więc „Moje dane” nigdy by się nie pojawiły (R-69).
**Nowa zależność:** `expo-file-system` (plik CSV do arkusza udostępniania, ADR 0045).
**Nie sprawdzone:** cokolwiek na iPhonie, w tym arkusz udostępniania pliku i usunięcie konta u prawdziwego Apple.

**Scenariusz na iPhonie:**
1. Trening → ikona osoby: imię, wzrost, waga.
2. Ustawienia → Wygląd: każdy kolor, jasny motyw, grafitowe tło.
3. Ustawienia → wpisz „odpoczynek” i „zapis”, przełącz w wynikach.
4. Moduły → „Na siłownię” → Zastosuj; timer działa w treningu.
5. Konto → Eksportuj dane → zapisz w Plikach i otwórz w Excelu albo Numbers.

**Do zrozumienia:**
- **Kolejność przy kasowaniu.** Gdyby telefon wyczyścił się pierwszy, a serwer odmówił, konto zostałoby bez możliwości usunięcia z apki.
- **Formuły w CSV.** Arkusz kalkulacyjny wykona tekst zaczynający się od „=”, dlatego eksport go unieszkodliwia.

### 30.11.2026 — Sesja 7: plan i biblioteka
**Zrobione:** zakładka Plan, edycja dnia (nazwa, dni, kolejność przeciąganiem, serie, powtórzenia, przerwa, typ, L/P), biblioteka z wyszukiwarką i partiami, karta ćwiczenia z „Dodaj do planu”, Dodaj do planu, własne ćwiczenie, brak wyników, katalog i szczegóły gotowych planów („Weź dzień”, „Użyj całego planu”), archiwum, zamiana w trakcie treningu (tylko dziś / na stałe, z wyszukiwarką). Zniknęły martwe przyciski „Ułóż plan” i „Pusty trening”.

**Sprawdzone:** ok. 190 nowych testów, 53 mutacje (13 przeżyło pierwszy przebieg; po testach zostały drobiazgi), każdy z 10 gotowych planów daje się użyć w całości, E2E na żywym Django: plan, edycja, własne ćwiczenie, zamiana planu i przywrócenie docierają na drugi telefon. Ekrany obejrzane w podglądzie. Dodanie ćwiczenia z biblioteki: Plan → Ćwiczenia → + → Dodaj (4 dotknięcia).
**Nie sprawdzone:** cokolwiek na iPhonie: przeciąganie kolejności, klawiatura systemowa przy polach, płynność listy 163 ćwiczeń, VoiceOver.

**Scenariusz na iPhonie:**
1. Plan → Góra: zmień nazwę, dni i kolejność, „Zapisz”; Main pokazuje zmianę.
2. Dotknij ćwiczenia: serie, powtórzenia, przerwa, „Zamień”.
3. Plan → Ćwiczenia → „+” → „Dodaj”. Wpisz „hip thrust kula” → „Dodaj „Hip thrust kula””.
4. Gotowe plany → Full Body → „Użyj całego planu”; potem Archiwum → „Przywróć”.
5. W trakcie treningu „…” → Zamień: „Tylko dziś” i „Na stałe w planie”.

**Do zrozumienia:**
- **Zapis tylko tego, co się zmieniło.** Edytor porównuje wiersze, więc zmiana jednej serii wysyła jeden rekord, a nie cały dzień.
- **Kompozycja łączy funkcjonalności.** Biblioteka nie zna planu; `LibraryRoute` mówi jej tylko, co pokazać przy ćwiczeniu i co zrobić po dotknięciu.

### 30.11.2026 — Sesja 6, część 3: Historia
**Zrobione:** Historia (kalendarz z przesuwaniem miesięcy, wykres najczęstszego ćwiczenia, lista), szczegóły treningu, poprawianie i usuwanie zakończonego treningu, Rekordy i odznaki (moduł), karta ćwiczenia z wykresem i techniką.

**Sprawdzone:** ok. 110 nowych testów, w tym ekrany na prawdziwym magazynie i SQLite oraz prawdziwy router; 40 mutacji (pierwszy przebieg przepuścił 13, po testach i jednym uproszczeniu zostały trzy: rozgrzewka, której nie da się jeszcze wpisać, remis w rekordzie powtórzeń i zabezpieczenie zapisu za wyłączonym przyciskiem); E2E na żywym Django: poprawiona seria zmienia rekord na obu telefonach, a usunięty trening znika też na drugim; każdy ekran obejrzany w podglądzie.
**Podgląd znalazł:** dodana seria była pod klawiaturą (lista przewija się teraz do wpisywanej serii) i „bodyweight” zamiast „masa ciała”.
**Nie sprawdzone:** cokolwiek na iPhonie, w tym systemowy wybór daty, przesuwanie miesięcy palcem, przeciąganie kolejności, VoiceOver.

**Scenariusz na iPhonie:**
1. Historia: przesuń palcem kalendarz na październik i z powrotem; dotknij dnia z treningiem.
2. „Edytuj”, popraw ciężar, „Gotowe”: zmienia się objętość, rekord i wykres.
3. „Edytuj”, „−” przy serii, „Anuluj”: nic się nie zmieniło.
4. Zmień datę i czas trwania; trening przechodzi na inny dzień kalendarza.
5. „+ Ćwiczenie”, wpisz serię; zmień kolejność uchwytem.
6. „Usuń trening” pyta w arkuszu; po potwierdzeniu wracasz do Historii.
7. Rekordy → ćwiczenie → wykres Ciężar / Powt.

**Do zrozumienia:**
- **Kopia robocza.** Poprawka dzieje się na kopii w pamięci, więc „Anuluj” nie musi niczego cofać, a zapis jest jedną transakcją.
- **Numer wersji zamiast kopiowania danych.** Ekrany subskrybują jedną liczbę i czytają bazę od nowa, gdy się zmieni.

### 29.11.2026 — Sesja 6, część 2: podsumowanie
**Zrobione:** Podsumowanie, Pierwszy trening, Dostosuj (przeciąganie, VoiceOver), rekordy i odznaki jako moduł w dwóch slotach, karta „Niedokończony trening”, animacje 5 (błysk rekordu), 7 (przewijane cyfry na kafelkach) i 13 (kropka dnia po powrocie na Main).

**Sprawdzone:** testy ekranów na prawdziwym magazynie i SQLite, router prawdziwy, 51 mutacji ekranów (pierwszy przebieg przepuścił 19; po testach została jedna: kropka dnia, której ruchu test nie widzi).
**Nie sprawdzone:** cokolwiek na iPhonie. Najbardziej ryzykowne: przeciąganie wierszy, przewijane cyfry przy dużym tekście, błysk, przejście „Zakończ” → podsumowanie, otwarcie Dostosuj nad podsumowaniem.

**iPhone, zrzuty z 30.11.2026:** trening z planu zaczyna się z nazwą, sprzętem i „3 × 8–12”, „Zakończ” prowadzi do podsumowania, kafelki są poprawne, trening i odznaka są na serwerze. Poprawione: pusty ekran, gdy nie ma z czym porównać, i niebieska poświata pod ✓ (makieta ma czarny cień).

**iPhone, czerwony ekran (30.11.2026):** klucz Reacta z nazwy ćwiczenia powtórzył się, bo plan przyszedł przed biblioteką i wszystkie nazwy były „–”. Poprawione w 5 miejscach (klucz z identyfikatora albo kolejności), a Main nie pokazuje kresek, tylko czeka na nazwy. Testy tego nie widziały, bo `console.error` ich nie zatrzymywał; teraz każdy taki komunikat jest błędem testu.

**iPhone, kolejne zrzuty (30.11.2026):** działają serie, technika z mapą mięśni, arkusz maszyny i podsumowanie (3 serie są na serwerze). Poprawione: siatka 3 serii z „Jak seria N” nie mieściła się o ok. 17 pt, „Ustawienie maszyny” przy sztandze, podwójny odstęp po pustej sekcji podsumowania.

**Podgląd w przeglądarce (30.11.2026)** znalazł trzy błędy, których nie widziało 1559 testów: przy L/P kolejne serie chowały się pod klawiaturą (lista przewija się teraz do aktywnej serii), nieaktywny przycisk nie był wygaszony przy ograniczonym ruchu, a zwolnienie blokady wygaszania mogło zgłosić nieobsłużony błąd. Do tego wiersze L/P mają 52 pt jak na makiecie, a zwinięta przerwa nie zasłania paska postępu.

**Przegląd całej apki w podglądzie (30.11.2026):** iPhone 16 Pro i SE, tekst ×1,6 i ×2, 8 akcentów × 3 tła, animacje wyłączone i pełne, każdy ekran obok makiety.
Poprawione: miejsce na serie na SE i przy dużym tekście, „Cofnij” wypychające „+ Seria”, „−21 powt. łącznie” po krótszym treningu, łamanie „Objętość” i „8–12”, napisy wychodzące poza przycisk, martwy przycisk w Historii; zgodność z makietą: kreski w pustych polach, etykiety i cyfry L/P, pierścień i cyfry przerwy, ✓.
Znane, nieruszone: martwe przyciski „Ułóż plan”, „Wybierz gotowy plan” i „Pusty trening” (Sesje 7 i 10); zakładka Plan mówi „Zacznijmy od planu” także z planem (Sesja 7), Historia jest pusta także po treningach (część 3); kontrast tekstu drugorzędnego w jasnym motywie 2,9–3,3 (Sesja 15); arkusz Wyboru ma tytuł 22 wg docs/03, a makieta 26.

**Scenariusz na iPhonie:**
1. Zrób trening z jedną serią i „Zakończ”: „Pierwszy trening za Tobą” (jeśli na koncie są już treningi, zobaczysz zwykłe podsumowanie).
2. Zrób ten sam trening drugi raz z większym ciężarem: rekord z błyskiem i jedną wibracją, strzałka „+2,5 kg”.
3. „Dostosuj”: przeciągnij „Tydzień do tygodnia” na górę, wyłącz „Serie”. „Gotowe” i sprawdź podsumowanie.
4. Galeria → Moduły → wyłącz `records`: w podsumowaniu i w Dostosuj nie ma rekordów ani odznak.
5. „Gotowe” → na Main kropka dnia się wypełnia.

**Do zrozumienia:**
- **Sloty oddzielają moduł od rdzenia.** Podsumowanie nie wie, co to rekord; pyta, kto chce coś pokazać w tym miejscu.
- **Jedno źródło prawdy dla przełącznika.** Dwa przełączniki tego samego prędzej czy później się rozjadą.
- **Animacja dopiero, gdy ktoś patrzy.** Kropka czeka na powrót na ekran, inaczej wypełniłaby się pod podsumowaniem.

### 29.11.2026 — Sesja 6, część 1: rekordy, porównania, odznaki
**Zrobione:** rekordy (ciężar, powtórzenia, L/P), porównanie z poprzednim treningiem, „3 × 12”, „najmocniejsza od N tygodni”, 10 rodzajów odznak, lokalna tabela rekordów (migracja 0003), przeliczanie po zakończeniu, pobraniu zmian i starcie. Ekranów jeszcze nie ma.

**Sprawdzone:** ok. 200 testów silnika, w tym losowe historie (krok po kroku = od zera), 82 celowe mutacje (pierwsze przebiegi przepuściły 17; po testach i dwóch uproszczeniach wszystkie wykryte), E2E na żywym Django: drugi telefon liczy te same rekordy i ma te same odznaki. Mutacje znalazły błąd: odświeżenie wywołane ze środka odświeżania uruchamiało drugie równolegle. Pomiar na komputerze, 3 lata i 11,7 tys. serii: od zera 70 ms w kawałkach, po treningu 7 ms, podsumowanie 16 ms.
**Nie sprawdzone:** cokolwiek na iPhonie, w tym migracja bazy do wersji 4 i czasy.

**Do zrozumienia:**
- **Odcisk zamiast oznaczania zmian.** Nie trzeba pamiętać o każdej drodze, którą zmienia się seria; wystarczy porównać dwie liczby.
- **Idempotencja.** Przyznanie odznaki dwa razy nic nie zmienia, więc po zabiciu apki wystarczy przyznać jeszcze raz.
- **Funkcjonalności się nie znają.** Historia nie importuje treningu; łączy je `composition/createHistory.ts`.

### 29.11.2026 — Sesja 5, część 2: ekrany treningu
**Zrobione:** Main, Wybór, Seria z L/P, menu, zamiana, technika, zakończenie, moduły „Szybkie powtórzenie”, „Ustawienie maszyny” i „Timer przerwy” jako wtyczki, animacje serii i ✓, wibracje, VoiceOver, niewygaszany ekran (ADR 0042). Przykładowy plan jest na lokalnym koncie.

**Sprawdzone:** testy całych ekranów na prawdziwym magazynie i SQLite (26), mutacje ekranów i modułów (27: pierwszy przebieg wykrył 17, po dopisaniu testów wszystkie), router prawdziwy, E2E na żywym Django: plan z serwera → trening offline z L/P → zabicie w połowie → koniec → drugi telefon ma te same serie.
**Nie sprawdzone:** wygląd i zgodność z makietą, płynność, gest przesunięcia, wibracje, czas zapisu, VoiceOver i większy tekst na prawdziwym iPhonie. Testy nie rysują pikseli.

**iPhone, pierwsze zrzuty (29.11.2026):** działają Main, „Trwa trening”, zapis serii, „Jak seria 2”, przerwa, menu, technika, „Zakończ” z powrotem na Main; trening z 2 seriami jest na serwerze. Próba szła na „Testowej serii” z galerii, więc ćwiczenie nie miało nazwy. Poprawione: pusta linia w nagłówku, obcięte „+2”, klawisze bez pola do wpisania, strzałki przy czynnościach, za wysokie arkusze menu i zakończenia, poświata nieaktywnego przycisku; „Testowa seria” kończy się od razu.

**Scenariusz na iPhonie:**
1. Otwórz apkę, poczekaj na synchronizację: Main pokazuje plan („Góra” w poniedziałek, w niedzielę „Dziś wolne”, wtedy „Inny trening”).
2. Przytrzymaj pierwszą zakładkę → galeria → Moduły → włącz `restTimer`.
3. Zrób „Górę”: 5 ćwiczeń po 3 serie. Sprawdź „Jak seria 1”, zwinięcie przerwy, +30 s, przejście do następnego ćwiczenia.
4. W połowie wpisz jedną cyfrę i zabij apkę. Po otwarciu: „Trwa trening”, w polu ta sama cyfra.
5. Popraw i usuń serię, „Cofnij”. Pomiń i zamień ćwiczenie w „…”.
6. Czwartkowy dzień (Pośladki + nogi): przysiad bułgarski ma wiersze L i P.
7. Tryb samolotowy, „Zakończ”, potem sieć: trening jest w bazie na komputerze.
8. „Ogranicz ruch”, VoiceOver (pasek postępu zmienia ćwiczenie), największy tekst.

**Do zrozumienia:**
- **Selektor zamiast całego stanu.** Komórka czyta tylko swój tekst, więc cyfra rysuje jedną komórkę, a nie siatkę i klawiaturę.
- **Zdarzenie zamiast importu.** Timer słucha „zapisano serię”; rdzeń nie wie, że timer istnieje, dlatego wyłączony moduł nie zostawia śladu.
- **Moment końca zamiast licznika.** Uśpiona apka nie odlicza, ale godzina końca pozostaje prawdziwa.
- **Dotknięcie, nie puszczenie.** Klawisz reaguje na `pressIn`; zwykły `onPress` czeka, aż palec się podniesie.

### 29.11.2026 — Sesja 5, część 1: logika i dane treningu
**Zrobione:** wpis serii, siatka ćwiczenia, odczyt ekranu głównego, trwający trening z wznowieniem po zabiciu apki, zamiana i pominięcie, „Jak seria N” i „Jak ostatnio”, krótkie nazwy ćwiczeń. Ekranów jeszcze nie ma.

**Test przed kodem:** setDraft (70), setGrid i overview (54), magazyn treningu (68, potem więcej) powstały jako czerwone testy. Przegląd własnego kodu dał trzy kolejne czerwone testy; najważniejszy: zabicie apki między zapisem serii a zapisem postępu zostawiłoby stare liczby w polach.

**Sprawdzone:** zabicie po każdym z 18 kroków, 96 celowych mutacji (pierwszy przebieg wykrył 81, po dopisaniu testów wszystkie). Próg pokrycia wykrył jeszcze jeden błąd: „Jak ostatnio” czyściło pola, gdy ćwiczenie zmieniło się z obustronnego na L/P.
**Nie sprawdzone:** cokolwiek na iPhonie, w tym czas zapisu (budżet 50 ms) i migracja bazy do wersji 3.

**Do zrozumienia:**
- **Stan wyliczany zamiast przechowywanego.** Wiersze siatki nie są zapisane nigdzie: wynikają z serii i planu, więc nie mogą się z nimi rozjechać.
- **Jedna transakcja na dwie rzeczy, które muszą się zgadzać.** Dwa osobne zapisy zawsze mają chwilę pomiędzy.
- **Tekst zamiast liczby w polu.** Liczba nie odróżni „22” od „22,”, a 16,15 × 1000 w liczbach zmiennoprzecinkowych nie jest równe 16150.

### 29.11.2026 — Sesja 4: treści
**Zrobione:** 163 ćwiczenia z opisami, 10 planów, reguły jakości w Pythonie i TS, JSON Schema, import szkiców (714 z 876), `seed_user_plan`; w apce treści w SQLite (wbudowane + z serwera), wyszukiwarka, `BodyMap`, `ExerciseThumb`, galeria „Mapa mięśni” i „Ćwiczenia”.

**Sprawdzone:** testy, 24 wspólne przypadki reguł w obu językach, celowe mutacje (treści i reguły: pierwszy przebieg 41 z 44; apka: pierwsze przebiegi przepuściły kilkanaście; po dopisaniu testów i usunięciu zbędnego kodu wszystkie wykryte), E2E pobrania treści z żywego Django. Rysunek obejrzany w przeglądarce w 240, 120, 70 i 40 pt.
**Na iPhonie (Expo Go, 29.11.2026):** apka wstaje po migracji bazy, mapa i miniatury rysują się poprawnie, wyszukiwanie 3,6–5,7 ms (budżet 8 ms). Wykryte i poprawione: alias wygrywał z nazwą („wio”), „lat” znajdowało „łatwiejsze”. **Nie sprawdzone:** czy testowa seria przetrwała migrację, tryb samolotowy, czas rozpakowania treści. Poprawność opisów i planów ocenia człowiek, nie reguły.

**Odstępstwa:** testy powstały razem z kodem (docs/17 §8). Odrzucone jedno ćwiczenie: unoszenie palców stóp trenuje piszczel, którego nie ma na liście mięśni.

**Scenariusz na iPhonie:** galeria → „Mapa mięśni”: przewiń chipy, obejrzyj 120, 70 i 40 pt. „Ćwiczenia”: wpisz `latpuldown`, `wycisk na barki`, `pszysiad`; pod polem jest czas (budżet 8 ms; na komputerze w Jest 4–5 ms, przed przyspieszeniem 16–23 ms). Zabij apkę, włącz tryb samolotowy przed otwarciem galerii: ćwiczenia są. Seria testowa z Sesji 3 ma zostać po migracji.

**Nowy build EAS:** niepotrzebny (`react-native-svg` jest w Expo Go).

**Następnym razem:** Sesja 5 (trening). Agregat `Session` i klawiatura; pigułka Offline wraca na ekran serii.

**Do zrozumienia:**
- **Wspólne przypadki zamiast wspólnego kodu.** Reguły są w dwóch językach, bo serwer i telefon liczą je osobno. Plik z przypadkami sprawia, że rozjazd od razu czerwieni CI.
- **Ćwiartki serii.** Pół serii pomocniczej i pół za lędźwie to ćwierć. Liczby całkowite nie gubią się w zaokrągleniach i dają ten sam wynik w Pythonie i JS.
- **Klasy trafień w wyszukiwarce.** Punkty klas są daleko od siebie, więc popularność rozstrzyga tylko remisy, nigdy nie przebija dokładnego trafienia.
- **Wersja przesuwana na końcu.** Przerwane pobieranie powtórzy się w całości, a ponowne zapisanie tego samego nic nie zmienia.

### 29.11.2026 — Sesja 3, część 2: ustawienia, moduły, Powitanie
**Zrobione (etapy 6–12 planu):** 23 ustawienia i 19 modułów w rejestrach, sloty, zestawy 5/11/19; motyw, animacje i haptyka z ustawień; `en.json`; Powitanie z logowaniem; konto i synchronizacja podłączone do apki; pigułka Offline; granica błędu na każdym ekranie; Sentry z listą dozwolonych pól; panel „Dane i konto” w galerii (zastąpił próbę).

**Sprawdzone:** testy, 56 celowych mutacji (pierwszy przebieg wykrył 47, po dopisaniu testów wszystkie), E2E na żywym Django, paczka produkcyjna bez panelu.
**Na iPhonie (Expo Go, 29.11.2026):** Powitanie, logowanie, konto i pierwsza synchronizacja (`ostatnio: Done`). Układ Powitania zgodny z PNG; ikona miała połysk i niebieską poświatę zamiast czarnego cienia, poprawione (niesprawdzone). Testowa seria z telefonu jest na serwerze.
**Nie sprawdzone na iPhonie:** offline i pigułka, kolor po restarcie, czyszczenie i wylogowanie (kroki 3–8 scenariusza). Ponadto: start przed i po (budżet 1 s) niezmierzony; wysyłka do Sentry; Apple po polsku w buildzie; 120 Hz.

**Znalezione w przeglądzie:**

| Plik | Problem | Zasada | Poprawka |
|---|---|---|---|
| `OfflinePill`, `WelcomeScreen` | VoiceOver nie odczytałby błędu (`accessibilityLiveRegion` działa tylko na Androidzie) | dostępność | `useAnnouncement` |
| `AppProviders` | język ustawiany w trakcie renderowania | React | efekt przed malowaniem |
| `sqliteSettingsRepository` | ekran mógł zapytać zamkniętą bazę o język | §6 | wartość w pamięci |
| `app/_layout.tsx` | **wykryte na iPhonie:** galeria poza bramką logowania, więc niezalogowana osoba zaczynała w niej zamiast na Powitaniu, bez powrotu (tylko build deweloperski) | testy | `AppNavigator` i 6 testów na prawdziwym routerze |
| `ActiveAccount` | po wyczyszczeniu danych ekrany czekały na odpowiedź serwera, mając zamkniętą bazę | §6 | zmiana ogłaszana od razu |

**Odstępstwa:** testy powstały razem z kodem (docs/17 §8). Powitanie: ikony SF zamiast szkiców, poświata to gradient, zdanie o regulaminie ukryte (D-25).

**Scenariusz na iPhonie (Expo Go, `pnpm dev`):**
1. Otwórz apkę: **Powitanie**. Porównaj z `Powitanie.png`.
2. Dotknij Apple → zakładka Trening. Przytrzymaj zakładkę → galeria → „Dane i konto”: `Sync: stoi · ostatnio: Done`.
3. Zmień kolor, zabij apkę, otwórz: kolor od pierwszej klatki, bez mignięcia Powitania.
4. Tryb samolotowy (Wi-Fi też wyłączone): pigułka na Treningu. W panelu „Zapisz testową serię”: `do wysłania` rośnie. Zabij i otwórz: seria jest. (Expo Go potrzebuje Metro do startu, więc przed otwarciem włącz sieć albo pomiń zabijanie.)
5. Włącz sieć: pigułka znika, `do wysłania: 0`.
6. „Wyczyść dane tego konta” → Powitanie → zaloguj: serie i kolor wracają.
7. Tryb samolotowy → „Wyloguj” → sieć → zaloguj: nic nie zginęło.
8. VoiceOver, większy tekst, „Ogranicz ruch” na Powitaniu.

**Nowy build EAS:** niepotrzebny (Expo Go). Pierwszy development build powstanie już z tymi bibliotekami.

**Następnym razem:** Sesja 4 (treści).

**Do zrozumienia:**
- **Konteksty zamiast jednego kontenera.** Ekran pyta kontekst, a nie importuje kontenera, bo kontener importuje ekran: byłby cykl. Alternatywa: globalny singleton, którego nie da się podmienić w teście.
- **Lista dozwolonych, nie zakazanych.** Filtr usuwający znane pola przepuści pole dodane w nowej wersji SDK. Lista dozwolonych nie.
- **Nieznana wartość ustawienia to wartość domyślna, ale zapis zostaje.** Starsza apka nie psuje ustawienia z nowszej.
- **Ustawienie niezmienione nie jest zapisywane.** Inaczej pusta edycja miałaby nowszy czas i wygrałaby z prawdziwą zmianą z drugiego telefonu.
- **Test ekranu nie jest testem trasy.** Powitanie miało zielone testy, a apka go nie pokazywała, bo błąd był w bramce nad nim.
- Pytanie: „Skąd apka zna kolor przed pierwszą klatką?” → token z Keychain mówi, które konto, plik SQLite tego konta jest czytany synchronicznie, dopiero potem renderuje się React.

### 29.11.2026 — Sesja 3, część 1: baza, konto, synchronizacja
**Zrobione (etapy 0–5 planu):** baza na konto (19 tabel i 2 lokalne, migracje, outbox), repozytorium treningu, sesja logowania z odświeżaniem, synchronizacja, E2E prawdziwego klienta z żywym Django (`pnpm e2e:mobile`, job `e2e` w CI).

**Próba na iPhonie nie przeszła.** Najpewniej z powodu braku `.env.local`: bez adresu kod kończy się przed Apple, a w bazie nie powstało żadne konto. Treści komunikatu z telefonu nie znamy. Adres API wynika teraz z adresu Metro (R-16). **Powtórka na iPhonie (29.11.2026) przeszła:** Apple w Expo Go → konto → SQLite → push → pull 1 rekordu. Przed sukcesem pojawiło się `AppleFailed`, najpewniej z nakładających się prób; `createSignIn` prowadzi teraz jedną naraz. Przycisk Apple jest w Expo Go po angielsku (zgodnie z przewidywaniem, w buildzie sprawdzić).

**Sprawdzone:** 60 losowych symulacji dwóch urządzeń, przerwanie w każdym kroku cyklu, 46 celowych mutacji (wszystkie wykryte; pierwszy przebieg wykrył 42), 6 scenariuszy na żywym serwerze.
**Nie sprawdzone:** na iPhonie: Keychain, odświeżanie tokenu, NetInfo, nowa baza i `Synchronizer` (próba używa tylko logowania, expo-sqlite i `fetch`), czas stosowania kawałka pull (budżet 8 ms).

**Odstępstwo:** testy bazy, konta i sync powstały razem z kodem, nie przed nim (docs/17 §8); sprawdzają je mutacje.

**Jeszcze niepodłączone:** `AuthSession` i `Synchronizer` nie mają miejsca w kompozycji apki, w galerii działa tylko próba. Połączenie jest w części 2.

**Zostało (część 2):** ustawienia i motyw, moduły i sloty, i18n, Powitanie, Offline, granice błędu, Sentry, panel deweloperski, repozytoria ustawień i profilu (przesunięte z etapu 3, bo dopiero tam mają użycie).

**Nowy build EAS:** niepotrzebny (Expo Go).

**Do zrozumienia:**
- **Numer zamiast flagi „wysłane”.** Edycja w trakcie wysyłki dostaje nowy numer, więc potwierdzenie starego niczego nie kasuje. Alternatywa: blokada edycji na czas sieci, niedopuszczalna w treningu.
- **Dlaczego przy remisie wygrywa telefon.** Serwer przy równym czasie przyjmuje przychodzącą zmianę, więc telefon musi myśleć tak samo; inaczej oba miałyby inną wersję.
- **Pojedyncze odświeżanie.** Refresh token jest jednorazowy; dwa odświeżenia naraz wyglądają dla serwera jak kradzież.
- **Test na żywym serwerze obok fałszywki.** Fałszywka pozwala zasymulować awarie, ale tylko żywy serwer dowodzi, że obie strony rozumieją ten sam kontrakt.

### 29.11.2026 — Sesja 2: przegląd po scaleniu
Pierwszy PR scalono bez pełnego `/przeglad-kodu`. W przeglądzie każdy z ośmiu błędów backendu najpierw dostał czerwony test:

| Plik | Problem | Zasada | Poprawka |
|---|---|---|---|
| `sync/selectors.py` | pełny pull powyżej 500 rekordów po czyszczeniu kończył się 410 w nieskończoność | §10 | próg `floor` w kursorze |
| `sync/api.py` | dwie edycje rekordu w paczce: nie wiadomo, która odrzucona, więc klient mógł zgubić zmianę | §10 | `index` |
| `accounts/apple.py` | zegar serwera sekundę za Apple blokował logowanie | §16 | tolerancja 60 s |
| `accounts/apple.py` | klucz innego typu w JWKS blokował logowanie wszystkim | §6 | pomijanie kluczy innych niż RSA |
| `accounts/services.py` | nonce kasowany, zanim token przestanie być przyjmowany | §16 | zapas 1 h |
| `common/throttling.py` | stan limitu współdzielony między wątkami: żądanie jednej osoby liczone drugiej | §16 | kopia na żądanie |
| `common/throttling.py` | jeden licznik na wszystkie trasy: sync zużywał limit konta | §16 | osobne zakresy |
| `config/settings/base.py` | cache powyżej 300 wpisów wyrzucał żywe liczniki | §16 | 100 000 wpisów |
| `package.json` | `pnpm dev` nie działał (błąd `--parallel`) | — | `pnpm run` z wzorcem; sprawdzone, uruchamia oba procesy |

404 testy; 39 mutacji, 38 wykrytych (pozostała jak poprzednio). Kontrakt pull się zmienił (R-15).

**Odstępstwa Sesji 2 od zasad:** testy powstawały razem z kodem, nie przed nim (docs/17 §8). `training` nie ma serwisów ani selektorów, bo zapisuje przez `sync`; `sharing` nie ma selektorów, bo otwarcie linku zwiększa licznik, czyli jest zapisem (§14).

**Do zrozumienia:**
- Pokrycie mówi, które linie się wykonały, a nie które kombinacje stanów. Błąd pętli leżał na styku dwóch poprawnych reguł: stronicowania i wygasania kursora.
- Nieprzezroczysty kursor: serwer może zmienić jego zawartość bez zmiany klienta.

### 29.11.2026 — Sesja 2: backend
**Zrobione:**
- Django 5.2 + Ninja: accounts, training (19 tabel), sync, content, sharing; `/api/v1`, jeden format błędów, id żądania, logi bez danych osobowych.
- Klient TypeScript z OpenAPI (`packages/api`). `pnpm dev:api`, `pnpm check:api`, job `backend` w CI.
- Obraz produkcyjny, `deploy/` (Compose, Caddy, szyfrowane kopie), runbooki, STRIDE, ADR 0025–0031, design/001 i 002.

**Sprawdzone, a czego nie:**
- 394 testy, pokrycie 99% (accounts i sync powyżej 90%). Testy współbieżne na dwóch połączeniach. Schemathesis na prawie całym API (bez wylogowania i usuwania konta; bez sprawdzania, czy poprawne dane są przyjmowane, a błędne odrzucane).
- 30 celowych mutacji: 29 wykrytych. Pozostała (dopuszczenie HS256 dla tokenu Apple) nic nie zmienia, bo klucz z JWKS jest typu RSA. Pierwszy przebieg wykrył 25; między innymi **brak filtra użytkownika w pull przechodził testy**. Kod był dobry, testy poprawione.
- Scenariusz end-to-end na żywym serwerze z fałszywym Apple.
- Obraz uruchomiony lokalnie w konfiguracji produkcyjnej z TLS. Wykrył błąd 500 w panelu admina (pliki statyczne), poprawiony. Kopia zaszyfrowana, odtworzona do pustej bazy i zgodna (liczby wierszy, MD5 planów, klucze obce).
- **Nie sprawdzone:** prawdziwe Apple, Hetzner, Let's Encrypt, wysyłka do zdalnego magazynu, prawdziwe Sentry.

**Decyzje:** ADR 0025–0031, docs/02 R-08…R-14, O-04 zamknięte (Hetzner).

**Do sprawdzenia na iPhonie:** `pnpm dev:api`, reguła zapory z docs/00 §8, Safari: `http://<IP>:8000/api/docs`. Nowy build EAS nie jest potrzebny.

**Następnym razem:** Sesja 3. Przed pisaniem sync przeczytaj „Kontrakt dla klienta” w design/001. Serwer wdraża się zawsze przed apką (nieznane pola są odrzucane).

**Do zrozumienia (do obrony na rozmowie):**
- **Dlaczego nie zwykła sekwencja jako kursor.** PostgreSQL nadaje numer przed commitem, więc 11 może być widoczne przed 10. Klient z kursorem 11 nigdy nie zobaczy 10. Licznik pod blokadą wiersza użytkownika nadaje numery w kolejności commitów. Alternatywa: logiczna replikacja, za ciężka.
- **Klucz `(user_id, id)`.** UUID tworzy telefon, więc ktoś mógłby podać cudzy. Złożony klucz i złożone klucze obce przenoszą izolację do bazy. Koszt: FK w SQL, bo Django ich nie ma.
- **Rotacja, która wybacza zgubioną odpowiedź.** Stary refresh token działa, dopóki następca nie został użyty; później jego użycie to kradzież i urządzenie jest unieważniane. Alternatywa: okno czasowe, które w piwnicy bez zasięgu nie wystarcza.
- **`epoch`.** Po odtworzeniu kopii serwer wie mniej niż telefon. Bez osobnego sygnału pełny pull skasowałby nowsze dane.
- **Test przez mutację.** Pokrycie 99% nie wykryło pustego testu izolacji; zepsucie kodu tak.
- Pytanie: „Co, gdy zegar telefonu spieszy się o rok?” → `updated_at` jest przycinany do czasu serwera, więc kolejne edycje nadal wygrywają.
- Pytanie: „Skąd wiesz, że nowy endpoint nie ujawni cudzych danych?” → metatest porównuje trasy z OpenAPI z listą testów izolacji i nie przechodzi, gdy któregoś brakuje.
- Pytanie: „Co z usunięciem konta, gdy Apple nie odpowiada?” → dane znikają od razu, w kolejce zostaje tylko zaszyfrowany token, komenda ponawia.

### 29.11.2026 — Sesja 1: monorepo, design system, szkielet nawigacji
**Zrobione:**
- Monorepo pnpm (Expo SDK 58.1, RN 0.88, TS strict+), ESLint, Prettier, husky, commitlint, gitleaks, GitHub Actions.
- Granice architektury: eslint-plugin-boundaries i dependency-cruiser; 11 reguł, każda z celowo zepsutym przykładem.
- `core/domain` metodą TDD (pokrycie 100%), format liczb i dat, haptyka jako port.
- `packages/design`: tokeny z docs/03 i docs/10 (pokrycie 100%). Inter z cechami makiety i krojem Display.
- Komponenty UI z docs/13 Sesja 1, galeria deweloperska, trzy zakładki z pustymi stanami.
- README (EN), 24 ADR-y, C4, CHANGELOG. 174 testy zielone.

**Sprawdzone, a czego nie:**
- Kroki CI uruchomione na czystym Linuksie w Dockerze. Gałąź z zepsutą granicą: czerwony lint i test architektury. Na GitHubie pierwsze przebiegi nie wystartowały (rozliczenia konta), późniejsze są zielone.
- Paczka produkcyjna nie zawiera galerii; sam test sprawdzony przez celowy przeciek.
- Paczka deweloperska dla Expo Go się buduje. Trzy zakładki działają w Expo Go na iPhonie i zostały zmierzone na zrzutach: poprawione górne marginesy (8 pt) i krawędź szkła. Po poprawkach Trening zgadza się z makietą do 1 pt (data, ikona), pasek zakładek jest o ok. 3 pt niższy. Sekcja Przyciski w 8 akcentach i 3 tłach obejrzana. Reszta galerii obejrzana: wykryte i poprawione nachodzenie natywnych kontrolek pod paskiem statusu (`ignoreSafeArea`) oraz odstęp strzałki w wierszu. 4. zakładka, kosz i odstęp strzałki potwierdzone. Przełączniki pod paskiem statusu i układ arkusza potwierdzone po poprawkach. Arkusz: `formSheet` wymaga dokładnie dwóch natywnych widoków (nagłówek z `collapsable={false}`, potem `ScrollView`). Pierścienie znikały po powrocie z tła; po poprawce (`SkiaCanvas`) Krystian potwierdził na iPhonie, że zostają. Krystian potwierdził ogólnie, że wszystko działa na iPhonie w Expo Go (bez listy punktów, więc dostępność i płynność zostają otwarte). Haptyka potwierdzona przez Krystiana, bez podwójnej wibracji.

**Decyzje:** docs/adr 0001–0024, docs/02 R-01…R-07.

**Znane różnice względem makiety (z wartości):**
- Natywny przełącznik i segment mają kształt i krój systemowy.
- Ikony to SF Symbols, nie szkice. Ikona w przycisku głównym ma zawsze 15 pt (makieta: 16 lub 18).
- Poświata za ikoną pustego stanu to gradient radialny zamiast rozmycia 60 pt.
- Rozmycie szkła jest przybliżone (`expo-blur` nie ma `saturate 180%`).
- Wybrany chip ma połysk do 55%, makieta do 60%.
- Przyciski mają jednopiętrowe „a”. W makiecie część `<button>` ma dwupiętrowe (przeglądarka zeruje tam cechy kroju).

**Do sprawdzenia na iPhonie (Expo Go, `pnpm dev:go`):**
- Apka startuje bez błędu; w terminalu jest `[perf] first screen ready after … ms`.
- Trzy zakładki: podświetlenie przesuwa się sprężyście, treść prześwituje pod szkłem.
- Przytrzymanie zakładki otwiera galerię. 8 akcentów i 3 tła przeliczają wszystko.
- Haptyka przycisków i zakładek; przełącznik nie wibruje podwójnie.
- Arkusz z galerii zamyka się gestem i przyciskiem.
- „Ogranicz ruch”, większy tekst i VoiceOver.
- Zrzuty galerii i trzech zakładek do porównania z makietą.

**Następnym razem:** poprawki po zrzutach, potem Sesja 2 (backend).

**Do zrozumienia (do obrony na rozmowie):**
- **Reguła zależności sprawdzana maszynowo.** Domena nie zna Reacta. Jedna z reguł miała błąd (zła grupa w regexie), a jej test przechodził, bo reguła łapała za dużo. Wyszło to dopiero na prawdziwym kodzie. Wniosek: test reguły musi mieć też przypadek dozwolony.
- **Waga w gramach.** 0,1 + 0,2 ≠ 0,3 w liczbach zmiennoprzecinkowych; całkowite gramy dają dokładne sumy. Alternatywa: typ decimal, którego SQLite nie ma.
- **Port `Haptics` nazwany po zdarzeniach** (`setSaved`, `record`), a nie po wibracjach. Wzór wibracji można zmienić bez dotykania ekranów.
- **`LocalDate` liczone w dniach UTC.** Zmiana czasu nie doda ani nie zgubi dnia. Alternatywa: `Date` z godziną, podatne na błędy o północy.
- **Test przez mutację.** Kontrola paczki przechodziła, ale czy potrafi zawieść? Celowy przeciek galerii to potwierdził.
- Pytanie: „Po co warstwy w tak małej apce?” → Domena testuje się w milisekundach bez telefonu, a to w niej są reguły, których nie wolno zepsuć. Ekrany statyczne mają tylko prezentację.
- Pytanie: „Jak wiesz, że granice działają?” → Każda reguła ma zepsuty przykład, a prawdziwy kod jest przypadkiem dozwolonym.
- Pytanie: „Dlaczego Expo, a nie SwiftUI?” → ADR 0001: Windows, TypeScript, build w chmurze; kosztem jest sprawdzanie wyglądu na urządzeniu.

### 29.11.2026 — Sesja 0: dokumentacja
- Przygotowana pełna dokumentacja (`docs/00–20`), makieta 110 ekranów (PNG + HTML + PDF), komendy Claude Code w `.claude/commands/`.
- Następny krok: Sesja 1 (prompt w `docs/14_PROMPTY_SESJI.md`). Przed nią: konto Apple Developer, konto Expo, Docker Desktop (docs/00).

<!-- Szablon wpisu:
### DD.MM.RRRR — Sesja N: tytuł
**Zrobione:**
- ...
**Decyzje (dopisane w docs/02):**
- ...
**Do sprawdzenia na iPhonie:**
- ...
**Następnym razem:**
- ...
**Znane problemy:**
- ...
**Do zrozumienia (do obrony na rozmowie):**
- Decyzja/technika — co, dlaczego, alternatywa
- Pytanie rekrutera: … → odpowiedź: …
-->
