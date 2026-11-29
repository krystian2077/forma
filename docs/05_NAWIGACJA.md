# 05 — Nawigacja i przepływy

## Zasady

- **Zakładki na dole:** Trening · Plan · Historia · [Suplementy, gdy moduł włączony]. Pływający szklany pasek (docs/03 §6.3).
- **Ja** (profil, ustawienia, konto) — koło w prawym górnym rogu ekranu Trening. Nie jest zakładką.
- Najwyżej **2 poziomy w głąb** od zakładki (zakładka → ekran → szczegół). Głębiej tylko arkusze.
- **Wstecz** zawsze w lewym górnym rogu (koło Glass) + systemowy gest od lewej krawędzi.
- **Arkusze od dołu** dla szybkich, odwracalnych czynności (wybór treningu, waga, dodaj do planu, dodaj kartę, zamień ćwiczenie, nowy suplement). Zamykane gestem w dół. Natywne `formSheet` z detentami (medium/large).
- **Trening** to osobny, pełnoekranowy kontekst nad zakładkami (modal `fullScreenModal`). Zwinięcie zostawia trening aktywny (karta „Trwa trening” + Live Activity).
- Nic nie otwiera się samo. Żadnych alertów systemowych poza naprawdę destrukcyjnymi akcjami — i nawet wtedy arkusz potwierdzenia w stylu Formy, nie `Alert.alert`.
- Głębokie linki (`forma://`): `forma://workout/start`, `forma://workout/today`, `forma://supplements`, `forma://plan/share/<token>` (otwarcie udostępnionego planu).

## Drzewo tras (Expo Router)

```
app/
├── _layout.tsx                    # providers: theme, db, sync, i18n, query, gesture, safe area
├── (auth)/
│   ├── welcome.tsx                # Powitanie
│   └── onboarding/
│       ├── name.tsx               # OnbImie (1/3)
│       ├── start.tsx              # OnbPlan (2/3) – 3 ścieżki
│       ├── quick/index.tsx        # OnbSzybki
│       ├── quick/workout.tsx      # OnbSzybkiTrening
│       ├── templates/index.tsx    # OnbSzablony
│       ├── templates/[id].tsx     # OnbPlanPodglad
│       ├── templates/days.tsx     # OnbPlanDni
│       ├── own/index.tsx          # OnbWlasnyStart
│       ├── own/days.tsx           # OnbWlasnyDni
│       ├── own/exercises.tsx      # OnbWlasnyCwiczenia
│       ├── own/paste.tsx          # OnbWklej
│       ├── own/done.tsx           # OnbWlasnyGotowe
│       └── color.tsx              # OnbKolor (3/3)
├── (tabs)/
│   ├── _layout.tsx                # własny TabBar (szkło), dynamiczna 4. zakładka
│   ├── index.tsx                  # Main (Trening)
│   ├── plan.tsx                   # Plan (+ widok Tydzień w środku)
│   ├── history.tsx                # Historia
│   └── supplements.tsx            # Suplementy [moduł]
├── workout/
│   ├── choose.tsx                 # Wybor (formSheet)
│   ├── session.tsx                # Seria (fullScreenModal) – wszystkie typy serii (R-31)
│   ├── menu / swap / technique / finish / discard / machine.tsx   # arkusze treningu
│   ├── customize.tsx              # Dostosuj podsumowanie (podsumowanie zastępuje trening w session.tsx, R-39)
│   ├── [sessionId]/summary.tsx    # Podsumowanie / PierwszyTrening / OnbZapiszJakoPlan
│   ├── [sessionId]/swap.tsx       # ZamienCwiczenie (formSheet)
│   └── [sessionId]/voice.tsx      # Glos (formSheet) [moduł]
├── plan/
│   ├── edit-sections.tsx          # PlanEdycja
│   ├── day/[dayId].tsx            # EdycjaTreningu
│   ├── generator.tsx              # PlanDlaMnie
│   ├── generated.tsx              # PlanGotowy
│   ├── proposals.tsx              # Propozycje [moduł]
│   ├── programs/index.tsx         # KatalogPlanow
│   ├── programs/[id].tsx          # PlanSzczegoly
│   └── share.tsx                  # UdostepnijPlan (formSheet) [moduł]
├── library/
│   ├── index.tsx                  # Biblioteka (+ tryb wyboru: ?pick=dayId)
│   ├── [exerciseId].tsx           # CwiczenieBiblioteka / Cwiczenie (z historią, gdy robione)
│   ├── add-to-plan.tsx            # DodajDoPlanu (formSheet)
│   └── custom.tsx                 # WlasneCwiczenie (formSheet)
├── history/
│   ├── session/[id].tsx           # SzczegolyTreningu
│   ├── session/[id]/edit.tsx      # TreningPoprawka
│   ├── records.tsx                # Rekordy
│   ├── body.tsx                   # Pomiary [moduł]
│   ├── month.tsx                  # Miesiac [moduł]
│   ├── balance.tsx                # Bilans [moduł]
│   ├── edit-cards.tsx             # HistoriaEdycja
│   ├── add-card.tsx               # HistoriaDodajKarte (formSheet)
│   └── pinned.tsx                 # PrzypnijCwiczenia
├── home/
│   ├── edit.tsx                   # MainEdycja
│   └── add-card.tsx               # MainDodajKarte (formSheet)
├── supplements/
│   ├── [id].tsx                   # SuplementSzczegoly
│   └── new.tsx                    # SuplementDodaj (formSheet; ?id= edycja)
├── recipes/
│   ├── index.tsx                  # Przepisy [moduł]
│   ├── [id].tsx                   # PrzepisSzczegoly
│   ├── [id]/cook.tsx              # PrzepisGotowanie (fullScreenModal)
│   └── new.tsx                    # PrzepisDodaj
├── me/
│   ├── index.tsx                  # Ja
│   └── weight.tsx                 # WagaEdycja (formSheet)
├── settings/
│   ├── index.tsx                  # Ustawienia
│   ├── search.tsx                 # UstawieniaSzukaj
│   ├── training.tsx               # UstawieniaTrening
│   ├── modules/index.tsx          # Moduly
│   ├── modules/[id].tsx           # ModulSzczegoly
│   ├── appearance.tsx             # Wyglad
│   ├── haptics.tsx                # WibracjeRuch
│   ├── reminders.tsx              # Przypomnienia
│   ├── summary.tsx                # Dostosuj
│   ├── watch.tsx                  # UstawieniaZegarek
│   ├── accessibility.tsx          # UstawieniaDostepnosc
│   ├── language.tsx
│   ├── account.tsx                # Konto (+ stan SyncBlad)
│   ├── delete-account.tsx         # UsunKonto
│   └── help.tsx                   # Pomoc
└── (dev)/gallery.tsx              # Galeria komponentów (tylko dev)
```

