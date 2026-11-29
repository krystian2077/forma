---
description: Dodaj nowy moduł zgodnie z kontraktem modułów
argument-hint: [nazwa i opis modułu]
---
Dodajemy nowy moduł: $ARGUMENTS.

Zasady (docs/06 §1, docs/01): moduł jest domyślnie wyłączony, ma manifest (id, nazwa, opis, ikona, kolor, sekcja, zestawy, uprawnienia, powierzchnie, ekran ustawień), rejestruje się w registry.ts, renderuje się tylko przez sloty/ModuleGate, niczego nie pokazuje w trakcie treningu bez wyraźnego powodu, nie wyskakuje, a po wyłączeniu jego dane zostają.
1. Zaproponuj manifest, powierzchnie i ekran ModulSzczegoly z podglądem.
2. Sprawdź, czy nie dubluje istniejącego modułu lub ustawienia.
3. Po akceptacji: implementacja, testy, teksty i18n (pl, en), wpis w docs/06 i docs/02.
