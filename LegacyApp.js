import { SPACE, TYPE } from './src/theme';
import React, { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { Platform, View, Text, ActivityIndicator, Pressable, Alert, useColorScheme } from 'react-native';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { C, setActivePalette } from './src/theme';
import { useAppearance, resolveAppearance } from './src/appearance';
import { ErrorBoundary } from './src/ErrorBoundary';
import { useAuth } from './src/auth';
import { useStore, watchExtras, stopWatchingExtras } from './src/store';
import { startSyncListeners } from './src/db/sync';
import { rescheduleAllReminders, watchForReminders, stopWatchingReminders } from './src/notifications';
import { useAuthDeepLinks } from './src/deepLinks';
import { useOnboarding } from './src/onboarding';
import { LoginScreen, SignupScreen, ForgotPasswordScreen, NewPasswordScreen } from './src/screens/AuthScreens';
import { OnboardingScreen } from './src/screens/OnboardingScreen';
import { HomeScreen, MoneyScreen, BillsScreen, SavingsScreen } from './src/screens/PersonalScreens';
import { GroceryScreen, BusinessScreen } from './src/screens/GroceryBusiness';
import {
  MoreScreen, BudgetScreen, SubscriptionsScreen, DebtsScreen, HouseholdScreen, ChecklistsScreen,
  ApartmentScreen, PlannerScreen, AssistantScreen, AffordScreen, LifeCostScreen, SettingsScreen,
} from './src/screens/MoreScreens';
import { InsightsScreen } from './src/screens/InsightsScreen';
import { HelpScreen } from './src/screens/HelpScreen';
import { HOAEntryScreen, HOAResidentScreen, HOAGuardScreen } from './src/hoa/HOAScreens';
import { usePortalMode } from './src/hoa/portalState';
import { PortalSelectionScreen, HOALoginScreen, HOASignupScreen } from './src/hoa/HOAAuthScreens';
import { GuidedTour } from './src/GuidedTour';
import { completeGuide, hasCompletedGuide } from './src/guide';
import { HOASettings } from './src/hoa/HOASettings';
import { AccountSecurityScreen } from './src/screens/AccountSecurityScreen';
import { AccountMenu } from './src/AccountMenu';
import { ProfileScreen } from './src/screens/ProfileScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();
const AuthStack = createNativeStackNavigator();

/** Refresh legacy screen content when appearance changes without discarding navigation or form state. */
function ThemedRoute({component: Component, ...screenProps}) {
  useAppearance(state=>state.choice);
  useColorScheme();
  return <Component {...screenProps}/>;
}


const ICONS = {
  Home: 'home-outline', Money: 'cash-outline', Bills: 'receipt-outline',
  Grocery: 'cart-outline', Business: 'briefcase-outline', More: 'grid-outline',
};

function Tabs() {
  useAppearance(s=>s.choice);
  useColorScheme();
  const insets = useSafeAreaInsets();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: C.primary,
        tabBarInactiveTintColor: C.muted,
        tabBarLabelStyle: { fontSize: TYPE.xs, fontWeight: '600' },
        tabBarStyle: {
          backgroundColor: C.card, borderTopColor: C.line,
          height: 56 + insets.bottom, paddingTop: SPACE.xs,
          paddingBottom: Math.max(insets.bottom, Platform.OS === 'android' ? 8 : 0),
        },
        tabBarIcon: ({ color, size }) => <Ionicons name={ICONS[route.name]} size={size} color={color} />,
      })}
    >
      <Tab.Screen name="Home">{(props)=><ThemedRoute component={HomeScreen} {...props}/>}</Tab.Screen>
      <Tab.Screen name="Money">{(props)=><ThemedRoute component={MoneyScreen} {...props}/>}</Tab.Screen>
      <Tab.Screen name="Bills">{(props)=><ThemedRoute component={BillsScreen} {...props}/>}</Tab.Screen>
      <Tab.Screen name="Grocery">{(props)=><ThemedRoute component={GroceryScreen} {...props}/>}</Tab.Screen>
      <Tab.Screen name="Business">{(props)=><ThemedRoute component={BusinessScreen} {...props}/>}</Tab.Screen>
      <Tab.Screen name="More">{(props)=><ThemedRoute component={MoreScreen} {...props}/>}</Tab.Screen>
      <Tab.Screen name="HOA" options={{tabBarIcon:({color,size})=><Ionicons name="home-outline" size={size} color={color}/>}}>{(props)=><ThemedRoute component={HOAEntryScreen} {...props}/>}</Tab.Screen>
    </Tab.Navigator>
  );
}