## Logika startu apki

```
start
 ├─ brak sesji (tokenu) → (auth)/welcome
 ├─ zalogowany, onboarding niedokończony → ostatni krok onboardingu
 ├─ trwa sesja treningowa (status=active w SQLite) → (tabs)/index z kartą „Trwa trening”
 └─ w pozostałych przypadkach → (tabs)/index
        └─ ustawienie „Po otwarciu apki” = Dziś → karta Dziś (bez auto-startu treningu)
```

Uwaga: „Rozpocznij trening od razu otwiera dzisiejszy trening” oznacza, że **przycisk** startu nie pyta o wybór. Apka sama nie startuje treningu po otwarciu.

## Główne przepływy

### Trening (rdzeń)
Main → „Rozpocznij trening” → Seria (ćw. 1) → … zapis serii … → (Timer) → kolejne ćwiczenia → „Zakończ” → arkusz potwierdzenia → Podsumowanie → „Gotowe” → Main (tydzień zaktualizowany, animacja kropki dnia).

### Zmiana treningu
Main → „Inny trening” → Wybor → Seria.

### Przerwany trening
Apka zamknięta / telefon padł → po otwarciu Main z kartą „Trwa trening · 32:14” → „Wróć do treningu” → Seria w tym samym miejscu. Trening otwarty > 6 h bez aktywności: karta „Niedokończony trening z wczoraj” z [Zakończ i zapisz] [Usuń].

### Plan
Plan → dzień → EdycjaTreningu → „+ Dodaj ćwiczenie” → Biblioteka (tryb wyboru) → ćwiczenie → „Dodaj do planu” → DodajDoPlanu → wraca do EdycjaTreningu z nowym ćwiczeniem (animacja wstawienia).

### Gotowy plan dla istniejącego użytkownika
Plan → Gotowe plany → PlanSzczegoly → „Weź dzień” (dodaje dzień do Mojego planu) albo „Użyj całego planu” (archiwizuje obecny plan, historia zostaje).

### Plan dla mnie
Plan → Ułóż plan dla mnie → PlanDlaMnie → PlanGotowy → „Zacznij od poniedziałku” (zastępuje plan, stary do archiwum) albo „Dostosuj”.

### Onboarding
- Ścieżki **Gotowy plan** i **Mój plan:** Powitanie → Apple → Imię (1/3) → Jak chcesz zacząć? (2/3) → kroki ścieżki → Kolor (3/3) → Main.
- Ścieżka **Zacznę od razu:** Powitanie → Apple → Imię → Jak chcesz zacząć? → Co dziś trenujesz? → Trening na teraz → Seria → OnbZapiszJakoPlan → Main. Kroku Koloru tu nie ma (zostaje domyślny niebieski, zmiana w Wyglądzie) — liczy się szybkie wejście w trening.
- Gdy plan jest zaimportowany na konto wcześniej, onboarding kończy się na Imieniu → Kolor → Main (krok „Jak chcesz zacząć?” pomijany, gdy konto ma już plan).

### Personalizacja kart (wszędzie tak samo)
Ekran → „Dostosuj” albo przytrzymanie karty → tryb edycji (drżenie, „−”, uchwyty, Mała/Duża) → „+ Dodaj kartę” → galeria (arkusz) → dotknięcie karty → wraca do edycji z kartą na końcu → „Gotowe”.

### Propozycje
Plan → Propozycje → „Przyjmij” → zmiana w planie, karta zwija się w linijkę „Zmieniono. Cofnij” (10 s) → znika.
