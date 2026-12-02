import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Alert, Image } from 'react-native';

import { SCREENS } from '../../constants/screens';
import { RootStackParamList } from '../../navigation/types';
import { apiClient } from '../../network';
import { Card, Rarity } from '../../network/types';
import { useAuthStore } from '../../store/useAuthStore';
import { HomeView } from './home.view';
import { HomeFeedback } from './type';
import { useHomeDataQuery } from './utils/useHomeDataQuery';

export function HomeContainer() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { clearSession } = useAuthStore();
  const { data, isLoading, error, fetchHomeData } = useHomeDataQuery();
  const [answeredCount, setAnsweredCount] = useState(0);
  const [completedToday, setCompletedToday] = useState(false);
  const [feedback, setFeedback] = useState<HomeFeedback | null>(null);
  const [revealCard, setRevealCard] = useState<Card | null>(null);
  const [isPreparing, setIsPreparing] = useState(false);
  const [prefetchUris, setPrefetchUris] = useState<string[]>([]);
  // The card set we've already prefetched for; prevents the loading screen
  // from firing again once the user has started (or on an unrelated refetch),
  // while still re-firing for a genuinely new challenge (next day / restart).
  const prefetchedSignatureRef = useRef<string | null>(null);

  useEffect(() => {
    fetchHomeData();
  }, []);

  useEffect(() => {
    if (!data) {
      return;
    }
    setAnsweredCount(data.challenge.answers.length);
    setCompletedToday(data.challenge.completed);

    // Only prefetch when today's challenge is fresh — not started (still on
    // the first card), not already done, and not in the broken/win-back state.
    const isFreshChallenge =
      data.challenge.answers.length === 0 &&
      !data.challenge.completed &&
      data.streak.status !== 'broken';
    const signature = data.challenge.cardIds.join(',');

    if (
      isFreshChallenge &&
      data.remainingCards.length > 0 &&
      prefetchedSignatureRef.current !== signature
    ) {
      prefetchedSignatureRef.current = signature;
      setPrefetchUris(data.remainingCards.map(card => card.imageUrl));
      setIsPreparing(true);
    }
  }, [data]);

  const handlePrefetchComplete = useCallback(() => setIsPreparing(false), []);

  if (error) {
    // show error popup
  }

  const handleAnswer = async (card: Card, guess: Rarity) => {
    const result = await apiClient.submitAnswer(card.id, guess);

    setFeedback({ correct: result.correct, rarity: card.rarity });
    setTimeout(() => setFeedback(null), 900);
    setAnsweredCount(result.challenge.answers.length);

    if (result.challenge.completed) {
      setCompletedToday(true);
      fetchHomeData();

      if (result.challenge.rewardCardId) {
        const reward = await apiClient.getCard(result.challenge.rewardCardId);
        Image.prefetch(reward.imageUrl).catch(() => {});
        setRevealCard(reward);
      }
    }
  };

  const resetDailyProgress = () => {
    setAnsweredCount(0);
    setCompletedToday(false);
    setFeedback(null);
  };

  const handleRestartStreak = () => {
    Alert.alert(
      'Restart your streak?',
      'Your streak and collected cards will go back to zero. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Restart',
          style: 'destructive',
          onPress: async () => {
            await apiClient.restartStreak();
            resetDailyProgress();
            fetchHomeData();
          },
        },
      ],
    );
  };

  const handleUseFreeze = async () => {
    await apiClient.useFreeze();
    resetDailyProgress();
    fetchHomeData();
  };

  const handleLogout = () => {
    clearSession();
    apiClient.clearActiveUser();
  };

  return (
    <HomeView
      isLoading={isLoading && !data}
      isPreparing={isPreparing}
      prefetchUris={prefetchUris}
      onPrefetchComplete={handlePrefetchComplete}
      currentStreak={data?.streak.currentStreak ?? 0}
      secondsUntilNextDay={data?.streak.secondsUntilNextDay ?? 0}
      totalCount={data?.challenge.cardIds.length ?? 0}
      answeredCount={answeredCount}
      completedToday={completedToday}
      isBroken={data?.streak.status === 'broken'}
      freezesAvailable={data?.streak.freezesAvailable ?? 0}
      cards={data?.remainingCards ?? []}
      feedback={feedback}
      revealCard={revealCard}
      onAnswer={handleAnswer}
      onSwipedAll={() => {}}
      onDismissReveal={() => setRevealCard(null)}
      onStreakDayRollover={fetchHomeData}
      onOpenShop={() => navigation.navigate(SCREENS.SHOP_FREEZE)}
      onLogout={handleLogout}
      onRestartStreak={handleRestartStreak}
      onUseFreeze={handleUseFreeze}
    />
  );
}
