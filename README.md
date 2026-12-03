# Thrive

A personal daily tracker for your health, habits, tasks, weight and thoughts, all in one place. It's built with plain HTML, CSS and JavaScript, so there's no build step and nothing to install.

## Features

- **Today:** a greeting with your name, a day score ring (water, sleep, steps, habits and skill), and cards for water, habits, today's tasks, a quick log of sleep, mood and steps, your daily skill, your journal, and a healthy tip.
- **Water in litres:** quick-add 250 ml, 500 ml, 750 ml or 1 L, or type any amount. A tank fills up as you drink, and a log lets you remove a wrong entry.
- **Habits:** add your own or pick from suggestions. Tick them off each day, see a 7-day dot row and your streak. Tap a habit to see a 5-week calendar, your best streak and 30-day rate, and to choose its days and colour.
- **Daily skill:** pick a skill and a daily goal in minutes. Includes a timer that chimes at your goal, a streak, a 14-day grid and notes on what you learned. It lives in the Habits tab.
- **Health:** log water, sleep, steps and mood for any day. See 7- or 30-day charts with goal lines and averages.
- **Weight & body:** log your weight in kg, see a 30- or 90-day trend line, your change, and your BMI once you add your height. Set a target weight to see how far you have to go.
- **Journal:** mood, “3 good things”, and free notes for each day. It saves as you type. Search your past entries.
- **Tasks:** works like Todoist. Type a task the way you'd say it:
  - Dates: `tomorrow`, `fri`, `15 dec`, `15/12`, `in 3 days`, `next week`
  - Times: `6pm`, `6:30pm`, `18:30`
  - Repeats: `every day`, `every weekday`, `every mon`, `monthly`
  - Priority `p1`–`p4` and labels like `#work`

  For example, `Gym every mon 7am #health`. Ticking off a repeating task moves it to its next date.
- **Healthy tips:** a tip card on Today. It picks a tip based on what you've logged (low sleep, low water, few steps, low mood). Flip through tips and save favourites.
- **Me:** your nickname and profile picture, a weekly review comparing this week with last week, the theme (Auto, Light or Dark), reminder settings, and backup and restore.
- **Reminders:** banners for water, the morning sleep log, skill practice, habits left, journal, bedtime and tasks that have a time. Turn on notifications to also get them while Thrive is in the background.
- Celebrations with confetti when you reach your water goal, finish all habits, or hit 100% for the day.
- Works offline and can be installed on a phone's home screen when it's served over https, for example from GitHub Pages.

### Made to be easy to use

- A short welcome setup the first time: your name, water goal, starter habits and sleep times
- While you type a task, a preview shows the date, time, repeat, priority and label it understood
- Tap any task to edit it
- **Undo** after most actions: completing or deleting tasks, logging water, ticking habits, restoring a backup
- **Move to today** for all overdue tasks in one tap
- Log health for past days: use ‹ › or tap any bar in a chart
- A red badge on the Tasks tab with the number due today
- Keyboard shortcuts on a computer: `N` new task, `1`–`6` switch tabs, `W` add water, `Esc` close
- Large tap targets, visible keyboard focus, screen-reader labels, and less motion when your device asks for it
- Asks the browser to keep your data safe from automatic cleanup, and reminds you to back up every two weeks

## Run it

Open `index.html` in a browser. That's all you need on a computer.

To try the offline and install features locally, serve the folder over http. For example, with Python installed:

```powershell
python -m http.server 8000
```

Then open http://localhost:8000.

## Put it on your phone

Once the app is live on GitHub Pages (see **Push to GitHub** below), open its link on your phone, then use **Add to Home screen**. On Android that's in Chrome's ⋮ menu. On iPhone, tap Share in Safari.

## Your data

Everything is saved in your browser's local storage on that one device. Nothing is sent anywhere unless you turn on cloud sync. Data from the earlier Daybook version carries over automatically, and old water counts in glasses are converted to litres.

Without cloud sync:

- Data doesn't sync between your phone and your computer.
- Clearing your browser data deletes it.

Use **Me → Download backup** now and then. To move your data to another device, use **Me → Restore from backup** there.

## Cloud sync with Firebase (optional)

