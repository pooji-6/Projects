import { initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getFirestore,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';

const config = {
  apiKey: process.env.REACT_APP_FIREBASE_API_KEY,
  authDomain: process.env.REACT_APP_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.REACT_APP_FIREBASE_PROJECT_ID,
  appId: process.env.REACT_APP_FIREBASE_APP_ID,
};

export const firebaseConfigured = Object.values(config).every(Boolean);

const app = firebaseConfigured ? initializeApp(config) : null;
export const auth = app ? getAuth(app) : null;
export const db = app ? getFirestore(app) : null;

function ensureConfigured() {
  if (!firebaseConfigured) {
    throw new Error('Firebase is not configured. Add the REACT_APP_FIREBASE_* values from your Firebase web app to .env and restart the app.');
  }
}

async function getAccount(firebaseUser) {
  const profile = await getDoc(doc(db, 'users', firebaseUser.uid));
  if (!profile.exists()) {
    throw new Error('Your account profile is missing. Contact the app administrator.');
  }
  const data = profile.data();
  return {
    uid: firebaseUser.uid,
    name: data.name,
    email: data.email,
    role: data.role,
  };
}

export function watchAuth(onAccount, onError) {
  ensureConfigured();
  return onAuthStateChanged(auth, async (firebaseUser) => {
    if (!firebaseUser) {
      onAccount(null);
      return;
    }
    try {
      onAccount(await getAccount(firebaseUser));
    } catch (error) {
      onError(error);
    }
  }, onError);
}

export async function registerAccount({ email, password, name, role }) {
  ensureConfigured();
  const { user } = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(user, { displayName: name });
  await setDoc(doc(db, 'users', user.uid), {
    name,
    email,
    role,
    createdAt: serverTimestamp(),
  });
  return { uid: user.uid, name, email, role };
}

export async function loginAccount({ email, password, role }) {
  ensureConfigured();
  const { user } = await signInWithEmailAndPassword(auth, email, password);
  const account = await getAccount(user);
  if (account.role !== role) {
    await signOut(auth);
    throw new Error(`No ${role} account matches that email and password.`);
  }
  return account;
}

export function logoutAccount() {
  ensureConfigured();
  return signOut(auth);
}

export function watchEquipment(onItems, onError) {
  ensureConfigured();
  return onSnapshot(collection(db, 'equipment'), (snapshot) => {
    onItems(snapshot.docs.map((entry) => ({ id: entry.id, ...entry.data() })));
  }, onError);
}

export function watchBookings(farmerUid, onItems, onError) {
  ensureConfigured();
  const bookingsQuery = query(collection(db, 'bookings'), where('farmerUid', '==', farmerUid));
  return onSnapshot(bookingsQuery, (snapshot) => {
    onItems(snapshot.docs.map((entry) => ({ id: entry.id, ...entry.data() })));
  }, onError);
}

export function createEquipmentListing(item) {
  ensureConfigured();
  return addDoc(collection(db, 'equipment'), {
    ...item,
    createdAt: serverTimestamp(),
  });
}

export function createBooking(booking) {
  ensureConfigured();
  return addDoc(collection(db, 'bookings'), {
    ...booking,
    createdAt: serverTimestamp(),
  });
}
