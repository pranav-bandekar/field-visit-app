import { StatusBar } from 'expo-status-bar';
import { SQLiteProvider } from 'expo-sqlite';
import { Component, Suspense, useState, type ErrorInfo, type ReactNode } from 'react';
import { ActivityIndicator, Platform, SafeAreaView, StatusBar as NativeStatusBar, StyleSheet, Text, View } from 'react-native';
import { VisitsProvider } from './src/context/VisitsContext';
import { initializeDatabase } from './src/db/visits';
import { AddVisitScreen } from './src/screens/AddVisitScreen';
import { TodayScreen } from './src/screens/TodayScreen';
import { colors } from './src/theme/colors';

type ScreenName = 'today' | 'add';

export default function App() {
  return (
    <DatabaseErrorBoundary>
      <Suspense fallback={<Startup message="Preparing local storage…" />}>
        <SQLiteProvider databaseName="field-visits.db" onInit={initializeDatabase} useSuspense>
          <StatusBar style="dark" />
          <AppShell />
        </SQLiteProvider>
      </Suspense>
    </DatabaseErrorBoundary>
  );
}

function AppShell() {
  const [screen, setScreen] = useState<ScreenName>('today');
  const topInset = Platform.OS === 'android' ? (NativeStatusBar.currentHeight ?? 0) : 0;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={[styles.body, { paddingTop: topInset }]}>
        <VisitsProvider>
          {screen === 'today' ? (
            <TodayScreen onAddVisit={() => setScreen('add')} />
          ) : (
            <AddVisitScreen onCancel={() => setScreen('today')} onSaved={() => setScreen('today')} />
          )}
        </VisitsProvider>
      </View>
    </SafeAreaView>
  );
}

function Startup({ message }: { message: string }) {
  return (
    <View style={styles.startup}>
      <ActivityIndicator color={colors.accent} size="large" />
      <Text style={styles.startupText}>{message}</Text>
    </View>
  );
}

interface BoundaryState {
  error: Error | null;
}

class DatabaseErrorBoundary extends Component<{ children: ReactNode }, BoundaryState> {
  state: BoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): BoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error(error, info.componentStack);
  }

  render(): ReactNode {
    if (this.state.error) {
      return (
        <View style={styles.startup}>
          <Text style={styles.errorTitle}>Local storage is unavailable</Text>
          <Text style={styles.startupText}>{this.state.error.message}</Text>
        </View>
      );
    }
    return this.props.children;
  }
}

const styles = StyleSheet.create({
  safe: {
    backgroundColor: colors.background,
    flex: 1,
  },
  body: {
    flex: 1,
  },
  startup: {
    alignItems: 'center',
    backgroundColor: colors.background,
    flex: 1,
    gap: 12,
    justifyContent: 'center',
    padding: 24,
  },
  startupText: {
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
});
