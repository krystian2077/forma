# 02 — Decyzje (ADR)

Każda decyzja: co, dlaczego, konsekwencje. Nowe decyzje dopisuj na końcu. Decyzje robocze (podjęte przez Claude Code bez Krystiana) oznaczaj **[robocza]**.

## Produkt

**D-01. Nazwa robocza „Forma”.** W App Store i znakach towarowych jest kilka produktów o nazwie Forma (m.in. FORMA Reps, Forma: Recovery Gym Tracker, Forma: Workout & Nutrition, Forma Pilates). Konsekwencja: w kodzie i w apce zostaje „Forma”, ale **nazwa w sklepie musi być wyróżniająca** (np. „Forma — dziennik siłowni” albo inna marka). Decyzja przed publikacją; sprawdzić App Store Connect i bazę EUIPO. Bundle ID nie zawiera nazwy marketingowej (np. `pl.krystianpotaczek.forma`).

**D-02. Apka darmowa.** Bez reklam, premium, limitów. Konsekwencja: koszty serwera minimalne, brak modułu płatności.

**D-03. Zakaz popupów i sugestii.** Wymaganie z badań. Propozycje tylko w Plan → Propozycje. Puste stany zamiast samouczków. Zgody systemowe proszone dopiero przy włączaniu funkcji.

**D-04. Start treningu.** „Rozpocznij trening” od razu otwiera dzisiejszy trening z planu. „Inny trening” na karcie Dziś. W Ustawienia → Trening → „Po otwarciu apki”: Dziś / Wybór.

**D-05. „Jak seria 1” zostaje** (decyzja z testów makiety) jako moduł „Szybkie powtórzenie serii”, domyślnie włączony. Pola dalej są puste; przycisk wypełnia je jednym dotknięciem wartościami z serii 1 (albo poprzedniej serii — patrz docs/09).

**D-06. Ekran nie gaśnie w trakcie treningu**, domyślnie włączone, do wyłączenia.

**D-07. Przerwa domyślna 6:00**, timer przerwy jako moduł (domyślnie wyłączony), koniec przerwy = wibracja.

**D-08. Moduły.** Każdy dodatek to moduł z flagą. 19 modułów (lista w docs/06). Wyłączony nie renderuje się nigdzie, dane zostają. Nowe moduły trafiają do apki wyłączone. Zestawy: Prosty (5), Na siłownię (11), Wszystko (19).

**D-09. Domyślnie włączone moduły (zestaw „Prosty”):** Szybkie powtórzenie serii, Ustawienie maszyny, Rekordy i odznaki, Bilans tygodnia, Apple Watch i Zdrowie. Apple Watch jest „włączony”, ale nie prosi o zgody, dopóki użytkownik nie sparuje zegarka / nie otworzy funkcji zdrowia.

**D-10. Personalizacja ekranów kartami.** Ekran główny, Historia i Plan mają dodatkowe karty/sekcje. Jeden sposób edycji w całej apce: przycisk „Dostosuj” albo przytrzymanie karty → tryb edycji (kolejność, rozmiar Mała/Duża, usuwanie) → galeria. Najwyżej 4 dodatkowe karty na zakładkę. Karta bez danych się nie pokazuje. Karta wymagająca modułu włącza go razem z nią (z informacją w galerii). Nowych modułów dla kart nie tworzymy. Elementy stałe: na ekranie głównym karta „Dziś” (zawsze na górze), w Historii kalendarz i lista, w Planie lista dni.

**D-11. Plan: 6 sekcji do wyboru** (Następny trening, Propozycje, Bilans planu, Mapa mięśni, Czas tygodnia, Postęp planu), najwyżej 4 naraz. Postęp planu tylko przy gotowym planie z określoną długością. Widok Lista / Tydzień.

**D-12. Zakładki:** Trening, Plan, Historia; czwarta „Suplementy” tylko gdy moduł włączony. „Ja” (profil) przez ikonę w prawym górnym rogu ekranu Trening. Najwyżej 2 poziomy w głąb od zakładki.

**D-13. Wygląd:** ciemny motyw domyślny (tło czarne albo grafitowe), 8 kolorów akcentu, Inter. Jasny motyw i „Jak system” jako opcja. Kolor akcentu przenosi się wszędzie (wykresy, widżety, zegarek, Live Activity). Opcjonalnie ikona apki w kolorze akcentu (alternatywne ikony).

**D-14. Logowanie tylko przez „Zaloguj się przez Apple”.** Jedno dotknięcie zakłada konto i loguje; apka jest tylko na iOS, więc to wystarczy. Logowanie to pierwszy krok onboardingu, bo konto daje kopię danych. Dane i tak zapisują się najpierw lokalnie. Jeśli Apple w recenzji zażąda korzystania bez konta, dodajemy „Kontynuuj bez konta” (kopia tylko na telefonie, konto można podpiąć później).

**D-15. Pierwsze uruchomienie: trzy ścieżki** — Zacznę od razu / Wybiorę gotowy plan / Wpiszę swój plan (ręcznie, wklej tekst, zdjęcie kartki). Szczegóły w docs/04.

**D-16. Plany gotowe są nasze własne**, pod opisowymi nazwami, oparte na wytycznych naukowych (ACSM 2026: każda duża partia ≥ 2×/tydz.; ≥ 10 serii/partię/tydz. dla hipertrofii). Nie kopiujemy cudzych opisów ani nazw handlowych. Przed App Store konsultacja z trenerem.

**D-17. Baza ćwiczeń: free-exercise-db** (licencja Unlicense, domena publiczna) jako podstawa, ok. 300 ćwiczeń na start, polskie nazwy i własne opisy. 15 ćwiczeń przykładowego planu jako pierwsze, ręcznie. wger tylko pomocniczo (licencje per ćwiczenie).

**D-18. Inteligencja oparta na regułach, nie czarna skrzynka.** Generator planu, progresja, zastoje, bilans — deterministyczne reguły na telefonie. AI (Apple Intelligence na urządzeniu) najwyżej do napisania krótkiego zdania „dlaczego” albo podsumowania, z szablonem jako zapasem.

**D-19. Inteligentne podpowiedzi (każda do wyłączenia w Ustawienia → Trening → Podpowiedzi):** powrót po przerwie (lżej ok. 15% po ≥ 14 dniach), opuszczony dzień („przesunąć?” na karcie tygodnia), wykres ostatnich 5 treningów przy ćwiczeniu. Lżejszy tydzień tylko w Propozycjach (moduł Inteligentny plan).

**D-20. Wpis głosem bez Siri.** Siri nie obsługuje polskiego. Rozpoznawanie mowy na urządzeniu + własny parser liczb. Zawsze z potwierdzeniem. Start przez Przycisk czynności (App Intents). Wybór silnika po spike'u (docs/08).

## Technika

**T-01. Expo (React Native) + TypeScript, nie natywny SwiftUI.** Powody: Krystian pracuje na Windowsie (SwiftUI wymaga Maca do codziennej pracy), zna TypeScript/Next.js, Expo daje buildy iOS w chmurze (EAS) i natywne moduły (widżety, App Intents, @expo/ui ze SwiftUI). Wygląd premium osiągamy przez wierne odwzorowanie makiety, natywne kontrolki tam, gdzie mają znaczenie (przełączniki, segmenty, menu kontekstowe, arkusze), SF Symbols, Reanimated i haptykę. Zegarek, widżety i Live Activity piszemy w SwiftUI (wymagają tego technicznie).

**T-02. Offline-first z SQLite na telefonie.** Telefon jest źródłem prawdy. Synchronizacja z serwerem w tle (outbox + pobieranie zmian). Konflikty: ostatni zapis wygrywa na poziomie rekordu (z wyjątkiem serii, które są tylko dopisywane/edytowane przez właściciela na jednym urządzeniu naraz). Szczegóły w docs/07.

**T-03. Backend: Django 5 + Django Ninja + PostgreSQL.** Krystian to programista Python/Django. Ninja daje typowane API i OpenAPI, z którego generujemy typy dla apki i panelu web.

**T-04. Serwer w UE** (region europejski: Railway EU albo Hetzner w Niemczech). RODO.

**T-05. Treści jako wersjonowane JSON w repo** (`content/exercises`, `content/programs`), ładowane do bazy komendami Django, udostępniane przez API, zapisywane na telefonie. Nowy plan bez aktualizacji apki.

**T-06. Monorepo** z pnpm workspaces: `apps/mobile`, `apps/web` (później), `backend`, `packages/design` (tokeny), `packages/api` (wygenerowany klient), `content`.

**T-07. Ikony: SF Symbols** przez `expo-symbols`. Makieta ma szkice ikon; dobieramy najbliższy SF Symbol.

**T-08. Wykresy: własne komponenty na Skia** (`@shopify/react-native-skia`) albo `react-native-svg` dla prostych. Nie używamy ciężkich bibliotek wykresów z domyślnym wyglądem.

**T-09. Zgłaszanie awarii: Sentry** bez danych osobowych: bez e-maila, imienia, danych zdrowotnych i treści treningów; tylko stos błędu, wersja apki, model urządzenia, anonimowy identyfikator instalacji. Wyłączalne w Ustawienia → Konto i prywatność.

**T-10. Apple Watch: natywny SwiftUI + HealthKit (HKWorkoutSession) + WatchConnectivity**, dodany przez `@bacons/apple-targets`. Wymaga Maca do wygodnego debugowania (Etap 2).

**T-11. Tokeny autoryzacji:** access JWT 15 min, refresh 60 dni z rotacją, przechowywane w `expo-secure-store`. Backend weryfikuje identity token Apple (JWKS Apple), tworzy konto przy pierwszym logowaniu.

**T-12. Język i18n od pierwszego dnia** (i18next, pliki `pl.json`, `en.json`). Polski domyślny.

**T-13. Clean Architecture z pionowymi wycinkami** (docs/17 §2): warstwy domain/application/infrastructure/presentation wewnątrz funkcjonalności, wspólne `core`, korzeń kompozycji bez kontenera DI. Granice egzekwowane w CI. Powód: testowalność logiki (TDD), niezależność od Expo/SQLite, czytelność dla przyszłych sesji i rekruterów.

**T-14. Wagi jako całkowite gramy** (`Weight` w domenie, kolumny `*_g`). Powód: brak błędów zmiennoprzecinkowych przy sumowaniu objętości i porównaniach rekordów; SQLite nie ma typu decimal.

