# 0054. Voice entry: Apple's on-device recognizer through expo-speech-recognition, always confirmed

- Status: accepted (working decisions R-195–R-200, closes O-02 as a working decision)
- Date: 2026-12-09

## Context
The module voice (docs/06, docs/09 §8, screen Glos in `makieta/ekrany/07_*`) lets a set be said
instead of typed: "sześćdziesiąt na dziesięć". Product rules: nothing pops up, the app proposes and the
person decides, everything works offline, and nothing personal leaves the phone without a reason.
docs/09 §8 left the engine open (O-02): Apple's `SFSpeechRecognizer` on the device, Whisper on the
device, or the newer dictation transcriber. The decision had to be made without an iPhone at hand
(Windows, no simulator), so it had to be cheap to change after measuring on the phone.

## Decision
- **Engine:** Apple's speech recognizer through `expo-speech-recognition` (~58.2.0, the Expo-SDK-aligned
  module), `lang: 'pl-PL'`, `requiresOnDeviceRecognition: true`, one sentence (`continuous: false`),
  interim results on, `contextualStrings` with the words that decide what the numbers mean ("na",
  "kilo", "powtórzeń", "razy", "i pół", "rozgrzewka", "lewa", "prawa", "tak samo").
- **On the device only:** if the iPhone has no Polish model for offline recognition, iOS refuses with
  `not-allowed`; the panel says so and how to get it (Polish dictation in the keyboard settings). No
  fall-back to Apple's servers: rule 6 (offline) and the privacy table in docs/12 say the voice is
  processed on the phone and never stored.
- **Audio session:** `playAndRecord` with `duckOthers`, `allowBluetooth`, `defaultToSpeaker`, mode
  `measurement`: music gets quieter for the sentence instead of stopping, AirPods work.
- **Port, not library, in the core:** `features/voice` owns the port `SpeechRecognizer`
  (`listen(handlers, hints) → {stop, cancel}`) and the use case `VoiceEntry` (a small state machine:
  closed → listening → heard | problem). `platform/speech` is the only file that imports the library.
  Swapping to Whisper later means a second adapter, not a change in the feature.
- **Parser in the domain:** `parseSetUtterance` reads Polish numerals (units to hundreds, "i pół",
  "i ćwierć", "przecinek", "półtora", digits as the recognizer writes them) and the words around them;
  `fitSet` matches the result to what the set being typed has fields for. Never a guess: a lone number
  for a weighted exercise, three numbers, or a command with numbers is "not understood".
- **Always confirmed:** the panel shows what was heard ("60 kg × 10") and saves only on "Zapisz serię
  N", through the same path as the main button (haptics, rest, next exercise). "Pomiń" asks first.
- **Level without React:** the loudness for the wave (every 50 ms) goes to a separate listener that
  writes a Reanimated shared value; React does not draw the panel again (docs/18, 120 Hz).
- **Measuring:** `content/voice-test/phrases.json` has 60 test sentences with what they should mean;
  a test runs them through the parser, and a developer screen in the gallery has them read aloud on the
  iPhone, counting what the recognizer got right and its latency (goal from docs/09 §8: ≥ 95%, ≤ 1.5 s).

## Considered
- **Whisper on the device** (`whisper.rn`, WhisperKit): better Polish in noise is likely, but a model of
  75–500 MB to download, a heavier native module, and a second or more of latency on short sentences.
  Kept as the fall-back if the measurement on the iPhone misses the goal; the port makes it a new adapter.
- **Server-side recognition by Apple** (without `requiresOnDeviceRecognition`): works on every iPhone,
  but sends the voice to Apple and needs internet, against rules 6 and the privacy table.
- **Saving without confirmation:** faster by one tap, but one misheard number would be a wrong record
  in the history and a wrong proposal later; rule 5 says the app proposes.
- **`getSupportedLocales()` before every start:** one more native call on the way to listening; the
  refusal of iOS already says the same, and the developer screen shows the support for diagnosis.

## Consequences
- A new native module and two permission texts (microphone, speech recognition) in `app.config.ts`:
  a new EAS build is needed. The microphone text of `expo-image-picker` is the same sentence, so the
  order of the plugins cannot remove it.
- The accuracy on a real iPhone in a gym is not known yet; it is measured with the developer screen
  before the module is recommended to anyone. Until then the module is off by default.
- Time and distance sets have no microphone: "minuta dwadzieścia" is a different grammar, not needed yet.