For the full step-by-step setup, including hosting the app on Firebase, see [DEPLOY.md](DEPLOY.md). The short version is below.

Cloud sync lets you sign in with Google and keep the same data on your phone and computer. It's free on Firebase's Spark plan for one person's use. Do this after the app is on GitHub Pages, because you need its web address in step 5.

1. Go to https://console.firebase.google.com, click **Create a project**, name it (for example `thrive`), and finish the wizard. You can turn off Google Analytics.
2. **Add a web app:** on the project home, click the **</>** (Web) icon, give it a nickname, and click **Register app**. Don't tick Firebase Hosting. Firebase shows a `firebaseConfig` object. Copy the values inside it.
3. **Paste the config:** open `js/firebase-config.js` and replace `window.THRIVE_FIREBASE = null;` with:

   ```js
   window.THRIVE_FIREBASE = {
     apiKey: "…",
     authDomain: "…",
     projectId: "…",
     storageBucket: "…",
     messagingSenderId: "…",
     appId: "…"
   };
   ```

   These values are not secret. It's fine to push them to a public GitHub repository. The security rules in step 7 are what protect your data.
4. **Turn on Google sign-in:** go to **Build → Authentication → Get started → Sign-in method → Google**, switch it on, pick a support email, and click **Save**.
5. **Allow your site to sign in:** go to **Authentication → Settings → Authorized domains → Add domain**, and add `<your-username>.github.io`. `localhost` is already allowed for testing on your computer.
6. **Create the database:** go to **Build → Firestore Database → Create database**. Pick a location near you (for example `asia-south1` for India), and start in **production mode**.
7. **Lock it so only you can read your data:** in Firestore, open the **Rules** tab, replace everything with this, and click **Publish**:

   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /users/{uid} {
         allow read, write: if request.auth != null && request.auth.uid == uid;
       }
     }
   }
   ```
8. Bump `CACHE` in `sw.js`, then commit and push (see below). Open the app, go to **Me → Cloud sync → Sign in with Google**.
9. On your other device, open the same link and sign in with the same Google account. If both devices already have data, Thrive asks which copy to keep.

How it works:

- Your data is still saved on the device first, so the app works offline. Changes upload about 1.5 seconds later.
- Other signed-in devices get the changes live.
- If two devices change something at almost the same moment, the most recent save wins.
- All your data is kept as one Firestore document of up to 1 MB. That's room for many years of daily logs.

## Push to GitHub

Do this once to create the repository. You need Git installed (https://git-scm.com) and a GitHub account.

1. On GitHub, click **+ → New repository**, name it `thrive`, leave it **empty** (no README, no .gitignore), and click **Create repository**.
2. Open PowerShell in this folder, then run:

   ```powershell
   git init
   git add .
   git commit -m "Thrive app"
   git branch -M main
   git remote add origin https://github.com/<your-username>/thrive.git
   git push -u origin main
   ```

   The first push opens a browser window to sign in to GitHub.
3. On GitHub, go to **Settings → Pages**. Under **Source**, pick **Deploy from a branch**, choose `main` and `/ (root)`, and click **Save**. After a minute the app is live at `https://<your-username>.github.io/thrive/`.

Every time you change something later:

1. Bump `CACHE` in `sw.js` (for example `thrive-v8`) so installed copies update.
2. Run:

   ```powershell
   git add .
   git commit -m "Describe what changed"
   git push
   ```

## Project structure

```
thrive/
├── index.html             page shell
├── css/styles.css         all styles, light and dark themes
├── js/app.js              the whole app: state, views, task parser, habits, journal, reminders, backup
├── js/firebase-config.js  your Firebase config for cloud sync (null = off)
├── js/sync.js             optional cloud sync with Firebase
├── sw.js                  service worker for offline use
├── firebase.json          Firebase Hosting + Firestore settings (see DEPLOY.md)
├── firestore.rules        database rules: each person sees only their own data
├── manifest.webmanifest   lets the app be installed on a phone
└── icons/                 app icons (SVG and PNG)
```

## Ideas for later

- Workout log (exercises, sets, reps) and a meal or calorie log
- Medication and supplement reminders
- Period and cycle tracking
- Expense tracking
- Import steps automatically from Google Fit or Apple Health
