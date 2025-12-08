import React, { useMemo, useRef, useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, StatusBar, SafeAreaView, Dimensions, ScrollView, Animated, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import ProtectedRoute from '../components/ProtectedRoute';
import { Colors } from '../Styles/GlobalColors';
import { useResponsiveLayout } from '../hooks/useResponsiveDimensions';
import { isMobileScreen, fontSizes, spacing, getResponsivePadding } from '../Styles/ResponsiveStyles';

const COLORS = {
  gradient: ['#E0D2FF', '#FFF8E1'],
  userText: '#B67BD7',
  aiText: '#995AE0',
  send: '#B67BD7',
  border: '#E0D2FF',
};

const ZenMode = () => {
  const router = useRouter();
  const { width: SCREEN_WIDTH } = Dimensions.get('window');
  const isSmall = SCREEN_WIDTH < 360;
  const isDesktop = SCREEN_WIDTH >= 768;
  const isLargeDesktop = SCREEN_WIDTH >= 1200;
  
  const [dimensions, setDimensions] = useState(Dimensions.get('window'));
  
  useEffect(() => {
    const subscription = Dimensions.addEventListener('change', ({ window }) => {
      setDimensions(window);
    });
    return () => subscription?.remove();
  }, []);

  const tiles = useMemo(
    () => [
      { key: 'meditation', label: 'Meditation', icon: '🧘' },
      { key: 'breathing', label: 'Breathing Exercise', icon: '🌬️' },
      { key: 'music', label: 'Music', icon: '🎵' },
    ],
    []
  );

  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, []);

  return (
    <ProtectedRoute>
      <LinearGradient colors={COLORS.gradient as [string, string]} style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <StatusBar barStyle={Platform.OS === 'ios' ? 'dark-content' : 'default'} />

          {/* Desktop Container */}
          <ScrollView 
            style={{ flex: 1 }}
            contentContainerStyle={{
              flexGrow: 1,
              width: '100%',
              maxWidth: isDesktop ? (isLargeDesktop ? 800 : 700) : '100%',
              alignSelf: 'center',
              paddingHorizontal: isDesktop ? 60 : 16,
              paddingTop: isDesktop ? 30 : 20,
              paddingBottom: isDesktop ? 40 : 24,
            }}
            showsVerticalScrollIndicator={false}
          >
              <Animated.View style={{ flex: 1, opacity: fadeAnim, justifyContent: 'space-between' }}>
                {/* Header */}
                <View style={[styles.header, {
                  paddingTop: isDesktop ? 10 : 6,
                  paddingBottom: isDesktop ? 24 : 16,
                }]}> 
                  <Text style={[styles.title, {
                    fontSize: isDesktop ? (isLargeDesktop ? 36 : 32) : (isSmall ? 22 : 24),
                  }]}>
                    Zen Mode
                  </Text>
                  <Text style={[styles.subtitle, {
                    fontSize: isDesktop ? 17 : (isSmall ? 13 : 14),
                    marginTop: isDesktop ? 8 : 2,
                  }]}>
                    Choose a practice to begin
                  </Text>
                </View>

                {/* Tiles */}
                <View style={[styles.grid, {
                  flex: 1,
                  paddingTop: isDesktop ? 20 : 8,
                  paddingBottom: isDesktop ? 20 : 12,
                  gap: isDesktop ? 20 : 12,
                  justifyContent: 'center',
                }]}>
                  {tiles.map((t) => {
                    const scale = useRef(new Animated.Value(1)).current;
                    const onPressIn = () => Animated.spring(scale, { toValue: 0.95, useNativeDriver: true, friction: 8 }).start();
                    const onPressOut = () => Animated.spring(scale, { toValue: 1, friction: 8, useNativeDriver: true }).start();
                    return (
                      <Animated.View 
                        key={t.key} 
                        style={[styles.tileWrap, { 
                          transform: [{ scale }],
                          width: isDesktop ? '31%' : '48%',
                          marginBottom: isDesktop ? 20 : 12,
                        }]}> 
                        <TouchableOpacity
                          activeOpacity={0.9}
                          onPressIn={onPressIn}
                          onPressOut={onPressOut}
                          onPress={() => {
                            if (t.key === 'meditation') {
                              router.push('/MeditationExplore' as any);
                            } else if (t.key === 'breathing') {
                              router.push('/BreathingExplore' as any);
                            } else if (t.key === 'music') {
                              router.push('/MusicExplore' as any);
                            }
                          }}
                        >
                          <View style={[styles.tile, {
                            padding: isDesktop ? 24 : 16,
                            borderRadius: isDesktop ? 24 : 18,
                          }]}>
                            <View style={[styles.tileIconWrap, {
                              width: isDesktop ? 70 : 56,
                              height: isDesktop ? 70 : 56,
                              borderRadius: isDesktop ? 35 : 28,
                              marginBottom: isDesktop ? 14 : 10,
                              borderWidth: 3,
                              borderColor: COLORS.border,
                            }]}>
                              <Text style={[styles.tileIcon, {
                                fontSize: isDesktop ? 36 : 28,
                              }]}>
                                {t.icon}
                              </Text>
                            </View>
                            <Text style={[styles.tileLabel, {
                              fontSize: isDesktop ? 18 : 16,
                            }]}>
                              {t.label}
                            </Text>
                          </View>
                        </TouchableOpacity>
                      </Animated.View>
                    );
                  })}
                </View>

                {/* Back to Dashboard */}
                <View style={{ alignItems: 'center', paddingTop: isDesktop ? 20 : 14 }}>
                  <TouchableOpacity 
                    style={[styles.backButton, {
                      height: isDesktop ? 52 : (isSmall ? 42 : 48),
                      paddingVertical: isDesktop ? 16 : 12,
                      paddingHorizontal: isDesktop ? 32 : 20,
                    }]} 
                    onPress={() => router.replace('/Dashboard')} 
                    activeOpacity={0.88}
                  >
                    <Text style={[styles.backText, {
                      fontSize: isDesktop ? 17 : 16,
                    }]}>
                      Back to Dashboard
                    </Text>
                  </TouchableOpacity>
                </View>
              </Animated.View>
          </ScrollView>
        </SafeAreaView>
      </LinearGradient>
    </ProtectedRoute>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  header: { paddingTop: 6, paddingBottom: 16, alignItems: 'center' },
  title: { 
    fontSize: 24, 
    fontWeight: '900', 
    color: COLORS.userText, 
    letterSpacing: 0.3,
    textShadowColor: '#e2d1ff',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 3,
  },
  subtitle: { 
    fontSize: 14, 
    color: '#7047AA', 
    opacity: 0.9, 
    marginTop: 2,
    fontWeight: '500',
  },
  grid: { 
    flexDirection: 'row', 
    flexWrap: 'wrap', 
    justifyContent: 'space-between', 
    paddingTop: 8,
  },
  tileWrap: { 
    width: '48%', 
    marginBottom: 12,
  },
  tile: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 18,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderWidth: 2.5,
    borderColor: COLORS.border,
    shadowColor: COLORS.send,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.22,
    shadowRadius: 16,
    elevation: 12,
  },
  tileIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderWidth: 3,
    borderColor: COLORS.border,
    shadowColor: COLORS.send,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
    marginBottom: 10,
  },
  tileIcon: { fontSize: 28 },
  tileLabel: { 
    fontSize: 16, 
    fontWeight: '700', 
    color: COLORS.userText, 
    textAlign: 'center',
    letterSpacing: 0.2,
  },
  backButton: {
    backgroundColor: COLORS.send,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 18,
    borderWidth: 3,
    borderColor: '#9E6BC8',
    shadowColor: COLORS.send,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 14,
    elevation: 12,
  },
  backText: { 
    color: '#fff', 
    fontWeight: '800',
    letterSpacing: 0.3,
  },
});

export default ZenMode;
