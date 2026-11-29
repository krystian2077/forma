# 04 — Ekrany: specyfikacja

Dla każdego ekranu: **ID** (nazwa pliku w makiecie), trasa w Expo Router, obraz referencyjny, cel, zawartość od góry, zachowanie, stany, zależności od modułów. Dokładne teksty: `docs/20_ZALACZNIK_TEKSTY_EKRANOW.md`. Dokładne style: `makieta/ekrany/<obszar>/<ID>.html`.

Zasada odwzorowania: **PNG = wygląd, HTML = liczby, ten dokument = zachowanie.** Jeśli PNG i ten dokument się różnią w zachowaniu, wygrywa ten dokument. W wyglądzie wygrywa PNG/HTML.

Skróty: `[M:nazwa]` = widoczne tylko z włączonym modułem. `→ X` = przejście do ekranu X.

---

## A. Trening (zakładka 1) — `makieta/ekrany/01_Trening/`

### A1. Main — ekran główny „Trening” · `app/(tabs)/index.tsx`
Cel: jedno dotknięcie do startu dzisiejszego treningu.
- Eyebrow: dzisiejsza data („Poniedziałek, 30 listopada”), pod nim `largeTitle` „Trening”. Po prawej koło 44 Glass z ikoną profilu → **Ja**.
- **Karta Dziś (hero, stała):** etykieta „DZIŚ” (akcent, 12/700, tracking), po prawej „Inny trening” → **Wybor**. Nazwa treningu (`title1`), meta „5 ćwiczeń · 15 serii · ostatnio 7 dni temu”, chipy pierwszych 2 ćwiczeń + „+3”, przycisk główny „▶ Rozpocznij trening” → tworzy sesję i otwiera **Seria** (pierwsze ćwiczenie). Karta ma poświatę akcentu.
  - Jeśli trwa przerwany trening: karta pokazuje „Trwa trening · Góra · 32:14” i przycisk „Wróć do treningu”. Bez okienka.
  - Dzień bez treningu w planie: „Dziś wolne” + „Inny trening”.
  - Brak planu: patrz **StartBezPlanu** (K1).
- **Ten tydzień:** nagłówek + „0 z 5”, 5 kafelków dni planu (dzień, kropka: zrobione = akcent pełna, dzisiaj = obwódka akcentu, przyszłe = `fill2`).
- **Plan:** 3 najbliższe dni (karta-lista: skrót dnia, nazwa, ćwiczenia, chevron) → **EdycjaTreningu**.
- Dodatkowe karty użytkownika (ekran główny po swojemu, sekcja R) wstawiane między Dziś a Ten tydzień.
- Przytrzymanie dowolnej karty (poza Dziś) → **MainEdycja**.
- Pasek zakładek: Trening (aktywna), Plan, Historia, [M:Suplementy].
- Inteligentne podpowiedzi: **MainPowrot** (S1), **MainPrzesun** (S2).

### A2. Wybor — „Który trening dziś?” · arkusz `app/workout/choose.tsx`
- Arkusz od dołu z przyciskiem zamknięcia. Lista treningów planu: dzień, nazwa, „5 ćwiczeń · 15 serii”, po prawej „Dziś wg planu” (akcent) albo „6 dni temu”.
- Stopka: „Pola serii będą puste — stare wyniki zobaczysz w Historii”.
- Wybór → start sesji z tym treningiem → **Seria**.
- Na dole link „Pusty trening” (start bez planu, ćwiczenia dodaje się z biblioteki w trakcie). W makiecie go nie ma — dodaj w stylu linku z **StartBezPlanu**.

### A3. Seria — wpisywanie serii · `app/workout/[sessionId]/index.tsx` (pełny ekran, gest w dół zwija)
Najważniejszy ekran apki. Musi być **natychmiastowy i niezawodny**.
- `WorkoutTopBar`: zwiń (→ Main, trening trwa dalej, karta „Trwa trening”), nazwa treningu + licznik czasu (mm:ss, od startu), „Zakończ” → potwierdzenie w arkuszu (nie alert): „Zakończyć trening?” [Zakończ] [Wróć] → **Podsumowanie**.
- `ProgressSegments` (liczba ćwiczeń; zrobione / bieżące 45% / przyszłe).
- Nagłówek ćwiczenia: „Ćwiczenie 2 z 5” (13/600 `textSecondary`), nazwa (`title1`), „Wyciąg górny · 3 × 8–12” (15 `textSecondary`), [M:Ustawienie maszyny] „⚙ Siedzisko 4 · wałki na 2” (13/600 akcent; dotknięcie → edycja notatki w arkuszu). [Podpowiedź: wykres] **SeriaWykres** (S3).
- Po prawej 2 koła 40 Glass: „i” (technika → arkusz z **Cwiczenie** w wersji skróconej) i „…” (menu: Pomiń ćwiczenie · Zamień ćwiczenie → **ZamienCwiczenie** · Notatka maszyny · Typ serii · Usuń ostatnią serię).
- `SetGrid`: kolumny SERIA · KG · POWT. · ✓. Wiersze = liczba serii z planu (np. 3). Zapisane: wartości + koło akcentu z ✓. Aktywna: obwódka akcentu na aktywnym polu + kursor. Przyszłe: „–”, opacity 0.5.
  - Dotknięcie zapisanej serii → edycja tej serii (wartości wracają do pól, przycisk „Zapisz zmiany”).
