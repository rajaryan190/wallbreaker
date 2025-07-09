// apps/wallBreaker/app/constants/gameConstants.ts
import { ChallengeType, DailyChallenge } from '@expo-monorepo/firebase';

export interface WallDefinition {
  id: string;
  level: number;
  name: string;
  hp: number;
  rewardBp: number; // SRP equivalent
  unlocks?: string; // ID of glove, auto-puncher, or privileged unlock
  color: string; // Base color for the visual component
  regeneratesHp?: boolean; // Does the wall heal over time?
  reflectsDamagePercent?: number; // Percentage of damage reflected back to player (reduces effective damage)
  requiresCombo?: boolean; // Requires a combo to deal full or any damage
}

export interface GloveTypeDefinition {
  id: string; // Unique ID (snake_case from GDD)
  name: string; // Display name
  baseDamage: number; // DPP from GDD Section 4
  cost: number; // SRP cost from GDD Section 4 to acquire
  imageSource: any; // NEW: Path to the glove image (use 'any' for require())
  // --- Keep existing properties for upgrades/durability/crit/speed with placeholder values ---
  upgradeDamageStep: number; // How much damage increases per upgrade purchase
  baseCritChance?: number; // Base chance (0-1) for a critical hit
  upgradeCritChanceStep?: number; // How much crit chance increases per upgrade purchase
  baseCritMultiplier?: number; // Base damage multiplier for critical hits (GDD says 2x-6x range, this is the base for the *type*)
  maxDurability: number; // Max durability value (Infinity for Bare Knuckles)
  repairCostMultiplier?: number; // Multiplier for repair cost calculation
  attackSpeedModifier?: number; // Modifier for how fast this glove attacks (e.g., for auto-punchers or ability interactions)
  specialAbility?: string; // String description of a special ability
}

