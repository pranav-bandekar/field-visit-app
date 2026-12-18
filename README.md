# Field Visits

Field Visits is an offline-first mobile app for recording shop visits. A field agent can save a visit with no network connection. The visit stays in a local SQLite database and is sent to a stand-in API when the device is online.

## Features

- Record a shop visit with a name, outcome, and optional notes.
- Save every visit locally before any network request.
- Show today’s visits with total, synced, and pending counts.
- Show a Pending or Synced badge, the visit time, and how many sync attempts have failed.
- Sync pending visits when the app launches and when connectivity returns.
- Retry a failed sync manually.
- Keep visits after the app is closed and opened again.

## Technology stack

- React Native with Expo SDK 58 and TypeScript
- expo-sqlite for on-device storage
- @react-native-community/netinfo for connectivity
- Node’s built-in test runner for the sync service

Navigation is local screen state. The app does not use a navigation library.

## Installation

Use Node.js 22.13 or newer. Expo SDK 58 does not support Node 20.

```bash
cd field-visit-app
npm install
```

## How to run the application

Start the Expo dev server:

```bash
npm start
```

Then open the project in Expo Go on a phone, or press `i` for the iOS simulator or `a` for an Android emulator. You can also run:

```bash
npm run ios
npm run android
```

`expo-sqlite` and NetInfo are included in Expo Go, so a custom development build is not required for this project.

Check types with:

```bash
npm run typecheck
```

## How offline storage works

On startup the app opens `field-visits.db` and creates a `visits` table if it does not exist. The table stores:

| Column | Purpose |
| --- | --- |
| id | Local identifier |
| shop_name | Shop name |
| outcome | Selected outcome |
| note | Optional notes |
| created_at | ISO timestamp |
| sync_status | `pending` or `synced` |
| retry_count | Failed sync attempts |

Saving a visit writes that row immediately with `sync_status = pending` and `retry_count = 0`. The write does not wait for a network check. SQLite keeps the file on the device, so the same visits are loaded after a restart. The home screen queries the local calendar day. Sync reads every pending row, including visits from earlier days.

## How synchronization and retry work

`src/services/syncService.ts` is separate from the screen code. A sync run:

1. Checks connectivity with NetInfo. If the device is offline, it leaves every row pending.
2. Loads pending visits from SQLite.
3. Sends each visit to `submitVisitToApi`, a local stand-in for a backend.
4. Marks a visit `synced` only after the request resolves.
5. Increments `retry_count` when the request or the local status update fails. The row stays `pending`.

Sync runs in three cases:

- The app launches and NetInfo reports a connection.
- The connection changes from offline to online.
- The agent taps Retry sync.

Two protections stop the same visit from being sent twice at the same time. Sync runs are queued, so a second run waits until the first finishes and then reads SQLite again. Each visit id is also locked for the duration of its request.

The stand-in API is deterministic so failures are easy to reproduce:

- A normal visit succeeds, except about one in four ids, which fail once and succeed on the next attempt.
- A shop name containing `fail` is rejected until two failures have been recorded, then it succeeds.
- A shop name containing `alwaysfail` is rejected on every attempt and the retry count keeps growing.

There is no real server. Nothing leaves the device.

## Testing

```bash
npm test
```

The sync tests cover a successful send, a failed send followed by a successful retry, an offline skip, and a second sync that waits instead of sending the same visit again.

## Known limitations

- The API is simulated. There is no authentication, and the stand-in does not remember what it has already accepted.
- If the app is killed after the stand-in accepts a visit and before SQLite is updated, the next sync sends that visit again.
- Visits cannot be edited or deleted.
- The list shows today only. Older pending visits still sync, and the home screen says when some are waiting, but there is no history screen.
- Sync runs while the app is open. It does not continue in the background after the app is closed.
- A connected network whose internet reachability is still unknown is treated as online.
- Web would need extra SQLite WASM setup. Use Expo Go on iOS or Android.

## What I would improve next

- Replace the stand-in with a real API and send the visit id as an idempotency key so retries are safe.
- Add a visit history screen, plus edit and delete, with those changes queued the same way as new visits.
- Run sync from a background task so pending visits can upload after the app is closed.
- Attach a photo or location when a visit needs evidence.
- Add interface tests for the save form and the offline banner.
