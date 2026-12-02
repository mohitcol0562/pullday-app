import { useCallback, useEffect, useRef } from 'react';
import FastImage from '@d11/react-native-fast-image';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { COLORS } from '../constants/colors';
import { SPACING } from '../constants/spacing';

interface PreparingChallengeProps {
  uris: string[];
  onReady: () => void;
}

const SAFETY_TIMEOUT_MS = 8000;

export function PreparingChallenge({ uris, onReady }: PreparingChallengeProps) {
  const [firstUri, ...restUris] = uris;
  const doneRef = useRef(false);

  const finish = useCallback(() => {
    if (doneRef.current) {
      return;
    }
    doneRef.current = true;
    onReady();
  }, [onReady]);

  useEffect(() => {
    if (!firstUri) {
      finish();
      return;
    }
    const timer = setTimeout(finish, SAFETY_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [firstUri, finish]);

  useEffect(() => {
    if (restUris.length === 0) {
      return;
    }
    FastImage.preload(
      restUris.map(uri => ({ uri, cache: FastImage.cacheControl.immutable })),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restUris.join(',')]);

  return (
    <View style={styles.container}>
      <ActivityIndicator color={COLORS.text} />
      <Text style={styles.label}>Preparing today's challenge…</Text>

      {firstUri ? (
        <View style={styles.hidden} pointerEvents="none">
          <FastImage
            source={{
              uri: firstUri,
              cache: FastImage.cacheControl.immutable,
              priority: FastImage.priority.high,
            }}
            style={styles.hiddenImage as never}
            onLoad={finish}
            onError={finish}
          />
        </View>
      ) : null}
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
