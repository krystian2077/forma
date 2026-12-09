# 03 — Design system

Źródło prawdy dla wyglądu. Wartości pochodzą 1:1 z makiety (`makieta/ekrany/**.html`). **Jednostka: punkt (pt) = px w makiecie.** Ekran referencyjny: 402 × 874 pt (iPhone 16 Pro / 17 Pro). Na mniejszych ekranach (393 pt, 375 pt) układ ma się zwężać, nie skalować; na większych (440 pt) rozszerzać.

Wszystkie wartości z tego dokumentu trafiają do `packages/design/tokens.ts` i są używane przez hook `useTheme()`. Komponenty ekranów nie zawierają żadnych liczb kolorów ani magicznych odstępów spoza tokenów.

## 1. Charakter

- Ciemno, spokojnie, głęboko: czerń z delikatną poświatą koloru akcentu u góry ekranu.
- Karty jak lekko podświetlone tafle (subtelny gradient + cienka krawędź + jasna linia u góry).
- „Szkło” (Liquid Glass) dla elementów pływających: pasek zakładek, przyciski wstecz, pigułki na zdjęciach.
- Jeden kolor akcentu prowadzi wzrok. Reszta to skala szarości iOS.
- Duża, pewna typografia (Inter), cyfry tabelaryczne.
- Ruch krótki i sprężysty (docs/10).

## 2. Kolory

### 2.1 Akcent (wybierany przez użytkownika)

| Nazwa | Hex | Tekst na akcencie (`onAccent`) |
|---|---|---|
| Niebieski (domyślny) | `#3D7BFF` | `#FFFFFF` |
| Różowy | `#FF4F8B` | `#FFFFFF` |
| Fioletowy | `#9B7BFF` | `#FFFFFF` |
| Indygo | `#5E5CE6` | `#FFFFFF` |
| Miętowy | `#63E6E2` | `#0A0A0A` |
| Zielony | `#2FD8A0` | `#0A0A0A` |
| Pomarańczowy | `#FF9F0A` | `#0A0A0A` |
| Czerwony | `#FF453A` | `#FFFFFF` |

Pochodne akcentu (alfa jako sufiks hex, jak w makiecie):
- `accentTint` = akcent + `26` (15%) — tła ikon w kwadratach, tło chipów „w planie”, tło pigułek informacyjnych.
- `accentTintStrong` = akcent + `38` (22%) — dni planu w kartach gotowych planów.
- `accentGlow` = akcent + `29` (16%) — poświata u góry ekranu.
- `accentSoft` = akcent + `66` (40%) — mięśnie pomocnicze na mapie, starsze słupki wykresów, punkt przerwy.
- `accentMuted` = akcent + `55`/`88` — słupki historyczne.

Kontrast: każdy akcent musi mieć ≥ 4.5:1 dla tekstu 17 pt na tle `#000`/`#111113` i ≥ 3:1 dla elementów graficznych. Dla jasnego motywu przyciemniamy akcent (Miętowy, Zielony, Pomarańczowy) o ok. 25% jasności — wyliczyć i zapisać jako `accentOnLight`.

### 2.2 Tło i powierzchnie (ciemny motyw)

| Token | Czarne tło (domyślne) | Grafitowe tło |
|---|---|---|
| `bg` | `#000000` | `#111113` |
| `bgGlow` | `radial-gradient(120% 40% at 50% -8%, accentGlow 0%, transparent 70%)` | to samo |
| `card` (gradient) | `#161618 → #0F0F11` (pionowo, 180°) | `#1E1E21 → #18181B` |
| `cardBorder` | `rgba(255,255,255,0.07)` 0.5 pt | to samo |
| `cardHighlight` | wewnętrzna linia u góry `rgba(255,255,255,0.06)` 1 pt | to samo |
| `fill1` (pola, klawisze, segment tło) | `#1C1C1E` | `#26262A` |
| `fill2` (wyłączony przełącznik, puste paski) | `#2C2C2E` | `#323236` |
| `fill3` (wybrany segment, przyciski kółek) | `#3A3A3C` | `#3F3F44` |
| `separator` (linie między wierszami) | `#232326` 0.5 pt | `#2A2A2E` |
| `sheet` (arkusz od dołu) | `#111113` | `#1C1C1E` |
| `scrim` (przyciemnienie pod arkuszem) | `rgba(0,0,0,0.5)` | to samo |

