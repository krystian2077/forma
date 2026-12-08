# 23 — Audyt pełnej wersji (2.12.2026)

Stan: `main` po PR 57 i poprawkach z audytu. Nic z tego nie było sprawdzone na iPhonie; to, co poniżej, pochodzi z testów, symulacji, podglądu w przeglądarce i czterech niezależnych przeglądów kodu (agenci czytający bez założeń autora).

## 1. Co sprawdzono

| Sprawdzenie | Zakres | Wynik |
|---|---|---|
| Testy apki | ok. 4330 testów, pokrycie progów w CI | zielone |
| Testy serwera | 460 testów + scenariusz end-to-end na prawdziwym PostgreSQL | zielone |
| E2E telefon ↔ serwer | 11 scenariuszy | zielone |
| Paczka produkcyjna | bez galerii deweloperskiej | OK |
| Symulacja ludzi | 400 osób × 52 tygodnie (55 par cech + 345 losowych), 51 621 treningów, 513 488 serii, 10 179 zabić apki, 1 701 korekt, 7 220 usunięć z cofnięciem, 4 753 zamiany; powtórzona po poprawkach (505 444 serii) | 0 naruszeń przed i po |
| Każda odpowiedź „Plan dla mnie” | 737 280 planów | dni dłuższe niż czas: 0 |
| Treści | 283 ćwiczenia, 10 planów (`check_content`) | OK |
| Podgląd ekranów | ciemny, jasny, iPhone SE z tekstem 160% | 2 usterki układu |
| Przeglądy kodu | rdzeń i dane, inteligencja i treści, UX i dostępność, bezpieczeństwo i serwer | 57 uwag |

## 2. Najważniejsze wnioski

1. **Zapis jest solidny, sync dwóch telefonów nie do końca.** Symulacja jednej osoby nie znajduje żadnej rozbieżności nawet po roku i dziesięciu tysiącach zabić apki. Przegląd znalazł jednak trzy scenariusze dwóch urządzeń, których symulacja nie ma: zapis serii na jednym telefonie może przywrócić trening zakończony na drugim (cały wiersz sesji wygrywa nowszym czasem), sumy sesji nie odświeżają się po pullu, seria odrzucona za brak rodzica zostaje zaparkowana na zawsze. To wymaga zmian w protokole (np. status sesji tylko do przodu na serwerze, odświeżanie sum po pullu, ponowna próba zaparkowanych dzieci po wysłaniu rodzica), a nie łatki. **Otwarte, priorytet wysoki.**
2. **Ograniczenia zdrowotne były zbyt dosłowne.** „Barki” nie wykluczały wyciskania nad głowę na maszynie (popularność 92), „plecy” przepuszczały RDL z hantlami, „kolana” reverse nordic. **Naprawione** (lista ruchów, nie tylko sprzęt) i pilnowane testem dla wszystkich kombinacji.
3. **Plan bez sprzętu zakładał drążek.** Podciąganie na 8–12 dla osoby bez sprzętu. **Naprawione**: bez wybranego sprzętu nie ma ćwiczeń wymagających drążka ani poręczy.
4. **Propozycje mówiły o rzeczach nieaktualnych.** „+2,5 kg” po ćwiczeniu sprzed 10 tygodni, przegląd 6-tygodniowy dla planu, którym nikt nie trenuje. **Naprawione** (28 dni świeżości, przegląd tylko przy treningu w ostatnich 3 tygodniach). W roku symulacji prawie połowa propozycji ciężaru to propozycje „w dół”: reguła R-146 jest poprawna, ale częsta; do obserwacji na ludziach.
5. **Za ciężkie propozycje rosną z czasem**: 2,6% w pół roku, 5,5% w rok (6,2% po poprawkach audytu, bo propozycje dla dawno nierobionych ćwiczeń zniknęły i zostały trudniejsze przypadki). Wynika z modelu siły symulowanych osób (plateau); do potwierdzenia na prawdziwych danych, zanim cokolwiek się zmieni.
6. **Kopia w pliku miała cztery słabości.** Zabrałaby dane z Apple Zdrowie (gdy powstanie import), nie miała limitu rozmiaru ani sprawdzania identyfikatorów, mogła działać przed pierwszą synchronizacją (stara kopia wygrałaby z nowszymi zmianami), a plik zostawał w pamięci podręcznej. **Naprawione** wszystkie cztery. Zostaje: przywracanie po synchronizacji może wskrzesić rzeczy usunięte na innym telefonie, jeśli telefon nigdy ich nie widział (brak nagrobków lokalnie).
7. **Moduł wyłączony zostawiał ślady**: ustawienia rekordów i przerwy w wyszukiwarce, przełącznik „Pierwsza seria” bez modułu, czerwona kropka rekordu na wykresie, alarm przerwy po wyłączeniu modułu w trakcie przerwy. **Naprawione**.
8. **Bezpieczeństwo bez poważnych luk.** Izolacja użytkowników wymuszona przez klucze w bazie, tokeny w Keychain, Sentry i logi bez danych osobowych, dane Zdrowia blokowane w trzech miejscach. Do zrobienia przed publicznym wydaniem: limit miejsca na konto, panel admina tylko z zaufanych adresów, wyłączona dokumentacja API na produkcji, odtwarzanie kopii serwera bez usuniętych kont (RODO).

