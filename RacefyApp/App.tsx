import React, { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { AnimatedSplash } from './src/components/ui/AnimatedSplash';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from './src/hooks/useAuth';
import { ThemeProvider, useTheme } from './src/hooks/useTheme';
import { LiveActivityProvider } from './src/hooks/useLiveActivity';
import { UnitsProvider } from './src/hooks/useUnits';
import { MapStyleProvider } from './src/hooks/useMapStyle';
import { AppConfigProvider } from './src/contexts/AppConfigContext';
import { loadGlobalHapticsPreference } from './src/hooks/useHaptics';
import { configureRevenueCat } from './src/services/revenuecat';
import { purgeFinishedSessions } from './src/services/trackingDb';
import { purgeStaleShareFiles } from './src/utils/shareFiles';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { AppNavigator } from './src/navigation';

// Importing i18n also initializes it
import { loadSavedLanguage } from './src/i18n';

function AppContent() {
  const { colors, isDark } = useTheme();
  const { isLoading: isAuthLoading } = useAuth();
  const [splashDone, setSplashDone] = useState(false);

  useEffect(() => {
    loadSavedLanguage();
    loadGlobalHapticsPreference();
    configureRevenueCat();
    // Trim finished tracking sessions past the retention window (7 days)
    purgeFinishedSessions();
    // GPX tracks and share images an earlier run did not get to delete
    purgeStaleShareFiles();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar style={isDark ? 'light' : 'dark'} backgroundColor={colors.background} />
      <AppNavigator />
      {!splashDone && (
        <AnimatedSplash ready={!isAuthLoading} onFinish={() => setSplashDone(true)} />
      )}
    </GestureHandlerRootView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <KeyboardProvider>
        <ThemeProvider>
          <UnitsProvider>
            <AppConfigProvider>
              <AuthProvider>
                <MapStyleProvider>
                  <LiveActivityProvider>
                    <AppContent />
                  </LiveActivityProvider>
                </MapStyleProvider>
              </AuthProvider>
            </AppConfigProvider>
          </UnitsProvider>
        </ThemeProvider>
      </KeyboardProvider>
    </SafeAreaProvider>
  );
}
