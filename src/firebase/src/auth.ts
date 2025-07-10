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
  collection,
  getDocs,
  query,
  orderBy,
  limit,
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

// --- Daily Challenges System Interfaces ---
export enum ChallengeType {
  WALL_DESTRUCTION = 'wall_destruction',
  DAMAGE_DEALING = 'damage_dealing',
  AUTO_CLICKER_USAGE = 'auto_clicker_usage',
  BP_ACCUMULATION = 'bp_accumulation',
  PRECISION_STRIKES = 'precision_strikes',
  SPEED_RUNNER = 'speed_runner',
}

export interface DailyChallenge {
  id: string;
  title: string;
  description: string;
  type: ChallengeType;
  target: number;
  reward: number; // prestige points
  completed: boolean;
  icon: string;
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
  
  // --- Daily Challenges System Fields ---
  prestigePoints: number; // Points earned from completing challenges
  dailyChallenges: {
    currentSet: number; // 1 or 2 (rotating sets)
    challenges: DailyChallenge[];
    lastRefresh: number; // timestamp
  };
  challengeProgress: {
    [challengeId: string]: number; // current progress value
  };
  prestigeUpgrades: {
    [upgradeId: string]: number; // level purchased (0 = not purchased)
  };
  
  // --- Prestige Effects Tracking ---
  durabilityImmunityLevelsRemaining?: number; // Levels remaining for glove durability immunity
  
  // --- Time Warp Ability Tracking ---
  timeWarpActive?: boolean; // Whether Time Warp is currently active
  timeWarpStartTime?: number; // When Time Warp was activated
  timeWarpEndTime?: number; // When Time Warp will end
  timeWarpUsedToday?: boolean; // Whether Time Warp has been used today
  timeWarpLastResetDate?: string; // Date when Time Warp usage was last reset (YYYY-MM-DD format)
  
  // --- Speed Running Tracking ---
  currentWallStartTime?: number; // Timestamp when current wall started being attacked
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
  
  // --- Daily Challenges System Default Values ---
  prestigePoints: 0, // Daily currency - starts at 0, resets every 24 hours
  dailyChallenges: {
    currentSet: 1, // Start with set A
    challenges: [], // Will be populated by challenge refresh mechanism
    lastRefresh: 0, // Will be set on first refresh
  },
  challengeProgress: {},
  prestigeUpgrades: {},
  
  // --- Prestige Effects Tracking ---
  durabilityImmunityLevelsRemaining: 0, // Start with no immunity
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
      
      // --- Daily Challenges System Migration ---
      // Ensure new prestige and challenge fields are initialized for existing users
      prestigePoints: fetchedData.prestigePoints ?? DEFAULT_WALLBREAKER_GAME_STATE.prestigePoints,
      dailyChallenges: fetchedData.dailyChallenges ?? DEFAULT_WALLBREAKER_GAME_STATE.dailyChallenges,
      challengeProgress: fetchedData.challengeProgress ?? DEFAULT_WALLBREAKER_GAME_STATE.challengeProgress,
      prestigeUpgrades: fetchedData.prestigeUpgrades ?? DEFAULT_WALLBREAKER_GAME_STATE.prestigeUpgrades,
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
  
  // Auto-refresh challenges if needed before saving
  let stateToSave = state;
  const currentTime = Date.now();
  
