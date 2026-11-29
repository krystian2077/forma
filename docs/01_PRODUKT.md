# 01 — Produkt: wizja, użytkownicy, priorytety

## Jednym zdaniem

Forma to dziennik treningów siłowych na iPhone'a i Apple Watch: **w trakcie treningu najszybszy i najprostszy możliwy zapis serii, a po treningu krótki, czytelny obraz progresu**. Wygląda i działa jak aplikacja od Apple. Jest darmowa.

## Dla kogo

### Pierwsza użytkowniczka

Wymagania powstały na podstawie rozmów z pierwszą użytkowniczką. Najważniejsze wnioski dla produktu:

- Trening ma kilka dni w tygodniu i stały plan; większość serii mieści się w zakresie powtórzeń (progresja podwójna).
- W trakcie treningu liczy się szybki zapis serii, po nim krótki obraz progresu: ciężar i powtórzenia na ćwiczeniu, tydzień do tygodnia, rekordy.
- **Żadnych banerów, reklam i sugestii, które trzeba przeklikać.**
- Przypomnienia tylko własne. Bez liczenia kalorii.
- Priorytety: **1. prostota, 2. szybkie wpisywanie, 3. historia i wykresy, 4. wygląd, 5. zegarek.**

Makieta i dane testowe używają **przykładowego planu 5-dniowego** (`makieta/ekrany/02_Plan`, docs/11 §3).

Wnioski dla modelu danych: to samo ćwiczenie występuje w kilku treningach i jego progres liczy się ze wszystkich; ćwiczenia L/P (przysiad bułgarski, kickback) zapisują serię osobno dla lewej i prawej strony; ciężar hantli to ciężar jednej hantli.

### Wszyscy pozostali

Apka nie jest szyta pod jedną osobę. Plan i ustawienia to zwykłe dane na koncie. Każdy może:
- zacząć od zera (od razu trening, gotowy plan albo własny plan),
- trenować w domu, z hantlami albo bez sprzętu,
- ustawić apkę pod siebie (moduły, karty, kolor, motyw, język).

## Zasady produktu

1. **Nic nie wyskakuje.** Zakaz popupów, banerów, dymków, samouczków-nakładek, próśb o ocenę, marketingowych powiadomień. Prośby o zgodę systemową (zdrowie, powiadomienia, mikrofon) pojawiają się tylko w chwili, gdy użytkownik sam włącza funkcję, która ich wymaga.
2. **Prosto domyślnie, rozbudowa na życzenie.** Po instalacji apka jest minimalna. Każdy dodatek włącza się w Modułach albo Ustawieniach. Wyłączony = niewidoczny.
3. **W trakcie treningu tylko to, co potrzebne:** nazwa ćwiczenia, serie, duże pola, klawiatura, „Zapisz serię”. Żadnych podpowiedzi typu „zwiększ ciężar” na ekranie serii (chyba że użytkownik sam włączy odpowiedni moduł).
4. **Puste pola.** Stare dane nie wypełniają nowego treningu. Szybkie skróty („Jak seria 1”) są opcjonalne.
5. **Apka proponuje, człowiek decyduje.** Każda propozycja ma dwa przyciski (przyjmij / później) i da się ją cofnąć.
6. **Dane są bezpieczne.** Zapis lokalny natychmiast, synchronizacja w tle, eksport CSV, usunięcie konta w apce.
7. **Jakość Apple.** Natywne zachowania iOS: gesty wstecz od krawędzi, arkusze od dołu, haptyka, Dynamic Type, VoiceOver, płynność 120 Hz. Spójne odstępy i zaokrąglenia. Żadnych niedokończonych stanów.
8. **Darmowa.** Bez reklam, premium, limitów. Bez śledzenia marketingowego.

## Priorytety funkcji (kolejność budowy)

1. Rdzeń: plan → trening → podsumowanie → historia (Etap 1, TestFlight dla testerów).
2. Pierwsze uruchomienie i konto dla każdego, gotowe plany, biblioteka ćwiczeń.
3. Personalizacja (moduły, karty, wygląd), inteligentne podpowiedzi.
4. Suplementy, przepisy, waga i pomiary.
5. Poza apką: widżety, Live Activity, Przycisk czynności, wpis głosem.
6. Apple Watch i Apple Zdrowie.
7. Jasny motyw, angielski, panel w przeglądarce, udostępnianie planu.

## Czego NIE robimy (świadomie)

- Liczenia kalorii i makro w diecie (makro tylko informacyjnie w przepisach).
- Społeczności, feedu, obserwowania innych, rankingów.
- Filmów z techniką (na start opis + mapa mięśni + ewentualnie zdjęcie).
- Wersji na Androida (na razie; Expo zostawia tę furtkę).
- Konfetti i krzykliwych animacji. Efekt „wow” ma pochodzić z jakości, nie z fajerwerków.
- Treningów prowadzonych głosem trenera, subskrypcji, reklam.

## Miary sukcesu

- Pierwsza osoba używa Formy na każdym treningu przez miesiąc.
- Zapis serii takiej jak poprzednia: 1 dotknięcie („Jak seria 1”). Nowej serii: tylko cyfry na klawiaturze i „Zapisz serię” — kursor sam przechodzi z kg do powtórzeń, nie trzeba stukać w pola.
- Start treningu z ekranu głównego: 1 dotknięcie.
- Zero awarii utraty danych.
- Każdy ekran przechodzi checklistę jakości z `docs/15_JAKOSC_I_TESTY.md`.