**T-15. ADR w formacie MADR** w `docs/adr/` od Sesji 1 (ten plik zostaje spisem i decyzjami produktowymi); diagramy C4 w Mermaid w `docs/architecture/`.

**T-16. Repozytorium jako portfolio** (docs/17 §15): README po angielsku jako strona projektu, CI z odznakami, CHANGELOG, studium przypadku; brak sekretów (gitleaks) i danych osobowych w repo (plan seedowy anonimowy).

## Decyzje robocze z Sesji 1 (29.11.2026)

Decyzje techniczne T-01…T-16 i nowe mają pełne wersje w [docs/adr/](adr/README.md).

- **R-01. HTML makiety wygrywa z docs/03** przy różnicach wartości [robocza, w planie zaakceptowanym przez Krystiana]: data nad tytułem 14/500, karta Dziś radius 28, wiersz serii 60, cyfry serii 22, szukajka radius 13.
- **R-02. docs/17 wygrywa ze ścieżkami `lib/`** [robocza]: `platform/format`, `platform/haptics` i port `core/application/Haptics`. Motyw jest w `ui/theme`, bo `ui` nie może importować `platform`.
- **R-03. Przyciski pustych stanów bez nawigacji** do czasu powstania celów (Sesje 5, 7, 10) [robocza].
- **R-04. Pusta zakładka Plan**: treść K1 z tytułem „Plan”, bez daty i bez „Pusty trening”, z krótszym opisem [robocza, brak makiety].
- **R-05. Natywny przełącznik i segment** mogą się różnić od rysunku w makiecie (docs/03 §7 preferuje natywne) [robocza].
- **R-06. Galeria w buildzie deweloperskim** otwiera się przytrzymaniem dowolnej zakładki [robocza].
- **R-07. `expo-updates` i kanały EAS Update** dojdą razem z kontem Expo [robocza].

**D-21. Paleta akcentów zostaje bez zmian** (decyzja Krystiana, 29.11.2026), mimo że część par nie spełnia kontrastu 4,5:1 z docs/03 §2.1 (biały na niebieskim 3,84, różowym 3,11, fioletowym 3,15, czerwonym 3,41; indygo jako tekst na czarnym 4,15; jasny motyw: wszystkie poza indygo). Konsekwencja: słabsza czytelność dla części osób; temat wraca w audycie dostępności (Sesja 15). Test w `packages/design` pilnuje, żeby lista się nie zmieniła niezauważenie.

**D-22. Przyciski usuwania mają ikonę kosza** (decyzja Krystiana, 29.11.2026). Czerwony akcent i `danger` to ten sam kolor, a kolor nie może być jedyną informacją (docs/03 §10). `TextButton` dodaje ikonę sam.

**D-23. Repozytorium jest publiczne** (decyzja Krystiana, 29.11.2026). Konsekwencja: zasada z docs/17 §15 (bez danych osobowych) obowiązuje dla każdego pliku, zrzutu, opisu PR i commita. Pilnuje jej `pnpm private-words` (lista słów lokalna i w sekrecie CI, nigdy w repo).

## Decyzje z Sesji 2 (29.11.2026)

Techniczne: ADR 0025–0031 ([spis](adr/README.md)). Zaakceptowane w planie, poza oznaczonymi:

- **R-08. Klucz `(user_id, id)`** zamiast globalnego UUID [robocza, zmiana względem planu]: baza sama wyklucza nadpisanie cudzego rekordu (ADR 0026).
- **R-09. `epoch` przy kursorze** [robocza, poza planem]: bez niego odtworzenie starszej kopii usunęłoby treningi z telefonów (design/001).
- **R-15. Nieprzezroczysty kursor i `index` w wyniku push** [robocza, po przeglądzie]: zmiana kontraktu, zanim powstał klient.
- **R-10. Ułamki jako liczby całkowite** [robocza]: `recovery_adjustment` w procentach, `dose_value` i `qty` składnika w tysięcznych, `rpe` i `incline` w dziesiątych. Ten sam powód co T-14.
- **R-11. `days` suplementu** to `daily`/`training`/`weekdays` i osobna lista `weekdays` [robocza]: jedno pole o dwóch typach nie da się ograniczyć w bazie.
- **R-12. Pomiary ciała** mają tylko `weight_g` i `waist_mm` [robocza]: tylko te są w docs/07.
- **R-13. Link do planu** ważny 90 dni, najwyżej 50 aktywnych [robocza].
- **R-14. PostgreSQL deweloperski na porcie 5434**, bo na 5432 działa lokalna instalacja [robocza].

## Decyzje z Sesji 3 (29.11.2026)

Techniczne: ADR 0032–0039 ([spis](adr/README.md)). Decyzje Krystiana:

- **D-24. Osobny plik bazy na konto**; wylogowanie niczego nie kasuje.
- **D-25. Zdanie o regulaminie i prywatności na Powitaniu jest ukryte do Sesji 8**, bo dokumentów jeszcze nie ma.
- **D-26. Zgłaszanie awarii domyślnie włączone, z możliwością wyłączenia.** Podstawa: uzasadniony interes, do potwierdzenia prawnego.

Robocze:

- **R-16. Adres API w trybie deweloperskim wynika z adresu Metro** [robocza]: brakujący `.env.local` zatrzymał pierwszą próbę na iPhonie.
- **R-17. Serwer nie rozumie całej paczki (400, 413, 422)** [robocza, poza planem]: paczka jest połowiona, aż zostanie jedna błędna zmiana, która zostaje odłożona. Inaczej jeden rekord zatrzymałby sync na zawsze.
- **R-18. Rekord z nowszego serwera, którego apka nie umie zapisać, jest pomijany** [robocza]. Migracja dodająca jego tabelę musi wyzerować kursor.
- **R-19. Token jest zawsze pytany o konkretne konto** [robocza, poza planem]: żądanie wysłane tuż przed zmianą konta nie może pójść z tokenem następnej osoby.

- **R-20. Profil jest tylko do odczytu do Sesji 8** [robocza]: profil zapisany przed pierwszym pull miałby nowszy czas i nadpisałby ten z serwera.
- **R-21. Natywne raporty awarii wyłączone** [robocza, poza planem]: omijają filtr danych (ADR 0039).
- **R-22. Pigułka Offline tymczasowo na zakładce Trening** [zaakceptowana w planie]: makieta ma ją na ekranie serii, który powstanie w Sesji 5.

## Decyzje z Sesji 4 (29.11.2026)

Zaakceptowane w planie:

- **D-27. Treści są wbudowane w apkę, a serwer daje nowsze**, żeby pierwsze uruchomienie działało bez sieci.
- **D-28. Bez zdjęć ćwiczeń**; zamiast nich mapa mięśni.
- **D-29. „Duża partia 2× w tygodniu” tylko dla planów sylwetkowych.** `ppl_3` z definicji nie mógłby jej spełnić.

Robocze:

- **R-23. Seria liczy się raz na partię** [robocza]: inaczej wiosłowanie (górne plecy + najszerszy) dawałoby 1,5 serii pleców i zawyżało bilans.
- **R-24. Szkice z free-exercise-db nie są w repo** [robocza]: skrypt odtwarza je z ustalonego commita. Teksty tej bazy nie są kopiowane.
- **R-25. Plan 5-dniowy ma 4 dni planu**: „Góra” w poniedziałek i środę to jeden trening (docs/07). Ćwiczenia niewidoczne w makiecie dobrałem sam [robocza].

- **R-26. Miniatura ćwiczenia to zbliżenie** na górę ciała, dół albo łydki [robocza]: cała sylwetka w 40 pt nie pokazuje mięśnia.
- **R-27. Wbudowana kopia nie nadpisuje treści w tej samej lub nowszej wersji**, a wycofane przez serwer zostaje wycofane [robocza]. Dlatego każda zmiana pliku w `content/` podnosi jego `version`.

## Decyzje z Sesji 5 (29.11.2026)

Zaakceptowane w planie:

- **D-30. Krótkie nazwy ćwiczeń** (`short_pl`, do 22 znaków); bez niej pokazujemy pełną.
- **D-31. Limity:** 0–999,99 kg i 1–999 powtórzeń (docs/09); docs/04 podawało inne.
- **D-32. Niedokończone cyfry przeżywają zabicie apki**, tylko lokalnie.
- **D-33. W Sesji 5 serie kg × powtórzenia i same powtórzenia**; inne da się pominąć albo zamienić.

Robocze:

- **R-28. Zamiana ćwiczenia tylko przed pierwszą serią** [robocza]: zapisana seria należy do ćwiczenia, w którym powstała.
- **R-29. Trening zrobiony w inny dzień wypełnia pierwszy wolny kafelek tego samego treningu** w tym tygodniu [robocza].
- **R-30. Ciężar, którego nikt nie zmienił, zostaje dokładny** przy edycji serii, nawet gdy klawiatura pokazuje go w przybliżeniu (wpisany w funtach) [robocza].

- **R-31. Trasa `workout/session` zamiast `workout/[sessionId]`** [robocza]: trwający trening jest zawsze jeden, więc identyfikator w adresie mógłby się z nim tylko rozjechać.
- **R-32. Gdy ćwiczenie jest zrobione, główny przycisk prowadzi dalej** („Dalej: …”, na końcu „Zakończ”) [robocza]: gest przesunięcia nie może być jedyną drogą, a klawiatura nie znika i nie wraca między ćwiczeniami.
- **R-33. Przerwa trwa po zwinięciu treningu**, kończy się z treningiem, nie rusza po rozgrzewce ani po ostatniej serii treningu [robocza]. Sygnał tylko przy otwartej apce (powiadomienia: Sesja 12).
- **R-34. Przełączniki modułów w galerii deweloperskiej** do czasu Sesji 8 [robocza].

## Decyzje z Sesji 6 (29.11.2026)

Zaakceptowane w planie:

