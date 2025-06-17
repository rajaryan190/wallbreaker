// packages/firebase/src/auth.ts
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signOut,
  Auth,
  User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  Firestore,
} from 'firebase/firestore';
import { FirebaseApp } from 'firebase/app';

// --- MODULE-LEVEL STATE for the SHARED FIREBASE SERVICE ---
let appInstanceUsed: FirebaseApp | null = null;
let authService: Auth | null = null;
let dbService: Firestore | null = null;
let isClientInitialized = false;

// --- Autoclicker GameState Definition (Example, if still needed in this shared file) ---
export interface GameState {
  globalClicks: number;
  currentClicks: number;
  items: {
    [itemId: string]: number;
  };
  version: number;
}
const DEFAULT_GAME_STATE: GameState = {
  globalClicks: 0,
  currentClicks: 0,
  items: {},
  version: 1,
};

// --- WallBreaker GameState Definition ---
export interface OwnedGloveData {
  level: number; // Player's level/progression with this glove type (could be # of successful wall breaks with it, or just 1 if owned)
  damageUpgrades: number; // Number of +damage upgrades purchased
  critChanceUpgrades: number; // Number of +crit chance upgrades purchased
  // critMultiplierUpgrades: number; // If multiplier itself is upgradable
  // --- MODIFICATION: Make durability optional (Bare Knuckles don't have it) ---
  durability?: number; // Current durability. Max durability comes from GloveTypeDefinition. Optional for gloves that don't use it.
  // Future: specific ability levels like 'earthquakePunchLevel', 'frenzyModeCharges'
}
export interface WallBreakerGameState {
  bp: number;
  gems: number; // Premium currency (for cosmetics, boosters)
  currentWallLevel: number;
  currentWallHp: number;
  ownedGloveTypes: {
    [gloveTypeId: string]: OwnedGloveData; // Tracks owned glove types and their stats/upgrades
  };
  equippedGloveTypeId: string | null; // ID of the currently equipped glove type
  autoClickerLevel: number; // Level of the general auto-clicker
  // unlockedFeatures: string[]; // To track general unlocks like "co_op_mode", "auto_clicker_lvl1"
  championTokens: number; // For prestige system
  version: number; // For schema migrations
}

// Default state for new WallBreaker players (matches GDD start)
// Wooden Wall HP is 500. Bare Knuckles are the starting glove.
export const DEFAULT_WALLBREAKER_GAME_STATE: WallBreakerGameState = {
  bp: 0,
  gems: 0,
  currentWallLevel: 1,
  currentWallHp: 500, // HP of the first wall (Wooden Wall) - Matches GDD Lvl 1
  ownedGloveTypes: {
    // --- MODIFICATION: Start with Bare Knuckles owned ---
    bare_knuckles: {
      level: 1,
      damageUpgrades: 0,
      critChanceUpgrades: 0,
      // Durability is optional and omitted for Bare Knuckles
    },
  },
  equippedGloveTypeId: 'bare_knuckles', // --- MODIFICATION: Start with Bare Knuckles equipped ---
  autoClickerLevel: 0,
  // unlockedFeatures: [],
  championTokens: 0,
  version: 1, // Keep version 1 for now
};

export function initializeFirebaseClient(
  providedAppInstance: FirebaseApp,
): boolean {
  if (
    !providedAppInstance ||
    typeof providedAppInstance.name !== 'string' ||
    !providedAppInstance.options
  ) {
    console.error(
      '❌ initializeFirebaseClient (packages/firebase): Invalid or incomplete FirebaseApp instance provided. Aborting initialization. Instance:',
      providedAppInstance,
    );
    isClientInitialized = false;
    return false;
  }

  if (
    isClientInitialized &&
    appInstanceUsed &&
    appInstanceUsed.name === providedAppInstance.name
  ) {
    // console.warn(`packages/firebase: Firebase client already initialized with app "${providedAppInstance.name}". Skipping re-initialization.`);
    return true;
  }

  console.log(
    `packages/firebase: Attempting to initialize client services with Firebase app: "${providedAppInstance.name}"`,
  );
  try {
    authService = getAuth(providedAppInstance);
    dbService = getFirestore(providedAppInstance);
    appInstanceUsed = providedAppInstance;
    isClientInitialized = true;
    console.log(
      `✅ packages/firebase: Client services (auth, db) initialized successfully for app "${providedAppInstance.name}". isClientInitialized = ${isClientInitialized}`,
    );
    return true;
  } catch (error) {
    console.error(
      `❌ packages/firebase: Failed to initialize client services (getAuth, getFirestore) for app "${providedAppInstance.name}":`,
      error,
    );
    isClientInitialized = false;
    authService = null;
    dbService = null;
    appInstanceUsed = null;
    return false;
  }
}

function checkInitialized() {
  // console.log(`packages/firebase: checkInitialized() called. Current isClientInitialized status: ${isClientInitialized}. Required services (authService, dbService) are ${authService ? 'set' : 'null'}, ${dbService ? 'set' : 'null'}.`);
  if (!isClientInitialized || !authService || !dbService) {
    const appNameToLog = appInstanceUsed ? appInstanceUsed.name : 'None';
    console.error(
      `packages/firebase: Firebase client is not properly initialized. isClientInitialized=${isClientInitialized}, authService=${!!authService}, dbService=${!!dbService}. Last app instance used/attempted: ${appNameToLog}`,
    );
    throw new Error(
      `Firebase client not properly initialized. Call initializeFirebaseClient successfully first. (App: ${appNameToLog})`,
    );
  }
}

