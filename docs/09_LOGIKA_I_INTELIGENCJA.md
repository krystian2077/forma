# 09 — Logika i inteligencja

Cała logika w `apps/mobile/src/domain/` jako czyste funkcje TypeScript (bez React, bez bazy). Każda funkcja ma testy jednostkowe z przykładami z tego dokumentu. Zasada: **reguły, nie czarna skrzynka** — każdy wynik da się wyjaśnić jednym zdaniem.

## §1. Wpis serii (ekran Seria)

### Stan
```ts
type ActiveField = 'kg' | 'reps' | 'time' | 'distance' | 'leftKg' | 'leftReps' | 'rightKg' | 'rightReps';
interface SetDraft { kg: string; reps: string; ... }   // tekst bufora, nie liczby
```
- Nowa seria: `draft` pusty, aktywne pole = pierwsze pole typu serii (`weight_reps` → kg; `reps_only` → reps; `time` → czas uruchamiany przyciskiem; `bodyweight` → reps, a przy trybie „+ obciążenie”/„z gumą” → kg dodatkowe/odciążenie, potem reps).
- **Pierwsza cyfra w polu zastępuje jego zawartość** (jeśli pole było wypełnione skrótem „Jak seria”). Kolejne doklejają.
- „,”: dozwolony raz w polu kg; max 2 miejsca po przecinku. W polu reps przecinek ignorowany (haptyka „błąd” słaba).
- ⌫: usuwa ostatni znak; przytrzymanie czyści pole.
- Implementacja: `features/workout/domain` (design/004).
- Limity: kg 0–999,99 (wewnętrznie gramy, `Weight`); reps 1–999; po przekroczeniu klawisz nie działa (haptyka „błąd”).
- Przycisk główny: `kg puste` → nieaktywny „Zapisz serię”; `kg ok, reps puste` → „Dalej: powtórzenia” (aktywne = reps); `oba ok` → „Zapisz serię”. Dla L/P: kolejność L kg → L reps → P kg → P reps, przycisk pokazuje „Dalej: prawa strona” po lewej.
- Zapis: walidacja → transakcja SQLite (`sets` + suma sesji) → haptyka `setSaved` → animacja ✓ → wykrycie rekordu (§2; jeśli nowy rekord: subtelny błysk wiersza + haptyka `record`, najwyżej raz na trening) → [timer] start przerwy → następna seria aktywna. Ostatnia seria z planu → po 600 ms przejście do następnego ćwiczenia (chyba że użytkownik dotknie „+ Seria”).
- Edycja zapisanej serii: dotknięcie wiersza → wartości w polach, przycisk „Zapisz zmiany”; „…” → „Usuń serię” (bez potwierdzenia, ale z linijką „Cofnij” przez 5 s w miejscu wiersza).
- Rozgrzewka: „+ Rozgrzewka” wstawia wiersz „R” przed pierwszą serią roboczą. Nie liczy się do rekordów, objętości, „3 × 12”, bilansu.
- „Jak seria N” (moduł quickRepeat): wartości bezpośrednio poprzedniej serii roboczej w tej sesji. Seria 1: „Jak ostatnio” = pierwsza seria robocza tego ćwiczenia z ostatniej sesji (ustawienie „Pierwsza seria”, domyślnie włączone). Przy powrocie po przerwie (§6.5) „Jak ostatnio” pokazuje ciężar × współczynnik, zaokrąglony do kroku sprzętu (§4).
- Pominięcie ćwiczenia: `session_exercises.skipped = true`, przejście dalej; w podsumowaniu „pominięte”.

### Typy serii
| Typ | Pola | Objętość | Rekord |
|---|---|---|---|
| weight_reps | kg, reps | kg × reps | max kg, powtórzenia przy kg, e1RM |
| reps_only | reps | 0 | max reps w serii |
| bodyweight | tryb (masa ciała / +kg / guma −kg), reps | +kg × reps | max reps (masa ciała); max +kg; dla gumy: najmniejsze odciążenie przy reps ≥ min |
| time | czas (s) | 0 | najdłuższy czas |
| cardio | czas, dystans, nachylenie, poziom (pola włączane) | 0 | najdłuższy dystans / najszybsze tempo |

Domyślny typ bierze się z ćwiczenia (`default_set_type`), można zmienić w planie i w „…” na ekranie serii.

## §2. Rekordy