W React Native gradient kart: `expo-linear-gradient` w komponencie `Card`. Krawędź 0.5 pt: `StyleSheet.hairlineWidth` na ekranach 3×.

### 2.3 Tekst

| Token | Wartość | Użycie |
|---|---|---|
| `text` | `#FFFFFF` | tytuły, wartości |
| `textSecondary` | `#8E8E93` | podtytuły, opisy, etykiety |
| `textTertiary` | `#707075` (R-205; makieta `#636366` miała 2,8:1 na kartach grafitu) | nagłówki sekcji (WIELKIE LITERY), stopki |
| `textQuaternary` | `#48484A` | chevrony, nieaktywne cyfry, placeholder |
| `textOnCardDim` | `#C7C7CC` | tekst chipów, ikony na szkle |
| `textBody2` | `#E5E5EA` | dłuższe teksty w notatkach/podpowiedziach |

### 2.4 Semantyczne

| Token | Hex | Użycie |
|---|---|---|
| `success` | `#30D158` | przyrost (+5 kg), znaczki „gotowe”, karta dodana |
| `warning` | `#FF9F0A` | za mało serii w Bilansie, niepewne rozpoznanie |
| `danger` | `#FF453A` | usuwanie, minus w trybie edycji |
| `record` | `#FF4F8B` | rekordy i odznaki (drugi akcent); gdy akcent = Różowy, rekordy używają `#FF9F0A` |
| `heart` | `#FF4D5E` | tętno |

### 2.5 Kolory ikon w ustawieniach (kwadraty 30 × 30, radius 8)

Wygląd `accent`, Moduły `#5E5CE6`, Wibracje `#FF6482`, Język `#22C3E6`, Start `accent`, Ekran nie gaśnie `#FFB340`, Rozgrzewka `#FF4D5E`, Superserie `#9B7BFF`, Jednostki `#2FD8A0`, Przerwa `#FF8A3D`, Podsumowanie `#2FD8A0`, Przypomnienia `#FF4F8B`, Zegarek `#3A3A3C`, Dostępność `#636366`, Konto `#3D7BFF`, Pomoc `#30C77B`. Ikona biała 17 pt, grubość 2.2.

### 2.6 Jasny motyw (opcja)

| Token | Wartość |
|---|---|
| `bg` | `#F2F2F7` |
| `card` | `#FFFFFF`, krawędź `rgba(0,0,0,0.06)`, cień `0 1 2 rgba(0,0,0,0.04)` |
| `fill1/2/3` | `#E5E5EA` / `#DCDCE1` / `#C7C7CC` (R-205: `#EDEDF0` miał 1,05:1 z tłem, pola znikały) |
| `separator` | `#E5E5EA` |
| `text` | `#000000`, `textSecondary` `#636366`, `textTertiary` `#7E7E83`, `textOnCardDim` `#3A3A3C` (R-205: `#8E8E93` miał 2,9:1) |
| pasek zakładek | `rgba(255,255,255,0.72)` + blur |
| Dynamic Island | zawsze czarna (systemowa) |

Referencja: `makieta/ekrany/12_*/MainJasny.png`.

## 3. Typografia

Krój: **Inter** (`@expo-google-fonts/inter`, wagi 400/500/600/700/800). Włączone cechy OpenType: `tnum` (cyfry tabelaryczne), `cv11`, `ss01` — w RN: `fontVariant: ['tabular-nums']` dla liczb. Wyrównanie liczb w tabelach serii: środek.