- Pod siatką: „+ Seria”, „+ Rozgrzewka” (rozgrzewka oznaczona „R” zamiast numeru, nie liczy się do rekordów i objętości), po prawej „Dalej: Przyciąganie V”.
- **Keypad** (arkusz przyklejony na dole):
  - [M:Szybkie powtórzenie] przycisk skrótu nad „Zapisz serię”: dla serii 2+ „⟲ Jak seria 1: 45 × 12” (kopiuje **bezpośrednio poprzednią** serię tego ćwiczenia w tej sesji; etykieta „Jak seria N”). Dla serii 1: „⟲ Jak ostatnio: 45 × 12” (pierwsza seria z ostatniej sesji tego ćwiczenia) — tylko gdy w Ustawienia → Trening „Pierwsza seria” jest włączone. Pola dalej są puste do chwili dotknięcia skrótu. Jeśli nie ma z czego kopiować, przycisk się nie pokazuje.
  - Przycisk główny pod skrótem zmienia etykietę zależnie od stanu: KG puste → „Zapisz serię” nieaktywny (opacity 0.4); KG wpisane, POWT. puste → „Dalej: powtórzenia” (przenosi kursor do POWT.); oba wpisane → „Zapisz serię”. Dla ćwiczeń bez ciężaru (same powtórzenia, czas) od razu właściwe pole.
  - Klawiatura 3×4 (1–9, „,”, 0, ⌫). Wpisuje do aktywnego pola. Dotknięcie komórki w siatce wybiera pole. Walidacja: KG 0–999,99 z krokiem dowolnym (przecinek, max 2 miejsca), POWT. 1–999 liczby całkowite. Przy pierwszej cyfrze w polu jego zawartość jest zastępowana (nie doklejana).
  - Algorytm i przypadki brzegowe: docs/09 §1.
- Po zapisie: haptyka średnia, animacja ✓ (docs/10), aktywna przechodzi do następnej serii, [M:Timer] start przerwy (**Timer**). Po ostatniej serii ćwiczenia: płynne przejście do następnego ćwiczenia (przesunięcie w lewo) z krótkim „✓ Lat pulldown zrobione”.
- Ekran nie gaśnie (`expo-keep-awake`), jeśli ustawienie włączone.
- Gest w poziomie: przesunięcie między ćwiczeniami (poprzednie/następne).
- Stan zapisywany natychmiast do SQLite po każdej serii (przerwanie apki niczego nie gubi).
- Odmiany: **SeriaLP** (A4), **SeriaCzas**, **SeriaMasaCiala**, **Cardio**, **Superseria** (sekcja J), **SeriaPelna** (wszystkie moduły, G2), **Glos** (G3).

### A4. SeriaLP — ćwiczenie na jedną stronę
- Pod nagłówkiem plakietka „L / P”. Siatka: kolumny STR. · KG · POWT.; każda seria ma 2 wiersze (L, P) z etykietą „Seria 1”. Zapis serii = obie strony. Kolejność wpisu: L kg → L powt → P kg → P powt. „Jak seria 1” kopiuje obie strony.
- Odznaka „Równowaga L/P” liczona z tych danych.

### A5. Timer — przerwa [M:Timer przerwy]
- Duży pierścień (210) z odliczaniem (54/700), pod nim „z 6:00”. Przyciski „+30 s” i „Pomiń”. Karta „Dalej: Lat pulldown · seria 3”. Live Activity w Dynamic Island (sekcja F).
- Koniec: 3 mocne wibracje (także zegarek), ekran wraca do Serii. Bez dźwięku (domyślnie).
- Przerwa nie blokuje — można zwinąć i wpisywać dalej.

### A6. Podsumowanie — po treningu · `app/workout/[sessionId]/summary.tsx`
- Ikona ✓ w kole akcentu, „Trening zakończony”, data.
- Sekcje (każda do włączenia i zmiany kolejności w **Dostosuj**): Kafelki (Czas, Objętość kg, Serie) · [M:Rekordy] Nowe rekordy (różowe, „47,5 kg × 10, +2,5 kg”) · Tydzień do tygodnia: lista ćwiczeń ze strzałkami ↑/↓/= i różnicą („+1 powt.”, „+2,5 kg”) · [ustawienie] Informacja „3 × 12”: „Lat pulldown: 3 × 12 we wszystkich seriach — następnym razem możesz podnieść ciężar” · [M:Notatka] pole na jedno zdanie · [M:Odznaki] nowa odznaka.
- Przyciski: „Dostosuj” (drugorzędny) i „Gotowe” (biały, jak w makiecie) → Main.
- Pierwszy trening w życiu: **PierwszyTrening** (K3). Zacznę od razu: **OnbZapiszJakoPlan** (O3).

### A7. Dostosuj — personalizacja podsumowania
- Lista sekcji z uchwytem ⠿ i przełącznikami (Czas · Objętość · Serie · Rekordy · Tydzień do tygodnia · „3 × 12” · Odznaki · Tętno i kalorie [M:Zegarek] · Notatka [M:Notatka]). Podgląd na dole. Zmiany natychmiast.

---

## B. Plan (zakładka 2) — `02_Plan/`, `09_*`, `24_*`

