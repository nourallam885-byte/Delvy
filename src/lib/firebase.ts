// Import the functions you need from the SDKs you need
import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore, enableIndexedDbPersistence } from "firebase/firestore";
import { getAuth } from "firebase/auth";

// Your web app's Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyBpNdLU1OvcG3eJcUiVB0MrwSOmKRcgsmE",
    authDomain: "newver-a527d.firebaseapp.com",
    projectId: "newver-a527d",
    storageBucket: "newver-a527d.firebasestorage.app",
    messagingSenderId: "727986668873",
    appId: "1:727986668873:web:38999577c1a6c1f4c38698",
};


// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const db = getFirestore(app);
const auth = getAuth(app);

// Enable offline persistence
if (typeof window !== 'undefined') {
    try {
        enableIndexedDbPersistence(db)
            .catch((err) => {
                if (err.code == 'failed-precondition') {
                    // Multiple tabs open, persistence can only be enabled
                    // in one tab at a a time.
                    console.warn('Firestore persistence failed: multiple tabs open.');
                } else if (err.code == 'unimplemented') {
                    // The current browser does not support all of the
                    // features required to enable persistence
                    console.warn('Firestore persistence not available in this browser.');
                }
            });
    } catch (e) {
        console.error("Error enabling firestore persistence", e);
    }
}


export { app, db, auth };
