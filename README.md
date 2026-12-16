# Hospiojob mobile app

A mobile app for healthcare hiring, modelled on hospiojob.com:

- **Jobs**: search and filter by specialization, location, hospital, experience, minimum salary (LPA) and job type; sort by latest, salary or experience; save jobs; apply with a note; track status (applied, reviewed, shortlisted, hired, rejected).
- **Locum shifts**: browse shifts by specialization, location, hospital, date, timing, minimum pay and open slots; request a shift; hospitals confirm or decline within the slot limit.
- **Healthcare marketplace**: 6 categories (licensing, furniture & equipment, ICU/OT/cath lab setup, medical equipment, NABH/NABL consultants, rent/lease); filter by service type, listing type, availability, budget and verified vendors; send enquiries.
- **Accounts**: job seeker, hospital/recruiter, vendor/consultant, plus an admin who verifies hospitals and vendors.
- **Profiles**: seeker profile with resume upload (PDF/Word, 5 MB); hospital and vendor profiles.
- **Languages**: English, मराठी, हिन्दी.

```
backend/   Node + Express + SQLite API (port 4000)
mobile/    Expo (SDK 58) + Expo Router app, TypeScript
```

## Run it (demo mode, no backend)

For now the app runs on **dummy data with dummy logins**: every API call is answered on the device by a built-in mock (`mobile/src/lib/mock/`), so no server is needed. Needs Node 20+.

```bash
cd mobile
npm install
npx expo start
```

Then:
- **Phone:** install **Expo Go** and scan the QR code.
- **iOS Simulator:** press `i`. **Android emulator:** press `a`. **Browser:** press `w`.

On the **Log in** screen, tap one of the demo accounts (Job seeker, Hospital, Vendor, Admin) to log in with one tap. You can also register new accounts; they live in the demo data too.

Anything you change (applications, job posts, shifts, listings, verifications) is saved on that device only. **Account → Reset demo data** puts everything back to the starting data. Resume upload records the file name, but files are not stored, so "View resume" is not available in demo mode.

| Role | Email | Password |
|---|---|---|
| Job seeker | seeker@hospiojob.test | demo1234 |
| Hospital | hospital@hospiojob.test | demo1234 |
| Vendor | vendor@hospiojob.test | demo1234 |
| Admin | admin@hospiojob.test | admin1234 |

## Run it with the real backend

Setting `EXPO_PUBLIC_API_URL` turns demo mode off and sends every call to that server.

```bash
cd backend
npm install
npm run seed
npm start
```

Then in a second terminal (use your computer's Wi-Fi IP so a phone can reach it):

```bash
cd mobile
EXPO_PUBLIC_API_URL=http://192.168.1.10:4000 npx expo start
```

`npm run seed -- --reset` wipes the database and reseeds. Data lives in `backend/data/`, uploaded resumes in `backend/uploads/`. The same demo logins work.

## Checks

```bash
cd backend && npm test
cd mobile && npx tsc --noEmit && npx expo lint
```

## Before going live

- Set `JWT_SECRET` to a long random value (the server warns when it is missing).
- Dates use India time (`TZ` defaults to `Asia/Kolkata`).
- Turn demo mode off by setting `EXPO_PUBLIC_API_URL` for builds (without it the app uses dummy data).
- Host the backend somewhere with a persistent disk for `data/` and `uploads/` (or move to Postgres and object storage), serve it over HTTPS, and set `EXPO_PUBLIC_API_URL` for builds.
- Build store binaries with EAS: `npx eas-cli@latest build`.
- Not built yet: password reset, email/SMS/push notifications, payments.