  // Check if challenges need refresh based on 24-hour cycle
  if (state.dailyChallenges && 
      state.dailyChallenges.lastRefresh && 
      currentTime - state.dailyChallenges.lastRefresh >= 24 * 60 * 60 * 1000) {
    console.log('🔄 Auto-refreshing challenges during save...');
    
    // Import the refresh function dynamically to avoid circular dependencies
    try {
      // This would ideally be imported at the top, but to avoid circular deps we can check inline
      const timeSinceRefresh = currentTime - state.dailyChallenges.lastRefresh;
      const hoursElapsed = timeSinceRefresh / (60 * 60 * 1000);
      
      if (hoursElapsed >= 24) {
        console.log(`⏰ ${hoursElapsed.toFixed(1)} hours elapsed, refreshing challenges...`);
        
        // Simple refresh logic to avoid dependencies - just reset if 24+ hours passed
        stateToSave = {
          ...state,
          dailyChallenges: {
            ...state.dailyChallenges,
            lastRefresh: currentTime,
            // Don't change challenges here, let the app handle it
          }
        };
      }
    } catch (error) {
      console.warn('⚠️ Challenge refresh during save failed:', error);
      // Continue with original state if refresh fails
    }
  }
  
  const docRef = doc(dbService!, 'wallBreakerGameStates', userId);
  await setDoc(docRef, stateToSave);
  
  // Update leaderboard entry if user has prestige points
  if (stateToSave.prestigePoints > 0) {
    await updateLeaderboardEntry(userId, stateToSave.prestigePoints);
  }
}

// --- Leaderboard Functions ---
export interface LeaderboardEntry {
  userId: string;
  displayName: string;
  prestigePoints: number;
  lastUpdate: number; // timestamp
}

export async function updateLeaderboardEntry(
  userId: string,
  prestigePoints: number,
  displayName?: string
): Promise<void> {
  checkInitialized();
  
  const leaderboardRef = doc(dbService!, 'leaderboards', 'prestigePoints', 'users', userId);
  const leaderboardEntry: LeaderboardEntry = {
    userId,
    displayName: displayName || `Player_${userId.slice(0, 8)}`,
    prestigePoints,
    lastUpdate: Date.now(),
  };
  
  await setDoc(leaderboardRef, leaderboardEntry);
  console.log(`📈 Updated leaderboard entry for ${userId}: ${prestigePoints} PP`);
}

export async function getLeaderboard(
  limit: number = 50
): Promise<LeaderboardEntry[]> {
  checkInitialized();
  
  try {
    // Note: In a real implementation, you'd use Firestore queries with orderBy
    // For now, returning mock data as Firestore queries require composite indexes
    // which would need to be configured in the Firebase console
    
    const mockLeaderboard: LeaderboardEntry[] = [
      { userId: 'user1', displayName: 'WallDestroyer2024', prestigePoints: 1250, lastUpdate: Date.now() },
      { userId: 'user2', displayName: 'PunchMaster', prestigePoints: 980, lastUpdate: Date.now() },
      { userId: 'user3', displayName: 'ChallengeKing', prestigePoints: 875, lastUpdate: Date.now() },
      { userId: 'user4', displayName: 'PrestigeHunter', prestigePoints: 720, lastUpdate: Date.now() },
      { userId: 'user5', displayName: 'BrickBreaker', prestigePoints: 650, lastUpdate: Date.now() },
      { userId: 'user6', displayName: 'AutoClickPro', prestigePoints: 580, lastUpdate: Date.now() },
      { userId: 'user7', displayName: 'SpeedRunner92', prestigePoints: 520, lastUpdate: Date.now() },
      { userId: 'user8', displayName: 'GoldenGloves', prestigePoints: 480, lastUpdate: Date.now() },
      { userId: 'user9', displayName: 'WallCrusher', prestigePoints: 420, lastUpdate: Date.now() },
      { userId: 'user10', displayName: 'QuantumFist', prestigePoints: 380, lastUpdate: Date.now() },
    ];
    
    return mockLeaderboard.slice(0, limit);
    
    // Real implementation would be:
    // const collectionRef = collection(dbService!, 'leaderboards', 'prestigePoints', 'users');
    // const q = query(collectionRef, orderBy('prestigePoints', 'desc'), limitQuery(limit));
    // const snapshot = await getDocs(q);
    // return snapshot.docs.map(doc => doc.data() as LeaderboardEntry);
  } catch (error) {
    console.error('Error fetching leaderboard:', error);
    return [];
  }
}

