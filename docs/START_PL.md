# Forma — paczka startowa dla Claude Code

Ten folder to kompletna dokumentacja aplikacji Forma, przygotowana tak, żeby Claude Code mógł ją zbudować i wiernie odwzorować makietę.

## Od czego zacząć (Krystian)

1. Przeczytaj `docs/00_JAK_ZACZAC.md`. Tam jest instalacja na Windowsie, konta (Apple Developer, Expo) i dokładnie, co zrobić przed pierwszą sesją.
2. Otwórz `makieta/index.html` w przeglądarce. To galeria wszystkich 110 ekranów.
3. Uruchom Claude Code w tym folderze (`D:\forma`) i wklej prompt **Sesji 1** z `docs/14_PROMPTY_SESJI.md`.
4. Każdą kolejną sesję zaczynaj promptem z `docs/14_PROMPTY_SESJI.md`, a kończ komendą `/koniec-sesji`.

## Co jest w środku

```
D:\forma
├── CLAUDE.md                  ← Claude Code czyta to automatycznie przy każdej sesji
├── README.md                  ← ten plik
├── .claude/commands/          ← własne komendy: /sesja, /porownaj, /koniec-sesji, /przeglad-jakosci, /przeglad-kodu, /nowy-modul
├── docs/                      ← cała dokumentacja (00–20)
└── makieta/
    ├── index.html             ← galeria ekranów
    ├── Forma_makieta.pdf      ← PDF ze wszystkimi ekranami
    └── ekrany/NN_obszar/      ← PNG (obraz) + HTML (dokładne style) każdego ekranu
```

Kod aplikacji powstanie w tym samym folderze (`apps/`, `backend/`, `content/`, `packages/`), zgodnie z `docs/08_ARCHITEKTURA_I_STACK.md`.

## Kolejność dokumentów

Jeśli chcesz wszystko zrozumieć sam: 01 (produkt) → 02 (decyzje) → 17 (zasady inżynierskie) → 03 (design) → 04 (ekrany) → 13 (plan budowy). Reszta to dokumentacja techniczna dla Claude Code.

Uwaga: ten README jest dla Ciebie. W Sesji 1 Claude Code przygotuje osobny, angielski README repozytorium jako stronę projektu do portfolio (docs/17 §15). Ten plik przeniesiono wtedy z korzenia do `docs/START_PL.md`.
