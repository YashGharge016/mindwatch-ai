import { auth, googleProvider } from "./firebase-config.js";
import { 
    signInWithEmailAndPassword, 
    createUserWithEmailAndPassword, 
    signInWithPopup,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.9.0/firebase-auth.js";

// DOM Elements
const authForm = document.getElementById('authForm');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const authError = document.getElementById('authError');
const googleAuthBtn = document.getElementById('googleAuthBtn');

// Redirect if already logged in
onAuthStateChanged(auth, (user) => {
    if (user) {
        window.location.href = '/dashboard.html';
    }
});

if (authForm) {
    authForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        authError.textContent = '';
        
        const email = emailInput.value;
        const password = passwordInput.value;
        const mode = authForm.getAttribute('data-mode'); // 'login' or 'signup'
        
        try {
            if (mode === 'login') {
                await signInWithEmailAndPassword(auth, email, password);
                window.location.href = '/dashboard.html';
            } else {
                await createUserWithEmailAndPassword(auth, email, password);
                window.location.href = '/dashboard.html';
            }
        } catch (error) {
            console.error(error);
            // Simple error mapping for better UX
            if (error.code === 'auth/invalid-credential') {
                authError.textContent = 'Invalid email or password.';
            } else if (error.code === 'auth/email-already-in-use') {
                authError.textContent = 'Email is already in use.';
            } else if (error.code === 'auth/weak-password') {
                authError.textContent = 'Password should be at least 6 characters.';
            } else {
                authError.textContent = error.message;
            }
        }
    });
}

if (googleAuthBtn) {
    googleAuthBtn.addEventListener('click', async () => {
        authError.textContent = '';
        try {
            await signInWithPopup(auth, googleProvider);
            window.location.href = '/dashboard.html';
        } catch (error) {
            console.error(error);
            authError.textContent = error.message;
        }
    });
}
