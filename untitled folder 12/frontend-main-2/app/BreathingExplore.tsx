import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  SafeAreaView,
  StatusBar,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Animated,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import ProtectedRoute from '../components/ProtectedRoute';
import { useResponsiveDimensions } from '../hooks/useResponsiveDimensions';

const COLORS = {
  gradient: ['#E0D2FF', '#FFF8E1'],
  userText: '#B67BD7',
  aiText: '#995AE0',
  send: '#B67BD7',
  border: '#E0D2FF',
  bg: '#F9F7FF',
};

const Header = () => {
  const router = useRouter();
  const { width } = useResponsiveDimensions();
  const horizontalPadding = Math.max(width * 0.04, 16);
  const isDesktop = width >= 768;
  const handleBack = () => {
    if (router.canGoBack && typeof router.canGoBack === 'function') {
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace('/Dashboard');
      }
    } else {
      router.replace('/Dashboard');
    }
  };
  return (
    <View style={[styles.headerContainer, { 
      paddingHorizontal: isDesktop ? 40 : horizontalPadding,
      paddingTop: isDesktop ? 20 : 12,
      paddingBottom: isDesktop ? 16 : 8,
    }]}>
      <View style={styles.headerTop}>
        <TouchableOpacity 
          style={[styles.backButton, {
            padding: isDesktop ? 10 : 8,
            borderRadius: 12,
            backgroundColor: 'rgba(255,255,255,0.9)',
            borderWidth: 2,
            borderColor: COLORS.border,
          }]}
          onPress={handleBack}
        >
          <Feather name="arrow-left" size={isDesktop ? 24 : 22} color={COLORS.aiText} />
        </TouchableOpacity>
        <Text style={[styles.title, { 
          fontSize: isDesktop ? 32 : 28,
          color: COLORS.userText,
        }]}>
          Breathing Exercise
        </Text>
        <View style={[styles.placeholder, { width: isDesktop ? 50 : 40 }]} />
      </View>
    </View>
  );
};

function ComingSoonContent() {
  const { width } = useResponsiveDimensions();
  const isDesktop = width >= 768;
  const isLargeDesktop = width >= 1200;
  const fadeAnim = React.useRef(new Animated.Value(0)).current;
  
  React.useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, []);
  
  return (
    <Animated.View style={[styles.comingSoonContainer, { 
      marginTop: isDesktop ? 60 : 40, 
      paddingHorizontal: isDesktop ? 40 : Math.max(width * 0.04, 16),
      opacity: fadeAnim,
    }]}>
      <View style={[styles.comingSoonCard, {
        padding: isDesktop ? 40 : 32,
        borderRadius: isDesktop ? 28 : 20,
        maxWidth: isDesktop ? 500 : 400,
        borderWidth: 2.5,
        borderColor: COLORS.border,
      }]}>
        <Text style={[styles.comingSoonEmoji, { 
          fontSize: isDesktop ? 80 : 64,
          marginBottom: isDesktop ? 20 : 16,
        }]}>
          🌬️
        </Text>
        <Text style={[styles.comingSoonTitle, { 
          fontSize: isDesktop ? (isLargeDesktop ? 32 : 28) : 24,
          color: COLORS.userText,
        }]}>
          Coming Soon
        </Text>
        <Text style={[styles.comingSoonDescription, { 
          fontSize: isDesktop ? 18 : 16, 
          marginTop: isDesktop ? 16 : 12,
          lineHeight: isDesktop ? 28 : 24,
          color: '#4B306F',
        }]}>
          We're working on bringing you amazing breathing exercises to help you relax and find your calm.
        </Text>
        <Text style={[styles.comingSoonSubtext, { 
          fontSize: isDesktop ? 16 : 14, 
          marginTop: isDesktop ? 12 : 8,
          color: COLORS.aiText,
        }]}>
          Stay tuned for updates!
        </Text>
      </View>
    </Animated.View>
  );
}

export default function BreathingExplore() {
  const { width } = useResponsiveDimensions();
  const isDesktop = width >= 768;
  const isLargeDesktop = width >= 1200;
  
  return (
    <ProtectedRoute>
      <LinearGradient colors={COLORS.gradient as [string, string]} style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <StatusBar barStyle="dark-content" />
          
          {/* Desktop Container */}
          <View style={{ 
            flex: 1, 
            width: '100%', 
            maxWidth: isDesktop ? (isLargeDesktop ? 800 : 700) : '100%',
            alignSelf: 'center',
          }}>
            <Header />
            <ScrollView 
              style={styles.scrollView}
              contentContainerStyle={[styles.scrollContent, { 
                paddingBottom: isDesktop ? 40 : 20,
              }]}
              showsVerticalScrollIndicator={false}
            >
              <ComingSoonContent />
            </ScrollView>
          </View>
        </SafeAreaView>
      </LinearGradient>
    </ProtectedRoute>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  headerContainer: {
    paddingTop: 12,
    paddingBottom: 8,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  backButton: {
    padding: 8,
  },
  title: {
    fontWeight: '900',
    color: COLORS.userText,
    letterSpacing: 0.3,
    textShadowColor: '#e2d1ff',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 3,
  },
  placeholder: {
    // Width set dynamically
  },
  comingSoonContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  comingSoonCard: {
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 20,
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2.5,
    borderColor: COLORS.border,
    shadowColor: COLORS.send,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.22,
    shadowRadius: 16,
    elevation: 12,
    width: '100%',
    maxWidth: 400,
  },
  comingSoonEmoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  comingSoonTitle: {
    fontWeight: '900',
    color: COLORS.userText,
    textAlign: 'center',
    letterSpacing: 0.3,
  },
  comingSoonDescription: {
    color: '#4B306F',
    textAlign: 'center',
    lineHeight: 24,
    opacity: 0.9,
  },
  comingSoonSubtext: {
    color: COLORS.aiText,
    textAlign: 'center',
    opacity: 0.8,
    fontWeight: '600',
  },
});

