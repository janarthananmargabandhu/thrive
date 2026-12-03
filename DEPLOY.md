# Deploying Thrive: from this folder to a live app with Firebase

This takes about 30 minutes the first time. When you're done:

- the app is live at `https://<your-project-id>.web.app`
- Google sign-in and cloud sync work on every device
- your code is saved on GitHub

Do the parts in order. Every command runs in **PowerShell, inside this folder**. To open it there, open the folder in File Explorer, click the address bar, type `powershell` and press Enter.

---

## Part 1: Install the tools (once)

1. **Node.js:** download the **LTS** version from https://nodejs.org and install it with the default options.
2. **Git:** download it from https://git-scm.com/download/win and install it with the default options.
3. **Close PowerShell and open it again** in this folder, so it can find the new tools. Then check both are installed:

   ```powershell
   node -v
   ```
   ```powershell
   git --version
   ```

   Each one should print a version number.
4. **Allow npm tools to run.** Windows blocks them by default. Run this once:

   ```powershell
   Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
   ```

   Type `Y` if it asks.
5. **Install the Firebase CLI:**

   ```powershell
   npm install -g firebase-tools
   ```
6. **Sign in to Firebase.** A browser window opens; pick your Google account:

   ```powershell
   firebase login
   ```

---

## Part 2: Create the Firebase project (once)

1. Go to https://console.firebase.google.com, click **Create a project**, and name it `thrive`. You can turn off Google Analytics.
   Note the **Project ID** it shows, for example `thrive-1a2b3`. You'll need it below.
2. **Add a web app:** on the project home, click the **</>** (Web) icon, give it a nickname such as `Thrive web`, and click **Register app**. You can tick "Also set up Firebase Hosting".
   Firebase shows a `firebaseConfig = { ... }` block. Keep this page open.
3. **Paste the config into the app:** open `firebase-config.js` in Notepad. Replace the line `window.THRIVE_FIREBASE = null;` with your values:

   ```js
   window.THRIVE_FIREBASE = {
     apiKey: "AIza...",
     authDomain: "thrive-1a2b3.firebaseapp.com",
     projectId: "thrive-1a2b3",
     storageBucket: "thrive-1a2b3.firebasestorage.app",
     messagingSenderId: "1234567890",
     appId: "1:1234567890:web:abc123"
   };
   ```

   Save the file. These values aren't secret: the database rules are what protect your data.
4. **Turn on Google sign-in:** go to **Build → Authentication → Get started → Sign-in method → Google**, switch it on, choose a support email, and click **Save**.
5. **Create the database:** go to **Build → Firestore Database → Create database**. Choose a location near you, for example `asia-south1 (Mumbai)`, select **Start in production mode**, and click **Create**.

You don't need to type the security rules by hand. They're in `firestore.rules` and deploy in Part 3.

---

## Part 3: Deploy the app to Firebase

1. In `sw.js`, raise the number in `const CACHE = "thrive-v7";` by one, for example to `thrive-v8`. Do this every time you deploy changes, so installed copies update.
2. Deploy the app and the database rules together. Use your own Project ID:

   ```powershell
   firebase deploy --project thrive-1a2b3
   ```
3. When it finishes, it prints **Hosting URL: https://thrive-1a2b3.web.app**. That's your app.
4. Open it, go to **Me → Cloud sync → Sign in with Google**, and check that it says "Signed in as …".
5. **On your phone:** open the same link.
   - Android (Chrome): open the **⋮** menu and choose **Add to Home screen**.
   - iPhone (Safari): tap **Share**, then **Add to Home Screen**.

   Then sign in under **Me → Cloud sync** with the same Google account.

The `web.app` and `firebaseapp.com` addresses are allowed to sign in automatically. If you also use GitHub Pages, add `<your-username>.github.io` under **Authentication → Settings → Authorized domains**.

---

## Part 4: Save the code on GitHub

This uses Git commands, so every folder uploads correctly.

1. Tell Git who you are (once):

   ```powershell
   git config --global user.name "Your Name"
   ```
   ```powershell
   git config --global user.email "you@example.com"
   ```
2. Turn this folder into a Git repository and make the first commit:

   ```powershell
   git init
   ```
   ```powershell
   git add .
   ```
   ```powershell
   git commit -m "Thrive app"
   ```
   ```powershell
   git branch -M main
   ```
3. Connect it to your GitHub repository:

   ```powershell
   git remote add origin https://github.com/<your-username>/thrive.git
   ```
4. Push. Your repository already has some files from the earlier web upload, so the first push uses `--force` to replace them with this folder:

   ```powershell
   git push -u origin main --force
   ```

   A browser window opens the first time to sign in to GitHub.
5. Check on GitHub that you can see `index.html`, `app.js`, `styles.css` and the icons. Every file sits at the top level, with no folders.

GitHub Pages is optional now that Firebase hosts the app. If you keep it on, it serves the same app at `https://<your-username>.github.io/thrive/`.

---

## Every time you change the app

1. Edit the files.
2. In `sw.js`, raise the `CACHE` number by one.
3. Deploy and save:

   ```powershell
   firebase deploy --project thrive-1a2b3
   ```
   ```powershell
   git add .
   ```
   ```powershell
   git commit -m "Describe what changed"
   ```
   ```powershell
   git push
   ```

Installed copies pick up the new version the next time they're opened. Close and reopen once if needed.

---

## If something goes wrong

| Problem | Fix |
| --- | --- |
| `firebase : File ... cannot be loaded because running scripts is disabled` | Run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` from Part 1, step 4. |
| `'firebase' is not recognized` or `'git' is not recognized` | Close and reopen PowerShell after installing. If it still fails, restart the computer. |
| The page is stuck on "Loading your day…" | Some files are missing. Run `firebase deploy` again from this folder, then reload with **Ctrl + Shift + R**. |
| "Sign-in failed: auth/unauthorized-domain" | Add the site's domain under **Authentication → Settings → Authorized domains**. |
| "Sync failed: permission-denied" | The rules didn't deploy. Run `firebase deploy --only firestore:rules --project <your-project-id>`. |
| No "Cloud sync" card in **Me** | `firebase-config.js` still says `null`, or the old version is cached. Check the file, deploy again, and reload with **Ctrl + Shift + R**. |
| `git push` is rejected | Use `git push -u origin main --force` the first time only, as in Part 4. |
