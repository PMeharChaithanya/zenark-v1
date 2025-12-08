import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, StatusBar, Platform, TextInput, KeyboardAvoidingView, ScrollView, Animated, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import ProtectedRoute from '../components/ProtectedRoute';
import { useMoodSession } from '../contexts/MoodSessionContext';
import { useResponsiveLayout } from '../hooks/useResponsiveDimensions';
import { isMobileScreen, fontSizes, spacing, getResponsivePadding } from '../Styles/ResponsiveStyles';

const MoodInput = () => {
  const router = useRouter();
  const { text, setText } = useMoodSession();
  const ctaScale = useRef(new Animated.Value(1)).current;
  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    const t = setTimeout(() => inputRef.current?.focus(), 250);
    return () => clearTimeout(t);
  }, []);

  const onContinue = () => {
    // Navigate to success page
    router.replace('/ZenSuccess' as any);
  };

  return (
    <ProtectedRoute>
      <LinearGradient colors={["#E0D2FF", "#FFF8E1"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.container}>
        <StatusBar barStyle={Platform.OS === 'ios' ? 'dark-content' : 'default'} />
        <SafeAreaView style={styles.safeArea}>
          <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
              <View style={styles.header}> 
                {/* Friendly mascot badge for kids */}
                <View style={styles.mascotWrap}>
                  <Text style={styles.mascotEmoji}>🧸</Text>
                </View>
                <Text style={styles.kicker}>Tell us how you feel 😊</Text>
                <Text style={styles.title}>How's your mood?</Text>
                <Text style={styles.prompt}>Describe your feelings in a few words here 👇</Text>
              </View>

              {/* Decorative calming emojis */}
              <View pointerEvents="none" style={styles.decorWrap}>
                <Text style={[styles.decor, { top: -6, left: 10, transform: [{ rotate: '-8deg' }] }]}>✨</Text>
                <Text style={[styles.decor, { top: 12, right: 24, transform: [{ rotate: '10deg' }] }]}>🌿</Text>
                <Text style={[styles.decor, { top: 50, left: 36, transform: [{ rotate: '6deg' }] }]}>💫</Text>
              </View>

              {/* Focus panel around input */}
              <View style={styles.focusPanel}>
                <TextInput
                  ref={inputRef}
                  style={styles.input}
                  multiline
                  numberOfLines={6}
                  placeholder="Type a few words about how you're feeling… (e.g., Happy, tired, excited)"
                  placeholderTextColor="#7A7A7A"
                  value={text}
                  onChangeText={setText}
                  autoFocus
                  textAlignVertical="top"
                  returnKeyType="done"
                  blurOnSubmit
                  onSubmitEditing={onContinue}
                />
              </View>

              {/* Kid-friendly quick feelings chips */}
              <View style={styles.chipsWrap}>
                {['Happy', 'Sad', 'Excited', 'Tired', 'Angry', 'Calm'].map((word) => (
                  <TouchableOpacity
                    key={word}
                    style={styles.chip}
                    activeOpacity={0.9}
                    onPress={() => {
                      const toAdd = word.toLowerCase();
                      const hasWord = (text || '').toLowerCase().includes(toAdd);
                      setText(hasWord ? text : (text ? text + ' ' + word : word));
                    }}
                  >
                    <Text style={styles.chipText}>{word}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Emoji choices for kids */}
              <View style={styles.emojiRow}>
                {[
                  { e: '😀', w: 'Happy' },
                  { e: '😕', w: 'Confused' },
                  { e: '😢', w: 'Sad' },
                  { e: '😠', w: 'Angry' },
                  { e: '😴', w: 'Tired' },
                  { e: '😇', w: 'Calm' },
                ].map(({ e, w }) => (
                  <TouchableOpacity
                    key={e}
                    style={styles.emojiBtn}
                    activeOpacity={0.9}
                    onPress={() => {
                      const toAdd = w.toLowerCase();
                      const hasWord = (text || '').toLowerCase().includes(toAdd);
                      setText(hasWord ? text : (text ? text + ' ' + w : w));
                    }}
                  >
                    <Text style={styles.emojiText}>{e}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.actions}>
                <TouchableOpacity style={styles.secondaryBtn} onPress={() => router.back()} activeOpacity={0.85}>
                  <Text style={styles.secondaryText}>Back</Text>
                </TouchableOpacity>

                <Animated.View style={{ transform: [{ scale: ctaScale }] }}>
                  <TouchableOpacity
                    activeOpacity={0.92}
                    onPressIn={() => Animated.spring(ctaScale, { toValue: 0.98, useNativeDriver: true }).start()}
                    onPressOut={() => Animated.spring(ctaScale, { toValue: 1, friction: 4, useNativeDriver: true }).start()}
                    onPress={onContinue}
                  >
                    <LinearGradient colors={["#FDE68A", "#FCA5A5"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.primaryBtn}>
                      <Text style={styles.primaryText}>Continue</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </Animated.View>
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </LinearGradient>
    </ProtectedRoute>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  scroll: { flexGrow: 1, paddingHorizontal: 20, paddingBottom: 28, justifyContent: 'center', alignItems: 'center' },
  header: { paddingTop: 28, paddingBottom: 12, alignItems: 'center', width: '100%', maxWidth: 520 },
  kicker: { fontSize: 12, fontWeight: '700', color: '#333', opacity: 0.5, marginBottom: 6 },
  title: { fontSize: 30, fontWeight: '900', color: '#1F2937', letterSpacing: -0.3 },
  subtitle: { fontSize: 15, color: '#333', opacity: 0.7, marginTop: 6 },
  prompt: { fontSize: 16, color: '#1F2937', opacity: 0.9, marginTop: 12 },
  mascotWrap: { width: 84, height: 84, borderRadius: 42, backgroundColor: 'rgba(255,255,255,0.85)', alignItems: 'center', justifyContent: 'center', marginBottom: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.1, shadowRadius: 12, elevation: 6, borderWidth: 1, borderColor: 'rgba(0,0,0,0.06)' },
  mascotEmoji: { fontSize: 42 },
  decorWrap: { position: 'relative', width: '100%', height: 0 },
  decor: { position: 'absolute', fontSize: 16, opacity: 0.25 },

  focusPanel: { marginTop: 16, padding: 12, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.65)', shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.08, shadowRadius: 16, elevation: 4, borderWidth: 1, borderColor: 'rgba(0,0,0,0.06)', width: '100%', maxWidth: 520 },
  input: { backgroundColor: 'rgba(255,255,255,0.98)', borderRadius: 18, padding: 18, minHeight: 160, fontSize: 16, color: '#111', width: '100%' },

  chipsWrap: { width: '100%', maxWidth: 520, flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 14, justifyContent: 'center' },
  chip: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999, backgroundColor: 'rgba(124,58,237,0.08)', borderWidth: 1, borderColor: 'rgba(124,58,237,0.18)' },
  chipText: { fontSize: 14, fontWeight: '700', color: '#5B21B6' },

  emojiRow: { width: '100%', maxWidth: 520, flexDirection: 'row', justifyContent: 'center', gap: 12, marginTop: 10, flexWrap: 'wrap' },
  emojiBtn: { width: 56, height: 56, borderRadius: 28, backgroundColor: 'rgba(255,255,255,0.9)', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 8, elevation: 4, borderWidth: 1, borderColor: 'rgba(0,0,0,0.06)' },
  emojiText: { fontSize: 26 },

  actions: { marginTop: 22, width: '100%', maxWidth: 520, alignItems: 'center', justifyContent: 'center', gap: 14 },
  secondaryBtn: { paddingVertical: 10, paddingHorizontal: 18, borderRadius: 999, backgroundColor: 'rgba(0,0,0,0.06)', alignSelf: 'center' },
  secondaryText: { fontSize: 14, fontWeight: '700', color: '#111' },
  primaryBtn: { paddingVertical: 16, paddingHorizontal: 24, borderRadius: 999, shadowColor: '#000', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.12, shadowRadius: 10, elevation: 6, alignSelf: 'center', width: '100%' },
  primaryText: { fontSize: 16, fontWeight: '900', color: '#111', textAlign: 'center' },
});

export default MoodInput;
