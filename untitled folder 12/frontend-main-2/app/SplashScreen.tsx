import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Animated, Dimensions, Easing, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';

const { width, height } = Dimensions.get('window');

const SplashScreen = () => {
  const [showLetters, setShowLetters] = useState([false, false, false, false, false, false]);
  const letterAnimations = useRef([
    new Animated.Value(0),
    new Animated.Value(0),
    new Animated.Value(0),
    new Animated.Value(0),
    new Animated.Value(0),
    new Animated.Value(0),
  ]).current;

  // Subtitle animation
  const subtitleAnim = useRef(new Animated.Value(0)).current;

  const letters = ['Z', 'E', 'N', 'A', 'R', 'K'];

  useEffect(() => {
    // Start the letter animations with staggered timing
    const animateLetters = () => {
      letters.forEach((_, index) => {
        setTimeout(() => {
          setShowLetters(prev => {
            const newState = [...prev];
            newState[index] = true;
            return newState;
          });

          // Use timing animation for all platforms for consistent behavior
          Animated.timing(letterAnimations[index], {
            toValue: 1,
            duration: 600,
            easing: Easing.out(Easing.back(1.5)),
            useNativeDriver: false, // Must be false for web compatibility with all transforms
          }).start();
        }, index * 150); // 150ms delay between each letter
      });
    };

    // Start animation after a brief delay
    const timer = setTimeout(animateLetters, 500);

    // Animate subtitle slightly after letters start animating
    const subtitleTimer = setTimeout(() => {
      Animated.timing(subtitleAnim, {
        toValue: 1,
        duration: 700,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false, // Must be false for web compatibility
      }).start();
    }, 1100);

    // Don't navigate here - let the parent Index component handle routing
    // The splash screen will be hidden after 3.5 seconds by the parent

    return () => {
      clearTimeout(timer);
      clearTimeout(subtitleTimer);
    };
  }, []);

  return (
    <LinearGradient
      colors={['#C8A8E9', '#E8D5FF']} // Purple gradient based on your image
      style={styles.container}
    >
      <View style={styles.textContainer}>
        {letters.map((letter, index) => (
          <Animated.View
            key={index}
            style={[
              styles.letterContainer,
              {
                opacity: letterAnimations[index],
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
            <Text style={styles.letter}>{letter}</Text>
          </Animated.View>
        ))}
      </View>
      <Animated.Text
        style={[
          styles.subtitle,
          {
            opacity: subtitleAnim,
            transform: [
              {
                translateY: subtitleAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [12, 0],
                }),
              },
            ],
          },
        ]}
      >
        Navigating your mental health
      </Animated.Text>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  textContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  letterContainer: {
    marginHorizontal: 2,
  },
  letter: {
    fontSize: width * 0.12, // Responsive font size
    fontWeight: '800',
    color: '#FFFFFF',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
    letterSpacing: 2,
  },
  subtitle: {
    marginTop: 8,
    fontSize: width * 0.045,
    color: '#F8F6FF',
    fontWeight: '600',
    textAlign: 'center',
    paddingHorizontal: 20,
  },
});

export default SplashScreen;
