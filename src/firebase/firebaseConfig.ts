import AsyncStorage from "@react-native-async-storage/async-storage";
import { getApp, getApps, initializeApp } from "firebase/app";
import {
    getAuth,
    initializeAuth,
    type Auth,
    type Persistence,
} from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { Platform } from "react-native";

type FirebaseAuthWithNativePersistence = typeof import("firebase/auth") & {
  getReactNativePersistence: (storage: typeof AsyncStorage) => Persistence;
};

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY?.trim(),
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim(),
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID?.trim(),
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET?.trim(),
  messagingSenderId:
    process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID?.trim(),
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID?.trim(),
};

const missingEnvironmentVariables = Object.entries(firebaseConfig)
  .filter(([, value]) => !value)
  .map(([key]) => key);

if (missingEnvironmentVariables.length > 0) {
  throw new Error(
    `Missing Firebase environment variables: ${missingEnvironmentVariables.join(
      ", ",
    )}`,
  );
}

if (!firebaseConfig.apiKey?.startsWith("AIza")) {
  throw new Error(
    "Invalid Firebase API key format. Check EXPO_PUBLIC_FIREBASE_API_KEY in the root .env file.",
  );
}

/*
 * Temporary debugging:
 * This prints only a masked version of the key so we can confirm
 * which .env value Expo is loading.
 */
console.log("Firebase configuration loaded:", {
  apiKeyStart: firebaseConfig.apiKey.substring(0, 12),
  apiKeyEnd: firebaseConfig.apiKey.slice(-8),
  projectId: firebaseConfig.projectId,
  authDomain: firebaseConfig.authDomain,
});

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

function createFirebaseAuth(): Auth {
  if (Platform.OS === "web") {
    return getAuth(app);
  }

  try {
    const nativeAuthModule =
      require("firebase/auth") as FirebaseAuthWithNativePersistence;

    const persistence =
      nativeAuthModule.getReactNativePersistence(AsyncStorage);

    return initializeAuth(app, {
      persistence,
    });
  } catch (error) {
    /*
     * During Fast Refresh, Auth may already be initialized.
     * In that case, Firebase throws an already-initialized error,
     * so return the existing Auth instance.
     */
    return getAuth(app);
  }
}

export const auth = createFirebaseAuth();
export const db = getFirestore(app);

export default app;