export const WALL_DEFINITIONS: WallDefinition[] = [
  {
    id: 'paper_sheets',
    level: 1,
    name: 'Paper Sheets',
    hp: 500,
    rewardBp: 5,
    unlocks: 'cloth_wraps',
    color: '#F5F5DC',
    regeneratesHp: false,
  }, // Beige
  {
    id: 'cardboard_boxes',
    level: 2,
    name: 'Cardboard Boxes',
    hp: 750, // Fixed: Was 75, now properly scales
    rewardBp: 15,
    unlocks: 'bag_gloves',
    color: '#D2B48C',
    regeneratesHp: false, // GDD unlocks Crit Chance here too, but it's not a WallUnlock string
  }, // Tan
  {
    id: 'foam_padding',
    level: 3,
    name: 'Foam Padding',
    hp: 1100, // Fixed: Was 150, now properly scales
    rewardBp: 25,
    unlocks: 'shadow_boxer_dummy',
    color: '#E0E0E0',
    regeneratesHp: false, // GDD unlocks Training Boxing Gloves and Shadow Boxer Dummy
  }, // Light Grey
  {
    id: 'cork_boards',
    level: 4,
    name: 'Cork Boards',
    hp: 1700, // Fixed: Was 300, now properly scales
    rewardBp: 40,
    unlocks: 'weighted_training_gloves',
    color: '#C19A6B',
    regeneratesHp: false, // GDD unlocks Weighted Training Gloves, Improved Critical, Weak Spots
  }, // Cork Brown
  {
    id: 'wooden_planks',
    level: 5,
    name: 'Wooden Planks',
    hp: 2500, // Fixed: Was 600, now properly scales
    rewardBp: 65,
    unlocks: 'professional_boxing_gloves',
    color: '#A0522D',
    regeneratesHp: false, // GDD unlocks Pro Boxing Gloves, Swinging Punching Bag, Combo system
  }, // Sienna Brown
  {
    id: 'plywood_sheets',
    level: 6,
    name: 'Plywood Sheets',
    hp: 1200,
    rewardBp: 100,
    unlocks: 'competition_gloves',
    color: '#C8A165',
    regeneratesHp: true, // GDD unlocks Competition Gloves, Power Gauge system
  }, // Light Wood Brown
  {
    id: 'drywall_panels',
    level: 7,
    name: 'Drywall Panels',
    hp: 2000,
    rewardBp: 150,
    unlocks: 'spiked_gauntlets',
    color: '#F8F8FF',
    regeneratesHp: true, // GDD unlocks Spiked Gauntlets, Automated Piston Arm
  }, // Ghost White
  {
    id: 'brick_walls',
    level: 8,
    name: 'Brick Walls',
    hp: 4000,
    rewardBp: 225,
    unlocks: 'steel_knuckles',
    color: '#B22222',
    regeneratesHp: true, // GDD unlocks Steel Knuckles, Training Partner Bot, Adv combo multipliers, Privileged Unlock Wall Fatigue
  }, // Firebrick Red
  {
    id: 'concrete_blocks',
    level: 9,
    name: 'Concrete Blocks',
    hp: 8000,
    rewardBp: 325,
    unlocks: 'titanium_fists',
    color: '#808080',
    regeneratesHp: true, // GDD unlocks Titanium Fists, Stress Vent ability, Reinforced sections, Privileged Unlock Quake Punch
  }, // Grey
  {
    id: 'stone_slabs',
    level: 10,
    name: 'Stone Slabs',
    hp: 15000,
    rewardBp: 475,
    unlocks: 'robotic_power_fist',
    color: '#778899',
    regeneratesHp: true, // GDD unlocks Robotic Power Fist, Summoned Rock Golem, High-tier automation, Privileged Unlock Golden Knuckles
  }, // Light Slate Grey
  {
    id: 'steel_plates',
    level: 11,
    name: 'Steel Plates',
    hp: 25000,
    rewardBp: 650,
    unlocks: 'magma_fists',
    color: '#A9A9A9',
    regeneratesHp: true, // GDD unlocks Magma Fists, Steam Hammer, Metal weakness system, Privileged Unlock Combo Master
  }, // Dark Grey / Steel
  {
    id: 'reinforced_steel',
    level: 12,
    name: 'Reinforced Steel',
    hp: 40000,
    rewardBp: 850,
    unlocks: 'crystal_gauntlets',
    color: '#696969',
    regeneratesHp: true, // GDD unlocks Crystal Gauntlets, Lightning Striker, Multi-phase destruction, Privileged Unlock Lightning Reflexes
  }, // Dim Grey / Reinforced Steel
  {
    id: 'titanium_barriers',
    level: 13,
    name: 'Titanium Barriers',
    hp: 70000,
    rewardBp: 1200,
    unlocks: 'diamond_knuckles',
    color: '#4682B4',
    regeneratesHp: true, // GDD unlocks Diamond Knuckles, Plasma Cannon, Precision targeting, Privileged Unlock Titanium Will
  }, // Steel Blue / Titanium
  {
    id: 'crystal_formations',
    level: 14,
    name: 'Crystal Formations',
    hp: 125000,
    rewardBp: 1650,
    unlocks: 'quantum_fists',
    color: '#AFEEEE',
    regeneratesHp: true, // GDD unlocks Quantum Fists, Auto-puncher army formations, Harmonic Resonance, Privileged Unlock Harmonic Strike
  }, // Pale Turquoise
  {
    id: 'energy_shields',
    level: 15,
    name: 'Energy Shields',
    hp: 200000,
    rewardBp: 2200,
    unlocks: 'void_breakers',
    color: '#FF4500',
    regeneratesHp: true, // GDD unlocks Void Breakers, Quantum Constructor, Energy disruption, Privileged Unlock Phase Shift
  }, // OrangeRed
  {
    id: 'dimensional_walls',
    level: 16,
    name: 'Dimensional Walls',
    hp: 350000,
    rewardBp: 3000,
    unlocks: 'divine_gauntlets',
    color: '#9932CC',
    regeneratesHp: true, // GDD unlocks Divine Gauntlets, Dimensional Rift, Multi-dimensional mechanics, Privileged Unlock Dimensional Mastery
  }, // Dark Orchid / Purple
  {
    id: 'quantum_matrices',
    level: 17,
    name: 'Quantum Matrices',
    hp: 600000,
    rewardBp: 4200,
    unlocks: 'infinity_fists',
    color: '#00FA9A',
    regeneratesHp: true,
    reflectsDamagePercent: 0.1, // GDD unlocks Infinity Fists, Prestige preview, Probability manipulation, Privileged Unlock Probability Control
  }, // Medium Spring Green
  {
    id: 'temporal_barriers',
    level: 18,
    name: 'Temporal Barriers',
    hp: 1000000,
    rewardBp: 5800,
    unlocks: 'omega_auto_punchers',
    color: '#87CEEB',
    regeneratesHp: true, // GDD unlocks All "Omega" auto-puncher upgrades (needs definition), Time manipulation, Privileged Unlock Temporal Mastery
  }, // Sky Blue
  {
    id: 'void_constructs',
    level: 19,
    name: 'Void Constructs',
    hp: 1750000,
    rewardBp: 8000,
    unlocks: 'ultimate_abilities',
    color: '#000000',
    regeneratesHp: true, // GDD unlocks Ultimate abilities, Prestige prep, Void interaction, Privileged Unlock Void Mastery
  }, // Black
  {
    id: 'infinity_gates',
    level: 20,
    name: 'Infinity Gates',
    hp: 3000000,
    rewardBp: 12000,
    unlocks: 'prestige_system',
    color: '#FFD700',
    regeneratesHp: true,
    requiresCombo: true, // GDD unlocks Full Prestige system, Infinite mode, Ultimate challenge, Privileged Unlock Infinity Power
  }, // Gold
];

