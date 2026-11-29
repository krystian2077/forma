# 06 — Moduły, ustawienia, personalizacja

## 1. System modułów

Moduł = samodzielny dodatek z flagą. Rdzeń (plan → trening → podsumowanie → historia) działa bez żadnego modułu.

### Kontrakt modułu (`src/modules/<id>/manifest.ts`)

```ts
export interface ModuleManifest {
  id: ModuleId;                       // 'quickRepeat' | 'machineSetting' | ...
  nameKey: string;                    // klucz i18n
  descriptionKey: string;
  icon: SFSymbolName;
  color: string;                      // kolor kwadratu ikony
  section: 'during' | 'progress' | 'body' | 'sharing';
  defaultEnabled: boolean;            // dla nowych użytkowników
  presets: Array<'simple' | 'gym' | 'all'>;
  requires?: ModuleId[];              // np. 'watchSolo' wymaga 'watch'
  permissions?: Array<'health' | 'notifications' | 'microphone' | 'speech' | 'camera' | 'photos'>;
  surfaces: Surface[];                // gdzie się pojawia: 'workout.set', 'summary', 'history.tab', 'tabbar', 'home.card', ...
  settingsScreen?: Href;              // własne ustawienia modułu (ModulSzczegoly)
  isNew?: boolean;                    // plakietka „NOWE” przez 30 dni od wydania
  stage: 'mvp' | 'stage2' | 'stage3';
}
```

- Kontrakt w kodzie: `src/modules/contract/`. Nazwa i opis wynikają z id (`modules.<id>` w i18n), a miejsca na ekranach to `slots` (ADR 0038).
- Rejestr: `src/modules/registry.ts` (lista manifestów). Hook `useModule(id)` → `{ enabled, setEnabled }`. Komponent `<ModuleGate id="timer">…</ModuleGate>` renderuje dzieci tylko przy włączonym module.
- Stan modułów: tabela `settings` (klucz `modules.<id>`), synchronizowana z kontem.
- Włączenie modułu z uprawnieniami: najpierw włączenie, potem — przy pierwszym realnym użyciu albo od razu na ekranie ModulSzczegoly — systemowa prośba o zgodę. Odmowa: moduł zostaje włączony, ale pokazuje w swoim miejscu spokojną linijkę „Brak zgody na Zdrowie · Otwórz Ustawienia”.
- Wyłączenie: znika ze wszystkich powierzchni; dane zostają; karty i sekcje zależne znikają z ekranów (ale ich miejsce w konfiguracji jest pamiętane).
- Nowy moduł po aktualizacji apki: zawsze wyłączony, z plakietką „NOWE” na liście. Nic o nim nie informuje poza listą.

### Lista 19 modułów