### B1. Plan — centrum planu · `app/(tabs)/plan.tsx`
- Eyebrow „Mój plan · 5 dni”, `largeTitle` „Plan”, „Dostosuj” (pigułka Glass z ⠿) → **PlanEdycja**.
- Segment **Lista | Tydzień** (→ **PlanTydzien**).
- **Mój plan (stały):** lista dni (skrót, nazwa, „5 ćwiczeń · ~50 min”, chevron) → **EdycjaTreningu**.
- Dwa przyciski Glass: „+ Ćwiczenie” → **Biblioteka**, „Gotowe plany” → **KatalogPlanow**.
- **Odkrywaj** (w wersji podstawowej makiety `Plan.png`): „Ułóż plan dla mnie” → **PlanDlaMnie**, „Gotowe plany”, „Ćwiczenia”.
- Sekcje użytkownika (najwyżej 4 z 6, kolejność wg PlanEdycja): Następny trening · Propozycje [M:Inteligentny plan] · Bilans planu · Mapa mięśni · Czas tygodnia · Postęp planu (tylko gotowy plan z długością). Referencje: **PlanWlasny**, **PlanGotowySekcje**.
- Przytrzymanie sekcji → **PlanEdycja**.

### B2. PlanTydzien — widok tygodnia
- 7 kolumn Pn–Nd; trening = blok akcentu (gradient), wysokość proporcjonalna do czasu (4 pt na minutę), nazwa skrócona i czas „50′”; dzień wolny = obrys przerywany „wolne”.
- Przeciągnij blok na inny dzień (haptyka przy złapaniu i upuszczeniu, inne bloki się rozsuwają). Zmiana zapisuje się w planie (dzień tygodnia treningu).
- Pod spodem te same sekcje co w Liście.

### B3. PlanEdycja — sekcje planu
- „Przywróć” · „Sekcje Planu” · „Gotowe”. Opis zasady. Karta stała „Dni treningowe” z kłódką.
- „SEKCJE POD PLANEM — 4 z 4”: 6 wierszy (uchwyt, tytuł, opis, przełącznik). Przy komplecie przełączniki wyłączonych sekcji są nieaktywne i pod listą: „Masz komplet 4 sekcji. Żeby włączyć inną, wyłącz jedną z nich.” Postęp planu wyszarzony z dopiskiem, gdy plan nie jest gotowym planem z długością. Propozycje z dopiskiem „z modułu Inteligentny plan” (włączenie sekcji włącza moduł).
- „WIDOK DOMYŚLNY”: Lista | Tydzień.

### B4. EdycjaTreningu — edycja dnia
- Nazwa treningu (edytowalna), dzień tygodnia, lista ćwiczeń z uchwytami (przeciągnij, by zmienić kolejność), przy każdym serie × powtórzenia (stepper), typ serii, L/P, notatka maszyny [M].
- „+ Dodaj ćwiczenie” → **Biblioteka** (tryb wyboru). „Z gotowego planu” → **KatalogPlanow**. Przytrzymanie ćwiczenia → menu: Zamień · Usuń · Superseria z następnym [M:Superserie].
- Domyślna przerwa (6:00) [M:Timer].

### B5. DodajCwiczenie — wybór ćwiczenia (stara wersja, zastąpiona przez Biblioteka w trybie wyboru); „+ Własne ćwiczenie” → **WlasneCwiczenie**.

### B6. Cwiczenie — karta ćwiczenia (z historią)
- Nazwa, sprzęt, mapa mięśni (przód/tył), statystyki 3 kafelki: Rekord · Ostatnio · [M:Szacowany maks] „Szac. maks 63 kg”. Wykres ciężaru i powtórzeń (przełącznik), technika w 3 krokach, najczęstszy błąd.

### B7–B13 Biblioteka i gotowe plany — `09_Biblioteka-...`
- **Biblioteka** (`app/library/index.tsx`): `largeTitle` „Ćwiczenia”, „Popularne” (sortowanie), wyszukiwarka („Szukaj: nazwa, mięsień, sprzęt”; dotknięcie → aktywne wyszukiwanie; brak wyników → **BibliotekaBrak**), chipy partii (Wszystkie, Plecy, Pośladki, Nogi, Barki…), lista grupowana („Plecy i tył ciała · 48 ćwiczeń”): miniatura, nazwa PL, „Lat pulldown · wyciąg górny”, plakietka „w planie”. → **CwiczenieBiblioteka**.
- **CwiczenieBiblioteka:** mapa mięśni, chipy mięśni, technika w krokach, najczęstszy błąd, przyciski „Zamień” i „Dodaj do planu” → **DodajDoPlanu**.
- **DodajDoPlanu** (arkusz): wybór dnia (lista dni planu z radio), serie i powtórzenia (steppery „3”, „8–12”), „Dodaj do Góry (pn)”.
- **KatalogPlanow:** „Gotowe plany”, filtry (dni, sprzęt), „Dobrane dla Ciebie” (wyróżniona karta), „Wszystkie plany” (karty: nazwa, „4× w tygodniu · …”, chipy dni, tagi) → **PlanSzczegoly**.
- **PlanSzczegoly:** nazwa, opis „dlaczego tak”, dni z ćwiczeniami, przy każdym dniu „Weź dzień”; na dole „Użyj całego planu” + „Obecny plan trafi do archiwum, historia zostaje”.
- **PlanDlaMnie:** jeden ekran pytań: dni w tygodniu (segment 2–6), czas (segment 45/60/90 min), cel (Siła/Sylwetka/Sprawność), priorytet (chipy partii), Moja siłownia (lista sprzętu do odznaczenia), ograniczenia („unikam obciążania kolan”) → „✦ Ułóż plan” → **PlanGotowy**.
- **PlanGotowy:** „Twój plan jest gotowy”, rozkład dni (chipy), „Serie na tydzień” (paski na partię), „dlaczego” (✦ notatka), przyciski „Dostosuj” → EdycjaTreningu, „Zacznij od poniedziałku”.
- **Propozycje** [M:Inteligentny plan]: „Propozycje do planu”, opis „Tylko tutaj. Nic nie zmienia się bez Twojej zgody…”. Karty propozycji (ikona, tytuł, opis, 2 przyciski: główny + „Później/Zostaw/Nie teraz”). Przykłady: „Lat pulldown: czas na 50 kg”, „Leg curl stoi od 3 tygodni”, „Przegląd 6 tygodni”, **PropozycjaLzejszy** „Lżejszy tydzień?”. Przyjęcie: zmiana w planie + linijka „Cofnij” przez 10 s w tym samym miejscu (bez toastu).
- **WlasneCwiczenie** (arkusz): „Anuluj · Własne ćwiczenie · Zapisz”; nazwa (podpowiedź „Podobne w bazie: Hip thrust (sztanga) · użyj”), typ serii (Ciężar/Masa ciała/Czas/Cardio), mięśnie na sylwetce (stuknięcie: główny → pomocniczy → brak), sprzęt (chipy), ustawienie maszyny, domyślne serie.

