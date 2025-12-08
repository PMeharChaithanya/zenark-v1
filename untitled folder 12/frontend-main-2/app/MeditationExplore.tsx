import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  SafeAreaView,
  TextInput,
  Image,
  StatusBar,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Animated,
} from 'react-native';
import { MasonryFlashList } from '@shopify/flash-list';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import ProtectedRoute from '../components/ProtectedRoute';
import apiService from '../services/apiService';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Audio } from 'expo-av';
import { useResponsiveDimensions } from '../hooks/useResponsiveDimensions';

const COLORS = {
  gradient: ['#E0D2FF', '#FFF8E1'],
  userText: '#B67BD7',
  aiText: '#995AE0',
  send: '#B67BD7',
  border: '#E0D2FF',
  bg: '#F9F7FF',
  textPrimary: '#4B306F',
  accent: '#B67BD7',
  searchBar: '#F4EBFF',
  cardText: '#4B306F',
  background: '#F9F7FF',
};

// --- TYPE DEFINITIONS ---
type MeditationCardData = {
  id: string;
  title: string;
  description: string;
  image: string | any; // Can be URL string or local image require()
  backgroundColor: string;
  imageHeight: number;
};

// --- MOCK DATA ---
const MEDITATION_MODES = [
  { key: 'sleep', label: 'Sleep', color: '#A3C5F3' },
  { key: 'emergency', label: 'Emergency', color: '#F08080' },
  { key: 'challenge', label: 'Challenge', color: '#B4AAF9' },
];

const MEDITATION_DATA: MeditationCardData[] = [
  {
    id: '1',
    title: 'Sleep',
    description: "Get a peaceful night's rest",
    image: require('../assets/images/screenshot_sleep.png'),
    backgroundColor: '#A3C5F3',
    imageHeight: 160,
  },
  {
    id: '2',
    title: 'UCLA',
    description: 'Guided meditations provided by UCLA Mindful Awareness Research Center.',
    image: require('../assets/images/screenshot_ucla.png'),
    backgroundColor: '#F9C5C1',
    imageHeight: 180,
  },
  {
    id: '3',
    title: 'Life',
    description: '',
    image: require('../assets/images/screenshot_life.png'),
    backgroundColor: '#A3C5F3',
    imageHeight: 160,
  },
  {
    id: '4',
    title: 'Societal crisis',
    description: 'Coping in times of crisis',
    image: 'https://images.unsplash.com/photo-1594734533923-391884c9364b?q=80&w=1894',
    backgroundColor: '#F9C5C1',
    imageHeight: 180,
  },
  {
    id: '5',
    title: 'Relationships',
    description: 'Nurture your connections',
    image: 'https://images.unsplash.com/photo-1519124970399-d48a4c8f2513?q=80&w=1887',
    backgroundColor: '#A3C5F3',
    imageHeight: 160,
  },
  {
    id: '6',
    title: 'Mindfulness',
    description: 'Be present in the moment',
    image: 'https://images.unsplash.com/photo-1597855026532-a044a6e3424d?q=80&w=1887',
    backgroundColor: '#F9C5C1',
    imageHeight: 140,
  },
];

const SLEEP_OPTIONS = [
  '1 fall asleep in minutes',
  '2 Meditation for sleep anxiety',
  '3 relaxing rain sound',
  '4 Waking up from night\nmare',
  '5 racing thoughts before sleep',
];

// --- COMPONENTS ---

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
          Meditation
        </Text>
        <View style={[styles.placeholder, { width: isDesktop ? 50 : 40 }]} />
      </View>
    </View>
  );
};

const MeditationCard = ({ item }: { item: MeditationCardData }) => (
  <TouchableOpacity style={styles.cardContainer} activeOpacity={0.9}>
    <Image
      source={typeof item.image === 'string' ? { uri: item.image } : item.image}
      style={[styles.cardImage, { height: item.imageHeight }]}
    />
    <View style={[styles.cardInfo, { backgroundColor: item.backgroundColor }]}>
      <Text style={styles.cardTitle}>{item.title}</Text>
      {item.description ? (
        <Text style={styles.cardDescription}>{item.description}</Text>
      ) : null}
    </View>
  </TouchableOpacity>
);

