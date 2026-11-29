# Studium przypadku (notatki na bieżąco)

## Sesja 1: fundament
- **Krój, którego nie da się włączyć.** Makieta używa cv11, a React Native nie potrafi włączyć tej cechy. Zamiast zaakceptować inny wygląd, skrypt robi z niej domyślne znaki kroju (ADR 0018).
- **Test, który przechodził z niewłaściwego powodu.** Reguła architektury blokowała za dużo, a test sprawdzał tylko, że blokuje.
- **Paleta kontra dostępność.** Policzenie kontrastu pokazało, że zaakceptowana paleta nie spełnia własnego wymogu. Kolory zostały, ale test nie pozwoli ich pogorszyć.

## Sesja 2: backend
- **Kopia zapasowa, która kasuje dane.** Ćwiczenie odtwarzania pokazało, że telefon po przywróceniu starszej kopii uznałby własne nowsze treningi za usunięte. Kursor dostał `epoch`.
- **Test izolacji, który niczego nie sprawdzał.** Po usunięciu filtra użytkownika z pull testy nadal przechodziły, bo druga osoba nie miała danych. Znalazła to mutacja, nie czytanie kodu.
- **Pętla bez końca, której nie widziało 99% pokrycia.** Przegląd po scaleniu znalazł, że pełne pobranie ponad 500 rekordów po czyszczeniu nigdy się nie kończyło. Każdy warunek był przetestowany, ich połączenie nie.
- **Błąd zdefiniowany tak, by nie istniał.** Zamiast sprawdzać, czy UUID nie należy do kogoś innego, klucz główny zawiera użytkownika.
