# 00 — Jak zacząć (instrukcja dla Krystiana)

Ten dokument jest dla Ciebie, nie dla Claude Code. Przejdź go raz, od góry do dołu.

## 1. Najważniejsza rzecz: Windows a iOS

Aplikacje na iPhone'a buduje się normalnie na Macu w Xcode. Masz Windowsa, więc:

- **Kod apki (React Native/Expo, TypeScript) piszesz i uruchamiasz na Windowsie** normalnie.
- **Build iOS robi chmura Expo (EAS Build)** — to Mac w chmurze. Działa z Windowsa jedną komendą.
- **Testujesz na swoim iPhonie** przez tzw. development build (Twoja własna wersja apki z szybkim przeładowaniem kodu) i przez TestFlight (wersja dla testerów).
- **Nie masz symulatora iOS.** Wszystko sprawdzasz na prawdziwym telefonie. To nawet lepiej dla apki premium.
- **Zegarek (Apple Watch), widżety i Live Activity to kod Swift.** Da się go zbudować przez EAS, ale bez Maca nie da się go wygodnie debugować. Dlatego w planie budowy zegarek jest w Etapie 2. Przed tym etapem rozważ: pożyczony Mac, Mac mini (najtańszy działa), albo Mac w chmurze na godziny (np. MacinCloud). Rdzeń apki (Etap 0–1) robisz w całości na Windowsie.

## 2. Konta (zrób przed pierwszą sesją)

| Konto | Po co | Koszt |
|---|---|---|
| **Apple Developer Program** (developer.apple.com) | instalowanie buildów na iPhonie, TestFlight, Zaloguj się przez Apple, App Store | 99 USD rocznie |
| **Expo** (expo.dev) | EAS Build (budowanie iOS w chmurze), aktualizacje | darmowy plan wystarczy na start (ma limit buildów w miesiącu) |
| **GitHub** | repozytorium | masz |
| **Hosting backendu w UE** | API i baza PostgreSQL | np. Railway (region w Europie) albo Hetzner (Niemcy). Na start kilka–kilkanaście USD/mies. |
| **Sentry** (sentry.io) | zgłaszanie awarii | darmowy plan |

Apple Developer zakłada się 1–2 dni (weryfikacja). Zrób to jako pierwsze.

## 3. Instalacja na Windowsie

W PowerShell:

```powershell
# Node.js LTS (jeśli nie masz) — https://nodejs.org
node -v

# Python 3.12+ i uv (menedżer pakietów Pythona)
winget install astral-sh.uv
uv --version

# Git
git --version

# Narzędzia Expo
npm install -g eas-cli
eas login

# Claude Code — masz już zainstalowany; aktualizacja: claude update

# Docker Desktop (do lokalnego PostgreSQL) — https://www.docker.com/products/docker-desktop
```

Na iPhonie: włącz **Tryb dewelopera** (Ustawienia → Prywatność i ochrona → Tryb dewelopera). Pojawi się po pierwszej instalacji development buildu.

## 4. Jak pracować z Claude Code w tym projekcie

Lubisz długie sesje, więc plan budowy jest podzielony na **duże sesje** (każda to kilka godzin pracy Claude Code). Każda ma gotowy prompt startowy.

1. Otwórz terminal w `D:\forma` i uruchom `claude`.
2. Wklej prompt sesji z `docs/14_PROMPTY_SESJI.md`.
3. Claude Code najpierw przeczyta dokumenty i pokaże plan. **Przeczytaj plan i zaakceptuj** (albo popraw).
4. Pozwól mu pracować. Gdy pyta o zgodę na komendy, czytaj, co robi.
5. W trakcie, po każdym większym kawałku, sprawdzaj apkę na iPhonie.
6. Na końcu wpisz `/koniec-sesji` — Claude zaktualizuje dziennik postępu i zrobi commit.