---

## C. Historia (zakładka 3) — `03_*`, `23_*`

### C1. Historia · `app/(tabs)/history.tsx`
- `largeTitle` „Historia”, „Dostosuj” → **HistoriaEdycja**.
- Pigułki: Treningi · Rekordy · [M:Bilans] Bilans · [M:Miesiąc] Miesiąc (przełączają widok w miejscu).
- **Kalendarz (stały):** miesiąc, dni treningowe w kole akcentu, dziś obwódka, przesuwanie miesięcy gestem; nagłówek „Listopad 2026 · 19 z 20 treningów”.
- Karty użytkownika (do 4): Przypięte ćwiczenia · Objętość tygodnia · Regularność · Ostatnie rekordy · [M] Waga i sylwetka · [M] Szacowany maks · [M] Miesiąc w skrócie. Referencja **HistoriaWlasna**.
- W wersji podstawowej (Historia.png): wykres przypiętego ćwiczenia „Lat pulldown · Ciężar | Powt. · 47,5 kg · +7,5 kg od 5 paź”.
- **Treningi (stała):** lista (dzień, nazwa, „1:58 · 6 840 kg”) → **SzczegolyTreningu**.
- Pusta: **HistoriaPusta** (K2).

### C2. SzczegolyTreningu
- „Edytuj” → **TreningPoprawka**. Nazwa, data i godziny, kafelki (Czas, Objętość, Serie), lista ćwiczeń z seriami („Seria 1 · 45 kg × 12”), plakietka „REKORD”.

### C3. TreningPoprawka
- „Anuluj · Popraw trening · Gotowe”. Data i godzina, czas trwania (wiersze z chevronem → picker). Ćwiczenia z seriami w trybie edycji (czerwone „−”, edytowalne komórki, „+ Seria”, „+ Ćwiczenie”, uchwyty). Podpowiedź „Rekordy, wykresy i Bilans przeliczą się same…”. „Usuń trening” (potwierdzenie w arkuszu).

### C4. Rekordy — przełącznik Ciężar | Powtórzenia, lista ćwiczeń z rekordami, odznaki (siatka), sekcja „Najbliżej rekordu”.
### C5. Pomiary [M:Waga] — waga (wykres, „61,4 kg”, „+ Dodaj pomiar” → **WagaEdycja**), zdjęcia sylwetki (siatka, tylko na telefonie, tekst o prywatności).
### C6. HistoriaEdycja / HistoriaDodajKarte / PrzypnijCwiczenia — jak w sekcji R (personalizacja). Limit 4, licznik „3 z 4”, galeria z polecanymi, wybór do 3 przypiętych ćwiczeń + segment „Ciężar / Szac. maks / Objętość”.

---

## D. Ja i Ustawienia — `04_*`, `17_*`

### D1. Ja · `app/me/index.tsx`
- Avatar (inicjał w kole akcentu), imię, „Twoje imię i dane”, statystyki (Treningi, Tony, Tygodnie). Sekcje: Dane (Wzrost, Waga → **WagaEdycja**, Cel), Moje (Ciało/Pomiary [M], Rekordy, Moje przepisy [M], Suplementy [M]), Ustawienia → **Ustawienia**, Konto i dane → **Konto**.

### D2. WagaEdycja (arkusz): duża liczba „61,4 kg”, linijka/kółko do przewijania z haptyką co 0,1 kg, wykres 30 dni, „Zapisz”.

