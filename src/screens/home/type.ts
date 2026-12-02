import { Card, Rarity } from '../../network/types';

export interface HomeFeedback {
  correct: boolean;
  rarity: Rarity;
}

export interface HomeViewProps {
  isLoading: boolean;
  isPreparing: boolean;
  prefetchUris: string[];
  onPrefetchComplete: () => void;
  currentStreak: number;
  secondsUntilNextDay: number;
  totalCount: number;
  answeredCount: number;
  completedToday: boolean;
  isBroken: boolean;
  missedDays: number;
  freezesAvailable: number;
  cards: Card[];
  feedback: HomeFeedback | null;
  revealCard: Card | null;
  onAnswer: (card: Card, guess: Rarity) => void;
  onSwipedAll: () => void;
  onDismissReveal: () => void;
  onStreakDayRollover: () => void;
  onOpenShop: () => void;
  onLogout: () => void;
  onRestartStreak: () => void;
  onUseFreeze: () => void;
}