| # | id | Nazwa | Opis (krótki, na liście) | Sekcja | Domyślnie | Zestawy | Etap |
|---|---|---|---|---|---|---|---|
| 1 | quickRepeat | Szybkie powtórzenie serii | „Jak seria 1” jednym dotknięciem | W trakcie | ✅ | P, S, W | MVP |
| 2 | machineSetting | Ustawienie maszyny | Np. siedzisko 4, widać przy serii | W trakcie | ✅ | P, S, W | MVP |
| 3 | restTimer | Timer przerwy | Wibracja po czasie, który ustawisz | W trakcie | ❌ | S, W | MVP |
| 4 | supersets | Superserie i obwody | Ćwiczenia jedno po drugim | W trakcie | ❌ | S, W | 2 |
| 5 | plates | Talerze na sztangę | Ile na stronę: RDL, wiosłowanie | W trakcie | ❌ | S, W | 2 |
| 6 | voice | Wpis głosem | Po polsku, bez internetu | W trakcie | ❌ | W | 2 |
| 7 | records | Rekordy i odznaki | Tylko w podsumowaniu i Historii | Postępy | ✅ | P, S, W | MVP |
| 8 | estimatedMax | Szacowany maks | Siła liczona z Twoich serii | Postępy | ❌ | S, W | 2 |
| 9 | balance | Bilans tygodnia | Partie mięśni i spostrzeżenia | Postępy | ✅ | P, S, W | 2 |
| 10 | smartPlan | Inteligentny plan | Propozycje zmian, zawsze za zgodą | Postępy | ❌ | S, W | 2 |
| 11 | workoutNote | Notatka do treningu | Jedno zdanie, np. „bolało kolano” | Postępy | ❌ | S, W | 2 |
| 12 | monthSummary | Miesiąc w skrócie | W Historii, bez powiadomień | Postępy | ❌ | W | 2 |
| 13 | supplements | Suplementy | Zakładka, odhaczanie i pora | Ciało i zdrowie | ❌ | W | 2 |
| 14 | body | Waga i zdjęcia sylwetki | Zdjęcia tylko na tym iPhonie | Ciało i zdrowie | ❌ | W | 3 |
| 15 | healthWeight | Waga z Apple Zdrowie | Sama się uzupełnia z wagi łazienkowej | Ciało i zdrowie | ❌ | W | 3 |
| 16 | watch | Apple Watch i Zdrowie | Tętno, kalorie, serie z zegarka | Ciało i zdrowie | ✅ | P, S, W | 2 |
| 17 | watchSolo | Zegarek bez telefonu | Trening na samym zegarku | Ciało i zdrowie | ❌ | W | 3 |
| 18 | recipes | Moje przepisy | Twoje fit przepisy w jednym miejscu | Ciało i zdrowie | ❌ | W | 3 |
| 19 | planSharing | Udostępnianie planu | Wyślij plan linkiem, bez historii | Dzielenie się | ❌ | W | 3 |

Zestawy: **P** = Prosty (5), **S** = Na siłownię (11: P + restTimer, supersets, plates, estimatedMax, smartPlan, workoutNote), **W** = Wszystko (19).

Przed wydaniem modułu z „Etapu 2/3” jego wiersz nie pokazuje się na liście (nie ma „wkrótce”).

### Ekran Moduły (`Moduly.png`)
Wstecz · „Moduły” · opis · **zestawy** (3 karty: Prosty 5, Na siłownię 11, Wszystko 19; siatka 8 kwadracików jako ikona liczby; wybrany z obwódką; gdy układ nie pasuje do żadnego zestawu — żadna karta nie jest zaznaczona, a nad listą „Twój układ”) · **WŁĄCZONE (n)** · **DO WŁĄCZENIA** pogrupowane w sekcje · stopka.
Dotknięcie nazwy → **ModulSzczegoly**: ikona 56, nazwa, opis, **podgląd** (mini makieta działania), „Gdzie się pojawi” (lista powierzchni), „Ustawienia modułu”, przycisk „Włącz moduł” / „Wyłącz moduł” + opis skutków.
Wybór zestawu: arkusz potwierdzenia z listą zmian („Włączy: …, wyłączy: …”).

### Ustawienia własne modułów
- restTimer: domyślny czas (6:00), auto-start po serii (tak), wibracja (3×), przerwa per ćwiczenie (w EdycjaTreningu).
- supersets: przerwa po rundzie (2:00), przerwa między ćwiczeniami (bez), obwody 3+ ćwiczeń (tak).
- plates: ciężar gryfu (20 kg; 15, 10), dostępne talerze (25, 20, 15, 10, 5, 2,5, 1,25), pokazywanie przy ćwiczeniach ze sztangą.
- voice: język (polski), potwierdzanie (zawsze — nieedytowalne), start Przyciskiem czynności.
- records: rekordy ciężaru / powtórzeń / szacowanego maksa, odznaki (lista do wyłączenia).
- estimatedMax: wzór (Epley domyślnie, Brzycki), pokazuj na karcie ćwiczenia.
- balance: cel serii na partię (10–20), partie do pomijania.
- smartPlan: progresja (tak), zastoje (3 tyg.), przegląd bloku (co 6 tyg.), zajęta maszyna (pamiętaj zamiennik).
- supplements: zakładka w pasku (tak), przypomnienia (per suplement).
- watch: patrz UstawieniaZegarek.