Liczone dla serii roboczych (nie rozgrzewka), osobno per ćwiczenie (ze **wszystkich** treningów, w których występuje).
- **Rekord ciężaru:** największe `weight_g` z reps ≥ 1. Przy remisie wcześniejszy zostaje.
- **Rekord powtórzeń:** dla danego ciężaru największe reps (pokazywany w Rekordach z przełącznikiem „Powtórzenia”: „45 kg × 12”).
- **Szacowany maks (e1RM):** Epley `kg × (1 + reps/30)` dla reps ≤ 12 (powyżej 12 nie liczymy — za mało dokładne); opcja Brzycki `kg × 36 / (37 − reps)`. Zaokrąglenie do 0,5 kg.
- **L/P:** rekordy per strona i rekord „słabszej strony” (min z L i P w tej samej serii).
- Wykrywanie na żywo: przy zapisie serii porównaj z cache `records` — jeśli lepsza, oznacz serię jako rekordową (do podsumowania). Zapis do `records` po zakończeniu sesji (i przy poprawce treningu — pełne przeliczenie dotkniętych ćwiczeń).

## §3. Podsumowanie — tydzień do tygodnia

- Porównanie z **ostatnią zakończoną sesją tego samego `plan_day`** (nie koniecznie sprzed 7 dni). Jeśli brak — porównanie z ostatnim wykonaniem każdego ćwiczenia.
- Dla każdego ćwiczenia: najlepsza seria robocza dzisiaj vs. wtedy, porządek: najpierw kg, przy równym kg — reps.
  - więcej kg → `↑ +2,5 kg`; równo kg, więcej reps → `↑ +1 powt.`; mniej → `↓ −1 powt.` (szary, nie czerwony — bez oceniania); równo → `=`.
  - Dodatkowo suma powtórzeń ze wszystkich serii („+3 powt. łącznie”), gdy najlepsza seria równa.
- Kafelki: czas (ended − started), objętość (§ docs/07), serie robocze.

## §4. Informacja „3 × 12” (progresja podwójna)

- Warunek: wszystkie serie robocze ćwiczenia w sesji mają ten sam ciężar i reps ≥ `reps_max` z planu (np. 12 przy 8–12), a liczba serii ≥ `sets` z planu.
- Komunikat w podsumowaniu (ustawienie, domyślnie włączone): „Lat pulldown: 3 × 12 we wszystkich seriach — następnym razem możesz podnieść ciężar.”
- Krok zwiększenia (domyślny, do zmiany w ustawieniach modułu smartPlan): sztanga +2,5 kg; maszyna/wyciąg +2,5 kg (albo +1 stopień); hantle +1–2 kg (do najbliższej dostępnej pary: 1 kg do 10 kg, potem 2 kg); kettle +4 kg; w dół krok od lżejszego ciężaru (R-176, `core/domain/weightStep.ts`); masa ciała: +2,5 kg obciążenia albo +2 reps.
- Na ekranie serii **nic się nie pokazuje** (zasada produktu), chyba że moduł smartPlan i ustawienie „cel na następny trening” są włączone.

## §5. Generator treningu „na teraz” (OnbSzybki)

Wejście: partia (Całe ciało / Pośladki i nogi / Góra / Plecy / Klatka i barki / Ręce i brzuch), miejsce (siłownia / dom z hantlami / bez sprzętu), czas (30/45/60/bez limitu).
1. Liczba ćwiczeń: 30 min → 4, 45 → 5, 60 → 6, bez limitu → 6.
2. Pula ćwiczeń: dopasowane sprzętem do miejsca, `primary_muscles` w docelowych partiach, poziom ≤ intermediate, popularność wysoka (pole `popularity` w treści).
3. Kolejność: 1–2 wielostawowe na początek (największe partie), potem izolowane; nie więcej niż 2 ćwiczenia na tę samą partię główną z rzędu.
4. Serie: 3 × 8–12 (izolowane 3 × 10–15; deska/time 3 × 0:30–1:00).
5. Pokrycie: dla „Całe ciało” wymagane: nogi (quads/glutes), push (klatka/barki), pull (plecy). Dla „Pośladki i nogi”: hip thrust/glute bridge, przysiad lub wykrok, hip hinge (RDL), izolacja (odwodzenie, uginanie nóg).
6. Zamiana (⇄): następny kandydat z puli dla tej samej partii głównej, z pominięciem już użytych; cyklicznie.
7. Wynik deterministyczny dla tych samych danych wejściowych + ziarna (żeby ⇄ dało przewidywalną kolejność).

