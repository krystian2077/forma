---
description: Samoprzegląd kodu przed commitem wg zasad inżynierskich (docs/17)
---
Zrób przegląd zmian przed commitem.

1. `git diff` (i `git diff --staged`) — przejrzyj wszystkie zmiany.
2. Przejdź checklistę z docs/17 §12 punkt po punkcie dla każdej zmienionej części kodu: reguła zależności i granice, logika w domenie/aplikacji, nazwy ze słownika §3, małe funkcje, typy, obsługa błędów, testy (TDD dla domeny), dostępność i i18n, prywatność, zapachy kodu (Fowler).
3. Uruchom: typecheck, lint (z regułami granic), testy, test architektury.
4. Wypisz znalezione problemy w tabeli (plik · problem · zasada · poprawka) i popraw je. Rzeczy większe zapisz w docs/16 „Znane problemy”.
5. Jeśli zmiana zawiera decyzję techniczną — utwórz ADR w docs/adr/ (format MADR) i dopisz do spisu w docs/02.
6. Zaproponuj podział na commity (Conventional Commits) i opis PR.
