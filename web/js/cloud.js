// ==============================================================================
// GUÍA EN LENGUAJE SENCILLO
// Todo lo relacionado con la CUENTA: registrarse, entrar, recuperar contraseña,
// salir y borrar la cuenta. La contraseña va directo a Firebase por conexión
// cifrada; esta app nunca la guarda.
// La librería de Firebase está copiada en web/vendor para que la app abra sin internet.
// ==============================================================================
import { initializeApp } from "../vendor/firebase-app.js";
import * as A from "../vendor/firebase-auth.js";
import * as F from "../vendor/firebase-firestore.js";
import { cloudStore } from "./store.js";

export function openCloud(config, lang) {
  const app = initializeApp(config);
  // Recuerda la sesión en el teléfono para no pedir la contraseña cada vez.
  const auth = A.initializeAuth(app, { persistence: [A.indexedDBLocalPersistence, A.browserLocalPersistence] });
  auth.languageCode = lang; // idioma del correo de "olvidé mi contraseña"
  // Copia local en el teléfono: permite leer y registrar sin internet.
  const db = F.initializeFirestore(app, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) });
  return {
    auth, db,
    onUser: (fn) => A.onAuthStateChanged(auth, fn),
    signIn: (email, pass) => A.signInWithEmailAndPassword(auth, email, pass),
    signUp: (email, pass) => A.createUserWithEmailAndPassword(auth, email, pass),
    reset: (email) => A.sendPasswordResetEmail(auth, email),
    store: (uid, cb) => cloudStore(F, db, uid, cb),
    /** true = todo subió; false = pasaron 4 s y aún hay cambios sin subir. */
    synced: () => Promise.race([F.waitForPendingWrites(db).then(() => true), new Promise((r) => setTimeout(r, 4000, false))]),
    /** Cierra sesión y borra la copia local, para que nadie más la vea en este teléfono. */
    async signOut() { await A.signOut(auth); await this.clearLocal(); },
    async clearLocal() { await F.terminate(db); await F.clearIndexedDbPersistence(db).catch(() => {}); },
    /** Firebase exige confirmar la contraseña antes de borrar una cuenta. */
    confirmPassword: (pass) => A.reauthenticateWithCredential(auth.currentUser, A.EmailAuthProvider.credential(auth.currentUser.email, pass)),
    deleteUser: () => A.deleteUser(auth.currentUser),
  };
}
