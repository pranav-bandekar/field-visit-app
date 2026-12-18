import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';
import { outcomeLabel, type Visit } from '../types/visit';
import { formatVisitTime } from '../utils/dates';
import { StatusBadge } from './StatusBadge';

export function VisitCard({ visit }: { visit: Visit }) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.shop}>{visit.shopName}</Text>
        <StatusBadge status={visit.syncStatus} />
      </View>
      <Text style={styles.outcome}>{outcomeLabel(visit.outcome)}</Text>
      {visit.note ? <Text style={styles.note}>{visit.note}</Text> : null}
      <View style={styles.footer}>
        <Text style={styles.time}>{formatVisitTime(visit.createdAt)}</Text>
        {visit.syncStatus === 'pending' && visit.retryCount > 0 ? (
          <Text style={styles.retry}>
            {visit.retryCount === 1 ? '1 failed attempt' : `${visit.retryCount} failed attempts`}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 16,
    borderWidth: 1,
    gap: 8,
    padding: 16,
  },
  header: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
  },
  shop: {
    color: colors.text,
    flex: 1,
    fontSize: 17,
    fontWeight: '700',
  },
  outcome: {
    color: colors.accent,
    fontSize: 14,
    fontWeight: '600',
  },
  note: {
    color: colors.text,
    fontSize: 15,
    lineHeight: 21,
  },
  footer: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  time: {
    color: colors.muted,
    fontSize: 13,
  },
  retry: {
    color: colors.pendingText,
    fontSize: 13,
    fontWeight: '600',
  },
});
