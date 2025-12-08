import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import ProtectedRoute from '../components/ProtectedRoute';
import { LinearGradient } from 'expo-linear-gradient';
import { useResponsiveLayout } from '../hooks/useResponsiveDimensions';

const Home = () => {
  const { isMobile, scaleFont, scale } = useResponsiveLayout();

  useEffect(() => {
    // Placeholder: fetch any needed home data later
  }, []);

  return (
    <ProtectedRoute>
      <LinearGradient colors={['#E0D2FF', '#FFF8E1']} style={styles.container}>
        <View style={[styles.center, { paddingHorizontal: scale(16) }]}> 
          <Text style={[styles.title, { fontSize: scaleFont(isMobile ? 24 : 28) }]}>Home</Text>
          <Text style={[styles.subtitle, { fontSize: scaleFont(isMobile ? 14 : 16) }]}>Welcome back! This is your home screen.</Text>
        </View>
      </LinearGradient>
    </ProtectedRoute>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  title: {
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 8,
  },
  subtitle: {
    color: '#6B7280',
    textAlign: 'center',
  },
});

export default Home;
