import { useCallback, useEffect } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { COLORS } from '../constants/colors';
import { Card, Rarity } from '../network/types';
import { hapticImpact, hapticTick } from '../utils/haptics';
import { CardFace } from './CardFace';
import { RarityOverlayLabel } from './RarityOverlayLabel';

interface SwipeCardProps {
  card: Card;
  stackIndex: 0 | 1;
  onSwiped: (guess: Rarity) => void;
}

const FLY_OUT_DURATION = 200;
const STACK_TRANSITION_DURATION = 260;
const VELOCITY_PROJECTION_SECONDS = 0.1;
const SPRING_BACK = { damping: 16, stiffness: 220, mass: 0.6 };

const STACK_SCALE = 0.95;
const STACK_PEEK = 14;

export function SwipeCard({ card, stackIndex, onSwiped }: SwipeCardProps) {
  const { width, height } = useWindowDimensions();
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const hasAnswered = useSharedValue(false);
  const hasTicked = useSharedValue(false);
  const stackProgress = useSharedValue(stackIndex === 0 ? 1 : 0);

  useEffect(() => {
    stackProgress.value = withTiming(stackIndex === 0 ? 1 : 0, {
      duration: STACK_TRANSITION_DURATION,
      easing: Easing.out(Easing.cubic),
    });
  }, [stackIndex, stackProgress]);

  const horizontalThreshold = width * 0.28;
  const verticalThreshold = height * 0.16;

  const finishSwipe = useCallback(
    (guess: Rarity) => {
      hapticImpact();
      onSwiped(guess);
    },
    [onSwiped],
  );

  const pan = Gesture.Pan()
    .enabled(stackIndex === 0)
    .onUpdate(event => {
      'worklet';
      if (hasAnswered.value) return;
      translateX.value = event.translationX;
      translateY.value = event.translationY;

      const dx = event.translationX;
      const dy = event.translationY;
      const pastHorizontal = Math.abs(dx) > horizontalThreshold && Math.abs(dx) > Math.abs(dy);
      const pastVertical = dy < -verticalThreshold && Math.abs(dy) > Math.abs(dx);
      const past = pastHorizontal || pastVertical;

      if (past && !hasTicked.value) {
        hasTicked.value = true;
        runOnJS(hapticTick)();
      } else if (!past && hasTicked.value) {
        hasTicked.value = false;
      }
    })
    .onEnd(event => {
      'worklet';
      if (hasAnswered.value) return;
      const dx = event.translationX;
      const dy = event.translationY;
      const projectedDx = dx + event.velocityX * VELOCITY_PROJECTION_SECONDS;
      const projectedDy = dy + event.velocityY * VELOCITY_PROJECTION_SECONDS;

      if (projectedDy < -verticalThreshold && Math.abs(projectedDy) > Math.abs(projectedDx)) {
        hasAnswered.value = true;
        translateY.value = withTiming(
          -height * 1.3,
          { duration: FLY_OUT_DURATION, easing: Easing.in(Easing.cubic) },
          finished => {
            if (finished) runOnJS(finishSwipe)('holo');
          },
        );
        return;
      }
      if (projectedDx > horizontalThreshold) {
        hasAnswered.value = true;
        translateX.value = withTiming(
          width * 1.3,
          { duration: FLY_OUT_DURATION, easing: Easing.in(Easing.cubic) },
          finished => {
            if (finished) runOnJS(finishSwipe)('rare');
          },
        );
        return;
      }
      if (projectedDx < -horizontalThreshold) {
        hasAnswered.value = true;
        translateX.value = withTiming(
          -width * 1.3,
          { duration: FLY_OUT_DURATION, easing: Easing.in(Easing.cubic) },
          finished => {
            if (finished) runOnJS(finishSwipe)('common');
          },
        );
        return;
      }
      translateX.value = withSpring(0, SPRING_BACK);
      translateY.value = withSpring(0, SPRING_BACK);
    });

  const stackBoxHeight = height * 0.78;
  const stackShrinkInset = (stackBoxHeight / 2) * (1 - STACK_SCALE);
  const stackTranslateY = stackShrinkInset + STACK_PEEK;

  const stackStyle = useAnimatedStyle(() => {
    const scale = interpolate(stackProgress.value, [0, 1], [STACK_SCALE, 1], Extrapolation.CLAMP);
    const translateY = interpolate(stackProgress.value, [0, 1], [stackTranslateY, 0], Extrapolation.CLAMP);
    const opacity = interpolate(stackProgress.value, [0, 1], [0.85, 1], Extrapolation.CLAMP);
    return { opacity, transform: [{ translateY }, { scale }] };
  });

  const cardStyle = useAnimatedStyle(() => {
    const rotate = interpolate(
      translateX.value,
      [-width / 2, 0, width / 2],
      [-12, 0, 12],
      Extrapolation.CLAMP,
    );
    const dragDistance = Math.sqrt(translateX.value ** 2 + translateY.value ** 2);
    const dragScale = interpolate(dragDistance, [0, 150], [1, 0.97], Extrapolation.CLAMP);
    return {
      transform: [
        { translateX: translateX.value },
        { translateY: translateY.value },
        { rotate: `${rotate}deg` },
        { scale: dragScale },
      ],
    };
  });

  const leftGlowStyle = useAnimatedStyle(() => ({
    opacity: interpolate(translateX.value, [0, -horizontalThreshold], [0, 0.9], Extrapolation.CLAMP),
  }));
  const rightGlowStyle = useAnimatedStyle(() => ({
    opacity: interpolate(translateX.value, [0, horizontalThreshold], [0, 0.9], Extrapolation.CLAMP),
  }));
  const topGlowStyle = useAnimatedStyle(() => ({
    opacity: interpolate(translateY.value, [0, -verticalThreshold], [0, 0.9], Extrapolation.CLAMP),
  }));

  const leftLabelStyle = useAnimatedStyle(() => ({
    opacity: interpolate(translateX.value, [0, -horizontalThreshold], [0, 1], Extrapolation.CLAMP),
  }));
  const rightLabelStyle = useAnimatedStyle(() => ({
    opacity: interpolate(translateX.value, [0, horizontalThreshold], [0, 1], Extrapolation.CLAMP),
  }));
  const topLabelStyle = useAnimatedStyle(() => ({
    opacity: interpolate(translateY.value, [0, -verticalThreshold], [0, 1], Extrapolation.CLAMP),
  }));

  return (
    <Animated.View style={[styles.stackWrapper, stackStyle]}>
      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.card, cardStyle]}>
          <CardFace card={card} />

          <Animated.View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, styles.glowBorder, styles.glowCommon, leftGlowStyle]}
          />
          <Animated.View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, styles.glowBorder, styles.glowRare, rightGlowStyle]}
          />
          <Animated.View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, styles.glowBorder, styles.glowHolo, topGlowStyle]}
          />

          <Animated.View style={[styles.labelLeft, leftLabelStyle]} pointerEvents="none">
            <RarityOverlayLabel text="COMMON" color={COLORS.common} />
          </Animated.View>
          <Animated.View style={[styles.labelRight, rightLabelStyle]} pointerEvents="none">
            <RarityOverlayLabel text="RARE" color={COLORS.rare} />
          </Animated.View>
          <Animated.View style={[styles.labelTop, topLabelStyle]} pointerEvents="none">
            <RarityOverlayLabel text="HOLO" color={COLORS.holo} />
          </Animated.View>
        </Animated.View>
      </GestureDetector>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  stackWrapper: {
    position: 'absolute',
    width: '82%',
    height: '78%',
    top: '11%',
    left: '9%',
  },
  card: {
    flex: 1,
  },
  glowBorder: {
    borderRadius: 18,
    borderWidth: 4,
  },
  glowCommon: {
    borderColor: COLORS.common,
  },
  glowRare: {
    borderColor: COLORS.rare,
  },
  glowHolo: {
    borderColor: COLORS.holo,
  },
  labelLeft: {
    position: 'absolute',
    top: 16,
    left: 16,
  },
  labelRight: {
    position: 'absolute',
    top: 16,
    right: 16,
  },
  labelTop: {
    position: 'absolute',
    top: 16,
    alignSelf: 'center',
  },
});
