import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../contexts/AuthContext';
import { Colors } from '../Styles/GlobalColors';
import { LinearGradient } from 'expo-linear-gradient';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireAuth?: boolean;
  requireOnboarding?: boolean;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ 
  children,
  requireAuth = true,
  requireOnboarding = true
}) => {
  const { isAuthenticated, isLoading } = useAuth();
  const [checkingOnboarding, setCheckingOnboarding] = useState(true);
  const [hasOnboarded, setHasOnboarded] = useState(false);

  useEffect(() => {
    const checkOnboarding = async () => {
      try {
        const onboarded = await AsyncStorage.getItem('hasOnboarded');
        setHasOnboarded(onboarded === 'true');
      } catch (error) {
        console.error('Error checking onboarding status:', error);
      } finally {
        setCheckingOnboarding(false);
      }
    };

    if (!isLoading) {
      if (requireAuth && !isAuthenticated) {
        router.replace('/(auth)/Login' as any);
      } else if (requireOnboarding) {
        checkOnboarding();
      } else {
        setCheckingOnboarding(false);
      }
    }
  }, [isAuthenticated, isLoading, requireAuth, requireOnboarding]);

  // If we're still checking auth or onboarding status
  if (isLoading || (requireOnboarding && checkingOnboarding)) {
    return (
      <LinearGradient colors={['#E0D2FF', '#FFF8E1']} style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primaryColor} />
        </View>
      </LinearGradient>
    );
  }

  // If onboarding is required but not completed
  if (requireOnboarding && !hasOnboarded) {
    router.replace('/Onboarding' as any);
    return null;
  }

  // If auth is required but user is not authenticated
  if (requireAuth && !isAuthenticated) {
    return null; // Router will handle redirect
  }

  return <>{children}</>;
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default ProtectedRoute;