### D3. Ustawienia · `app/settings/index.tsx`
- Wstecz „Ja”, `largeTitle` „Ustawienia”, wyszukiwarka → **UstawieniaSzukaj**.
- 4 kafelki 2×2: Ekran główny → MainEdycja · Moduły (pierścień 5/19) → Moduly · Wygląd (3 kropki kolorów) → Wyglad · Wibracje i ruch → WibracjeRuch.
- „NAJCZĘŚCIEJ ZMIENIANE”: Ekran nie gaśnie (przełącznik), Domyślna przerwa (6:00), Jednostki (kg|lb). Na start lista stała; później może pokazywać 3 ustawienia zmieniane najczęściej przez tego użytkownika.
- „WSZYSTKO”: Trening → UstawieniaTrening · Podsumowanie → Dostosuj · Przypomnienia → Przypomnienia · Apple Watch i Zdrowie → UstawieniaZegarek · Dostępność → UstawieniaDostepnosc · Język · Konto i prywatność → Konto · Pomoc i kontakt → Pomoc.
- „Przywróć prosty układ” + opis (potwierdzenie w arkuszu; wyłącza moduły poza zestawem Prosty, przywraca karty domyślne; dane zostają).

### D4. UstawieniaTrening
START: Po otwarciu apki (Dziś|Wybór), Ekran nie gaśnie. SERIE: Serie rozgrzewkowe, Pierwsza seria (skrót „Jak ostatnio” na serii 1; domyślnie włączone), Domyślna przerwa, Ostatni wynik przy serii (mała szara linijka pod nazwą ćwiczenia „ostatnio 45 × 12”; domyślnie **wyłączone** — makieta pokazuje stan włączony). PODPOWIEDZI: Powrót po przerwie, Opuszczony dzień, Wykres przy ćwiczeniu (+ opis). JEDNOSTKI: Ciężar kg|lb, Dystans km|mi. TYPY SERII: Nowe ćwiczenie — Auto.

### D5. UstawieniaSzukaj
- Pole z wpisanym tekstem, „Anuluj”. Wyniki grupowane: USTAWIENIA (wiersz: tytuł z podświetlonym dopasowaniem, ścieżka „Trening”, kontrolka działająca od razu), MODUŁY. Synonimy: przerwa ↔ odpoczynek, pauza; motyw ↔ kolor, ciemny; waga ↔ masa ciała. Indeks ustawień budowany z rejestru ustawień i modułów (docs/06).

### D6. Wyglad
- Podgląd na żywo (mini karta „Dziś Góra” z przyciskiem), „Kolor apki”: 8 kafelków (52, radius 18, obwódka akcentu przy wybranym), nazwa wybranego. Motyw: Ciemny | Jasny | Jak system. Tło: Czarne | Grafitowe. Ikona apki w kolorze apki (przełącznik). Zmiana koloru przelicza całą apkę natychmiast z płynnym przejściem 0,25 s.

### D7. WibracjeRuch
WIBRACJE: Zapis serii, Nowy rekord, Koniec przerwy, Koniec treningu (przełączniki z opisem siły). ANIMACJE: Pełne | Spokojne | Bez (+ informacja o „Ogranicz ruch”). REKORD: Efekt przy rekordzie, Dźwięki (wyłączone).

### D8. Przypomnienia
- Lista własnych przypomnień (np. „Kreatyna · 8:00 · codziennie”), „+ Nowe przypomnienie”: treść, godzina, dni (DayChips). Lokalne powiadomienia (`expo-notifications`), zgoda proszona przy dodaniu pierwszego.

### D9. Moduly / ModulyWszystkie / ModulSzczegoly — docs/06 §2.
### D10. UstawieniaZegarek — ZEGAREK (Apple Watch, Start z zegarka, Przerwa na zegarku, Zegarek bez telefonu → moduł), ODCZYT Z ZDROWIA (Tętno, Waga, Kroki), ZAPIS DO ZDROWIA (Treningi), stopka o uprawnieniach w apce Zdrowie.
### D11. UstawieniaDostepnosc — Wielkość tekstu (Jak system | Własna + suwak), Większy kontrast, Pogrubiony tekst, Ogranicz ruch (Auto), VoiceOver (opis), Duże przyciski w treningu, Wibracje zamiast dźwięków.
### D12. Konto — Zalogowano przez Apple (e-mail ukryty), SYNCHRONIZACJA (Kopia na koncie „przed chwilą”, Urządzenia), TWOJE DANE (Eksportuj CSV, Importuj z CSV), PRYWATNOŚĆ (Polityka, Regulamin, Zgłaszanie awarii [przełącznik]), Wyloguj, Usuń konto → **UsunKonto**. Błąd: **SyncBlad** (K5).
### D13. UsunKonto — co usuniemy (✕ ×3), czego nie dotykamy (✓ Apple Zdrowie), „Najpierw pobierz kopię” → eksport, „Usuń konto na zawsze” (czerwony), „Zostaję”. Po usunięciu: unieważnienie tokenu Apple, czyszczenie danych lokalnych, powrót do Powitania.
### D14. Pomoc — wyszukiwarka, NAJCZĘSTSZE (3 artykuły), NAPISZ DO NAS (wiadomość e-mail, zgłoś błąd z danymi technicznymi, zaproponuj funkcję), INFORMACJE (Polityka, Regulamin, Licencje i baza ćwiczeń, Wersja), stopka „Forma jest darmowa. Bez reklam, bez subskrypcji.”

---

## E. Rejestracja i pierwsze uruchomienie — `08_*`, `14_*`, `15_*`, `16_*`

### E1. Powitanie · `app/(auth)/welcome.tsx`
Ikona apki (kwadrat akcentu z hantlą), „Forma”, „Twój plan. Twój progres.”, 3 punkty z ikonami (trening w minutę, postęp bez liczenia, prywatność), przycisk „ Kontynuuj z Apple” (natywny `AppleAuthenticationButton`, styl biały), drobny tekst o regulaminie.

