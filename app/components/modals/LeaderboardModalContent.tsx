// apps/wallBreaker/app/components/modals/LeaderboardModalContent.tsx
import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { Text, Button } from '@expo-monorepo/ui';
import { WallBreakerGameState } from '@expo-monorepo/firebase';

interface LeaderboardEntry {
  userId: string;
  displayName: string;
  prestigePoints: number;
  rank: number;
  isCurrentUser?: boolean;
}

interface LeaderboardModalContentProps {
  onClose: () => void;
  gameState: WallBreakerGameState;
  currentUserId?: string;
}

export const LeaderboardModalContent: React.FC<LeaderboardModalContentProps> = ({
  onClose,
  gameState,
  currentUserId,
}) => {
  const [leaderboardData, setLeaderboardData] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [userRank, setUserRank] = useState<number | null>(null);

  useEffect(() => {
    // Mock leaderboard data for now - in real implementation this would fetch from Firebase
    const mockLeaderboard: LeaderboardEntry[] = [
      { userId: 'user1', displayName: 'WallDestroyer2024', prestigePoints: 1250, rank: 1 },
      { userId: 'user2', displayName: 'PunchMaster', prestigePoints: 980, rank: 2 },
      { userId: 'user3', displayName: 'ChallengeKing', prestigePoints: 875, rank: 3 },
      { userId: 'user4', displayName: 'PrestigeHunter', prestigePoints: 720, rank: 4 },
      { userId: 'user5', displayName: 'BrickBreaker', prestigePoints: 650, rank: 5 },
      { userId: 'user6', displayName: 'AutoClickPro', prestigePoints: 580, rank: 6 },
      { userId: 'user7', displayName: 'SpeedRunner92', prestigePoints: 520, rank: 7 },
      { userId: 'user8', displayName: 'GoldenGloves', prestigePoints: 480, rank: 8 },
      { userId: 'user9', displayName: 'WallCrusher', prestigePoints: 420, rank: 9 },
      { userId: 'user10', displayName: 'QuantumFist', prestigePoints: 380, rank: 10 },
    ];

    // Add current user to leaderboard if they have prestige points
    if (currentUserId && gameState.prestigePoints > 0) {
      const currentUserEntry: LeaderboardEntry = {
        userId: currentUserId,
        displayName: 'You',
        prestigePoints: gameState.prestigePoints,
        rank: 0, // Will be calculated
        isCurrentUser: true,
      };

      // Calculate user's rank
      const higherRankedCount = mockLeaderboard.filter(
        entry => entry.prestigePoints > gameState.prestigePoints
      ).length;
      currentUserEntry.rank = higherRankedCount + 1;
      setUserRank(currentUserEntry.rank);

      // Insert user into appropriate position
      const updatedLeaderboard = [...mockLeaderboard];
      let insertIndex = updatedLeaderboard.findIndex(
        entry => entry.prestigePoints <= gameState.prestigePoints
      );
      if (insertIndex === -1) insertIndex = updatedLeaderboard.length;
      
      updatedLeaderboard.splice(insertIndex, 0, currentUserEntry);
      
      // Update ranks for entries after insertion
      updatedLeaderboard.forEach((entry, index) => {
        entry.rank = index + 1;
      });

      setLeaderboardData(updatedLeaderboard.slice(0, 15)); // Show top 15
    } else {
      setLeaderboardData(mockLeaderboard);
    }

    // Simulate loading time
    setTimeout(() => setLoading(false), 1000);
  }, [currentUserId, gameState.prestigePoints]);

  const getRankEmoji = (rank: number): string => {
    switch (rank) {
      case 1: return '🥇';
      case 2: return '🥈';
      case 3: return '🥉';
      default: return '🏅';
    }
  };

  const getRankColor = (rank: number): string => {
    switch (rank) {
      case 1: return '#FFD700'; // Gold
      case 2: return '#C0C0C0'; // Silver
      case 3: return '#CD7F32'; // Bronze
      default: return '#666';
    }
  };

  const renderLeaderboardEntry = (entry: LeaderboardEntry, index: number) => {
    const isTop3 = entry.rank <= 3;
    const isCurrentUser = entry.isCurrentUser;

    return (
      <View 
        key={`${entry.userId}-${index}`} 
        style={[
          styles.leaderboardEntry,
          isCurrentUser && styles.currentUserEntry,
          isTop3 && styles.topRankEntry
        ]}
      >
        <View style={styles.rankContainer}>
          <Text style={[styles.rankEmoji, { color: getRankColor(entry.rank) }]}>
            {getRankEmoji(entry.rank)}
          </Text>
          <Text style={[styles.rankNumber, { color: getRankColor(entry.rank) }]}>
            #{entry.rank}
          </Text>
        </View>
        
        <View style={styles.playerInfo}>
          <Text style={[styles.playerName, isCurrentUser && styles.currentUserName]}>
            {entry.displayName}
            {isCurrentUser && ' (You)'}
          </Text>
        </View>
        
        <View style={styles.prestigeContainer}>
          <Text style={styles.prestigePoints}>{entry.prestigePoints}</Text>
          <Text style={styles.prestigeLabel}>PP</Text>
        </View>
      </View>
    );
  };

  if (!gameState) {
    return (
      <View style={styles.modalView}>
        <Text>Loading leaderboard...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.modalViewScrollView} contentContainerStyle={styles.modalViewContentContainer}>
      <View style={styles.header}>
        <Text style={styles.modalTitle}>🏆 Leaderboard</Text>
        <Text style={styles.subtitle}>Top Players by Prestige Points</Text>
        
        {userRank && (
          <View style={styles.userRankDisplay}>
            <Text style={styles.userRankText}>Your Rank: #{userRank}</Text>
            <Text style={styles.userPointsText}>{gameState.prestigePoints} PP</Text>
          </View>
        )}
      </View>

      <View style={styles.leaderboardContainer}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#2196F3" />
            <Text style={styles.loadingText}>Loading leaderboard...</Text>
          </View>
        ) : (
          <>
            <View style={styles.leaderboardHeader}>
              <Text style={styles.headerRank}>Rank</Text>
              <Text style={styles.headerPlayer}>Player</Text>
              <Text style={styles.headerPoints}>Points</Text>
            </View>
            
            <View style={styles.entriesList}>
              {leaderboardData.map(renderLeaderboardEntry)}
            </View>
            
            {leaderboardData.length === 0 && (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>No players on the leaderboard yet!</Text>
                <Text style={styles.emptySubtext}>Complete challenges to earn prestige points and climb the ranks!</Text>
              </View>
            )}
          </>
        )}
      </View>

      <View style={styles.statsContainer}>
        <Text style={styles.statsTitle}>Your Stats</Text>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Current Prestige Points:</Text>
          <Text style={styles.statValue}>{gameState.prestigePoints} PP</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Active Challenges:</Text>
          <Text style={styles.statValue}>{gameState.dailyChallenges.challenges.length}</Text>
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
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 16,
  },
  userRankDisplay: {
    backgroundColor: '#f0f4f8',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    alignItems: 'center',
  },
  userRankText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  userPointsText: {
    fontSize: 14,
    color: '#2196F3',
    fontWeight: 'bold',
  },
  leaderboardContainer: {
    flex: 1,
    marginBottom: 20,
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#666',
  },
  leaderboardHeader: {
    flexDirection: 'row',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#e9ecef',
    borderRadius: 8,
    marginBottom: 8,
  },
  headerRank: {
    flex: 1,
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
  },
  headerPlayer: {
    flex: 2,
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
  },
  headerPoints: {
    flex: 1,
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'right',
  },
  entriesList: {
    gap: 4,
  },
  leaderboardEntry: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  currentUserEntry: {
    backgroundColor: '#fff3cd',
    borderColor: '#ffc107',
    borderWidth: 2,
  },
  topRankEntry: {
    backgroundColor: '#fff8e1',
    borderColor: '#ffb300',
  },
  rankContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  rankEmoji: {
    fontSize: 20,
    marginRight: 8,
  },
  rankNumber: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  playerInfo: {
    flex: 2,
    alignItems: 'center',
  },
  playerName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  currentUserName: {
    color: '#e65100',
    fontWeight: 'bold',
  },
  prestigeContainer: {
    flex: 1,
    alignItems: 'flex-end',
  },
  prestigePoints: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2196F3',
  },
  prestigeLabel: {
    fontSize: 12,
    color: '#666',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#666',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    lineHeight: 20,
  },
  statsContainer: {
    backgroundColor: '#f0f4f8',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  statsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  statItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  statLabel: {
    fontSize: 14,
    color: '#666',
  },
  statValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  actionButtons: {
    marginTop: 'auto',
  },
}); 