Letter-spacing w makiecie jest w `em`; w RN podawaj w pt: `letterSpacing = em × fontSize`.

| Styl | Rozmiar / waga | Tracking | Użycie |
|---|---|---|---|
| `largeTitle` | 34 / 700 | −0.03em (−1.02) | tytuł zakładki („Trening”, „Plan”, „Historia”), tytuł ekranu push |
| `title1` | 30 / 700 | −0.03em (−0.9) | nazwa ćwiczenia na ekranie serii, nazwa treningu na karcie Dziś, „Twój plan jest gotowy” |
| `title2` | 26–28 / 700 | −0.02em | duże liczby w kartach (61,4 kg), tytuły modali |
| `title3` | 22 / 700 | −0.02em | tytuł arkusza („Dodaj kartę”), liczby w kartach statystyk |
| `headline` | 18 / 700 | −0.02em | nagłówki sekcji („Ten tydzień”, „Plan”, „Składniki”) |
| `quote` | 20 / 600 | −0.02em | rozpoznane zdanie w cudzysłowie („sześćdziesiąt na dziesięć”, Glos) |
| `body` | 17 / 600 | 0 | tekst przycisków głównych |
| `bodyRow` | 16 / 500–600 | 0 | tytuły wierszy list |
| `subhead` | 15 / 400–500 | 0 | podtytuły ekranów (kolor `textSecondary`), opisy |
| `callout` | 14 / 500–600 | 0 | chipy, segmenty, tekst w notatkach |
| `footnote` | 13 / 400–600 | 0 | metadane wierszy („5 ćwiczeń · 15 serii”), nagłówki sekcji ustawień (600, `textTertiary`, WIELKIE LITERY) |
| `caption` | 12 / 500–700 | 0–0.06em | podpisy wykresów, etykiety kolumn tabeli serii (12/600, 0.06em, `textTertiary`), badge |
| `micro` | 11 / 600 | 0–0.08em | etykiety w pasku zakładek, „NOWE”, „NOWY REKORD” | 

**Minimum 11 pt. Nigdy mniej.** Dynamic Type: wszystkie style skalują się (`allowFontScaling`), z limitem 1.35× dla `largeTitle` i liczb w polach serii (żeby się mieściły). Przy największych rozmiarach układy dwukolumnowe przechodzą w jedną kolumnę.

Duże liczby specjalne: odliczanie przerwy 54/700 (ring 210), czas na zegarku 52, „+5 kg” 13/700 `success`.

## 4. Odstępy i siatka

Skala: 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 32, 34, 44.

| Element | Wartość |
|---|---|
| Margines boczny ekranu | 20 |
| Górny odstęp treści na ekranie zakładki (pod paskiem statusu) | 62 od góry ekranu (w RN: safe area top + 0; na iPhonie 16 Pro safe area = 62) |
| Górny odstęp na ekranie push (z przyciskiem wstecz) | 52 od góry (safe area top − 10) |
| Odstęp między kartami | 10–12 |
| Odstęp przed nagłówkiem sekcji | 18–22 |
| Nagłówek sekcji → treść | 8–10 |
| Padding karty | 14–16 (wiersze listy: 10–12 pionowo, 14–16 poziomo) |
| Wysokość wiersza listy z ikoną | ≥ 50 (ikona 30, padding 10) |
| Wiersz listy z miniaturą ćwiczenia | ikona 48, padding 9–10 |
| Siatka kart 2-kolumnowa | `gap 10–12` |
| Dół ekranu z paskiem zakładek | ostatnia treść kończy się ≥ 120 pt nad dołem ekranu (pasek + gradient) |
| Przycisk główny przyklejony na dole | `left/right 20`, `bottom 34` (nad wskaźnikiem home) |

## 5. Zaokrąglenia

