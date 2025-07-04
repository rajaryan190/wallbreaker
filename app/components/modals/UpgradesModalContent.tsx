// apps/wallBreaker/app/components/modals/UpgradesModalContent.tsx
import React from 'react';
import { View, StyleSheet, Alert, ScrollView } from 'react-native';
import { Text, Button } from '@expo-monorepo/ui';
// Imported interfaces reflect the optional durability now
import { WallBreakerGameState, OwnedGloveData } from '@expo-monorepo/firebase';
import {
    GloveTypeDefinition,
    DAMAGE_UPGRADE_COST,
    CRIT_CHANCE_UPGRADE_COST,
    AUTO_CLICKER_UPGRADE_COST_BASE,
    AUTO_CLICKER_UPGRADE_COST_MULTIPLIER_PER_LEVEL,
    AUTO_CLICKER_PUNCHES_PER_SECOND_PER_LEVEL,
    getWallByLevel, // Import getWallByLevel
} from '../../constants/gameConstants'; // Ensure all necessary constants are imported

interface UpgradesModalContentProps {
    onClose: () => void;
    gameState: WallBreakerGameState;
    setGameState: React.Dispatch<React.SetStateAction<WallBreakerGameState | null>>;
    equippedGloveDef: GloveTypeDefinition | undefined; // The definition of the *equipped* glove
}

