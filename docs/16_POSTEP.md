# 16 — Dziennik postępu

Aktualizowany na końcu każdej sesji (komenda `/koniec-sesji`). Najnowszy wpis na górze.

## Stan ogólny

| Sesja | Zakres | Status |
|---|---|---|
| 0 | Dokumentacja i makieta (110 ekranów) | ✅ gotowe (29.11.2026) |
| 1 | Monorepo, design system, szkielet nawigacji | 🟡 kod gotowy; czeka: development build (konto Apple), reszta sprawdzenia na iPhonie |
| 2 | Backend | ⬜ |
| 3 | Dane w apce, logowanie, rejestry | ⬜ |
| 4 | Treści: ćwiczenia, mapa mięśni, plany | ⬜ |
| 5 | Trening (rdzeń) | ⬜ |
| 6 | Podsumowanie i Historia | ⬜ |
| 7 | Plan i biblioteka | ⬜ |
| 8 | Onboarding, Ustawienia, Moduły, Konto → TestFlight | ⬜ |
| 9 | Personalizacja i typy serii | ⬜ |
| 10 | Inteligencja | ⬜ |
| 11 | Suplementy, przepisy, ciało, udostępnianie | ⬜ |
| 12 | iOS natywnie | ⬜ |
| 13 | Wpis głosem | ⬜ |
| 14 | Apple Watch | ⬜ |
| 15 | Jakość premium | ⬜ |
| 16 | Panel w przeglądarce | ⬜ |
| 17 | App Store | ⬜ |

## Uwagi z testów (TestFlight)
_(wpisuj tutaj, z datą)_

