import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, StatusBar, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import ProtectedRoute from '../components/ProtectedRoute';
import { Colors } from '../Styles/GlobalColors';

const ZenStart = () => {
  const router = useRouter();

  return (
    <ProtectedRoute>
      <LinearGradient colors={["#E0D2FF", "#FFF8E1"]} style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <StatusBar barStyle={Platform.OS === 'ios' ? 'dark-content' : 'default'} />
          {/* Calming decorative emojis */}
          <View style={styles.emojiRow}>
            <Text style={styles.emojiBubble}>🌤️</Text>
            <Text style={styles.emojiBubble}>🪷</Text>
            <Text style={styles.emojiBubble}>✨</Text>
          </View>

          <View style={styles.header}>
            <Text style={styles.title}>Choose Zen Mode</Text>
            <Text style={styles.subtitle}>Pick how you want to begin</Text>
          </View>

          <View style={styles.content}>
            {/* Normal Zen Mode */}
            <TouchableOpacity
              accessibilityLabel="Normal Zen Mode"
              activeOpacity={0.9}
              onPress={() => router.replace('/ZenMode' as any)}
              style={styles.cardWrap}
            >
              <LinearGradient colors={["#FFFFFF", "#F7F2FF"]} start={{x:0, y:0}} end={{x:1, y:1}} style={styles.card}>
                <Text style={styles.badge}>Classic</Text>
                <Text style={styles.cardEmoji}>🌿</Text>
                <Text style={styles.cardTitle}>Normal Zen Mode</Text>
                <Text style={styles.cardDesc}>Go straight to practices like Meditation, Music, and more.</Text>
              </LinearGradient>
            </TouchableOpacity>

            {/* AI-Personalised Zen Mode */}
            <TouchableOpacity
              accessibilityLabel="AI-Personalised Zen Mode"
              activeOpacity={0.9}
              onPress={() => router.replace('/AIMood' as any)}
              style={[styles.cardWrap, styles.specialWrapper]}
            >
              {/* Soft glow to highlight AI mode */}
              <View style={styles.specialGlow} />
              <LinearGradient colors={["#FFFFFF", "#E8FFF6"]} start={{x:0, y:0}} end={{x:1, y:1}} style={[styles.card, styles.specialCard]}>
                <Text style={styles.badge}>Smart</Text>
                <Text style={styles.cardEmoji}>🧠</Text>
                <Text style={styles.cardTitle}>AI‑Personalised Zen Mode</Text>
                <Text style={styles.cardDesc}>Let AI tailor practices to your current mood and needs.</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* Back to Dashboard */}
          <TouchableOpacity style={styles.backButton} onPress={() => router.replace('/Dashboard')} activeOpacity={0.88}>
            <Text style={styles.backText}>Back to Dashboard</Text>
          </TouchableOpacity>
        </SafeAreaView>
      </LinearGradient>
    </ProtectedRoute>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  emojiRow: { flexDirection: 'row', justifyContent: 'center', gap: 8, paddingTop: 6 },
  emojiBubble: { backgroundColor: 'rgba(255,255,255,0.9)', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 16, fontSize: 14, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 4, elevation: 2 },
  header: { paddingTop: 8, paddingBottom: 12, alignItems: 'center' },
  title: { fontSize: 26, fontWeight: '800', color: Colors.primaryDotColor, letterSpacing: 0.2, textAlign: 'center' },
  subtitle: { fontSize: 15, color: '#2b2b2b', opacity: 0.65, marginTop: 6, textAlign: 'center' },
  content: { paddingHorizontal: 16, gap: 16 },
  cardWrap: { width: '100%' },
  card: {
    width: '100%',
    borderRadius: 22,
    paddingVertical: 24,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 6,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.06)'
  },
  specialWrapper: { position: 'relative' },
  specialGlow: { position: 'absolute', top: -10, left: -10, right: -10, bottom: -10, borderRadius: 28, backgroundColor: 'rgba(124,58,237,0.12)', shadowColor: '#7C3AED', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.35, shadowRadius: 22, elevation: 10 },
  specialCard: { borderColor: 'rgba(124,58,237,0.25)' },
  badge: { alignSelf: 'center', backgroundColor: 'rgba(124, 58, 237, 0.08)', color: '#5B21B6', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, fontSize: 12, fontWeight: '700', marginBottom: 8 },
  cardEmoji: { fontSize: 36, marginBottom: 8 },
  cardTitle: { fontSize: 19, fontWeight: '800', color: '#232323', marginBottom: 6, textAlign: 'center', letterSpacing: 0.2 },
  cardDesc: { fontSize: 14, color: '#3a3a3a', opacity: 0.8, textAlign: 'center', lineHeight: 20 },
  backButton: {
    alignSelf: 'center',
    marginTop: 22,
    backgroundColor: Colors.primaryDotColor,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
  },
  backText: { color: '#fff', fontWeight: '700' },
});

export default ZenStart;
