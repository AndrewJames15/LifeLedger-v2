import React, { createContext, useContext, useEffect, useRef } from 'react';
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, View, useWindowDimensions } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMobileDesign } from '../design/ThemeProvider';
import { useAsyncAction } from '../hooks/useAsyncAction';

const RefreshContext = createContext(null);

export function useScreenRefresh(load) {
  const tasks = useContext(RefreshContext);
  const latest = useRef(load);
  latest.current = load;
  useEffect(() => {
    if (!tasks) return;
    const task = () => latest.current();
    tasks.add(task);
    return () => { tasks.delete(task); };
  }, [tasks]);
}

export function Screen({
  children, header, onRefresh, refreshDisabled = false, scroll = true, scrollRef,
  maxWidth = 940, tabBarHeight = 0, style, contentStyle,
}) {
  const { colors, spacing } = useMobileDesign();
  const {width}=useWindowDimensions();
  const insets=useSafeAreaInsets();
  const gutter=width>=900?spacing.xxl:width>=480?spacing.xl:spacing.lg;
  const tasks = useRef(new Set()).current;
  const { run: refresh, loading: refreshing } = useAsyncAction(async () => {
    if (!onRefresh || refreshDisabled) return;
    await onRefresh();
    await Promise.all([...tasks].map(load => load()));
  });
  const content = { width: '100%', maxWidth, alignSelf: 'center', paddingHorizontal: gutter };
  const refreshControl = onRefresh ? (
    <RefreshControl refreshing={refreshing} enabled={!refreshDisabled} onRefresh={refresh}
      colors={[colors.primaryButton]} progressBackgroundColor={colors.surface} tintColor={colors.brand} />
  ) : undefined;

  return (
    <SafeAreaView edges={['top','left','right']} style={[{flex:1,backgroundColor:colors.background}, style]}>
      {header ? (
        <View style={{ backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border }}>
          <View style={content}>{header}</View>
        </View>
      ) : null}
      <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}>
        <RefreshContext.Provider value={tasks}>
          {scroll ? (
            <ScrollView ref={scrollRef} keyboardShouldPersistTaps="handled" refreshControl={refreshControl}
              contentContainerStyle={[content, {
                flexGrow: 1, gap: spacing.lg, paddingTop: spacing.lg,
                paddingBottom: Math.max(insets.bottom, spacing.lg) + tabBarHeight + spacing.xl,
              }, contentStyle]}>
              {children}
            </ScrollView>
          ) : (
            <View style={[content, {flex:1,paddingBottom:insets.bottom+tabBarHeight}, contentStyle]}>{children}</View>
          )}
        </RefreshContext.Provider>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
