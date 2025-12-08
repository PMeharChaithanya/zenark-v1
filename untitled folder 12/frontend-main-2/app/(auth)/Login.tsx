import { Colors } from '@/Styles/GlobalColors';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Dimensions, Easing, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { ApiError } from '../../services/apiService';
import { useAuth } from '../../contexts/AuthContext';
import { isMobileScreen, getResponsivePadding, fontSizes, spacing } from '../../Styles/ResponsiveStyles';

const Login = () => {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [dimensions, setDimensions] = useState(Dimensions.get('window'));
  const [showLetters, setShowLetters] = useState([false, false, false, false, false, false]);

  // Animation refs
  const cardOpacity = useRef(new Animated.Value(0)).current;
  const cardTranslateY = useRef(new Animated.Value(20)).current;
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

  // Email validation
  const isValidEmail = (email: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  useEffect(() => {
    // Fade-in animation
    Animated.parallel([
      Animated.timing(cardOpacity, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.timing(cardTranslateY, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();

    // Start the infinite letter animations
    const animateLetters = () => {
      letters.forEach((_, index) => {
        setTimeout(() => {
          setShowLetters(prev => {
            const newState = [...prev];
            newState[index] = true;
            return newState;
          });

          // Use timing for web, spring for mobile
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

    // Initial animation
    const initialTimer = setTimeout(animateLetters, 300);

    // Repeat animation infinitely
    const repeatTimer = setInterval(() => {
      // Reset animations
      letterAnimations.forEach(anim => {
        Animated.timing(anim, {
          toValue: 0,
          duration: 0,
          useNativeDriver: Platform.OS !== 'web',
        }).start();
      });

      // Restart animation
      setTimeout(animateLetters, 100);
    }, 3000); // Repeat every 3 seconds

    return () => {
      clearTimeout(initialTimer);
      clearInterval(repeatTimer);
    };
  }, []);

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

  // Determine layout based on screen size
  const isDesktop = dimensions.width >= 1024;
  const isTablet = dimensions.width >= 768 && dimensions.width < 1024;

  const styles = getStyles(dimensions.width, dimensions.height, isDesktop, isTablet);

  return (
    <LinearGradient colors={['#E0D2FF', '#FFF8E1']} style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.mainContent}>
          {/* Animated Zenark Title - shown on desktop/tablet, hidden on mobile */}
          {(isDesktop || isTablet) && (
            <View style={styles.illustrationContainer}>
              {/* Animated Zenark Title */}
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
              <Text style={styles.sideSubtitle}>Your mental health companion</Text>
            </View>
          )}

          {/* Form Card */}
          <Animated.View
            style={[
              styles.formCard,
              {
                opacity: cardOpacity,
                transform: [{ translateY: cardTranslateY }],
              },
            ]}
          >
            <Text style={styles.heading}>Welcome back</Text>
            <Text style={styles.subtext}>Log in to continue your wellness journey</Text>

            {/* Error/Success Messages */}
            {error ? <Text style={styles.errorText}>{error}</Text> : null}
            {success ? <Text style={styles.successText}>{success}</Text> : null}

            {/* Email Input */}
            <TextInput
              style={styles.input}
              placeholder="Email address"
              placeholderTextColor="#999"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              editable={!loading}
            />

            {/* Password Input */}
            <TextInput
              style={styles.input}
              placeholder="Password"
              placeholderTextColor="#999"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              editable={!loading}
            />

            <Text style={styles.passwordHint}>
              Min 8 chars, uppercase, lowercase, number & special char
            </Text>

            {/* Login Button */}
            <TouchableOpacity
              style={[styles.button, loading && styles.buttonDisabled]}
              onPress={handleLogin}
              activeOpacity={0.8}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={Colors.whiteColor} />
              ) : (
                <Text style={styles.buttonText}>Sign In</Text>
              )}
            </TouchableOpacity>
          </Animated.View>
        </View>
      </ScrollView>
    </LinearGradient>
  );
};

// Responsive font size calculator
const responsiveFontSize = (baseSize: number, width: number): number => {
  // Scale text based on screen width
  // Mobile (375px): baseSize
  // Tablet (768px): baseSize * 1.1
  // Desktop (1440px): baseSize * 1.3
  const scale = Math.max(0.8, Math.min(width / 375, 1.3));
  return Math.round(baseSize * scale);
};

// Responsive padding calculator
const responsivePadding = (basePadding: number, width: number): number => {
  const scale = Math.max(0.8, Math.min(width / 375, 1.3));
  return Math.round(basePadding * scale);
};

// Clean, simple style function
const getStyles = (width: number, height: number, isDesktop: boolean, isTablet: boolean) => {
  return StyleSheet.create({
    container: {
      flex: 1,
    },
    scrollContainer: {
      flexGrow: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingVertical: responsivePadding(20, width),
      paddingHorizontal: responsivePadding(16, width),
    },
    mainContent: {
      width: '100%',
      maxWidth: isDesktop ? 1000 : isTablet ? 768 : 500,
      flexDirection: isDesktop ? 'row' : 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: isDesktop ? 40 : 0,
    },
    illustrationContainer: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingRight: isDesktop ? 20 : 0,
    },
    animatedTitleContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: responsivePadding(24, width),
    },
    letterContainer: {
      marginHorizontal: 2,
    },
    sideTitle: {
      fontSize: responsiveFontSize(36, width),
      fontWeight: '800',
      color: Colors.primaryDotColor,
      marginTop: responsivePadding(24, width),
      letterSpacing: 1,
      fontFamily: 'Playfair Display',
    },
    sideSubtitle: {
      fontSize: responsiveFontSize(16, width),
      color: '#666',
      marginTop: responsivePadding(8, width),
      textAlign: 'center',
    },
    formCard: {
      width: isDesktop ? 'auto' : '100%',
      minWidth: isDesktop ? 380 : 'auto',
      backgroundColor: 'rgba(255, 255, 255, 0.85)',
      borderRadius: 20,
      padding: responsivePadding(32, width),
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.1,
      shadowRadius: 20,
      elevation: 5,
    },
    heading: {
      fontSize: responsiveFontSize(28, width),
      fontWeight: '700',
      color: '#000',
      marginBottom: responsivePadding(8, width),
      textAlign: 'center',
    },
    subtext: {
      fontSize: responsiveFontSize(14, width),
      color: '#666',
      textAlign: 'center',
      marginBottom: responsivePadding(24, width),
      lineHeight: responsiveFontSize(20, width),
    },
    errorText: {
      backgroundColor: '#fee',
      color: '#c33',
      padding: responsivePadding(12, width),
      borderRadius: 8,
      marginBottom: responsivePadding(16, width),
      fontSize: responsiveFontSize(13, width),
      fontWeight: '500',
      textAlign: 'center',
    },
    successText: {
      backgroundColor: '#efe',
      color: '#3c3',
      padding: responsivePadding(12, width),
      borderRadius: 8,
      marginBottom: responsivePadding(16, width),
      fontSize: responsiveFontSize(13, width),
      fontWeight: '500',
      textAlign: 'center',
    },
    input: {
      width: '100%',
      height: Math.max(responsivePadding(48, width), 44),
      borderWidth: 1.5,
      borderColor: Colors.primaryDotColor,
      borderRadius: 10,
      paddingHorizontal: responsivePadding(16, width),
      marginBottom: responsivePadding(12, width),
      fontSize: responsiveFontSize(14, width),
      backgroundColor: '#fff',
      color: '#000',
    },
    passwordHint: {
      fontSize: responsiveFontSize(12, width),
      color: '#999',
      marginBottom: responsivePadding(16, width),
      marginTop: -responsivePadding(8, width),
    },
    button: {
      width: '100%',
      height: Math.max(responsivePadding(48, width), 44),
      backgroundColor: Colors.primaryDotColor,
      borderRadius: 10,
      justifyContent: 'center',
      alignItems: 'center',
      marginVertical: responsivePadding(16, width),
      ...Platform.select({
        ios: {
          shadowColor: Colors.primaryDotColor,
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.3,
          shadowRadius: 8,
        },
        android: {
          elevation: 4,
        },
      }),
    },
    buttonDisabled: {
      opacity: 0.6,
    },
    buttonText: {
      color: '#fff',
      fontSize: responsiveFontSize(16, width),
      fontWeight: '700',
      letterSpacing: 0.5,
    },
  });
};

export default Login;