| Element | Radius |
|---|---|
| Karta | 22 (małe karty statystyk 18–20, karty gotowych planów 22) |
| Karta hero (Dziś, poświata) | 24 |
| Przycisk główny / drugorzędny | 18 |
| Pole tekstowe, klawisz klawiatury, komórka serii, segment zewnętrzny | 14 |
| Segment wewnętrzny (wybrany) | 11 (mały segment: 12/9) |
| Chip / pigułka | 17 (wysokość 34) |
| Ikona w kwadracie 30 | 8; 36 → 11; 42–44 → 13–14; 56 → 16–18 |
| Miniatura ćwiczenia 48 | 14 |
| Przycisk koła (wstecz 44, akcja 40, mały 34) | połowa wysokości |
| Arkusz | 34 u góry (mały arkusz w treningu 30) |
| Pasek zakładek | 32, element aktywny 26 |
| Ramka telefonu w makiecie | 48 (tylko makieta) |

Używaj ciągłych krzywych iOS (`borderCurve: 'continuous'` w RN na iOS) — to ważne dla „wyglądu Apple”.

## 6. Efekty

### 6.1 Karta (`Card`)
```
background: linear-gradient(180deg, #161618 0%, #0F0F11 100%)
border: 0.5 rgba(255,255,255,0.07)
inner top highlight: 1 rgba(255,255,255,0.06)
radius: 22
```
Wybrana karta: obwódka 2 pt w kolorze akcentu (`box-shadow 0 0 0 2px accent`).

### 6.2 Szkło (`Glass`)
```
background: rgba(120,120,128,0.18)
border: 0.5 rgba(255,255,255,0.12)
inner top highlight: 1 rgba(255,255,255,0.12)
blur: 20 (expo-blur, tint "dark", intensity ~40) 
```
Na iOS 26+ rozważ natywne Liquid Glass przez `@expo/ui` / `expo-glass-effect` (sprawdzić dostępność), z tym stylem jako zapasem.

### 6.3 Pasek zakładek (`TabBar`)
```
pływający, wyśrodkowany, bottom 26
padding 6, gap 4, radius 32
background rgba(44,44,48,0.62) + blur 30 + saturate 180%
border 0.5 rgba(255,255,255,0.18)
shadow 0 12 40 rgba(0,0,0,0.55), inner top 1 rgba(255,255,255,0.14)
element: kolumna (ikona 22 + etykieta 11/600), padding 8×20, radius 26
aktywny: tło rgba(255,255,255,0.09), kolor akcent; nieaktywny #8E8E93
```
Pod paskiem: gradient 150 pt od przezroczystego do `bg` (85% przy 55%), żeby treść łagodnie znikała.

### 6.4 Przycisk główny (`PrimaryButton`)
```
height 56 (w arkuszu treningu 54), radius 18
background: accent + nakładka linear-gradient(180deg, rgba(255,255,255,0.20) 0%, transparent 55%)
shadow: 0 14 34 -12 accent (poświata w kolorze akcentu)
inner top highlight: 1 rgba(255,255,255,0.35)
tekst 17/600 onAccent; ikona 15 przed tekstem, odstęp 8
```
Naciśnięcie: skala 0.96–0.97, sprężyna (docs/10), haptyka lekka.

### 6.5 Przycisk drugorzędny
`height 56, radius 18, background fill1 (#1C1C1E), tekst 16/600 #FFF`. Wariant „szkło”: tło Glass, wysokość 34–46.

### 6.6 Przycisk tekstowy
Akcent, 15–16/600. Destrukcyjny: `danger` z ikoną kosza (`trash`), bo czerwony akcent ma ten sam kolor (D-22).

### 6.7 Poświata (glow)
Za ważnymi elementami (karta Dziś, karta suplementów, rekord): elipsa w kolorze akcentu, opacity 0.16–0.25, blur 50–60. W RN: Skia `BlurMask` albo obraz PNG z gradientem radialnym.

## 7. Komponenty