### E2. OnbImie (1/3): „Cześć! Jak masz na imię?”, pole imienia, opcjonalnie wzrost, waga, jednostki. „Dalej”. Wszystko można pominąć.
### E3. OnbPlan (2/3): „Jak chcesz zacząć?” — 3 karty z radio: **Wpiszę swój plan** → OnbWlasnyStart · **Wybiorę gotowy plan** → OnbSzablony · **Zacznę od razu** → OnbSzybki. Podtytuł „Każdą opcję zmienisz później w zakładce Plan.”
### E4. OnbKolor (3/3): wybór koloru (jak Wygląd), „Zaczynamy” → Main.

### Ścieżka „Zacznę od razu”
- **OnbSzybki:** „Co dziś trenujesz?” — 6 kafelków z mini mapą mięśni (Całe ciało, Pośladki i nogi, Góra, Plecy, Klatka i barki, Ręce i brzuch), GDZIE ĆWICZYSZ (Siłownia | Dom z hantlami | Bez sprzętu), ILE MASZ CZASU (30/45/60/Bez limitu). „Pokaż trening”, link „Wybiorę ćwiczenia samodzielnie” → pusty trening.
- **OnbSzybkiTrening:** nazwa + „6 ćwiczeń · ok. 55 min · siłownia”, lista ćwiczeń z przyciskiem zamiany (⇄ → kolejna propozycja z tej samej partii), „+ Dodaj ćwiczenie”, notatka o ciężarach, „▶ Zacznij trening” → Seria. Generowanie: docs/09 §5.
- **OnbZapiszJakoPlan** (po treningu, zamiast zwykłego podsumowania): „Nie teraz” w rogu, ✓, „Pierwszy trening za Tobą”, statystyki, karta „Zapisać go jako dzień planu?” z nazwą (edytowalną) i dniami, notatka, „Zapisz w planie” + „Pytam tylko raz, na podsumowaniu. Bez powiadomień.”

### Ścieżka „Gotowy plan”
- **OnbSzablony:** lista planów (karty z dniami), wybrany z obwódką → „Wybierz Góra / Dół” → OnbPlanPodglad.
- **OnbPlanPodglad:** nazwa, opis, 3 statystyki (dni, min, serie/partia), DOPASUJ DO SIEBIE (Dni 3/4/5, Akcent Równo/Pośladki/Góra, Sprzęt Siłownia/Dom/Hantle), TYDZIEŃ „zmienia się na żywo” (dni z ćwiczeniami — przeliczane przy każdej zmianie), „Wybierz ten plan”.
- **OnbPlanDni:** „Kiedy trenujesz?”, DayChips z podpisami treningów, lista przypisania (przeciągnij, by zamienić), NA START: Lżejszy pierwszy tydzień (2 serie zamiast 3), Mam już swoje ciężary. „Dalej” → OnbKolor.

### Ścieżka „Mój plan”
- **OnbWlasnyStart:** „Jak wpisać Twój plan?” — Wpiszę ręcznie → OnbWlasnyDni · Wklej tekst (plakietka „Najszybciej”) → OnbWklej · Zdjęcie kartki → aparat/zdjęcia → OCR na telefonie (Live Text / Vision przez moduł natywny) → OnbWklej z rozpoznanym tekstem. Notatka „Wystarczy jeden dzień…”.
- **OnbWlasnyDni:** DayChips, lista dni z polami nazw (aktywne z kursorem), PODPOWIEDZI nazw (chipy), „Dwa dni „Góra” to jeden trening — edytujesz go raz.” „Dalej: ćwiczenia”.
- **OnbWlasnyCwiczenia:** „1 z 3 dni”, nazwa dnia + „pn i czw”, dodane ćwiczenia ze stepperami „3 × 8–12”, wyszukiwarka z wynikami na żywo (dopasowany fragment w akcencie, „+”), notatka, „Wstecz” / „Następny dzień: Nogi”.
- **OnbWklej:** wklejony tekst (monospace), ROZPOZNANE: dni i ćwiczenia z ✓; niepewne z „?” (pomarańczowe) i chipami wyboru („Hip thrust (maszyna)” | „Inne”). „Dodaj 2 dni do planu”. Parser: docs/09 §7.
- **OnbWlasnyGotowe:** ✓, „Twój plan jest gotowy”, „4 dni · 3 treningi · 16 ćwiczeń”, lista dni, SPRAWDZENIE PLANU (✓ każda partia 2×, ✓ pośladki 14 serii, ⓘ brzuch nie występuje). „Dalej” → OnbKolor.

---

## F. Apple Watch i poza apką — `05_*`, `06_*`

