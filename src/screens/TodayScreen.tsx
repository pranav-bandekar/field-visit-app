import { useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';
import { NoticeBanner } from '../components/NoticeBanner';
import { PrimaryButton } from '../components/PrimaryButton';
import { VisitCard } from '../components/VisitCard';
import { useVisits } from '../context/VisitsContext';
import { colors } from '../theme/colors';
import type { Visit } from '../types/visit';
import { formatToday } from '../utils/dates';

interface TodayScreenProps {
  onAddVisit: () => void;
}

export function TodayScreen({ onAddVisit }: TodayScreenProps) {
  const {
    visits,
    olderPendingCount,
    loading,
    loadError,
    syncing,
    offline,
    syncNotice,
    reload,
    retrySync,
  } = useVisits();
  const [reloadFailed, setReloadFailed] = useState<string | null>(null);

  const syncedCount = visits.filter((visit) => visit.syncStatus === 'synced').length;
  const pendingCount = visits.filter((visit) => visit.syncStatus === 'pending').length;

  async function handleReload() {
    setReloadFailed(null);
    try {
      await reload();
    } catch (error) {
      setReloadFailed(error instanceof Error ? error.message : 'Could not load visits.');
    }
  }

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.accent} size="large" />
        <Text style={styles.centeredText}>Loading today’s visits…</Text>
      </View>
    );
  }

  const errorMessage = loadError ?? reloadFailed;
  if (errorMessage && visits.length === 0) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorTitle}>Visits could not be loaded</Text>
        <Text style={styles.centeredText}>{errorMessage}</Text>
        <PrimaryButton label="Try again" onPress={() => void handleReload()} />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <FlatList
        data={visits}
        keyExtractor={(visit) => visit.id}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={ListSeparator}
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <View style={styles.titleCopy}>
                <Text style={styles.eyebrow}>Field visits</Text>
                <Text style={styles.title}>Today</Text>
                <Text style={styles.date}>{formatToday()}</Text>
              </View>
              <View style={[styles.connection, offline ? styles.connectionOffline : styles.connectionOnline]}>
                <Text style={[styles.connectionLabel, offline ? styles.connectionLabelOffline : styles.connectionLabelOnline]}>
                  {offline ? 'Offline' : 'Online'}
                </Text>
              </View>
            </View>

            <View style={styles.stats}>
              <Stat label="Total" value={visits.length} />
              <Stat label="Synced" value={syncedCount} />
              <Stat label="Pending" value={pendingCount} />
            </View>

            {syncNotice ? <NoticeBanner tone={syncNotice.tone} message={syncNotice.message} /> : null}
            {olderPendingCount > 0 ? (
              <NoticeBanner
                tone="info"
                message={
                  olderPendingCount === 1
                    ? '1 visit from another day is still waiting to sync.'
                    : `${olderPendingCount} visits from other days are still waiting to sync.`
                }
              />
            ) : null}

            <PrimaryButton
              label={syncing ? 'Syncing…' : 'Retry sync'}
              variant="secondary"
              disabled={syncing}
              onPress={() => void retrySync()}
            />
          </View>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No visits yet today</Text>
            <Text style={styles.emptyBody}>
              Add a shop visit. It is saved on this device immediately and syncs when a connection is available.
            </Text>
          </View>
        }
        renderItem={({ item }: { item: Visit }) => <VisitCard visit={item} />}
      />
      <View style={styles.footer}>
        <PrimaryButton label="Add visit" onPress={onAddVisit} />
      </View>
    </View>
  );
}

function ListSeparator() {
  return <View style={styles.separator} />;
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 24,
  },
  centeredText: {
    color: colors.muted,
    fontSize: 15,
    textAlign: 'center',
  },
  errorTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
  },
  listContent: {
    padding: 20,
    paddingBottom: 12,
  },
  header: {
    gap: 16,
    marginBottom: 8,
  },
  titleRow: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  titleCopy: {
    flex: 1,
    gap: 2,
  },
  eyebrow: {
    color: colors.accent,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  title: {
    color: colors.text,
    fontSize: 32,
    fontWeight: '700',
  },
  date: {
    color: colors.muted,
    fontSize: 15,
  },
  connection: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  connectionOnline: {
    backgroundColor: colors.syncedBackground,
  },
  connectionOffline: {
    backgroundColor: colors.pendingBackground,
  },
  connectionLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  connectionLabelOnline: {
    color: colors.syncedText,
  },
  connectionLabelOffline: {
    color: colors.pendingText,
  },
  stats: {
    flexDirection: 'row',
    gap: 8,
  },
  stat: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 14,
    borderWidth: 1,
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  statValue: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '700',
  },
  statLabel: {
    color: colors.muted,
    fontSize: 13,
    marginTop: 2,
  },
  empty: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 16,
    borderWidth: 1,
    gap: 6,
    padding: 16,
  },
  emptyTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  emptyBody: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
  },
  separator: {
    height: 12,
  },
  footer: {
    backgroundColor: colors.background,
    borderTopColor: colors.border,
    borderTopWidth: 1,
    padding: 16,
  },
});