- **D-34. Rekordy liczy każdy telefon z serii**, do tabeli lokalnej (ADR 0043). Tabela `records` w API zostaje nieużywana.
- **D-35. Odznaki są synchronizowane i zostają na zawsze**, z identyfikatorem wynikającym z osoby i odznaki.
- **D-36. Pierwsze wykonanie ćwiczenia to punkt startowy**, nie rekord. Rekord powtórzeń dotyczy ciężaru użytego w innym treningu.
- **D-37. W trakcie treningu nic o rekordzie.** Błysk i wibracja raz, w podsumowaniu.
- **D-38. Układ podsumowania w ustawieniach** (`summary.sections`); Czas, Objętość i Serie to jeden rząd kafelków.
- **D-39. Poprawka treningu na kopii roboczej**, zapis w jednej transakcji.
- **D-40. „Najmocniejsza … od N tygodni”** liczymy z objętości, od 4 tygodni historii.
- **D-41. „Najbliżej rekordu” (docs/04 C4) nie powstaje**: nie ma go na makiecie ani reguły.

Robocze:

- **R-35. Seria L/P jest warta tyle, co słabsza strona**; osobno są rekordy stron [robocza]. Seria z jedną stroną nie liczy się do rekordu ćwiczenia.
- **R-36. W podsumowaniu jeden rekord na ćwiczenie**: ciężar przed powtórzeniami [robocza].
- **R-37. Porównanie z poprzednim takim samym treningiem pomija ćwiczenia, których w nim nie było** [robocza]: „vs 23 listopada” nie może dotyczyć innego dnia.
- **R-38. Odznaki liczy telefon, na którym trening się skończył** [robocza].

- **R-39. Podsumowanie pojawia się w miejscu treningu**, w tym samym pełnoekranowym oknie [robocza]: zamknięcie jednego okna i otwarcie drugiego pokazałoby na chwilę Main. Po zabiciu apki podsumowanie nie wraca; trening jest zapisany.
- **R-40. Przełącznik „3 × 12” w Dostosuj to ustawienie `summary.repsInfo`** z docs/06 [robocza], żeby nie było dwóch przełączników tego samego.
- **R-41. Niedokończony trening** (6 h bez serii) kończy się chwilą ostatniej serii [robocza]. Można też do niego wrócić; usunięcie pyta jeszcze raz w arkuszu. Data na karcie to dzień rozpoczęcia.
- **R-42. „Najmocniejszy trening „Góra” od N tygodni.”** zamiast „Najmocniejsza Góra” z makiety [robocza]: nazwa dnia bywa dowolnego rodzaju („Nogi”, „Push”).
- **R-43. Podgląd na dole Dostosuj (docs/04 A7) nie powstaje** [robocza]: makieta go nie ma, a podsumowanie jest o jedno cofnięcie.

