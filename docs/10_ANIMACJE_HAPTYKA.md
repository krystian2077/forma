# 10 — Animacje i haptyka

Referencja na żywo: `makieta/ekrany/22_Animacje-i-haptyka/AnimacjeSpec.html` (otwórz w przeglądarce — animacje działają).

## Zasady

1. **Krótko i sprężyście.** Typowo 200–450 ms. Sprężyny zamiast liniowych krzywych.
2. **Zawsze w odpowiedzi na ruch użytkownika.** Nic nie animuje się samo dla ozdoby (wyjątek: odliczanie przerwy, żywe dane).
3. **Ruch ma znaczenie:** potwierdza akcję (✓), pokazuje skąd i dokąd (przejścia), nagradza (rekord) — subtelnie.
4. **Bez konfetti, bez skakania, bez pulsowania przycisków.**
5. **Ograniczony ruch:** gdy systemowe „Ogranicz ruch” albo w apce „Animacje: Spokojne” → przesunięcia i skale zastąpione przenikaniem 200 ms; „Bez” → zmiany natychmiastowe. Haptyka zostaje (ma osobne ustawienia).
6. 120 Hz: animacje na wątku UI (Reanimated worklets), żadnych animacji przez `setState` w pętli.

## Tokeny ruchu (`packages/design/motion.ts`)

```ts
export const spring = {
  press:   { damping: 18, stiffness: 420, mass: 0.6 },   // ~0,25 s, odpowiednik response 0.25 / damping 0.7
  snappy:  { damping: 20, stiffness: 300, mass: 0.8 },   // ~0,35 s — zaznaczenia, ✓
  smooth:  { damping: 26, stiffness: 220, mass: 1 },     // ~0,45 s — przejścia, arkusze
  gentle:  { damping: 30, stiffness: 160, mass: 1 },      // ~0,6 s — duże elementy
};
export const duration = { fast: 150, base: 250, slow: 400, crossfade: 200 };
export const easing = { standard: Easing.bezier(0.32, 0.72, 0, 1) };   // iOS-like
```
Dobierz parametry tak, żeby odczucie było jak w natywnych apkach Apple (porównaj na iPhonie z apką Fitness/Zdrowie). Odpowiedniki SwiftUI na zegarku: `.spring(response: 0.25, dampingFraction: 0.7)` itd.

## Katalog animacji

| # | Moment | Animacja | Parametry | Haptyka |
|---|---|---|---|---|
| 1 | Naciśnięcie przycisku/karty | skala 1 → 0,95 (przyciski główne 0,97, karty 0,98) przy dotknięciu, powrót sprężyną z lekkim przestrzeleniem 1,015 | `press` | lekka (`impactLight`) przy puszczeniu dla przycisków głównych; brak dla zwykłych wierszy |
| 2 | Seria zapisana | koło ✓: wypełnienie akcentem ze skalą 0,86 → 1,12 → 1, znaczek rysowany (stroke-dashoffset 24 → 0) 0,35 s, fala (koło akcentu skala 1 → 2,2, opacity 0,5 → 0) 0,6 s; wiersz: wartości „zatrzaskują się” (lekki fade + translateY 4 → 0) | `snappy` | średnia (`impactMedium`) |
| 3 | Przejście do następnego ćwiczenia | treść przesuwa się w lewo (−30% z opacity 0,5) i nowa wjeżdża z prawej, pasek postępu wypełnia segment | `smooth` 0,45 s | lekka |
| 4 | Przerwa | pierścień płynnie (liniowo, sekunda po sekundzie bez skoków), cyfry zmieniają się przewijaniem; ostatnie 3 s — subtelne pogrubienie pierścienia | liniowo | koniec: 3× mocna (`notificationSuccess` ×3 w odstępach 150 ms) + zegarek |
| 5 | Nowy rekord | błysk (pasek światła 60 pt, skos −20°, przejazd przez kartę/wiersz 0,9 s) + poświata akcentu narasta 0,3 s i gaśnie 1,5 s | ease-in-out | podwójna (`impactHeavy` + 120 ms + `impactMedium`), **raz na trening** |
| 6 | Przejście ekranu (push) | systemowe przejście iOS (Expo Router/native stack) — nie nadpisywać; tło cofa się o 30% (paralaksa) | natywne | brak |
| 7 | Liczby (statystyki, licznik czasu, wartości po zmianie) | cyfry przewijają się w górę/dół 0,4 s, szerokość stała (tnum) | `snappy` | brak |
| 8 | Tryb edycji kart | drżenie ±1,1° z okresem 0,32 s, każda karta przesunięta w fazie (−0,1 s); przeciągana karta: skala 1,03, cień, pozostałe rozsuwają się sprężyną | pętla / `smooth` | lekka przy złapaniu (`impactLight`) i upuszczeniu (`selection`) |
| 9 | Arkusz | natywny arkusz iOS (formSheet) — nie nadpisywać; scrim 0 → 0,5 | natywne | brak |
| 10 | Przełącznik / segment | natywne (`@expo/ui`) | natywne | `selection` |
| 11 | Zmiana koloru akcentu | wszystkie elementy z akcentem przechodzą kolorem 250 ms (`interpolateColor`) | `base` | `selection` |
| 12 | Odhaczenie suplementu / składnika | jak #2 w mniejszej skali; pierścień „2/3” dopełnia się płynnie | `snappy` | lekka |
| 13 | Pierścień celu tygodnia po treningu | po powrocie na Main kropka dnia wypełnia się, pierścień dopełnia 0,6 s | `gentle` | brak |
| 14 | Karta „Trwa trening” | pojawia się przez opacity + skala 0,98 → 1 | `smooth` | brak |
| 15 | Linijka wagi (WagaEdycja) | przewijanie z przyciąganiem do 0,1 kg | gest + `snappy` | `selection` co 0,1 kg, `impactLight` co 1 kg |
| 16 | Usunięcie wiersza | wiersz zwija się wysokością do 0 (0,25 s) + fade, linijka „Cofnij” w jego miejscu | `base` | lekka |
| 17 | Pigułka „Offline” | wsuwa się z góry o 8 pt + fade | `smooth` | brak |
| 18 | Klawisz klawiatury | tło rozjaśnia się na czas dotknięcia (`#2C2C2E`), bez skali | 80 ms | `selection` — bardzo lekko, jak klawiatura iOS; wyłącza się razem z ustawieniem „Zapis serii” |

