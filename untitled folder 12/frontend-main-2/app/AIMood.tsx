import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, StatusBar, Platform, Animated, LayoutChangeEvent } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import ProtectedRoute from '../components/ProtectedRoute';
import { Colors } from '../Styles/GlobalColors';
import Slider from '@react-native-community/slider';
import { useMoodSession } from '../contexts/MoodSessionContext';
import { useResponsiveLayout } from '../hooks/useResponsiveDimensions';
import { isMobileScreen, fontSizes, spacing, getResponsivePadding } from '../Styles/ResponsiveStyles';

const AIMood = () => {
  const router = useRouter();
  const { rating, setRating } = useMoodSession();
  const emojiScale = useRef(new Animated.Value(1)).current;
  const progress = useRef(new Animated.Value(0.5)).current; // 0..1 for slider fill
  const ctaScale = useRef(new Animated.Value(1)).current;
  const [sliderWidth, setSliderWidth] = useState(0);
  const moodValueRef = useRef(50); // raw 0-100 value without causing re-render
  const [bucket, setBucket] = useState<'low' | 'neutral' | 'okay' | 'high'>('neutral');
  // Thumb vertical alignment vs custom track height
  const thumbSize = Platform.OS === 'ios' ? 28 : 24;
  const trackHeight = 14;
  const thumbOffset = useMemo(() => (thumbSize - trackHeight) / 2, [thumbSize]);

  const moodInfo = useMemo(() => {
    // Map bucket to visuals; minimal re-render frequency
    if (bucket === 'low') return { emoji: '😢', label: 'Low', desc: 'Feeling low, need calm vibes', glow: '#7FB3FF', colors: ['#A1C4FD', '#C2E9FB'] as const };
    if (bucket === 'neutral') return { emoji: '😐', label: 'Neutral', desc: 'Balanced, steady mood', glow: '#7AE582', colors: ['#C9D6FF', '#E2E2E2'] as const };
    if (bucket === 'okay') return { emoji: '🙂', label: 'Okay', desc: 'Balanced, steady mood', glow: '#7AE582', colors: ['#D4FC79', '#96E6A1'] as const };
    return { emoji: '😄', label: 'High', desc: 'Energised & happy', glow: '#FFD166', colors: ['#FBC2EB', '#A6C1EE'] as const };
  }, [bucket]);

  // Initialize from stored rating if present
  useEffect(() => {
    if (typeof rating === 'number' && !isNaN(rating)) {
      moodValueRef.current = rating;
      progress.setValue(rating / 100);
      const initialBucket = rating < 25 ? 'low' : rating < 50 ? 'neutral' : rating < 75 ? 'okay' : 'high';
      setBucket(initialBucket);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    // Pulse the emoji smoothly on bucket change only (reduces re-renders)
    Animated.sequence([
      Animated.timing(emojiScale, { toValue: 1.08, duration: 120, useNativeDriver: true }),
      Animated.spring(emojiScale, { toValue: 1, friction: 4, useNativeDriver: true }),
    ]).start();
  }, [bucket]);

  const onContinue = () => {
    setRating(moodValueRef.current);
    router.replace('/MoodInput' as any);
  };

  return (
    <ProtectedRoute>
      <LinearGradient colors={["#E0D2FF", "#FFF8E1"]} style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <StatusBar barStyle={Platform.OS === 'ios' ? 'dark-content' : 'default'} />

          <View style={styles.header}>
            <Text style={styles.kicker}>AI‑Personalised Zen</Text>
            <Text style={styles.title}>What’s your mode?</Text>
            <Text style={styles.subtitle}>Slide to match how you feel right now</Text>
          </View>

          <View style={styles.body}>
            {/* Focus panel */}
            <View style={styles.focusPanel}>
              {/* Emoji Display with soft glow */}
              <View style={[styles.emojiGlow, { shadowColor: moodInfo.glow, backgroundColor: moodInfo.glow + '33' }]} />
              <Animated.View style={[styles.emojiWrap, { transform: [{ scale: emojiScale }] }] }>
                <Text style={styles.emoji}>{moodInfo.emoji}</Text>
              </Animated.View>

              {/* Mood label pill */}
              <LinearGradient colors={moodInfo.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.pill}>
                <Text style={styles.pillText}>{moodInfo.label}</Text>
              </LinearGradient>

              {/* Mood description */}
              <Text style={styles.desc}>{moodInfo.desc}</Text>

              {/* Premium Slider */}
              <View style={styles.sliderContainer}>
                <View style={styles.sliderLabels}>
                  <Text style={styles.sliderLabel}>Low</Text>
                  <Text style={styles.sliderLabel}>Neutral</Text>
                  <Text style={styles.sliderLabel}>High</Text>
                </View>

                {/* Custom gradient track with dynamic fill */}
                <View style={styles.trackWrap} onLayout={(e: LayoutChangeEvent) => setSliderWidth(e.nativeEvent.layout.width)}>
                  <View style={styles.trackBase} />
                  <Animated.View style={[styles.trackFill, { width: Animated.multiply(progress, sliderWidth) }] }>
                    <LinearGradient
                      colors={['#7FB3FF', '#7AE582', '#FFD166']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={StyleSheet.absoluteFillObject as any}
                    />
                  </Animated.View>
                  {/* Overlay Slider so thumb centers on track */}
                  <Slider
                    style={[styles.slider, { top: -thumbOffset, position: 'absolute', left: 0, right: 0 }]}
                    minimumValue={0}
                    maximumValue={100}
                    step={1}
                    value={moodValueRef.current}
                    onValueChange={(v: number) => {
                      // No re-render for visuals
                      moodValueRef.current = v;
                      progress.setValue(v / 100);
                      // Determine bucket without updating excessively
                      const newBucket = v < 25 ? 'low' : v < 50 ? 'neutral' : v < 75 ? 'okay' : 'high';
                      setBucket(prev => (prev === newBucket ? prev : newBucket));
                    }}
                    onSlidingComplete={(v: number) => {
                      // finalize value if needed later
                      moodValueRef.current = v;
                    }}
                    minimumTrackTintColor={'transparent'}
                    maximumTrackTintColor={'transparent'}
                    thumbTintColor={'#FFFFFF'}
                  />
                </View>
              </View>
            </View>

            <Animated.View style={{ transform: [{ scale: ctaScale }] }}>
              <TouchableOpacity
                onPressIn={() => Animated.spring(ctaScale, { toValue: 0.98, useNativeDriver: true }).start()}
                onPressOut={() => Animated.spring(ctaScale, { toValue: 1, friction: 4, useNativeDriver: true }).start()}
                onPress={onContinue}
                activeOpacity={0.92}
              >
                <LinearGradient colors={['#FDE68A', '#FCA5A5']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.primaryBtn}>
                  <Text style={styles.primaryText}>Continue</Text>
                </LinearGradient>
              </TouchableOpacity>
            </Animated.View>

            <TouchableOpacity style={styles.secondaryBtn} onPress={() => router.replace('/ZenStart' as any)} activeOpacity={0.85}>
              <Text style={styles.secondaryText}>Back</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </LinearGradient>
    </ProtectedRoute>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  header: { paddingTop: 14, paddingBottom: 10, alignItems: 'center' },
  kicker: { fontSize: 12, fontWeight: '700', color: '#4B5563', opacity: 0.7, marginBottom: 6 },
  title: { fontSize: 26, fontWeight: '800', color: Colors.primaryDotColor },
  subtitle: { fontSize: 14, color: '#333', opacity: 0.7, marginTop: 6, textAlign: 'center', paddingHorizontal: 16 },

  body: { flex: 1, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center', gap: 16 },
  focusPanel: { width: '100%', alignItems: 'center', paddingVertical: 18, paddingHorizontal: 14, backgroundColor: 'rgba(255,255,255,0.6)', borderRadius: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.08, shadowRadius: 12, elevation: 4 },
  emojiGlow: { position: 'absolute', width: 160, height: 160, borderRadius: 80, top: 12, opacity: 0.35, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.9, shadowRadius: 28 },
  emojiWrap: { width: 110, height: 110, borderRadius: 55, backgroundColor: 'rgba(255,255,255,0.95)', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.12, shadowRadius: 10, elevation: 6 },
  emoji: { fontSize: 56 },
  pill: { marginTop: 10, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 8, elevation: 4 },
  pillText: { fontSize: 13, fontWeight: '800', color: '#1F2937' },
  desc: { marginTop: 8, fontSize: 13, color: '#1F2937', opacity: 0.8, textAlign: 'center' },

  sliderContainer: { width: '100%', marginTop: 14 },
  trackWrap: { width: '100%', height: 14, borderRadius: 999, overflow: 'visible', position: 'relative', marginTop: 10, marginBottom: 18, paddingVertical: 16 },
  trackBase: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.12)', borderRadius: 999 },
  trackFill: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: 999, overflow: 'hidden' },
  slider: { position: 'absolute', left: 0, right: 0, height: 46 },
  sliderLabels: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8, paddingHorizontal: 4 },
  sliderLabel: { fontSize: 12, color: '#444', opacity: 0.7 },

  primaryBtn: { marginTop: 10, backgroundColor: Colors.primaryDotColor, paddingHorizontal: 24, paddingVertical: 14, borderRadius: 14, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.15, shadowRadius: 8, elevation: 5 },
  primaryText: { color: '#fff', fontWeight: '800', fontSize: 16 },
  secondaryBtn: { marginTop: 10, paddingHorizontal: 16, paddingVertical: 10 },
  secondaryText: { color: '#333', fontWeight: '600' },
});

export default AIMood;