## §6. Plan: generator, inteligentny plan, podpowiedzi

### 6.1 Generator planu (PlanDlaMnie, dopasowanie gotowego planu)
Wejście: dni (2–6), czas (45/60/90), cel (siła/sylwetka/sprawność), priorytet (partie), Moja siłownia (dostępny sprzęt), ograniczenia (np. kolana → bez przysiadów głębokich, wykroków, skoków; plecy → bez martwego ciągu ze sztangą; barki → bez wyciskania nad głowę ze sztangą).
1. Podział: 2 dni → Full Body ×2; 3 → Full Body A/B/A (początkujący) albo PPL (średni+); 4 → Góra/Dół ×2; 5 → Góra/Dół + PPL albo (przy priorytecie pośladków) Góra/Nogi/Góra/Pośladki/Pośladki (jak przykładowy plan); 6 → PPL ×2.
2. Sloty w dniu (wzorce ruchu): np. Góra = pionowe przyciąganie, poziome przyciąganie, poziome wypychanie, pionowe wypychanie, biceps/triceps; Dół = przysiad/prasa, zawias biodrowy, izolacja czworogłowych, izolacja dwugłowych, pośladki/łydki.
3. Dobór ćwiczenia do slotu: z bazy wg sprzętu, ograniczeń, poziomu, popularności; unikaj powtórek w tym samym dniu; ten sam slot w dniu A/B dostaje różne warianty.
4. Liczba ćwiczeń: czas 45 → 4, 60 → 5, 90 → 6.
5. Objętość: sylwetka 3 serie × 8–12 (izolacja 10–15); siła: wielostawowe 3–5 × 3–6, akcesoria 3 × 8–12; sprawność 2–3 × 10–15.
6. Priorytet partii: +1 ćwiczenie albo +1 seria na ćwiczenie tej partii w tygodniu (cel ~14–16 serii/tydz.), kosztem partii nie-priorytetowych (ale nie poniżej 10).
7. **Walidacja (te same reguły co gotowe plany, docs/11):** każda duża partia ≥ 2×/tydz.; sylwetka ≥ 10 serii/partię/tydz.; 3–6 ćwiczeń/dzień; równowaga push/pull (stosunek 0,8–1,25); tylko dostępny sprzęt. Jeśli reguła nie przechodzi → korekta automatyczna (dodaj serię / zamień ćwiczenie) i ponowna walidacja.
8. „Dlaczego” (✦): szablon zdań z liczb, np. „4 dni, każda partia 2× w tygodniu. Pośladki 16 serii tygodniowo, bo to Twój priorytet.” Opcjonalnie wygładzenie przez Apple Intelligence na urządzeniu.

### 6.2 Progresja (smartPlan)
- Po sesji: dla ćwiczeń spełniających §4 utwórz propozycję `progression` („Lat pulldown: czas na 50 kg”, opis z liczbami). Jeśli użytkownik ma włączony „cel na następny trening”, zamiast propozycji ustawiamy cel automatycznie (z „Cofnij”).

### 6.3 Zastój
- Ćwiczenie robione ≥ 1×/tydz., przez ostatnie 3 tygodnie (≥ 3 sesje) bez poprawy e1RM ani sumy powtórzeń przy tym samym ciężarze → propozycja `plateau`: zamiana na wariant (z `substitutes`) albo zmiana zakresu (np. 6–8 przez 3 tygodnie).

### 6.4 Lżejszy tydzień (deload)
- Warunek: ≥ 4 tygodnie treningów i (≥ 3 ćwiczenia w zastoju albo spadek sumy powtórzeń o > 10% w 2 kolejnych tygodniach). Propozycja `deload`: „Tydzień z połową serii i tym samym ciężarem” — przyjęcie ustawia flagę na najbliższy tydzień (plan_items × 0,5 serii, zaokrąglone w górę, min 1).
- Doprecyzowanie (R-184, R-185): „zastój” = średni szacowany maks z ostatnich 2 tygodni < 97,5% średniej z 2 wcześniejszych, w ≥ 3 ćwiczeniach i ≥ połowie porównywalnych; spadek powtórzeń liczony tylko przy tym samym ciężarze. „Flaga” to ostatnia przyjęta odpowiedź `deload`: tydzień od następnego poniedziałku, propozycje w nim milczą, kolejny lżejszy tydzień najwcześniej 28 dni po nim.