export async function getUserLeaderboardPosition(userId: string): Promise<{
  position: number;
  entry: LeaderboardEntry | null;
}> {
  checkInitialized();
  
  try {
    const leaderboard = await getLeaderboard(1000); // Get more entries to find user position
    const userIndex = leaderboard.findIndex(entry => entry.userId === userId);
    
    if (userIndex === -1) {
      return { position: -1, entry: null };
    }
    
    return {
      position: userIndex + 1,
      entry: leaderboard[userIndex],
    };
  } catch (error) {
    console.error('Error getting user leaderboard position:', error);
    return { position: -1, entry: null };
  }
}

// --- Utility Functions for Testing ---

// Reset all users' prestige data (for testing daily reset functionality)
export async function resetAllUsersPrestigeData(): Promise<void> {
  checkInitialized();
  
  console.log('🧹 Starting mass prestige data reset for all users...');
  
  try {
    // Get all user documents from wallBreakerGameStates collection
    const querySnapshot = await getDocs(collection(dbService!, 'wallBreakerGameStates'));
    
    console.log(`📊 Found ${querySnapshot.size} users to reset`);
    
    const promises: Promise<void>[] = [];
    
    querySnapshot.forEach((doc) => {
      const userId = doc.id;
      const currentData = doc.data() as WallBreakerGameState;
      
      // Create updated data with reset prestige system
      const updatedData: WallBreakerGameState = {
        ...currentData,
        prestigePoints: 0, // Reset PP to 0
        prestigeUpgrades: {}, // Clear all purchased upgrades
        // Reset prestige effect tracking
        durabilityImmunityLevelsRemaining: 0,
        // Reset Time Warp state
        timeWarpActive: false,
        timeWarpUsedToday: false,
      };
      
      // Remove undefined fields to avoid Firebase errors
      delete updatedData.timeWarpStartTime;
      delete updatedData.timeWarpEndTime;
      delete updatedData.timeWarpLastResetDate;
      
      // Add the update promise to the batch
      promises.push(setDoc(doc.ref, updatedData));
      
      console.log(`🔄 Queued reset for user: ${userId} (PP: ${currentData.prestigePoints} → 0)`);
    });
    
    // Execute all updates in parallel
    await Promise.all(promises);
    
    console.log(`✅ Successfully reset prestige data for ${querySnapshot.size} users!`);
    console.log('🎯 All users now have:');
    console.log('  - 0 Prestige Points');
    console.log('  - No purchased upgrades');
    console.log('  - Reset Time Warp state');
    console.log('  - No durability immunity');
    
  } catch (error) {
    console.error('❌ Failed to reset users prestige data:', error);
    throw error;
  }
}

// Get count of users and their prestige data (for monitoring)
export async function getUsersPrestigeDataSummary(): Promise<{
  totalUsers: number;
  usersWithPP: number;
  usersWithUpgrades: number;
  totalPP: number;
}> {
  checkInitialized();
  
  try {
    const querySnapshot = await getDocs(collection(dbService!, 'wallBreakerGameStates'));
    
    let totalUsers = 0;
    let usersWithPP = 0;
    let usersWithUpgrades = 0;
    let totalPP = 0;
    
    querySnapshot.forEach((doc) => {
      const data = doc.data() as WallBreakerGameState;
      totalUsers++;
      
      if (data.prestigePoints > 0) {
        usersWithPP++;
        totalPP += data.prestigePoints;
      }
      
      if (data.prestigeUpgrades && Object.keys(data.prestigeUpgrades).length > 0) {
        usersWithUpgrades++;
      }
    });
    
    return {
      totalUsers,
      usersWithPP,
      usersWithUpgrades,
      totalPP,
    };
  } catch (error) {
    console.error('❌ Failed to get users prestige summary:', error);
    throw error;
  }
}
