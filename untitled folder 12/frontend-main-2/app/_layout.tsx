import React, { useEffect } from 'react';
import { Stack } from 'expo-router';
import { MoodSessionProvider } from '../contexts/MoodSessionContext';
import * as SplashScreen from 'expo-splash-screen';
import { AuthProvider } from '../contexts/AuthContext';
import { View } from 'react-native';

// Keep the native splash screen visible while we set up the app
SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  useEffect(() => {
    // Hide splash shortly after mount; routing decisions happen in index.tsx
    const timeout = setTimeout(() => {
      SplashScreen.hideAsync().catch(() => {});
    }, 800);
    return () => clearTimeout(timeout);
  }, []);

  return (
    <AuthProvider>
      <MoodSessionProvider>
        <View style={{ flex: 1 }}>
          <Stack screenOptions={{ headerShown: false, animation: 'fade' }} />
        </View>
      </MoodSessionProvider>
    </AuthProvider>
  );
}