const BottomTabBar = () => {
  const router = useRouter();
  
  return (
    <View style={styles.tabBarContainer}>
      <TouchableOpacity onPress={() => router.replace('/ZenStart')}>
        <Ionicons name="happy-outline" size={30} color={COLORS.textPrimary} />
      </TouchableOpacity>
      <TouchableOpacity onPress={() => router.replace('/Dashboard')}>
        <Ionicons name="bar-chart" size={30} color={COLORS.accent} />
      </TouchableOpacity>
      <TouchableOpacity onPress={() => router.replace('/ZenStart')}>
        <Ionicons name="settings-sharp" size={28} color={COLORS.textPrimary} />
      </TouchableOpacity>
    </View>
  );
};

// --- MAIN SCREEN ---

function MeditationModesBar({ selectedMode, setSelectedMode }: { selectedMode: string, setSelectedMode: (mode: string) => void }) {
  const { width } = useResponsiveDimensions();
  const horizontalPadding = Math.max(width * 0.04, 16);
  const isDesktop = width >= 768;
  const gap = isDesktop ? 12 : 8;
  return (
    <View style={[styles.modesBarContainer, { 
      paddingHorizontal: isDesktop ? 40 : horizontalPadding, 
      paddingBottom: isDesktop ? 16 : 8, 
      paddingTop: isDesktop ? 12 : 8,
      gap,
    }]}>
      {MEDITATION_MODES.map((mode) => (
        <TouchableOpacity
          key={mode.key}
          activeOpacity={0.9}
          onPress={() => setSelectedMode(mode.key)}
          style={[
            styles.modeButton,
            {
              flex: 1,
              marginHorizontal: 4,
              backgroundColor: selectedMode === mode.key ? mode.color : 'rgba(255,255,255,0.9)',
              borderRadius: 16,
              paddingVertical: isDesktop ? 14 : 10,
              borderWidth: selectedMode === mode.key ? 2.5 : 2,
              borderColor: selectedMode === mode.key ? '#9E6BC8' : COLORS.border,
              shadowColor: selectedMode === mode.key ? mode.color : COLORS.send,
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: selectedMode === mode.key ? 0.25 : 0.15,
              shadowRadius: selectedMode === mode.key ? 12 : 6,
              elevation: selectedMode === mode.key ? 8 : 4,
            }
          ]}
        >
          <Text style={[styles.modeButtonText, { 
            fontSize: isDesktop ? 15 : 13, 
            color: selectedMode === mode.key ? '#4B306F' : COLORS.aiText,
            fontWeight: selectedMode === mode.key ? '800' : '600',
          }]}>
            {mode.label}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

function formatDuration(seconds: number) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function AudioCard({ audio, isPlaying, onPlayPress, onPausePress }: any) {
  const { width } = useResponsiveDimensions();
  const horizontalMargin = Math.max(width * 0.04, 16);
  const isDesktop = width >= 768;
  
  // Debug logging
  console.log('🎵 AudioCard Data:', {
    id: audio._id,
    title: audio.title,
    description: audio.description,
    duration: audio.duration,
    fileUrl: audio.fileUrl
  });
  
  return (
    <View style={[
      styles.audioCard,
      {
        backgroundColor: 'rgba(255,255,255,0.95)',
        borderRadius: isDesktop ? 20 : 16,
        marginBottom: isDesktop ? 16 : 12,
        padding: isDesktop ? 18 : 12,
        marginHorizontal: isDesktop ? 40 : horizontalMargin,
        borderWidth: 2.5,
        borderColor: COLORS.border,
        shadowColor: COLORS.send,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.22,
        shadowRadius: 12,
        elevation: 8,
      }
    ]}>
      <Text style={[styles.audioCardTitle, { 
        fontSize: isDesktop ? 18 : 15, 
        marginBottom: isDesktop ? 6 : 4,
        color: COLORS.userText,
      }]}>
        {audio.title || 'Untitled'}
      </Text>
      <Text style={[styles.audioCardDescription, { 
        fontSize: isDesktop ? 15 : 13, 
        marginBottom: isDesktop ? 8 : 6, 
        lineHeight: isDesktop ? 22 : 18,
        color: '#4B306F',
      }]}>
        {audio.description || 'No description available'}
      </Text>
      <Text style={[styles.audioCardDuration, { 
        fontSize: isDesktop ? 13 : 12, 
        marginBottom: isDesktop ? 12 : 8,
        color: COLORS.aiText,
      }]}>
        Duration: {formatDuration(audio.duration || 0)}
      </Text>
      <TouchableOpacity
        onPress={isPlaying ? onPausePress : onPlayPress}
        style={[
          styles.playButton,
          {
            backgroundColor: isPlaying ? COLORS.send : '#FFF',
            borderRadius: isDesktop ? 16 : 12,
            paddingHorizontal: isDesktop ? 20 : 16,
            paddingVertical: isDesktop ? 10 : 8,
            borderWidth: 2,
            borderColor: isPlaying ? '#9E6BC8' : COLORS.border,
            shadowColor: COLORS.send,
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.2,
            shadowRadius: 8,
            elevation: 6,
          }
        ]}>
        <Text style={[styles.playButtonText, { 
          fontSize: isDesktop ? 15 : 13, 
          color: isPlaying ? '#fff' : COLORS.send,
          fontWeight: '700',
        }]}>
          {isPlaying ? 'Pause' : 'Play'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

// Helper: map mode key to backend genre name string (customize as needed)
const MODE_TO_GENRE: Record<string, string> = {
  sleep: 'Sleep',
  emergency: 'Emergency',
  challenge: 'Challenge',
};

function AudioList({ audios, loading, playingIdx, onPlayPress, onPausePress }: any) {
  const { height } = useResponsiveDimensions();
  return (
    <View style={[styles.audioListContainer, { marginTop: 8, marginBottom: 12 }]}>
      {loading && <Text style={[styles.loadingText, { fontSize: 14, marginVertical: 16, color: '#C3168F' }]}>Loading audios...</Text>}
      {audios.map((audio: any, idx: number) => (
        <AudioCard
          key={audio._id}
          audio={audio}
          isPlaying={playingIdx === idx}
          onPlayPress={() => onPlayPress(idx)}
          onPausePress={onPausePress}
        />
      ))}
      {audios.length === 0 && !loading && (
        <Text style={[styles.emptyText, { fontSize: 14, padding: 16, opacity: 0.8 }]}>No audios found for this mode.</Text>
      )}
    </View>
  );
}

export default function MeditationExplore() {
  const [selectedMode, setSelectedMode] = React.useState(MEDITATION_MODES[0].key);
  const [audios, setAudios] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [playingIdx, setPlayingIdx] = React.useState(-1);
  const soundRef = React.useRef<Audio.Sound | null>(null);
  const { width, height } = useResponsiveDimensions();
  
  // Fetch audios when mode is selected
  React.useEffect(() => {
    const genre = MODE_TO_GENRE[selectedMode];
    if (genre) {
      setLoading(true);
      setAudios([]);
      apiService.getMeditationAudiosByGenre(genre)
        .then((response) => {
          console.log('🔵 Meditation API Response:', JSON.stringify(response, null, 2));
          console.log('🔵 Audio Data:', JSON.stringify(response.data, null, 2));
          setAudios(response.data || []);
        })
        .catch((e) => { 
          setAudios([]); 
          console.error('❌ Audio fetch error:', e); 
        })
        .finally(() => setLoading(false));
      setPlayingIdx(-1);
      if (soundRef.current) {
        soundRef.current.unloadAsync();
        soundRef.current = null;
      }
    } else {
      setAudios([]);
      setPlayingIdx(-1);
      if (soundRef.current) {
        soundRef.current.unloadAsync();
        soundRef.current = null;
      }
    }
  }, [selectedMode]);

  const handlePlayPress = async (audioIdx: number) => {
    try {
      if (soundRef.current) {
        await soundRef.current.unloadAsync();
        soundRef.current = null;
      }
      const { sound } = await Audio.Sound.createAsync({ uri: audios[audioIdx].fileUrl });
      soundRef.current = sound;
      setPlayingIdx(audioIdx);
      await sound.playAsync();
      sound.setOnPlaybackStatusUpdate((status) => {
        if (!status.isLoaded) {
          setPlayingIdx(-1);
          sound.unloadAsync();
          soundRef.current = null;
          console.error('Audio not loaded', status);
        } else if (status.didJustFinish) {
          setPlayingIdx(-1);
          sound.unloadAsync();
          soundRef.current = null;
        }
      });
    } catch (e) {
      alert('Audio playback error');
      setPlayingIdx(-1);
      console.error('Audio playback error', e);
    }
  };
  const handlePausePress = async () => {
    if (soundRef.current) {
      await soundRef.current.stopAsync();
      await soundRef.current.unloadAsync();
      soundRef.current = null;
    }
    setPlayingIdx(-1);
  };
  React.useEffect(() => {
    return () => {
      if (soundRef.current) {
        soundRef.current.unloadAsync();
        soundRef.current = null;
      }
    };
  }, []);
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
            maxWidth: isDesktop ? (isLargeDesktop ? 900 : 800) : '100%',
            alignSelf: 'center',
          }}>
            <Header />
            <ScrollView 
              style={styles.scrollView}
              contentContainerStyle={[styles.scrollContent, { 
                paddingBottom: isDesktop ? 40 : 20,
                paddingHorizontal: isDesktop ? 0 : 0,
              }]}
              showsVerticalScrollIndicator={false}
            >
              <MeditationModesBar selectedMode={selectedMode} setSelectedMode={setSelectedMode} />
              <AudioList
                audios={audios}
                loading={loading}
                playingIdx={playingIdx}
                onPlayPress={handlePlayPress}
                onPausePress={handlePausePress}
              />
            </ScrollView>
          </View>
        </SafeAreaView>
      </LinearGradient>
    </ProtectedRoute>
  );
}

// --- STYLES ---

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
  listContentContainer: {
    paddingHorizontal: 8,
  },
  // Header & Search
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
  // Modes Bar
  modesBarContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  modeButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeButtonText: {
    fontWeight: '900',
    letterSpacing: 0.2,
  },
  // Audio Card
  audioCard: {
    // Dynamic styles applied inline
  },
  audioCardTitle: {
    fontWeight: '800',
    color: COLORS.userText,
  },
  audioCardDescription: {
    color: '#4B306F',
    opacity: 0.9,
  },
  audioCardDuration: {
    color: COLORS.aiText,
    opacity: 0.8,
    fontWeight: '600',
  },
  playButton: {
    alignSelf: 'flex-start',
  },
  playButtonText: {
    fontWeight: '700',
  },
  // Audio List
  audioListContainer: {
    // Dynamic margins applied inline
  },
  loadingText: {
    textAlign: 'center',
  },
  emptyText: {
    textAlign: 'center',
  },
  // Card
  cardContainer: {
    margin: 8,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: COLORS.searchBar,
  },
  cardImage: {
    width: '100%',
  },
  cardInfo: {
    padding: 16,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.cardText,
  },
  cardDescription: {
    fontSize: 14,
    color: COLORS.cardText,
    marginTop: 4,
    lineHeight: 18,
  },
  // Bottom Tab Bar
  tabBarContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: 12,
    paddingBottom: 20,
    backgroundColor: COLORS.background,
    borderTopWidth: 1,
    borderTopColor: COLORS.searchBar,
  },
});
