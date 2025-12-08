import React, { useEffect, useRef } from 'react';
import { Pressable, Text, StyleSheet, ViewStyle, View, Animated } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

interface ShinyButtonProps {
  label: string;
  onPress?: () => void;
  disabled?: boolean;
  containerStyle?: ViewStyle;
}

const ShinyButton: React.FC<ShinyButtonProps> = ({ label, onPress, disabled, containerStyle }) => {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    anim.setValue(0);
    const loop = Animated.loop(
      Animated.timing(anim, {
        toValue: 1,
        duration: 2400,
        useNativeDriver: true,
      })
    );
    loop.start();
    return () => {
      loop.stop();
    };
  }, [anim]);

  const translateX = anim.interpolate({ inputRange: [0, 1], outputRange: [-220, 220] });

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        containerStyle,
        disabled && { opacity: 0.5 },
        pressed && { transform: [{ scale: 0.98 }] },
      ]}
    >
      <LinearGradient colors={["#7F3F98", "#6D28D9"]} start={{x:0,y:0}} end={{x:1,y:1}} style={[styles.bg, { position: 'relative' }]}>
        <View style={styles.labelWrap}>
          <Text style={styles.label}>{label}</Text>
        </View>
        {/* Shimmer sweep */}
        <Animated.View pointerEvents="none" style={[styles.shimmerWrap, { transform: [{ translateX }] }] }>
          <LinearGradient
            colors={["rgba(255,255,255,0)", "rgba(255,255,255,0.7)", "rgba(255,255,255,0)"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.shimmer}
          />
        </Animated.View>
      </LinearGradient>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  button: {
    borderRadius: 14,
    overflow: 'hidden',
  },
  bg: {
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  labelWrap: {
    zIndex: 2,
  },
  label: {
    color: '#fff',
    fontWeight: '800',
    letterSpacing: 0.5,
    fontSize: 16,
  },
  shimmerWrap: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 180,
    zIndex: 1,
  },
  shimmer: {
    flex: 1,
    transform: [{ rotate: '20deg' }],
  },
});

export default ShinyButton;