- **R-44. Gdy nie ma z czym porównać**, sekcja „Tydzień do tygodnia” pokazuje zdanie o punkcie startowym [robocza]: same kafelki wyglądały jak błąd (zrzut z iPhone'a, 30.11.2026).

- **R-45. „Ustawienie maszyny” przy maszynach, wyciągach i Smithie** [robocza]; gdzie indziej tylko wtedy, gdy notatka już istnieje. Sztanga nie ma siedziska (zrzut z iPhone'a, 30.11.2026).

- **R-46. Krótszy trening nie jest słabszym** [robocza]: gdy najlepsza seria jest równa, a serii jest mniej niż poprzednio, porównanie mówi „bez zmian”, nie „−21 powt. łącznie”. Więcej powtórzeń w mniejszej liczbie serii nadal jest postępem.
- **R-47. Nagłówek ćwiczenia przewija się razem z seriami** [robocza]: na iPhonie SE i przy dużym tekście zostawało półtora wiersza. Na iPhonie 16 Pro przy trzech seriach nic się nie przewija.
- **R-48. „Cofnij” pojawia się w miejscu „Dalej: …”** [robocza]: osobna linijka wypychała „+ Seria” pod klawiaturę.

- **R-49. Karta na ekranie Historii to ćwiczenie robione w największej liczbie treningów** [robocza], do czasu przypinania kart w Sesji 9. Bez dwóch treningów z tym ćwiczeniem karty nie ma.
- **R-50. Poprawka: kolejność zmienia się w osobnym widoku** (uchwyt przy nazwie → lista do przeciągania) [robocza]: przeciąganie całych kart z polami do wpisywania myliłoby się z przewijaniem.
- **R-51. W Poprawce klawiatura pojawia się dopiero po dotknięciu pola** i znika po „Wpisane” [robocza].
- **R-52. Półka odznak pokazuje najwyższy zdobyty stopień i następny** [robocza]; liczba „6 z 12” dotyczy tego, co widać.
- **R-53. Usunięcie treningu nie zabiera odznak** [robocza], wynika z D-35.
- **R-54. Sprzęt bez opisu ma polską nazwę rodzaju** („masa ciała”) [robocza]: wcześniej widać było klucz „bodyweight”.

### Sesja 7 — Plan i biblioteka (30.11.2026, podjęte samodzielnie w nocy, do przejrzenia)

- **R-55. Jedna karta ćwiczenia**: Cwiczenie i CwiczenieBiblioteka to ten sam ekran; z biblioteki ma dodatkowo „Dodaj do planu” [robocza]. „Zamień” z makiety jest w edycji dnia i w trakcie treningu.
- **R-56. „Góra” w pn i śr to jeden trening** w Edycji i w Dodaj do planu (docs/07); na liście planu stoi w obu dniach [robocza].
- **R-57. Trening bez dnia tygodnia jest dozwolony** i stoi na końcu listy; trening bez ćwiczeń można mieć w planie, ale nie da się go rozpocząć [robocza].
- **R-58. Wiersz ćwiczenia w edycji otwiera arkusz** (serie, powtórzenia, przerwa, typ, L/P, Zamień, Usuń) przy dotknięciu i przytrzymaniu [robocza]; makieta ma samo przytrzymanie, którego nikt nie odgadnie.
- **R-59. Typ serii do wyboru: „Ciężar i powt.” i „Same powt.”**; reszta z wpisywaniem w Sesji 9 [robocza].
- **R-60. Mięśnie wybiera się nazwą, sylwetka pokazuje wybór** [robocza]: palec nie trafi w łydkę na rysunku 84 pt, a VoiceOver nie zobaczy rysunku.
- **R-61. Lista ćwiczeń na `FlatList`**, bez FlashList [robocza]: 163 wiersze nie uzasadniają nowej zależności. Wrócić, gdy iPhone pokaże spadki klatek.
- **R-62. „Dobrane dla Ciebie” i „Ułóż plan dla mnie” nie są pokazane** do Sesji 10 (generator) [robocza]; „Pusty trening” też czeka. Martwych przycisków nie ma.
- **R-63. „Z gotowego planu” w edycji dnia** dokłada ćwiczenia wybranego dnia programu [robocza].
- **R-64. Archiwum planów**: „Przywróć” zamienia plany miejscami, więc każdą zmianę planu da się cofnąć [robocza].
- **R-65. Edycja dnia i Własne ćwiczenie bez gestu cofania** [robocza]: przesunięcie skasowałoby wpisane zmiany bez pytania.
- **R-66. Dzień z programu trafia na sugerowany dzień tygodnia**, a gdy zajęty, na pierwszy wolny [robocza].

### Sesja 8 — Ja, Ustawienia, Konto (30.11.2026, podjęte samodzielnie w nocy, do przejrzenia)

- **R-67. W Ustawieniach są tylko rzeczy, które już działają** [robocza]. Czekają: podpowiedzi (Sesja 10), funty i typ nowego ćwiczenia (Sesja 9), dźwięki, ikona w kolorze apki (Sesja 12), Apple Watch (Sesja 14), język angielski (Sesja 15, bo treści są po polsku), własna wielkość tekstu (obsługuje ją iOS).
- **R-68. Zestawy modułów pokazują tylko to, co wydane** [robocza]: dziś „Prosty” (3) i „Na siłownię” (4); „Wszystko” wróci, gdy będzie się różnić. Zestaw nie włącza modułów jeszcze niewydanych, więc nowe moduły są po aktualizacji wyłączone (docs/06 §1).
- **R-69. Profil tworzy telefon po pierwszej pełnej synchronizacji**, gdy na serwerze go nie ma [robocza]. Wiersz ma id konta, więc dwa telefony zapiszą ten sam. „Z Formą od” to pierwszy trening albo dzień utworzenia.
- **R-70. Waga to ręczne pomiary**, jeden na dzień (poprawka zastępuje). Dane z Apple Zdrowie nie biorą udziału i nigdy nie wychodzą z telefonu [robocza].
- **R-71. Eksport CSV jest, importu nie ma** [robocza]: import cudzych plików wymaga dopasowania nazw ćwiczeń i decyzji, co z duplikatami. Osobne zadanie.
- **R-72. Usunięcie konta: najpierw serwer, potem telefon** [robocza]. Bez sieci albo po błędzie nic nie znika.
- **R-73. Wyszukiwarka ustawień jest w miejscu pola**, bez osobnego ekranu [robocza]; przełączniki działają w wynikach.
- **TODO(krystian):** adres do kontaktu, polityka prywatności i regulamin. Do tego czasu wierszy nie ma w Koncie ani w Pomocy (App Store ich wymaga).

### Sesja 8 — pierwsze uruchomienie (30.11.2026, podjęte samodzielnie w nocy, do przejrzenia)

- **R-74. Kolejność kroków: imię → kolor → jak zacząć** [robocza]; docs/05 ma kolor na końcu. Dzięki temu ostatni wybór prowadzi prosto do prawdziwych ekranów (gotowe plany, wklejanie, trening), a każda droga zostaje potem dostępna z Planu i z ekranu bez planu. Wzrost, waga i cel czekają w Ja.
- **R-75. Kto ma plan albo trening, nie widzi pytań**, na żadnym telefonie; odpowiedź z jednego telefonu liczy się na drugim [robocza]. Bez sieci apka nie czeka i wpuszcza od razu.
- **R-76. Wklejanie: co pewne, wchodzi samo; co niepewne, ma podpowiedź najbliższego i „Inne”; czego nie ma, powstaje jako własne ćwiczenie** bez mięśni [robocza]. Linia bez liczb liczy się tylko wtedy, gdy na pewno jest ćwiczeniem. Ciężar trafia do notatki pozycji planu.
- **R-77. Trening bez planu** ma po 3 serie na ćwiczenie. W każdym treningu można dodać ćwiczenie („…” → Dodaj ćwiczenie), plan się nie zmienia [robocza].
- **R-78. „Zapisz w planie” jest w podsumowaniu każdego treningu spoza planu** i otwiera edycję dnia z tym, co zrobiono [robocza]. Poza podsumowaniem nic o to nie pyta.
- **R-79. „Dopasuj do siebie” i „Kiedy trenujesz?” (OnbPlanPodglad, OnbPlanDni) nie powstały** [robocza]: plan gotowy od razu ma sugerowane dni, a każdy dzień edytuje się w Planie. Dopasowanie na żywo należy do generatora (Sesja 10).
- **R-80. Zgoda na powiadomienia pada przy dodaniu pierwszego przypomnienia** [robocza]. Odmowa niczego nie blokuje: przypomnienie zostaje, a na ekranie jest jedna linijka z drogą do Ustawień iPhone'a.
- **R-81. Przypomnienia dzwonią na każdym telefonie tego konta, który dał zgodę**; po wylogowaniu telefon milknie [robocza]. Najwyżej 60 powiadomień tygodniowo, bo iOS po cichu gubi nadmiar powyżej 64.

### Sesja 9 — karty (30.11.2026, podjęte samodzielnie w nocy, do przejrzenia)

- **R-82. Karta Waga nie wymaga modułu** [robocza]: wagę zapisuje się już w Ja, więc karta bez modułu ma sens. Moduły „Waga i zdjęcia” i „Waga ze Zdrowia” dołożą swoje źródła.
- **R-83. „Dostosuj ekran” stoi na końcu ekranu głównego zawsze**, nie tylko po zmianie układu [robocza]. Samo przytrzymanie karty jest nie do odkrycia.
- **R-84. Zmiana układu działa od razu; „Gotowe” tylko wychodzi**, „Przywróć” wraca do układu domyślnego [robocza], tak jak w ustawieniach.
- **R-85. Karta wyłączonego modułu znika, ale zachowuje miejsce**; karta z nowszej wersji apki też [robocza]. Limit 4 liczy tylko to, co widać.
- **R-86. Regularność = tygodnie z rzędu z co najmniej jednym treningiem**; bieżący tydzień tylko dodaje [robocza]. Planu sprzed tygodni apka nie zna, więc „plan trzymany” byłby zgadywaniem.
- **R-87. „Ten tydzień” i „Plan” też mają wersję Małą** (liczba z paskiem, następny trening) [robocza], bo makieta pokazuje przy nich przełącznik.
- **R-88. Galeria nie ma chipa „Polecane”**: powód polecenia stoi przy karcie [robocza]. Karty nieskończonych modułów (Suplementy, Aktywność) nie są pokazywane.
- **R-89. Seria liczy się partii raz**: 1, gdy któryś jej mięsień główny należy do partii, 0,5 przy pomocniczym [robocza]. Sumowanie po mięśniach (docs/09 §7 dosłownie) podwajałoby np. plecy przy ćwiczeniu na najszerszy i środek pleców. Dolny odcinek sam daje 0,5.
- **R-90. Przeciągnięcie treningu na zajęty dzień zamienia treningi miejscami** [robocza]; dzień wolny zostaje wolny, a plan nie gubi treningu. Ten sam trening nie stanie dwa razy jednego dnia.
- **R-91. Blok tygodnia ma najwyżej 240 pt** [robocza]: przy przerwach po 6 minut trening trwa ponad 100 minut i 4 pt na minutę nie mieściły się na ekranie.
- **R-92. Bilans liczy plan albo ostatnie 7 dni treningów** (przełącznik) [robocza]; „zastój” i „najszybszy progres” z makiety należą do Inteligentnego planu (Sesja 10).
- **R-93. Skończony moduł etapu 2 dostaje etap `mvp` w manifeście** [robocza], dzięki czemu wydaje się po jednym, a niedokończone zostają niewidoczne.
- **R-94. Talerze stoją jedną linijką pod nazwą ćwiczenia**, nie kartą pod siatką [robocza]: pod siatką chowała je klawiatura. Widać je tylko przy sztandze; w trakcie pisania liczą wpisywany ciężar, potem ten z ostatniej serii.
- **R-95. Talerze: komplet 25–1,25 kg, wybiera się tylko gryf** (20/15/10) [robocza]; lista dostępnych talerzy z docs/06 poczeka na potrzebę.
- **R-96. Miesiąc w skrócie nie pokazuje „19 z 20” ani „pełnych tygodni”** [robocza]: planu sprzed tygodni apka nie zna. Zamiast tego: treningi, serie, tony, największy progres i rekordy.
- **R-97. Notatka zapisuje się, gdy kończysz pisać**, bez przycisku [robocza]. Idzie do synchronizacji razem z treningiem (kolumna `note` już była).
- **R-98. Szacowany maks zastępuje kafelek „Razy” na karcie ćwiczenia** [robocza]; liczony z najlepszych powtórzeń przy każdym ciężarze, do 12 powtórzeń.
- **R-99. Masa ciała: kolejne serie idą tak jak ostatnia** (sama, + obciążenie, guma) [robocza]; poprawiana seria i skrót „Jak seria” przynoszą swój rodzaj.
- **R-100. Serie z gumą nie liczą się do rekordów ani do objętości** [robocza]: większe odciążenie to łatwiejsza seria, więc porównanie z innymi byłoby fałszywe. W Historii widać je z minusem. Rekord „najmniejszego odciążenia” (docs/09) poczeka na potrzebę.
- **R-101. Czas: jeden przycisk „Start → Zakończ serię”**, a wpisanie ręczne zawsze możliwe [robocza]. Moment startu jest zapisany, więc zabicie apki nie przerywa pomiaru. Po celu jedna wibracja i liczy dalej.
- **R-102. Cardio ma czas i dystans (dystans nieobowiązkowy)**, wpisywane tą samą klawiaturą [robocza]. Nachylenie, poziom i tętno przyjdą z zegarkiem (Sesja 12/14).
- **R-103. Rekordy i wykres czasu oraz dystansu jeszcze nie powstały** [robocza]; serie są w szczegółach treningu i w CSV (dwie nowe kolumny).
- **R-104. Serie jednego ćwiczenia zrobione na różne sposoby można w poprawce tylko obejrzeć** [robocza]; nic się im nie stanie.
- **R-105. W „Który trening dziś?” jest „Trening bez planu”** [robocza]; prowadzi do tego samego ekranu co „Zacznę od razu”, gdzie można też zacząć pusty.
- **R-106. Superseria na ekranie serii: jedno ćwiczenie naraz**, nad siatką pasek A1/A2, a po zapisaniu serii apka sama przechodzi dalej (0,35 s) [robocza]. Makieta ma oba ćwiczenia jedno pod drugim; jedno naraz zostawia te same duże pola i działa też dla stron, czasu i obwodów. Kto zacznie pisać, ten zostaje.
- **R-107. Przerwa dopiero po rundzie**, długości z planu ostatniego ćwiczenia [robocza]; osobnego ustawienia „po rundzie 2:00” nie ma. Kolej ma zawsze ten, kto zrobił najmniej serii, więc nierówne liczby serii też działają.
- **R-108. Trening zapamiętuje superserie z chwili startu** (zmiana planu ani modułu go nie rusza); bez modułu zaczyna się bez nich, a plan je zachowuje [robocza].

### Sesja 10 — generator planu (30.11.2026, podjęte samodzielnie w nocy, do przejrzenia)

- **R-109. Generator = szablon dni + poprawki aż do spełnienia reguł** [robocza]. Najpierw wzorce ruchu (docs/09 §6.1), potem małe zmiany (seria, ćwiczenie, zamiana), za każdym razem ta, która najbardziej zbliża do reguł gotowych planów. Ten sam wybór daje zawsze ten sam plan, bez AI i bez sieci.
- **R-110. Nigdy więcej niż 5 serii i 6 ćwiczeń**; bez ćwiczeń zaawansowanych, na czas i cardio [robocza]. Trzy dni to zawsze całe ciało A/B/C, bo tylko tak każda partia wypada dwa razy.
- **R-111. Gdy sprzęt nie pozwala spełnić reguł, plan i tak powstaje, a „dlaczego” mówi to wprost** [robocza]. Dotyczy tylko samego ciężaru ciała.
- **R-112. Najwyżej dwa priorytety**; trzeci zastępuje pierwszy [robocza]. Sprzęt i ograniczenia wybiera się chipami na tym samym ekranie, po grupach („Sztangi” to też łamana), nie po 34 maszynach.
- **R-113. „Zacznij ten plan” od razu**, dni tygodnia jak w szablonie; „Dostosuj” i „Ułóż jeszcze raz” to po prostu edycja w Planie i cofnięcie do pytań [robocza].
- **R-114. Powrót po przerwie zmienia tylko „Jak ostatnio”**; działa do pierwszego treningu po przerwie, nie przez tydzień [robocza]. Wybór (0/10/15/20%) należy do tej jednej przerwy. Ciężary zaokrąglane w dół do 2,5 kg (poniżej 10 kg do 0,5).
- **R-115. Opuszczony dzień: jedna odpowiedź na tydzień**, pytanie stoi w karcie „Ten tydzień” [robocza]; kto usunął tę kartę, nie zobaczy pytania. Przesunięcie rusza wszystko od opuszczonego dnia i tylko w tym tygodniu; co się nie mieści, jest nazwane w jednej linijce.
- **R-116. Wykres przy ćwiczeniu to jedna linijka pod nazwą**, od 3 treningów [robocza]; duży z makiety nie mieścił się nad klawiaturą razem z ustawieniem maszyny i superserią.
- **R-117. Propozycji nie ma w bazie**: liczą się z planu i historii, gdy ktoś na nie patrzy; w bazie są tylko odpowiedzi [robocza]. Dzięki temu nie istnieje nieaktualna propozycja, a ta sama ma zawsze ten sam klucz.
- **R-118. „Później” przy progresji wraca po tygodniu; „Zostaw” i „Nie teraz” nie wracają** (przegląd dopiero za kolejne 6 tygodni) [robocza].
- **R-119. Przyjęta progresja to cel na następny raz**, widoczny w sekcji Następny trening („cel 47,5 kg”), do najbliższego treningu tego ćwiczenia [robocza]. Pola serii dalej puste.
- ~~**R-120. Lżejszy tydzień (deload) nie powstał**~~ → zamknięte 8.12.2026: lżejszy tydzień to tryb na jeden tydzień, nie zmiana planu (R-184, R-185), postęp planu to sekcja Planu (R-186). Zakres 6–8 przy zastoju i automatyczny cel nadal czekają.

### Sesja 11 — suplementy i przepisy (30.11.2026, podjęte samodzielnie w nocy, do przejrzenia)

- **R-121. Pory to: rano, przed treningiem, z obiadem, po treningu, wieczorem** [robocza]; godzina i przypomnienie są tylko tam, gdzie pora ją ma (08:00, 13:00, 21:00 na start). „Własnej pory” z docs/07 nie ma: godzinę można zmienić.
- **R-122. Dni z rzędu liczą tylko dni, w które suplement wypadał**; dziś niczego nie przerywa [robocza]. „Dni treningowe” idą za obecnym planem, więc po zmianie planu wstecz też.
- **R-123. Odhaczenie odejmuje porcję, cofnięcie oddaje** [robocza]; liczenie porcji włącza się w formularzu. Data końca to wyliczenie, a przypomnienia „kończy się” jeszcze nie ma: lokalne powiadomienia apki wracają co tydzień, a to byłoby jednorazowe.
- **R-124. Suplementy w formularzu mają typową dawkę wpisaną z góry**, bez żadnych zaleceń; pod listą stoi zdanie, że apka nic nie zaleca [robocza, do przejrzenia przed App Store]. Stosu, serii i treści edukacyjnych nie ma.
- **R-125. Odhaczyć można tylko dzisiaj** [robocza]; poprawianie minionych dni poczeka na potrzebę.

- **R-126. Składniki i kroki przepisu to dwa pola tekstowe, linia na każdy**, zamiast listy z „+ Składnik” [robocza]: szybciej się wpisuje i wkleja, a ten sam parser czyta oba. „Wklej przepis z tekstu” układa całość w formularzu, do obejrzenia przed zapisem.
- **R-127. Zdjęć przepisów nie ma** [robocza]: wymagałyby wysyłania plików na serwer; karty mają poświatę i ikonę kategorii. Przepisy są w „Ja → Moje przepisy”.
- **R-128. Polecany po treningu to przepis z kategorii „Po treningu” o największym białku**, tylko w dzień z planu [robocza].
- **R-129. Każdy minutnik żyje tak długo jak tryb gotowania**, także gdy czytasz inny krok [robocza]. Po wyjściu z apki wibracji nie ma, ale czas po powrocie się zgadza. Ekran nie gaśnie zawsze, niezależnie od ustawienia treningu.

### Etap A z docs/22 — naprawy (1.12.2026, koncepcja zaakceptowana)

- **R-130. Apka nie diagnozuje zastoju.** Reguła flagowała 64% osób robiących postęp i 71% stojących (300 osób, 26 tygodni). Odpowiedzi dane wcześniej zostają w bazie. Zastępuje R-118 w części o zastoju; przegląd 12-tygodniowy przyjdzie z silnikiem.
- **R-131. Propozycja większego ciężaru tylko do +10%.** Większy krok ma być zarobiony powtórzeniami, co przyjdzie z silnikiem; do tego czasu przy lekkich hantlach propozycji nie ma.
- **R-132. Dwie serie zapisane w tym samym miejscu na dwóch urządzeniach to dwie serie**, obie widoczne i liczone.
- **R-133. Przerwa zaczyna się jako pigułka**, nie zasłania klawiatury; pełny ekran po dotknięciu.
- **R-134. Ćwiczenie można zamienić także po pierwszej serii:** zrobione serie zostają przy starym, nowe staje na końcu treningu.
- **R-135. Dzień kalendarza z dwoma treningami pyta, który otworzyć.**
- **R-136. Przepisy czytają „pół”, „1 1/2”, „2-3” (większą liczbę), „2 x 150 g” i „łyżka masła”;** łyżki dzielą się do ósmych, a zaokrąglenie w górę nie przekracza 25%. Wyjątek: poniżej najmniejszej miary zostaje ta miara.
- **R-137. Suplementy nie podpowiadają dawek** (zmienia R-124).
- **R-138. Mapa mięśni policzona z modelu 3D BodyParts3D** (ADR 0047), zamiast rysunku; sylwetkę (neutralna, kobieca, męska) wybiera się w Wyglądzie, apka o nią nie pyta. Mięśnie pomocnicze mają połowę akcentu zamiast `accentSoft`, bo tamten był ciemniejszy niż mięsień niećwiczony.
- **R-139. Przycisk „Zapisz serię” jest na samym dole, pod klawiszami**, więc nie zmienia miejsca, gdy klawisze znikają. Drugie dotknięcie w ciągu 400 ms po zapisaniu ostatniej serii nic nie robi: wcześniej przechodziło dalej albo kończyło trening.
- **R-140. Domyślna przerwa zależy od ćwiczenia:** 3:00 po wielostawowych, 2:00 po pozostałych (zastępuje 6:00; zaakceptowane 1.12). Zapisane jako `training.restDefault = -1`; plan i własna wartość mają pierwszeństwo. Własne ćwiczenia liczą się jako 2:00, bo apka nie wie, ile stawów pracuje. Szacowany czas dnia w Planie liczy 2:00.
- **R-141. Powiadomienie o końcu przerwy tylko na życzenie** (Moduły → Timer przerwy), o zgodę pyta dopiero przełącznik. Osobny rodzaj powiadomień: nowy harmonogram przypomnień go nie kasuje, wylogowanie tak (uzupełnia ADR 0046).
- **R-142. Cofnięcie suplementu wziętego z pustego opakowania nic do niego nie dokłada**, dopóki apka działa; po jej zabiciu nadal dokłada jeden, bo log nie pamięta stanu.
- **R-143. Jeden tryb dla całej apki: zwykły albo powrót** (docs/22 §3, pierwszy krok silnika). Powrót trwa od przerwy ≥14 dni do tygodnia po pierwszym treningu. Liczy go jedno miejsce (`composition/recoveryNow`), czytają go „Jak ostatnio”, linijka i propozycje. Od 8.12.2026 trzeci tryb: lżejszy tydzień (R-185), w `composition/modeNow` obok powrotu; powrót wygrywa.
- **R-144. Lżej po przerwie przez cały tydzień powrotu, ale każde ćwiczenie tylko raz:** ćwiczenie zrobione już po powrocie ma swój lżejszy ciężar i nie chudnie drugi raz (dotąd lżej było tylko na pierwszym treningu, R-114).
- **R-145. W tygodniu powrotu propozycje milczą.** Ciężary są wtedy lekkie celowo, więc „czas na więcej” byłby fałszywy.
- **R-146. Ciężar w dół:** dwa treningi z rzędu tym samym ciężarem, wszystkie serie, żadna nie doszła do dolnej granicy zakresu → propozycja o 10% mniej (co najmniej jeden krok). Ten sam rodzaj propozycji co „w górę” (`progression`, pole `why`), więc serwer i starsze wersje nic nie muszą wiedzieć.
- **R-147. Krok większy niż 10% jest proponowany, gdy jest zapracowany:** z najsłabszej serii ostatniego razu (wzór Epleya) wychodzi, że nowym ciężarem dojdzie się do dolnej granicy zakresu (zmienia R-131: dotąd takiego kroku nie było wcale). Pierwsza wersja, „+2 powtórzenia ponad zakres”, w symulacji dawała 5,1% za ciężkich propozycji; ta daje 2,5% (140 osób, 26 tygodni, 0 naruszeń).
- **R-148. Sędzia: jedna propozycja na ćwiczenie**, w kolejności ciężar → zamiana → przegląd.
- **R-149. Karta „Dziś” ma przycisk w tym samym miejscu w każdym stanie:** dzień treningu (Rozpocznij), zrobione (Zobacz w Historii), dzień wolny („Następny: …”, Wybierz trening), dzień bez ćwiczeń (Dodaj ćwiczenia). Wiersz pod tytułem jest zawsze, nawet pusty; nazwy ćwiczeń są pod przyciskiem. Plan bez dni tygodnia proponuje trening zrobiony najdawniej (dotąd mówił „Dziś wolne”).
- **R-150. Linijka dnia** pod kartą „Dziś”, jedna i zawsze jakaś: powrót po przerwie (w dzień treningu) → wieczorem jutrzejszy trening → pierwsze trzy treningi → ostatni trening. Godzina czytana raz, przy wejściu i po 30 min poza apką, więc linijka nie zmienia się pod oczami. Propozycje nigdy tu nie trafiają. Na razie bez wagi, suplementów, rekordu i „dlaczego to widzę”.
- **R-151. Pigułka „Offline” jest pod kartą „Dziś”**, więc pojawiając się nie przesuwa przycisku.
- **R-152. Limit 4 kart liczy też karty wyłączonych modułów:** włączenie modułu nie wypycha już ostatniej karty.
- **R-153. Zapas powtórzeń (RIR) po zapisanej serii**, skala 0–4+ (zaakceptowane 1.12), włączany w Ustawienia → Trening. Rząd „Zapas po serii N” pod siatką, nigdy w miejscu „Jak ostatnio”; to samo dotknięcie drugi raz cofa odpowiedź. Zapisany w kolumnie `rpe` (dziesiąte części RPE, RPE = 10 − RIR, 4+ = RPE 6), która jest w bazie i na serwerze od początku, więc bez migracji. Widać go w szczegółach treningu w Historii. Silnik jeszcze go nie używa (docs/22 §3: w symulacji pogarszał propozycje).
- **R-154. Czas treningu, który ktoś wybrał w „Plan dla mnie”, jest twardy:** minuta ponad limit kosztuje generator więcej niż brakująca seria, a generator umie też usunąć ćwiczenie i przenieść serię między ćwiczeniami dnia. Gdzie czas i reguły objętości się wykluczają (2 dni × 45 min sylwetki, 2 × 60 przy samych maszynach), wygrywa czas, a plan uczciwie mówi, czego brakuje (lista `broken`). Priorytet partii waży dwa razy więcej niż dotąd, żeby przy limicie czasu nadal coś zmieniał.
- **R-155. „Mam 30 minut”** (Inny trening): dzisiejszy dzień planu, przycięty do 30 minut. Najpierw serie z najdłuższych i lżejszych ćwiczeń, potem całe ćwiczenia od końca, najmniej dwa ćwiczenia po dwie serie. Plan się nie zmienia; krótszy dzień to mniej wierszy w siatce na ten jeden trening.
- **R-156. Średnia wagi: wykładnicza, 10% na dzień** (docs/22 §3), pokazywana pod liczbą w arkuszu wagi od trzeciego pomiaru. Spokojna, więc idzie za prawdziwą zmianą z opóźnieniem około dziewięciu dni; bez celu i bez kolorów oceny.
- **R-157. Przypomnienie o wadze tylko na życzenie** (arkusz wagi): codziennie o wybranej godzinie (domyślnie 7:00), nigdy w dniu, w którym waga jest już wpisana. Planowane na tydzień naprzód i odnawiane przy każdym otwarciu apki i wpisie, jako powiadomienia jednorazowe (`once:weight:…`), więc nie zajmują tygodniowego harmonogramu. Bez wpisywania wagi w samym powiadomieniu i bez „pilne” (wymaga uprawnienia Apple i iPhone'a do sprawdzenia).
- **R-158. „Zwiększ kontrast” w iOS daje akcent czytelny jak tekst:** akcent przesunięty w swoim odcieniu do 4,5:1 na tle (jaśniejszy w ciemnym motywie, ciemniejszy w jasnym) i napis na nim biały albo ciemny, ten czytelniejszy. Dotyczy wszystkich 8 kolorów i trzech teł; zatwierdzona paleta zostaje dla pozostałych osób (D-21), więc znane braki z docs/16 znikają tylko w tym trybie.
- **R-159. Pełna kopia w pliku i przywracanie bez konta i serwera** (docs/22 §8): Ustawienia → Konto → „Zapisz pełną kopię” (JSON przez arkusz udostępniania) i „Przywróć z kopii” (wybór pliku systemowym oknem, `File.pickFileAsync` z `expo-file-system`, więc bez nowej zależności). Przywracanie tylko dokłada wiersze, których telefon nie ma; nic nie nadpisuje, dwa razy to samo nic nie zmienia, rzecz usunięta na telefonie nie wraca. Profil, ustawienia, układy kart, rekordy i odznaki nie są przywracane (należą do konta albo liczą się z serii). Plan z kopii obok używanego trafia do archiwum. Plik zawiera wszystko, także pomiary ciała: to plik osoby, zostaje tam, gdzie go zapisze.
- **R-160. Wiadomość na następny raz** (docs/22 §2, nr 1): notatka z ostatniego treningu tego samego dnia planu wraca w linijce dnia, zanim zacznie się następny („Od Ciebie, 7 dni temu: …”). Bez nowej tabeli: to notatka treningu z modułu Notatka, więc z wyłączonym modułem jej nie ma. Pierwszeństwo: po powrocie z przerwy, przed jutrzejszym treningiem.
- **R-161. „Dlaczego to widzę”:** przytrzymanie linijki dnia (także akcja VoiceOver) otwiera arkusz z powodem tej linijki, kolejnością reguł i „Nie pokazuj linijki”. Ten sam przełącznik jest w Ustawienia → Trening → Podpowiedzi (`home.line`, domyślnie włączony). Bez przypinania wybranej rzeczy: do decyzji, gdy będzie więcej rodzajów linijki.
- **R-162. Poprawki z niezależnego przeglądu nocnego kodu:** koniec przerwy żyje z treningiem, nie z ekranem (trening zakończony przy zwiniętym ekranie nie dzwoni już po przerwie); kopia pomija trwający trening, a przywracanie nie wskrzesza trwających; plan z kopii idzie do archiwum tylko, gdy jakiś plan jest w użyciu; propozycja już odrzucona nie zasłania innej dla tego ćwiczenia; propozycje milczą po przerwie tylko, gdy ciężary są naprawdę lżejsze (zmienia R-145: przy „Jak przed przerwą” mówią); „Mam 30 minut” liczy przerwy tak, jak da je timer (plan, ustawienie osoby, ćwiczenie); akcent przy „Zwiększ kontrast” ma 4,5:1 także na kartach (uzupełnia R-158); liczba rund superserii uwzględnia krótszy dzień. Zostawione: dwa miejsca liczące powrót (ekran i silnik czytają te same dane; do scalenia w silniku).
- **R-163. Łydki czwarte w dniach „dół” i „nogi”** (były szóste, więc przy 45 i 60 minutach nie mieściły się nigdy). W 737 280 planach bez łydek: 45% → 26% (zostają plany całego ciała na 2–3 dni, gdzie łydek nie ma w ogóle); żadna reguła nie łamie się częściej. Bez trenera: do potwierdzenia przy przeglądzie planów.
- **R-164. „Waga dziś” w linijce dnia** między 4:00 a 11:00, tylko u osób z włączonym przypomnieniem o wadze i bez dzisiejszego wpisu; „Wpisz” otwiera arkusz wagi. Pierwszeństwo: zaraz po powrocie z przerwy.
- **R-165. Moduły mówią w linijce dnia przez własne linie** (`line` w manifeście, z kolejnością), więc rdzeń nie importuje modułów: każda linia mówi swoje albo oddaje głos następnej, ostatnia oddaje rdzeniowi. Suplementy (4): „Suplementy rano: 1 z 3”, dopóki trwa ta pora dnia i coś czeka. Rekordy (5): rekord z dzisiaj. Powrót, waga rano i wiadomość od Ciebie mówią przed modułami; jutrzejszy trening, pierwsze treningi i ostatni trening po nich. Godzinę i dzień czyta rdzeń raz, moduły dostają te same.
- **R-166. Przyciski ± przy klawiaturze i ostatni wynik przy ćwiczeniu, oba do włączenia** w Ustawienia → Trening (docs/22 §5 mówi „zawsze widoczny”, ale reguła produktu nr 3 każe pokazywać stare wyniki tylko opcjonalnie; reguła wygrywa, decyzja robocza). ± zmienia pole, w którym coś już jest, o 2,5 kg albo jedno powtórzenie; puste pole zostaje puste. Ostatni wynik to wszystkie serie robocze z ostatniego razu, jedną linią pod nazwą ćwiczenia; pola nadal są puste. Pasek przerwy zostaje pigułką z R-133.
- **R-167. Obwody ciała** (Ja → Obwody): klatka, ramię, talia, pas (na wysokości pępka, osobno od talii), pośladki, udo, łydka, co 0,5 cm, jeden pomiar dziennie na miejsce, ze zmianą od pierwszego pomiaru. Na serwerze sześć nowych, opcjonalnych kolumn w `body_measurements` (migracja 0003, wsteczna: stare wersje ich nie znają) i w telefonie (migracja 0004). Waga i obwody dzielą wiersz dnia, a zapis jednego przepisuje pozostałe z wiersza. Ryzyko: starsza wersja apki, poprawiając wagę tego samego dnia, wyzeruje obwody z tego dnia (wysyła cały wiersz bez nowych pól). Sprawdzone na prawdziwym PostgreSQL (`check:api`).
- **R-168. Wykresy dają się czytać:** palec na wykresie pokazuje wartość i datę najbliższego punktu (puszczenie wraca do ostatniego), VoiceOver przechodzi po punktach gestem w górę i w dół. Waga ma pod swoją linią spokojniejszą linię średniej (R-156), obwody mają własny wykres na miejsce. Te same skale dla obu linii. Wykresy słupkowe bez zmian.
- **R-169. Suplementy bez serii dni:** zamiast „dni z rzędu” liczba „x z y dawek w ostatnich 4 tygodniach” (nie ma czego stracić jednego dnia, docs/22 §7). Kropki ostatnich 4 tygodni są dotykalne przez 7 dni wstecz: dopisują albo cofają wziętą dawkę (z zapasem w opakowaniu jak przy odhaczeniu).
- **R-170. Opis ciężaru przy ćwiczeniu:** „kg na jeden hantel” dla ćwiczeń z hantlami oburącz i „kg razem ze sztangą” dla sztangi, gryfu łamanego i Smitha; przy jednostronnych zostaje oznaczenie L/P. Liczone z danych ćwiczenia, bez nowego pola w treściach.
- **R-171. Widżet „Forma: dziś” i trening na ekranie blokady** (ADR 0048): widżet mały i średni pokazuje to samo co karta „Dziś” i ten tydzień, w kolorach motywu osoby. Live Activity (ekran blokady, Dynamic Island) pokazuje ćwiczenie, serię i odliczanie przerwy, tylko przy włączonym „Trening na ekranie blokady” (Ustawienia → Trening, domyślnie wyłączone). Niesprawdzone na iPhonie; wymaga nowego buildu EAS.
- **R-172. 120 nowych ćwiczeń** (283 razem) z listy w docs/research/brakujace_cwiczenia.md, priorytet 1, tylko te, które mieszczą się w dzisiejszym schemacie: maszyny nóg i góry, Smith, wyciągi, gumy. Opisy to wersje robocze jak pozostałe (`reviewed_by: null`), do przeglądu przez trenera.
- **R-173. Poprawki z pełnego audytu** (docs/23_AUDYT.md): ograniczenia kolan, pleców i barek według ruchu, nie sprzętu; plan bez sprzętu bez drążka i poręczy; 4–6 powtórzeń tylko z ciężarem; 5 dni pośladków bez dwóch dni nóg z rzędu (zmienia kolejność z docs/09 §6.1); propozycje ciężaru tylko dla ćwiczeń robionych w ostatnich 28 dniach, przegląd tylko dla planu w użyciu; kopia bez Apple Zdrowie, z limitem i dopiero po pierwszej synchronizacji; alarm przerwy milknie bez treningu i bez modułu; ślady wyłączonych modułów usunięte; minimalny wiek paczek zapisany w repozytorium. Otwarte: synchronizacja dwóch telefonów (zakończony trening może wrócić), opisane w docs/23 §4.

- **R-174. Propozycja ciężaru na pozycję planu, nie na ćwiczenie** (docs/23 §4). Ćwiczenie w dwóch dniach planu z różnymi zakresami (np. 3–5 i 8–12) ma dwa cele: każda pozycja liczy się z serii zrobionych na niej oraz z serii tego ćwiczenia zrobionych poza innymi jego pozycjami (wolny trening, stary plan, zamiana „tylko dziś”). Klucz `progression:<pozycja>:<data>`. Jedna propozycja na pozycję; dwie pozycje jednego ćwiczenia idące w tę samą stronę do tego samego ciężaru dają jedną kartę (odpowiedź dotyczy obu), inaczej dwie karty z nazwą dnia. Zamiana ćwiczenia ustępuje propozycji ciężaru dla niego w dowolnym dniu (bez sprzeczności „więcej i zamień”). Cel („cel 47,5 kg”) też jest na pozycję. Odpowiedzi zapisane po staremu (klucz z ćwiczeniem) dostają przy odczycie klucz pozycji z `payload.itemId`, więc odłożone i odrzucone nie wracają.
- **R-175. Ciężar dodatkowy liczony z masą ciała — decyzja robocza** (docs/23 §4). Seria z obciążeniem (podciąganie, dipy z pasem) szacuje siłę jako masa ciała z ostatniego ważenia w dniu serii lub wcześniej + ciężar dodatkowy: dla 1RM (moduł i ekran ćwiczenia) i dla propozycji (czy krok jest mały, czy zarobiony). Bez ważenia przed serią jak dotąd: sam ciężar dodatkowy. Rekord „najciężej” i objętość bez zmian (dalej „+10 kg”, bo to widać na pasie). Nowe ważenie przelicza rekordy (odcisk zawiera ważenia). Robocza, bo masa ciała w dniu serii to przybliżenie i nie wiadomo, czy ktoś waży się rzadko; do oceny na ludziach.
- **R-176. Krok ciężaru według sprzętu** (docs/23 §4, uzupełnia docs/09 §4): sztanga, gryf łamany, Smith, maszyna, wyciąg 2,5 kg; hantle 2 kg, poniżej 10 kg 1 kg; kettle 4 kg; reszta 2,5 kg. W dół krok liczony od lżejszego ciężaru (hantle 10 → 9 kg, nie 8). Jedna funkcja `stepFor` w `core/domain/weightStep.ts` (nie w `features/workout/domain`, bo domena propozycji nie może importować domeny innej funkcjonalności) dla propozycji, przycisków ± (etykieta pokazuje krok: „+2 kg”, „−1 kg”) i „lżej po przerwie” (zaokrąglenie w dół do kroku sprzętu; znika zaokrąglanie lekkich ciężarów co 0,5 kg).
- **R-177. Udostępnianie planu** (ADR 0051, moduł 19, wydany z etapu 3): link `https://…/p/<token>` (strona otwierająca `forma://plan/share/<token>`) i kod QR; migawka planu bez historii, notatek i identyfikatorów, pole po polu. Wejście: wiersz „Udostępnij plan” pod planem, tylko z włączonym modułem (nowy slot `plan.end`; makieta nie pokazuje wejścia, decyzja robocza). Odbiór działa także z wyłączonym modułem (ktoś sam stuknął link), a „Dodaj kopię” kładzie plan do archiwum, nie zamiast obecnego. Ćwiczenia własne nadawcy szukane po nazwie; nieznane pomijane z informacją przed dodaniem. Bez cofania linku w UI (API je ma).
- **R-178. Synchronizacja dwóch telefonów** (ADR 0049, docs/design/005): sumy treningu liczy każdy telefon sam z serii i nie wysyła ich jako zmiany; zakończenie treningu wygrywa z każdym późniejszym wierszem „trwa” (serwer i telefon); seria odrzucona za brak rodzica wraca, gdy rodzic dotrze (najwyżej 5 razy); usunięty rodzic liczy się jako brak. Zmiany odrzucone na stałe widać w Konto → Kopia na koncie, bez alertu. Trening zakończony na drugim telefonie kończy się tu sam.
- **R-179. Limit miejsca na konto** (ADR 0052): liczba wierszy na tabelę (domyślnie 20 000, serie 300 000), usunięte liczą się do czyszczenia. Pełna tabela przyjmuje zmiany istniejących wierszy, nowy dostaje odmowę `quota`; telefon parkuje ją i pokazuje w Konto → Kopia na koncie, bez alertu.
- **R-180. Panel admina** pod ścieżką z `ADMIN_PATH` (co najmniej 16 znaków, inaczej serwer nie wstaje), a Caddy odpowiada 404 spoza `ADMIN_IPS`.
- **R-181. Dokumentacja i schemat API wyłączone na produkcji**; klient powstaje z `openapi.json` w repozytorium. Bez przekierowania `/api/docs`.
- **R-182. Odtworzenie kopii pamięta o usuniętych kontach (RODO):** tabela `DeletedAccount` (skrót identyfikatora Apple, data, 35 dni), lista z obecnej bazy zapisywana przez `restore.sh`, komenda `forget_deleted_accounts` po przełączeniu. Konto założone ponownie po usunięciu zostaje.
- **R-183. Odświeżanie tokenu z 30 s łaski:** stary token działa ponownie tylko, gdy następca jest nieużyty i młodszy niż 30 s; później to kradzież i unieważnienie urządzenia. Osobne limity: logowanie 30/min, odświeżanie 60/min na adres (wiele osób dzieli jeden adres).

- **R-184. Kiedy apka proponuje lżejszy tydzień — decyzja robocza** (docs/09 §6.4, zaostrza jej warunek): co najmniej 28 dni treningów i (a) co najmniej 3 ćwiczenia słabsze **i** co najmniej połowa ćwiczeń, które da się porównać, albo (b) dwa tygodnie z rzędu o ponad 10% mniej powtórzeń niż tydzień wcześniej, liczone tylko przy tym samym ciężarze. „Słabsze” = średni szacowany maks z ostatnich 2 tygodni poniżej 97,5% średniej z 2 tygodni wcześniej. Słowo „zastój” z docs/09 („bez poprawy”) w symulacji 300 osób proponowało lżejszy tydzień 13 z 33 osób robiących postęp; płaskie tygodnie są normalne. Po zaostrzeniu: 6 z 188 robiących postęp (3,2%), 9 z 112 stojących w miejscu (8%). Symulacja nie ma modelu zmęczenia, więc liczby mierzą fałszywe alarmy, nie trafność. Klucz `deload:<plan>:<blok 28 dni planu>`, więc „Nie teraz” wraca najwcześniej w następnym bloku.
- **R-185. Lżejszy tydzień to tryb, nie zmiana planu:** „Od poniedziałku” zawsze oznacza następny poniedziałek (także przyjęte w poniedziałek) i trwa 7 dni. Tryb wynika z ostatniej przyjętej odpowiedzi `deload` w tabeli propozycji, bez nowej tabeli, kolumny i migracji; synchronizuje się razem z odpowiedziami. W tym tygodniu każde ćwiczenie z planu ma połowę serii (w górę, minimum 1), ciężary bez zmian, a pola nadal puste; ćwiczenia spoza planu i wolny trening bez zmian. Zamiana ćwiczenia zachowuje mniej serii (poprawia też „Mam 30 minut”, gdzie zamiana przywracała pełną liczbę). Linijka dnia mówi „Lżejszy tydzień: połowa serii, ten sam ciężar · Zakończ”; „Zakończ” zmienia odpowiedź na „nie”. W tym tygodniu propozycje milczą, a przez 28 dni po nim nie ma kolejnego lżejszego tygodnia. Powrót po przerwie wygrywa (R-143); z wyłączonym modułem Inteligentny plan trybu nie ma. „Cofnij” przez 10 s jak przy innych propozycjach. Historia zapisuje, co zrobiono.
- **R-186. Postęp planu: sekcja Planu tylko dla gotowego planu z długością** (makieta PlanGotowySekcje): „Tydzień x z y”, paski tygodni, kamień milowy i „n z m treningów zrobione” (m = zaplanowane dni od startu do dziś). Długość i start z planu (`source = 'program'`, `length_weeks`, `start_date`); własny plan nie ma długości. Kamień milowy to druga połowa planu, ostatni tydzień albo koniec, **nie** „plan dodaje po 1 serii” z makiety: gotowe plany mają `weekly_changes`, ale apka ich nie stosuje (docs/21), więc tekst obiecywałby coś, czego nie ma (decyzja robocza).
- **R-187. Sekcja, która nie pasuje do planu, jest wyszarzona w PlanEdycja** (D-11): przełącznik nieaktywny, nazwa przygaszona (token `effects.unavailableOpacity`, 0,55) i dopisek „tylko przy gotowym planie z określoną długością”. Sekcja już włączona da się wyłączyć, a na Planie po prostu jej nie ma (dane zostają, jak przy wyłączonym module).
- **R-188. Teksty lżejszego tygodnia:** „Od 2 tygodni słabiej w 3 ćwiczeniach…” zamiast „Od 4 tygodni bez postępu…” z makiety, bo reguła porównuje dwa ostatnie tygodnie z dwoma wcześniejszymi (R-184), oraz wariant „Dwa tygodnie z rzędu mniej powtórzeń, razem o n%”. Przyciski jak w makiecie: „Od poniedziałku” i „Nie teraz”.
- **R-189. Wibracje treningu tylko w treningu** (docs/10): `setSaved`, `record`, `restEnd` i `workoutEnd` grają wyłącznie w treningu (i przy poprawce serii w historii). Plan, propozycje, biblioteka, wklejony plan i formularze dostają nowe zdarzenie `success` (`notificationSuccess`), odhaczenie suplementu `press` (lekka, jak w katalogu animacji #12). `success` nie ma własnego przełącznika, jak `press` i `selection`: wycisza je systemowa „Haptyka systemu”. Dzięki temu wyłączenie „Zapisu serii” nie wycisza planu, a wibracja serii znaczy zawsze to samo.
- **R-190. Minutnik w przepisie ma własne zdarzenie `timerEnd`**: ten sam wzór co koniec przerwy (3× success co 150 ms, telefon leży na blacie), ale niezależny od ustawienia „Koniec przerwy” i od modułu Timer. Bez przełącznika: minutnik włącza się tylko ręcznie.
- **R-191. Apka mówi w 1. osobie liczby pojedynczej** (docs/03 §11): „usunę”, „nie dotykam”, „biorę”; nigdy „my”, nigdy „PR”, bez wykrzykników. Na odznace rekordu ciężaru zamiast „PR” stoi „kg” (para z „×” na rekordzie powtórzeń). docs/20 poprawione tak samo; „Zacznijmy” zostaje jako zaproszenie, „Napisz do nas” w Pomocy mówią ludzie, nie apka.
- **R-192. Zdjęcia sylwetki w plikach apki, w kopii telefonu, nigdy u nas** (ADR 0053): plik w `Documents/body-photos/<userId>/`, wiersz `body_photos` poza synchronizacją, kopią na koncie i eksportem. Kopia iCloud/komputera samego iPhone’a (szyfrowana) obejmuje je jak zdjęcia w Zdjęciach; nie wyłączamy ich z kopii (plan mówił inaczej), bo nowy telefon byłby bez zdjęć, a Expo nie ma na to API. W wierszu tylko nazwa pliku, bo iOS zmienia ścieżkę kontenera apki przy każdej aktualizacji. Apka nie prosi o EXIF i go nie czyta. Aparat pyta o zgodę dopiero przy „Zrób zdjęcie”; biblioteka to systemowy wybór bez zgody.
- **R-193. Ekran Ciało (C5) zamiast osobnego „Pomiary”:** waga z wykresem 14 ostatnich pomiarów i zmianą z 8 tygodni (`recentChange`), siatka zdjęć po 3 z datą, „Porównaj”, gdy jedna poza ma ≥ 2 zdjęcia. Wejście: wiersz „Ciało” w Ja → Moje, tylko z modułem body. Poza (przód, bok, tył) wybierana przy dodawaniu i zmieniana na zdjęciu; porównanie zaczyna od pierwszego i ostatniego zdjęcia pozy, strzałki przechodzą do sąsiada tej samej pozy. Obwody zostają w Moje dane (makieta nie łączy ich z siatką). „Dodaj pomiar wagi” to zwykły przycisk drugorzędny z białym tekstem (docs/03 §6.5, jak na 10 innych ekranach); niebieski tekst z makiety Pomiary to jedyny wyjątek.
- **R-194. Moduł body wydany** (`stage: 'mvp'`): domyślnie wyłączony, włączany w Ustawienia → Moduły; preset „Wszystko” ma teraz 15 modułów.
- **R-195. Silnik głosu: rozpoznawanie Apple na iPhonie** (ADR 0054, decyzja robocza zamyka O-02): `expo-speech-recognition`, pl-PL, `requiresOnDeviceRecognition`. Bez polskiego modelu offline panel mówi, jak go włączyć (dyktowanie po polsku); nigdy serwery Apple. Whisper zostaje zapasem, jeśli pomiar na iPhonie nie da ≥ 95%.
- **R-196. Głos zawsze do potwierdzenia:** panel pokazuje „60 kg × 10” i zapisuje dopiero „Zapisz serię N”, tą samą drogą co główny przycisk (haptyka, przerwa, następne ćwiczenie). „Pomiń” pyta „Pominąć ćwiczenie …?”. „Tak samo” to „Jak seria” (ostatnia seria), bez niej: „Nie ma jeszcze serii do powtórzenia”.
- **R-197. Nigdy zgadywanie:** sama liczba przy ćwiczeniu z ciężarem, trzy liczby, polecenie z liczbami albo „lewa i prawa” naraz → „Nie zrozumiałem” i „Powtórz”. Połowa serii („dziesięć powtórzeń”) → „Powiedz jeszcze ciężar” z tym, co już słychać. Ciężar powiedziany przy ćwiczeniu bez ciężaru → osobna wskazówka. Ciężar 0–999,99 kg co 10 g, powtórzenia 1–999.
- **R-198. Strona i rozgrzewka:** „lewa …” przy ćwiczeniu osobno na strony wpisuje tylko tę stronę (przycisk „Wpisz”), druga strona zostaje; zapis następuje, gdy obie są wpisane. „Rozgrzewka …” dodaje wiersz rozgrzewki i zapisuje go („Zapisz rozgrzewkę”). Przy ćwiczeniu bez stron słowo strony nic nie zmienia.
- **R-199. Mikrofon obok „Jak seria”** (makieta SeriaPelna): kwadratowy przycisk 42 pt w rzędzie skrótów klawiatury; rząd powstaje tylko, gdy są dwa skróty (`useContributions`). Brak mikrofonu dla serii na czas i dystans. Panel Glos zasłania klawiaturę (gradient do tła od połowy ekranu), siatka serii zostaje widoczna; wartości wpisują się do siatki dopiero po potwierdzeniu (makieta pokazuje je od razu, ale wtedy „Anuluj” musiałby cofać wpis).
- **R-200. Moduł voice wydany** (`stage: 'mvp'`), domyślnie wyłączony; preset „Wszystko” ma 16 modułów. Tekst zgody na mikrofon jest jeden dla całej apki (także w `expo-image-picker`).
- **R-201. Ikona w kolorze aplikacji zmienia się tylko po stuknięciu** (ADR 0058): iOS przy każdej zmianie ikony pokazuje własny komunikat i nie da się go pominąć. Zmiana następuje wyłącznie zaraz po wyborze koloru albo włączeniu przełącznika „Ikona w kolorze aplikacji” (domyślnie włączony), nigdy z synchronizacji czy przy starcie, więc komunikat jest odpowiedzią na stuknięcie. Kolor z drugiego telefonu nie zmienia ikony, dopóki osoba czegoś nie stuknie.
- **R-202. Skróty iPhone’a** (ADR 0055): „Rozpocznij trening”, „Zapisz serię głosem”, „Suplementy” w aplikacji Skróty, Siri i przycisku czynności. Trwający trening zawsze wygrywa (skrót go tylko otwiera, drugi start jest niemożliwy). Dzień wolny albo zrobiony: zakładka Trening, gdzie jest wybór. „Zapisz serię głosem” bez modułu voice tylko otwiera trening; „Suplementy” bez modułu otwierają Trening. Skrót nie pokazuje żadnego okna: otwiera apkę na właściwym ekranie.
- **R-203. Moduł healthWeight wydany** (ADR 0056, `stage: 'mvp'`, domyślnie wyłączony; preset „Wszystko” ma 17 modułów): waga z Apple Zdrowie uzupełnia wykres wagi (dzień wpisany ręcznie wygrywa, jedna waga dziennie, ostatnia). Prośba iOS o dostęp pojawia się po włączeniu modułu, jako odpowiedź na to stuknięcie. Ustawienie modułu „Treningi do Zdrowia” (domyślnie włączone) zapisuje zakończony trening jako trening siłowy, bez wymyślonych kalorii. Kroki do karty Aktywność przechodzą do modułu watch (etap zegarka), bo to jego karta. Wiersze `health_local` nie trafiają do kolejki, kopii na koncie ani eksportu.
- **R-204. Zdjęcie kartki** (ADR 0057): wiersz w „Twój plan” (OnbWlasnyStart) → systemowe menu „Zrób zdjęcie / Wybierz ze zdjęć” → odczyt na telefonie (Vision) → Wklej z tekstem do poprawienia. Komórki jednego wiersza tabeli łączą się w jedną linię. Bez tekstu, bez zgody na aparat albo po błędzie Wklej mówi to jednym zdaniem zamiast opisu, bez okna. Telefon bez modułu (Expo Go, podgląd) nie pokazuje wiersza wcale.
- **R-205. Czytelne ciche teksty** (decyzja robocza, etap 10): tekst drugorzędny ma kontrast ≥ 4,5:1, a trzeciorzędny ≥ 3:1 na tle i kartach każdego motywu. Pola jasnego motywu (`fill1`) odcinają się od tła i kart. Przy systemowym „Zwiększ kontrast” wszystkie teksty mają ≥ 4,5:1 (`legibleText`). Pilnuje tego test kontrastu w `packages/design`, więc zmiana palety, która go łamie, nie przejdzie CI.
- **R-206. Treści po angielsku jako wersje robocze** (decyzja robocza, etap 10): każde ćwiczenie ma `technique_en`, a gotowe plany mają `subtitle_en`, `description_en`, `why_en`, `safety_en` i nazwy dni po angielsku. To tłumaczenia polskich opisów, z `reviewed_by: null`, tak jak polskie. Apka po angielsku pokazuje angielską nazwę i technikę. Brak angielskiego tekstu oznacza tekst polski, a nie pusty. Wyszukiwanie, sortowanie i udostępnianie zostają przy polskiej nazwie (`namePl`), bo na niej stoją dopasowania i linki. Daty idą za językiem apki, a liczby zostają z przecinkiem dziesiętnym do decyzji o formacie liczb.
- **R-207. Ścieżki Maestro na EAS** (ADR 0059): osobny build `e2e-test` dla symulatora wchodzi bez Apple i bez serwera (podmieniony tylko korzeń kompozycji). Pięć ścieżek (onboarding, trening, plan, historia, ustawienia) po angielsku. Workflow uruchamiany ręcznie przed buildem TestFlight, bo każde uruchomienie zużywa minuty EAS.
- **R-208. Ruch: tryb „Bez” wszędzie, równy pierścień przerwy** (decyzja robocza, etap 10): „Bez” ustawia `ReducedMotionConfig` Reanimated na „zawsze”, więc dotyczy także animacji, które same nie pytają o tryb. Kursor w polu serii wtedy nie mruga. Pierścień przerwy opada jednym liniowym ruchem do końca (nowy tylko po +15 s), a w trybie „Bez” skacze co sekundę. Ikony i poświata w akcencie przechodzą kolorem 250 ms (ikona SF przez przenikanie dwóch warstw, bo natywny widok nie animuje koloru). Karta „Trwa trening” wchodzi przez przezroczystość i skalę 0,98 → 1. Przycisk przy dużym tekście łamie napis na dwie linie, zanim go zmniejszy.


## Otwarte (do rozstrzygnięcia w trakcie)

- O-01. Nazwa w App Store (D-01).
- ~~O-02. Silnik rozpoznawania mowy po polsku~~ → rozpoznawanie Apple na iPhonie (decyzja robocza R-195, ADR 0054); potwierdzić pomiarem na iPhonie.
- O-03. `expo-widgets` (React) czy SwiftUI przez `@bacons/apple-targets` dla widżetów i Live Activity — sprawdzić dojrzałość `expo-widgets` w chwili implementacji.
- ~~O-04. Hosting~~ → Hetzner + Docker Compose (decyzja Krystiana, ADR 0029).
