# 001 — Synchronizacja

## Problem
Telefon jest źródłem prawdy i działa bez sieci. Serwer przyjmuje zmiany z wielu urządzeń jednego użytkownika i oddaje je pozostałym. Żadna zmiana nie może zginąć ani trafić do kogoś innego.

## Wymagania
- Powtórzony push niczego nie zmienia (sieć gubi odpowiedzi).
- Pull nie pomija rekordów, także gdy w trakcie trwa push.
- Błędny rekord nie blokuje reszty paczki.
- Usunięcie dociera na każde urządzenie.
- Dane z Apple Zdrowie i zdjęcia nie mają dokąd trafić.

## Opcje kursora
| Opcja | Wada |
|---|---|
| `updated_at` | zegary urządzeń się różnią, pull pomija rekordy |
| globalna sekwencja PostgreSQL | numer nadawany przed commitem: 11 bywa widoczne przed 10, więc klient z kursorem 11 nigdy nie zobaczy 10 |
| **licznik na użytkownika pod blokadą** | pushe jednego użytkownika idą po kolei (1–2 urządzenia, akceptowalne) |

Pull czyta najpierw licznik (`high`) i bierze tylko `since < server_seq <= high`. Bez górnej granicy push zatwierdzony między zapytaniami do kolejnych tabel zrobiłby lukę.

## Reguły push
1. Najwyżej 200 zmian: `{table, id, op, updated_at, payload}`. Kolejność: rodzice przed dziećmi, w obrębie rekordu jak w outboxie.
2. `updated_at` z przyszłości jest przycinany do zegara serwera.
3. Nowszy albo równy wygrywa. Starszy → `rejected: stale`.
4. Identyczna treść z tym samym czasem → `accepted` bez nowego `server_seq`.
5. `delete` ustawia `deleted_at`; treść zostaje do wyczyszczenia po 30 dniach. Usunięcie nieznanego rekordu to no-op.
6. `upsert` po `delete` z nowszym czasem przywraca rekord („Cofnij”).
7. Kody odrzuceń: `stale`, `unknown_table`, `invalid_payload`, `missing_parent`, `invalid_id`.

## Klucze
- Klucz główny to `(user_id, id)` (ADR 0026). Każdy użytkownik ma własną przestrzeń UUID: nie da się nadpisać cudzego rekordu ani sprawdzić, czy istnieje.
- Klucze obce to `(user_id, parent_id)`, więc baza nie przyjmie dziecka pod cudzym rodzicem.
- Historia wskazuje plan miękko (`plan_day_id`, `plan_item_id`): czyszczenie planu nie może ruszyć treningów. Tak samo `exercise_id`, `program_id`, `records.set_id`, `badges.session_id`, `reminders.ref_id`.
- `profile.id = user_id`. Wiersze z kluczem naturalnym mają UUID v5 (przestrzeń = `user_id`): `settings:<key>`, `screen_layouts:<screen>`, `user_exercise_prefs:<exercise_id>`.
- Treści bazowe: UUID v5 w przestrzeni `8f0e3a52-6f0c-5d0a-9c58-5d6a3c1f7b21` z `exercise:<base_key>` i `program:<key>`.

## Kontrakt dla klienta (Sesja 3)
- Strona pull może mieć dziecko przed rodzicem: FK w SQLite odroczone albo wyłączone na czas pull.
- Pull oddaje też własne zmiany. Rekord mający wpis w outboxie nie jest nadpisywany starszą wersją.
- Usuwając rodzica, klient wysyła też usunięcia dzieci.
- Kursor to nieprzezroczysty napis: klient zapisuje go i odsyła bez zaglądania do środka. `null` oznacza, że serwer nie ma jeszcze danych.
- Wynik push wskazuje zmianę przez `index` w paczce, bo jeden rekord może wystąpić w niej kilka razy.
- `410 server_restored` (odtworzona kopia, nowe konto) → serwer wie **mniej** niż telefon: klient wkłada do outboxa wszystkie swoje rekordy, wysyła je, a potem pobiera od zera. **Niczego nie usuwa.**
- `410 cursor_expired` (telefon przegapił czyszczenie) → pull od zera; rekordy, których serwer nie zwrócił i których nie ma w outboxie, klient usuwa.
- `rejected: stale` → wpis znika z outboxa, nowsza wersja przyjdzie w pull. Pozostałe kody → wpis odkładany i raportowany, nie ponawiany w pętli.
- `version` nadaje serwer.

## Epoch
Sam numer nie wystarcza do wykrycia odtworzonej kopii: kopia ma `server_seq` 100, telefon kursor 120, a inne urządzenie zdążyło wysłać zmiany do 130. Dlatego kursor zawiera `epoch`, które `start_new_sync_epoch` zmienia po każdym odtworzeniu. Bez tego pełny pull usunąłby z telefonu treningi, których serwer nie pamięta.

## Próg czyszczenia
Kursor niesie też `floor`: ile było wyczyszczone, gdy czytanie się zaczęło. Bez niego pełny pull dłuższy niż jedna strona nigdy by się nie skończył: po pierwszej stronie kursor (500) jest mniejszy niż najwyższy wyczyszczony numer (np. 2900), więc serwer odpowiadałby `cursor_expired` w kółko. Urządzenie czytające od zera niczego nie traci, nie widząc usunięć sprzed startu.

## Ryzyka
- Last-write-wins gubi starszą z dwóch równoczesnych edycji jednego rekordu (ADR 0002).
- Urządzenie offline dłużej niż 30 dni robi pełny pull.

## Testy
Konflikt, równy czas, powtórka, przyszły zegar, usunięcie i przywrócenie, stronicowanie bez luk i powtórek, 410, izolacja, stała liczba zapytań, dwa połączenia naraz.
