// Thrive cloud sync with Firebase (Google sign-in + Firestore).
// Does nothing until firebase-config.js has your Firebase config.
//
// How it works: your whole Thrive data is stored as one document, users/{your uid}.
// Every change on a device is saved locally first, then uploaded 1.5 s later.
// Other signed-in devices get the change live. If two devices change things at
// nearly the same time, the most recent save wins.

const cfg = window.THRIVE_FIREBASE;
const app = window.ThriveApp;
if (cfg && cfg.apiKey && app) start();

async function start() {
  const state = (window.ThriveSync = { ready: false, user: null, lastSync: 0, error: "" });
  const changed = () => app.refresh();
  changed();

  const base = "https://www.gstatic.com/firebasejs/10.12.2/";
  let fb;
  try {
    const mods = await Promise.all([import(base + "firebase-app.js"), import(base + "firebase-auth.js"), import(base + "firebase-firestore.js")]);
    fb = Object.assign({}, ...mods);
  } catch {
    state.error = "Couldn't load Firebase. Check your internet connection and reload.";
    state.ready = true; changed(); return;
  }

  const fapp = fb.initializeApp(cfg);
  const auth = fb.getAuth(fapp);
  const db = fb.getFirestore(fapp);
  const device = localStorage.getItem("thrive-device") || (() => { const d = Math.random().toString(36).slice(2, 10); localStorage.setItem("thrive-device", d); return d; })();
  const ref = (uid) => fb.doc(db, "users", uid);
  let unsub = null, pushTimer = null;

  async function push() {
    if (!state.user) return;
    const s = app.snapshot();
    if (s.data.length > 900000) { state.error = "Your data is too big for one cloud save (about 1 MB). Download a backup and clear old finished tasks."; changed(); return; }
    try {
      await fb.setDoc(ref(state.user.uid), { data: s.data, updatedAt: s.updatedAt || Date.now(), device, app: "thrive", v: 1 });
      state.lastSync = Date.now(); state.error = "";
    } catch (e) { state.error = "Sync failed: " + (e.code || e.message); }
    changed();
  }

  app.onLocalSave(() => { if (!state.user) return; clearTimeout(pushTimer); pushTimer = setTimeout(push, 1500); });

  fb.onAuthStateChanged(auth, (user) => {
    if (unsub) { unsub(); unsub = null; }
    state.user = user ? { uid: user.uid, email: user.email || user.displayName || "your account" } : null;
    state.ready = true; state.error = ""; changed();
    if (!user) return;

    unsub = fb.onSnapshot(ref(user.uid), (snap) => {
      const local = app.snapshot();
      const remote = snap.exists() ? snap.data() : null;

      // First sign-in on this device: decide which copy to keep.
      if (localStorage.getItem("thrive-synced-uid") !== user.uid) {
        localStorage.setItem("thrive-synced-uid", user.uid);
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

  state.signIn = async () => {
    const provider = new fb.GoogleAuthProvider();
    try { await fb.signInWithPopup(auth, provider); }
    catch (e) {
      if (e.code === "auth/popup-blocked" || e.code === "auth/operation-not-supported-in-this-environment") return fb.signInWithRedirect(auth, provider);
      if (e.code !== "auth/popup-closed-by-user" && e.code !== "auth/cancelled-popup-request") { state.error = "Sign-in failed: " + (e.code || e.message); changed(); }
    }
  };
  state.signOut = () => fb.signOut(auth);
  state.syncNow = push;
}
