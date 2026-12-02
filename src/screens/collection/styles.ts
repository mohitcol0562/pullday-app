import { StyleSheet } from 'react-native';

import { COLORS } from '../../constants/colors';
import { SPACING } from '../../constants/spacing';

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingHorizontal: SPACING.xl,
    marginTop: SPACING.sm,
    marginBottom: SPACING.xs,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
  },
  countLabel: {
    fontSize: 13,
    color: COLORS.textMuted,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hint: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: SPACING.md,
  },
  grid: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.md,
  },
  cellWrapper: {
    flex: 1,
    maxWidth: '33.3334%',
  },
});
