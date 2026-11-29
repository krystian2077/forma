# 004 — Trwający trening

## Problem
Wpis serii ma być natychmiastowy, a zabicie apki w dowolnej chwili nie może niczego zgubić ani zostawić liczb w polach następnej serii.

## Warstwy
- `domain/setDraft`: co jest wpisywane. Teksty, nie liczby, bo „22,” jest poprawną chwilą pisania.
- `domain/setGrid`: wiersze jednego ćwiczenia. Liczone z zapisanych serii, planu i dodanych wierszy, więc nie ma osobnego stanu, który mógłby się rozjechać.
- `domain/overview`: ekran główny i wybór treningu.
- `application/WorkoutStore`: trwający trening w pamięci; ekran go subskrybuje.
- `SqliteWorkoutRepository`: baza.

## Zapis
| Co | Gdzie | Kiedy |
|---|---|---|
| seria, suma sesji, postęp | jedna transakcja | w chwili dotknięcia |
| wpisywane cyfry | `workout_progress`, tylko lokalnie | po klatce, raz na serię klawiszy |

Seria i postęp muszą być w jednej transakcji. Gdyby postęp był osobno, zabicie apki między nimi zostawiłoby „45 × 12” w polach następnej serii, a pola mają być puste.

## Miejsce serii
Klucz wiersza to `(rozgrzewka, position)`; rozgrzewkowe i robocze liczone osobno, więc dodanie rozgrzewki nie przepisuje istniejących rekordów. Nowa seria dostaje miejsce za ostatnią. „Cofnij” oddaje serię na jej miejsce, a gdy jest zajęte, na następne wolne: ta sama pozycja dwa razy liczyłaby się jako jedna seria.

## Wznowienie
Trwający trening to sesja `active` w bazie. Gdy dwa telefony zaczęły po jednym, wygrywa późniejszy. Postęp, którego nie da się odczytać, jest pomijany: zgubienie pół serii jest lepsze niż apka, która nie wstaje.

## Odrzucone
- **Zustand:** magazyn z `subscribe` i `useSyncExternalStore` robi to samo bez zależności, a ustawienia już tak działają.
- **Postęp w outboxie:** na drugim telefonie nie ma sensu, a generowałby ruch przy każdej cyfrze.