## 3. Naprawione w audycie (R-173)

| Obszar | Co |
|---|---|
| Plan | ograniczenia kolan, pleców, barek według ruchu; plan bez sprzętu bez drążka; 4–6 powtórzeń tylko z ciężarem; 5 dni pośladków bez dwóch dni nóg z rzędu |
| Propozycje | tylko dla ćwiczeń robionych w ostatnich 28 dniach; przegląd tylko dla planu w użyciu |
| Dane | dwie serie z dwóch telefonów liczą się w sumie jako dwie; korekta nie przenosi treningu na inny dzień przez inną strefę czasową |
| Kopia | bez Apple Zdrowie, limit 50 MB, tylko poprawne identyfikatory, bez preferencji innego konta, dopiero po pierwszej synchronizacji, plik usuwany z pamięci po udostępnieniu |
| Przerwa | alarm końca przerwy milknie bez treningu (też po zabiciu apki) i po wyłączeniu modułu |
| UX | tytuł i wiersz karty „Dziś” w dwóch liniach przy dużym tekście; wyszukiwarka bez ustawień wyłączonych modułów; „Pierwsza seria” tylko z modułem; usuwanie konta proponuje pełną kopię; odmowa powiadomień przy wadze ma wyjaśnienie; „wobec” zamiast „vs”; zdania stanu od wielkiej litery; bez wykrzyknika |
| Treści | zamienniki: bird dog i superman bez martwego ciągu z podłogi, prostowanie nóg bez wejść na skrzynię, przysiad bez burpee, hip thrust bez martwego ciągu sumo |
| Zależności | minimalny wiek paczek zapisany w repozytorium (`minimumReleaseAge: 1440`) |

## 4. Otwarte, według wagi

| Waga | Problem | Plan |
|---|---|---|
| ~~wysoka~~ | ~~Sync dwóch telefonów: przywrócenie zakończonego treningu, nieświeże sumy po pullu, dzieci zaparkowane na zawsze~~ | **naprawione 7.12** (R-178, ADR 0049, docs/design/005) |
| wysoka | Wszystko z 2.12 niesprawdzone na iPhonie | scenariusz w docs/16, build EAS |
| ~~średnia~~ | ~~Ćwiczenie w dwóch dniach planu z różnymi zakresami miesza cele propozycji~~ | **naprawione 7.12** (R-174): propozycja i cel na pozycję planu |
| ~~średnia~~ | ~~Ciężar dodatkowy (podciąganie z obciążeniem) liczony bez masy ciała w szacunku siły~~ | **naprawione 7.12** (R-175, robocza): masa ciała z ostatniego ważenia + ciężar dodatkowy w 1RM i propozycjach |
| ~~średnia~~ | ~~Limit miejsca na konto na serwerze, admin publicznie, dokumentacja API na produkcji~~ | **naprawione 8.12** (R-179–R-182, ADR 0052), także odtwarzanie kopii bez usuniętych kont |
| ~~niska~~ | ~~Krok ciężaru dla kettli (2,5 kg zamiast 4 kg), lżejsze hantle co 0,5 kg~~ | **naprawione 7.12** (R-176): `stepFor` według sprzętu w propozycjach, ± i „lżej po przerwie” |
| niska | Wibracje „Zapis serii” i „Koniec treningu” użyte też przy akcjach planu | osobne zdarzenie „sukces” |
| niska | Mieszany głos apki („przypomnę” i „usuniemy”), „PR” obok „rekord” | jedna zasada w docs/03 |
| niska | Plan „fullbody_ab_3” jako „sprawność” z zakresem 6–8; martwy ciąg (zaawansowany) w planie średnim | przegląd planów przez trenera |
| ~~niska~~ | ~~Odświeżanie tokenu: stary token działa do pierwszego użycia nowego; wspólny limit logowania i odświeżania~~ | **naprawione 8.12** (R-183): 30 s łaski, osobne limity |

## 5. Czego nie da się sprawdzić bez ludzi i telefonu
Czy ktoś pokocha apkę, czy przycisk jest pod kciukiem, płynność 120 Hz, start poniżej sekundy, widżet, Live Activity, powiadomienia, wybór pliku, „Zwiększ kontrast”, poprawność 283 opisów i 10 planów (trener), treści o suplementach (dietetyk).
