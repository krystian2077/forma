# 22 — Koncepcja: co ma być w Formie, czego nie ma nigdzie

Stan na 1.12.2026. Łączy docs/21, osiem dalszych badań i symulacje na prawdziwym kodzie. **Propozycja do akceptacji.** Podgląd: [makieta/koncepcja/index.html](../makieta/koncepcja/index.html).

Oznaczenia: ✅ uruchomione i potwierdzone · 📊 policzone w symulacji · 🔬 badania · 💬 opinie · ⚠️ niesprawdzone.

## 1. Jedno zdanie

**Forma pamięta za Ciebie, mówi jedną rzecz naraz i wybacza z założenia.**

Pod spodem jest jeden silnik, który zna wszystko naraz, i jeden sędzia, który wybiera jedną decyzję z jednym powodem. Na wierzchu jest jeden przycisk i jedna linijka.

## 2. Czego nie robi nikt (z przejrzanych apek)

„Nie znaleźliśmy” nie znaczy „nie istnieje”. Każdy pomysł z osobna da się skopiować; trudna do skopiowania jest całość: zgodność, poprawność, treść i własna historia człowieka.

| # | Co | Człowiek widzi | Dlaczego inaczej |
|---|---|---|---|
| 1 | **Wiadomość na następny raz** | „Pauza na górze, łokcie o ławkę.” od Ciebie, z piątku | rada pochodzi od Ciebie, a nie od maszyny |
| 2 | **Linijka dnia** | zawsze jedna rzecz: waga, powrót, rekord, jutro | jedyne miejsce, które się zmienia; „dlaczego to widzę”, przypnij, wyłącz |
| 3 | **Jeden plan dnia** (sędzia) | jedna decyzja, jeden powód z liczbą, cofnij | ekrany nigdy sobie nie przeczą |
| 4 | **Wersja minimum** | „Dziś minimum: 3 ćwiczenia. To też pełny trening.” | sam z góry mówisz, co wystarczy |
| 5 | **Przerwa i powrót** | „Plan czeka. Wróć, kiedy chcesz.” / „Dobrze, że jesteś.” | odpoczynek jest stanem, nie porażką; bez serii do stracenia |
| 6 | **Układ w czasie** | „W 45 minut mieści się 8 serii na plecy zamiast 10.” | apka mówi, czego nie da rady |
| 7 | **Moje miejsca i moje słowa** | „Tu zapamiętane: siedzisko 4.” / „ta od pleców” | bez GPS; nazwy w plikach zostają obie |
| 8 | **Księga pierwszych razów** | „Pierwszy raz 60 kg: 14 marca, ‘lekko!’” | biografia zamiast punktów |
| 9 | **Uczciwe „nie wiem”** | „Za wcześnie, żeby powiedzieć.” | apka umie milczeć |
| 10 | **Ruch rysowany z kątów stawów** | każda pozycja z danych, nie z filmu | lekkie, własne, do dopracowania |

**Odrzucone mimo pokusy:** serie dni, maskotka, czat AI, wynik gotowości, samoukładający się ekran, ankieta nastroju, feed, poziomy, filmy kupione, generowane obrazy ćwiczeń.

## 3. Jeden silnik

```
FAKTY → STAN → KANDYDACI → SĘDZIA → DYREKTYWA DNIA
serie    siła    ciężar      priorytety   trening, linijka,
plan     objętość objętość   jeden powód  propozycje, powód
sprzęt   tempo   dobór       cofnij
prośby   tryb    czas
```

- **Tryb jest jeden:** zwykły, powrót albo lżejszy tydzień. Sam typ wyklucza większość sprzeczności.
- **Kolejność:** ograniczenia i sprzęt → prośba na dziś → powrót → lżejszy tydzień → czas → zajęta maszyna → progresja → zamiana na stałe → przegląd.
- **Jeden zegar** dla generatora, treningu i „Mam 30 minut”. W pierwszej wersji prototypu dwa zegary przycinały 46% dni.
- Wszystkie ekrany czytają tylko dyrektywę.