export const GLOVE_TYPE_DEFINITIONS: GloveTypeDefinition[] = [
  // Tier 1: Training Phase
  {
    id: 'bare_knuckles',
    name: 'Bare Knuckles',
    baseDamage: 1,
    cost: 0, // Free
   imageSource: require('@assets/images/glove_cloth_wraps.png'), // ADDED/CORRECTED PATH
    upgradeDamageStep: 0,
    baseCritChance: 0,
    upgradeCritChanceStep: 0,
    baseCritMultiplier: 1,
    maxDurability: Infinity,
    repairCostMultiplier: 0,
    attackSpeedModifier: 1,
    specialAbility: undefined,
  },
  {
    id: 'cloth_wraps',
    name: 'Cloth Wraps',
    baseDamage: 2,
    cost: 50, // 50 BP
    imageSource: require('@assets/images/glove_cloth_wraps.png'), // ADDED/CORRECTED PATH
    upgradeDamageStep: 1,
    baseCritChance: 0,
    upgradeCritChanceStep: 0.005,
    baseCritMultiplier: 2,
    maxDurability: 50,
    repairCostMultiplier: 0.1,
    attackSpeedModifier: 1,
    specialAbility: undefined,
  },
  {
    id: 'bag_gloves',
    name: 'Bag Gloves',
    baseDamage: 5,
    cost: 200, // 200 BP
   imageSource: require('@assets/images/glove_cloth_wraps.png'), // ADDED/CORRECTED PATH
    upgradeDamageStep: 2,
    baseCritChance: 0.05,
    upgradeCritChanceStep: 0.005,
    baseCritMultiplier: 2.2,
    maxDurability: 75,
    repairCostMultiplier: 0.12,
    attackSpeedModifier: 1,
    specialAbility: undefined,
  },
  {
    id: 'training_boxing_gloves',
    name: 'Training Boxing Gloves',
    baseDamage: 10,
    cost: 500, // 500 BP
   imageSource: require('@assets/images/glove_cloth_wraps.png'), // ADDED/CORRECTED PATH
    upgradeDamageStep: 3,
    baseCritChance: 0.05,
    upgradeCritChanceStep: 0.006,
    baseCritMultiplier: 2.3,
    maxDurability: 100,
    repairCostMultiplier: 0.15,
    attackSpeedModifier: 1,
    specialAbility: undefined,
  },

  // Tier 2: Professional Phase
  {
    id: 'weighted_training_gloves',
    name: 'Weighted Training Gloves',
    baseDamage: 20,
    cost: 1200, // 1,200 BP
   imageSource: require('@assets/images/glove_cloth_wraps.png'), // ADDED/CORRECTED PATH
    upgradeDamageStep: 5,
    baseCritChance: 0.08,
    upgradeCritChanceStep: 0.008,
    baseCritMultiplier: 2.5,
    maxDurability: 120,
    repairCostMultiplier: 0.18,
    attackSpeedModifier: 0.95,
    specialAbility: undefined,
  },
  {
    id: 'professional_boxing_gloves',
    name: 'Professional Boxing Gloves',
    baseDamage: 50,
    cost: 3000, // 3,000 BP
   imageSource: require('@assets/images/glove_cloth_wraps.png'), // ADDED/CORRECTED PATH
    upgradeDamageStep: 10,
    baseCritChance: 0.1,
    upgradeCritChanceStep: 0.01,
    baseCritMultiplier: 2.8,
    maxDurability: 150,
    repairCostMultiplier: 0.2,
    attackSpeedModifier: 1,
    specialAbility: undefined,
  },
  {
    id: 'competition_gloves',
    name: 'Competition Gloves',
    baseDamage: 100,
    cost: 7500, // 7,500 BP
   imageSource: require('@assets/images/glove_cloth_wraps.png'), // ADDED/CORRECTED PATH
    upgradeDamageStep: 15,
    baseCritChance: 0.12,
    upgradeCritChanceStep: 0.012,
    baseCritMultiplier: 3.0,
    maxDurability: 180,
    repairCostMultiplier: 0.22,
    attackSpeedModifier: 1.05,
    specialAbility: undefined,
  },

  // Tier 3: Enhanced Phase - Introduce special abilities and higher crit multipliers
  {
    id: 'spiked_gauntlets',
    name: 'Spiked Gauntlets',
    baseDamage: 200,
    cost: 20000, // 20,000 BP
   imageSource: require('@assets/images/glove_cloth_wraps.png'), // ADDED/CORRECTED PATH
    upgradeDamageStep: 25,
    baseCritChance: 0.15,
    upgradeCritChanceStep: 0.015,
    baseCritMultiplier: 3.2,
    maxDurability: 200,
    repairCostMultiplier: 0.25,
    attackSpeedModifier: 0.9,
    specialAbility: 'Bleed (5 dmg/sec for 5 sec)',
  },
  {
    id: 'steel_knuckles',
    name: 'Steel Knuckles',
    baseDamage: 400,
    cost: 50000, // 50,000 BP
   imageSource: require('@assets/images/glove_cloth_wraps.png'), // ADDED/CORRECTED PATH
    upgradeDamageStep: 40,
    baseCritChance: 0.18,
    upgradeCritChanceStep: 0.018,
    baseCritMultiplier: 3.5,
    maxDurability: 250,
    repairCostMultiplier: 0.28,
    attackSpeedModifier: 0.95,
    specialAbility: undefined,
  },
  {
    id: 'titanium_fists',
    name: 'Titanium Fists',
    baseDamage: 800,
    cost: 125000, // 125,000 BP
   imageSource: require('@assets/images/glove_cloth_wraps.png'), // ADDED/CORRECTED PATH
    upgradeDamageStep: 60,
    baseCritChance: 0.2,
    upgradeCritChanceStep: 0.02,
    baseCritMultiplier: 3.8,
    maxDurability: 300,
    repairCostMultiplier: 0.3,
    attackSpeedModifier: 1.0,
    specialAbility: 'Stress Vent ability',
  },

  // Tier 4: Supernatural Phase
  {
    id: 'robotic_power_fist',
    name: 'Robotic Power Fist',
    baseDamage: 1600,
    cost: 300000, // 300,000 BP
   imageSource: require('@assets/images/glove_cloth_wraps.png'), // ADDED/CORRECTED PATH
    upgradeDamageStep: 100,
    baseCritChance: 0.22,
    upgradeCritChanceStep: 0.022,
    baseCritMultiplier: 4.0,
    maxDurability: 350,
    repairCostMultiplier: 0.32,
    attackSpeedModifier: 1.05,
    specialAbility: 'Energy burst effect',
  },
  {
    id: 'magma_fists',
    name: 'Magma Fists',
    baseDamage: 3200,
    cost: 750000, // 750,000 BP
   imageSource: require('@assets/images/glove_cloth_wraps.png'), // ADDED/CORRECTED PATH
    upgradeDamageStep: 150,
    baseCritChance: 0.25,
    upgradeCritChanceStep: 0.025,
    baseCritMultiplier: 4.3,
    maxDurability: 400,
    repairCostMultiplier: 0.35,
    attackSpeedModifier: 1.0,
    specialAbility: 'Fire trail damage',
  },
  {
    id: 'crystal_gauntlets',
    name: 'Crystal Gauntlets',
    baseDamage: 6400,
    cost: 1800000, // 1,800,000 BP
   imageSource: require('@assets/images/glove_cloth_wraps.png'), // ADDED/CORRECTED PATH
    upgradeDamageStep: 250,
    baseCritChance: 0.28,
    upgradeCritChanceStep: 0.028,
    baseCritMultiplier: 4.6,
    maxDurability: 450,
    repairCostMultiplier: 0.38,
    attackSpeedModifier: 1.05,
    specialAbility: 'Shatter effect',
  },
  {
    id: 'diamond_knuckles',
    name: 'Diamond Knuckles',
    baseDamage: 12800,
    cost: 4500000, // 4,500,000 BP
   imageSource: require('@assets/images/glove_cloth_wraps.png'), // ADDED/CORRECTED PATH
    upgradeDamageStep: 400,
    baseCritChance: 0.3,
    upgradeCritChanceStep: 0.03,
    baseCritMultiplier: 5.0,
    maxDurability: 500,
    repairCostMultiplier: 0.4,
    attackSpeedModifier: 1.1,
    specialAbility: 'Prismatic damage',
  },

  // Tier 5: Cosmic Phase
  {
    id: 'quantum_fists',
    name: 'Quantum Fists',
    baseDamage: 25600,
    cost: 11000000, // 11,000,000 BP
   imageSource: require('@assets/images/glove_cloth_wraps.png'), // ADDED/CORRECTED PATH
    upgradeDamageStep: 600,
    baseCritChance: 0.33,
    upgradeCritChanceStep: 0.033,
    baseCritMultiplier: 5.3,
    maxDurability: 600,
    repairCostMultiplier: 0.42,
    attackSpeedModifier: 1.15,
    specialAbility: 'Reality distortion',
  },
  {
    id: 'void_breakers',
    name: 'Void Breakers',
    baseDamage: 51200,
    cost: 27000000, // 27,000,000 BP
   imageSource: require('@assets/images/glove_cloth_wraps.png'), // ADDED/CORRECTED PATH
    upgradeDamageStep: 900,
    baseCritChance: 0.36,
    upgradeCritChanceStep: 0.036,
    baseCritMultiplier: 5.6,
    maxDurability: 700,
    repairCostMultiplier: 0.45,
    attackSpeedModifier: 1.1,
    specialAbility: 'Space-time cracks',
  },
  {
    id: 'divine_gauntlets',
    name: 'Divine Gauntlets',
    baseDamage: 102400,
    cost: 65000000, // 65,000,000 BP
   imageSource: require('@assets/images/glove_cloth_wraps.png'), // ADDED/CORRECTED PATH
    upgradeDamageStep: 1500,
    baseCritChance: 0.4,
    upgradeCritChanceStep: 0.04,
    baseCritMultiplier: 5.8,
    maxDurability: 800,
    repairCostMultiplier: 0.48,
    attackSpeedModifier: 1.15,
    specialAbility: 'Holy light effects',
  },
  {
    id: 'infinity_fists',
    name: 'Infinity Fists',
    baseDamage: 204800,
    cost: 160000000, // 160,000,000 BP
   imageSource: require('@assets/images/glove_cloth_wraps.png'), // ADDED/CORRECTED PATH
    upgradeDamageStep: 2500,
    baseCritChance: 0.45,
    upgradeCritChanceStep: 0.045,
    baseCritMultiplier: 6.0,
    maxDurability: 1000,
    repairCostMultiplier: 0.5,
    attackSpeedModifier: 1.2,
    specialAbility: 'Dimensional tears',
  },
];

