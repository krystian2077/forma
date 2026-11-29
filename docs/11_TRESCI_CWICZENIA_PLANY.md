# 11 — Treści: baza ćwiczeń i gotowe plany

## 1. Baza ćwiczeń

### Źródło
- **free-exercise-db** (github.com/yuhonas/free-exercise-db) — licencja **Unlicense** (domena publiczna), 800+ ćwiczeń w JSON (nazwa, mięśnie, sprzęt, instrukcje, zdjęcia). Podstawa importu.
- wger — tylko pomocniczo (dane na licencjach CC per ćwiczenie, kod AGPL — nie kopiujemy kodu, przy danych pilnujemy licencji).
- Opisy techniki piszemy **własne** (AI jako wersja robocza z instrukcji z bazy → przegląd człowieka → przed App Store przegląd trenera). Nie kopiujemy tekstów z innych apek i stron.

### Zakres i kolejność
1. 15 ćwiczeń przykładowego planu (unikalnych) — ręcznie, jako pierwsze (lat pulldown, przyciąganie uchwytem V, wiosłowanie sztangą, shoulder press maszyna, uginanie ramion sztangą łamaną, RDL, leg press, leg extension, leg curl, hip abduction, hip adduction, hip thrust maszyna, przysiad bułgarski na Smithie (L/P), spięcia brzucha na maszynie, kickback na wyciągu/bramie (L/P)) + warianty potrzebne do zamian.
2. ~300 najpopularniejszych ćwiczeń (siłownia, hantle, masa ciała, guma, cardio) — Etap 1.
3. 500+ — później.

### Schemat pliku (`content/exercises/<base_key>.json`)
```json
{
  "base_key": "lat_pulldown",
  "name_pl": "Ściąganie drążka (lat pulldown)",
  "name_en": "Lat pulldown",
  "aliases": ["lat pulldown", "ściąganie drążka", "ściąganie drążka wyciągu górnego", "przyciąganie drążka do klatki"],
  "equipment": "cable",
  "equipment_detail_pl": "wyciąg górny",
  "primary_muscles": ["lats"],
  "secondary_muscles": ["biceps", "upper_back", "shoulders_rear"],
  "mechanic": "compound",
  "level": "beginner",
  "unilateral": false,
  "default_set_type": "weight_reps",
  "popularity": 95,
  "technique_pl": {
    "start": "Usiądź, zablokuj uda pod wałkami, chwyć drążek szerzej niż barki.",
    "steps": [
      "Ściągnij łopatki w dół i lekko odchyl tułów.",
      "Przyciągnij drążek do górnej części klatki, łokcie prowadź w dół.",
      "Wracaj powoli do pełnego wyprostu ramion."
    ],
    "mistakes": ["Ciągnięcie za kark", "Bujanie tułowiem"]
  },
  "substitutes": ["pull_up_assisted", "single_arm_lat_pulldown", "straight_arm_pulldown"],
  "image": "lat_pulldown.jpg",
  "source": "free-exercise-db (Unlicense) + opis własny",
  "license": "Unlicense",
  "reviewed_by": null,
  "version": 1
}
```
JSON Schema w `content/schema/exercise.schema.json`. Skrypt `content/scripts/import_free_exercise_db.py`: pobiera repo, mapuje mięśnie (ich nazwy → nasza lista z docs/07), sprzęt, filtruje, tworzy pliki-szkice z flagą `draft: true` do przeglądu.

### Mapowanie mięśni (free-exercise-db → Forma)
abdominals→abs, abductors→abductors, adductors→adductors, biceps→biceps, calves→calves, chest→chest, forearms→forearms, glutes→glutes, hamstrings→hamstrings, lats→lats, lower back→lower_back, middle back→upper_back, neck→(pomiń/traps), quadriceps→quads, shoulders→shoulders_front/side (ręcznie per ćwiczenie), traps→traps, triceps→triceps.

## 2. Gotowe plany („Plany Formy”)

### Zasady naukowe (źródła: ACSM 2026 — stanowisko o treningu oporowym; przeglądy dot. objętości)
- Regularność ważniejsza od komplikacji. Każda duża partia **≥ 2× w tygodniu**.
- Sylwetka (hipertrofia): **≥ 10 serii na partię tygodniowo** (zaawansowani 12–20).
- Siła: ciężkie serie (~80% maksimum), 2–3+ serie na ćwiczenie, mniej powtórzeń.
- Trening do upadku nie jest konieczny.

