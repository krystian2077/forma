import AppIntents
internal import ExpoAppIntents

// Each intent opens Forma and hands its name to JavaScript (src/composition/appIntents).
// The dispatch names are a contract with intentAction.ts and with shortcuts already saved:
// never rename them.

struct StartWorkoutIntent: AppIntent {
  static let title: LocalizedStringResource = "Rozpocznij trening"
  static let description = IntentDescription("Otwiera Formę na dzisiejszym treningu.")
  static let openAppWhenRun: Bool = true

  @MainActor
  func perform() async throws -> some IntentResult {
    await AppIntentDispatcher.shared.dispatch(name: "startWorkout")
    return .result()
  }
}

struct SaveSetByVoiceIntent: AppIntent {
  static let title: LocalizedStringResource = "Zapisz serię głosem"
  static let description = IntentDescription(
    "Otwiera trening i słucha serii, np. „sześćdziesiąt na dziesięć”."
  )
  static let openAppWhenRun: Bool = true

  @MainActor
  func perform() async throws -> some IntentResult {
    await AppIntentDispatcher.shared.dispatch(name: "saveSetByVoice")
    return .result()
  }
}

struct OpenSupplementsIntent: AppIntent {
  static let title: LocalizedStringResource = "Suplementy"
  static let description = IntentDescription("Otwiera dzisiejsze suplementy.")
  static let openAppWhenRun: Bool = true

  @MainActor
  func perform() async throws -> some IntentResult {
    await AppIntentDispatcher.shared.dispatch(name: "openSupplements")
    return .result()
  }
}

/// Shown in Shortcuts and assignable to the Action Button without building a shortcut first.
struct FormaShortcuts: AppShortcutsProvider {
  static var appShortcuts: [AppShortcut] {
    AppShortcut(
      intent: StartWorkoutIntent(),
      phrases: ["Rozpocznij trening w \(.applicationName)", "Start a workout in \(.applicationName)"],
      shortTitle: "Rozpocznij trening",
      systemImageName: "figure.strengthtraining.traditional"
    )
    AppShortcut(
      intent: SaveSetByVoiceIntent(),
      phrases: ["Zapisz serię w \(.applicationName)", "Log a set in \(.applicationName)"],
      shortTitle: "Zapisz serię głosem",
      systemImageName: "mic.fill"
    )
    AppShortcut(
      intent: OpenSupplementsIntent(),
      phrases: ["Suplementy w \(.applicationName)", "Supplements in \(.applicationName)"],
      shortTitle: "Suplementy",
      systemImageName: "pills.fill"
    )
  }
}
