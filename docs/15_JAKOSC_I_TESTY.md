# 15 — Jakość i testy

## 1. Checklista „jak od Apple” (każdy ekran przed oznaczeniem jako gotowy)

### Wygląd
- [ ] Porównany z PNG makiety (zrzut z iPhone'a obok PNG): odstępy, rozmiary, kolory, fonty, zaokrąglenia, wyrównanie — różnice ≤ 2 pt.
- [ ] Tylko tokeny z `packages/design` (zero kolorów/odstępów na sztywno w ekranie).
- [ ] Zaokrąglenia ciągłe (`borderCurve: 'continuous'`).
- [ ] Ikony SF Symbols, spójna grubość.
- [ ] Liczby tabelaryczne, polskie formatowanie (22,5 kg, 6 840 kg, 3 × 12, 8–12).
- [ ] Teksty z i18n, neutralne płciowo, bez literówek, zgodne z `docs/20`.
- [ ] Działa ze wszystkimi 8 akcentami (w tym jasne z ciemnym tekstem na akcencie) i z tłem grafitowym.
- [ ] Brak ucinania tekstu przy długich nazwach (np. „Przyciąganie uchwytem V do klatki”) — elipsa albo zawijanie zgodne z projektem.

### Zachowanie
- [ ] Brak popupów, banerów, samouczków. Potwierdzenia tylko w arkuszach Formy.
- [ ] Stany: ładowanie (bez spinnerów dla danych lokalnych — natychmiast), pusty, błąd, offline.
- [ ] Gest wstecz od krawędzi działa; arkusze zamykają się gestem.
- [ ] Haptyka zgodna z docs/10 i z ustawieniami użytkownika.
- [ ] Animacje zgodne z docs/10; „Ogranicz ruch” → przenikanie.
- [ ] Brak przeskoków układu (layout shift) przy wczytywaniu i przy klawiaturze.
- [ ] 120 Hz bez spadków (sprawdzić Perf Monitor w buildzie deweloperskim) przy przewijaniu i animacjach.
- [ ] Działa offline; zmiany synchronizują się po powrocie sieci.
- [ ] Moduły: ekran wygląda poprawnie zarówno z wyłączonymi, jak i włączonymi wszystkimi modułami.

### Animacje i wydajność
- [ ] Wszystkie zmiany stanu animowane wg tabeli „Animacje w całej aplikacji” (docs/10); nic nie przeskakuje.
- [ ] Lista kontrolna wydajności z docs/18 §4 spełniona; budżety z docs/18 §1 zmierzone dla kluczowych ekranów.

### Dostępność
- [ ] VoiceOver: każdy element ma sensowną etykietę PL; kolejność czytania logiczna; wykresy mają opis.
- [ ] Dynamic Type do AX3: nic się nie nakłada; liczby w polach serii mieszczą się (limit skali).
- [ ] Cele dotyku ≥ 44 pt.
- [ ] Kontrast tekstu ≥ 4.5:1 (sprawdzić dla 8 akcentów).

## 2. Testy automatyczne

| Warstwa | Narzędzie | Co |
|---|---|---|
| Domena mobile | Jest | wpis serii (≥ 40), rekordy, porównania, „3 × 12”, odznaki, generator treningu, generator planu (wszystkie kombinacje + walidacja), reguły propozycji (symulacja 12 tyg.), bilans, parser planu (≥ 30), parser głosu (≥ 80), parser przepisu, talerze, formatowanie, wyszukiwarka |
| Dane mobile | Jest + expo-sqlite (lub better-sqlite3 w testach) | repozytoria, migracje, outbox (w tym: dane zdrowia nie trafiają do outbox) |
| Komponenty | @testing-library/react-native | klawiatura, SetGrid, ListRow z przełącznikiem, tryb edycji kart |
| E2E | Maestro (na iPhonie przez development build albo w chmurze) | pierwsze uruchomienie (3 ścieżki), pełny trening, poprawka treningu, dodanie ćwiczenia do planu, personalizacja kart |
| Backend | pytest | auth (JWKS mock), izolacja danych na każdym endpoincie, sync (konflikty, usuwanie, kursor), treści, usuwanie konta |
| Treści | Python + JSON Schema | schemat ćwiczeń i planów, reguły jakości planów |

CI: każdy push uruchamia lint, typecheck, test architektury (granice warstw), testy mobile z pokryciem, testy backend, walidację treści, skan sekretów. Cele pokrycia i zasady testów: docs/17 §8 (TDD dla domeny, fałszywki zamiast mocków, testy kontraktowe portów).

## 3. Scenariusze ręczne na iPhonie (przed każdym TestFlight)

1. Świeża instalacja → Kontynuuj z Apple → każda z 3 ścieżek onboardingu.
2. Trening poniedziałkowy z przykładowego planu (5 ćwiczeń × 3 serie) w trybie samolotowym → włącz sieć → dane na serwerze.
3. Trening czwartkowy z przysiadem bułgarskim (L/P) i rozgrzewką.
4. Zabicie apki w połowie serii → wznowienie.
5. Poprawka wagi w zakończonym treningu → rekordy i wykres się zmieniają.
6. Zmiana akcentu na Miętowy i tła na grafit → przegląd wszystkich zakładek.
7. Włączenie zestawu „Wszystko” → przegląd ekranu serii i podsumowania; „Przywróć prosty układ”.
8. VoiceOver: zapis jednej serii bez patrzenia.
9. Największa czcionka systemowa: ekran główny, seria, ustawienia.
10. Eksport CSV → otwarcie w Numbers/Excel (polskie znaki, separator `;`).
11. Usunięcie konta (na koncie testowym).

## 4. Wydajność (cele)
- Zimny start do interaktywnego ekranu głównego ≤ 1,0 s na iPhonie 16 Pro.
- Zapis serii (dotknięcie → ✓) ≤ 50 ms do rozpoczęcia animacji.
- Przewijanie biblioteki (300 ćwiczeń) i historii (500 treningów) bez gubienia klatek.
- Rozmiar apki: rozsądny (bez modelu mowy w paczce — model pobierany przy włączeniu modułu).
