import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';
import type { SyncStatus } from '../types/visit';

export function StatusBadge({ status }: { status: SyncStatus }) {
  const synced = status === 'synced';
  return (
    <View style={[styles.badge, synced ? styles.synced : styles.pending]}>
      <Text style={[styles.label, synced ? styles.syncedLabel : styles.pendingLabel]}>
        {synced ? 'Synced' : 'Pending'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  pending: {
    backgroundColor: colors.pendingBackground,
  },
  synced: {
    backgroundColor: colors.syncedBackground,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
  },
  pendingLabel: {
    color: colors.pendingText,
  },
  syncedLabel: {
    color: colors.syncedText,
  },
});