## Haptyka (port `src/core/application/Haptics.ts`, adapter `src/platform/haptics/createHaptics.ts`)

```ts
haptics.press()        // impactLight
haptics.selection()    // selectionAsync
haptics.setSaved()     // impactMedium   — ustawienie „Zapis serii”
haptics.record()       // podwójna       — ustawienie „Nowy rekord”
haptics.restEnd()      // 3× success     — ustawienie „Koniec przerwy”
haptics.workoutEnd()   // notificationSuccess — ustawienie „Koniec treningu” (domyślnie wyłączone)
haptics.success()      // notificationSuccess — zmiana poza treningiem się udała (bez ustawienia)
haptics.timerEnd()     // 3× success co 150 ms — minutnik w przepisie się skończył (bez ustawienia)
haptics.error()        // notificationWarning, słabo — nieprawidłowy klawisz
```
Każda funkcja z ustawieniem sprawdza je przy każdym wywołaniu. `press`, `selection`, `success`, `timerEnd` i `error` nie mają własnego przełącznika — wyłącza je systemowe „Haptyka systemu” w iOS (R-189).

**Trening ma swoje wibracje na wyłączność.** `setSaved`, `record`, `restEnd` i `workoutEnd` grają tylko w treningu (i przy poprawce serii w historii — to też zapis serii). Wszystko poza treningiem używa zdarzeń ogólnych, żeby wyłączenie „Zapisu serii” nie wyciszało planu, a wibracja serii nie traciła znaczenia:

