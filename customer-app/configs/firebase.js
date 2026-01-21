import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { initializeAuth, getAuth, getReactNativePersistence } from "firebase/auth";
import { getFunctions } from "firebase/functions";
import AsyncStorage from "@react-native-async-storage/async-storage";

const firebaseConfig = {
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
    measurementId: process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID
};

let app;
let db;
let auth;
let functions;

try {
    if (firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId) {
        app = initializeApp(firebaseConfig);
        db = getFirestore(app);
        
        // Initialize Auth with AsyncStorage persistence
        // This ensures users stay logged in across app restarts
        try {
            // Try to initialize with AsyncStorage persistence
            auth = initializeAuth(app, {
                persistence: getReactNativePersistence(AsyncStorage)
            });
        } catch (authError) {
            // If auth is already initialized (e.g., during hot reload), get existing instance
            if (authError.code === 'auth/already-initialized') {
                auth = getAuth(app);
            } else {
                // For any other error, fallback to default auth
                console.warn('Failed to initialize auth with AsyncStorage, using default:', authError.message);
                auth = getAuth(app);
            }
        }
        
        functions = getFunctions(app);
        
        console.log('✅ Firebase initialized successfully');
    } else {
        console.error('❌ Firebase config is missing required environment variables');
        console.error('Missing:', {
            apiKey: !firebaseConfig.apiKey,
            projectId: !firebaseConfig.projectId,
            appId: !firebaseConfig.appId
        });
    }
} catch (error) {
    console.error('❌ Error initializing Firebase:', error);
    console.error('Error details:', error.message, error.stack);
}

// Ensure exports are never undefined (fallback to prevent crashes)
export { db, auth, functions };
export default app;