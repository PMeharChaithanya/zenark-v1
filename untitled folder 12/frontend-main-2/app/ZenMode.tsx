import React, { useMemo, useRef, useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, StatusBar, SafeAreaView, Dimensions, ScrollView, Animated, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { Colors } from '../Styles/GlobalColors';
import { useResponsiveLayout } from '../hooks/useResponsiveDimensions';

const COLORS = {
  gradient: ['#FCE7F3', '#F3E8FF'], // Soft Pink -> Lavender
  primary: '#8B5CF6',
  text: '#1F2937',
  textLight: '#6B7280',
};

const ZenMode = () => {
  const router = useRouter();
  const { width: SCREEN_WIDTH } = Dimensions.get('window');
  const isDesktop = SCREEN_WIDTH >= 768;

  const fadeAnim = useRef(new Animated.Value(0)).current;

  // Data with specific Action Icons & Gradients
  const tiles = [
    {
      key: 'meditation', title: 'Meditation', desc: 'Guided sessions to cultivate mindfulness.',
      icon: 'self-improvement', color: '#A855F7', bg: '#F3E8FF', min: '15 Min', type: 'mat', action: 'arrow-forward',
      grad: ['#FFFFFF', '#FFFFFF', '#F3E8FF']
    },
    {
      key: 'breathing', title: 'Breathing', desc: 'Rhythmic breathing to reduce stress.',
      icon: 'air', color: '#3B82F6', bg: '#DBEAFE', min: '5 Min', type: 'mat', action: 'arrow-forward',
      grad: ['#FFFFFF', '#FFFFFF', '#DBEAFE']
    },
    {
      key: 'soundscapes', title: 'Soundscapes', desc: 'Immersive audio for deep focus.',
      icon: 'music-note', color: '#EC4899', bg: '#FCE7F3', min: 'Continuous', type: 'mat', action: 'play-arrow',
      grad: ['#FFFFFF', '#FFFFFF', '#FCE7F3']
    },
    {
      key: 'cbt', title: 'CBT Therapy', desc: 'Cognitive exercises to build resilience.',
      icon: 'psychology', color: '#14B8A6', bg: '#CCFBF1', min: 'Interactive', type: 'mat', action: 'arrow-forward',
      grad: ['#FFFFFF', '#FFFFFF', '#CCFBF1']
    },
  ];

  const journalTile = {
    key: 'journal', title: 'Journaling', desc: 'Reflect on your day and express gratitude.',
    icon: 'book', color: '#F59E0B', bg: '#FEF3C7', min: 'Daily Log', type: 'ion', action: 'add',
    grad: ['#FFFFFF', '#FFFFFF', '#FEF3C7']
  };

  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 800, useNativeDriver: true }).start();
  }, []);

  const renderCard = (t: any, fullWidth = false) => (
    <TouchableOpacity
      key={t.key}
      activeOpacity={0.7}
      style={[
        styles.cardContainer,
        { width: fullWidth ? '100%' : (isDesktop ? '22%' : '46%'), maxWidth: fullWidth ? 400 : undefined }
      ]}
      onPress={() => {
        console.log("Navigating to:", t.key);
        if (t.key === 'meditation') router.push('/MeditationExplore' as any);
        else if (t.key === 'breathing') router.push('/BreathingExplore' as any);
        else if (t.key === 'music' || t.key === 'soundscapes') router.push('/MusicExplore' as any);
        else if (t.key === 'journal') router.push('/Journaling' as any);
      }}
    >
      <LinearGradient
        colors={t.grad}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.cardGradient}
      >
        <View style={{ alignItems: 'flex-start', flex: 1 }}>
          <View style={[styles.iconBox, { backgroundColor: t.bg }]}>
            <MaterialIcons name={t.icon as any} size={24} color={t.color} />
          </View>
          <Text style={styles.cardTitle}>{t.title}</Text>
          <Text style={styles.cardDesc}>{t.desc}</Text>

          <View style={{ marginTop: 'auto', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', width: '100%', paddingTop: 24 }}>
            <View style={[styles.pill, { backgroundColor: t.bg }]}>
              <Text style={[styles.pillText, { color: t.color }]}>{t.min}</Text>
            </View>
            <View style={[styles.arrowBtn, t.action === 'play-arrow' && { backgroundColor: t.bg, borderWidth: 0, borderColor: t.bg }]}>
              <MaterialIcons name={t.action as any} size={t.action === 'add' ? 22 : 18} color={t.action === 'play-arrow' ? t.color : "#4B5563"} />
            </View>
          </View>
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );

  return (
    <View style={{ flex: 1 }}>
      <LinearGradient colors={COLORS.gradient as [string, string]} style={styles.gradientBg}>
        <SafeAreaView style={{ flex: 1 }}>
          <ScrollView
            contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 150, paddingTop: 40 }}
            showsVerticalScrollIndicator={false}
          >
            <Animated.View style={{ opacity: fadeAnim }}>

              {/* Brand Header Pill */}
              <View style={{ alignItems: 'center', marginBottom: 24 }}>
                <View style={{
                  flexDirection: 'row', alignItems: 'center', gap: 12,
                  backgroundColor: '#FFF', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 999,
                  shadowColor: '#8B5CF6', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 10, elevation: 4
                }}>
                  <Text style={{ fontSize: 13, fontWeight: '800', letterSpacing: 0.5, color: '#7C3AED', fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif' }}>ZENARK</Text>
                  <MaterialIcons name="eco" size={16} color="#22C55E" />
                  <View style={{ width: 1, height: 16, backgroundColor: '#E5E7EB' }} />
                  <Text style={{ fontSize: 13, fontWeight: '500', color: '#8B5CF6' }}>Meditation Space</Text>
                </View>
              </View>

              {/* Main Heading */}
              <View style={{ alignItems: 'center', marginBottom: 48 }}>
                <View style={{ backgroundColor: '#F3E8FF', paddingHorizontal: 16, paddingVertical: 6, borderRadius: 12, marginBottom: 20 }}>
                  <Text style={{ fontSize: 11, fontWeight: '800', color: '#9333EA', letterSpacing: 1 }}>FOCUS & RELAX</Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                  <Text style={{ fontSize: 36, fontWeight: '900', color: '#111827', letterSpacing: -0.5 }}>Find Your</Text>
                  <Text style={{
                    fontSize: 36, fontWeight: '900', color: '#C026D3',
                    textShadowColor: 'rgba(192, 38, 211, 0.2)', textShadowOffset: { width: 0, height: 4 }, textShadowRadius: 8
                  }}>Zen Mode</Text>
                </View>
                <Text style={styles.subtitle}>Disconnect from the noise. Select a mindfulness practice to center your thoughts and restore your energy.</Text>
              </View>

              {/* Grid */}
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 24, justifyContent: 'center', marginBottom: 24 }}>
                {tiles.map(t => renderCard(t))}
              </View>

              {/* Journaling - Centered Below */}
              <View style={{ alignItems: 'center', marginTop: 24, width: '100%' }}>
                {renderCard(journalTile, true)}
              </View>

            </Animated.View>
          </ScrollView>
        </SafeAreaView>
      </LinearGradient>
    </View>
  );
};

const styles = StyleSheet.create({
  gradientBg: { flex: 1 },
  mainTitle: { fontSize: 32, fontWeight: '800', color: '#111827', textAlign: 'center', marginBottom: 8 },
  subtitle: { fontSize: 14, color: '#6B7280', textAlign: 'center', maxWidth: 400, lineHeight: 22 },

  cardContainer: {
    borderRadius: 24,
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.08,
    shadowRadius: 24,
    elevation: 8,
    marginBottom: 0,
    backgroundColor: 'transparent',
  },
  cardGradient: {
    borderRadius: 24,
    padding: 24,
    minHeight: 260,
    flex: 1,
  },
  iconBox: { width: 48, height: 48, borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
  cardTitle: { fontSize: 18, fontWeight: '800', color: '#1F2937', marginBottom: 8 },
  cardDesc: { fontSize: 13, color: '#6B7280', lineHeight: 20 },
  pill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  pillText: { fontSize: 10, fontWeight: '700' },
  arrowBtn: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: '#F3F4F6', justifyContent: 'center', alignItems: 'center' },
});

export default ZenMode;