- **WatchSeria:** „2/5”, godzina, nazwa ćwiczenia, „Seria 2 z 3”, 2 pola (kg aktywne z obwódką — zmiana koronką Digital Crown; powt.), tętno, „Zapisz” (duży przycisk; SE nie ma Double Tap).
- **WatchPrzeglad:** czas treningu, tętno, kalorie, serie „4/15”, pasek.
- **WatchStart:** „Dziś: Nogi · 5 ćwiczeń” + „▶ Rozpocznij” + „Inny trening”.
- **WatchPrzerwa:** pierścień przerwy, „Dalej: …”.
- **WatchKoniec:** podsumowanie (czas, objętość, kalorie, rekordy), „Gotowe”.
- **WatchTarcza:** komplikacja na tarczy „FORMA · Dziś: Nogi”, pierścień 3/5.
- **WatchSolo** [M:Zegarek bez telefonu]: plakietka „bez iPhone’a · zsynchronizuje się”.
- **PozaApka:** Dynamic Island z przerwą i serią, Live Activity na ekranie blokady, widżety, Przycisk czynności.
- **Widzety:** mały (Dziś: Nogi, ▶), średni (tydzień 3/5 + następny trening), duży (wykres przypiętego ćwiczenia), na ekranie blokady (okrągły pierścień, prostokątny „Dziś: Nogi”).
- **EkranBlokady:** Live Activity treningu (ćwiczenie, seria, przerwa, czas).

---

## G. Wszystkie moduły włączone — `07_*`
Ekrany pokazujące wygląd z włączonymi modułami: **ModulyWszystkie**, **SeriaPelna** (Seria z ustawieniem maszyny, talerzami „Na sztangę 20 kg: 15 + 2,5 na stronę”, głosem, timerem), **Glos** (wpis głosem: fala dźwięku, „Słucham…”, rozpoznane „sześćdziesiąt na dziesięć” → „60 kg × 10”, „Anuluj” / „Zapisz serię 2”), **PodsumowaniePelne** (wszystkie sekcje + tętno i kalorie + notatka + odznaka), **Miesiac** (miesiąc w skrócie: kalendarz, liczby, najlepszy progres).

---

## H. Bilans [M:Bilans tygodnia] — `06_*/Bilans.png`
Serie tygodniowo na partię (paski), mapa mięśni, spostrzeżenia (✦, spokojne zdania, np. „Plecy 18 serii — dużo. Barki 6 — mało.”), porównanie z poprzednim tygodniem.

---

## J. Typy serii i superserie — `10_*`
- **SeriaCzas:** pierścień odliczania (0:45 z 1:00), siatka SERIA · CZAS · ✓, przyciski „+15 s” i „Zakończ serię”. Start serii przyciskiem; koniec wibracją.
- **SeriaMasaCiala:** segment „Masa ciała | + obciążenie | z gumą”, kolumny „+ KG”/„− KG” (guma = odciążenie) i POWT., stopka „Rekord i postęp liczą się z dodatkowym ciężarem”.
- Same powtórzenia (brzuch, łydki): kolumna KG ukryta.
- **Cardio:** kafelki Czas, Dystans, Nachylenie, Tętno (z zegarka), stopka o polach do włączenia (czas, dystans, nachylenie, poziom, kalorie), „Edytuj” / „Zapisz cardio”.
- **Superseria** [M:Superserie]: nagłówek „Superseria A · runda 2 z 3”, dwa ćwiczenia A1/A2 jedno pod drugim z rzędami serii, aktywne pole w A2, „Przerwa dopiero po A2”. Po A1 automatycznie A2, po A2 przerwa rundy.
- **ZamienCwiczenie** (arkusz w trakcie): „Zamień Hip thrust”, „Maszyna zajęta? Te ćwiczą to samo.”, 3 propozycje (radio), „Szukaj w bazie”, segment „Tylko dziś | Na stałe w planie”, „Zamień”.

---

## K. Stany puste i błędy — `11_*`
- **K1 StartBezPlanu:** karta „Zacznijmy od planu” (ikona), „Ułóż plan dla mnie” (główny), „Wybierz gotowy plan” (drugorzędny), „Pusty trening” (link).
- **K2 HistoriaPusta:** ikona wykresu, „Tu pojawi się Twój progres”, opis, „Rozpocznij pierwszy trening”.
- **K3 PierwszyTrening:** podsumowanie pierwszego treningu: ✓ z poświatą, kafelki, „PIERWSZA ODZNAKA · Początek drogi”, notatka „Od następnego razu zobaczysz tu porównanie…”, „Gotowe”.
- **K4 Offline:** ekran serii z małą pigułką u góry „Offline · wszystko zapisuje się na telefonie”. Znika sama po powrocie sieci.
- **K5 SyncBlad:** w Koncie wiersz „Kopia na koncie” z ikoną ⚠ (pomarańczowy kwadrat), „Ostatnio udana: wczoraj 21:14. Dane są bezpieczne na telefonie.”, przycisk „Spróbuj”. Nigdy alert.

---

## L. Personalizacja i warianty — `12_*`
**WibracjeRuch** (D7), **MainJasny** (jasny motyw), **DuzyTekst** (Dynamic Type ~128%: układ się nie łamie), **MainEN** (angielski), **UdostepnijPlan** [M:Udostępnianie] (arkusz: karta planu, QR, „Kopiuj link”, „Wyślij”, „Odbiorca dostaje kopię planu. Twoja historia i wyniki zostają u Ciebie.”), **WatchSolo**.

## M. Panel w przeglądarce — `13_*/PanelWeb.png` (Etap 3)
Okno 1280×800: pasek boczny (Trening, Plan, Historia, Ćwiczenia, Ustawienia), „Plan” z kolumnami dni i kartami ćwiczeń (przeciągnij-upuść), „+ Dodaj”, „Gotowe plany”, „Zapisz zmiany”; po prawej wykres zaznaczonego ćwiczenia i „Ostatnie treningi”; stopka „Zmiany od razu na iPhonie i zegarku”.

---

