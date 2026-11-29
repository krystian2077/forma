# 18 — Wydajność

Forma ma być **natychmiastowa**: każde dotknięcie odpowiada od razu, każda animacja chodzi w 120 Hz, start trwa krócej niż mrugnięcie. Wydajność to część jakości premium, nie optymalizacja „na koniec”. Mierzymy od Sesji 1.

## 1. Budżety (sprawdzane przed każdym TestFlight, iPhone 16 Pro, build produkcyjny)

| Metryka | Budżet |
|---|---|
| Zimny start do interaktywnego ekranu Trening | ≤ 1,0 s (cel 0,7 s) |
| Ciepły start / powrót z tła | ≤ 0,3 s |
| Dotknięcie → widoczna reakcja (podświetlenie, skala) | ≤ 16 ms (w tej samej klatce) |
| Zapis serii: dotknięcie → start animacji ✓ | ≤ 50 ms |
| Przejście między ekranami | płynne 120 Hz, start ≤ 100 ms |
| Przewijanie list (biblioteka 300+, historia 500+ treningów) | 0 zgubionych klatek w typowym przewijaniu |
| Wątek JS w trakcie animacji | bez blokad > 8 ms (animacje na wątku UI) |
| Otwarcie ekranu z danymi lokalnymi | dane w pierwszej klatce (bez spinnera) |
| Pamięć w długim treningu (2 h) | stabilna, bez wzrostu |
| Rozmiar instalacji | ≤ 60 MB bez modelu mowy (model pobierany przy włączeniu modułu) |
| Bateria | trening 2 h z ekranem włączonym: bez nadmiernego grzania; zero pracy w tle poza sync i timerem |

## 2. Zasady techniczne (React Native / Expo)

### Architektura renderowania
- **New Architecture + Hermes** (domyślne w aktualnym Expo). React Compiler włączony, jeśli stabilny w danym SDK (automatyczna memoizacja) — sprawdzić w dokumentacji Expo.
- **Animacje wyłącznie na wątku UI:** Reanimated (`useSharedValue`, `useAnimatedStyle`, `withSpring`), gesty przez Gesture Handler z workletami. Żadnych animacji przez `setState`, żadnego `Animated` z JS driverem.
- **Grafika złożona w Skia** (pierścienie, wykresy, poświaty, mapa mięśni przy animacji) — rysowanie na GPU; wartości animowane przekazywane jako shared values.
- **Rozmycie:** `expo-blur`/natywne Liquid Glass tylko tam, gdzie widać (pasek zakładek, przyciski na tle); nie zagnieżdżać warstw blur.

### Renderowanie i stan
- Minimalne przerenderowania: selektory Zustand na pojedyncze pola, `useLiveQuery` zwracające tylko potrzebne kolumny, stabilne propsy dla komponentów list.
- **Klawiatura serii i siatka serii:** każdy klawisz i wiersz to osobny, memoizowany komponent; wpisanie cyfry przerenderowuje tylko aktywną komórkę.
- Ciężkie obliczenia (rekordy, bilans, generator, parser) poza renderem: liczone w przypadkach użycia i cache'owane (tabela `records`), wywoływane po zapisie/zakończeniu sesji, nie przy każdym renderze. Długie operacje po animacji, przez `requestIdleCallback` (`InteractionManager` usunięto w RN 0.88).
- Listy: **FlashList** z `estimatedItemSize`/rozpoznawaniem rozmiarów, `getItemType` dla różnych wierszy, bez inline'owych funkcji w `renderItem`.
- Obrazy: `expo-image` (cache, dekodowanie poza wątkiem głównym), miniatury w docelowym rozmiarze.

### Dane
- SQLite w trybie WAL, indeksy z docs/07, zapytania przygotowane (Drizzle), transakcje dla zapisów wielorekordowych, brak zapytań N+1 (łączenia zamiast pętli).
- Odczyty potrzebne do pierwszej klatki ekranu głównego (dzisiejszy trening, tydzień) przygotowane przy starcie równolegle z ładowaniem fontów.
- Synchronizacja w tle, w paczkach, z niskim priorytetem; nigdy nie blokuje UI ani zapisu serii.

### Start aplikacji
- Splash ukrywany dopiero, gdy pierwszy ekran jest gotowy (bez mignięcia pustego ekranu): fonty + motyw + odczyt dzisiejszego planu.
- Leniwe ładowanie tras rzadko używanych (ustawienia szczegółowe, przepisy, panel deweloperski) — Expo Router z podziałem pakietu (jeśli dostępny w SDK).
- Inicjalizacje niekrytyczne (Sentry, sync, treści) po pierwszej klatce.
- Brak dużych JSON-ów w pakiecie: treści (ćwiczenia, plany) w SQLite, pobierane/zasiane przy pierwszym uruchomieniu w tle (aktywny plan i ćwiczenia z niego — od razu).

### Natywne cele
- Widżety: timeline z rozsądną liczbą wpisów, dane z App Group (mały JSON), bez sieci.
- Live Activity: odliczanie przerwy po stronie systemu (`Text(timerInterval:)`), aktualizacje tylko przy zmianie serii.
- Zegarek: HKWorkoutSession tylko w trakcie treningu; komunikacja `transferUserInfo` zamiast ciągłego `sendMessage`.

## 3. Pomiar (narzędzia)

- **Perf Monitor** RN w buildzie deweloperskim (FPS UI/JS) — szybka kontrola na iPhonie (działa z Windowsa).
- **React Native DevTools / Profiler** — przerenderowania, czas commitów.
- **Sentry Performance** — czas startu, czas ekranów, wolne klatki w produkcji (bez danych osobowych).
- Własne znaczniki czasu w kluczowych przepływach (start → pierwsza klatka, zapis serii) logowane w buildzie deweloperskim.
- Na Macu (gdy dostępny): Instruments (Time Profiler, Animation Hitches).
- **Test wydajności przed wydaniem:** skrypt Maestro przewijający bibliotekę i historię na danych testowych (500 treningów) + ręczny trening 30 serii; wynik w docs/16.

## 4. Lista kontrolna wydajności (każdy ekran)

- [ ] Pierwsza klatka z danymi lokalnymi, bez spinnera.
- [ ] Animacje i gesty na wątku UI (Reanimated/Skia), 120 Hz w Perf Monitor.
- [ ] Brak zbędnych przerenderowań przy interakcji (Profiler).
- [ ] Listy na FlashList, obrazy przez expo-image.
- [ ] Ciężkie obliczenia poza renderem.
- [ ] Brak blokującej pracy przy przejściu na ekran (odroczone do końca animacji).