export const UpgradesModalContent: React.FC<UpgradesModalContentProps> = ({
    onClose,
    gameState,
    setGameState,
    equippedGloveDef,
}) => {
    // Show loading or error if game state is null (should be handled by GameScreen, but safety check)
    if (!gameState) return <View style={styles.modalView}><Text>Loading game state...</Text></View>;

    // Get the player's specific stats for the equipped glove (might be null if no glove equipped)
    const playerGloveData = equippedGloveDef && gameState.equippedGloveTypeId ? gameState.ownedGloveTypes[gameState.equippedGloveTypeId] : null;

    // --- Handler for Damage Upgrade ---
    const handleUpgradeDamage = () => {
        // Check if a glove is equipped and we have its definition and player stats
        if (!equippedGloveDef || !playerGloveData) {
            Alert.alert("Cannot Upgrade", "No glove equipped or glove data missing.");
            return;
        }
         // --- MODIFICATION: Check if upgradeDamageStep is defined and > 0 on the glove definition ---
        if (equippedGloveDef.upgradeDamageStep === undefined || equippedGloveDef.upgradeDamageStep <= 0) {
            Alert.alert("Cannot Upgrade", `${equippedGloveDef.name} damage cannot be upgraded.`);
            return;
        }
        // Check if player has enough BP
        if (gameState.bp < DAMAGE_UPGRADE_COST) {
            Alert.alert("Not enough BP", `Damage upgrade costs ${DAMAGE_UPGRADE_COST} BP.`);
            return;
        }

        // Update state to purchase damage upgrade
        setGameState((prev) => {
            if (!prev || !prev.equippedGloveTypeId) return prev; // Safety check
            const gloveId = prev.equippedGloveTypeId;
            const currentGloveData = prev.ownedGloveTypes[gloveId]; // Get current stats for the equipped glove

            // Increase damageUpgrades count
            const updatedGloveData: OwnedGloveData = {
                ...currentGloveData,
                damageUpgrades: (currentGloveData.damageUpgrades || 0) + 1,
            };

            return {
                ...prev,
                bp: prev.bp - DAMAGE_UPGRADE_COST, // Subtract cost
                ownedGloveTypes: {
                    ...prev.ownedGloveTypes,
                    [gloveId]: updatedGloveData, // Save updated glove data
                },
            };
        });
        Alert.alert("Upgrade Purchased!", `Damage for ${equippedGloveDef.name} increased.`); // Success message
    };

    // --- Handler for Critical Hit Chance Upgrade ---
    const handleUpgradeCritChance = () => {
        // Check if a glove is equipped and we have its definition and player stats
        if (!equippedGloveDef || !playerGloveData) {
             Alert.alert("Cannot Upgrade", "No glove equipped or glove data missing.");
             return;
        }
        // --- MODIFICATION: Check if crit chance stats and step are defined and step > 0 on the glove definition ---
        if (equippedGloveDef.baseCritChance === undefined || equippedGloveDef.upgradeCritChanceStep === undefined || equippedGloveDef.upgradeCritChanceStep <= 0) {
            Alert.alert("Cannot Upgrade", `${equippedGloveDef.name} cannot have its critical chance upgraded.`);
            return;
        }
        // Check if player has enough BP
        if (gameState.bp < CRIT_CHANCE_UPGRADE_COST) {
            Alert.alert("Not enough BP", `Crit Chance upgrade costs ${CRIT_CHANCE_UPGRADE_COST} BP.`);
            return;
        }

        // Update state to purchase crit chance upgrade
        setGameState((prev) => {
            if (!prev || !prev.equippedGloveTypeId) return prev; // Safety check
            const gloveId = prev.equippedGloveTypeId;
            const currentGloveData = prev.ownedGloveTypes[gloveId]; // Get current stats

            // Increase critChanceUpgrades count
            const updatedGloveData: OwnedGloveData = {
                ...currentGloveData,
                critChanceUpgrades: (currentGloveData.critChanceUpgrades || 0) + 1,
            };

            return {
                ...prev,
                bp: prev.bp - CRIT_CHANCE_UPGRADE_COST, // Subtract cost
                ownedGloveTypes: {
                    ...prev.ownedGloveTypes,
                    [gloveId]: updatedGloveData, // Save updated glove data
                },
            };
        });
        Alert.alert("Upgrade Purchased!", `Critical Hit Chance for ${equippedGloveDef.name} increased.`); // Success message
    };

    // Calculate current crit chance for display
    // Only calculate if glove is equipped and definition supports crit chance
    const currentCritChance = playerGloveData && equippedGloveDef?.baseCritChance !== undefined ?
                              (equippedGloveDef.baseCritChance || 0) + // Start with base
                              ((playerGloveData.critChanceUpgrades || 0) * (equippedGloveDef.upgradeCritChanceStep || 0)) // Add upgrades
                              : 0; // Default to 0 if not applicable


    // --- Auto-Clicker Upgrade Logic ---
    // Note: This system is based on the *current* code's simple autoClickerLevel.
    // The GDD describes purchasing distinct Auto-Puncher *units* later.
    const autoClickerCurrentLevel = gameState.autoClickerLevel || 0;
    const autoClickerNextLevelCost = AUTO_CLICKER_UPGRADE_COST_BASE * Math.pow(AUTO_CLICKER_UPGRADE_COST_MULTIPLIER_PER_LEVEL, autoClickerCurrentLevel);
    const currentPPS = autoClickerCurrentLevel * AUTO_CLICKER_PUNCHES_PER_SECOND_PER_LEVEL; // PPS provided by current level
    const nextPPS = (autoClickerCurrentLevel + 1) * AUTO_CLICKER_PUNCHES_PER_SECOND_PER_LEVEL; // PPS for the next level

    // --- MODIFICATION: Auto-clicker initial unlock level check based on GDD Level 3 ---
    // GDD Section 6 says Shadow Boxer Dummy (the first auto-puncher unit) unlocks at Level 3.
    // We're using this as the unlock condition for the *current* autoClickerLevel system's first upgrade.
    const foamPaddingWallDef = getWallByLevel(3); // Get wall definition for Level 3
    const autoClickerUnlockLevel = foamPaddingWallDef ? foamPaddingWallDef.level : 3; // Default to 3 if definition is missing

    // --- Handler for Auto-Clicker Upgrade ---
    const handleUpgradeAutoClicker = () => {
         // Check unlock condition (must be beyond the specific wall level OR already have auto-clicker level > 0)
         // --- MODIFICATION: Use the GDD unlock level for the auto-clicker ---
        if (gameState.autoClickerLevel === 0 && gameState.currentWallLevel < autoClickerUnlockLevel) {
             // Alert message refers to the wall that unlocks it
             Alert.alert("Locked", `Auto-Clicker unlocks by breaking the Foam Padding (Level ${autoClickerUnlockLevel}).`);
             return;
        }
        // Check if player has enough BP
        if (gameState.bp < autoClickerNextLevelCost) {
            Alert.alert("Not enough BP", `Auto-Clicker Lvl ${autoClickerCurrentLevel + 1} costs ${Math.floor(autoClickerNextLevelCost)} BP.`);
            return;
        }

        console.log(`🔧 UPGRADING AUTO-CLICKER: From Level ${autoClickerCurrentLevel} to ${autoClickerCurrentLevel + 1}`);

        // Update state to purchase auto-clicker level
        setGameState((prev) => {
            if (!prev) return prev; // Safety check
            return {
                ...prev,
                bp: prev.bp - Math.floor(autoClickerNextLevelCost), // Subtract cost
                autoClickerLevel: (prev.autoClickerLevel || 0) + 1, // Increase level
            };
        });
        
        console.log(`✅ AUTO-CLICKER UPGRADED: New level should be ${autoClickerCurrentLevel + 1}`);
        Alert.alert("Upgrade Purchased!", `Auto-Clicker upgraded to Level ${autoClickerCurrentLevel + 1} (${nextPPS.toFixed(1)} PPS).`); // Success message
    };

     // Determine if the auto-clicker upgrade button should be enabled/shown
     // It's available if autoClickerLevel is already > 0 OR the player has reached/passed the unlock wall level.
     // --- MODIFICATION: Use the GDD unlock level for the auto-clicker ---
    const canUpgradeAutoClicker = gameState.autoClickerLevel > 0 || gameState.currentWallLevel >= autoClickerUnlockLevel;


    // --- Render the modal content ---
    return (
        // ScrollView allows content to be scrollable if it exceeds modal size
        <ScrollView style={styles.modalViewScrollView} contentContainerStyle={styles.modalViewContentContainer}>
            <Text style={styles.modalTitle}>Upgrades</Text>

            {/* Section for Glove Upgrades (only show if a glove is equipped and stats exist) */}
            {equippedGloveDef && playerGloveData ? (
                <>
                    <Text style={styles.modalSubtitle}>Glove: {equippedGloveDef.name}</Text>

                    {/* Damage Upgrade Section */}
                    <View style={styles.upgradeSection}>
                        <Text style={styles.upgradeSectionTitle}>Damage</Text>
                         {/* --- MODIFICATION: Only show current upgrades/button if glove definition supports damage upgrades --- */}
                        {equippedGloveDef.upgradeDamageStep !== undefined && equippedGloveDef.upgradeDamageStep > 0 ? (
                            <>
                                <Text>Current Upgrades: {playerGloveData.damageUpgrades || 0} (+{(playerGloveData.damageUpgrades || 0) * equippedGloveDef.upgradeDamageStep})</Text>
                                <Button
                                    title={`Upgrade Damage (+${equippedGloveDef.upgradeDamageStep}) - ${DAMAGE_UPGRADE_COST} BP`}
                                    onPress={handleUpgradeDamage}
                                    disabled={gameState.bp < DAMAGE_UPGRADE_COST} // Disable if not enough BP
                                    style={styles.modalButton} />
                            </>
                        ) : (
                             // Message if this glove type's damage cannot be upgraded
                            <Text style={styles.unlockHintText}>{equippedGloveDef.name} damage cannot be upgraded.</Text>
                        )}
                    </View>

                    {/* Critical Hit Chance Upgrade Section (only show if glove definition supports crit chance upgrades) */}
                    {equippedGloveDef.baseCritChance !== undefined && equippedGloveDef.upgradeCritChanceStep !== undefined && equippedGloveDef.upgradeCritChanceStep > 0 && (
                        <View style={styles.upgradeSection}>
                            <Text style={styles.upgradeSectionTitle}>Critical Hit Chance</Text>
                             {/* Display current crit chance (calculated above) */}
                             <Text>Current Upgrades: {playerGloveData.critChanceUpgrades || 0}</Text>
                            <Text>Current Crit Chance: {(currentCritChance * 100).toFixed(2)}%</Text>
                            <Button
                                title={`Upgrade Crit (+${(equippedGloveDef.upgradeCritChanceStep * 100).toFixed(1)}%) - ${CRIT_CHANCE_UPGRADE_COST} BP`}
                                onPress={handleUpgradeCritChance}
                                disabled={gameState.bp < CRIT_CHANCE_UPGRADE_COST} // Disable if not enough BP
                                style={styles.modalButton} />
                        </View>
                    )}
                    {/* TODO: Add sections for other potential glove upgrades like Crit Multiplier, Attack Speed if implemented per glove type */}

                </>
            ) : ( // Message if no glove is equipped
                <View style={styles.upgradeSection}><Text>Equip a glove to view its upgrades.</Text></View>
            )}

            {/* Section for Auto-Clicker Upgrade */}
            <View style={styles.upgradeSection}>
                <Text style={styles.upgradeSectionTitle}>Auto-Clicker</Text>
                <Text>Current Level: {autoClickerCurrentLevel}</Text>
                <Text>Punches Per Second (PPS): {currentPPS.toFixed(1)}</Text>
                {canUpgradeAutoClicker ? ( // Show upgrade button if available
                    <Button
                        title={`Upgrade Auto-Clicker Lvl ${autoClickerCurrentLevel + 1} (${nextPPS.toFixed(1)} PPS) - ${Math.floor(autoClickerNextLevelCost)} BP`}
                        onPress={handleUpgradeAutoClicker}
                        disabled={gameState.bp < autoClickerNextLevelCost} // Disable if not enough BP
                        style={styles.modalButton} />
                ) : ( // Show unlock hint if not yet available
                    // --- MODIFICATION: Update unlock hint text to match GDD Level 3 unlock ---
                    <Text style={styles.unlockHintText}>Unlock by breaking the Foam Padding (Level {autoClickerUnlockLevel}).</Text>
                )}
            </View>
             {/* TODO: Add section for Auto-Puncher unit purchases here later when that system is implemented */}
             {/* TODO: Add section for Privileged Upgrades here later */}

            {/* Close Button */}
            <Button title="Close" onPress={onClose} style={[styles.modalButton, styles.closeButton]} variant="outline"/>
        </ScrollView>
    );
};

