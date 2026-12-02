import { useCallback, useEffect, useRef } from 'react';
import FastImage from '@d11/react-native-fast-image';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { COLORS } from '../constants/colors';
import { SPACING } from '../constants/spacing';

interface PreparingChallengeProps {
  uris: string[];
  onReady: () => void;
}

// If an image stalls (slow network, CDN hiccup) we still let the user in
// rather than trapping them on the loading screen forever.
const SAFETY_TIMEOUT_MS = 15000;

// Warms FastImage's persistent (immutable) disk cache for every card in
// today's challenge before the user can swipe, so card rendering is instant
// and survives app restarts. FastImage.preload() is fire-and-forget with no
// completion signal, so instead we mount the images hidden and count their
// onLoad/onError callbacks — that gives a precise "all ready" moment.
export function PreparingChallenge({ uris, onReady }: PreparingChallengeProps) {
  const total = uris.length;
  const settledRef = useRef(0);
  const doneRef = useRef(false);

  const finish = useCallback(() => {
    if (doneRef.current) {
      return;
    }
    doneRef.current = true;
    onReady();
  }, [onReady]);

  useEffect(() => {
    if (total === 0) {
      finish();
      return;
    }
    const timer = setTimeout(finish, SAFETY_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [total, finish]);

  const handleSettled = useCallback(() => {
    settledRef.current += 1;
    if (settledRef.current >= total) {
      finish();
    }
  }, [total, finish]);

  return (
    <View style={styles.container}>
      <ActivityIndicator color={COLORS.text} />
      <Text style={styles.label}>Preparing today's challenge…</Text>

      <View style={styles.hidden} pointerEvents="none">
        {uris.map(uri => (
          <FastImage
            key={uri}
            source={{
              uri,
              cache: FastImage.cacheControl.immutable,
              priority: FastImage.priority.high,
            }}
            style={styles.hiddenImage as never}
            onLoad={handleSettled}
            onError={handleSettled}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xxl,
  },
  label: {
    marginTop: SPACING.md,
    fontSize: 14,
    color: COLORS.textMuted,
  },
  // Kept 1x1 and off-screen (not 0x0) so FastImage still performs the fetch.
  hidden: {
    position: 'absolute',
    top: -9999,
    left: -9999,
    width: 1,
    height: 1,
    opacity: 0,
  },
  hiddenImage: {
    width: 1,
    height: 1,
  },
});
