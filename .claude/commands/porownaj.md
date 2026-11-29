---
description: Porównaj ekran z makietą i popraw różnice
argument-hint: [ID ekranu, np. Seria]
---
Porównaj ekran $ARGUMENTS z makietą.

1. Znajdź `makieta/ekrany/*/$ARGUMENTS.png` i `$ARGUMENTS.html`. Przeczytaj specyfikację w docs/04 i teksty w docs/20.
2. Znajdź implementację ekranu w `apps/mobile/app` i komponenty, których używa.
3. Jeśli w rozmowie jest zrzut z iPhone'a — porównaj go z PNG. Jeśli nie ma — porównaj kod z wartościami z HTML (odstępy, rozmiary fontów, wagi, kolory, radiusy, wysokości, kolejność elementów).
4. Wypisz tabelę różnic (element · makieta · implementacja) i popraw każdą, używając tokenów z packages/design.
5. Sprawdź też stany: pusty, z włączonymi wszystkimi modułami, jasny motyw, duża czcionka.