// Styles for the modal (keep as defined)
const styles = StyleSheet.create({
    // Base modal container view styles
    modalView: { margin: 20, backgroundColor: 'white', borderRadius: 10, padding: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.25, shadowRadius: 4, elevation: 5, width: '85%', maxWidth: 400, maxHeight: '80%', },
    // Styles for the ScrollView wrapper
    modalViewScrollView: { margin: 20, backgroundColor: 'white', borderRadius: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.25, shadowRadius: 4, elevation: 5, width: '85%', maxWidth: 400, maxHeight: '80%', },
    // Styles for the content container *inside* the ScrollView
    modalViewContentContainer: { padding: 20, alignItems: 'stretch', },
    modalTitle: { fontSize: 22, fontWeight: 'bold', marginBottom: 15, textAlign: 'center', },
    modalSubtitle: { fontSize: 18, fontWeight: '500', marginBottom: 10, textAlign: 'center', color: '#444'},
    modalButton: { marginTop: 10, },
    closeButton: { marginTop: 20, },
    upgradeSection: { marginBottom: 20, paddingBottom: 15, borderBottomWidth: 1, borderBottomColor: '#eee', },
    upgradeSectionTitle: { fontSize: 18, fontWeight: '600', marginBottom: 8, color: '#333', },
    unlockHintText: {fontSize: 13, color: '#777', fontStyle: 'italic', textAlign: 'center', marginTop: 5}
});