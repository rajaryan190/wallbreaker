// apps/wallBreaker/app/components/modals/BuyGloveModalContent.tsx
import React from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import { Text, Button, Card } from '@expo-monorepo/ui';
import {
    GLOVE_TYPE_DEFINITIONS, // Import the full list of glove definitions
    GloveTypeDefinition,
    getWallByLevel, // Need this to check unlock requirements from walls
    WALL_DEFINITIONS, // Also need WALL_DEFINITIONS for the unlock check
} from '../../constants/gameConstants';

interface BuyGloveModalContentProps {
    onClose: () => void;
    gameState: WallBreakerGameState;
    // We'll pass a function to handle the purchase logic back to GameScreen
    onBuyGlove: (gloveId: string) => void;
}

export const BuyGloveModalContent: React.FC<BuyGloveModalContentProps> = ({
    onClose,
    gameState,
    onBuyGlove,
}) => {
    if (!gameState) {
        return (
            <View style={styles.modalView}>
                <Text>Loading game state...</Text>
            </View>
        );
    }

    // Filter out gloves the player already owns
    const purchasableGloves = GLOVE_TYPE_DEFINITIONS.filter(
        (gloveDef) => !gameState.ownedGloveTypes[gloveDef.id]
        // Optionally filter out Bare Knuckles if you don't want them in the purchase list
        // && gloveDef.id !== 'bare_knuckles'
    );

     // Helper to get unlock requirement text based on GDD Level 6 unlocks
    const getUnlockRequirement = (gloveId: string): string | undefined => {
        // Iterate through WALL_DEFINITIONS to find if this glove is an unlock
        const wallUnlock = WALL_DEFINITIONS.find(wall => wall.unlocks === gloveId);
        if (wallUnlock) {
            return `Unlock: Break ${wallUnlock.name} (Level ${wallUnlock.level})`;
        }
        // Bare Knuckles are starting gloves, not unlocked by a wall
        if (gloveId === 'bare_knuckles') {
            return "Starting Glove"; // Or undefined if you filter it out
        }
        // If a glove is in GLOVE_TYPE_DEFINITIONS but not an unlock for any wall,
        // it might be purchasable from the start or via other means not yet in WALL_DEFINITIONS.
        // For now, if not found as a wall unlock, assume purchasable if not starting glove.
        // We'll refine this once WALL_DEFINITIONS are fully updated.
        return undefined;
    };


    return (
        <View style={styles.modalView}>
            <Text style={styles.modalTitle}>Buy Gloves</Text>
            <ScrollView contentContainerStyle={styles.scrollContent}>
                {purchasableGloves.length === 0 ? (
                    <Text style={styles.noItemsText}>You own all purchasable glove types available!</Text>
                ) : (
                    purchasableGloves.map((gloveDef) => {
                        const canAfford = gameState.bp >= gloveDef.cost;
                         const unlockRequirement = getUnlockRequirement(gloveDef.id);

                         // For now, assume if it has an unlock requirement, it's *only* purchasable *after* that wall is broken.
                         // This logic needs refinement - some gloves might be purchasable *before* their unlock wall,
                         // or others might *only* be unlockable and not purchasable. Following the GDD's Section 6
                         // "New Unlocks" list is the best guide. Let's enforce the simple check:
                         // Is the glove unlocked by a wall? If so, check if that wall's level is <= current wall level.
                         const wallUnlock = WALL_DEFINITIONS.find(wall => wall.unlocks === gloveDef.id);
                         const isUnlockedByProgression = !wallUnlock || gameState.currentWallLevel >= wallUnlock.level;


                        const isBuyable = canAfford && isUnlockedByProgression; // Can afford AND it's unlocked by progression


                        return (
                            <Card key={gloveDef.id} variant="outlined" style={styles.gloveCard}>
                                <View style={styles.cardContent}>
                                    <View style={styles.gloveInfo}>
                                        <Text style={styles.gloveName} weight="bold">{gloveDef.name}</Text>
                                        <Text style={styles.gloveStats}>Base Damage (DPP): {gloveDef.baseDamage}</Text>
                                        {gloveDef.specialAbility && (
                                            <Text style={styles.gloveStats}>Ability: {gloveDef.specialAbility}</Text>
                                        )}
                                         {gloveDef.maxDurability !== undefined && gloveDef.maxDurability !== Infinity && (
                                            <Text style={styles.gloveStats}>Durability: {gloveDef.maxDurability}</Text>
                                         )}
                                    </View>
                                    <View style={styles.gloveBuyInfo}>
                                        <Text style={styles.gloveCost}>Cost: {gloveDef.cost} BP</Text>
                                        {unlockRequirement && !isUnlockedByProgression && (
                                             // Show unlock requirement only if it exists and player hasn't reached it
                                            <Text style={styles.gloveUnlockRequirement}>{unlockRequirement}</Text>
                                        )}
                                        <Button
                                            title={isBuyable ? "Buy" : !isUnlockedByProgression ? "Locked" : "Cannot Afford"}
                                            onPress={() => onBuyGlove(gloveDef.id)}
                                            disabled={!isBuyable} // Only enable if truly buyable
                                            size="small"
                                            variant={isBuyable ? "primary" : "secondary"}
                                        />
                                    </View>
                                </View>
                            </Card>
                        );
                    })
                )}
            </ScrollView>
            <Button title="Close" onPress={onClose} style={[styles.modalButton, styles.closeButton]} variant="outline"/>
        </View>
    );
};

const styles = StyleSheet.create({
    modalView: {
        margin: 20,
        backgroundColor: 'white',
        borderRadius: 10,
        padding: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
        elevation: 5,
        width: '90%',
        maxWidth: 450,
        maxHeight: '85%', // Adjust height
        alignItems: 'stretch',
    },
    modalTitle: {
        fontSize: 22,
        fontWeight: 'bold',
        marginBottom: 15,
        textAlign: 'center',
    },
    scrollContent: {
        paddingBottom: 10, // Add padding at the bottom of the scroll view
    },
    gloveCard: {
        marginBottom: 10,
        padding: 12, // Adjust padding inside card
    },
    cardContent: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    gloveInfo: {
        flex: 1, // Allows info section to take available space
        marginRight: 10, // Space between info and buy button
    },
    gloveName: {
        fontSize: 16,
        marginBottom: 4,
    },
    gloveStats: {
        fontSize: 13,
        color: '#555',
        marginBottom: 2,
    },
    gloveBuyInfo: {
        alignItems: 'flex-end', // Align cost and button to the right
    },
    gloveCost: {
        fontSize: 15,
        fontWeight: 'bold',
        color: '#4CAF50', // Green color for cost
        marginBottom: 8,
    },
     gloveUnlockRequirement: {
         fontSize: 11,
         color: '#D35400', // Orange/brown for locked status
         marginBottom: 4,
         fontStyle: 'italic',
     },
    modalButton: {
        marginTop: 5,
    },
    closeButton: {
        marginTop: 20,
        alignSelf: 'center', // Center the close button
        width: '80%', // Make close button slightly wider
    },
    noItemsText: {
        fontSize: 16,
        textAlign: 'center',
        marginTop: 20,
        color: '#777',
    }
});