**Wskazówki:**
- Gdy sesja robi się bardzo długa i Claude zaczyna gubić wątek, zakończ ją `/koniec-sesji` i zacznij nową tym samym promptem z dopiskiem „kontynuuj od miejsca w docs/16_POSTEP.md”.
- Zrzuty ekranu z iPhone'a przeciągaj do okna Claude Code i pisz: „porównaj z makieta/ekrany/01_Trening/Seria.png i popraw różnice”. To najszybszy sposób na dopracowanie wyglądu.
- Używaj trybu planowania (Shift+Tab) przy dużych zmianach.
- Nie pozwalaj na „tymczasowe” ekrany. Każdy ekran ma od razu wyglądać jak w makiecie.

## 5. Pierwsza sesja — co się wydarzy

Sesja 1 (prompt w `docs/14`) zakłada monorepo, konfiguruje Expo z TypeScriptem, wpisuje tokeny designu, fonty Inter, pasek zakładek i ekran „Galeria komponentów” (wszystkie przyciski, karty, przełączniki w stylu Formy). Na koniec zrobisz pierwszy development build:

```powershell
cd apps\mobile
eas build -p ios --profile development
```

EAS zapyta o konto Apple i sam utworzy certyfikaty. Po ok. 15–25 minutach dostaniesz link/QR do instalacji na iPhonie. Potem:

```powershell
npx expo start
```

i otwierasz apkę na telefonie. Zmiany w kodzie widać od razu.

**Kiedy trzeba zrobić nowy build?** Tylko gdy dochodzi biblioteka z kodem natywnym albo zmienia się konfiguracja (`app.config.ts`). Zwykłe zmiany w TypeScripcie nie wymagają buildu.

## 6. TestFlight dla testerów (po Etapie 1)

**Zanim zaczniesz (robisz Ty, raz):**
1. Konto Apple Developer (99 USD rocznie) i `eas login`.
2. Serwer pod publicznym adresem HTTPS (staging z docs/08). Bez niego tester się nie zaloguje. Adres: `eas env:create --name EXPO_PUBLIC_API_URL --environment production`.
3. App Store Connect → Apps → „+” → nowa aplikacja z identyfikatorem `pl.krystianpotaczek.forma`.
4. Polityka prywatności pod publicznym adresem (wymagana już przy zewnętrznych testerach).

**Build i wysyłka (z katalogu `apps/mobile`):**

```powershell
eas build -p ios --profile production
```

```powershell
eas submit -p ios --latest
```

**W App Store Connect:** Twoja aplikacja → TestFlight → poczekaj na „Ready to Submit” (kilka–kilkanaście minut) → Testowanie wewnętrzne → „+” przy grupie → dodaj osobę (musi mieć rolę w Users and Access) → zaznacz build. Osoba dostaje e-mail, instaluje aplikację TestFlight i w niej Formę. Tester zewnętrzny nie potrzebuje roli, ale pierwszy build przechodzi krótką recenzję Apple.

**Przed wysłaniem przejdź scenariusze z docs/15 §3.**

## 8. Podgląd lokalny na każdym etapie

Masz trzy sposoby podglądu. Główny to Twój iPhone.

| Sposób | Kiedy | Co widać | Ograniczenia |
|---|---|---|---|
| **iPhone + development build** (`npx expo start`) | od pierwszego buildu do końca | prawdziwa apka: animacje 120 Hz, haptyka, szkło, natywne kontrolki, SF Symbols | nowy build EAS tylko po dodaniu biblioteki natywnej |
| **iPhone + Expo Go** (darmowa apka z App Store) | tylko na samym początku, zanim dojdą biblioteki natywne spoza Expo Go | szybki podgląd bez buildu i bez konta Apple Developer | nie obsługuje własnego kodu natywnego (widżety, zegarek, część modułów) |
| **Przeglądarka na Windowsie** (`npx expo start --web`) | szybkie sprawdzenie układu i logiki | przybliżony wygląd | brak szkła, haptyki, SF Symbols, natywnych kontrolek — **nie oceniaj na tym wyglądu** |

### Codzienny podgląd (po pierwszym buildzie)

