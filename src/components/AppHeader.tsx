import { useEffect } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { COLORS } from '../constants/colors';
import { SPACING } from '../constants/spacing';
import { useServerDate } from '../hooks/useServerDate';
import { Icon } from './icons/Icon';

const DATE_FORMAT = new Intl.DateTimeFormat(undefined, {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
});

interface AppHeaderProps {
  onOpenShop?: () => void;
  onLogout?: () => void;
}

export function AppHeader({ onOpenShop, onLogout }: AppHeaderProps) {
  const { date, fetchServerDate } = useServerDate();

  useEffect(() => {
    fetchServerDate();
  }, []);

  const handleLogoutPress = () => {
    Alert.alert('Log out?', 'You can log back in anytime.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: onLogout },
    ]);
  };

  return (
    <View style={styles.container}>
      <View style={styles.titleRow}>
        <Text style={styles.title}>Pullday</Text>
        <View style={styles.actions}>
          {onOpenShop ? (
            <TouchableOpacity style={styles.shopButton} onPress={onOpenShop}>
              <Text style={styles.shopButtonText}>❄️ Freezes</Text>
            </TouchableOpacity>
          ) : null}
          {onLogout ? (
            <TouchableOpacity
              style={styles.logoutButton}
              onPress={handleLogoutPress}
              accessibilityLabel="Log out"
              accessibilityRole="button">
              <Icon name="power" color={COLORS.textMuted} size={20} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
      <Text style={styles.date}>{date ? DATE_FORMAT.format(date) : '…'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: SPACING.xl,
    paddingBottom: SPACING.md,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  shopButton: {
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: SPACING.xs,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  shopButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.text,
  },
  logoutButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  date: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: SPACING.xs / 2,
  },
});
