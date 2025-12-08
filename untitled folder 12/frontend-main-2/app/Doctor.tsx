import React, { useRef, useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, StatusBar, Platform, Animated, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons, Ionicons, FontAwesome5 } from '@expo/vector-icons';
import ProtectedRoute from '../components/ProtectedRoute';
import { useRouter } from 'expo-router';
import { useResponsiveLayout } from '../hooks/useResponsiveDimensions';
import { isMobileScreen, fontSizes, spacing, getResponsivePadding } from '../Styles/ResponsiveStyles';

const COLORS = {
  gradient: ['#E9D7FF', '#FBEDEA'],
  bg: '#F9F7FF',
  aiText: '#995AE0',
  userText: '#6B4C8C',
  send: '#B57BFF',
  border: '#E0D2FF',
  primary: '#A46CFF',
};

const Doctor = () => {
  const router = useRouter();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Responsive design for desktop/laptop
  const [dimensions, setDimensions] = useState(Dimensions.get('window'));
  const isDesktop = dimensions.width >= 768;
  const isLargeDesktop = dimensions.width >= 1200;

  useEffect(() => {
    const subscription = Dimensions.addEventListener('change', ({ window }) => {
      setDimensions(window);
    });
    return () => subscription?.remove();
  }, []);

  useEffect(() => {
    // Entrance animations
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }),
    ]).start();

    // Pulse animation for the coming soon card
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.05,
          duration: 2000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  return (
    <ProtectedRoute>
      <LinearGradient colors={COLORS.gradient as [string, string]} style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <StatusBar barStyle="dark-content" />

          {/* Desktop Container - Centers content on large screens */}
          <View style={{
            flex: 1,
            width: '100%',
            maxWidth: isDesktop ? (isLargeDesktop ? 800 : 700) : '100%',
            alignSelf: 'center',
            paddingHorizontal: isDesktop ? 40 : 20,
          }}>
            {/* Header Section */}
            <Animated.View
              style={[
                styles.header,
                {
                  opacity: fadeAnim,
                  transform: [{ translateY: slideAnim }],
                },
              ]}
            >
              <Animated.View style={[styles.headerIcon, { transform: [{ scale: pulseAnim }] }]}>
                <FontAwesome5 name="stethoscope" size={isDesktop ? 40 : 32} color="#A46CFF" />
              </Animated.View>
              <Text style={[styles.title, {
                fontSize: isDesktop ? (isLargeDesktop ? 38 : 36) : 32,
                marginBottom: isDesktop ? 10 : 8,
              }]}>
                Doctor
              </Text>
              <Text style={[styles.subtitle, {
                fontSize: isDesktop ? 19 : 16,
              }]}>
                Find and connect with a psychiatrist
              </Text>
            </Animated.View>

            {/* Main Content */}
            <Animated.View
              style={[
                styles.content,
                {
                  opacity: fadeAnim,
                  transform: [{ translateY: slideAnim }],
                },
              ]}
            >
              {/* Coming Soon Card */}
              <Animated.View
                style={[
                  styles.card,
                  {
                    transform: [{ scale: pulseAnim }],
                    maxWidth: isDesktop ? 500 : 400,
                  },
                ]}
              >
                <View style={[styles.cardGradient, {
                  padding: isDesktop ? 32 : 24,
                }]}>
                  <View style={[styles.cardIcon, {
                    width: isDesktop ? 70 : 60,
                    height: isDesktop ? 70 : 60,
                    borderRadius: isDesktop ? 35 : 30,
                    marginBottom: isDesktop ? 20 : 16,
                  }]}>
                    <Ionicons name="rocket" size={isDesktop ? 32 : 28} color="#A46CFF" />
                  </View>
                  <Text style={[styles.cardTitle, {
                    fontSize: isDesktop ? 28 : 24,
                    marginBottom: isDesktop ? 16 : 12,
                  }]}>
                    COMING SOON
                  </Text>
                  <Text style={[styles.cardText, {
                    fontSize: isDesktop ? 18 : 16,
                    lineHeight: isDesktop ? 28 : 24,
                    marginBottom: isDesktop ? 24 : 20,
                    paddingHorizontal: 20,
                  }]}>
                    We are preparing a curated list of licensed professionals and appointment booking. Stay tuned!
                  </Text>

                  {/* Feature Preview */}

                </View>
              </Animated.View>


            </Animated.View>

            {/* Action Buttons */}
            <Animated.View
              style={[
                styles.actions,
                {
                  opacity: fadeAnim,
                  transform: [{ translateY: slideAnim }],
                  paddingBottom: isDesktop ? 30 : 20,
                  gap: isDesktop ? 20 : 16,
                },
              ]}
            >
              <TouchableOpacity
                style={[styles.backButton, {
                  paddingVertical: isDesktop ? 18 : 16,
                  paddingHorizontal: isDesktop ? 28 : 24,
                }]}
                onPress={() => router.replace('/Dashboard' as any)}
                activeOpacity={0.9}
              >
                <Text style={[styles.backText, {
                  fontSize: isDesktop ? 17 : 16,
                }]}>
                  Back to Dashboard
                </Text>
              </TouchableOpacity>



              <TouchableOpacity
                style={[styles.notifyButton, {
                  paddingVertical: isDesktop ? 14 : 12,
                  paddingHorizontal: isDesktop ? 28 : 24,
                }]}
                onPress={() => {
                  // Future: Add notification signup
                  console.log('Notify me pressed');
                }}
                activeOpacity={0.9}
              >
                <Text style={[styles.notifyText, {
                  fontSize: isDesktop ? 15 : 14,
                }]}>
                  Notify Me When Ready
                </Text>
              </TouchableOpacity>
            </Animated.View>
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
    paddingHorizontal: 20,
    justifyContent: 'space-between',
  },
  header: {
    alignItems: 'center',
    paddingTop: 40,
    paddingBottom: 20,
  },
  headerIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderWidth: 3,
    borderColor: COLORS.border,
    shadowColor: COLORS.send,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
  },
  title: {
    fontSize: 32,
    fontWeight: '900',
    color: COLORS.userText,
    letterSpacing: 0.3,
    marginBottom: 8,
    textShadowColor: '#e2d1ff',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 3,
  },
  subtitle: {
    fontSize: 16,
    color: '#7047AA',
    textAlign: 'center',
    fontWeight: '500',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    marginTop: -20,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.08,
    shadowRadius: 24,
    elevation: 18,
  },
  cardGradient: {
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderWidth: 2.5,
    borderColor: COLORS.border,
  },
  cardIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(164, 108, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderWidth: 2,
    borderColor: COLORS.border,
  },
  cardTitle: {
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 12,
    color: COLORS.userText,
    textAlign: 'center',
    letterSpacing: 0.3,
  },
  cardText: {
    fontSize: 16,
    color: '#4B306F',
    textAlign: 'center',
    lineHeight: 1.4,
    marginBottom: 20,
    fontWeight: '400',
  },
  featuresList: {
    width: '100%',
    gap: 12,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bg,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  featureText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.aiText,
    flex: 1,
  },
  decorativeElements: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    pointerEvents: 'none',
  },
  decorativeEmoji: {
    position: 'absolute',
    fontSize: 24,
    opacity: 0.2,
  },
  actions: {
    paddingBottom: 20,
    gap: 16,
  },
  backButton: {
    borderRadius: 18,
    backgroundColor: COLORS.send,
    paddingVertical: 16,
    paddingHorizontal: 24,
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#9E6BC8',
    shadowColor: COLORS.send,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 14,
    elevation: 12,
  },
  backText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 16,
    letterSpacing: 0.3,
  },
  notifyButton: {
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 16,
    backgroundColor: 'transparent',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  notifyText: {
    color: COLORS.primary,
    fontWeight: '700',
    fontSize: 14,
    letterSpacing: 0.2,
  },
});

export default Doctor;