```powershell
# terminal 1 — backend (od Sesji 2)
cd D:\forma
pnpm dev:api          # PostgreSQL w Dockerze + Django na http://localhost:8000 (docs API: /api/v1/docs)

# terminal 2 — aplikacja
pnpm dev:mobile       # Metro + QR; otwórz apkę Forma (development build) na iPhonie
```
Albo jedną komendą `pnpm dev` (oba naraz). Zmiany w kodzie pojawiają się na telefonie po zapisaniu pliku (Fast Refresh).

**iPhone musi widzieć komputer:** ta sama sieć Wi-Fi. Jeśli nie łączy się (sieć firmowa, zapora) — `pnpm dev:mobile --tunnel`.
**Backend z telefonu:** `localhost` na iPhonie to telefon, nie komputer.

1. Docker Desktop włączony, zainstalowany [uv](https://docs.astral.sh/uv/). Potem `pnpm dev:api`. PostgreSQL działa na porcie 5434 (5432 zajmuje lokalna instalacja).
2. IP komputera: `ipconfig` → „IPv4 Address” karty Wi-Fi.
3. Zapora (PowerShell **jako administrator**, raz):
   ```powershell
   New-NetFirewallRule -DisplayName "Forma API" -Direction Inbound -Protocol TCP -LocalPort 8000 -Profile Private -Action Allow
   ```
   Reguła działa tylko w sieci prywatnej (Ustawienia → Sieć → Właściwości). W publicznej Windows pyta o zgodę osobno dla Pythona i Node.
4. Sprawdź w Safari na iPhonie: `http://<IP-komputera>:8000/api/v1/docs`.
5. Adres API apka bierze z adresu Metro, więc lokalnie nic nie ustawiasz. Wyjątek: przy `--tunnel` podaj `EXPO_PUBLIC_API_URL` w `apps/mobile/.env.local`.

### Pierwszy podgląd bez kont (Sesja 1)

1. Zainstaluj **Expo Go** z App Store (wersja dla SDK 58).
2. `pnpm install`, potem `pnpm dev:go`, i zeskanuj QR aparatem iPhone'a.
3. Galeria komponentów: przytrzymaj dowolną zakładkę.

### Pierwszy development build (gdy są konta Apple Developer i Expo)

```powershell
cd D:\forma\apps\mobile
pnpm dlx eas-cli login
pnpm dlx eas-cli init
pnpm dlx eas-cli device:create
pnpm dlx eas-cli build -p ios --profile development
```

`eas init` poda identyfikator projektu. Przy dynamicznym `app.config.ts` trzeba go tam wpisać ręcznie (`extra.eas.projectId`). Po instalacji buildu włącz Tryb dewelopera na iPhonie i uruchom `pnpm dev:mobile`.

### Telefon nie łączy się z komputerem

1. Ta sama sieć Wi-Fi, bez sieci dla gości i VPN.
2. Zapora Windows: zezwól Node.js w sieci prywatnej (port 8081).
3. iPhone: Ustawienia → Prywatność → Sieć lokalna → włącz dla Expo Go albo Formy.
4. Nadal nic: `pnpm dev:go --tunnel` albo `pnpm dev:mobile --tunnel` (Expo zaproponuje instalację `@expo/ngrok`).

### Podgląd poza apką
- **Galeria komponentów** (Ustawienia deweloperskie w apce) — wszystkie przyciski, karty, kolory w każdym stanie.
- **Makieta** — `makieta/index.html` obok, do porównania 1:1.
- **Backend** — `http://localhost:8000/api/v1/docs` (interaktywna dokumentacja API) i `/admin`.
- **TestFlight** — wersja „jak ze sklepu” dla Ciebie i testerów po każdym etapie.

### Na koniec każdej sesji
Claude Code (komenda `/koniec-sesji`) podaje: czy potrzebny jest nowy build EAS, jakie komendy uruchomić i listę kroków do sprawdzenia na iPhonie.

## 9. Gdzie co jest, gdy się zgubisz

- Co już zrobione: `docs/16_POSTEP.md`
- Jak ma wyglądać ekran: `makieta/ekrany/...png` i `docs/04_EKRANY.md`
- Dlaczego coś jest zrobione tak, a nie inaczej: `docs/02_DECYZJE.md`
