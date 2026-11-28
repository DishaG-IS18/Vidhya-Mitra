# Vidya Mitra – Learning app for rural government schools (Karnataka)

Classes 1–10 · Kannada / English / Hindi · Teacher & student login · Notes · Videos · Quizzes ·
Progress & attendance reports · Works with low / no internet.

```
vidya-mitra/
├── backend/    Node.js + Express + SQLite API (also serves the app and uploaded files)
└── frontend/
    ├── www/    The app (installable PWA: works offline)
    └── capacitor.config.json, package.json   -> builds the Android APK
```

## 1. Run on your computer
```bash
cd backend
npm install
npm start            # http://localhost:3000
```
The first screen asks **Login as Student** or **Login as Teacher**. Students can log in with just User ID + password, or tap *Create new account* (name, class, User ID, password). Teacher accounts cannot be self-created (security): the first one is made at first start, more with `npm run add-teacher`.

Demo logins (dev only): teacher / Teacher@123 · student1 / student123 (class 5)

## 2. How the features work
| Feature | How |
|---|---|
| Login | bcrypt-hashed passwords, JWT (30 days, so phones stay logged in offline), login rate-limit, Helmet. Students self-register, or teachers add them (Students tab; teachers can also reset a forgotten password). Extra teachers: `npm run add-teacher -- "Name" username password` |
| Notes / videos | Teacher > Upload: class, subject, chapter, title, text, link, or pdf/mp4/jpg/mp3 file |
| Offline | App shell cached by service worker; every screen opened once is cached on the phone; "Save for offline" downloads a video/PDF; quiz results and attendance taken offline are queued and auto-sync when internet returns (the ⏳ badge shows pending items) |
| Quizzes | Teacher writes `Question \| opt1 \| opt2 \| opt3 \| opt4 \| correct-number`; students answer offline; server re-grades every submission |
| Reports | Teacher > Reports: attendance % + quiz average per student, date range, CSV export. Students see their own |
| Languages | UI in ಕನ್ನಡ / English / हिन्दी; each note/quiz is tagged with its language |

Tip for very poor networks: upload videos compressed (e.g. 480p mp4, HandBrake) and give students "Save for offline" once at school Wi-Fi.

## 3. Put the server online (needed once for real use)
Pick one:
* **Cheap cloud** (Render, Railway, Fly.io, any VPS): deploy the `vidya-mitra` folder, build command `cd backend && npm install`, start command `cd backend && npm start`. Attach a **persistent disk** and set `DATA_DIR` to it (database + uploads live there). Set env vars from `backend/.env.example`. You get an https:// address.
* **School-local server** (old PC / Raspberry Pi in the school, students on school Wi-Fi): works with zero internet. Use HTTPS via a reverse proxy (Caddy) if you want install/offline features; plain http works for the app but not the service worker.

Back up `school.db` and `uploads/` regularly.

## 4. Get the app on mobile
### Option A – Install as app (fastest, no Play Store)
Open your https:// address in Chrome on Android → ⋮ menu → **Add to Home screen / Install app**.

### Option B – Android APK (shareable file / Play Store)
1. Install Node.js and Android Studio.
2. Edit `frontend/www/config.js` → `window.API_BASE = 'https://your-server-address';` (no trailing slash)
3. ```bash
   cd frontend
   npm install
   npx cap add android
   npx cap sync
   npx cap open android
   ```
4. In Android Studio: **Build > Build Bundle(s)/APK(s) > Build APK(s)** for a test APK
   (`android/app/build/outputs/apk/debug/`), or **Build > Generate Signed Bundle/APK** for the Play Store (.aab).
5. Install on phones: send the APK by WhatsApp / Bluetooth / SD card, enable "Install unknown apps", tap to install. Or `adb install app-debug.apk`.
6. Custom icon: put a 1024×1024 `icon.png` in `frontend/resources/` and run `npx @capacitor/assets generate --android`.
7. iPhone: `npx cap add ios` (needs a Mac + Xcode).

## 5. Before going live
* Change the teacher password; set a strong `JWT_SECRET`.
* Serve over HTTPS.
* Follow Karnataka education department / school rules on student data (only name, class, username are stored).
* Add content: Learn > upload notes per class/subject/chapter; create quizzes.

## Known limits / next steps
Uploads and creating quizzes need internet (teacher side); attendance/quiz results work offline.
Ideas: SMS/WhatsApp alerts to parents, teacher-uploaded audio lessons, student password change, text-to-speech for Kannada.