## 2. Drzewo ustawień

```
Ustawienia
├── [szukaj]
├── Kafelki: Ekran główny · Moduły · Wygląd · Wibracje i ruch
├── Najczęściej zmieniane: Ekran nie gaśnie · Domyślna przerwa · Jednostki
├── Trening
│   ├── START: Po otwarciu apki (Dziś | Wybór) · Ekran nie gaśnie (✅)
│   ├── SERIE: Serie rozgrzewkowe (✅) · Pierwsza seria „Jak ostatnio” (✅) · Domyślna przerwa (6:00) · Ostatni wynik przy serii (❌)
│   ├── PODPOWIEDZI: Powrót po przerwie (✅) · Opuszczony dzień (✅) · Wykres przy ćwiczeniu (✅)
│   ├── JEDNOSTKI: Ciężar (kg | lb) · Dystans (km | mi)
│   └── TYPY SERII: Nowe ćwiczenie (Auto)
├── Podsumowanie (Dostosuj): sekcje + kolejność + Informacja „3 × 12” (✅)
├── Przypomnienia: lista własnych
├── Apple Watch i Zdrowie
├── Dostępność
├── Język (Polski | English | Jak system)
├── Konto i prywatność: kopia, urządzenia, eksport/import CSV, polityka, regulamin, zgłaszanie awarii (✅), wyloguj, usuń konto
├── Pomoc i kontakt
└── Przywróć prosty układ
Wygląd: Kolor (8) · Motyw (Ciemny | Jasny | Jak system) · Tło (Czarne | Grafitowe) · Ikona w kolorze apki (✅)
Wibracje i ruch: Zapis serii ✅ · Nowy rekord ✅ · Koniec przerwy ✅ · Koniec treningu ❌ · Animacje (Pełne | Spokojne | Bez) · Efekt przy rekordzie ✅ · Dźwięki ❌
```

Każde ustawienie jest zdefiniowane w rejestrze `src/features/settings/domain/registry.ts` (klucz, wartość domyślna, sprawdzanie; tytuły i synonimy dojdą z ekranami w Sesji 8). Jednostki i język są w profilu. Docelowy kształt:
```ts
{ key: 'training.restDefault', type: 'duration', default: 360, titleKey, path: ['training'], synonyms: ['odpoczynek','pauza'], control: 'duration' }
```
Z rejestru budowane są: ekrany ustawień (częściowo), wyszukiwarka, eksport, synchronizacja, „Przywróć prosty układ”.

## 3. Wygląd w kodzie

- `ThemeProvider` trzyma: `accent` (jeden z 8), `mode` (dark | light | system), `background` (black | graphite), `reduceMotion` (z systemu + ustawienia), `animations` (full | calm | none).
- `useTheme()` zwraca gotowe tokeny (docs/03), przeliczone dla akcentu i motywu. Zmiana akcentu: płynne przejście kolorów 250 ms (Reanimated `interpolateColor`) na elementach głównych.
- Akcent zapisany lokalnie (natychmiast przy starcie) i w koncie.
- Alternatywne ikony apki: 8 wariantów (po jednej na kolor), zmiana przez moduł natywny (`expo-alternate-app-icons` lub odpowiednik — sprawdzić). iOS pokazuje systemowy komunikat przy zmianie ikony — to jedyny dopuszczony „popup” i tylko po świadomej akcji.

## 4. Personalizacja kart (ekran główny, Historia, Plan)

