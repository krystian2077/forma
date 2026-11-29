# Makieta Formy

- `index.html` — galeria wszystkich 110 ekranów (otwórz w przeglądarce).
- `Forma_makieta.pdf` — te same ekrany w PDF (37 stron).
- `ekrany/NN_obszar/<ID>.png` — obraz referencyjny ekranu (2×, akcent niebieski `#3D7BFF`, tło czarne).
- `ekrany/NN_obszar/<ID>.html` — statyczny HTML ekranu z dokładnymi stylami CSS (wartości px = pt w iOS). Otwierany w przeglądarce pokazuje ekran 1:1.
- `_index.json` — lista obszarów i ekranów (ID → tytuł).

Jak czytać makietę (dla Claude Code):
- Rozmiar ekranu 402 × 874 pt (iPhone 16/17 Pro). Ekrany przewijane są wyższe (np. 1300 pt) — pokazują całą treść.
- Pasek statusu (9:41) i Dynamic Island to rysunek — w apce zapewnia je system.
- Ikony to szkice — w apce używamy SF Symbols (docs/03 §8).
- Dane (imiona, liczby, daty) są przykładowe.
- Kolor akcentu w makiecie jest niebieski; w apce to zmienna (8 kolorów).
- Plansza animacji `22_*/AnimacjeSpec.html` jest animowana — otwórz w przeglądarce.