const STACK = [
  ['HOA', HOAEntryScreen, 'HOA Services'], ['HOAResident', HOAResidentScreen, 'Resident Portal'], ['HOAGuard', HOAGuardScreen, 'Security Portal'],
  ['Insights', InsightsScreen, 'Insights'],
  ['Help', HelpScreen, 'Help & Tutorial'],
  ['Savings', SavingsScreen, 'Savings goals'], ['Budget', BudgetScreen, 'Budget'],
  ['Subscriptions', SubscriptionsScreen, 'Subscriptions'], ['Debts', DebtsScreen, 'Debt & Loans'],
  ['Household', HouseholdScreen, 'Household'], ['Checklists', ChecklistsScreen, 'Checklists'],
  ['Apartment', ApartmentScreen, 'Apartment'], ['Planner', PlannerScreen, 'Planner'],
  ['Assistant', AssistantScreen, 'Life Assistant'], ['Afford', AffordScreen, 'Can I afford this?'],
  ['LifeCost', LifeCostScreen, 'Life cost'], ['Settings', SettingsScreen, 'Settings'],
  ['AccountSecurity', AccountSecurityScreen, 'Account security'], ['Profile', ProfileScreen, 'My profile'],
];

function MainApp() {
  useAppearance(s=>s.choice);
  useColorScheme();
  return (
    <Stack.Navigator screenOptions={{ headerTintColor: C.primary, headerStyle: { backgroundColor: C.bg }, headerShadowVisible: false, headerBackTitle: 'Back' }}>
      <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
      {STACK.map(([name, comp, title]) => <Stack.Screen key={name} name={name} options={{ title }}>{(props)=><ThemedRoute component={comp} {...props}/>}</Stack.Screen>)}
    </Stack.Navigator>
  );
}

function AuthFlow({ mode }) {
  return (
    <AuthStack.Navigator initialRouteName={!mode ? 'PortalSelect' : mode === 'personal' ? 'Login' : 'HOALogin'} screenOptions={{ headerShown: false }}>
      <AuthStack.Screen name="PortalSelect">{(props)=><ThemedRoute component={PortalSelectionScreen} {...props}/>}</AuthStack.Screen>
      <AuthStack.Screen name="Login">{(props)=><ThemedRoute component={LoginScreen} {...props}/>}</AuthStack.Screen>
      <AuthStack.Screen name="Signup">{(props)=><ThemedRoute component={SignupScreen} {...props}/>}</AuthStack.Screen>
      <AuthStack.Screen name="HOALogin">{(props)=><ThemedRoute component={HOALoginScreen} {...props}/>}</AuthStack.Screen>
      <AuthStack.Screen name="HOASignup">{(props)=><ThemedRoute component={HOASignupScreen} {...props}/>}</AuthStack.Screen>
      <AuthStack.Screen name="ForgotPassword">{(props)=><ThemedRoute component={ForgotPasswordScreen} {...props}/>}</AuthStack.Screen>
    </AuthStack.Navigator>
  );
}

/** HOA-only session shell: never mounts personal tabs, onboarding, WatermelonDB or finance sync. */
function HOAPortalShell({ mode }) {
  useAppearance(s=>s.choice);
  useColorScheme();
  const switchPortal = usePortalMode(s => s.switchPortal);
  const { signOut, user } = useAuth();
  const [busy, setBusy] = useState(false);
  const [section, setSection] = useState('home');
  const [guideChecked, setGuideChecked] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  useEffect(() => {
    let cancelled = false;
    setGuideChecked(false);
    hasCompletedGuide(user?.id, mode)
      .then(done => { if (!cancelled) { setShowGuide(!done); setGuideChecked(true); } })
      .catch(() => { if (!cancelled) { setShowGuide(true); setGuideChecked(true); } });
    return () => { cancelled = true; };
  }, [user?.id, mode]);
  async function finishGuide() {
    await completeGuide(user?.id, mode);
    setShowGuide(false);
  }
  async function logout() {
    if (busy) return;
    setBusy(true);
    try {
      const result = await signOut();
      if (result?.pushCleanupFailed) Alert.alert('Signed out — notification warning',
        'This device could not unregister HOA push notifications. Account updates may still appear until you reconnect and sign in to disable notifications, or turn off LifeLedger notifications in device settings.');
    } catch (e) { Alert.alert('Unable to sign out', e?.message || String(e)); }
    finally { setBusy(false); }
  }
  if (!guideChecked) return <Splash />;
  if (showGuide) return <GuidedTour mode={mode} onDone={finishGuide} />;
  return <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top','left','right']}>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: SPACE.lg, paddingVertical: SPACE.sm, borderBottomWidth: 1, borderColor: C.line, backgroundColor: C.card }}>
      <Text style={{ color: C.ink, fontSize: TYPE.md, fontWeight: '800', flexShrink:1 }} numberOfLines={1}>
        {section === 'security' ? 'Account security' : section === 'profile' ? 'My profile' : section === 'settings' ? 'Portal settings' : mode === 'guard' ? 'Security gate' : 'HOA resident'}
      </Text>
      <View style={{ flexDirection: 'row', gap: SPACE.md, alignItems:'center' }}>
        {section !== 'home' && <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => setSection(section==='security'?'settings':'home')}>
          <Ionicons name="arrow-back-outline" size={23} color={C.primary}/>
        </Pressable>}
        {section === 'home' && <AccountMenu
          onProfile={() => setSection('profile')}
          onSettings={() => setSection('settings')}
          onSecurity={() => setSection('security')}
          onTutorial={() => setShowGuide(true)}
          onSwitch={() => switchPortal().catch(e => Alert.alert('Unable to switch', e.message))}
          onSignOut={() => Alert.alert('Sign out?', 'End your HOA session on this device?', [
            {text:'Cancel',style:'cancel'}, {text:'Sign out',style:'destructive',onPress:logout},
          ])}
        />}
      </View>
    </View>
    {section === 'profile' ? <ProfileScreen mode={mode} onSettings={() => setSection('settings')} onSecurity={() => setSection('security')} />
      : section === 'settings' ? <HOASettings mode={mode} onTutorial={() => setShowGuide(true)} onSecurity={() => setSection('security')} />
      : section === 'security' ? <AccountSecurityScreen />
      : mode === 'guard' ? <HOAGuardScreen /> : <HOAResidentScreen />}
  </SafeAreaView>;
}

