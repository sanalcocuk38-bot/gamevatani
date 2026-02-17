import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyBqhMTGAZRh83urF_1qJCOpaH8DiLpKEM8",
    authDomain: "gamevatani.firebaseapp.com",
    projectId: "gamevatani",
    storageBucket: "gamevatani.firebasestorage.app",
    messagingSenderId: "961751733555",
    appId: "1:961751733555:web:5d68b3cc74d12f2e0c1a46",
    measurementId: "G-0HE6JNR9YM"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

export { app, auth, db };
