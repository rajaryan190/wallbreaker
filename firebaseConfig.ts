import { initializeApp, FirebaseApp, getApp, getApps } from "firebase/app";

// --- YOUR WALLBREAKER FIREBASE PROJECT CONFIGURATION ---
const wallBreakerFirebaseConfig = {
  apiKey: "AIzaSyBBMiEPJ_L0SKMBXZJNsUJsbvRnm7h53z0", // Your actual key
  authDomain: "wallbreaker-cf066.firebaseapp.com",   // Your actual domain
  projectId: "wallbreaker-cf066",                   // Your actual project ID
  storageBucket: "wallbreaker-cf066.appspot.com",   // Your actual bucket (verify .appspot.com format)
  messagingSenderId: "112431705356",                // Your actual sender ID
  appId: "1:112431705356:web:4ca5c9ebeff2bd1d096d29", // Your actual app ID
  measurementId: "G-6NB82HRS8X"                     // Your actual measurement ID (optional)
};
// ---------------------------------------------------------

const WALLBREAKER_APP_NAME = "WallBreakerAppInstance";

let wallBreakerApp: FirebaseApp;
let initializationError: any = null;

if (getApps().find(app => app.name === WALLBREAKER_APP_NAME)) {
  console.log(`Firebase app "${WALLBREAKER_APP_NAME}" already initialized. Getting instance.`);
  wallBreakerApp = getApp(WALLBREAKER_APP_NAME);
} else {
  try {
    console.log("Attempting to initialize Firebase for WallBreaker with config for app name:", WALLBREAKER_APP_NAME);
    wallBreakerApp = initializeApp(wallBreakerFirebaseConfig, WALLBREAKER_APP_NAME);
    console.log('✅ Firebase app instance CREATED for WallBreaker. App Name:', wallBreakerApp.name);
  } catch (error: any) {
    console.error('❌ CRITICAL ERROR during initializeApp in wallBreaker/firebaseConfig.ts:', error);
    initializationError = error;
    // @ts-ignore - Fallback to prevent crash on import, error should be handled by AppRoot
    wallBreakerApp = {} as FirebaseApp;
  }
}

export const app = wallBreakerApp;
export const errorDuringInitializationInConfig = initializationError;
