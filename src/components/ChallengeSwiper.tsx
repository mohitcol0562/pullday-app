import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Card, Rarity } from '../network/types';
import { SwipeCard } from './SwipeCard';

interface ChallengeSwiperProps {
  cards: Card[];
  onAnswer: (card: Card, guess: Rarity) => void;
  onSwipedAll: () => void;
}

function noop() {}

export function ChallengeSwiper({ cards, onAnswer, onSwipedAll }: ChallengeSwiperProps) {
  const [index, setIndex] = useState(0);

  const handleSwiped = (guess: Rarity) => {
    const card = cards[index];
    if (!card) return;
    onAnswer(card, guess);

    const next = index + 1;
    if (next >= cards.length) {
      onSwipedAll();
    } else {
      setIndex(next);
    }
  };

  const current = cards[index];
  const next = cards[index + 1];
  if (!current) {
    return null;
  }

  return (
    <View style={styles.arena}>
      {next ? <SwipeCard key={next.id} card={next} stackIndex={1} onSwiped={noop} /> : null}
      <SwipeCard key={current.id} card={current} stackIndex={0} onSwiped={handleSwiped} />
    </View>
  );
}

const styles = StyleSheet.create({
  arena: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
