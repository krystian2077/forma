# 003 — Dane w apce

Uzupełnia [001](001-sync.md) (serwer, kontrakt) i [002](002-auth.md) (tokeny) o stronę telefonu.

## Problem
Telefon jest źródłem prawdy. Zapis ma być natychmiastowy, przetrwać zabicie apki w dowolnym momencie i dotrzeć na serwer, gdy wróci sieć. Dane dwóch kont na jednym telefonie nie mogą się zmieszać.

## Baza
- **Jeden plik na konto**, `forma-<user_id>.db`. Wylogowanie niczego nie kasuje, ponowne logowanie wysyła zaległości. Izolacja wynika z budowy, więc tabele nie mają `user_id`.
- **Synchroniczny sterownik.** Transakcja w JS nie może się przepleść z innym zapisem. Koszt: długi pull blokowałby wątek, więc strona jest stosowana w kawałkach z oddaniem wątku, a kursor zapisywany po całej stronie. Przerwana strona przyjdzie drugi raz, a jej ponowne zastosowanie nic nie zmienia.
- Migracje idą przed pierwszą klatką, bo akcent i język są w bazie. Przed migracją istniejącej bazy powstaje kopia pliku.
- Klucze obce nie są egzekwowane przez SQLite: strona pull może mieć dziecko przed rodzicem. Pilnuje ich serwer.

## Zapis
`writeSynced` w jednej transakcji zapisuje wiersz i wpis w outboxie. `updated_at = max(zegar, poprzedni + 1)`: zegar cofnięty o godzinę nie może sprawić, że własna poprawka będzie „starsza”.

## Outbox
- Jeden wiersz na rekord. Edycja zastępuje wpis i nadaje mu **nowy numer**.
- Wysyłka w kolejności tabel (rodzic przed dzieckiem), potem numeru. Sama kolejność numerów nie wystarcza: suma treningu zmienia się po każdej serii, więc trening dostaje numer wyższy niż jego serie.
- Potwierdzenie usuwa wpis tylko wtedy, gdy numer jest ten sam. Edycja w trakcie wysyłki ma nowy numer i zostaje.
- `stale` usuwa wpis. Inne odrzucenia odkładają go (`parked`) i są raportowane; następna edycja rekordu zdejmuje odłożenie.

Gdy serwer nie rozumie całej paczki (400, 413, 422), jest ona połowiona, aż zostanie jedna zmiana. Tę odkładamy, reszta idzie dalej.

## Pull
| Rekord w outboxie | Wersja z serwera | Co robimy |
|---|---|---|
| nie ma | dowolna | przyjmujemy; serwer przyciął zegary, więc jego czas jest ostateczny |
| jest | ściśle nowsza | przyjmujemy i usuwamy wpis |
| jest | równa albo starsza | zostaje lokalna; push ją wygra (przy remisie wygrywa przychodząca) |

Zwykłe „pomiń, jeśli jest w outboxie” gubi dane: kursor idzie dalej, push wraca jako `stale`, a pominięta wersja nigdy już nie przyjdzie.

## Cykl
Jeden naraz: push do opróżnienia, potem pull do końca. Sygnał w trakcie cyklu powoduje jeden dodatkowy.
- `server_restored` → w jednej transakcji: wszystkie wiersze (także usunięte) do outboxa, kursor `null`. Reszta to zwykły cykl, więc przerwanie niczego nie psuje.
- `cursor_expired` → kursor `null`, tryb sprzątania, czysta lista widzianych. Po ostatniej stronie usuwane są wiersze niewidziane i nieobecne w outboxie. Tryb i lista są w bazie, więc przeżywają zabicie apki.
- Błąd sieci lub 5xx → ponowienie z rosnącym, losowym odstępem. 401 po nieudanym odświeżeniu → sync staje, apka działa dalej.

## Zdrowie i zdjęcia
Trzy niezależne bariery: typ `writeSynced` zna tylko tabele z API; `CHECK` w outboxie odrzuca nieznane tabele i `health_local`; serwer nie ma na to kolumn.

## Tokeny
Token wydajemy tylko na pytanie o konkretne konto: żądanie konta A po wylogowaniu nie może pójść z tokenem konta B.

Tokeny są w pęku kluczy (Keychain), który może przeżyć odinstalowanie apki. Dlatego sesja jest ważna tylko razem ze znacznikiem w plikach apki: po ponownej instalacji zaczynamy od Powitania. Odświeżanie idzie pojedynczo (002). Tokeny kasuje tylko odpowiedź 401 z odświeżania, nigdy błąd sieci.

## Odrzucone
- **Wspólna baza z `user_id`**: każde zapytanie musiałoby filtrować, a pomyłka ujawnia cudze dane.
- **Outbox jako dziennik zmian**: rośnie z każdą serią, a serwer i tak bierze ostatni zapis.
- **Asynchroniczny sterownik**: transakcje różnych zapisów mogą się przeplatać.

## Testy
Kontrakt repozytoriów na fałszywce i SQLite, przerwanie w każdym kroku cyklu, losowa symulacja dwóch urządzeń, scenariusz z żywym serwerem.