### 6.5 Powrót po przerwie (podpowiedź, ustawienie domyślnie włączone)
- Warunek: ostatnia sesja ≥ 14 dni temu. Współczynnik: 14–27 dni → 0,85; 28–55 → 0,75; ≥ 56 → 0,65.
- Wyświetlanie: linijka w karcie Dziś („Powrót po przerwie: dziś ciężary o 15% lżej · Zmień”). „Zmień” → arkusz: 10% / 15% / 20% / Bez zmian. Współczynnik działa na: „Jak ostatnio”, kartę „Następny trening”, cele (jeśli włączone). Pola serii dalej puste. Zapis w `sessions.recovery_adjustment`. Działa przez 1 sesję każdego dnia planu (czyli pierwszy tydzień po powrocie).

### 6.6 Opuszczony dzień (podpowiedź, domyślnie włączona)
- Warunek: wczoraj albo przedwczoraj był dzień planu bez sesji, a dziś jest dzień planu albo dzień wolny w tym tygodniu. Pokazujemy linijkę na karcie tygodnia: „W poniedziałek nie było Góry. Zrobić ją dziś, a resztę przesunąć o dzień?” [Przesuń] [Zostaw].
- „Przesuń”: tylko w bieżącym tygodniu, dni przesunięte o 1 (bez zapisu w planie na stałe), dzień przypadający na niedzielę/po końcu tygodnia przepada z informacją w tej samej linijce. „Zostaw”: linijka znika do następnego takiego zdarzenia.
- Nigdy więcej niż jedna taka linijka naraz. Nigdy powiadomienie.

### 6.7 Przegląd bloku (smartPlan)
- Co 6 tygodni (lub koniec planu z długością): propozycja `review` z liczbami: serie/partię, partie poniżej 10, ćwiczenia z największym postępem, propozycja (np. „Dodać 2 serie barków w Górze B?”).

### 6.8 Zajęta maszyna
- Zamiana w trakcie (ZamienCwiczenie) „Tylko dziś” → `session_exercises.swapped_from_id`. Jeśli ta sama zamiana zdarzy się 3 razy w 4 tygodniach → propozycja `swap` „Zamienić na stałe?”.

## §7. Bilans, mapa, gotowość

- **Serie tygodniowo na partię:** każda seria robocza liczy się 1,0 dla każdego mięśnia głównego i 0,5 dla pomocniczego; agregacja do 7 partii UI (Plecy = lats+upper_back+traps+lower_back(0,5); Barki = shoulders_*; Klatka; Ramiona = biceps+triceps+forearms; Brzuch = abs+obliques; Pośladki = glutes+abductors; Nogi = quads+hamstrings+adductors+calves). Wynik zaokrąglony do całości.
- **Bilans planu** (z planu, nie z historii): to samo, liczone z `plan_items` × liczba dni tygodnia.
- Progi: < 10 → `warning` („za mało dla wzrostu mięśni”), 10–20 → akcent, > 20 → akcent + adnotacja „dużo” (bez ostrzeżenia), 0 → „brak”.
- **Spostrzeżenia** (Bilans, ✦): maks. 3 zdania z szablonów, wybierane wg ważności: partia priorytetowa < 10; różnica push/pull > 25%; partia 0 serii; największy wzrost tydzień do tygodnia.
- **Gotowe do treningu:** mięsień „gotowy”, jeśli ostatnia seria z nim jako głównym była ≥ 48 h temu (≥ 72 h dla nóg przy > 12 seriach). Mapa: gotowe = akcent, w regeneracji = `accentSoft`.
- **Czas treningu (szacunek):** Σ serie × (40 s pracy + przerwa) + 5 min; przerwa = `rest_s` albo domyślna (6:00). Wyświetlane jako „~50 min”, zaokrąglone do 5.

## §8. Wpis głosem (moduł voice)