📊 Prototyp: po poprawkach 65 520 symulowanych dni, w tym 43 680 na świeżych losach, zero naruszeń. Pierwsza wersja miała 1 858. Niezależne reguły (odtworzone z docs/09, nie dzisiejszy kod) przeczyły sobie w 26% dni. Celowe zepsucie w 10 miejscach wykryto 10 razy.

### Co wygrało i co przegrało
| Budujemy | Dowód 📊 |
|---|---|
| Tabela progresji | w zakresie 90% wobec 86% dziś; po przerwie 89% wobec 66% |
| Generator z twardym czasem | przekroczenia 28% → 0%; priorytet bez skutku 115 → 12 z 270; cena: 2% planów łamie inną regułę (45 min sylwetka: 18%) |
| „Mam 30 minut” | użyteczność 0,79 wobec 0,72 i 0,71 |
| Krok ciężaru z własnych zapisów | tylko maszyny i wyciągi, 99% trafnych, gdy się odezwie |
| Kolejka po opuszczonym dniu | 93% zrobionych wobec 66–68% przy sztywnym kalendarzu |
| Średnia ważona wagi | prostsza i lepsza niż filtr Kalmana (0,28 wobec 0,31) |

| Odrzucamy | Dlaczego 📊 |
|---|---|
| Model siły Kalmana jako podstawa | 1,07 wobec 1,04 prostej średniej |
| RIR w tym modelu | pogarsza |
| Prognoza zamiast tabeli | więcej za łatwych serii, mniej siły |
| Ciężar z podobnych ćwiczeń | błąd 12–24% |
| Uczenie długości przerw z obserwacji | myli skutek z przyczyną |
| Diagnoza zastoju | fałszywa u 94–100% osób robiących postęp |
| Rekord e1RM jako „postęp” | pojawia się u 73–99% osób bez postępu |

Przegląd 12-tygodniowy wymaga jeszcze zaostrzenia: przy poprawiającej się technice mylił się w 18–29%.

## 4. Symulacja prawdziwej apki

