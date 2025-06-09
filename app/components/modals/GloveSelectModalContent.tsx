// apps/wallBreaker/app/components/modals/GloveSelectModalContent.tsx
import React from 'react';
import { View, StyleSheet, ScrollView, Alert, Image } from 'react-native'; // Import Image
import { Text, Button, Card } from '@expo-monorepo/ui';
import { WallBreakerGameState, OwnedGloveData } from '@expo-monorepo/firebase';
import {
    getGloveById,
    GLOVE_TYPE_DEFINITIONS,
    WALL_DEFINITIONS,
} from '../../constants/gameConstants';

interface GloveSelectModalContentProps {
    onClose: () => void;
    gameState: WallBreakerGameState;
    onGloveEquip: (gloveId: string) => void;
    onBuyGlove: (gloveId: string) => void;
}

export const GloveSelectModalContent: React.FC<GloveSelectModalContentProps> = ({
    onClose,
    gameState,
    onGloveEquip,
    onBuyGlove,
}) => {
    if (!gameState) return <View style={styles.modalView}><Text>Loading game state...</Text></View>;

    const ownedGloveIds = Object.keys(gameState.ownedGloveTypes);

    const ownedGloveDefinitions = GLOVE_TYPE_DEFINITIONS
        .filter(gloveDef => ownedGloveIds.includes(gloveDef.id))
        .sort((a, b) => a.baseDamage - b.baseDamage);

    const purchasableGloves = GLOVE_TYPE_DEFINITIONS.filter(
        (gloveDef) => !ownedGloveIds.includes(gloveDef.id) && gloveDef.id !== 'bare_knuckles'
    ).sort((a, b) => a.cost - b.cost);

    const getUnlockRequirement = (gloveId: string): string | undefined => {
        const wallUnlock = WALL_DEFINITIONS.find(wall => wall.unlocks === gloveId);
        if (wallUnlock) {
            return `Unlock: Break ${wallUnlock.name} (Level ${wallUnlock.level})`;
        }
        return undefined;
    };

    const handleGloveSelection = (gloveId: string) => {
         const gloveDef = getGloveById(gloveId);
         const playerGloveData = gameState.ownedGloveTypes[gloveId];

        if (playerGloveData.durability !== undefined && playerGloveData.durability <= 0) {
            Alert.alert("Glove Broken", `${gloveDef?.name || 'This glove'} is broken. Please repair it before equipping.`);
            return;
        }
        onGloveEquip(gloveId);
    };

    return (
        <View style={styles.modalView}>
            <Text style={styles.modalTitle}>Manage Gloves</Text>

            <ScrollView contentContainerStyle={styles.scrollContent}>
                {/* --- Owned Gloves Section --- */}
                <Text style={styles.sectionHeader}>Equipped & Owned Gloves</Text>
                {ownedGloveDefinitions.length === 0 ? (
                    <Text style={styles.noItemsText}>You don't own any gloves yet!</Text>
                ) : (
                    ownedGloveDefinitions.map(gloveDef => {
                        const playerGloveData = gameState.ownedGloveTypes[gloveDef.id];
                        const isEquipped = gameState.equippedGloveTypeId === gloveDef.id;
                        const isBroken = playerGloveData.durability !== undefined && playerGloveData.durability <= 0;

                        let buttonTitle = gloveDef.name;
                        if (isEquipped) buttonTitle += " (Equipped)";
                        if (isBroken) buttonTitle += " (Broken)";

                        return (
                            <Card key={gloveDef.id} variant="outlined" style={styles.gloveCard}>
                                <View style={styles.cardContent}>
                                    {/* Glove Image */}
                                    {gloveDef.imageSource && (
                                        <View style={styles.gloveImageContainer}>
                                            <Image source={gloveDef.imageSource} style={styles.gloveImage} resizeMode="contain" />
                                            {isEquipped && <Text style={styles.equippedBadge}>Current</Text>}
                                        </View>
                                    )}
                                    <View style={styles.gloveInfo}>
                                        <Text style={styles.gloveName} weight="bold">{gloveDef.name}</Text>
                                        <Text style={styles.gloveStats}>Base Damage (DPP): {gloveDef.baseDamage}</Text>
                                        {gloveDef.specialAbility && (
                                            <Text style={styles.gloveStats}>Ability: {gloveDef.specialAbility}</Text>
                                        )}
                                        {gloveDef.maxDurability !== Infinity ? (
                                            <Text style={styles.gloveStats}>Durability: {playerGloveData.durability ?? 'N/A'} / {gloveDef.maxDurability}</Text>
                                        ) : (
                                            <Text style={styles.gloveStats}>Durability: Infinite</Text>
                                        )}
                                    </View>
                                    <View style={styles.gloveActionButton}>
                                        <Button
                                            title={isEquipped ? "Equipped" : isBroken ? "Broken" : "Equip"}
                                            onPress={() => handleGloveSelection(gloveDef.id)}
                                            disabled={isEquipped || isBroken}
                                            size="small"
                                            variant={isEquipped ? "primary" : isBroken ? "secondary" : "outline"}
                                        />
                                    </View>
                                </View>
                            </Card>
                        );
                    })
                )}

                {/* --- Purchasable Gloves Section --- */}
                <Text style={[styles.sectionHeader, styles.purchasableSectionHeader]}>Available Gloves to Buy</Text>
                {purchasableGloves.length === 0 ? (
                    <Text style={styles.noItemsText}>No new gloves available for purchase right now!</Text>
                ) : (
                    purchasableGloves.map((gloveDef) => {
                        const canAfford = gameState.bp >= gloveDef.cost;
                        const wallUnlock = WALL_DEFINITIONS.find(wall => wall.unlocks === gloveDef.id);
                        const isUnlockedByProgression = !wallUnlock || gameState.currentWallLevel >= wallUnlock.level;
                        const currentUnlockRequirement = getUnlockRequirement(gloveDef.id);

                        const isBuyable = canAfford && isUnlockedByProgression;

                        return (
                            <Card key={gloveDef.id} variant="outlined" style={styles.gloveCard}>
                                <View style={styles.cardContent}>
                                     {/* Glove Image for purchasable gloves */}
                                    {gloveDef.imageSource && (
                                        <View style={styles.gloveImageContainer}>
                                            <Image source={gloveDef.imageSource} style={styles.gloveImage} resizeMode="contain" />
                                        </View>
                                    )}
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
                                    <View style={styles.gloveActionButton}>
                                        <Text style={styles.gloveCost}>Cost: {gloveDef.cost} BP</Text>
                                        {currentUnlockRequirement && !isUnlockedByProgression && (
                                            <Text style={styles.gloveUnlockRequirement}>{currentUnlockRequirement}</Text>
                                        )}
                                        <Button
                                            title={isBuyable ? "Buy" : !isUnlockedByProgression ? "Locked" : "Cannot Afford"}
                                            onPress={() => onBuyGlove(gloveDef.id)}
                                            disabled={!isBuyable}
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
        maxHeight: '85%',
        alignItems: 'stretch',
    },
    modalTitle: {
        fontSize: 22,
        fontWeight: 'bold',
        marginBottom: 15,
        textAlign: 'center',
    },
    sectionHeader: {
        fontSize: 18,
        fontWeight: 'bold',
        marginTop: 15,
        marginBottom: 10,
        textAlign: 'center',
        color: '#333',
    },
    purchasableSectionHeader: {
        borderTopWidth: 1,
        borderTopColor: '#eee',
        paddingTop: 15,
        marginTop: 20,
    },
    scrollContent: {
        paddingBottom: 10,
    },
    gloveCard: {
        marginBottom: 10,
        padding: 12,
    },
    cardContent: {
        flexDirection: 'row',
        // justifyContent: 'space-between', // Removed to allow image and info to be flexible
        alignItems: 'center',
    },
    gloveImageContainer: { // NEW: Container for the image and badge
        width: 60, // Fixed width for image area
        height: 60, // Fixed height
        marginRight: 10,
        justifyContent: 'center',
        alignItems: 'center',
        position: 'relative', // For equipped badge positioning
        borderRadius: 8, // Optional: slightly rounded corners for the image container
        backgroundColor: '#f0f0f0', // Light background for the image area
        borderWidth: 1,
        borderColor: '#ddd',
    },
    gloveImage: { // NEW: Style for the actual image
        width: 50, // Image size smaller than container
        height: 50,
    },
    equippedBadge: { // NEW: Badge for equipped glove
        position: 'absolute',
        top: -8, // Adjust as needed
        right: -8, // Adjust as needed
        backgroundColor: '#4CAF50', // Green color
        color: 'white',
        fontSize: 9,
        fontWeight: 'bold',
        borderRadius: 10,
        paddingHorizontal: 5,
        paddingVertical: 2,
        overflow: 'hidden', // Ensure text fits
        borderWidth: 1,
        borderColor: 'white',
    },
    gloveInfo: {
        flex: 1, // Allows info section to take available space
        // marginRight: 10, // Not needed if image is in its own container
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
    gloveActionButton: {
        alignItems: 'flex-end',
        marginLeft: 10, // Space between info and action button
    },
    gloveCost: {
        fontSize: 15,
        fontWeight: 'bold',
        color: '#4CAF50',
        marginBottom: 8,
    },
    gloveUnlockRequirement: {
        fontSize: 11,
        color: '#D35400',
        marginBottom: 4,
        fontStyle: 'italic',
    },
    modalButton: {
        marginTop: 5,
    },
    closeButton: {
        marginTop: 20,
        alignSelf: 'center',
        width: '80%',
    },
    noItemsText: {
        fontSize: 16,
        textAlign: 'center',
        marginTop: 10,
        marginBottom: 10,
        color: '#777',
        fontStyle: 'italic',
    }
});