### Silnik (spike w Etapie 2)
Kandydaci w kolejności: (1) `SFSpeechRecognizer` z `pl-PL` i `requiresOnDeviceRecognition = true` (przez `expo-speech-recognition`) — jeśli rozpoznawanie na urządzeniu jest dostępne dla polskiego na iOS 26/27; (2) Whisper na urządzeniu (`whisper.rn` z modelem `small`/`base` pobieranym przy włączeniu modułu, albo WhisperKit przez `whisper-kit-expo`); (3) DictationTranscriber, jeśli dostępny po polsku.
Kryteria wyboru: zestaw 60 nagranych fraz (różne głosy, hałas siłowni) — poprawność liczb ≥ 95%, opóźnienie od końca mowy ≤ 1,5 s na iPhonie 16 Pro, działa bez internetu. Wyniki spike'u zapisz w docs/02.

**Stan (9.12.2026, R-195, ADR 0054):** wybrany (1) jako decyzja robocza. Zdania testowe są w `content/voice-test/phrases.json` (60, z oczekiwanym wynikiem); test parsera przechodzi przez wszystkie, a ekran w galerii deweloperskiej („Głos: trafność”) pozwala przeczytać je na iPhonie i liczy trafność oraz medianę opóźnienia. Pomiar na iPhonie czeka na build.

### Parser (`features/voice/domain/parseSetUtterance.ts`, liczebniki: `polishNumbers.ts`, dopasowanie do serii: `fitSet.ts`)
Wdrożone reguły (R-197): cyfry z rozpoznawania („60 na 10”, „62,5”, „60x10”) traktowane jak słowa; „półtora”, „i ćwierć”; „razy” przed liczbą łączy (50 razy 10), po liczbie znaczy powtórzenia; więcej niż dwie liczby, polecenie z liczbami albo „lewa i prawa” → niezrozumiane. Sama liczba bez jednostki: powtórzenia, gdy seria nie ma ciężaru; inaczej niezrozumiana.

- Normalizacja: małe litery, bez interpunkcji, „kilo/kilogramów/kg” → `kg`, „razy/powtórzeń/powtórzenia” → `reps`.
- Liczby słownie PL → cyfry: zero–dziewiętnaście, dziesiątki (dwadzieścia… dziewięćdziesiąt), setki (sto… dziewięćset), „i pół” → ,5, „przecinek pięć/pięćdziesiąt” → ,5/,50, „dwa i pół” → 2,5, „dwadzieścia dwa i pół” → 22,5. Odmiany: „dwie”, „dwóch”, „pięciu”, „dziesięciu”.
- Wzorce (pierwszy pasujący):
  - `<kg> na <reps>` („sześćdziesiąt na dziesięć” → 60 × 10)
  - `<kg> kg <reps> reps` / `<reps> reps <kg> kg`
  - `<kg> razy <reps>`
  - `<reps> powtórzeń` (gdy ćwiczenie bez ciężaru)
  - modyfikatory: „lewa”/„prawa” (strona), „rozgrzewka” (is_warmup), „tak samo”/„jak poprzednio” (= skrót Jak seria), „pomiń” (pomiń ćwiczenie — z potwierdzeniem).
- Wynik: `{kg?, reps?, side?, warmup?, confidence}`. **Zawsze pokazany do potwierdzenia** („60 kg × 10” + „Zapisz serię N” / „Anuluj”). Nigdy auto-zapis.
- Testy: min. 80 przykładów (w tym błędne: „sześćdziesiąt dziesięć” → poproś o powtórzenie, gdy niejednoznaczne).

### Start bez dotykania telefonu
App Intent „Zapisz serię głosem” przypisany przez użytkownika do Przycisku czynności → otwiera Formę w trybie słuchania na aktywnym ćwiczeniu. Gdy Siri dostanie polski, te same intencje zadziałają głosowo.

## §9. Parser wklejonego planu (OnbWklej, PrzepisDodaj analogicznie)

