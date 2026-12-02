import { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { StatusBar, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { COLORS } from './src/constants/colors';
import { RootNavigator } from './src/navigation/RootNavigator';
import { apiClient } from './src/network';
import { seedTestAccounts } from './src/network/mock/serverStore';
import { useAuthStore, useHasHydrated } from './src/store/useAuthStore';

function App() {
  const hasHydrated = useHasHydrated();
  const { user } = useAuthStore();
  const [isSeeded, setIsSeeded] = useState(false);

  useEffect(() => {
    if (!hasHydrated) {
      return;
    }
    seedTestAccounts().finally(() => {
      if (user?.email) {
        apiClient.setActiveUser(user.email);
      }
      setIsSeeded(true);
    });
  }, [hasHydrated]);

  const isReady = hasHydrated && isSeeded;

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <StatusBar barStyle="dark-content" />
        {isReady ? (
          <NavigationContainer>
            <RootNavigator />
          </NavigationContainer>
        ) : (
          <View style={styles.loading} />
        )}
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  loading: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
});

export default App;
