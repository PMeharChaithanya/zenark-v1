import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Easing,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ApiError } from '../../services/apiService';
import { useAuth } from '../../contexts/AuthContext';
import { Colors } from '@/Styles/GlobalColors';

const DESIGN = {
  purpleLight: '#F3E8FF', // Soft lavender background
  purpleGradientStart: '#E9D5FF',
  purpleGradientEnd: '#F5F3FF',
  primaryPurple: '#8B5CF6', // Main button color
  textDark: '#1F2937',     // Heading color
  textGray: '#6B7280',     // Subtext color
  cardShadow: 'rgba(139, 92, 246, 0.1)', // Purple-tinted shadow
};

const Login = () => {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [dimensions, setDimensions] = useState(Dimensions.get('window'));
  const [showLetters, setShowLetters] = useState([false, false, false, false, false, false]);

  const letterAnimations = useRef([
    new Animated.Value(0),
    new Animated.Value(0),
    new Animated.Value(0),
    new Animated.Value(0),
    new Animated.Value(0),
    new Animated.Value(0),
  ]).current;

  const letters = ['Z', 'E', 'N', 'A', 'R', 'K'];

  // Track screen dimension changes
  useEffect(() => {
    const subscription = Dimensions.addEventListener('change', ({ window }) => {
      setDimensions(window);
    });
    return () => subscription?.remove();
  }, []);

  useEffect(() => {
    const animateLetters = () => {
      letters.forEach((_, index) => {
        setTimeout(() => {
          setShowLetters(prev => {
            const newState = [...prev];
            newState[index] = true;
            return newState;
          });

          if (Platform.OS === 'web') {
            Animated.timing(letterAnimations[index], {
              toValue: 1,
              duration: 500,
              easing: Easing.out(Easing.quad),
              useNativeDriver: false,
            }).start();
          } else {
            Animated.spring(letterAnimations[index], {
              toValue: 1,
              tension: 100,
              friction: 8,
              useNativeDriver: true,
            }).start();
          }
        }, index * 150);
      });
    };

    const initialTimer = setTimeout(animateLetters, 300);

    const repeatTimer = setInterval(() => {
      letterAnimations.forEach(anim => {
        Animated.timing(anim, {
          toValue: 0,
          duration: 0,
          useNativeDriver: Platform.OS !== 'web',
        }).start();
      });
      setTimeout(animateLetters, 100);
    }, 3000);

    return () => {
      clearTimeout(initialTimer);
      clearInterval(repeatTimer);
    };
  }, []);

  const isValidEmail = (email: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const handleLogin = async () => {
    setError('');
    setSuccess('');

    if (!email || !isValidEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setLoading(true);

    try {
      await login(email, password);
      setSuccess('Login successful!');
      setError('');

      setTimeout(() => {
        router.replace('/Dashboard');
      }, 800);
    } catch (error) {
      const apiError = error as ApiError;
      setError(apiError.message || 'Login failed. Please try again.');
      setSuccess('');
    } finally {
      setLoading(false);
    }
  };

  const isDesktop = dimensions.width >= 1024;
  const isTablet = dimensions.width >= 768 && dimensions.width < 1024;
  const styles = getStyles(dimensions.width, isDesktop, isTablet);

  return (
    <LinearGradient
      colors={['#EAD6EE', '#E0D4FC', '#F5F3FF', '#FFFFFF']}
      locations={[0, 0.4, 0.8, 1]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.mainContent}>

          {/* Left Side: Hero Section (Desktop/Tablet Only) */}
          {(isDesktop || isTablet) && (
            <View style={styles.heroSection}>
              {/* Restored ZENARK Animation */}
              <View style={styles.animatedTitleContainer}>
                {letters.map((letter, index) => (
                  <Animated.View
                    key={index}
                    style={[
                      styles.letterContainer,
                      {
                        opacity: showLetters[index] ? letterAnimations[index] : 0,
                        transform: [
                          {
                            translateY: letterAnimations[index].interpolate({
                              inputRange: [0, 1],
                              outputRange: [50, 0],
                            }),
                          },
                          {
                            scale: letterAnimations[index].interpolate({
                              inputRange: [0, 0.5, 1],
                              outputRange: [0.3, 1.1, 1],
                            }),
                          },
                        ],
                      },
                    ]}
                  >
                    <Text style={[styles.sideTitle, { marginTop: 0, marginHorizontal: 2 }]}>{letter}</Text>
                  </Animated.View>
                ))}
              </View>

              <Text style={styles.heroTitle}>
                Find your{"\n"}
                <Text style={styles.heroTitleHighlight}>inner calm.</Text>
              </Text>

              <Text style={styles.heroSubtext}>
                Join Zenark today and start your journey towards mindfulness, better sleep, and mental clarity.
              </Text>

              <View style={styles.socialProof}>
                <View style={styles.avatarGroup}>
                  {/* Simulated Avatars with Circles */}
                  <View style={[styles.avatarCircle, { backgroundColor: '#A78BFA', zIndex: 3 }]} />
                  <View style={[styles.avatarCircle, { backgroundColor: '#F472B6', marginLeft: -12, zIndex: 2 }]} />
                  <View style={[styles.avatarCircle, { backgroundColor: '#34D399', marginLeft: -12, zIndex: 1 }]} />
                </View>
                <Text style={styles.socialProofText}>Join 10,000+ meditators</Text>
              </View>
            </View>
          )}

          {/* Right Side: Login Card */}
          <View style={styles.cardContainer}>
            <View style={styles.card}>
              <Text style={styles.cardHeading}>Welcome back</Text>
              <Text style={styles.cardSubheading}>Please enter your details to sign in</Text>

              {/* Error/Success Messages */}
              {error ? <Text style={styles.errorText}>{error}</Text> : null}
              {success ? <Text style={styles.successText}>{success}</Text> : null}

              {/* Form Fields */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Email Address</Text>
                <TextInput
                  style={styles.input}
                  placeholder="name@example.com"
                  placeholderTextColor="#9CA3AF"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  editable={!loading}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Password</Text>
                <TextInput
                  style={styles.input}
                  placeholder="••••••••"
                  placeholderTextColor="#9CA3AF"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  editable={!loading}
                />
              </View>

              {/* Actions: Remember Me */}
              <View style={styles.actionsRow}>
                <TouchableOpacity
                  style={styles.rememberRow}
                  onPress={() => setRememberMe(!rememberMe)}
                  activeOpacity={0.8}
                >
                  <View style={[styles.checkbox, rememberMe && styles.checkboxChecked]}>
                    {rememberMe && <Ionicons name="checkmark" size={12} color="#FFF" />}
                  </View>
                  <Text style={styles.rememberText}>Remember me</Text>
                </TouchableOpacity>
              </View>

              {/* Sign In Button */}
              <TouchableOpacity
                style={[styles.button, loading && styles.buttonDisabled]}
                onPress={handleLogin}
                activeOpacity={0.8}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#FFF" />
                ) : (
                  <Text style={styles.buttonText}>Sign In</Text>
                )}
              </TouchableOpacity>

              {/* Footer Removed */}

            </View>
          </View>

        </View>
      </ScrollView>
    </LinearGradient>
  );
};

const getStyles = (width: number, isDesktop: boolean, isTablet: boolean) => StyleSheet.create({
  container: {
    flex: 1,
    minHeight: '100%',
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  mainContent: {
    flexDirection: isDesktop || isTablet ? 'row' : 'column',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    maxWidth: 1200,
    gap: isDesktop ? 100 : 40,
  },
  heroSection: {
    flex: 1,
    maxWidth: 500,
    paddingLeft: isDesktop ? 40 : 0,
  },
  animatedTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24, // Space between Zenark and "Find your..."
  },
  letterContainer: {
    marginHorizontal: 2,
  },
  sideTitle: {
    fontSize: isDesktop ? 48 : 36, // Large size matching the design
    fontWeight: '800',
    color: '#8B5CF6', // Purple color
    letterSpacing: 2,
    fontFamily: 'Playfair Display',
  },
  heroTitle: {
    fontFamily: Platform.OS === 'web' ? 'Georgia, serif' : 'serif', // Fallback to serif
    fontSize: isDesktop ? 56 : 42,
    fontWeight: '700', // Bold for "Find your"
    color: '#1F2937',
    lineHeight: isDesktop ? 64 : 50,
    marginBottom: 20,
  },
  heroTitleHighlight: {
    color: '#8B5CF6', // Purple Highlight
    fontStyle: 'italic', // Often serif headings like this look nice italicized or just bold
  },
  heroSubtext: {
    fontSize: 18,
    color: '#6B7280',
    lineHeight: 28,
    marginBottom: 32,
  },
  socialProof: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarGroup: {
    flexDirection: 'row',
  },
  avatarCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#FFF',
  },
  socialProofText: {
    fontSize: 14,
    color: '#4B5563',
    fontWeight: '500',
  },

  // Card Styles
  cardContainer: {
    width: isDesktop ? 480 : '100%',
    maxWidth: 480,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: isDesktop ? 48 : 32,
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.1,
    shadowRadius: 40,
    elevation: 10,
  },
  cardHeading: {
    fontFamily: Platform.OS === 'web' ? 'Georgia, serif' : 'serif',
    fontSize: 28,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
    textAlign: 'center',
  },
  cardSubheading: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 32,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  input: {
    width: '100%',
    height: 48,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 15,
    color: '#1F2937',
    backgroundColor: '#F9FAFB',
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 32,
  },
  rememberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#D1D5DB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: '#8B5CF6',
    borderColor: '#8B5CF6',
  },
  rememberText: {
    fontSize: 14,
    color: '#4B5563',
  },
  forgotText: {
    fontSize: 14,
    color: '#8B5CF6',
    fontWeight: '600',
  },
  button: {
    width: '100%',
    height: 52,
    backgroundColor: '#8B5CF6',
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 4,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 24,
  },
  footerText: {
    fontSize: 14,
    color: '#6B7280',
  },
  signupLink: {
    fontSize: 14,
    color: '#8B5CF6',
    fontWeight: '600',
  },
  errorText: {
    color: '#DC2626',
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 16,
    backgroundColor: '#FEE2E2',
    padding: 10,
    borderRadius: 8,
  },
  successText: {
    color: '#059669',
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 16,
    backgroundColor: '#D1FAE5',
    padding: 10,
    borderRadius: 8,
  },
});

export default Login;