### Wspólne zasady
- Każdy ekran ma elementy **stałe** (nie do usunięcia ani przesunięcia) i **dodatkowe karty** (najwyżej 4).
- Edycja: „Dostosuj” albo przytrzymanie karty (0,4 s, haptyka lekka). W trybie edycji: drżenie ±1°, „−” w rogu, uchwyt ⠿, segment Mała | Duża (karta Mała zajmuje pół szerokości; dwie Małe obok siebie tworzą rząd).
- „+ Dodaj kartę” → galeria w arkuszu: kategorie, „✦ Polecane” (reguły niżej), podgląd każdej karty, stan (dodana ✓ / do dodania + / zablokowana 🔒 z powodem).
- Karta wymagająca modułu: dodanie włącza moduł (dopisek „Włączy też moduł …” w galerii).
- Karta bez danych nie renderuje się na ekranie (np. Regularność przed 2 tygodniami treningów, Waga bez pomiarów). W trybie edycji jest widoczna z dopiskiem „pojawi się, gdy będą dane”.
- Limit: przy 4 kartach przycisk „+ Dodaj kartę” zostaje, ale galeria pokazuje „Masz komplet 4 kart. Usuń jedną, żeby dodać nową.” i przyciski są nieaktywne.
- „Przywróć” w trybie edycji: układ domyślny tego ekranu.
- Konfiguracja: tabela `screen_layouts` (ekran, lista kart z rozmiarem i kolejnością), synchronizowana.

### Ekran główny — katalog kart
| Karta | Rozmiary | Wymaga | Dane |
|---|---|---|---|
| Cel tygodnia | M | — | treningi w tym tygodniu / dni planu (pierścień) |
| Waga | M, D | moduł body lub healthWeight | ostatni pomiar + trend 30 dni |
| Ostatni rekord | M | records | ostatni rekord (ćwiczenie, wartość) |
| Bilans tygodnia | M, D | balance | serie na partię (słupki) |
| Suplementy dziś | M | supplements | odhaczone / wszystkie dziś |
| Gotowe do treningu | M, D | — | mięśnie po ≥ 48 h odpoczynku (mini mapa) |
| Ostatni trening | M | — | nazwa, dzień, czas |
| Aktywność | M | watch (zgoda na kroki) | kroki dziś z Apple Zdrowie (tylko lokalnie) |
Stałe: karta Dziś (zawsze pierwsza). Domyślnie dodatkowe: brak (ekran wygląda jak Main.png: Dziś, Ten tydzień, Plan — „Ten tydzień” i „Plan” są **domyślnymi kartami**, które można usunąć lub przesunąć).

### Historia — katalog kart
Przypięte ćwiczenia (D; 1–3 ćwiczenia; wykres: Ciężar | Szac. maks | Objętość) · Objętość tygodnia (M) · Regularność (M; od 2 tygodni) · Ostatnie rekordy (D; records) · Waga i sylwetka (M/D; body) · Szacowany maks (M; estimatedMax) · Miesiąc w skrócie (D; monthSummary) · Notatki (D; workoutNote).
Stałe: kalendarz, lista treningów. Domyślnie: Przypięte ćwiczenia (najczęściej robione ćwiczenie).

### Plan — sekcje
Następny trening · Propozycje (smartPlan) · Bilans planu · Mapa mięśni · Czas tygodnia · Postęp planu (tylko gotowy plan z długością). Najwyżej 4 naraz, przełączniki zamiast galerii (PlanEdycja). Stałe: lista dni. Domyślnie: Następny trening, Bilans planu. Widok domyślny Lista | Tydzień.

### Polecane (reguły, bez AI)
- Użytkownik ma ≥ 2 tygodnie treningów z rzędu → poleć Regularność.
- Ma ≥ 3 pomiary wagi → Waga.
- Ma włączone suplementy → Suplementy dziś.
- Ma ćwiczenie robione ≥ 6 razy → Przypięte ćwiczenia z tym ćwiczeniem.
- Plan ma partię < 10 serii → Bilans planu.
- Kolejność: najpierw te, które mają dane, potem reszta.
