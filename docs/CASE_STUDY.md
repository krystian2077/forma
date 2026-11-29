# Studium przypadku (notatki na bieżąco)

## Sesja 1: fundament
- **Krój, którego nie da się włączyć.** Makieta używa cv11, a React Native nie potrafi włączyć tej cechy. Zamiast zaakceptować inny wygląd, skrypt robi z niej domyślne znaki kroju (ADR 0018).
- **Test, który przechodził z niewłaściwego powodu.** Reguła architektury blokowała za dużo, a test sprawdzał tylko, że blokuje.
- **Paleta kontra dostępność.** Policzenie kontrastu pokazało, że zaakceptowana paleta nie spełnia własnego wymogu. Kolory zostały, ale test nie pozwoli ich pogorszyć.
