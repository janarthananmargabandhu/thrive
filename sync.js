// Thrive accounts and cloud sync (Firebase Authentication + Firestore).
// Does nothing until firebase-config.js has your Firebase config; then the app asks people to sign in.
//
// Sign-in: email + password (with email verification and password reset) or Google.
// Data: each account's Thrive data is one document, users/{uid}. Every change is saved on the
// device first, then uploaded 1.5 s later. Other signed-in devices get the change live.
// If two devices change things at nearly the same time, the most recent save wins.

const cfg = window.THRIVE_FIREBASE;
const app = window.ThriveApp;
if (cfg && cfg.apiKey && app) start();

async function start() {
  const state = (window.ThriveSync = { ready: false, user: null, lastSync: 0, error: "" });
  const changed = () => app.refresh();

  const base = "https://www.gstatic.com/firebasejs/10.12.2/";
  let fb;
  try {
    const mods = await Promise.all([import(base + "firebase-app.js"), import(base + "firebase-auth.js"), import(base + "firebase-firestore.js")]);
    fb = Object.assign({}, ...mods);
  } catch {
    app.authFailed("Couldn't load the sign-in service. Check your internet connection and try again.");
    return;
  }

  const fapp = fb.initializeApp(cfg);
  const auth = fb.getAuth(fapp);
  const db = fb.getFirestore(fapp);
  const device = localStorage.getItem("thrive-device") || (() => { const d = Math.random().toString(36).slice(2, 10); localStorage.setItem("thrive-device", d); return d; })();
  const ref = (uid) => fb.doc(db, "users", uid);
  let unsub = null, pushTimer = null, pendingName = "", live = null;

  const info = (u) => ({
    uid: u.uid,
    email: u.email || "",
    name: u.displayName || pendingName || "",
    verified: !!u.emailVerified,
    provider: (u.providerData && u.providerData[0] && u.providerData[0].providerId) === "google.com" ? "google" : "password",
  });

  async function push() {
    if (!state.user) return false;
    const s = app.snapshot();
    if (s.data.length > 900000) { state.error = "Your data is too big for one cloud save (about 1 MB). Download a backup and clear old finished tasks."; changed(); return false; }
    let ok = false;
    try {
      await fb.setDoc(ref(state.user.uid), { data: s.data, updatedAt: s.updatedAt || Date.now(), device, app: "thrive", v: 1 });
      state.lastSync = Date.now(); state.error = ""; ok = true;
    } catch (e) { state.error = "Sync failed: " + (e.code || e.message); }
    changed();
    return ok;
  }

  app.onLocalSave(() => { if (!state.user) return; clearTimeout(pushTimer); pushTimer = setTimeout(push, 1500); });

  fb.onAuthStateChanged(auth, (user) => {
    if (unsub) { unsub(); unsub = null; }
    clearTimeout(pushTimer);
    state.ready = true; state.error = "";
    if (!user) { state.user = null; app.signedOut(); return; }
    state.user = info(user);
    app.signedIn(state.user);
    const uid = user.uid;
    const syncedKey = "thrive-synced-" + uid;

    unsub = fb.onSnapshot(ref(uid), (snap) => {
      if (!state.user || state.user.uid !== uid) return;
      const local = app.snapshot();
      const remote = snap.exists() ? snap.data() : null;

      // First time this account is used on this device: decide which copy to keep.
      if (localStorage.getItem(syncedKey) !== "1") {
        localStorage.setItem(syncedKey, "1");
        if (remote && typeof remote.data === "string") {
          const when = new Date(remote.updatedAt || 0).toLocaleString();
          const useCloud = !app.hasData() || confirm(`Your account already has Thrive data in the cloud (last saved ${when}).\n\nOK: use the cloud data on this device.\nCancel: replace the cloud data with this device's data.`);
          if (useCloud) { app.apply(remote.data, remote.updatedAt); app.toast("Your data is synced"); }
          else push();
        } else push();
        state.lastSync = Date.now(); changed(); return;
      }

      if (!remote) { push(); return; }
      if (snap.metadata.hasPendingWrites) return; // our own upload echoing back
      if ((remote.updatedAt || 0) > local.updatedAt && typeof remote.data === "string") app.apply(remote.data, remote.updatedAt);
      else if ((remote.updatedAt || 0) < local.updatedAt) { push(); return; }
      state.lastSync = Date.now(); changed();
    }, (e) => { state.error = "Sync stopped: " + (e.code || e.message); changed(); });
  });

  // Pick up "email verified" after the person taps the link in their inbox.
  document.addEventListener("visibilitychange", async () => {
    if (document.hidden || !auth.currentUser || state.user && state.user.verified) return;
    try { await auth.currentUser.reload(); state.user = info(auth.currentUser); changed(); } catch {}
  });

  // If Google sign-in fell back to a full-page redirect, finish it here.
  fb.getRedirectResult(auth).catch(() => {});

  state.signUpEmail = async (name, email, password) => {
    pendingName = name || "";
    const cred = await fb.createUserWithEmailAndPassword(auth, email, password);
    if (name) { try { await fb.updateProfile(cred.user, { displayName: name }); } catch {} }
    try { await fb.sendEmailVerification(cred.user); } catch {}
    state.user = info(cred.user); changed();
  };
  state.signInEmail = (email, password) => fb.signInWithEmailAndPassword(auth, email, password);
  state.signInGoogle = async () => {
    const provider = new fb.GoogleAuthProvider();
    try { await fb.signInWithPopup(auth, provider); }
    catch (e) {
      if (e.code === "auth/popup-blocked" || e.code === "auth/operation-not-supported-in-this-environment") return fb.signInWithRedirect(auth, provider);
      if (e.code === "auth/popup-closed-by-user" || e.code === "auth/cancelled-popup-request") return;
      throw e;
    }
  };
  state.resetPassword = (email) => fb.sendPasswordResetEmail(auth, email);
  state.resendVerification = () => fb.sendEmailVerification(auth.currentUser);
  state.signOut = async () => {
    clearTimeout(pushTimer);
    if (unsub) { unsub(); unsub = null; }
    state.user = null;
    await fb.signOut(auth);
  };
  state.syncNow = push;
}
