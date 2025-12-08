import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, StatusBar, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import ProtectedRoute from '../components/ProtectedRoute';
import { Colors } from '../Styles/GlobalColors';

const ZenSuccess = () => {
  const router = useRouter();

  return (
    <ProtectedRoute>
      <LinearGradient colors={["#E0D2FF", "#FFF8E1"]} style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <StatusBar barStyle={Platform.OS === 'ios' ? 'dark-content' : 'default'} />
          
          <View style={styles.content}>
            {/* Success Animation */}
            <View style={styles.successIcon}>
              <Text style={styles.successEmoji}>✨</Text>
            </View>
            
            <Text style={styles.title}>Response Collected!</Text>
            <Text style={styles.subtitle}>Thank you for sharing your mood</Text>
            <Text style={styles.description}>
              Your response has been recorded and will help us personalize your Zen experience.
            </Text>
            
            {/* Decorative elements */}
            <View style={styles.decorativeRow}>
              <Text style={styles.decorativeEmoji}>🌿</Text>
              <Text style={styles.decorativeEmoji}>💫</Text>
              <Text style={styles.decorativeEmoji}>🪷</Text>
            </View>
          </View>
          
          {/* Action buttons */}
          <View style={styles.actions}>
            <TouchableOpacity 
              style={styles.primaryButton} 
              onPress={() => router.replace('/ZenStart')}
              activeOpacity={0.9}
            >
              <LinearGradient colors={['#FDE68A', '#FCA5A5']} style={styles.buttonGradient}>
                <Text style={styles.primaryButtonText}>Back to Zen</Text>
              </LinearGradient>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.secondaryButton} 
              onPress={() => router.replace('/Dashboard')}
              activeOpacity={0.9}
            >
              <Text style={styles.secondaryButtonText}>Go to Dashboard</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </LinearGradient>
    </ProtectedRoute>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  content: {
    alignItems: 'center',
    marginBottom: 40,
  },
  successIcon: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255,255,255,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  successEmoji: {
    fontSize: 48,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: Colors.primaryDotColor,
    textAlign: 'center',
    marginBottom: 8,
    letterSpacing: 0.3,
  },
  subtitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    textAlign: 'center',
    marginBottom: 16,
  },
  description: {
    fontSize: 16,
    color: '#4B5563',
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: 20,
    marginBottom: 32,
  },
  decorativeRow: {
    flexDirection: 'row',
    gap: 16,
  },
  decorativeEmoji: {
    fontSize: 24,
    opacity: 0.6,
  },
  actions: {
    width: '100%',
    maxWidth: 300,
    gap: 16,
  },
  primaryButton: {
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
  },
  buttonGradient: {
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 16,
    alignItems: 'center',
  },
  primaryButtonText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1F2937',
  },
  secondaryButton: {
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.6)',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
  },
  secondaryButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#374151',
  },
});

export default ZenSuccess;
