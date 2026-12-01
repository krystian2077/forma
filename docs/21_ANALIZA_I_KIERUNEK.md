# 21 — Analiza rynku i kierunek rozwoju

Stan na 1.12.2026. Podstawa: 16 apek konkurencyjnych (strony, pomoc, opisy w App Store), 11 210 recenzji z App Store (US, GB, PL), wytyczne Apple i dokumentacja Expo, przegląd badań, audyt kodu Formy, 9 450 wywołań generatora planów, przegląd 163 ćwiczeń i 10 planów.

**To propozycje, nie decyzje.** Każda wchodzi dopiero po zgodzie Krystiana i dostaje numer w docs/02.

Oznaczenia: ✅ sprawdzone w kodzie po raporcie · 📊 policzone · 🔬 badania · 💬 pojedyncze opinie · ⚠️ niesprawdzone.

## 1. Wnioski w dziesięciu zdaniach

1. Ludzie kochają w takich apkach przede wszystkim prostotę i szybkość (📊 2542 pochwały), potem wykresy (1927).
2. Odchodzą przez cenę i blokady (572 niskie oceny), awarie (282), zegarek (269), zmianę układu po aktualizacji (215) i utratę danych (157, z czego ok. 60% trafnych).
3. Niszowe funkcje (RIR, talerze, L/P, ustawienia maszyn) rzadko psują oceny; chwalą je zadowoleni. Najpierw niezawodność, potem dodatki.
4. Forma ma mocny rdzeń: puste pola, offline, propozycje za zgodą, brak opłat. Niczego z tego nie oddajemy.
5. Najsłabsza jest dziś **inteligencja**: generator nie pilnuje czasu, a wykrywanie zastoju myli się niemal zawsze.
6. Baza ćwiczeń jest formalnie czysta, ale płytka: średnio 21 słów opisu i żadnego źródła.
7. Wygląd jest bliski Apple, ale zdradzają go szkło na treści, świecące przyciski, zbyt blade teksty i wykresy, których nie można dotknąć.
8. „Premium Apple” to w połowie system poza apką: ekran blokady, zegarek, Zdrowie. Wymaga płatnego konta Apple Developer.
9. 3.11.2026 Apple zapowiedziało Fitness+ Gym Strength (beta, płatne, iOS 27.3). Odpowiedź: za darmo, własny plan, po polsku, uczciwa historia.
10. Hevy ma już polski, więc sam język nie jest przewagą. Jakość polskich opisów i nazw może nią być.

## 2. Co robi konkurencja

| Pomysł wart nauki (mechanika, nie wygląd) | Skąd |
|---|---|
| Poprzedni wynik obok pola, osobno od wpisywanego | Hevy |
| Planowana wartość jako mały znacznik przy polu | SmartGym, Alpha |
| Jedna przewidziana akcja pod Double Tap i Przyciskiem czynności | SmartGym |
| Odznaczenie serii = cofnięcie, bez okna | MacroFactor |
| Zapis serii z ekranu blokady | Hevy |
| Licznik przerwy liczy dalej po zerze | Alpha |
| Brak RIR nigdy nie jest karą | Boostcamp |
| Za duży skok ciężaru → najpierw więcej powtórzeń | RP, MacroFactor |
| Import, który można cofnąć | Hevy |
| Strefa czasowa zapisana z treningiem | Strong |

**Błędy, których nie powtarzamy:** liczby wpisane z góry, które stają się historią; cicha zmiana planu po treningu; zegarek, który zapisuje, ale nie odlicza; blokada historii i wykresów; eksport, którego nie da się wczytać; RIR „wszystko albo nic”; sztywny kalendarz; seria pytań na koniec treningu.

**Luki na rynku (hipotezy):** plan kontra wykonanie wprost, jedno zdanie „dlaczego tyle”, zmiany z cofaniem, zgodność telefonu i zegarka bez zdublowanych serii, pełny import i eksport, dostępność. Żadna z przejrzanych apek nie opisuje wszystkiego za darmo.

Z języków deklarowanych w App Store polski mają tylko Hevy i Alpha Progression.

## 3. Co mówią użytkownicy (📊 11 210 recenzji)