### Katalog na start (własne nazwy opisowe; nie używamy nazw handlowych jak „Stronglifts”)
| key | Nazwa | Dni | Dla kogo | Sprzęt | Długość |
|---|---|---|---|---|---|
| start_fullbody_2 | Start: całe ciało 2× | 2 | od zera, mało czasu | siłownia | 8 tyg. |
| fullbody_ab_3 | Full Body A/B 3× | 3 | początkujący | siłownia | 8 tyg. |
| upper_lower_4 | Góra / Dół 4× | 4 | średniozaawansowani | siłownia | 8 tyg. |
| ppl_3 / ppl_6 | Push / Pull / Legs 3× lub 6× | 3/6 | średni, zaawansowani | siłownia | 8 tyg. |
| glutes_legs_upper_4 | Pośladki i nogi + góra 4× | 4 | nacisk na dół ciała | siłownia | 8 tyg. |
| strength_basics_3 | Siła: podstawowe boje 3× | 3 | cel siła, 3×5 | sztanga | 12 tyg. |
| home_dumbbells_3 | Hantle w domu 3× | 3 | dom | hantle | 8 tyg. |
| bodyweight_3 | Bez sprzętu 3× | 3 | dom, podróż | masa ciała | 6 tyg. |
| comeback_2 | Powrót po przerwie 2× | 2 | po przerwie/kontuzji | siłownia | 4 tyg. |
Docelowo 12–15 planów (warianty dni/sprzętu).

### Schemat (`content/programs/<key>.json`)
```json
{
  "key": "upper_lower_4",
  "version": 1,
  "name_pl": "Góra / Dół",
  "subtitle_pl": "4× w tygodniu · siła i sylwetka",
  "description_pl": "Każda partia 2× w tygodniu. Dla osób trenujących od kilku miesięcy.",
  "why_pl": "Dzielimy ciało na górę i dół, żeby każdą partię trenować dwa razy w tygodniu przy rozsądnej długości treningu.",
  "level": "intermediate",
  "goal": "physique",
  "days_per_week": 4,
  "length_weeks": 8,
  "equipment": ["barbell", "dumbbell", "cable", "machine"],
  "suggested_weekdays": [1, 2, 4, 5],
  "days": [
    { "key": "upper_a", "name_pl": "Góra A", "items": [
      { "exercise": "dumbbell_bench_press", "sets": 3, "reps": [8, 12], "rest_s": 150 },
      { "exercise": "lat_pulldown", "sets": 3, "reps": [8, 12] }
    ]}
  ],
  "progression": { "type": "double", "rule": "all_sets_at_top", "increment": { "barbell": 2.5, "machine": 2.5, "dumbbell": 1 } },
  "weekly_changes": [{ "from_week": 5, "change": "+1 set on main lifts", "text_pl": "Od 5. tygodnia +1 seria w głównych ćwiczeniach" }],
  "variants": { "accent": { "glutes": { "...": "..." } }, "days": { "3": "fullbody_ab_3" } },
  "safety_pl": "Przy chorobach lub kontuzjach skonsultuj plan z lekarzem lub fizjoterapeutą.",
  "tags": ["popular"]
}
```

### Automatyczna kontrola jakości (CI + generator)
`uv run python manage.py check_content ../content` (i ta sama logika w TS w `features/plan/domain/planRules.ts`; obie wersje sprawdza `content/rules_cases.json`):
1. Każde `exercise` istnieje w bazie.
2. Plany `goal: physique`: każda duża partia (Klatka, Plecy, Barki, Nogi, Pośladki) ≥ 2 dni w tygodniu (liczone mięśniem głównym).
3. Plany `goal: physique`: każda duża partia ≥ 10 serii/tydz. (wg wag z docs/09 §7; seria liczy się raz na partię, najmocniejszym mięśniem).
4. 3–6 ćwiczeń na dzień.
5. Push/pull: stosunek serii 0,8–1,25, liczony pierwszym mięśniem głównym. Push: klatka, barki przód i bok, triceps. Pull: plecy bez lędźwi, barki tył, biceps.
6. Sprzęt ćwiczeń ⊆ `equipment` planu.
7. `reps` min < max, `sets` 1–6.
Plan, który nie przechodzi — CI na czerwono.

## 3. Przykładowy plan 5-dniowy

Plik `content/seed/example_5day_plan.json` — w repo **anonimowy** („Przykładowy plan 5-dniowy”, bez imion i danych osobowych; nie jest częścią publicznego katalogu) — importowany na wskazane konto komendą `manage.py seed_user_plan --email … --file …` przed pierwszym logowaniem (albo przy pierwszym logowaniu danego Apple `sub`). 5 dni wg makiety `02_Plan`, wszystko 3 × 8–12, przerwa 360 s, L/P dla przysiadu bułgarskiego i kickbacku, notatki maszyny puste (uzupełni sama).
