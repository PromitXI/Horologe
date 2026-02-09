import { initializeApp } from 'firebase/app';
import { getAuth, signInWithPopup, GoogleAuthProvider, signOut, User, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, doc, setDoc, getDoc, enableIndexedDbPersistence } from 'firebase/firestore';
import { getAnalytics, Analytics } from 'firebase/analytics';
import { UserProfile, AppState } from '../types';

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCqqTi-C8wifyYwOT1tA_IhV57q7jH97NQ",
  authDomain: "horologe-a7d05.firebaseapp.com",
  projectId: "horologe-a7d05",
  storageBucket: "horologe-a7d05.firebasestorage.app",
  messagingSenderId: "103765527654",
  appId: "1:103765527654:web:ac2bb99a0769d39c21f1a7",
  measurementId: "G-PM59PPG9WC"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Attempt to enable offline persistence
try {
  // This helps when connection is gone
  enableIndexedDbPersistence(db).catch((err) => {
      console.log("Persistence failed", err.code);
  });
} catch (e) {
  // Ignore environment errors
}

// Analytics can fail in some environments (e.g. ad blockers), so we wrap it
let analytics: Analytics | null = null;
try {
  analytics = getAnalytics(app);
} catch (e) {
  console.warn("Firebase Analytics failed to initialize", e);
}

export { auth, db, analytics, onAuthStateChanged };

export const loginWithGoogle = async () => {
  const provider = new GoogleAuthProvider();
  try {
    const result = await signInWithPopup(auth, provider);
    return result.user;
  } catch (error) {
    throw error;
  }
};

export const logoutUser = async () => {
  await signOut(auth);
};

export const syncUserProfile = async (user: User): Promise<UserProfile> => {
  const userRef = doc(db, "users", user.uid);
  try {
    const userSnap = await getDoc(userRef);

    if (!userSnap.exists()) {
      // Create new profile
      const profile: UserProfile = {
        id: user.uid,
        name: user.displayName || "Scholar User",
        email: user.email || "",
        avatar: user.photoURL || `https://api.dicebear.com/7.x/notionists/svg?seed=${user.uid}&backgroundColor=e0e7ff`
      };
      // Initialize with merge true to be safe
      await setDoc(userRef, { profile }, { merge: true });
      return profile;
    } else {
      const data = userSnap.data();
      return (data?.profile as UserProfile) || {
        id: user.uid,
        name: user.displayName || "Scholar User",
        email: user.email || "",
        avatar: user.photoURL || `https://api.dicebear.com/7.x/notionists/svg?seed=${user.uid}&backgroundColor=e0e7ff`
      };
    }
  } catch (error) {
    console.error("Error syncing profile:", error);
    return {
        id: user.uid,
        name: user.displayName || "Offline User",
        email: user.email || "",
        avatar: user.photoURL || `https://api.dicebear.com/7.x/notionists/svg?seed=${user.uid}&backgroundColor=e0e7ff`
    };
  }
};

export const saveCloudState = async (userId: string, state: Partial<AppState>) => {
    if (!userId) return;
    const { userPlan, scores, integrateCalendar } = state;
    const userRef = doc(db, "users", userId);
    
    // We explicitly save strictly the data we need under 'data' key
    // Using merge: true ensures we don't overwrite the 'profile' key
    try {
        await setDoc(userRef, { 
            data: { 
                userPlan: userPlan === undefined ? null : userPlan, 
                scores: scores || [], 
                integrateCalendar: integrateCalendar || false 
            } 
        }, { merge: true });
    } catch (e) {
        console.error("Error saving cloud state:", e);
        throw e;
    }
}

export const loadCloudState = async (userId: string): Promise<Partial<AppState> | null> => {
    if (!userId) return null;
    try {
        const userRef = doc(db, "users", userId);
        const snap = await getDoc(userRef);
        
        if (snap.exists()) {
            const val = snap.data();
            if (val && val.data) {
                return val.data as Partial<AppState>;
            }
        }
        return null;
    } catch (e) {
        console.error("Error loading cloud state:", e);
        return null;
    }
}