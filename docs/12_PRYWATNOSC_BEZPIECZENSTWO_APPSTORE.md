# 12 — Prywatność, bezpieczeństwo, App Store

> To nie jest porada prawna. Przed publikacją polityka prywatności i regulamin powinny być sprawdzone (np. wzór od prawnika albo generator RODO + przegląd).

## 1. Dane i gdzie leżą

| Dane | Telefon | Serwer (UE) | Uwagi |
|---|---|---|---|
| Konto (Apple `sub`, e-mail przekaźnikowy Apple, imię) | ✅ | ✅ | e-mail może być ukryty przez Apple |
| Profil (wzrost, cel, jednostki) | ✅ | ✅ | |
| Plany, treningi, serie, rekordy, odznaki | ✅ | ✅ | kopia i synchronizacja |
| Ustawienia, układ kart, moduły | ✅ | ✅ | |
| Suplementy, przypomnienia, przepisy (tekst) | ✅ | ✅ | |
| Zdjęcia przepisów | ✅ | ❌ (na start) | |
| Waga wpisana ręcznie | ✅ | ✅ | to dane podane przez użytkownika |
| **Dane z Apple Zdrowie** (tętno, kalorie, kroki, waga z wagi) | ✅ | ❌ **nigdy** | wymóg Apple (HealthKit) i ostrożność RODO; waga w `body_measurements` z `source = 'health_local'`, poza kolejką, kopią i eksportem (ADR 0056) |
| **Zdjęcia sylwetki** | ✅ | ❌ **nigdy** | pliki apki: tylko w szyfrowanej kopii samego iPhone’a (ADR 0053) |
| Zdjęcie kartki z planem | ❌ (czytane w pamięci, nie zapisywane) | ❌ | Vision na urządzeniu; do Wklej trafia sam tekst (ADR 0057) |
| Nagrania głosu | ❌ (przetwarzane w pamięci, nie zapisywane) | ❌ | rozpoznawanie Apple na urządzeniu (`requiresOnDeviceRecognition`), bez wysyłki do Apple; ADR 0054 |
| Zgłoszenia awarii | — | Sentry (UE, jeśli dostępne) | bez danych osobowych, wyłączalne |

## 2. RODO

- Administrator: Krystian (osoba fizyczna) — dane kontaktowe w polityce.
- Podstawa: wykonanie umowy (świadczenie usługi apki); prawnie uzasadniony interes dla zgłaszania awarii: bez danych osobowych, z możliwością wyłączenia (D-26, **do potwierdzenia prawnego**).
- Serwer i baza w UE. Podmioty przetwarzające: hosting (UE), Sentry, Apple (logowanie). Lista w polityce.
- Prawa: dostęp i przenoszenie (eksport CSV w apce), usunięcie (usuń konto w apce), sprostowanie (edycja w apce), kontakt e-mail.
- Retencja: dane do usunięcia konta; po usunięciu — usunięcie z bazy natychmiast, z kopii zapasowych w cyklu ich rotacji (30 dni). Po odtworzeniu kopii serwer usuwa ponownie konta skasowane po jej wykonaniu: pamięta przez 35 dni sam skrót identyfikatora Apple i datę (`DeletedAccount`, runbook `database-unavailable.md`).
- Bez profilowania marketingowego, bez sprzedaży danych, bez SDK reklamowych i analitycznych firm trzecich (ewentualnie prosta, anonimowa analityka własna lub żadna).

## 3. Wymogi App Store (checklista)

- [ ] Logowanie przez Apple poprawnie zaimplementowane (przycisk natywny, styl wg wytycznych).
- [ ] **Usuwanie konta w apce** (Ustawienia → Konto → Usuń konto) z unieważnieniem tokenu Apple (REST `revoke`).
- [ ] Polityka prywatności (URL w App Store Connect i w apce) i regulamin.
- [ ] Etykiety prywatności (App Privacy): Contact Info (e-mail — opcjonalnie), Identifiers (User ID), Health & Fitness (dane treningów — linked to user, app functionality), Diagnostics (crash data — not linked). Nie: tracking.
- [ ] HealthKit: opisy użycia (`NSHealthShareUsageDescription`, `NSHealthUpdateUsageDescription`) jasno po polsku i angielsku; dane HealthKit nieużywane do reklam ani nie wysyłane do firm trzecich; apka ma realną funkcję zdrowotną/fitness.
- [ ] Opisy uprawnień: mikrofon i rozpoznawanie mowy (wpis głosem), aparat i zdjęcia (zdjęcie kartki, przepisy, sylwetka), powiadomienia (prośba dopiero przy pierwszym przypomnieniu).
- [ ] Brak treści medycznych typu diagnoza; przy planach informacja o konsultacji z lekarzem.
- [ ] Zrzuty ekranu 6,9" i 6,5" (generowane z apki, ciemny motyw), ikona 1024, opis po polsku i angielsku.
- [ ] Konto testowe dla recenzenta: Sign in with Apple nie potrzebuje hasła — w notatkach dla recenzenta opisać funkcje i ewentualnie przygotować tryb demo danych.
- [ ] Szyfrowanie: tylko standardowe HTTPS → w `app.config` `ITSAppUsesNonExemptEncryption: false`.
- [ ] **Nazwa w sklepie** wyróżniająca się (docs/02 D-01), sprawdzona w App Store Connect i EUIPO/UPRP.
- [ ] Testy z kilkoma osobami spoza rodziny (TestFlight zewnętrzny).
- [ ] Konsultacja gotowych planów z trenerem.

## 4. Bezpieczeństwo techniczne

- HTTPS wszędzie (HSTS). Tokeny w `expo-secure-store` (Keychain). Refresh z rotacją; wylogowanie unieważnia refresh.
- Backend: każdy endpoint filtruje po `request.auth`; testy izolacji danych; limit zapytań (rate limit) na auth i sync; walidacja rozmiaru paczek sync.
- Sekrety tylko w zmiennych środowiskowych / EAS secrets. Nigdy w repo (`.gitignore` dla `.env`, kluczy `.p8`).
- Kopie bazy codziennie, test odtworzenia raz na miesiąc.
- Zależności: Dependabot/Renovate, `pip-audit`, `npm audit` w CI.
- Udostępniony plan (link): token losowy 128-bit, snapshot planu bez historii i danych osobowych; możliwość unieważnienia.
- Logi serwera bez treści treningów i bez tokenów.
