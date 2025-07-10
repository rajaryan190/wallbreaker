// apps/wallBreaker/app/components/modals/DailyChallengesModalContent.tsx
import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, Button } from '@expo-monorepo/ui';
import { WallBreakerGameState, DailyChallenge } from '@expo-monorepo/firebase';
import { getNextRefreshTime } from '../../constants/gameConstants';

interface DailyChallengesModalContentProps {
  onClose: () => void;
  gameState: WallBreakerGameState;
  setGameState: React.Dispatch<React.SetStateAction<WallBreakerGameState | null>>;
  saveState?: (stateToSave: WallBreakerGameState) => Promise<void>;
}

export const DailyChallengesModalContent: React.FC<DailyChallengesModalContentProps> = ({
  onClose,
  gameState,
  setGameState,
  saveState,
}) => {
  if (!gameState) {
    return (
      <View style={styles.modalView}>
        <Text>Loading challenges...</Text>
      </View>
    );
  }

  const challenges = gameState.dailyChallenges.challenges;
  const totalPrestigeEarnable = challenges.reduce((sum, challenge) => sum + challenge.reward, 0);
  const totalPrestigeEarned = challenges.reduce((sum, challenge) => 
    sum + (challenge.completed ? challenge.reward : 0), 0
  );

  // Calculate time until next refresh
  const nextRefreshTime = getNextRefreshTime(gameState.dailyChallenges.lastRefresh);
  const timeUntilRefresh = Math.max(0, nextRefreshTime - Date.now());
  const hoursUntilRefresh = Math.floor(timeUntilRefresh / (1000 * 60 * 60));
  const minutesUntilRefresh = Math.floor((timeUntilRefresh % (1000 * 60 * 60)) / (1000 * 60));
  const secondsUntilRefresh = Math.floor((timeUntilRefresh % (1000 * 60)) / 1000);

  const renderProgressBar = (current: number, target: number, completed: boolean) => {
    const progress = Math.min(current / target, 1);
    return (
      <View style={styles.progressBarContainer}>
        <View style={styles.progressBarBackground}>
          <View 
            style={[
              styles.progressBarFill, 
              { 
                width: `${progress * 100}%`,
                backgroundColor: completed ? '#4CAF50' : '#2196F3'
              }
            ]} 
          />
        </View>
        <Text style={styles.progressText}>
          {completed ? '✅' : `${Math.floor(current)}/${target}`}
        </Text>
      </View>
    );
  };

  const renderChallengeCard = (challenge: DailyChallenge) => {
    const progress = gameState.challengeProgress[challenge.id] || 0;
    const isCompleted = challenge.completed;

    console.log(`🎯 Rendering challenge card: ${challenge.title}`);
    console.log(`  - ID: ${challenge.id}`);
    console.log(`  - Progress: ${progress}/${challenge.target}`);
    console.log(`  - Completed: ${isCompleted}`);
    console.log(`  - Type: ${challenge.type}`);

    return (
      <View key={challenge.id} style={[styles.challengeCard, isCompleted && styles.completedCard]}>
        <View style={styles.challengeHeader}>
          <Text style={styles.challengeIcon}>{challenge.icon}</Text>
          <View style={styles.challengeInfo}>
            <Text style={styles.challengeTitle}>{challenge.title}</Text>
            <Text style={styles.challengeDescription}>{challenge.description}</Text>
          </View>
          <View style={styles.rewardContainer}>
            <Text style={styles.rewardText}>+{challenge.reward}PP</Text>
            {isCompleted && <Text style={styles.completedBadge}>✅</Text>}
          </View>
        </View>
        {renderProgressBar(progress, challenge.target, isCompleted)}
      </View>
    );
  };

  return (
    <ScrollView style={styles.modalViewScrollView} contentContainerStyle={styles.modalViewContentContainer}>
      <View style={styles.header}>
        <Text style={styles.modalTitle}>Daily Challenges</Text>
        <Text style={styles.refreshTimer}>
          ⏱️ Resets in: {String(hoursUntilRefresh).padStart(2, '0')}:
          {String(minutesUntilRefresh).padStart(2, '0')}:
          {String(secondsUntilRefresh).padStart(2, '0')}
        </Text>
        <View style={styles.warningContainer}>
          <Text style={styles.warningText}>
            ⚠️ Challenges and Prestige Points reset every 24 hours
          </Text>
          <Text style={styles.warningSubtext}>
            Use your {gameState.prestigePoints} PP before the reset!
          </Text>
        </View>
      </View>

      <View style={styles.challengesContainer}>
        {challenges.length > 0 ? (
          challenges.map(renderChallengeCard)
        ) : (
          <Text style={styles.noChallengesText}>
            No challenges available. Check back after the next refresh!
          </Text>
        )}
      </View>

      <View style={styles.summaryContainer}>
        <View style={styles.prestigeDisplay}>
          <Text style={styles.prestigeLabel}>�� Total Available:</Text>
          <Text style={styles.prestigeValue}>{totalPrestigeEarned}/{totalPrestigeEarnable} PP</Text>
        </View>
        
        <View style={styles.currentPrestigeDisplay}>
          <Text style={styles.currentPrestigeLabel}>Current Prestige Points:</Text>
          <Text style={styles.currentPrestigeValue}>{gameState.prestigePoints} PP</Text>
        </View>
      </View>

      <View style={styles.actionButtons}>
        <Button title="Close" onPress={onClose} />
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  modalViewScrollView: {
    flex: 1,
  },
  modalViewContentContainer: {
    padding: 20,
    minHeight: '100%',
  },
  modalView: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  refreshTimer: {
    fontSize: 16,
    color: '#666',
    fontFamily: 'monospace',
  },
  warningContainer: {
    backgroundColor: '#fff3cd',
    borderRadius: 8,
    padding: 12,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#ffeaa7',
  },
  warningText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#856404',
    textAlign: 'center',
    marginBottom: 4,
  },
  warningSubtext: {
    fontSize: 12,
    color: '#856404',
    textAlign: 'center',
  },
  challengesContainer: {
    gap: 12,
    marginBottom: 20,
  },
  challengeCard: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 16,
    borderWidth: 2,
    borderColor: '#e9ecef',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  completedCard: {
    backgroundColor: '#e8f5e8',
    borderColor: '#4CAF50',
  },
  challengeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  challengeIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  challengeInfo: {
    flex: 1,
  },
  challengeTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  challengeDescription: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  rewardContainer: {
    alignItems: 'center',
  },
  rewardText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2196F3',
  },
  completedBadge: {
    fontSize: 12,
    marginTop: 2,
  },
  progressBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  progressBarBackground: {
    flex: 1,
    height: 8,
    backgroundColor: '#e0e0e0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  progressText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#333',
    minWidth: 50,
    textAlign: 'right',
  },
  summaryContainer: {
    backgroundColor: '#f0f4f8',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  prestigeDisplay: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  prestigeLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  prestigeValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2196F3',
  },
  currentPrestigeDisplay: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  currentPrestigeLabel: {
    fontSize: 14,
    color: '#666',
  },
  currentPrestigeValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#FF9800',
  },
  noChallengesText: {
    textAlign: 'center',
    fontSize: 16,
    color: '#666',
    marginVertical: 40,
  },
  actionButtons: {
    marginTop: 'auto',
  },
}); 