Każdy komponent ma swoją stronę w ekranie deweloperskim „Galeria komponentów” (`app/(dev)/gallery.tsx`), dostępnym tylko w buildzie deweloperskim.

| Komponent | Specyfikacja (makieta) |
|---|---|
| `ScreenTab` | tło `bg` + `bgGlow`, padding góra 62 / boki 20, pasek zakładek, gradient na dole |
| `ScreenPush` | jak wyżej, góra 52, `BackButton` po lewej |
| `BackButton` | koło 44 Glass, chevron 11×18, biały, grubość 2.4; etykieta dostępności „Wstecz: {poprzedni ekran}” |
| `LargeTitle` | 34/700, padding boczny 4 (względem marginesu 20), nad nim opcjonalny „eyebrow” 13/600 `textSecondary` (np. data) |
| `SectionHeader` | 18/700 + po prawej 13 `textSecondary` (np. „0 z 5”) |
| `SettingsSectionLabel` | 13/600 `textTertiary`, WIELKIE LITERY, padding boczny 16 |
| `ListGroup` | Card bez paddingu, wiersze oddzielone `separator` 0.5 pt |
| `ListRow` | ikona (30 kwadrat) · tytuł 16/500 · podtytuł 13 `textSecondary` · prawa strona: wartość 15 `textSecondary` + chevron 8×14 `#48484A` / `Toggle` / `Segmented` |
| `Toggle` | 51×31, radius 16, gałka 27 biała; włączony: akcent; wyłączony `fill2`. Preferuj natywny `Switch` z `@expo/ui` (SwiftUI) z kolorem akcentu |
| `Segmented` | tło `fill1` radius 14 padding 3; segment h 34, radius 11; wybrany `fill3` tekst biały; niewybrany `#8E8E93`; 14/600. Preferuj natywny `Picker` segmentowy z `@expo/ui` |
| `VoicePanel` | Glos: karta od dołu, radius `radius.keypadSheet` 30 u góry, padding 22/20/30, odstęp 14, poświata `effects.glow.soft`; „SŁUCHAM…” `captionCaps`, fala 15 słupków 5 pt co 4 pt (wysokość 50, kolor akcentu, krycie 0,55–1), zdanie `quote`, chipy wartości `fill1` radius `radius.valueChip` 12 z „×” między nimi, „Anuluj” + Primary 54 pt |
| `PhotoTile` | zdjęcie sylwetki 3:4 w siatce po 3, radius `radius.photo` 16, data w pigułce `sheet` u dołu; ostatni kafel „Dodaj” `fill1` z ikoną |
| `Chip` | h 34, padding 0 13, radius 17, 14/600; wybrany: akcent + nakładka gradientu; niewybrany: Glass |
| `DayChip` | flex, h 44 (z podpisem 56), radius 14; wybrany akcent, niewybrany `fill1` `#8E8E93` |
| `IconSquare` | 30/36/42/56 z radius 8/11/13/16, tło kolor lub `accentTint`, ikona SF Symbol |
| `ExerciseThumb` | 48×48, radius 14, tło gradient `#1A1A1D → #111113`, krawędź 0.5 `rgba(255,255,255,0.08)`, w środku mini sylwetka z podświetlonymi mięśniami (`BodyMap` w rozmiarze 40) |
| `BodyMap` | sylwetka przód + tył, mięśnie główne = akcent, pomocnicze = `accentSoft`, reszta `fill2`. Zrobić jako SVG z mapą regionów (mięśnie: chest, shoulders, biceps, triceps, forearms, abs, obliques, quads, adductors, abductors, glutes, hamstrings, calves, lats, traps, lowerBack). Narysować porządnie (to element premium) — makieta ma uproszczoną wersję |
| `SetGrid` | Card radius 24, padding 6×14; nagłówki kolumn 12/600 `textTertiary` tracking 0.06em; wiersz h 56, kolumny `44 1fr 1fr 44`, gap 10; komórka h 48 radius 14 `fill1`, tekst 21/600; aktywna: obwódka 2 akcent + kursor 2×24 akcent; pusta „–” `#48484A`; numer serii 17/600 `textSecondary` (aktywna biała 700); znacznik: koło 34 akcent z ✓ / puste koło 2 pt `#2C2C2E` |
| `Keypad` | arkusz na dole: tło `card`, radius 30 u góry, padding 10/16/28, gap 10; rząd skrótu „Jak seria 1: 45 × 12” (h 42, radius 14, `fill1`, 15/600); przycisk „Zapisz serię” (h 54); siatka 3×4, gap 8, klawisz h 44 radius 14 `fill1` 22/500; „,” i „⌫” bez tła |
| `ProgressSegments` | 5 (lub n) pasków h 4 radius 2, gap 5; zrobione akcent, bieżący akcent 45%, przyszłe `fill2` |
| `WorkoutTopBar` | przycisk zwiń (koło 40 Glass, chevron w dół) · środek: nazwa treningu 15/600 + czas 13 `textSecondary` · „Zakończ” (pigułka 40 Glass, akcent 15/600) |
| `StatTile` | Card radius 18–20, padding 12–14: etykieta 12–13 `textSecondary`, wartość 22–30/700 (jednostka 13–14 `textSecondary`) |
| `Ring` | pierścień postępu (Skia), grubość 9–12, tło `fill1`/`fill2`, łuk akcent z zaokrąglonym końcem |
| `MiniChart` | linia 2.5 akcent, wypełnienie akcent 13% pod linią, ostatni punkt kropka 3.5 |
| `BarChart` | słupki radius 6, bieżący akcent, poprzednie akcent 33–55% |
| `BalanceBar` | wiersz: nazwa 14 (66 szer.) · pasek h 10 radius 5 `fill1` z wypełnieniem · kreska 10 serii (1.5 pt, 25% bieli) · wartość 13/600; poniżej 10 → `warning`, 0 → „brak” `#3A3A3C` |
| `Note` (podpowiedź) | Card radius 18, padding 12×14, ikona ✦ w kwadracie 26 `accentTint`, tekst 13 `#E5E5EA` |
| `Sheet` | arkusz od dołu: radius 34 u góry, tło `sheet`, krawędź 0.5 `rgba(255,255,255,0.1)`, uchwyt 36×5 `#48484A`; scrim 50%; tytuł 22/700; zamknięcie gestem w dół i przyciskiem „×” (koło 32 `fill2`). Używaj natywnych arkuszy (`presentation: 'formSheet'` w Expo Router z detentami) |
| `EditableCard` (tryb edycji) | karta z czerwonym kółkiem „−” 26 w lewym górnym rogu (−8/−8), uchwyt ⠿ po prawej, segment Mała/Duża; karta stała: szare kółko z kłódką; drżenie ±1° (docs/10) |
| `EmptyState` | ikona w kwadracie 64 radius 20 `fill1`, tytuł 22/700, opis 15 `textSecondary` wyśrodkowany, przycisk główny; bez ilustracji-zabawek |
| `Toast`/baner | **nie istnieje**. Komunikaty o stanie (offline, synchronizacja) to małe pigułki w treści ekranu albo linijka w Koncie |

