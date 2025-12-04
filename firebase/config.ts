// firebase/config.ts
import { initializeApp, getApps, getApp } from "firebase/app";
import { getDatabase } from "firebase/database";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyDJ9cBlvqWJcS27EtLuS__h1f9CK2EhKK4",
  authDomain: "reactnative-a1bd5.firebaseapp.com",
  databaseURL: "https://reactnative-a1bd5-default-rtdb.firebaseio.com",
  projectId: "reactnative-a1bd5",
  storageBucket: "reactnative-a1bd5.firebasestorage.app",
  messagingSenderId: "559681654027",
  appId: "1:559681654027:web:722e47bcf2e3318041a60e",
  measurementId: "G-FF2YKEW1X5",
};

// Initialize Firebase only once
let app;
if (getApps().length === 0) {
  app = initializeApp(firebaseConfig);
} else {
  app = getApp();
}

export const db = getDatabase(app);
export const auth = getAuth(app);
export default app;