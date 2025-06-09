// apps/wallBreaker/app/index.tsx
import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ActivityIndicator, Text as RNText } from 'react-native';

// CORRECTED IMPORTS to match actual file names and babel.config.js aliases
import LoginScreen from './screens/Auth/Login'; // Changed from LoginScreen to Login
import GameScreen from './screens/Game/GameScreen';   

import { onAuthStateChange, initializeFirebaseClient } from '@expo-monorepo/firebase';
import { app as wallBreakerFirebaseAppInstance, errorDuringInitializationInConfig } from '../firebaseConfig';
import { User } from 'firebase/auth';

// --- Firebase Initialization Logic ---
let clientInitializationSuccessful = false;
let moduleLevelClientInitializationError: string | null = null; 
if (errorDuringInitializationInConfig) { 
    console.error("❌ WallBreaker AppRoot: Firebase config file itself had an error:", errorDuringInitializationInConfig);
    moduleLevelClientInitializationError = "Firebase config file initialization failed: " + (errorDuringInitializationInConfig.message || "Unknown config error");
} else if (!wallBreakerFirebaseAppInstance || !wallBreakerFirebaseAppInstance.options || typeof wallBreakerFirebaseAppInstance.name !== 'string') {
    console.error('❌ WallBreaker AppRoot: Firebase app instance from ../firebaseConfig is invalid or incomplete. Instance:', wallBreakerFirebaseAppInstance);
    moduleLevelClientInitializationError = "Firebase app instance from config is invalid or incomplete.";
} else {
    console.log("WallBreaker AppRoot: Attempting to call initializeFirebaseClient with app instance:", wallBreakerFirebaseAppInstance.name);
    if (initializeFirebaseClient(wallBreakerFirebaseAppInstance)) {
        clientInitializationSuccessful = true;
        console.log('✅ WallBreaker AppRoot: Call to initializeFirebaseClient SUCCEEDED.');
    } else {
        console.error('❌ WallBreaker AppRoot: Call to initializeFirebaseClient FAILED. Check shared package logs.');
        moduleLevelClientInitializationError = "Core Firebase services (initializeFirebaseClient) failed. Check shared package logs.";
    }
}
// --- End Firebase Initialization ---

export default function AppRoot() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [initializationErrorForDisplay, setInitializationErrorForDisplay] = useState<string | null>(moduleLevelClientInitializationError);

  useEffect(() => {
    if (moduleLevelClientInitializationError) { 
        console.warn("WallBreaker AppRoot useEffect: Aborting auth listener due to module-level init error.");
        setLoadingAuth(false); return; 
    }
    if (!clientInitializationSuccessful) { 
        console.error("WallBreaker AppRoot useEffect: Firebase client not successfully initialized.");
        setInitializationErrorForDisplay("Critical: Firebase services setup incomplete."); 
        setLoadingAuth(false); return; 
    }
    
    console.log('WallBreaker AppRoot useEffect: Setting up onAuthStateChange listener...');
    let unsubscribeFromAuth: (() => void) | null = null;
    try {
        unsubscribeFromAuth = onAuthStateChange((user) => { 
            console.log('WallBreaker AppRoot: Auth state changed. User:', user ? user.uid : 'null');
            setCurrentUser(user); 
            setLoadingAuth(false); 
        });
        console.log('WallBreaker AppRoot useEffect: onAuthStateChange listener attached.');
    } catch (e: any) { 
        console.error("WallBreaker AppRoot useEffect: CRITICAL ERROR setting up onAuthStateChange listener:", e.message, e);
        setInitializationErrorForDisplay("Failed to setup auth listener: " + e.message); 
        setLoadingAuth(false); 
    }
    return () => { if (unsubscribeFromAuth) { 
        console.log('WallBreaker AppRoot useEffect: Cleaning up onAuthStateChange listener...');
        unsubscribeFromAuth(); 
    }};
  }, []);

  if (initializationErrorForDisplay) { 
    return (
        <View style={styles.centered}>
            <RNText style={styles.errorText}>Application Initialization Error:</RNText>
            <RNText style={styles.errorTextDetail}>{initializationErrorForDisplay}</RNText>
            <RNText style={styles.errorTextDetail}>Please check console and ensure Firebase is correctly configured.</RNText>
        </View>
    );
  }
  if (loadingAuth) { 
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#007aff" />
        <RNText style={{marginTop: 10, color: '#555'}}>Authenticating...</RNText>
      </View>
    );
  }
  if (!currentUser) { 
    // The component itself is likely exported as 'default function LoginScreen'
    // but the file is Login.tsx, so the import becomes `import LoginScreen from '@screens/Auth/Login'`
    // The 'LoginScreen' part in the import is just a variable name you assign to the default export.
    return <LoginScreen onLoginSuccess={() => { /* Auth listener handles state change */ }} />; 
  }
  return <GameScreen userId={currentUser.uid} />;
}

const styles = StyleSheet.create({ 
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff', padding: 20, },
  errorText: { fontSize: 18, color: 'red', fontWeight: 'bold', textAlign: 'center', marginBottom: 10, },
  errorTextDetail: { fontSize: 14, color: 'red', textAlign: 'center', marginBottom: 5, }
});