export const getWallByLevel = (level: number): WallDefinition | undefined => {
  return WALL_DEFINITIONS.find((wall) => wall.level === level);
};

export const getGloveById = (id: string): GloveTypeDefinition | undefined => {
  return GLOVE_TYPE_DEFINITIONS.find((glove) => glove.id === id);
};

export const INITIAL_BP = 0;
export const INITIAL_WALL_LEVEL = 1;
export const INITIAL_EQUIPPED_GLOVE_ID = 'bare_knuckles';

export const DAMAGE_UPGRADE_COST = 50; // BP per damage upgrade level
export const CRIT_CHANCE_UPGRADE_COST = 75; // BP per crit chance upgrade level
export const REPAIR_COST_PER_DURABILITY_POINT = 1; // BP cost per point of durability repaired

export const AUTO_CLICKER_PUNCHES_PER_SECOND_PER_LEVEL = 1;
export const AUTO_CLICKER_PUNCH_BP_REWARD = 1; // Auto-clicker punches should give BP rewards
export const AUTO_CLICKER_UPGRADE_COST_BASE = 200;
export const AUTO_CLICKER_UPGRADE_COST_MULTIPLIER_PER_LEVEL = 1.5;

// --- Daily Challenges System Constants ---

// Challenge Set A (Monday, Wednesday, Friday, Sunday) - Made easier for testing
export const CHALLENGE_SET_A: DailyChallenge[] = [
  {
    id: 'break_walls_1',
    title: 'Wall Destroyer',
    description: 'Break 1 wall',
    type: ChallengeType.WALL_DESTRUCTION,
    target: 1,
    reward: 5,
    completed: false,
    icon: '🧱',
  },
  {
    id: 'deal_damage_100',
    title: 'Heavy Hitter',
    description: 'Deal 100 total damage',
    type: ChallengeType.DAMAGE_DEALING,
    target: 100,
    reward: 6,
    completed: false,
    icon: '⚔️',
  },
  {
    id: 'auto_clicker_30',
    title: 'Automation Master',
    description: 'Let auto-clicker run for 30 seconds',
    type: ChallengeType.AUTO_CLICKER_USAGE,
    target: 30, // 30 seconds for testing
    reward: 8,
    completed: false,
    icon: '🤖',
  },
];

