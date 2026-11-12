import { SPACE, TYPE } from './theme';
import { liveStyleSheet } from './theme';
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { C, R } from './theme';
import { Btn } from './ui';

/**
 * Catches render/lifecycle errors anywhere below it and shows a recoverable
 * screen instead of a blank white crash. Does NOT catch errors inside event
 * handlers or async code (React's error boundaries never do) — those are
 * already guarded individually where it matters (store actions wrap their
 * WatermelonDB writes, sync failures are caught and logged, not thrown).
 */
export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    // Swap this for a real crash-reporting call (Sentry, Bugsnag, etc.) before shipping.
    console.error('[LifeLedger] Unhandled error:', error, info?.componentStack);
  }

  reset = () => this.setState({ error: null });

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <SafeAreaView style={s.screen}>
        <View style={s.box}>
          <Text style={s.emoji}>😕</Text>
          <Text style={s.title}>Something went wrong</Text>
          <Text style={s.body}>
            This screen hit an unexpected error. Your data is safe — everything saves as you go, not just on exit.
          </Text>
          <Btn label="Try again" onPress={this.reset} />
        </View>
      </SafeAreaView>
    );
  }
}

const s = liveStyleSheet(() => StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  box: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: SPACE['2xl'] },
  emoji: { fontSize: TYPE.display, marginBottom: SPACE.lg },
  title: { fontSize: TYPE.md, fontWeight: '700', color: C.ink, marginBottom: SPACE.sm },
  body: { fontSize: TYPE.sm, color: C.muted, textAlign: 'center', lineHeight: 20, marginBottom: SPACE.xl },
}));
