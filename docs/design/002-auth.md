# 002 — Logowanie i konto

## Problem
Apple potwierdza tożsamość raz. API potrzebuje sesji, która przetrwa słaby zasięg, da się unieważnić i pozwoli usunąć konto razem z dostępem u Apple.

## Logowanie
1. Klient losuje `nonce`, do Apple podaje jego SHA-256 (hex), a serwerowi surową wartość.
2. Serwer sprawdza token tożsamości: RS256 wg JWKS, `iss`, `aud`, `exp`, `nonce`. Nonce jest jednorazowy (unikalny skrót w bazie do wygaśnięcia tokenu).
3. Kod autoryzacji (jednorazowy, 5 min) wymieniany jest na refresh token Apple, zapisywany zaszyfrowany (ADR 0031). `sub` z odpowiedzi musi być tym samym `sub`.
4. Serwer zakłada konto po `sub` i wydaje własne tokeny.

## Opcje rotacji refresh tokenu
| Opcja | Wada |
|---|---|
| jednorazowy, każda powtórka to kradzież | zgubiona odpowiedź wylogowuje użytkownika |
| okno łaski N sekund | w piwnicy bez zasięgu N nie wystarczy |
| **stary działa, dopóki następca nie został użyty** | wymaga pamiętania łańcucha |

Powtórka starego tokenu zastępuje jego nieużytego następcę nowym. Użycie tokenu, którego następca już był użyty, albo tokenu zastąpionego, unieważnia całe urządzenie. Klient musi odświeżać w jednym miejscu naraz.

Access JWT (15 min) zawiera identyfikator urządzenia sprawdzany w bazie przy każdym żądaniu: jedno zapytanie w zamian za natychmiastowe wylogowanie.

## Usunięcie konta
W jednej transakcji: token Apple trafia do kolejki, użytkownik i wszystkie dane znikają. Potem próba `revoke`; niepowodzenie ponawia `retry_apple_revocations` (cron). Kolejka nie zawiera nic poza zaszyfrowanym tokenem.

## Rozwój bez płatnego konta Apple
W ustawieniach dev dozwolone jest `aud = host.exp.Exponent` (Expo Go), bez wymiany kodu. Ustawienia produkcyjne nie mają tej ścieżki i nie startują bez sekretów.
