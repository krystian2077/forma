# 07 — Model danych i synchronizacja

> Serwer zbudowany w Sesji 2. Szczegóły i kontrakt synchronizacji: [design/001-sync.md](design/001-sync.md). Pola: `backend/apps/training/schemas.py`.

## Zasady

- **Telefon (SQLite) jest źródłem prawdy** dla danych użytkownika. Serwer (PostgreSQL) przechowuje kopię i synchronizuje między urządzeniami (iPhone, zegarek przez iPhone'a, panel web).
- Identyfikatory: **UUID v7** generowane na urządzeniu (sortowalne w czasie). Dzięki temu rekordy powstają offline bez kolizji.
- Każda tabela danych użytkownika ma: `id`, `user_id`, `created_at`, `updated_at` (ms, `max(zegar, poprzedni + 1)`; serwer przycina czas z przyszłości), `deleted_at` (miękkie usuwanie), `version` (int, rośnie przy zmianie).
- Treści wspólne (ćwiczenia bazowe, szablony planów) mają osobne tabele tylko do odczytu, z wersją zestawu (`content_version`).
- Wagi przechowujemy **jako liczby całkowite gramów** (`*_g`, INTEGER w SQLite i PostgreSQL) — bez błędów zmiennoprzecinkowych (22,5 kg = 22500). Dystans w metrach, czas w sekundach. Jednostki wyświetlania (kg/lb) to ustawienie i konwersja tylko na granicy UI (ADR: wagi jako całkowite gramy).
- Dane zdrowotne z HealthKit (tętno, kroki, waga z Apple Zdrowie) **nie są zapisywane w bazie synchronizowanej**. Tętno/kalorie treningu przechowujemy lokalnie w tabeli `local_health_samples` (nie synchronizowanej). Zdjęcia sylwetki: tylko pliki lokalne + rekord lokalny.

## Encje

### Użytkownik i ustawienia
```
users            (serwer)  id, apple_sub (unique), email_relay?, display_name?, created_at, deleted_at
profile                     user_id, display_name, height_mm?, birth_year?, goal ('strength'|'physique'|'fitness')?,
                            weight_unit ('kg'|'lb'), distance_unit ('km'|'mi'), locale ('pl'|'en'|'system'), onboarding_step
settings                    user_id, key (text), value (json), updated_at       -- moduły, wygląd, trening, podpowiedzi...
screen_layouts              user_id, screen ('home'|'history'|'plan'), cards (json: [{type, size, config}]), updated_at
devices          (serwer)  id, user_id, name, platform, last_seen_at
```

### Ćwiczenia
```
exercises                   id, source ('base'|'user'), base_key? (np. 'lat_pulldown'), user_id? (dla własnych),
                            name_pl, name_en, aliases (json: ["ściąganie drążka","lat pulldown"]),
                            equipment ('barbell'|'dumbbell'|'machine'|'cable'|'smith'|'ez_bar'|'bodyweight'|'band'|'kettlebell'|'cardio_machine'|'other'),
                            primary_muscles (json), secondary_muscles (json),
                            mechanic ('compound'|'isolation'), level ('beginner'|'intermediate'|'advanced'),
                            unilateral (bool), default_set_type (SetType), 
                            technique_pl (json: {start, steps[], mistakes[]}), technique_en (json),
                            substitutes (json: [base_key]), image (text?), license, reviewed_by?, content_version
user_exercise_prefs         user_id, exercise_id, machine_note? ("Siedzisko 4 · wałki na 2"), pinned (bool), 
                            preferred_substitute_id?, updated_at
```
`SetType = 'weight_reps' | 'reps_only' | 'bodyweight' | 'time' | 'cardio'`
Mięśnie (stała lista): chest, shoulders_front, shoulders_side, shoulders_rear, biceps, triceps, forearms, abs, obliques, lats, traps, upper_back, lower_back, glutes, quads, hamstrings, adductors, abductors, calves. (W UI pogrupowane: Klatka, Barki, Ramiona, Brzuch, Plecy, Pośladki, Nogi.)

### Plan
```
plans                       id, user_id, name ("Mój plan"), source ('own'|'program'|'generated'|'shared'),
                            program_id?, program_version?, length_weeks?, start_date?, status ('active'|'archived'),
                            archived_at?, created_at...
plan_days                   id, plan_id, name ("Góra"), weekdays (json: [1,3])  -- ISO: 1=pn; ten sam trening może mieć kilka dni
                            position, estimated_minutes, rest_default_s?
plan_items                  id, plan_day_id, exercise_id, position, set_type, sets (int), reps_min, reps_max,
                            duration_s?, distance_m?, rest_s?, unilateral (bool, nadpisuje ćwiczenie),
                            superset_group? (np. 'A'), warmup_sets (int, default 0), note?
proposals                   id, user_id, kind ('progression'|'plateau'|'deload'|'review'|'missed_day'|'swap'),
                            payload (json), status ('open'|'accepted'|'dismissed'|'snoozed'), created_at, resolved_at,
                            undo_payload (json)
```
Uwaga: w przykładowym planie „Góra” jest w pn i śr — to **jeden** `plan_day` z `weekdays [1,3]`, więc edytuje się go raz. (OnbWlasnyDni: „Dwa dni „Góra” to jeden trening”.)

### Trening (sesje)
```
sessions                    id, user_id, plan_day_id?, name_snapshot ("Góra"), local_date, started_at, ended_at?, 
                            status ('active'|'finished'|'discarded'), duration_s, total_volume_g, total_sets,
                            note?, source ('phone'|'watch'|'web_edit'), recovery_adjustment? (procent, np. 85 przy powrocie)
session_exercises           id, session_id, exercise_id, position, plan_item_id?, skipped (bool), swapped_from_id?,
                            superset_group?, set_type
sets                        id, session_exercise_id, position, side ('both'|'left'|'right'), is_warmup (bool),
                            weight_g?, added_weight_g?, assist_g?, reps (int?), duration_s?, distance_m?,
                            incline?, level?, completed_at, rpe? (na przyszłość)
local_health_samples (lokalnie) session_id, avg_hr, max_hr, active_kcal, hr_series (blob)
```
Reguły:
- Objętość = Σ (weight_g × reps) dla serii nie-rozgrzewkowych (dla L/P: suma obu stron; dla masy ciała z obciążeniem: added_weight_g × reps; masa ciała bez obciążenia: 0 do objętości kg, ale liczy się do serii).
- Seria L/P = dwa rekordy `sets` z tym samym `position` i `side` left/right.
- Zmiana planu nie zmienia historii (`name_snapshot`, `plan_item_id` może wskazywać na zarchiwizowany plan).

### Rekordy i odznaki (wyliczane, cache)
```
records                     id, user_id, exercise_id, kind ('max_weight'|'max_reps_at_weight'|'est_1rm'|'max_volume_session'),
                            value, reps?, weight_g?, set_id, achieved_at
badges                      id, user_id, kind, level?, achieved_at, session_id?
```
Rekordy: lokalna tabela `exercise_records` (ćwiczenie, odcisk serii, wynik), poza synchronizacją (D-34, ADR 0043). Przeliczane są ćwiczenia, których odcisk się zmienił: po zakończeniu, poprawce, pobraniu zmian i przy starcie. Odznaki: tabela `badges`, synchronizowana, `id` = UUID v5 z osoby i klucza odznaki (D-35). Tabela `records` zostaje w API, ale nikt do niej nie pisze.

### Moduły dodatkowe
```
body_measurements           id, user_id, date, weight_g?, waist_mm?, ... source ('manual'|'health_local')  -- health_local NIE synchronizowane
body_photos (lokalnie)      id, date, file_uri, pose ('front'|'side'|'back')                              -- nigdy na serwer
supplements                 id, user_id, name, abbr ("Cr"), color, dose_value (tysięczne), dose_unit ('g'|'mg'|'IU'|'caps'),
                            time_of_day ('morning'|'lunch'|'evening'|'pre'|'post'|'custom'), time? ("08:00"),
                            days ('daily'|'training'|'weekdays'), weekdays (json), reminder (bool), servings_per_pack?, servings_left?,
                            note?, position, archived
supplement_logs             id, supplement_id, date, taken_at, skipped (bool)
recipes                     id, user_id, title, category, minutes, servings, photo_uri? (lokalnie; opcjonalnie upload — NIE na start),
                            kcal?, protein_g?, carbs_g?, fat_g?, ingredients (json: [{name, qty, unit}]), steps (json: [{text, timer_s?}]), tags
reminders                   id, user_id, title, time, days (json), enabled, kind ('custom'|'supplement'), ref_id?
shared_plans     (serwer)   token, plan_snapshot (json), created_by, created_at, expires_at?, opens
```

### Treści wspólne (serwer → telefon)
```
programs                    id, key ('upper_lower_4'), version, name_pl, name_en, description_pl, why_pl, level, days_per_week,
                            length_weeks, equipment (json), goal, structure (json: dni → items), progression (json), tags
content_meta                kind ('exercises'|'programs'), version, updated_at
```

## SQLite na telefonie (Drizzle)

- Treści wspólne: `content_items` (ćwiczenia i plany jako JSON) i `content_state` (wersja z serwera, skrót wbudowanej kopii). Nigdy nie trafiają do outboxa.

- Schemat w `apps/mobile/src/platform/db/schema/` (Drizzle ORM). Po zmianie: `pnpm --filter mobile db:generate`. Migracje idą przed pierwszą klatką (design/003).
- Dostęp do danych tylko przez repozytoria w `features/<x>/infrastructure`, zapis tylko przez `LocalDatabase` (wiersz i outbox w jednej transakcji). Nigdy SQL w komponentach.
- Reaktywność: `useLiveQuery` (Drizzle) dla ekranów.
- Indeksy: `sets(session_exercise_id, position)`, `session_exercises(exercise_id)`, `sessions(started_at)`, `records(exercise_id, kind)` (baza jest osobna na konto, więc bez `user_id`).
- WAL włączony. Zapis serii w jednej transakcji (seria + aktualizacja sumy sesji).

## Synchronizacja

### Wysyłanie (outbox)
- Każda zmiana w tabeli synchronizowanej dopisuje wpis do `sync_outbox` (`table, id, op ('upsert'|'delete'), payload, updated_at`) w tej samej transakcji.
- Worker sync (JS, w tle aplikacji i przy powrocie do aplikacji, przy zmianie sieci) wysyła paczki po 200 do `POST /api/sync/push`.
- Serwer: dla każdego rekordu `if min(incoming.updated_at, teraz) >= stored.updated_at → zapisz` (last-write-wins per rekord), zwraca zaakceptowane id + ewentualne konflikty (rekord nowszy na serwerze → klient pobiera go w pull).

### Pobieranie
- `GET /api/v1/sync/pull?cursor=<kursor>` zwraca zmienione rekordy wszystkich tabel od kursora (nieprzezroczysty kursor: `epoch`, `server_seq` z licznika użytkownika pod blokadą i próg czyszczenia; design/001). Klient zapisuje i przesuwa kursor.
- Pierwsze logowanie na nowym urządzeniu: pełny pull.

### Zasady konfliktów
- Last-write-wins per rekord (prosto i wystarczająco dla jednego użytkownika na 1–2 urządzeniach).
- Serie: dopisywane z unikalnym id — brak konfliktów przy dopisywaniu na zegarku i telefonie.
- Usunięcia: `deleted_at`, nigdy twarde usunięcie przed synchronizacją. Twarde czyszczenie na serwerze po 30 dniach.

### Zegarek
- Zegarek nie gada z serwerem. Wymiana z iPhone'em przez **WatchConnectivity** (`transferUserInfo` dla serii — gwarantowane dostarczenie, `sendMessage` dla stanu na żywo). Moduł zegarek-bez-telefonu: zegarek trzyma lokalną kolejkę i oddaje ją iPhone'owi przy połączeniu.

## API (Django Ninja) — przegląd

Wszystkie ścieżki pod `/api/v1`. `POST /export` nie powstał: CSV robi telefon.

```
POST /api/auth/apple            {identity_token, authorization_code, nonce, full_name?, device_name?} → {access, refresh, user, is_new}
POST /api/auth/refresh          {refresh} → {access, refresh}
POST /api/auth/logout
DELETE /api/account             → usuwa konto i dane, unieważnia token Apple (revoke)
GET  /api/me                    profil
POST /api/sync/push             {changes: [...]} → {accepted, rejected} z `index` zmiany
GET  /api/sync/pull?cursor=     → {changes, cursor, has_more}
GET  /api/content/meta          wersje treści
GET  /api/content/exercises?since_version=
GET  /api/content/programs?since_version=
POST /api/plans/share           {plan_snapshot} → {token, url}
GET  /api/plans/share/{token}   → snapshot (publiczne, bez historii)
DELETE /api/plans/share/{token} → unieważnia link (tylko właściciel)
GET  /api/health                status
```
Wszystkie endpointy poza auth/health/share-get wymagają Bearer JWT. Każdy QuerySet filtrowany `user=request.auth`. Testy izolacji danych obowiązkowe.

## Eksport CSV
Generowany **na telefonie** (bez serwera), udostępniany arkuszem systemowym. Plik `forma_treningi_YYYY-MM-DD.csv`:
`data;trening;ćwiczenie;seria;strona;rozgrzewka;kg;powtórzenia;czas_s;dystans_m;notatka`. Separator `;` (Excel PL), UTF-8 z BOM.
Import CSV: ten sam format + mapowanie kolumn dla eksportów Strong/Hevy (później).