Kod: `apps/mobile/simulation` (prawdziwa baza, zapis, plan, propozycje; bez ekranów, sieci i iPhone'a).

### 300 osób × 26 tygodni
Różnią się postępem, regularnością, siłą, dniami, czasem, celem, priorytetem, sprzętem, ograniczeniami, odpowiadaniem na propozycje, przerwą (0–70 dni), nawykiem (porządek, poprawki, zabijanie apki, pomijanie, chaos), planem, porą i modułami. 55 osób pokrywa każdą parę cech, 245 jest losowych.

**17 883 treningi, 179 636 wpisanych serii, 3 064 zabicia apki w trakcie, 565 poprawek, 1 615 zamian, 2 524 usunięcia z cofnięciem.**

| Sprawdzane | Wynik |
|---|---|
| zapisane = wpisane, także po tygodniach | 0 różnic |
| trening po zabiciu apki taki sam | 0 różnic |
| plan nie zmienia się sam; cofnięcie przywraca | 0 naruszeń |
| historia, rekordy, eksport zgodne | 0 naruszeń |
| nowy plan nie pyta o dni sprzed siebie | 0 naruszeń |
| **zamiennik wymaga sprzętu, którego nie ma** | **471 razy u 58 osób** |
| **„zastój”** | **64% robiących postęp i 71% stojących**: nie odróżnia |
| **skok ciężaru ponad 10%** | **24% propozycji** |
| **proponowany ciężar za duży na zakres** | **9% propozycji** |

Wniosek: **zapis jest solidny, inteligencja nie.**

### Każda odpowiedź w „Plan dla mnie”: 737 280 planów
| Sprawdzane | Wynik |
|---|---|
| awaria, pusty dzień, powtórzone ćwiczenie, brakujący sprzęt, ponad 6 ćwiczeń | 0 |
| dzień dłuższy o ponad 5 min | 29,6% planów (przy 45 min: 50%) |
| dzień dłuższy niż 150% czasu | 44 409 planów |
| priorytet nic nie zmienia | 41,8% |
| zero łydek / zero brzucha | 43,9% / 39,2% |
| liczenie dłuższe niż 0,3 s (PC pod obciążeniem) | 591 |

Ograniczenia („plecy”, „kolana”, „barki”) przepuszczają ćwiczenia, które człowiek by odrzucił (RDL przy plecach, wyciskanie przy barkach); ocena należy do trenera.

### Potwierdzone osobno ✅
- Dwie serie z dwóch urządzeń w tym samym miejscu: w bazie dwie, **na ekranie jedna**.
- „pół szklanki”, „1 1/2 szklanki”, „2-3 ząbki”, „łyżka masła”: ilość 0, nie przelicza się.
- 0,5 łyżeczki soli z 4 porcji na 1: zostaje 0,5 (cztery razy za dużo). „4 osoby” staje się składnikiem, „1 godz 30 min” to 30 minut.

### Czy symulator cokolwiek wykrywa
Celowo zepsuto apkę w 8 miejscach. Wykrył 7: lżej po przerwie, rekord, eksport, cofanie propozycji, dni sprzed planu, zgubioną serię, cofnięcie usunięcia. Nie wykrył wyrzucania treningu zakończonego na pierwszym ćwiczeniu, bo nikt z 12 osób próby tak nie kończył. Do dopisania.

### Czego symulacja nie mówi
Ludzie są wymyśleni. Nie wiemy, czy ktoś pokocha apkę, czy przycisk jest pod kciukiem ani jak działa na iPhonie. To pokaże tylko używanie.

## 5. Ekrany

- **Trening:** data, Dziś (przycisk zawsze w tym samym miejscu), linijka, karty człowieka (do 4), „Dostosuj”. Karty nigdy nie przestawiają się same 🔬.
- **Seria:** ostatni wynik zawsze widoczny, pola puste, przerwa w pasku, zapas po **zapisanej** serii (nie w miejscu „Jak ostatnio”: powtórne dotknięcie trafiałoby w zapas), ± i „Jak 1”, nic się nie przesuwa. Szacunek z modelu dotknięć: +2,5 kg 6 → 2 dotknięcia, nowa L/P 12 → 7.
- **Po treningu:** jedno zdanie, jedna propozycja czekająca w Planie, wiadomość do siebie.
- **Historia:** wniosek zdaniem, mapa z zakresem, lista, reszta kart.
- **Zamiana ćwiczenia** jest najczęstszą prośbą na dwóch największych tablicach z głosami (1,6 tys. i 1 476), wyżej niż RIR: dostępna zawsze, „zrób później” jako pierwsze, pamięta wybór.

## 6. Personalizacja bez chaosu

- Wszystko działa bez ustawiania. Wybór pojawia się w miejscu i po użyciu, nigdy w kreatorze.
- Pięć układów do skopiowania: Prosto, Regularność, Siła, Sylwetka, Całość.
- Do 4 kart na ekran, do 2 dodatkowych pól przy serii, duże przyciski, tryb leworęczny, spokojne liczby, własne nazwy, trzy sylwetki (neutralna domyślnie, bez pytania o płeć).
- Edycja działa na szkicu: Anuluj, Gotowe, cofnij ostatnią zmianę.
- Ton: spokojnie, konkretnie, bez rodzaju, bez wykrzykników, test na zakazane słowa.

## 7. Moduły na poziom wyżej

**Przepisy:** poprawny odczyt polskich miar i odmiany, przegląd przed zapisem, minutniki działające poza ekranem, import z linku, lista zakupów do Przypomnień, 20 własnych przepisów z wyliczonym białkiem (dietetyk). Bez dziennika kalorii.
**Suplementy:** puste dawki (dziś są wpisane z góry), dawka zapisana w dzienniku, zmiana planu nie przepisuje przeszłości, jedno powiadomienie na porę, uzupełnianie 7 dni wstecz, „24 z 28 dni” zamiast serii, karty „Co wiadomo” ze źródłami (dietetyk). Bez kalkulatora dawek i ostrzeżeń o interakcjach.
**Ciało:** waga w powiadomieniu, średnia, obwody; bez celu odchudzania i kolorów oceny. Dane o cyklu: opcjonalny moduł, tylko na telefonie (głosy: 820 i 3 737).
**Ćwiczenia:** schemat v2, źródła, 320 do App Store; domyślnie krótka lista, reszta w szukaniu. Opis „na hantel / łącznie / na stronę” przy ciężarze.
**Grafiki:** nowa mapa mięśni (prototyp), 4 stopnie, dotyk, kreskowanie zamiast samego koloru; pozy z kątów: najpierw 12 na próbę.

## 8. Zaufanie

Najpierw własność danych, potem dodatki: praca **bez konta**, **pełna kopia do pliku i z powrotem**, widoczny błąd zapisu, odrzucone zmiany, bezpieczny start po nieudanej migracji, dziennik zdarzeń serii przed zegarkiem, zgoda na dane wrażliwe, ochrona gałęzi `main`. Dane z Apple Zdrowie w osobnym pliku wyłączonym z kopii iCloud, zanim powstanie Sesja 12.

## 9. Trudność skopiowania

Repozytorium jest publiczne, a wzoru nie da się ochronić. ADR 0024 proponuje MIT, który wprost pozwala kopiować: **nie przyjmować w tej postaci.** Trudne do skopiowania: zgodność całości, sprawdzona polska treść (prawo do bazy danych buduje się fakturami i datami sprawdzeń), jakość, zaufanie, nazwa. Proponowany podział: kod publiczny z wyraźnym „wszelkie prawa zastrzeżone”; nowa treść, ikona i marka prywatnie. **Nazwa „Forma” jest zajęta** przez kilka apek w App Store; potrzebna bardziej charakterystyczna. Patent Fitbod US 12,109,454 B2 do sprawdzenia przed wydaniem w USA. To nie jest porada prawna.

## 10. Kolejność

| # | Etap | Wielkość |
|---|---|---|
| A | **Naprawy:** zastój wyłączony, sprzęt w zamiennikach, dwie serie, przepisy, puste dawki, przycisk i przerwa, kalendarz, zamiana | M |
| B | **Silnik:** wspólny zegar i tryb, sędzia wokół dzisiejszych reguł, potem reguła po regule | L |
| C | **Linijka i ekran główny**, wiadomość na następny raz, przerwa i powrót | M |
| D | **Seria:** paski, ±, ostatni wynik, zapas, cofanie | L |
| E | **Generator i plany v2**, „Mam 30 minut”, wersja minimum | L |
| F | **Ciało:** waga co rano, obwody | M |
| G | **Wygląd:** kontrast, duży tekst, nowa mapa, wykresy | L |
| H | **Zaufanie:** kopia i powrót, bez konta | L |
| I | **Ćwiczenia v2**, przepisy i suplementy v2 | L, trener i dietetyk |
| J | **System Apple, zegarek, sklep** | L, konto |

Każdy etap kończy się symulacją w `apps/mobile/simulation`: zasada, która raz przeszła, ma przechodzić zawsze.

## 11. Sprostowania do docs/21

- Recenzje z kanału RSS App Store (11 210 z docs/21 i 12 019 z badania „za co kochają apki”) zebrano mimo `Disallow: /*/rss/*` w robots.txt Apple. Nie używać ponownie. Główne wnioski potwierdzają źródła zebrane bez RSS.
- Zapas (RIR) po zapisanej serii, nie w miejscu „Jak ostatnio”.
- „Język nie jest przewagą”: sam interfejs nie, ale pełne polskie nazwy, opisy i szukanie tak.
- Cykl: jest popyt, jako moduł opcjonalny.
- Powiadomienie o końcu przerwy wyżej niż Live Activity (685 wobec 88 głosów).