Recenzja może mieć kilka tematów; słowa kluczowe mają ok. ±40% błędu, więc liczy się kolejność. Reddit i sfd.pl odmówiły automatycznego dostępu, więc ich tu nie ma.

| Temat | Niskie / wysokie oceny | Wniosek dla Formy |
|---|---|---|
| Cena i blokady | 572 / 1608 | zostajemy za darmo |
| Awarie | 282 / 330 | E2E i test wznowienia po zabiciu apki |
| Zegarek | 269 / 1255 | dopiero gdy będzie odporny na zerwane połączenie |
| Zmiana układu | 215 / 193 | nie przestawiamy przycisków między wersjami |
| Utrata danych | 157 / 122 | zapis każdej serii od razu (jest), widoczny stan kopii |
| Historia i wykresy | 152 / 1927 | najmocniejszy powód pochwał: dopracować |
| Sztuczna „inteligencja” | 116 / 949 | tylko wyjaśnialna i wyłączalna |
| Natłok | 94 / 164 | moduły i jedna rzecz naraz |
| Brak ćwiczeń, szukanie | 93 / 664 | więcej ćwiczeń i synonimów |
| Timer zawodzi | 52 / 122 | działa w tle i daje się wyłączyć |
| Poprzednie wartości | 39 / 326 | **ryzyko naszych pustych pól**: ostatni wynik ma być jednym spojrzeniem |

Dla kobiet (💬 mało danych): brak ćwiczeń na pośladki (maszyna hip thrust, B-stance RDL), pośladki wrzucane do nóg, domyślnie męska sylwetka. O cykl prosiły dwie recenzje. W Polsce powtarza się prośba o język i pochwała braku nachalności.

## 4. Co mówią badania