## R. Ekran główny po swojemu — `18_*`
- **MainEdycja:** „Przywróć · Ekran główny · Gotowe”; opis; karty w trybie edycji (Dzisiejszy trening z kłódką; Cel tygodnia, Waga — Mała; Ten tydzień, Plan — Duża) z „−”, segmentem Mała/Duża i uchwytem; „+ Dodaj kartę” → MainDodajKarte; stopka „Edycję otworzysz też, przytrzymując dowolną kartę na ekranie Trening.” Karty drżą ±1°.
- **MainDodajKarte** (arkusz): „Dodaj kartę”, chipy kategorii (Polecane, Postępy, Ciało, Zdrowie), „✦ Polecane na podstawie tego, z czego korzystasz”, siatka 2-kolumnowa kart z podglądem (64 pt), tytułem, opisem i przyciskiem +/✓; karta wymagająca modułu: dopisek „Włączy też moduł …”.
- **MainWlasny:** wynik — pod kartą Dziś 2 małe karty obok siebie (Cel tygodnia z pierścieniem, Waga z wykresem), dalej Ten tydzień, Plan, na dole pigułka „⠿ Dostosuj ekran”.
- Katalog kart ekranu głównego i zasady: docs/06 §4.

## S. Inteligentne podpowiedzi — `21_*`
- **S1 MainPowrot:** na karcie Dziś: „ostatnio 16 dni temu” + linijka w karcie „✦ Powrót po przerwie: dziś ciężary o 15% lżej · Zmień”.
- **S2 MainPrzesun:** pod tygodniem karta-linijka „W poniedziałek nie było Góry. Zrobić ją dziś, a resztę przesunąć o dzień?” [Przesuń] [Zostaw].
- **S3 SeriaWykres:** pod notatką maszyny mini wykres 5 punktów + „+5 kg / 5 treningów” (zielony).
- **S4 PropozycjaLzejszy:** karta w Propozycjach.

## T. Suplementy i Moje przepisy — `19_*`
- **Suplementy** [M] (zakładka 4): data, „Suplementy”, „+” → SuplementDodaj. Karta hero z pierścieniem „2/3”, „Został magnez · wieczorem, ok. 21:00”, „Kreatyna 12 dni z rzędu”. Grupy wg pory: RANO 8:00, Z OBIADEM, WIECZOREM 21:00 — wiersze (skrót w kolorowym kwadracie, nazwa, dawka, „wzięte 8:04”, przycisk ✓ 34 — odhaczenie jednym dotknięciem z animacją i haptyką). „Ostatnie 7 dni” (słupki dni), linijka „Kreatyna skończy się około 23 grudnia”. Wiersz → SuplementSzczegoly.
- **SuplementSzczegoly:** „Edytuj”, nagłówek (kwadrat „Cr”, nazwa, dawka/pora), kafelki „Z rzędu 12 dni”, „W tym miesiącu 26 z 28”, kalendarz 4 tygodni (kropki ✓), OPAKOWANIE (zostało ok. 24 porcji, przypomnij gdy się kończy), NOTATKA.
- **SuplementDodaj** (arkusz): nazwa z podpowiedziami (chipy), dawka + jednostka (g/mg/kaps.), KIEDY (chipy pór), DNI (Codziennie | Dni treningowe | Wybrane), OPCJONALNIE (Przypomnienie — domyślnie wyłączone, Porcji w opakowaniu).
- **Przepisy** [M]: „Moje przepisy”, „+”, wyszukiwarka, chipy kategorii, „✦ PO DZISIEJSZYM TRENINGU · DUŻO BIAŁKA” (duża karta), „Wszystkie · 12 przepisów” siatka 2-kolumnowa (karty z miękkim gradientem jako tło zdjęcia, gdy brak zdjęcia; ikona w szklanym kółku).
- **PrzepisSzczegoly:** duże tło-zdjęcie z gradientem do czerni, „Edytuj”, eyebrow „PO TRENINGU · 25 MIN”, tytuł, makro na porcję (kcal, białko, węgl., tłuszcz), Składniki ze stepperem porcji (ilości przeliczane) i odhaczaniem, Przygotowanie (kroki numerowane), „▶ Tryb gotowania”.
- **PrzepisGotowanie:** „Zakończ”, „ekran nie gaśnie”, paski kroków, „Krok 2 z 3”, tekst kroku 32/700, minutnik z pierścieniem (z liczb w kroku, np. „7 minut”), „DO TEGO KROKU” składniki, „Wstecz” / „Następny krok”.
- **PrzepisDodaj:** „Anuluj · Nowy przepis · Zapisz”, dodaj zdjęcie, „✦ Wklej przepis z tekstu, a ułożę składniki i kroki”, nazwa, kategoria, czas, porcje, składniki, „+ Składnik”.

## U. Poprawki, pomoc, konto — `20_*`: TreningPoprawka (C3), BibliotekaBrak (pole „hip thrust smith”, „Nie ma tego w bazie”, „Dodaj „Hip thrust smith”” → WlasneCwiczenie z wypełnioną nazwą, NAJBLIŻSZE W BAZIE), UsunKonto (D13), Pomoc (D14).

## V. Animacje — `22_*/AnimacjeSpec.png` (docs/10). Plansza jest animowana w HTML — otwórz `AnimacjeSpec.html` w przeglądarce.

## W. Historia i Plan po swojemu — `23_*`, `24_*`: opisane w C1, C6, B1–B3.
