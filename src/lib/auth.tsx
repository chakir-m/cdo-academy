import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  createUserWithEmailAndPassword, onAuthStateChanged, reload, sendEmailVerification, sendPasswordResetEmail,
  signInWithEmailAndPassword, signOut as fbSignOut, updateProfile, type User,
} from 'firebase/auth';
import { doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db, PROFESSOR_EMAIL } from './firebase';

/** Kept for later use: false = participants get no verification email and see no verification box. */
export const PARTICIPANT_EMAIL_VERIFICATION = false;

// Real accounts (Firebase Auth) and the participant profile in Firestore (users/{uid}).
// A new participant starts as "pending" and can use the platform only after the professor approves the account.

export type AccountStatus = 'pending' | 'approved' | 'rejected' | 'archived';
export interface Profile { name: string; organisation: string; email: string; status: AccountStatus; courses?: string[]; wanted?: string[] }

interface AuthState {
  ready: boolean;
  user: User | null;
  profile: Profile | null;
  /** The profile could not be read (for example the database or its rules are not set up yet). */
  profileError: string | null;
  /** The first answer from Firestore about the profile has arrived. */
  profileReady: boolean;
  createProfile: (name: string, organisation: string) => Promise<void>;
  isProfessor: boolean;
  register: (name: string, organisation: string, email: string, password: string, wanted?: string[]) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  resendVerification: () => Promise<void>;
  refreshUser: () => Promise<void>;
  signOut: () => Promise<void>;
}

const Ctx = createContext<AuthState | null>(null);

// The security rules accept exactly these fields, with status "pending".
// wanted: the course(s) the person asks to join (optional); the professor still chooses the enrolment when approving.
const writeProfile = async (u: User, name: string, organisation: string, wanted: string[] = []) => {
  const base = { name: name.trim(), organisation: organisation.trim(), email: u.email, status: 'pending', createdAt: serverTimestamp() };
  if (!wanted.length) return setDoc(doc(db, 'users', u.uid), base);
  // Rules published before course requests existed refuse the extra field: the account is then created without it.
  try { await setDoc(doc(db, 'users', u.uid), { ...base, wanted }); } catch { await setDoc(doc(db, 'users', u.uid), base); }
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [verified, setVerified] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileReady, setProfileReady] = useState(false);

  useEffect(() => onAuthStateChanged(auth, (u) => { setUser(u); setVerified(!!u?.emailVerified); setReady(true); }), []);

  useEffect(() => {
    setProfile(null); setProfileError(null); setProfileReady(false);
    if (!user) return;
    return onSnapshot(doc(db, 'users', user.uid),
      (s) => { setProfile(s.exists() ? (s.data() as Profile) : null); setProfileError(null); setProfileReady(true); },
      (e) => { setProfileError(e.code || e.message); setProfileReady(true); });
  }, [user]);

  const value = useMemo<AuthState>(() => ({
    ready, user, profile, profileError, profileReady,
    isProfessor: !!user && verified && user.email?.toLowerCase() === PROFESSOR_EMAIL,
    register: async (name, organisation, email, password, wanted) => {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(cred.user, { displayName: name.trim() });
      // Participants are not asked to verify their email: the professor approves each registration instead.
      // Set PARTICIPANT_EMAIL_VERIFICATION to true to send them the verification link again.
      if (PARTICIPANT_EMAIL_VERIFICATION || email.trim().toLowerCase() === PROFESSOR_EMAIL) await sendEmailVerification(cred.user).catch(() => undefined);
      await writeProfile(cred.user, name, organisation, wanted);
    },
    createProfile: async (name, organisation) => { if (auth.currentUser) await writeProfile(auth.currentUser, name, organisation); },
    signIn: async (email, password) => { await signInWithEmailAndPassword(auth, email.trim(), password); },
    resetPassword: async (email) => { await sendPasswordResetEmail(auth, email.trim()); },
    resendVerification: async () => { if (auth.currentUser) await sendEmailVerification(auth.currentUser); },
    refreshUser: async () => { if (auth.currentUser) { await reload(auth.currentUser); setVerified(auth.currentUser.emailVerified); await auth.currentUser.getIdToken(true); } },
    signOut: () => fbSignOut(auth),
  }), [ready, user, verified, profile, profileError, profileReady]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth must be used inside AuthProvider');
  return v;
}

/** Firebase error codes shown in plain words. */
export function authMessage(code: string, lang: 'en' | 'fr'): string {
  const m: Record<string, [string, string]> = {
    'auth/invalid-credential': ['Wrong email or password.', 'E-mail ou mot de passe incorrect.'],
    'auth/wrong-password': ['Wrong email or password.', 'E-mail ou mot de passe incorrect.'],
    'auth/user-not-found': ['Wrong email or password.', 'E-mail ou mot de passe incorrect.'],
    'auth/missing-password': ['Enter your password.', 'Saisissez votre mot de passe.'],
    'auth/invalid-email': ['This email address is not valid.', 'Cette adresse e-mail n’est pas valide.'],
    'auth/email-already-in-use': ['An account already exists with this email. Sign in instead.', 'Un compte existe déjà avec cet e-mail. Connectez-vous.'],
    'auth/weak-password': ['Choose a password of at least 8 characters.', 'Choisissez un mot de passe d’au moins 8 caractères.'],
    'auth/too-many-requests': ['Too many attempts. Wait a few minutes and try again.', 'Trop de tentatives. Patientez quelques minutes et réessayez.'],
    'auth/network-request-failed': ['No connection to the server. Check your internet connection.', 'Pas de connexion au serveur. Vérifiez votre connexion internet.'],
    'auth/operation-not-allowed': ['Email sign-in is not enabled in Firebase yet.', 'La connexion par e-mail n’est pas encore activée dans Firebase.'],
    'permission-denied': ['The database refused the request. The security rules may not be published yet.', 'La base de données a refusé la requête. Les règles de sécurité ne sont peut-être pas encore publiées.'],
  };
  const hit = m[code]; return hit ? hit[lang === 'fr' ? 1 : 0] : (lang === 'fr' ? 'Une erreur est survenue : ' : 'Something went wrong: ') + code;
}