function Splash() {
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontSize: TYPE.sm, fontWeight: '700', color: C.primary, marginBottom: SPACE.md }}>💵 LifeLedger</Text>
      <ActivityIndicator color={C.primary} />
    </View>
  );
}

/** Decides Auth vs Main, and owns the local-DB load + sync lifecycle once signed in. */
function Root() {
  useAppearance(s=>s.choice);
  useColorScheme();
  const { initializing, session, recovering, init, setRecovering } = useAuth();
  const { hydrated, loadLocal, refreshCore } = useStore();
  const { mode, ready, hydrate } = usePortalMode();
  const isPersonal = mode === 'personal';
  const { checked: onboardChecked, needsOnboarding, check: checkOnboarding, complete: completeOnboarding } = useOnboarding();

  useEffect(() => init(), []); // unsubscribe when appearance or root flow is remounted
  useEffect(() => { hydrate(); }, [hydrate]);
  useAuthDeepLinks(() => setRecovering(true)); // "reset your password" email link reopens the app here

  useEffect(() => {
    if (!session || recovering || !isPersonal) return;
    loadLocal(session.user.id); // load from WatermelonDB + AsyncStorage, then pull from Supabase (runs in the background while onboarding shows)
    watchExtras(session.user.id); // auto-saves + cloud-syncs goals/businesses/budgets/etc. as they change
    const stop = startSyncListeners(refreshCore); // reconnect + periodic sync
    return () => { stop(); stopWatchingExtras(); };
  }, [session?.user?.id, recovering, isPersonal]);

  // (Re)schedule local notifications once data is loaded, and whenever anything reminder-relevant changes.
  useEffect(() => {
    if (!hydrated || !isPersonal) return;
    rescheduleAllReminders().catch(() => {});
    watchForReminders();
    return stopWatchingReminders;
  }, [hydrated, isPersonal]);

  useEffect(() => {
    if (isPersonal && session?.user?.id) checkOnboarding(session.user.id);
  }, [session?.user?.id, isPersonal]);

  if (initializing || !ready) return <Splash />;
  if (recovering) return <NewPasswordScreen />; // takes priority even if a session already exists
  if (!session) return <AuthFlow key={mode || 'select'} mode={mode} />;
  if (!mode) return <AuthFlow key="signed-in-select" mode={null} />;
  if (mode === 'guard' || mode === 'resident') return <HOAPortalShell key={mode} mode={mode} />;
  if (!onboardChecked) return <Splash />;
  if (needsOnboarding) return <OnboardingScreen onDone={() => completeOnboarding(session.user.id)} />;
  if (!hydrated) return <Splash />;
  return <MainApp />;
}

export default function App() {
  const system = useColorScheme();
  const choice = useAppearance(s=>s.choice);
  const ready = useAppearance(s=>s.ready);
  const hydrate = useAppearance(s=>s.hydrate);
  useEffect(() => { hydrate(); },[hydrate]);
  const resolved = resolveAppearance(choice,system);
  setActivePalette(resolved);
  if (!ready) return <SafeAreaProvider><Splash/></SafeAreaProvider>;
  // Screen wrappers subscribe to appearance changes, keeping the current route and local state.
  return <ErrorBoundary>
    <SafeAreaProvider>
      <NavigationContainer theme={{ ...DefaultTheme, dark:resolved==='dark', colors: { ...DefaultTheme.colors, background: C.bg, primary: C.primary, card:C.card, text:C.ink, border:C.line, notification:C.danger } }}>
        <StatusBar style={resolved==='dark'?'light':'dark'} />
        <Root />
      </NavigationContainer>
    </SafeAreaProvider>
  </ErrorBoundary>;
}
