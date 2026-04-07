// Import the functions you need from the SDKs you need
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.9.0/firebase-app.js";
import { getAuth, GoogleAuthProvider } from "https://www.gstatic.com/firebasejs/10.9.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.9.0/firebase-firestore.js";

// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// Replace this with your actual Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyAYothWu8uegZ6USKLJwI_RM4dWuD16pYU",
  authDomain: "mindwatch-cbaa4.firebaseapp.com",
  projectId: "mindwatch-cbaa4",
  storageBucket: "mindwatch-cbaa4.firebasestorage.app",
  messagingSenderId: "183961177048",
  appId: "1:183961177048:web:d2074274c611d6e222c0ad"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const googleProvider = new GoogleAuthProvider();

export { app, auth, db, googleProvider };
