# 0046. Local notifications

- Status: accepted (working decisions R-80, R-81)
- Date: 2026-11-30

## Context
Reminders have to ring without the app running and without a connection. They are the only
notifications Forma ever shows (the first rule of the product), and only a person makes them.

## Decision
`expo-notifications`, used only for weekly local notifications. The whole schedule is replaced after
every change, also after a pull, one replacement after another. There is no push token, no server
and no background task. At most 60 notifications, because iOS drops what exceeds 64.

## Considered
- Push from the server: needs the network, tokens and a worker, for something the phone does alone.
- Changing single notifications: the differences would have to be kept somewhere and could drift.

## Consequences
One more native module, so a new development build is needed (Expo Go has it). Its config plugin
adds the push entitlement; nothing in the app uses it.

## Amendment (2026-12-02, R-141)
Notifications that ring once (the end of a rest) have names with the prefix `once:` and are not part
of the weekly schedule: replacing the schedule leaves them, signing out removes them. Two parts of
the app may therefore schedule at the same time without knowing about each other.