| Moment poza treningiem | Haptyka |
|---|---|
| Plan: weź dzień lub cały program, dodaj ćwiczenie, zapisz dzień, przywróć z archiwum, „Gotowe” w nowym planie, przyjmij udostępniony plan | `success` |
| Propozycje: przyjęcie; Biblioteka: dodanie do planu; Wklej plan: zapis | `success` |
| Formularze: ustawienia, profil, obwody, przypomnienia, suplement, przepis | `success` |
| Odhaczenie suplementu (#12) | `press` (lekka) |
| Koniec minutnika w przepisie | `timerEnd` — ten sam wzór co koniec przerwy, bo telefon leży na blacie, ale osobne zdarzenie: działa też przy wyłączonym „Końcu przerwy” i bez modułu Timer (R-190) | Telefon leży na ławce, więc wibracje mają być krótkie i wyraźne. Dźwięki: domyślnie brak; jeśli kiedyś, to krótkie systemowe.

## Zegarek
Przy zapisie serii: `WKInterfaceDevice.current().play(.success)`; koniec przerwy: `.notification` ×3; obrót koronką: `.click` co 2,5 kg (albo co krok sprzętu).

## Animacje w całej aplikacji (pokrycie ekran po ekranie)

Zasada: **każda zmiana stanu widoczna dla użytkownika jest płynna** — nic nie „przeskakuje”. Pojawianie się, znikanie, zmiana rozmiaru, zmiana liczby, zmiana koloru, przestawienie elementów. Domyślne narzędzia: Reanimated Layout Animations (`entering`, `exiting`, `layout` z `LinearTransition.springify()`), sprężyny z tokenów, Skia dla grafik.

| Obszar | Co animujemy |
|---|---|
| Wszędzie | naciśnięcie (#1) na każdym elemencie dotykowym; pojawianie się treści po wejściu na ekran: delikatne `FadeIn` + przesunięcie 6 pt, kaskadowo 30 ms między kartami (tylko przy pierwszym wejściu, nie przy powrocie); zmiany list (`layout` springify); liczby (#7); kolor akcentu (#11) |
| Pasek zakładek | przesunięcie podświetlenia aktywnej zakładki sprężyną między pozycjami; ikona lekko skaluje się 0,9 → 1 przy wyborze; pojawienie się/zniknięcie 4. zakładki (Suplementy) z rozsunięciem pozostałych |
| Ekran główny | karta Dziś: poświata „oddycha” tylko przy zmianie stanu (np. po treningu), nie w pętli; „Rozpocznij trening” → przejście do treningu jako rozszerzenie karty w pełny ekran (shared element: karta → ekran serii, jeśli dostępne w Reanimated/Expo Router; inaczej natywny modal); kropki tygodnia (#13); karta „Trwa trening” (#14); podpowiedzi (linijki) wsuwają się wysokością |
| Wybór treningu | arkusz natywny; wybrany wiersz podświetla się i arkusz zamyka |
| Seria | #2, #3, #4, #18; przyciski skrótu „Jak seria” — zmiana etykiety przenikaniem; przycisk główny zmienia etykietę („Zapisz serię” ↔ „Dalej: powtórzenia”) z płynną zmianą szerokości tekstu; dodanie serii/rozgrzewki — wiersz rozwija się z wysokości 0; przejście L → P — obwódka aktywnej komórki przesuwa się sprężyną między komórkami; pasek postępu ćwiczeń wypełnia się płynnie; rekord (#5) |
| Timer | pierścień płynny, cyfry przewijane, „+30 s” — pierścień cofa się sprężyną |
| Podsumowanie | ✓ rysowany (#2 w dużej skali), kafelki liczą się od 0 do wartości (0,6 s, liczby #7), strzałki tydzień-do-tygodnia pojawiają się kaskadowo, rekordy z błyskiem (#5) |
| Historia | kalendarz: zmiana miesiąca przesunięciem z gestem; wykresy: linia rysuje się od lewej (0,6 s) przy pierwszym pokazaniu i płynnie morfuje przy zmianie Ciężar ↔ Powtórzenia; pigułki przełączają widok przenikaniem |
| Plan | przeciąganie ćwiczeń i dni (#8 bez drżenia), widok Lista ↔ Tydzień — przenikanie + bloki tygodnia rosną od dołu; bilans: paski rosną od 0 przy pokazaniu |
| Biblioteka | wyszukiwanie: wyniki filtrują się z animacją układu; chipy — zmiana zaznaczenia sprężyną; dodanie do planu — plakietka „w planie” pojawia się ze skalą |
| Personalizacja kart | #8; dodanie karty — karta ląduje na końcu z `ZoomIn` + układ się rozsuwa; usunięcie — `ZoomOut` + zsunięcie; Mała ↔ Duża — płynna zmiana szerokości |
| Ustawienia i moduły | przełączniki natywne; włączenie modułu — pojawia się w sekcji „Włączone” z animacją układu (przeniesienie wiersza); zestawy — obwódka przesuwa się między kartami |
| Wygląd | zmiana koloru (#11) z kafelka: obwódka skacze sprężyną do wybranego koloru, podgląd przelicza się na żywo |
| Onboarding | przejścia natywne push; wybór karty (radio) — wypełnienie sprężyną; „Plan zmienia się na żywo” — lista dni animuje układ przy każdej zmianie segmentu; wklejony tekst — rozpoznane wiersze pojawiają się kaskadowo z ✓ |
| Suplementy | odhaczenie (#12), pierścień dopełnia się, hero zmienia tekst przenikaniem |
| Przepisy | stepper porcji — ilości składników przewijają się (#7); tryb gotowania — kroki przesuwają się w poziomie, minutnik jak timer (koniec: `timerEnd`) |
| Zegarek | natywne SwiftUI: `.contentTransition(.numericText())` dla liczb, sprężyny, haptyka |

Zawsze: tryb „Spokojne”/„Ogranicz ruch” zamienia przesunięcia i skale na przenikanie; „Bez” — natychmiast. Animacje nigdy nie opóźniają możliwości dotknięcia (interakcja dostępna od pierwszej klatki animacji).