// Challenge Set B (Tuesday, Thursday, Saturday) - Made easier for testing
export const CHALLENGE_SET_B: DailyChallenge[] = [
  {
    id: 'earn_bp_50',
    title: 'BP Collector',
    description: 'Earn 50 BP',
    type: ChallengeType.BP_ACCUMULATION,
    target: 50,
    reward: 4,
    completed: false,
    icon: '💰',
  },
  {
    id: 'manual_punches_50',
    title: 'Precision Fighter',
    description: 'Throw 50 manual punches',
    type: ChallengeType.PRECISION_STRIKES,
    target: 50,
    reward: 2,
    completed: false,
    icon: '👊',
  },
  {
    id: 'speed_break_120',
    title: 'Speed Runner',
    description: 'Break a wall in under 2 minutes',
    type: ChallengeType.SPEED_RUNNER,
    target: 120, // 2 minutes in seconds
    reward: 8,
    completed: false,
    icon: '⚡',
  },
];

// --- Prestige Upgrade Definitions ---
export interface PrestigeUpgrade {
  id: string;
  name: string;
  description: string;
  cost: number; // Prestige points required
  icon: string;
  effect: string; // Description of the effect
}

export const PRESTIGE_UPGRADES: PrestigeUpgrade[] = [
  {
    id: 'iron_endurance',
    name: 'Iron Endurance',
    description: 'Gloves don\'t lose durability for 2 wall levels',
    cost: 5,
    icon: '🛡️',
    effect: 'durability_immunity_2_levels',
  },
  {
    id: 'speed_demon',
    name: 'Speed Demon',
    description: '+25% BP gain from all sources',
    cost: 8,
    icon: '⚡',
    effect: 'bp_gain_multiplier_1.25',
  },
  {
    id: 'power_clicker',
    name: 'Power Clicker',
    description: 'Auto-clicker +50% damage per punch',
    cost: 10,
    icon: '🔥',
    effect: 'auto_clicker_damage_multiplier_1.5',
  },
  {
    id: 'critical_master',
    name: 'Critical Master',
    description: '+10% critical hit chance for all gloves',
    cost: 15,
    icon: '💥',
    effect: 'crit_chance_bonus_0.1',
  },
  {
    id: 'golden_gloves',
    name: 'Golden Gloves',
    description: 'Cosmetic gold glove overlay + prestige badge',
    cost: 20,
    icon: '👑',
    effect: 'cosmetic_gold_overlay',
  },
  {
    id: 'time_warp',
    name: 'Time Warp',
    description: 'Auto-clicker speed +100% for 10 minutes (1x daily use)',
    cost: 25,
    icon: '⏰',
    effect: 'daily_time_warp_ability',
  },
];