## 8. Ikony

SF Symbols przez `expo-symbols` (`SymbolView`), waga `semibold` dla ikon w kwadratach, `medium` w pasku zakładek. Propozycje:
Trening `dumbbell.fill`, Plan `list.bullet.rectangle`, Historia `chart.xyaxis.line`, Suplementy `pills.fill`, Ja `person.crop.circle`, wstecz `chevron.left`, zwiń `chevron.down`, dodaj `plus`, zamień `arrow.left.arrow.right`, uchwyt `line.3.horizontal` / `square.grid.3x3` (⠿ jak w makiecie: `ellipsis` pionowo — dobrać), rekord `trophy.fill`, maszyna `slider.horizontal.3`, przerwa `timer`, głos `mic.fill`, ekran nie gaśnie `iphone`, ogień/rozgrzewka `flame.fill`, waga `scalemass.fill`, serce `heart.fill`, zegarek `applewatch`, moduły `square.grid.2x2.fill`, wygląd `paintpalette.fill`/`circle.lefthalf.filled`, wibracje `waveform.path`, język `globe`, konto `icloud.fill`, pomoc `questionmark.circle.fill`, ✦ podpowiedź `sparkle`, kłódka `lock.fill`, kalendarz `calendar`, notatka `note.text`, udostępnij `square.and.arrow.up`.

