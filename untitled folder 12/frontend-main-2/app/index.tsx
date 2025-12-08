import React, { useEffect, useState, useRef } from 'react';
import { router } from 'expo-router';
import { useAuth } from '../contexts/AuthContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import SplashScreen from './SplashScreen';

// This component handles the initial routing logic
const Index = () => {
  const { isAuthenticated, isLoading } = useAuth();
  const [showSplash, setShowSplash] = useState(true);
  const navigationInitiatedRef = useRef(false);

  useEffect(() => {
    // Show splash screen for 3.5 seconds, then proceed with routing
    const splashTimer = setTimeout(() => {
      setShowSplash(false);
    }, 3500);

    return () => clearTimeout(splashTimer);
  }, []);

  useEffect(() => {
    // Only run routing logic after splash screen is done
    if (showSplash) return;
    
    // Don't proceed if auth is still loading
    if (isLoading) {
      console.log('🔵 [index.tsx] Auth still loading, waiting...');
      return;
    }

    // Only initiate navigation once
    if (navigationInitiatedRef.current) {
      console.log('🔵 [index.tsx] Navigation already initiated, skipping');
      return;
    }

    navigationInitiatedRef.current = true;
    console.log('🔵 [index.tsx] Starting route initialization. isAuthenticated:', isAuthenticated);

    const checkInitialRoute = async () => {
      try {
        // Check if user has onboarded
        const hasOnboarded = await AsyncStorage.getItem('hasOnboarded');
        
        console.log('🔵 [index.tsx] hasOnboarded:', hasOnboarded);
        console.log('🔵 [index.tsx] isAuthenticated:', isAuthenticated);

        if (!hasOnboarded) {
          console.log('🔵 [index.tsx] No onboarding, navigating to /Onboarding');
          router.replace('/Onboarding');
          return;
        }

        // If not authenticated, go to login
        if (!isAuthenticated) {
          console.log('🔵 [index.tsx] Not authenticated, navigating to /(auth)/Login');
          router.replace('/(auth)/Login');
          return;
        }

        // If authenticated and onboarded, go to dashboard
        console.log('🔵 [index.tsx] Authenticated and onboarded, navigating to /Dashboard');
        router.replace('/Dashboard');
      } catch (error) {
        console.error('🔴 [index.tsx] Error determining initial route:', error);
        // Default to onboarding if there's an error
        router.replace('/Onboarding');
      }
    };

    checkInitialRoute();
  }, [showSplash, isLoading, isAuthenticated]);

  // Show splash screen first
  if (showSplash) {
    console.log('🔵 [index.tsx] Rendering SplashScreen');
    return <SplashScreen />;
  }

  // After splash screen, pages load directly without any loading screen
  // Navigation happens immediately, no gradient or delay
  console.log('🔵 [index.tsx] Splash done, pages loading...');
  return null;
};

export default Index;

