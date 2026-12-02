import { useCallback, useEffect, useRef, useState } from 'react';
import FastImage from '@d11/react-native-fast-image';
import { ActivityIndicator, Animated, Easing, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { COLORS } from '../constants/colors';
import { Card } from '../network/types';
import { hapticImpact } from '../utils/haptics';

interface RevealOverlayProps {
  card: Card;
  onDismiss: () => void;
}

export function RevealOverlay({ card, onDismiss }: RevealOverlayProps) {
  const [isImageLoading, setIsImageLoading] = useState(true);
  const scale = useRef(new Animated.Value(0.85)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const shimmer = useRef(new Animated.Value(0)).current;

  const handleImageReady = useCallback(() => setIsImageLoading(false), []);

  useEffect(() => {
    if (isImageLoading) {
      return;
    }
    hapticImpact();
    Animated.parallel([
      Animated.spring(scale, { toValue: 1, useNativeDriver: true, friction: 7 }),
      Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }),
    ]).start();

    if (card.rarity === 'holo') {
      shimmer.setValue(0);
      Animated.loop(
        Animated.sequence([
          Animated.timing(shimmer, {
            toValue: 1,
            duration: 1100,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.delay(700),
        ]),
      ).start();
    }
  }, [isImageLoading, card.rarity, scale, opacity, shimmer]);

  const glowColor = COLORS[card.rarity];
  const shimmerTranslate = shimmer.interpolate({ inputRange: [0, 1], outputRange: [-180, 180] });

  return (
    <View style={styles.backdrop}>
      <FastImage
        source={{ uri: card.imageUrl, cache: FastImage.cacheControl.immutable }}
        style={styles.hiddenImage as never}
        onLoad={handleImageReady}
        onError={handleImageReady}
      />

      {isImageLoading ? (
        <ActivityIndicator color={COLORS.background} />
      ) : (
        <Animated.View style={[styles.sheet, { opacity, transform: [{ scale }] }]}>
          <View pointerEvents="none" style={[styles.glow, { backgroundColor: glowColor }]} />

          <Text style={styles.eyebrow}>New card unlocked</Text>

          <View style={styles.imageWrapper}>
            <FastImage
              source={{ uri: card.imageUrl, cache: FastImage.cacheControl.immutable }}
              style={styles.image as never}
              resizeMode={FastImage.resizeMode.contain}
            />
            {card.rarity === 'holo' ? (
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.shimmer,
                  { transform: [{ translateX: shimmerTranslate }, { rotate: '20deg' }] },
                ]}
              />
            ) : null}
          </View>

          <Text style={styles.name}>{card.name}</Text>
          <Text style={styles.meta}>
            {card.setName} · {card.rarity}
          </Text>

          <TouchableOpacity style={styles.button} onPress={onDismiss}>
            <Text style={styles.buttonText}>Nice</Text>
          </TouchableOpacity>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hiddenImage: {
    position: 'absolute',
    top: -9999,
    left: -9999,
    width: 1,
    height: 1,
    opacity: 0,
  },
  sheet: {
    width: '80%',
    backgroundColor: COLORS.background,
    borderRadius: 18,
    padding: 20,
    alignItems: 'center',
    overflow: 'hidden',
  },
  glow: {
    position: 'absolute',
    top: 30,
    width: 220,
    height: 220,
    borderRadius: 110,
    opacity: 0.25,
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 12,
  },
  imageWrapper: {
    width: 160,
    height: 220,
    borderRadius: 12,
    marginBottom: 14,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  image: {
    flex: 1,
  },
  shimmer: {
    position: 'absolute',
    top: -40,
    left: -20,
    width: 40,
    height: 320,
    backgroundColor: 'rgba(255,255,255,0.55)',
  },
  name: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
  },
  meta: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 4,
    marginBottom: 18,
  },
  button: {
    width: '100%',
    height: 46,
    borderRadius: 10,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    color: COLORS.background,
    fontSize: 15,
    fontWeight: '600',
  },
});