## 9. Mapa mięśni (element premium)

> **Zmienione (R-138, ADR 0047):** kształty są policzone z modelu anatomicznego, nie rysowane. Obrys `fill1`, niećwiczone `fill3`, pomocnicze akcent z kryciem 0,5, główne akcent. Reszta tej sekcji opisuje pierwszą wersję.

Własna ilustracja SVG (przód i tył), proporcje jak w makiecie (szerokość 40/64/70/78/92). Czyste, geometryczne kształty mięśni, bez realistycznych detali. Kolory jak w `BodyMap`. Używana w: miniaturach ćwiczeń, karcie ćwiczenia (duża), Bilansie, mapie mięśni planu, kafelkach „Co dziś trenujesz?”, galerii kart. Przygotować w Sesji 4 (docs/13).

## 10. Dostępność (obowiązkowe)

- Cel dotyku ≥ 44 × 44 pt (klawisze klawiatury 44 wysokości — OK).
- VoiceOver: każdy element ma etykietę po polsku. Seria czytana jako „Seria 2, 50 kilogramów, 10 powtórzeń, zapisana”. Wykresy mają opis tekstowy („Hip thrust, wzrost o 10 kg w 8 tygodni”).
- Dynamic Type (patrz typografia), „Pogrubiony tekst”, „Zwiększ kontrast” (mocniejsze krawędzie kart: `rgba(255,255,255,0.18)`), „Ogranicz ruch” (docs/10).
- Kolor nigdy nie jest jedyną informacją (np. Bilans: kolor + słowo „brak”/liczba).

## 11. Głos i teksty

- Krótko, po ludzku, bez wykrzykników i bez żargonu. Do osoby w 2. osobie („Zacznij trening”, „Zapisz serię”).
- **Apka mówi o sobie w 1. osobie liczby pojedynczej** — „przypomnę”, „ułożę”, „usunę”, „Imię biorę z konta Apple”; nigdy „my” („usuniemy”, „nie dotykamy”). Zawsze „rekord”, nigdy „PR” (na odznace rekordu ciężaru stoi „kg”, jak „×” na rekordzie powtórzeń). Żadnych wykrzykników, także w powitaniu („Cześć.”). Ta sama zasada w angielskim (`I`, nigdy `we`). Zaproszenie „Zacznijmy” jest w porządku (apka i osoba razem), a „Napisz do nas” w Pomocy mówią ludzie stojący za Formą, nie apka. R-191.
- **Neutralnie płciowo** — apka jest dla każdego. Unikaj form „zrobiłaś/zrobiłeś”, „gotowa”. Używaj „Pierwszy trening za Tobą”, „Wybierz…”, czasowników w trybie rozkazującym albo bezosobowych.
- Liczby po polsku: przecinek dziesiętny (22,5 kg), spacja tysięcy (6 840 kg), znak × w „3 × 12”, półpauza w zakresach („8–12”).
- Daty: „poniedziałek, 30 listopada”, skróty dni „Pn Wt Śr Czw Pt Sb Nd”.
- Wszystkie teksty w `pl.json`; dokładne brzmienie z makiety jest w `docs/20_ZALACZNIK_TEKSTY_EKRANOW.md`.
