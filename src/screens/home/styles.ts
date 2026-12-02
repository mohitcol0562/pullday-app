import { StyleSheet } from 'react-native';

import { COLORS } from '../../constants/colors';
import { SPACING } from '../../constants/spacing';

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xxl,
  },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingHorizontal: SPACING.xl,
    marginTop: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
  },
  challengeArea: {
    flex: 1,
    overflow: 'hidden',
  },
  feedback: {
    alignSelf: 'center',
    marginTop: SPACING.xs,
    marginBottom: SPACING.xs,
    paddingHorizontal: SPACING.md + 2,
    paddingVertical: SPACING.xs + 2,
    borderRadius: 10,
    zIndex: 1,
  },
  feedbackGood: {
    backgroundColor: '#EAF3DE',
  },
  feedbackBad: {
    backgroundColor: '#FCEBEB',
  },
  feedbackText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
  },
  progressRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: SPACING.sm - 2,
    marginTop: SPACING.sm,
  },
  dot: {
    width: 16,
    height: 5,
    borderRadius: 3,
    backgroundColor: COLORS.border,
  },
  dotFilled: {
    backgroundColor: COLORS.text,
  },
  progressLabel: {
    textAlign: 'center',
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: SPACING.xs + 2,
    marginBottom: SPACING.md,
  },
  doneTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
  },
  doneHint: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: SPACING.xs + 2,
    textAlign: 'center',
  },
  brokenTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
    textAlign: 'center',
  },
  brokenHint: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: SPACING.xs + 2,
    marginBottom: SPACING.xl,
    textAlign: 'center',
    lineHeight: 19,
  },
  primaryButton: {
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.xxl,
    borderRadius: 12,
    backgroundColor: COLORS.accent,
    minWidth: 240,
    alignItems: 'center',
  },
  primaryButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.background,
  },
  secondaryButton: {
    marginTop: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  secondaryButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.danger,
  },
});
