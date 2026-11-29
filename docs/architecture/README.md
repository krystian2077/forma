# Architecture diagrams (C4)

These show the target system. Built so far: the mobile app shell and the design tokens.

## System context

```mermaid
C4Context
  title Forma: system context
  Person(user, "Person who trains", "Logs sets, looks at progress")
  System(forma, "Forma", "Training log on iPhone, Apple Watch and the web")
  System_Ext(apple, "Sign in with Apple", "Identity")
  System_Ext(health, "Apple Health", "On the device; never leaves it")
  System_Ext(sentry, "Sentry", "Crash reports without personal data")
  Rel(user, forma, "Uses")
  Rel(forma, apple, "Verifies identity")
  Rel(forma, health, "Reads and writes workouts, on the device only")
  Rel(forma, sentry, "Reports crashes")
```

## Containers

```mermaid
C4Container
  title Forma: containers
  Person(user, "Person who trains")
  System_Boundary(phone, "iPhone and Apple Watch") {
    Container(app, "Mobile app", "Expo, TypeScript", "Plan, workout, summary, history")
    ContainerDb(sqlite, "Local database", "SQLite", "Source of truth, outbox")
    Container(widgets, "Widgets, Live Activity", "WidgetKit", "Read JSON from the App Group")
    Container(watch, "Watch app", "SwiftUI", "Sets, rest, heart rate")
  }
  System_Boundary(cloud, "Server in the EU") {
    Container(api, "API", "Django Ninja", "Accounts, sync, content, sharing")
    ContainerDb(pg, "Database", "PostgreSQL", "Copy of user data, content")
  }
  Container(web, "Web panel", "Next.js", "Plan editing on a large screen")
  Rel(user, app, "Uses")
  Rel(user, watch, "Uses")
  Rel(user, web, "Uses")
  Rel(app, sqlite, "Reads and writes")
  Rel(app, widgets, "Writes state")
  Rel(app, watch, "WatchConnectivity")
  Rel(app, api, "Push and pull changes", "HTTPS")
  Rel(web, api, "Uses", "HTTPS")
  Rel(api, pg, "Reads and writes")
```

Apple Health data and body photos have no arrow to the server on purpose.