// --- Helper Functions for Challenges ---
export const getChallengeSet = (setNumber: 1 | 2): DailyChallenge[] => {
  return setNumber === 1 ? CHALLENGE_SET_A : CHALLENGE_SET_B;
};

export const getPrestigeUpgradeById = (id: string): PrestigeUpgrade | undefined => {
  return PRESTIGE_UPGRADES.find(upgrade => upgrade.id === id);
};

// Determine which challenge set should be active based on day of week
export const getActiveChallengeSet = (date: Date = new Date()): 1 | 2 => {
  const dayOfWeek = date.getDay(); // 0 = Sunday, 1 = Monday, etc.
  // Set A: Monday (1), Wednesday (3), Friday (5), Sunday (0)
  // Set B: Tuesday (2), Thursday (4), Saturday (6)
  return [0, 1, 3, 5].includes(dayOfWeek) ? 1 : 2;
};

// Calculate next refresh time (next midnight UTC)
export const getNextRefreshTime = (lastRefreshTime: number = Date.now()): number => {
  const lastRefresh = new Date(lastRefreshTime);
  const nextMidnight = new Date(lastRefresh);
  
  // Set to next midnight UTC
  nextMidnight.setUTCDate(nextMidnight.getUTCDate() + 1);
  nextMidnight.setUTCHours(0, 0, 0, 0);
  
  return nextMidnight.getTime();
};

// Check if challenges need to be refreshed (24 hour cycle)
export const shouldRefreshChallenges = (lastRefresh: number, currentTime: number = Date.now()): boolean => {
  if (lastRefresh === 0) {
    console.log('🔄 First time refresh needed (lastRefresh = 0)');
    return true; // First time
  }
  
  const timeSinceRefresh = currentTime - lastRefresh;
  const twentyFourHours = 24 * 60 * 60 * 1000; // 24 hours in milliseconds
  const hoursElapsed = timeSinceRefresh / (60 * 60 * 1000);
  
  console.log(`⏰ shouldRefreshChallenges: ${hoursElapsed.toFixed(1)} hours elapsed since last refresh`);
  console.log(`📅 Last refresh: ${new Date(lastRefresh).toISOString()}`);
  console.log(`📅 Current time: ${new Date(currentTime).toISOString()}`);
  
  const shouldRefresh = timeSinceRefresh >= twentyFourHours;
  console.log(`🔄 Should refresh: ${shouldRefresh}`);
  
  return shouldRefresh;
};