## Znane problemy / dług techniczny
| Priorytet | Problem | Plan |
|---|---|---|
| średni | Na iPhonie niesprawdzone: zamykanie i pełna wysokość arkusza, „Ogranicz ruch”, VoiceOver, większy tekst, płynność animacji | Krystian: lista z wpisu Sesji 1 |
| wysoki | Brak konta Apple Developer, więc brak development buildu (konto Expo jest) | komendy w docs/00 §8 |
| niski | Kontrast poniżej 4,5:1. Biały na akcencie: niebieski 3,84, różowy 3,11, fioletowy 3,15, czerwony 3,41. Indygo jako tekst: 4,15 na czarnym, 3,73 na grafitowym. Jasny motyw: wszystkie poza indygo | kolory zostają (D-21); test w `packages/design` pilnuje listy, przegląd w Sesji 15 |
| niski | Jasny motyw: przycisk drugorzędny (`fill1`) prawie zlewa się z tłem (wartości z docs/03) | Sesja 15 |
| niski | Pasek z 4 zakładkami ma ok. 353 pt, więc na telefonie 375 pt zostaje 11 pt z każdej strony, a przy większym tekście może się nie zmieścić | przed Sesją 11 |
| średni | Rysunki Skia (pierścienie, wykres, pusta Historia) znikały po powrocie z tła; poprawka w `SkiaCanvas` czeka na potwierdzenie na iPhonie | Krystian: wyjść z apki na 10 s i wrócić |
| niski | Kolor ikon SF i poświaty przycisku zmienia się skokowo, nie przez 250 ms (docs/10 #11) | ocenić na iPhonie |
| niski | ESLint 9 (ADR 0017), `expo-updates` nieobecne (R-07) | przy najbliższej okazji |

---

## Wpisy

### 29.11.2026 — Sesja 1: monorepo, design system, szkielet nawigacji
**Zrobione:**
- Monorepo pnpm (Expo SDK 58.1, RN 0.88, TS strict+), ESLint, Prettier, husky, commitlint, gitleaks, GitHub Actions.
- Granice architektury: eslint-plugin-boundaries i dependency-cruiser; 11 reguł, każda z celowo zepsutym przykładem.
- `core/domain` metodą TDD (pokrycie 100%), format liczb i dat, haptyka jako port.
- `packages/design`: tokeny z docs/03 i docs/10 (pokrycie 100%). Inter z cechami makiety i krojem Display.
- Komponenty UI z docs/13 Sesja 1, galeria deweloperska, trzy zakładki z pustymi stanami.
- README (EN), 24 ADR-y, C4, CHANGELOG. 174 testy zielone.

**Sprawdzone, a czego nie:**
- Kroki CI uruchomione na czystym Linuksie w Dockerze. Gałąź z zepsutą granicą: czerwony lint i test architektury. Na GitHubie pierwsze przebiegi nie wystartowały (rozliczenia konta), późniejsze są zielone.
- Paczka produkcyjna nie zawiera galerii; sam test sprawdzony przez celowy przeciek.
- Paczka deweloperska dla Expo Go się buduje. Trzy zakładki działają w Expo Go na iPhonie i zostały zmierzone na zrzutach: poprawione górne marginesy (8 pt) i krawędź szkła. Po poprawkach Trening zgadza się z makietą do 1 pt (data, ikona), pasek zakładek jest o ok. 3 pt niższy. Sekcja Przyciski w 8 akcentach i 3 tłach obejrzana. Reszta galerii obejrzana: wykryte i poprawione nachodzenie natywnych kontrolek pod paskiem statusu (`ignoreSafeArea`) oraz odstęp strzałki w wierszu. 4. zakładka, kosz i odstęp strzałki potwierdzone. Przełączniki pod paskiem statusu i układ arkusza potwierdzone po poprawkach. Arkusz: `formSheet` wymaga dokładnie dwóch natywnych widoków (nagłówek z `collapsable={false}`, potem `ScrollView`). Krystian potwierdził ogólnie, że wszystko działa na iPhonie w Expo Go (bez listy punktów, więc dostępność i płynność zostają otwarte). Haptyka potwierdzona przez Krystiana, bez podwójnej wibracji.

**Decyzje:** docs/adr 0001–0024, docs/02 R-01…R-07.

**Znane różnice względem makiety (z wartości):**
- Natywny przełącznik i segment mają kształt i krój systemowy.
- Ikony to SF Symbols, nie szkice. Ikona w przycisku głównym ma zawsze 15 pt (makieta: 16 lub 18).
- Poświata za ikoną pustego stanu to gradient radialny zamiast rozmycia 60 pt.
- Rozmycie szkła jest przybliżone (`expo-blur` nie ma `saturate 180%`).
- Wybrany chip ma połysk do 55%, makieta do 60%.
- Przyciski mają jednopiętrowe „a”. W makiecie część `<button>` ma dwupiętrowe (przeglądarka zeruje tam cechy kroju).

**Do sprawdzenia na iPhonie (Expo Go, `pnpm dev:go`):**
- Apka startuje bez błędu; w terminalu jest `[perf] first screen ready after … ms`.
- Trzy zakładki: podświetlenie przesuwa się sprężyście, treść prześwituje pod szkłem.
- Przytrzymanie zakładki otwiera galerię. 8 akcentów i 3 tła przeliczają wszystko.
- Haptyka przycisków i zakładek; przełącznik nie wibruje podwójnie.
- Arkusz z galerii zamyka się gestem i przyciskiem.
- „Ogranicz ruch”, większy tekst i VoiceOver.
- Zrzuty galerii i trzech zakładek do porównania z makietą.

**Następnym razem:** poprawki po zrzutach, potem Sesja 2 (backend).

**Do zrozumienia (do obrony na rozmowie):**
- **Reguła zależności sprawdzana maszynowo.** Domena nie zna Reacta. Jedna z reguł miała błąd (zła grupa w regexie), a jej test przechodził, bo reguła łapała za dużo. Wyszło to dopiero na prawdziwym kodzie. Wniosek: test reguły musi mieć też przypadek dozwolony.
- **Waga w gramach.** 0,1 + 0,2 ≠ 0,3 w liczbach zmiennoprzecinkowych; całkowite gramy dają dokładne sumy. Alternatywa: typ decimal, którego SQLite nie ma.
- **Port `Haptics` nazwany po zdarzeniach** (`setSaved`, `record`), a nie po wibracjach. Wzór wibracji można zmienić bez dotykania ekranów.
- **`LocalDate` liczone w dniach UTC.** Zmiana czasu nie doda ani nie zgubi dnia. Alternatywa: `Date` z godziną, podatne na błędy o północy.
- **Test przez mutację.** Kontrola paczki przechodziła, ale czy potrafi zawieść? Celowy przeciek galerii to potwierdził.
- Pytanie: „Po co warstwy w tak małej apce?” → Domena testuje się w milisekundach bez telefonu, a to w niej są reguły, których nie wolno zepsuć. Ekrany statyczne mają tylko prezentację.
- Pytanie: „Jak wiesz, że granice działają?” → Każda reguła ma zepsuty przykład, a prawdziwy kod jest przypadkiem dozwolonym.
- Pytanie: „Dlaczego Expo, a nie SwiftUI?” → ADR 0001: Windows, TypeScript, build w chmurze; kosztem jest sprawdzanie wyglądu na urządzeniu.

### 29.11.2026 — Sesja 0: dokumentacja
- Przygotowana pełna dokumentacja (`docs/00–20`), makieta 110 ekranów (PNG + HTML + PDF), komendy Claude Code w `.claude/commands/`.
- Następny krok: Sesja 1 (prompt w `docs/14_PROMPTY_SESJI.md`). Przed nią: konto Apple Developer, konto Expo, Docker Desktop (docs/00).

<!-- Szablon wpisu:
### DD.MM.RRRR — Sesja N: tytuł
**Zrobione:**
- ...
**Decyzje (dopisane w docs/02):**
- ...
**Do sprawdzenia na iPhonie:**
- ...
**Następnym razem:**
- ...
**Znane problemy:**
- ...
**Do zrozumienia (do obrony na rozmowie):**
- Decyzja/technika — co, dlaczego, alternatywa
- Pytanie rekrutera: … → odpowiedź: …
-->
