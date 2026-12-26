import { getApp, getApps, initializeApp } from 'firebase/app';
import { GoogleAuthProvider, getAuth, signInWithPopup, signOut } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: 'select_account' });

export interface GooglePopupResult {
  idToken: string;
  email: string;
  displayName: string;
}

export async function signInWithGooglePopup(): Promise<GooglePopupResult> {
  const result = await signInWithPopup(auth, provider);
  const idToken = await result.user.getIdToken();
  const email = result.user.email ?? '';
  const displayName =
    result.user.displayName?.trim() || email.split('@')[0] || 'Player';
  return { idToken, email, displayName };
}

export async function signOutGoogle(): Promise<void> {
  try {
    await signOut(auth);
  } catch {
    // Ignore Firebase sign-out errors
  }
}