Wejście: dowolny tekst (notatki, czat, OCR).
1. Podział na linie, przycinanie, usunięcie wypunktowań (`-`, `•`, `*`, `1.`).
2. **Nagłówek dnia:** linia pasująca do: nazwa dnia tygodnia (pn, pon, poniedziałek, wt, wtorek, śr, sroda, …, z myślnikiem lub dwukropkiem i opcjonalną nazwą treningu: „Pn – góra”, „Wtorek: nogi”), albo „dzień 1/trening A/A:”, albo linia bez liczb kończąca się dwukropkiem.
3. **Linia ćwiczenia:** `<nazwa> <serie>x<powt>[-<powt>] [<ciężar>[kg]]` z wariantami: `3x10`, `3 x 10`, `3×10`, `3*10`, `4x8-12`, `3 serie po 10`, `3 serie 10 powtórzeń`, `10,10,8` (lista powtórzeń → serie = długość), ciężar „45kg”, „45 kg”, „45” na końcu po wzorcu serii, „@45”.
4. **Dopasowanie ćwiczenia:** normalizacja (małe litery, bez polskich znaków, bez słów sprzętu na końcu do osobnego pola: „maszyna”, „hantle”, „sztanga”, „wyciąg”, „smith”), słownik aliasów (`aliases` z bazy, PL i EN, potoczne: „wycisk na barki” → shoulder press, „ściąganie drążka” → lat pulldown, „martwy rumuński” → RDL), podobieństwo (trigramy/Jaro-Winkler):
   - ≥ 0,85 → dopasowane automatycznie (✓),
   - 0,60–0,85 → niepewne (?) z 1–2 kandydatami jako chipy + „Inne”,
   - < 0,60 → nowe ćwiczenie własne o tej nazwie (z oznaczeniem do uzupełnienia mięśni).
5. Wynik: dni z ćwiczeniami, seriami, zakresem, opcjonalnym ciężarem (ciężar zapisywany jako notatka startowa / „Jak ostatnio” dla pierwszej sesji).
6. Przykład z makiety (test obowiązkowy):
```
Pn – góra
lat pulldown 3x10 45kg
wiosłowanie hantlem 3x12
wycisk na barki 3x8

Wt – nogi
rdl 3x8 50
hip thrust maszyna 4x10
```
→ PN·GÓRA: Lat pulldown 3×10 · 45 kg ✓; Wiosłowanie hantlem 3×12 ✓; Shoulder press 3×8 ✓ (z „wycisk na barki”); WT·NOGI: RDL 3×8 · 50 kg ✓; „hip thrust maszyna” 4×10 → ? Hip thrust (maszyna).

## §10. Odznaki (moduł records)

Pokazywane tylko w podsumowaniu i Historii. Lista: Nowy rekord (ciężar na ćwiczeniu) · Rekord powtórzeń · Licznik treningów (10, 25, 50, 100, 250) · Pełny tydzień (wszystkie dni planu w tygodniu) · Seria pełnych tygodni (2, 4, 8, 12) · Poziom wyżej (3 × 12, a w kolejnej sesji ciężar w górę) · Tony (łącznie 1, 10, 50, 100 t) · Równowaga L/P (różnica L/P ≤ 5% przez 4 sesje) · Miesiąc z Formą (miesiąc, kwartał, rok) · Początek drogi (pierwszy trening).

## §11. Talerze (moduł plates)

Na stronę = (ciężar − gryf) / 2. Algorytm zachłanny po dostępnych talerzach (malejąco). Jeśli reszta ≠ 0 → pokaż najbliższy możliwy ciężar („Najbliżej: 62,5 kg”). Wyświetlanie: „Na sztangę 20 kg: 15 + 2,5 na stronę”.

## §12. Suplementy

- „Dziś”: suplementy aktywne dla dnia (codziennie / dni treningowe = dni planu / wybrane dni), pogrupowane wg pory; kolejność grup: rano, przed treningiem, z obiadem, po treningu, wieczorem.
- Seria dni: liczba kolejnych dni z odhaczeniem (dla „dni treningowe” liczone tylko dni planu).
- Zapas: `servings_left` zmniejszane przy odhaczeniu; data końca = dziś + servings_left / dawki dziennie. Przypomnienie o kończeniu się (opcjonalne) 7 dni przed — lokalne powiadomienie, tylko gdy użytkownik je włączył.
- Hero: „Został magnez · wieczorem, ok. 21:00” = najbliższy nieodhaczony; gdy wszystko — „Wszystko na dziś ✓”.

## §13. Przepisy

- Przeliczanie porcji: ilości × (nowe porcje / bazowe), zaokrąglanie z sensem (g do 5, sztuki do 0,5, łyżki do 0,5).
- Minutnik w trybie gotowania: wykrycie w tekście kroku czasu („7 minut”, „5–6 min” → górna wartość, „pół godziny”).
- Polecany po treningu: przepis z tagiem „po treningu” i najwyższym białkiem/porcję; tylko w dniu treningu.
