import { Colors } from '@/Styles/GlobalColors';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { useResponsiveDimensions } from '../../hooks/useResponsiveDimensions';
import { ApiError } from '../../services/apiService';
import { isMobileScreen, getResponsivePadding, fontSizes, spacing } from '../../Styles/ResponsiveStyles';

const Signup = () => {
  const router = useRouter();
  const { signup } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const cardOpacity = useRef(new Animated.Value(0)).current;
  const feedbackAnim = useRef(new Animated.Value(0)).current;
  const { width, height } = useResponsiveDimensions();

  useEffect(() => {
    Animated.timing(cardOpacity, {
      toValue: 1,
      duration: 700,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, []);

  useEffect(() => {
    if (error) {
      feedbackAnim.setValue(0);
      Animated.timing(feedbackAnim, {
        toValue: 1,
        duration: 400,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    }
  }, [error]);

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const passwordRegex =
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=[\]{};':"\\|,.<>\/?]).{8,}$/;

  const handleSignup = async () => {
    setError('');

    if (!name || name.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!emailRegex.test(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!passwordRegex.test(password)) {
      setError(
        'Password must be at least 8 characters and include uppercase, lowercase, number, and special character.'
      );
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await signup(name, email, password);
      router.replace('/Welcome');
    } catch (error) {
      const apiError = error as ApiError;
      setError(apiError.message || 'Signup failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const styles = createDynamicStyles(width, height);

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
    >
      <LinearGradient colors={['#E0D2FF', '#FFF8E1']} style={styles.container}>
        <ScrollView
          contentContainerStyle={styles.scrollContainer}
          showsVerticalScrollIndicator={true}
          keyboardShouldPersistTaps="handled"
          decelerationRate="normal"
          scrollEventThrottle={16}
          bounces={true}
        >
          <Animated.View style={[styles.card, { opacity: cardOpacity }]}>
            <Text style={styles.title}>Create your account</Text>
            <Animated.View style={{ opacity: feedbackAnim }}>
              {error ? <Text style={styles.error}>{error}</Text> : null}
            </Animated.View>

            <TextInput
              style={styles.input}
              placeholder="Full Name"
              placeholderTextColor={Colors.blackColor + '99'}
              value={name}
              onChangeText={setName}
            />
            <TextInput
              style={styles.input}
              placeholder="Email"
              placeholderTextColor={Colors.blackColor + '99'}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <TextInput
              style={styles.input}
              placeholder="Password"
              placeholderTextColor={Colors.blackColor + '99'}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />
            <Text style={styles.passwordHint}>
              Password must be at least 8 characters, with upper, lower, number,
              and special character.
            </Text>
            <TextInput
              style={styles.input}
              placeholder="Confirm Password"
              placeholderTextColor={Colors.blackColor + '99'}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
            />

            <TouchableOpacity
              style={[styles.button, loading && styles.buttonDisabled]}
              onPress={handleSignup}
              activeOpacity={0.85}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={Colors.whiteColor} />
              ) : (
                <Text style={styles.buttonText}>Sign Up</Text>
              )}
            </TouchableOpacity>

            <Text style={styles.footerText}>
              Already have an account?{' '}
              <Text
                style={styles.link}
                onPress={() => router.replace('/(auth)/Login')}
              >
                Login
              </Text>
            </Text>
          </Animated.View>
        </ScrollView>
      </LinearGradient>
    </KeyboardAvoidingView>
  );
};

const createDynamicStyles = (width: number, height: number) => {
  const aspectRatio = width / height;
  const baseWidth = 375;
  const baseHeight = 812;
  const widthScale = width / baseWidth;
  const heightScale = height / baseHeight;
  const minScale = Math.min(widthScale, heightScale);
  const avgScale = (widthScale + heightScale) / 2;
  const fontScale = Math.min(Math.max(avgScale * 0.9, 0.7), 1.4);
  const spacingScale = Math.min(Math.max(minScale, 0.8), 1.3);

  const deviceCategory = {
    isCompact: width < baseWidth * 0.85,
    isRegular: width >= baseWidth * 0.85 && width < baseWidth * 1.3,
    isExpanded: width >= baseWidth * 1.3 && width < baseWidth * 1.8,
    isWide: width >= baseWidth * 1.8,
    isLandscape: aspectRatio > 1.3,
    isSquarish: aspectRatio >= 0.7 && aspectRatio <= 1.3,
    isPortrait: aspectRatio < 0.7
  };

  return StyleSheet.create({
    container: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      overflow: 'hidden',
    },
    scrollContainer: {
      flexGrow: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingVertical: 60,
      paddingHorizontal: 24,
      minHeight: '100%',
      scrollBehavior: 'smooth',
    },
    card: {
      width: Math.min(width * 0.6, 520),
      backgroundColor: Colors.whiteColor,
      borderRadius: 14,
      padding: 40,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.15,
      shadowRadius: 12,
      elevation: 6,
      alignItems: 'center',
      transition: 'all 0.3s ease-in-out',
    },
    title: {
      fontSize: 28,
      fontWeight: '700',
      marginBottom: 20,
      color: Colors.blackColor,
      textAlign: 'center',
    },
    input: {
      width: '100%',
      height: 46,
      borderColor: Colors.primaryDotColor,
      borderWidth: 1.5,
      borderRadius: 8,
      paddingHorizontal: 14,
      marginBottom: 14,
      fontSize: 15,
      backgroundColor: Colors.whiteColor,
      color: Colors.blackColor,
      transition: 'all 0.2s ease',
    },
    button: {
      width: '100%',
      height: 46,
      backgroundColor: Colors.primaryDotColor,
      borderRadius: 8,
      justifyContent: 'center',
      alignItems: 'center',
      marginVertical: 14,
      cursor: 'pointer',
      transition: 'all 0.3s ease',
    },
    buttonDisabled: {
      opacity: 0.6,
      cursor: 'not-allowed',
    },
    buttonText: {
      color: Colors.whiteColor,
      fontSize: 16,
      fontWeight: '600',
    },
    error: {
      color: '#e74c3c',
      marginBottom: 10,
      fontSize: 14,
      textAlign: 'center',
    },
    passwordHint: {
      color: Colors.primaryDotColor,
      fontSize: 12,
      marginBottom: 8,
      textAlign: 'left',
      alignSelf: 'flex-start',
      opacity: 0.8,
    },
    footerText: {
      color: Colors.blackColor,
      fontSize: 14,
      textAlign: 'center',
      marginTop: 10,
    },
    link: {
      color: Colors.primaryDotColor,
      fontWeight: '600',
      textDecorationLine: 'underline',
      cursor: 'pointer',
    },
  });
};

export default Signup;
