# 0053. Body photos: expo-image-picker, files in the app's documents, never on the server

- Status: accepted (working decisions R-192–R-194)
- Date: 2026-12-08

## Context
The module body (docs/06, module 13) shows the weight and photos of the figure on the screen Ciało
(C5, `makieta/ekrany/03_*/Pomiary`). Product rule 7 says body photos never reach the server. The app
needed a way to take or choose a photo, a place to keep the file, and a rule for backups. The table
`body_photos` already existed, local only and outside the sync.

## Decision
- **Picking:** `expo-image-picker` (~58.0.10), the Expo module for the system camera and the system
  photo picker. The camera asks for permission only when "Zrób zdjęcie" is tapped; the library uses
  the system picker (PHPicker), which needs no permission at all. JPEG quality 0.8; the app does not ask
  for EXIF and reads none. The microphone permission is switched off in the config plugin.
- **Files:** the picked file is copied to `Documents/body-photos/<userId>/<id>.jpg`
  (`platform/photos/photoFiles.ts`, `expo-file-system`). The row in `body_photos` keeps **only the
  file's name**, the date and the pose (front, side, back): iOS gives the app a new container path with
  every update, so a stored `file://` path would point nowhere after the first update. The full URI is
  put together when the photos are read. Removing a photo removes the row and the file; deleting the
  account or erasing the data removes the whole folder of that person.
- **Backups:** Forma never sends the photos anywhere: not in the sync, not in the backup on the account,
  not in the file export (both list only synced tables, and a test checks it). The files stay in the
  app's documents, so the phone's own **encrypted** iCloud or computer backup includes them, as it does
  the photos in the Photos app. `expo-file-system` cannot mark a file as excluded from backup, and doing
  so would lose the photos when the phone is replaced, which is worse for the person than a backup only
  they can read.
- **Code:** `features/profile` has the domain (`bodyPhoto.ts`: the pair to compare, a neighbour of the
  same pose), the store `BodyPhotoStore` with its ports (`PhotoPicker`, `PhotoFiles`,
  `BodyPhotoRepository`) and the screens. `platform/photos` is the only place that touches the camera
  and the files; tests use fakes.

## Considered
- `react-native-vision-camera`: a custom camera with guides for the pose, but a large native module
  for what the system camera already does well. Worth it only with an outline overlay, later.
- Saving to the Photos app: the photos would mix with the person's own and sync to iCloud Photos,
  outside the app's control.
- Excluding the folder from backup (`NSURLIsExcludedFromBackupKey`): needs a native module, and a new
  phone would come without the photos. The plan said so first; changed after looking at the API.
- Keeping the image in SQLite as a blob: makes the database large and slow to open (docs/18).

## Consequences
- A new native module: a new EAS build is needed before the screen works on the phone.
- The permission texts are in `app.config.ts` and say the photo stays on this iPhone.
- The photos do not move to a second phone with the account; that is the price of rule 7.