// --- Authentication Functions ---
export async function signUpWithEmail(
  email: string,
  password: string,
): Promise<User> {
  checkInitialized();
  const userCredential = await createUserWithEmailAndPassword(
    authService!,
    email,
    password,
  );
  if (userCredential.user) {
    await saveGameState(userCredential.user.uid, DEFAULT_GAME_STATE); // For AutoClicker (keeping this)
    await saveWallBreakerGameState(
      userCredential.user.uid,
      DEFAULT_WALLBREAKER_GAME_STATE,
    ); // For WallBreaker
    console.log(
      '✅ Default game states (AutoClicker & WallBreaker) created for new user:',
      userCredential.user.uid,
    );
  }
  return userCredential.user;
}

export async function signInWithEmail(
  email: string,
  password: string,
): Promise<User> {
  checkInitialized();
  const userCredential = await signInWithEmailAndPassword(
    authService!,
    email,
    password,
  );
  return userCredential.user;
}

export async function signOutUser(): Promise<void> {
  checkInitialized();
  await signOut(authService!);
  console.log('✅ User signed out');
}

export function onAuthStateChange(
  callback: (user: User | null) => void,
): () => void {
  // Return unsubscribe function
  checkInitialized();
  return onAuthStateChanged(authService!, callback);
}

// --- AutoClicker Game State Functions (keeping these as they are a separate game) ---
export async function getGameState(userId: string): Promise<GameState> {
  checkInitialized();
  const docRef = doc(dbService!, 'gameStates', userId);
  const snap = await getDoc(docRef);
  if (snap.exists()) {
    const fetchedData = snap.data() as GameState;
    return {
      ...DEFAULT_GAME_STATE,
      ...fetchedData,
      version: fetchedData.version ?? DEFAULT_GAME_STATE.version,
    };
  }
  console.log(
    'No AutoClicker game state found for user:',
    userId,
    '. Returning default AutoClicker state.',
  );
  return DEFAULT_GAME_STATE;
}

export async function saveGameState(
  userId: string,
  state: GameState,
): Promise<void> {
  checkInitialized();
  const docRef = doc(dbService!, 'gameStates', userId);
  await setDoc(docRef, state);
}

// --- WallBreaker Game State Functions ---
export async function getWallBreakerGameState(
  userId: string,
): Promise<WallBreakerGameState> {
  checkInitialized();
  const docRef = doc(dbService!, 'wallBreakerGameStates', userId);
  const snap = await getDoc(docRef);
  if (snap.exists()) {
    console.log('Fetched WallBreaker game state for', userId);
    const fetchedData = snap.data() as WallBreakerGameState;
    const mergedState: WallBreakerGameState = {
      ...DEFAULT_WALLBREAKER_GAME_STATE, // Start with defaults from the latest version
      ...fetchedData, // Overlay with fetched data
      // Ensure nested objects like ownedGloveTypes merge correctly, preserving data
      // from fetched while picking up new defaults.
      ownedGloveTypes: {
        ...DEFAULT_WALLBREAKER_GAME_STATE.ownedGloveTypes, // Include default owned gloves (Bare Knuckles)
        ...(fetchedData.ownedGloveTypes || {}), // Overlay with fetched owned gloves
      },
      // Explicitly preserve the current wall HP from fetched data
      currentWallHp: fetchedData.currentWallHp ?? DEFAULT_WALLBREAKER_GAME_STATE.currentWallHp,
      // Ensure BP is preserved from fetched data
      bp: fetchedData.bp ?? DEFAULT_WALLBREAKER_GAME_STATE.bp,
      // unlockedFeatures: fetchedData.unlockedFeatures ?? DEFAULT_WALLBREAKER_GAME_STATE.unlockedFeatures, // Keeping commented
      version: fetchedData.version ?? DEFAULT_WALLBREAKER_GAME_STATE.version, // Use fetched version if present, else default
    };

    // --- Ensure durability is handled correctly during merge if needed ---
    // This manual check might be overly cautious depending on Firestore's merging,
    // but ensures consistency if needed. For now, relying on optional type and default state.
    if (mergedState.ownedGloveTypes) {
      for (const gloveId in mergedState.ownedGloveTypes) {
        if (
          Object.prototype.hasOwnProperty.call(
            mergedState.ownedGloveTypes,
            gloveId,
          )
        ) {
          // Cast to ensure type compatibility after fetching
          mergedState.ownedGloveTypes[gloveId] = mergedState.ownedGloveTypes[
            gloveId
          ] as OwnedGloveData;
        }
      }
    }

    return mergedState;
  }
  console.log(
    'No WallBreaker game state found for user:',
    userId,
    '. Returning default WallBreaker state.',
  );
  // If no document exists, return the default state. SignUp should create it, but this is a fallback.
  return DEFAULT_WALLBREAKER_GAME_STATE;
}

export async function saveWallBreakerGameState(
  userId: string,
  state: WallBreakerGameState,
): Promise<void> {
  checkInitialized();
  const docRef = doc(dbService!, 'wallBreakerGameStates', userId);
  await setDoc(docRef, state);
}
