# HospioJob: locum app

A simple app for hourly healthcare work (locum), like a ride-sharing board:

- **Post a requirement**: anyone (a hospital, clinic or family) posts who they need (doctor, nurse, dentist, physiotherapist, lab technician, pharmacist, caretaker or other), the date, start time, hours (1–24), pay (per hour or total), place and a phone number.
- **Find work**: doctors, nurses and helpers browse open requirements by role, city and day, and **call or WhatsApp the poster directly**. No account is needed to browse or call.
- **Manage posts**: the poster can edit a post, mark it **Filled** (it leaves search), reopen it or delete it. Shifts that already ended today drop out of search on their own.
- **Home**: an advertisement banner (placeholder slides in `mobile/src/components/HeroBanner.tsx`), a "Post a locum requirement" button, today's numbers, roles and the latest posts.
- **Accounts**: name + mobile number + password, only needed to post.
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

Browsing and calling work without logging in. To post, open **Log in** and tap a demo account, or register a new one (it lives in the demo data too).

Anything you change (accounts, posts, filled status) is saved on that device only. **Account → Reset demo data** puts everything back to the starting data.

| Demo account | Mobile number | Password |
|---|---|---|
| Rahul Deshmukh (posts requirements) | 9876500001 | demo1234 |
| Dr. Priya Patil (looks for work) | 9876500002 | demo1234 |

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

`npm run seed -- --reset` wipes the database and reseeds. Data lives in `backend/data/locum.db`. The same demo logins work.

## Checks

```bash
cd backend && npm test
cd mobile && npx tsc --noEmit && npx expo lint
```

## Before going live

- Set `JWT_SECRET` to a long random value (the server warns when it is missing).
- Dates use India time (`TZ` defaults to `Asia/Kolkata`).
- Turn demo mode off by setting `EXPO_PUBLIC_API_URL` for builds (without it the app uses dummy data).
- Host the backend somewhere with a persistent disk for `data/` (or move to Postgres), serve it over HTTPS, and set `EXPO_PUBLIC_API_URL` for builds.
- Build store binaries with EAS: `npx eas-cli@latest build`.
- Replace the placeholder ad slides in `mobile/src/components/HeroBanner.tsx` with real ads.
- Not built yet: OTP login, password reset, reporting fake posts, push notifications, payments.
