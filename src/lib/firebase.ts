import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';

// Firebase web configuration. These values are public by design: they only identify the project.
// Access to data is controlled by the Firestore security rules (firestore.rules) and by Firebase Auth.
const firebaseConfig = {
  apiKey: 'AIzaSyAra_PKfXnejmWFOTTMUhli1b7zLl7xfHY',
  authDomain: 'cdo-academy.firebaseapp.com',
  projectId: 'cdo-academy',
  storageBucket: 'cdo-academy.firebasestorage.app',
  messagingSenderId: '934497309474',
  appId: '1:934497309474:web:d99480c621f64c0a5a4b7b',
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

// Local test builds only (VITE_EMU=1): talk to the Firebase emulators instead of the real project.
if (import.meta.env.VITE_EMU === '1') {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
}

/** The professor account. The same address is checked in firestore.rules, with a verified email. */
export const PROFESSOR_EMAIL = ['chakirsmi', 'gmail.com'].join('@');
