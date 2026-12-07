# 005 — Synchronizacja dwóch telefonów

Uzupełnia 001. Decyzja: ADR 0049. Powód: audyt z 2.12 (docs/23 §2.1).

## Problem
Jeden trening na dwóch telefonach jednej osoby. Reguła „nowszy wiersz wygrywa” działa na całych wierszach, a trzy rzeczy psuły zgodność:

| Objaw | Przyczyna |
|---|---|
| Trening zakończony na B wraca na A i na serwerze | każdy zapis serii na A zapisywał cały wiersz sesji z `status: 'active'` i świeżym `updated_at` |
| Sumy na A nie liczą serii z B | sumy liczone tylko po lokalnej edycji, pull ich nie ruszał |
| Seria odrzucona za brak rodzica leży na zawsze | zaparkowany wpis wracał tylko po ponownej edycji tego samego rekordu |

## Reguły
1. **Sumy są wyliczane, nie synchronizowane.** `total_volume_g` i `total_sets` liczy każdy telefon ze swoich serii (`sessionTotals`) i zapisuje przez `LocalDatabase.derive`: bez wpisu w outboxie i bez nowego `updated_at`. Po każdej stronie pull hak `onApplied` przelicza treningi, których dotknęły przyjęte sesje, ćwiczenia sesji i serie. Serwer trzyma sumy z ostatniej prawdziwej zmiany sesji i nie jest dla nich źródłem prawdy.
2. **Koniec treningu idzie tylko do przodu.** Pola `status`, `ended_at`, `duration_s`: z `active` do `finished`/`discarded`, nigdy z powrotem.
   - Serwer: nowszy wiersz „trwa” dla zakończonego treningu przechodzi, ale koniec zostaje. Starszy wiersz z końcem dla trwającego treningu nie jest `stale`: kończy trening (reszta pól bez zmian, nowy `server_seq`, więc dociera do innych).
   - Telefon: wiersz z serwera „trwa” dla treningu zakończonego tutaj dostaje lokalny koniec, a telefon wysyła go jeszcze raz (serwer mógł go nie znać).
   - Między dwoma końcami nadal wygrywa nowszy.
3. **Dziecko wraca, gdy dotrze rodzic.** Wpis zaparkowany z `missing_parent` wraca do kolejki, gdy rodzic został przyjęty w push albo przyszedł w pull. Najwyżej 5 razy (`sync_outbox.attempts`), potem zostaje zaparkowany. Usunięty rodzic liczy się na serwerze jako brak.
4. **Ekran.** Trening zakończony na drugim telefonie kończy się tu sam (`composition/followWorkouts.ts`), bez pytania. Zmiany odrzucone na stałe są liczone w Konto → „Kopia na koncie” (K5), bez alertu.

## Testy
- Serwer: `TestSessionEnd` (nowszy „trwa”, starszy koniec, koniec dociera do innych, koniec usuniętego, dwa końce), usunięty rodzic.
- Telefon: `platform/db/sessionEnd.test.ts`, `composition/twoPhones.test.ts` (scenariusze z audytu, ponowne próby, licznik), `composition/twoPhonesWild.test.ts` (40 losowych przebiegów: dwa telefony, przesunięte zegary, zgubione odpowiedzi; niezmienniki: zgodność telefonów i serwera, pusty outbox, zakończony trening nigdy nie wraca). Test łapie wyłączenie reguły końca.
- E2E na żywym serwerze: `e2e/workout.e2e.ts`: A trenuje offline, B kończy, A zapisuje serię; oba widzą koniec i te same sumy, a ekran treningu na A zamyka się sam.

## Czego nie rozwiązuje
- Dwie równoczesne edycje innych pól jednego wiersza: nadal wygrywa nowsza (ADR 0002).
- Symulacja ludzi (`apps/mobile/simulation`) dalej ma jeden telefon; dwa urządzenia sprawdza test losowy na prawdziwym magazynie syncu i fałszywym serwerze.
