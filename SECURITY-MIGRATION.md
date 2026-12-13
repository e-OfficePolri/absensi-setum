# Security and personnel identity migration

## What changed in this branch

- Attendance identity is bound to the signed-in Firebase UID and a personnel document.
- The attendance form no longer lets a user select another person's name.
- Personnel attendance queries are scoped to `uid_personel`; admins can view all records.
- New attendance records include `personel_id`, `uid_personel`, and a name/NRP snapshot.
- Attendance photos are stored under `absensi/{uid}/...`.
- Firestore and Storage security rules are included as deployment candidates.
- Local environment files and Next.js build output are ignored by Git.

## Required migration before deployment

1. Confirm the Firebase project and export a backup of Firestore and Storage.
2. Ensure every personnel account has exactly one `pegawai` document whose `uidAuth` equals that Firebase Authentication user's UID.
3. Link the Admin account to a personnel record if the Admin account must also submit attendance.
4. Backfill legacy `absensi_harian` documents with the correct `personel_id` and `uid_personel`. Do not infer identity from display name alone where names may be duplicated.
5. Migrate legacy attendance photo objects from `absensi/{old-name-based-file}` to `absensi/{uid}/...` or retain a controlled admin-only legacy read path.
6. Test staff and admin access using the Firebase Emulator Suite or a non-production Firebase project.
7. Deploy `firestore.rules` and `storage.rules` only after the data migration and tests pass.

## Important operational notes

- The current Admin rule uses the existing fixed Admin email for compatibility. A later hardening step should replace email-based Admin detection with Firebase custom claims set only by a trusted Admin SDK backend.
- Client-side GPS checks are not proof of physical presence. High-assurance geofencing requires trusted server-side validation and anti-spoofing controls.
- The Firebase Web API key is a public client configuration value, not a server secret. Security must come from Firebase Auth and rules, not from hiding this key.
- Removing `.env.local` from the current branch does not erase it from Git history. If it contained credentials beyond public Firebase Web configuration, rotate those credentials and consider history cleanup.