| Temat | Co robi apka | Czego nie twierdzi |
|---|---|---|
| RIR | dobrowolny, puste domyślnie, 0/1/2/3/4+; ludzie zaniżają o ok. 0,95 powt. ([Halperin](https://doi.org/10.1007/s40279-021-01559-x)) | że RIR jest dokładny co do połówki |
| Serie na partię | pół serii za mięśnie pomocnicze ([Pelland](https://doi.org/10.1007/s40279-025-02344-w)); 4–9 „działa”, 10–20 „typowy zakres” | że poniżej 10 mięsień nie rośnie |
| Progresja | ciężar albo powtórzenia, oba dobre ([Plotkin](https://doi.org/10.7717/peerj.14142)) | że zmiana ćwiczeń jest konieczna |
| Lżejszy tydzień | tylko propozycja, pół serii; całkowita przerwa pogorszyła siłę ([Coleman](https://doi.org/10.7717/peerj.16777)) | że zwiększa przyrosty |
| Przerwy | 2:00 domyślnie, 3:00 duże boje ([hipertrofia](https://doi.org/10.3389/fspor.2024.1429789), [siła](https://doi.org/10.1007/s40279-017-0788-x)) | że trzeba 6 minut |
| Szacowany maks | 1–10 powt.; suwnicę zawyża o ok. 15% ([Nuzzo](https://doi.org/10.1007/s40279-023-01937-7)) | prawdziwego maksa, porównań między ćwiczeniami |
| Waga | średnia z gładzeniem, porównania co 4 tygodnie; cykl to ok. +0,45 kg wody ([Kanellakis](https://doi.org/10.1002/ajhb.23951)) | że codzienne ważenie jest lepsze |
| Ważenie a psychika | wyłączone domyślnie, bez czerwieni i zieleni, serii, BMI i celu odchudzania; wyniki badań mieszane | że jest bezpieczne dla każdego |
| Obwody | dwa odczyty, co 4 tygodnie; błąd talii w domu ok. 1,9 cm ([pomiar](https://doi.org/10.1186/s12874-016-0150-2)) | przyrostu mięśni z jednej zmiany |
| Nawyk | liczenie postępu pomaga ([Harkin](https://doi.org/10.1037/bul0000025)); „X z 8 tygodni” zamiast zerującej się serii | — |
| Powrót | 14–27 dni: −5–10%; 28–55: −10–15%; ≥56: −20% (liczby własne) | wyliczonej utraty siły |
| Cykl | te same zasady treningu ([przegląd](https://doi.org/10.3389/fspor.2023.1054542)) | treningu „pod cykl” |

**Do poprawy w docs/09:** domyślna przerwa 6:00 nie mieści się w planach 45/60/90; komunikat „za mało dla wzrostu mięśni”; progi 48/72 h „gotowości”; odznaka L/P ≤ 5%; automatyczny cel bez zgody (łamie zasadę 5).

## 5. Inteligencja i plany

### Co jest zepsute
- ✅ **Zastój myli się.** `isBetter` porównuje szacowany maks, a ten powyżej 12 powtórzeń wynosi 0. Przejście z 40 × 15 na 42,5 × 13 → 14 to „zastój”. W symulacji 96–100% osób robiących postęp dostaje fałszywy alarm w ciągu 24 tygodni.
- ✅ **Generator nie liczy czasu.** 48% planów „45 min” ma dzień dłuższy o ponad 5 minut, najgorszy 90 min.
- 📊 **Priorytet pośladków często nic nie zmienia:** 22 z 45 planów na pełnej siłowni są identyczne z planem bez priorytetu.
- 📊 Zero łydek w 54% planów, zero brzucha w 39%; triceps bez własnej pracy; burpee 4 × 4–6 jako „siła”.
- 📊 Brak pytania o poziom: początkujący dostaje sztangę i 5 serii podciągania.
- ✅ Plany obiecują „tydzień 5: +1 seria”, a apka nie czyta `weekly_changes`.
- ✅ Propozycja progresji nie działa z masą ciała; skoki ciężaru są stałe (wznosy 8 → 9 kg to 12%).

### Jak ma działać
Jedna zasada: **zmiana + powód z liczbą + cofnij**, wszystko na telefonie, tylko za zgodą.

| Ostatnie serie robocze | Propozycja |
|---|---|
| wszystkie na górze zakresu, RIR pusty albo ≥ 1 | + jeden krok |
| to samo, ale RIR 0 we wszystkich | jeszcze raz tyle samo |
| krok > 10% ciężaru | najpierw 2–3 powtórzenia więcej |
| w zakresie | ten sam ciężar, +1 powtórzenie |
| najlepsza seria poniżej zakresu dwa razy z rzędu | mniejszy ciężar, najwyżej −10% |
| mniej serii niż w planie | brak wniosku |

- **Krok ciężaru** uczy się z własnych zapisów (maszyny i wyciągi), da się poprawić.
- **RIR w szacowanym maksie:** tylko RIR ≤ 3 i razem ≤ 10 powtórzeń; nigdy nie tworzy rekordu.
- **Zastój:** wyłączyć obecną regułę. Przegląd co 12 tygodni, „od 12 tygodni podobny poziom”, z wyborem: zostaw, zmień zakres, wariant.
- **„Mam 30 minut”:** dziś zostają najważniejsze ćwiczenia, plan bez zmian.
- **Zajęta maszyna:** najpierw „zrób później”, dopiero potem zamiennik według wzorca ruchu i sprzętu.
- **Lżejszy tydzień:** tylko gdy co najmniej 3 ćwiczenia różnych partii spadają dwa tygodnie.
- **Postęp planu:** „Tydzień 5 z 8” w przebytych cyklach, nie w kalendarzu.
- **Generator:** twardy limit czasu, uczciwe „2 × 45 min to 6–8 serii na partię”, prawdziwy priorytet, poziom, osobno łydki, brzuch, ramiona i tylny bark, najwyżej jeden ciężki zawias biodra dziennie.
- **Pomijamy:** ankiety gotowości, ból mięśni, „procent regeneracji”, losowe zmiany, uczenie maszynowe.

**Dowód, że działa:** test na siatce zapytań (czas, priorytet, pary ruchów), wirtualni ćwiczący z ziarnem losowym (fałszywy zastój ≤ 5%), tabela wzorcowa dla każdej reguły.

### Nowe plany
Najpierw: Pośladki 3×; Pośladki i sylwetka 5×; Dom: pośladki z hantlami i gumą 3×; 2 × 45 min; Full body 3 × 30 min. Potem: maszyny bez sztangi 3×; góra/dół siła i sylwetka 4×; siła z akcesoriami 3×. Poprawki: triceps w `upper_lower_4`, odwodzenie w `glutes_legs_upper_4`, drugie wiosłowanie w `home_dumbbells_3`.

## 6. Ćwiczenia

163 dziś → **ok. 320 do App Store → 380–400**. Więcej pogarsza szukanie; każdy może dodać własne. Lista 247 propozycji: [research/brakujace_cwiczenia.md](research/brakujace_cwiczenia.md) (mięśnie w niej to szkic, bez źródeł).

- **Schemat v2:** ustawienie, oddech, zakres ruchu, błąd i poprawka, bezpieczeństwo, łatwiej, trudniej, wzorzec ruchu, źródła, przegląd.
- **Stany:** szkic → ze źródłami → sprawdzone własnoręcznie → sprawdzone przez trenera. Edycja unieważnia przegląd (skrót treści).
- **Reguła:** mięsień główny wymaga dwóch niezależnych źródeł albo badania przyrostu. Brak źródła = brak zdania.
- **„Sprawdzone” napiszemy dopiero, gdy sprawdzi je trener.** Do tego czasu „opracowane na podstawie podanych źródeł”.
- **Licencje:** piszemy własny tekst z faktów; bez kopiowania i tłumaczenia. Nie używamy zdjęć z free-exercise-db (nieznane pochodzenie; docs/11 do poprawy) ani MuscleWiki. Repo nie ma pliku LICENSE.
- **Do poprawy od ręki:** `prone_y_raise` (mięsień), `farmers_walk` (nie zapisuje ciężaru), `push_up` i podobne (bez dokładania ciężaru), `wall_lateral_hold` (strona), asekuracja w `bench_press`, `back_squat` i `smith_squat`, `towel_row`.
- **Nazwy:** polska opisowa i siłowniana obok siebie, 5–8 synonimów.

## 7. Wygląd i dotyk

| Zmiana | Dlaczego |
|---|---|
| Kontrast tekstu min. 4,5:1, także biały na akcencie | `#636366` na karcie ma 3,02 |
| Duży tekst do 200% bez limitów | warunek etykiet dostępności Apple |
| Prawdziwe szkło (`expo-glass-effect`), tylko na paskach i kontrolkach | HIG: nie w treści |
| Przycisk bez poświaty i gradientu, jedna poświata na karcie Dziś | wygląda na 2018 |
| Wykres: wartości osi, przeciąganie palcem, jedno zdanie wniosku | Historia to główny powód pochwał |
| Mniej animacji wejścia, więcej przejść stanu | ruch ma coś znaczyć |
| Klawiatura, etykieta przycisku i rekord bez skoków | braki wobec docs/10 |
| Rekord widoczny przy zapisie serii (linijka, bez okna) | docs/09 §1, dziś tylko w podsumowaniu |
| Systemowa czcionka na próbę w osobnej gałęzi | obecna najmocniej zdradza „nie-Apple” (opinia) |
| Systemowe zakładki i nagłówki | prawdziwe szkło i zachowanie iOS 27 |
| Tryb „Spokojne” naprawdę spokojny | dziś działa jak „Bez” |

Trzy ostatnie przed wyjęciem z szuflady sprawdzamy na iPhonie, bo odwracają ADR 0018, 0020 i 0021.

## 8. Układ po zmianach (prostota)

- **Trening:** dziś, tydzień, waga (gdy włączona). Nic więcej domyślnie.
- **Ekran serii:** jedna linijka kontekstu naraz, ostatni wynik zawsze widoczny, RIR w miejscu „Jak ostatnio” po wpisaniu powtórzeń. Przerwa zwinięta do paska, nie pełny ekran.
- **Historia:** „Ten tydzień” jednym zdaniem → treningi z partiami i szukaniem → wykresy → kalendarz.
- **Plan:** lista, postęp planu, propozycje.
- **Ja:** Ciało (waga, obwody), rekordy, przepisy.

**Zasada dopuszczenia nowej rzeczy:** wyłączona domyślnie albo zmniejsza liczbę dotknięć; nie przesuwa przycisków, które już znasz.

| Zadanie | Dotknięć dziś | Cel |
|---|---|---|
| Zapis wagi | 3 + regulacja po 0,1 kg | 1 + wpis (powiadomienie, karta) |
| Taka sama seria | 2 | 1, jeśli ktoś włączy |
| Ta sama seria z timerem | 3 | 2 |
| Poprawka serii | 5 | 3–4 |
| Postęp innego ćwiczenia | 3 | 1 z ekranu serii |
| Stary trening | 2 + miesiące | 2 (szukanie) |
| Serie na partię w tym tygodniu | 3 | 1 |

## 9. Niedokończone w Formie

Ekrany makiety: 56 gotowych, 33 częściowo, 21 brakuje (zegarek 7, system 4, panel www 1, reszta w apce). Tylko obecność w kodzie, bez porównania pikseli.

**Bez konta Apple i nowych bibliotek:** powiadomienie o końcu przerwy; ustawienia, których nikt nie czyta (widok startu, ostatni wynik, typ ćwiczenia, dźwięki, ikona); postęp planu; „Dobrane dla Ciebie”; jednostki lb; języki i formaty dat; ekran Dostępność; rekordy czasu i dystansu; nachylenie i poziom cardio; import CSV; lżejszy tydzień; udostępnianie planu (serwer gotowy); ekran Ciało.
**Z nową biblioteką:** zdjęcia sylwetki i przepisów.
**Z kontem Apple:** widżety, Live Activity, skróty, Zdrowie, wpis głosem, zegarek, TestFlight.
**Błędy:** ✅ dzień z dwoma treningami otwiera tylko pierwszy; ✅ zamiana znika po pierwszej serii; ✅ przerwa zasłania klawiaturę po każdej serii; ✅ suplement przy zerowym zapasie oddaje jedną porcję; wydajność nigdy niezmierzona na iPhonie.

## 10. Proponowana kolejność

| # | Etap | Co wchodzi | Wymaga |
|---|---|---|---|
| 0 | Test na iPhonie | część A listy z docs/16 | Krystian |
| 1 | **Naprawy zaufania** | wyłączenie fałszywego zastoju, błędy z §9, powiadomienie końca przerwy, rekord przy serii, ostatni wynik zawsze widoczny | — |
| 2 | **Ciało** | poranna waga, powiadomienie z wpisem, średnia, obwody | migracja |
| 3 | **RIR i progresja** | moduł RIR, nowe reguły, kroki ciężaru | — |
| 4 | **Generator i plany v2** | czas, poziom, priorytet, nowe plany, „Mam 30 minut”, postęp planu | treści |
| 5 | **Wygląd** | kontrast, duży tekst, szkło, przyciski, wykresy, przejścia | próba na iPhonie |
| 6 | **Ćwiczenia v2** | schemat, poprawki, opisy ze źródłami, partie po ok. 25 | trener (koszt) |
| 7 | **Historia i bilans** | „Ten tydzień”, szukanie, partie, mapa, zakresy; import; udostępnianie planu | — |
| 8 | **System Apple** | widżety, Live Activity, skróty, Zdrowie | konto Apple |
| 9 | **Zegarek i głos** | | konto Apple |
| 10 | **App Store** | angielski, etykiety dostępności, polityka, przegląd | konto, decyzje |

Etapy 4 i 6 mogą iść równolegle, bo opisy powstają partiami.

## 11. Decyzje dla Krystiana

1. Domyślna przerwa: 6:00 (D-07) czy 2:00/3:00 zależnie od ćwiczenia? **Polecane: 2:00/3:00**, ustawienie osobiste zostaje.
2. Skala RIR: 0–4+ (badania) czy 0–5+ (znana z innej apki)? **Polecane: 0–4+.**
3. Trener do opisów: szacunkowo 25–40 godzin dla ok. 300 ćwiczeń. Kto i kiedy?
4. Konto Apple Developer: bez niego etapy 8–10 stoją.
5. Licencja repozytorium i treści.
6. „Wypełnij i zapisz” jednym dotknięciem jako opcja (domyślnie wyłączona)?

## 12. Czego nie wiemy

Niczego nie uruchomiono na iPhonie ani w apkach konkurencji; liczby dotknięć są z kodu i dokumentacji. Część stron (Hevy, RP, Fitbod) znana tylko z wyciągów wyszukiwarki. Plany oceniła analiza, nie trener. Symulacje mają proste założenia. Progi bez źródła to wybór projektowy. Źródła prawne czytane bez prawnika.
