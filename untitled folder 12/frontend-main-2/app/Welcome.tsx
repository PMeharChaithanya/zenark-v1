import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, SafeAreaView, Platform, KeyboardAvoidingView, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { Colors } from '../Styles/GlobalColors';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { useResponsiveLayout } from '../hooks/useResponsiveDimensions';
import { isMobileScreen, fontSizes, spacing, getResponsivePadding } from '../Styles/ResponsiveStyles';

const WelcomeScreen = () => {
  const [userName, setUserName] = useState('');

  const handleNext = async () => {
    const name = userName.trim();
    if (!name) return;
    // Store the name from Welcome screen
    try {
      await AsyncStorage.setItem('displayName', name);
    } catch (error) {
      console.error('Error storing name:', error);
    }
    router.replace('/Dashboard' as any);
  };

  return (
    <KeyboardAvoidingView 
      style={{ flex: 1 }} 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      enabled={true}
    >
      <LinearGradient colors={['#E0D2FF', '#FFF8E1']} style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
            <View style={styles.card}>
              <Text style={styles.questionText}>What should we call you?</Text>
              <TextInput
                style={styles.input}
                placeholder="Your name"
                placeholderTextColor={'#6b7280'}
                value={userName}
                onChangeText={setUserName}
                onSubmitEditing={handleNext}
              />
              <TouchableOpacity style={styles.button} onPress={handleNext}>
                <Text style={styles.buttonText}>Continue</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </SafeAreaView>
      </LinearGradient>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scrollContainer: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 16 },
  safeArea: { flex: 1, width: '100%', justifyContent: 'center', alignItems: 'center' },
  card: { width: '92%', maxWidth: 480, backgroundColor: Colors.whiteColor, borderRadius: 20, padding: 24 },
  questionText: { fontSize: 22, fontWeight: '700', color: '#374151', textAlign: 'center', marginBottom: 12 },
  input: { width: '100%', height: 48, borderColor: '#D1D5DB', borderWidth: 1.5, borderRadius: 12, paddingHorizontal: 16, backgroundColor: '#F9FAFB', color: '#111827' },
  button: { width: '100%', height: 48, backgroundColor: Colors.primaryDotColor, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginTop: 16 },
  buttonText: { color: Colors.whiteColor, fontSize: 16, fontWeight: '700' },
});

export default WelcomeScreen;
