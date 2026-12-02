import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '../../components/AppHeader';
import { ChallengeSwiper } from '../../components/ChallengeSwiper';
import { PreparingChallenge } from '../../components/PreparingChallenge';
import { RevealOverlay } from '../../components/RevealOverlay';
import { StreakTimer } from '../../components/StreakTimer';
import { COLORS } from '../../constants/colors';
import { SPACING } from '../../constants/spacing';
import { styles } from './styles';
import { HomeViewProps } from './type';

export function HomeView({
  isLoading,
  isPreparing,
  prefetchUris,
  onPrefetchComplete,
  currentStreak,
  secondsUntilNextDay,
  totalCount,
  answeredCount,
  completedToday,
  isBroken,
  missedDays,
  freezesAvailable,
  cards,
  feedback,
  revealCard,
  onAnswer,
  onSwipedAll,
  onDismissReveal,
  onStreakDayRollover,
  onOpenShop,
  onLogout,
  onRestartStreak,
  onUseFreeze,
}: HomeViewProps) {
  const { top, bottom } = useSafeAreaInsets();

  if (isLoading) {
    return (
      <View style={[styles.container, styles.centered, { paddingTop: top }]}>
        <ActivityIndicator color={COLORS.text} />
      </View>
    );
  }

  if (isPreparing) {
    return (
      <View style={[styles.container, { paddingTop: top }]}>
        <PreparingChallenge uris={prefetchUris} onReady={onPrefetchComplete} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: top + SPACING.md, paddingBottom: Math.max(bottom, SPACING.md) }]}>
      <AppHeader onOpenShop={onOpenShop} onLogout={onLogout} />

      <View style={styles.sectionRow}>
        <Text style={styles.sectionTitle}>Card Challenge</Text>
        <StreakTimer
          streak={currentStreak}
          secondsRemaining={secondsUntilNextDay}
          onExpire={onStreakDayRollover}
          showCountdown={!completedToday && !isBroken}
        />
      </View>

      {isBroken ? (
        <View style={styles.centered}>
          <Text style={styles.brokenTitle}>Your {currentStreak}-day streak broke</Text>
          <Text style={styles.brokenHint}>
            You missed {missedDays === 1 ? 'a day' : `${missedDays} days`}. Use a freeze to pick
            up right where you left off, or restart fresh.
          </Text>

          {freezesAvailable > 0 ? (
            <TouchableOpacity style={styles.primaryButton} onPress={onUseFreeze}>
              <Text style={styles.primaryButtonText}>Use a freeze to win it back</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={styles.primaryButton} onPress={onOpenShop}>
              <Text style={styles.primaryButtonText}>Buy a freeze to win it back</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity style={styles.secondaryButton} onPress={onRestartStreak}>
            <Text style={styles.secondaryButtonText}>Restart streak from 0</Text>
          </TouchableOpacity>
        </View>
      ) : completedToday ? (
        <View style={styles.centered}>
          <Text style={styles.doneTitle}>Today's challenge is done</Text>
          <Text style={styles.doneHint}>Come back tomorrow for the next one.</Text>
        </View>
      ) : (
        <>
          <View style={styles.challengeArea}>
            {feedback ? (
              <View
                pointerEvents="none"
                style={[styles.feedback, feedback.correct ? styles.feedbackGood : styles.feedbackBad]}>
                <Text style={styles.feedbackText}>
                  {feedback.correct ? 'Correct!' : `Wrong — it was ${feedback.rarity}`}
                </Text>
              </View>
            ) : null}

            <ChallengeSwiper cards={cards} onAnswer={onAnswer} onSwipedAll={onSwipedAll} />
          </View>

          <View style={styles.progressRow}>
            {Array.from({ length: totalCount }).map((_, index) => (
              <View key={index} style={[styles.dot, index < answeredCount && styles.dotFilled]} />
            ))}
          </View>
          <Text style={styles.progressLabel}>
            Card {Math.min(answeredCount + 1, totalCount)} of {totalCount}
          </Text>
        </>
      )}

      {revealCard ? <RevealOverlay card={revealCard} onDismiss={onDismissReveal} /> : null}
    </View>
  );
}
