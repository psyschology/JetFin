import { initializeApp, getApps, type FirebaseApp } from "firebase/app"
import { getAuth, type Auth } from "firebase/auth"
import { getDatabase, type Database } from "firebase/database"

// Public Firebase config (safe to expose on client)
const firebaseConfig = {
  apiKey: "AIzaSyDM5GmpauLfjxYTEYT3RBPgBAkcB6wKlp0",
  authDomain: "finance-tracker-d2471.firebaseapp.com",
  databaseURL: "https://finance-tracker-d2471-default-rtdb.firebaseio.com",
  projectId: "finance-tracker-d2471",
  storageBucket: "finance-tracker-d2471.appspot.com",
  messagingSenderId: "310472170865",
  appId: "1:310472170865:web:e8c9e5d64ccf051074ead0",
}

let app: FirebaseApp
let auth: Auth
let db: Database

export function getFirebaseApp(): FirebaseApp {
  if (!getApps().length) {
    app = initializeApp(firebaseConfig)
  } else {
    app = getApps()[0]!
  }
  return app
}

export function getFirebaseAuth(): Auth {
  if (!auth) {
    auth = getAuth(getFirebaseApp())
  }
  return auth
}

export function getFirebaseDb(): Database {
  if (!db) {
    db = getDatabase(getFirebaseApp())
  }
  return db
}
