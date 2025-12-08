import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  TextInput,
  Alert,
  ActivityIndicator,
  ScrollView,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiService } from '@/services/apiService';
import { useAuth } from '@/contexts/AuthContext';

interface SettingsModalProps {
  visible: boolean;
  onClose: () => void;
  userName?: string;
  userEmail?: string;
}

const SettingsModal: React.FC<SettingsModalProps> = ({
  visible,
  onClose,
  userName = 'User',
  userEmail = 'user@example.com',
}) => {
  const { updateUserName } = useAuth();
  const [activeTab, setActiveTab] = useState<'settings' | 'password'>('settings');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [editingName, setEditingName] = useState(false);
  const [newName, setNewName] = useState(userName);
  const [loading, setLoading] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);
  const [dimensions, setDimensions] = useState(Dimensions.get('window'));

  const isDesktop = dimensions.width >= 768;

  React.useEffect(() => {
    const subscription = Dimensions.addEventListener('change', ({ window }) => {
      setDimensions(window);
    });
    return () => subscription?.remove();
  }, []);

  // Calculate password strength
  const passwordStrength = useMemo(() => {
    if (!newPassword) return { score: 0, label: '', color: '#E0D2FF' };
    let score = 0;
    if (newPassword.length >= 6) score++;
    if (newPassword.length >= 10) score++;
    if (/[a-z]/.test(newPassword) && /[A-Z]/.test(newPassword)) score++;
    if (/[0-9]/.test(newPassword)) score++;
    if (/[^A-Za-z0-9]/.test(newPassword)) score++;

    if (score === 0) return { score: 0, label: '', color: '#E0D2FF', percent: 0 };
    if (score <= 2) return { score, label: 'Weak', color: '#FF6B6B', percent: 25 };
    if (score <= 3) return { score, label: 'Fair', color: '#FFA500', percent: 50 };
    if (score <= 4) return { score, label: 'Good', color: '#87CEEB', percent: 75 };
    return { score, label: 'Strong', color: '#28A745', percent: 100 };
  }, [newPassword]);

  const handleChangeName = async () => {
    console.log('🔵 [handleChangeName] Starting...');
    console.log('🔵 [handleChangeName] newName:', newName);
    console.log('🔵 [handleChangeName] userName:', userName);

    if (!newName.trim()) {
      console.log('🟡 [handleChangeName] Name is empty');
      Alert.alert('Error', 'Please enter a name');
      return;
    }

    if (newName === userName) {
      console.log('🟡 [handleChangeName] Name is same as current');
      Alert.alert('Info', 'New name is same as current name');
      setEditingName(false);
      return;
    }

    setLoading(true);
    console.log('🔵 [handleChangeName] Loading set to true');

    try {
      // Update the auth context with new name (this also calls the API)
      console.log('🔵 [handleChangeName] Calling updateUserName with:', newName.trim());
      await updateUserName(newName.trim());
      console.log('🟢 [handleChangeName] AuthContext updated');

      // Show success message
      setSuccessMessage(`✨ Name successfully updated to "${newName.trim()}"!`);
      setShowSuccess(true);
      console.log('🟢 [handleChangeName] Success message shown');

      // Auto-close success after 2 seconds
      setTimeout(() => {
        setShowSuccess(false);
      }, 2000);

      // Close editing mode
      setEditingName(false);

      Alert.alert('Success! 🎉', `Your name has been updated to "${newName.trim()}"`, [
        {
          text: 'Great!',
          onPress: () => {
            console.log('🔵 [handleChangeName] User confirmed success');
          },
        },
      ]);
    } catch (error: any) {
      console.error('🔴 [handleChangeName] Error caught:', error);
      console.error('🔴 [handleChangeName] Error message:', error.message);
      console.error('🔴 [handleChangeName] Error stack:', error.stack);
      Alert.alert('Error', error.message || 'Failed to change name');
      setNewName(userName);
    } finally {
      setLoading(false);
      console.log('🔵 [handleChangeName] Loading set to false');
    }
  };

  const handleChangePassword = async () => {
    console.log('🔵 [handleChangePassword] Starting password change...');

    // Validation
    if (!currentPassword.trim()) {
      console.log('🟡 [handleChangePassword] Current password is empty');
      Alert.alert('Error', 'Please enter your current password');
      return;
    }
    if (!newPassword.trim()) {
      console.log('🟡 [handleChangePassword] New password is empty');
      Alert.alert('Error', 'Please enter a new password');
      return;
    }
    if (newPassword.length < 6) {
      console.log('🟡 [handleChangePassword] New password too short');
      Alert.alert('Error', 'Password must be at least 6 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      console.log('🟡 [handleChangePassword] Passwords do not match');
      Alert.alert('Error', 'Passwords do not match');
      return;
    }

    setLoading(true);
    console.log('🔵 [handleChangePassword] Loading set to true');

    try {
      console.log('🔵 [handleChangePassword] Calling apiService.changePassword');
      await apiService.changePassword(newPassword);
      console.log('🟢 [handleChangePassword] Password changed successfully');

      // Show success message banner
      setSuccessMessage('🔐 Password successfully updated! Your account is now more secure.');
      setShowSuccess(true);
      console.log('🟢 [handleChangePassword] Success message shown');

      // Auto-close success after 3 seconds
      setTimeout(() => {
        setShowSuccess(false);
      }, 3000);

      // Clear form fields
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');

      // Switch back to settings tab
      setTimeout(() => {
        setActiveTab('settings');
      }, 1000);

      Alert.alert('Success! 🎉', 'Your password has been changed successfully!\n\nYour account is now secured with your new password.', [
        {
          text: 'Perfect!',
          onPress: () => {
            console.log('🔵 [handleChangePassword] User confirmed success');
          },
        },
      ]);
    } catch (error: any) {
      console.error('🔴 [handleChangePassword] Error caught:', error);
      console.error('🔴 [handleChangePassword] Error message:', error.message);
      Alert.alert('Error', error.message || 'Failed to change password');
    } finally {
      setLoading(false);
      console.log('🔵 [handleChangePassword] Loading set to false');
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={false}>
      <LinearGradient
        colors={['#D4C5F0', '#FFF8E1']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.container}
      >
        <SafeAreaView style={styles.safeArea}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' || Platform.OS === 'web' ? 'padding' : 'height'}
            style={{ flex: 1 }}
          >
            {/* Header */}
            <View style={[styles.header, { paddingHorizontal: isDesktop ? 40 : 20 }]}>
              <View>
                <Text style={styles.headerTitle}>⚙️ Settings</Text>
                <Text style={styles.headerSubtitle}>Manage your account</Text>
              </View>
              <TouchableOpacity
                onPress={onClose}
                style={styles.closeButton}
              >
                <Text style={styles.closeButtonText}>✕</Text>
              </TouchableOpacity>
            </View>

            {/* Success Message Banner */}
            {showSuccess && (
              <View style={[styles.successBanner, { marginHorizontal: isDesktop ? 40 : 16 }]}>
                <Text style={styles.successBannerEmoji}>✨</Text>
                <Text style={styles.successBannerText}>{successMessage}</Text>
              </View>
            )}

            {/* Tabs */}
            <View style={[styles.tabsContainer, { paddingHorizontal: isDesktop ? 40 : 20 }]}>
              <TouchableOpacity
                style={[styles.tab, activeTab === 'settings' && styles.activeTab]}
                onPress={() => setActiveTab('settings')}
              >
                <Text style={styles.tabIcon}>👤</Text>
                <Text
                  style={[
                    styles.tabText,
                    activeTab === 'settings' && styles.activeTabText,
                  ]}
                >
                  Profile
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.tab, activeTab === 'password' && styles.activeTab]}
                onPress={() => setActiveTab('password')}
              >
                <Text style={styles.tabIcon}>🔐</Text>
                <Text
                  style={[
                    styles.tabText,
                    activeTab === 'password' && styles.activeTabText,
                  ]}
                >
                  Security
                </Text>
              </TouchableOpacity>
            </View>

            {/* Content */}
            <ScrollView
              style={[styles.content, { paddingHorizontal: isDesktop ? 40 : 20 }]}
              contentContainerStyle={styles.contentContainer}
              showsVerticalScrollIndicator={false}
            >
              {activeTab === 'settings' ? (
                // Profile Tab
                <View style={styles.profileSection}>
                  {/* Profile Card */}
                  <View style={styles.profileCard}>
                    <Text style={styles.profileCardTitle}>Your Profile</Text>

                    {/* Name Card */}
                    <View style={styles.infoCard}>
                      <View style={styles.infoCardHeader}>
                        <Text style={styles.infoCardIcon}>📝</Text>
                        <Text style={styles.infoLabel}>Full Name</Text>
                      </View>
                      {editingName ? (
                        <View style={styles.editNameContainer}>
                          <TextInput
                            style={styles.editNameInput}
                            value={newName}
                            onChangeText={setNewName}
                            placeholder="Enter new name"
                            placeholderTextColor="#A5A6AB"
                            editable={!loading}
                          />
                          <TouchableOpacity
                            onPress={handleChangeName}
                            disabled={loading}
                            style={[styles.saveNameButton, loading && styles.disabledButton]}
                          >
                            {loading ? (
                              <ActivityIndicator color="#fff" size="small" />
                            ) : (
                              <Text style={styles.saveNameButtonText}>✓</Text>
                            )}
                          </TouchableOpacity>
                          <TouchableOpacity
                            onPress={() => {
                              setEditingName(false);
                              setNewName(userName);
                            }}
                            disabled={loading}
                            style={styles.cancelNameButton}
                          >
                            <Text style={styles.cancelNameButtonText}>✕</Text>
                          </TouchableOpacity>
                        </View>
                      ) : (
                        <View style={styles.nameDisplayContainer}>
                          <Text style={styles.infoValue}>{userName}</Text>
                          <TouchableOpacity
                            onPress={() => {
                              setEditingName(true);
                              setNewName(userName);
                            }}
                            style={styles.editButton}
                          >
                            <Text style={styles.editButtonText}>Edit</Text>
                          </TouchableOpacity>
                        </View>
                      )}
                    </View>

                    {/* Email Card */}
                    <View style={styles.infoCard}>
                      <View style={styles.infoCardHeader}>
                        <Text style={styles.infoCardIcon}>📧</Text>
                        <Text style={styles.infoLabel}>Email Address</Text>
                      </View>
                      <Text style={styles.infoValue}>{userEmail}</Text>
                      <Text style={styles.infoHint}>Verified & Secure</Text>
                    </View>
                  </View>
                </View>
              ) : (
                // Change Password Tab
                <View style={styles.passwordSection}>
                  <View style={styles.securityHeader}>
                    <Text style={styles.securityTitle}>🔐 Change Password</Text>
                    <Text style={styles.securityDesc}>
                      Keep your account secure by changing your password regularly
                    </Text>
                  </View>

                  {/* Current Password */}
                  <View style={styles.inputGroup}>
                    <View style={styles.labelContainer}>
                      <Text style={styles.label}>Current Password</Text>
                    </View>
                    <View style={styles.passwordInputWrapper}>
                      <Text style={styles.inputIcon}>🔒</Text>
                      <TextInput
                        placeholder="Enter current password"
                        placeholderTextColor="#A5A6AB"
                        secureTextEntry={!showCurrentPassword}
                        value={currentPassword}
                        onChangeText={setCurrentPassword}
                        style={styles.input}
                        editable={!loading}
                      />
                      <TouchableOpacity
                        onPress={() => setShowCurrentPassword(!showCurrentPassword)}
                        style={styles.eyeIcon}
                      >
                        <Text style={styles.eyeIconText}>
                          {showCurrentPassword ? '👁️' : '👁️‍🗨️'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  {/* New Password */}
                  <View style={styles.inputGroup}>
                    <View style={styles.labelContainer}>
                      <Text style={styles.label}>New Password</Text>
                    </View>
                    <View style={styles.passwordInputWrapper}>
                      <Text style={styles.inputIcon}>🔑</Text>
                      <TextInput
                        placeholder="Enter new password (min 6 characters)"
                        placeholderTextColor="#A5A6AB"
                        secureTextEntry={!showNewPassword}
                        value={newPassword}
                        onChangeText={setNewPassword}
                        style={styles.input}
                        editable={!loading}
                      />
                      <TouchableOpacity
                        onPress={() => setShowNewPassword(!showNewPassword)}
                        style={styles.eyeIcon}
                      >
                        <Text style={styles.eyeIconText}>
                          {showNewPassword ? '👁️' : '👁️‍🗨️'}
                        </Text>
                      </TouchableOpacity>
                    </View>

                    {/* Password Strength Meter */}
                    {newPassword && (
                      <View style={styles.strengthContainer}>
                        <View style={styles.strengthBarBg}>
                          <View
                            style={[
                              styles.strengthBar,
                              {
                                width: `${passwordStrength.percent || 0}%`,
                                backgroundColor: passwordStrength.color
                              }
                            ]}
                          />
                        </View>
                        <View style={styles.strengthLabelContainer}>
                          <Text style={styles.strengthLabel}>
                            Strength: <Text style={{ color: passwordStrength.color, fontWeight: '700' }}>
                              {passwordStrength.label}
                            </Text>
                          </Text>
                        </View>
                      </View>
                    )}
                  </View>

                  {/* Confirm Password */}
                  <View style={styles.inputGroup}>
                    <View style={styles.labelContainer}>
                      <Text style={styles.label}>Confirm Password</Text>
                      {newPassword && confirmPassword && newPassword === confirmPassword && (
                        <Text style={styles.matchHint}>✅ Passwords match</Text>
                      )}
                      {newPassword && confirmPassword && newPassword !== confirmPassword && (
                        <Text style={styles.mismatchHint}>❌ Passwords don't match</Text>
                      )}
                    </View>
                    <View style={styles.passwordInputWrapper}>
                      <Text style={styles.inputIcon}>✔️</Text>
                      <TextInput
                        placeholder="Confirm new password"
                        placeholderTextColor="#A5A6AB"
                        secureTextEntry={!showConfirmPassword}
                        value={confirmPassword}
                        onChangeText={setConfirmPassword}
                        style={styles.input}
                        editable={!loading}
                      />
                      <TouchableOpacity
                        onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                        style={styles.eyeIcon}
                      >
                        <Text style={styles.eyeIconText}>
                          {showConfirmPassword ? '👁️' : '👁️‍🗨️'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  {/* Tips */}
                  <View style={styles.tipsCard}>
                    <Text style={styles.tipsTitle}>💡 Password Tips</Text>
                    <Text style={styles.tipItem}>• Use a mix of uppercase and lowercase letters</Text>
                    <Text style={styles.tipItem}>• Include numbers and special characters</Text>
                    <Text style={styles.tipItem}>• Make it at least 8 characters long</Text>
                    <Text style={styles.tipItem}>• Don't use common words or patterns</Text>
                  </View>

                  {/* Change Password Button */}
                  <TouchableOpacity
                    onPress={handleChangePassword}
                    disabled={loading}
                    style={[styles.changePasswordButton, loading && styles.disabledButton]}
                  >
                    {loading ? (
                      <ActivityIndicator color="#fff" size="small" />
                    ) : (
                      <Text style={styles.changePasswordButtonText}>🔐 Update Password</Text>
                    )}
                  </TouchableOpacity>
                </View>
              )}
              <View style={{ height: isDesktop ? 40 : 60 }} />
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </LinearGradient>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(224, 210, 255, 0.3)',
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#4B306F',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#8B5FA8',
    fontWeight: '500',
  },
  successBanner: {
    backgroundColor: '#D4EDDA',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginVertical: 14,
    borderLeftWidth: 5,
    borderLeftColor: '#28A745',
    shadowColor: '#28A745',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 5,
    flexDirection: 'row',
    alignItems: 'center',
  },
  successBannerEmoji: {
    fontSize: 20,
    marginRight: 10,
  },
  successBannerText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#155724',
    flex: 1,
  },
  closeButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(224, 210, 255, 0.5)',
    shadowColor: '#8B5FA8',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  closeButtonText: {
    fontSize: 22,
    color: '#8B5FA8',
    fontWeight: '700',
  },
  tabsContainer: {
    flexDirection: 'row',
    borderBottomWidth: 2,
    borderBottomColor: 'rgba(224, 210, 255, 0.3)',
    paddingHorizontal: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  tab: {
    flex: 1,
    paddingVertical: 16,
    paddingHorizontal: 12,
    borderBottomWidth: 4,
    borderBottomColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  activeTab: {
    borderBottomColor: '#B67BD7',
  },
  tabIcon: {
    fontSize: 18,
  },
  tabText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#A5A6AB',
  },
  activeTabText: {
    color: '#B67BD7',
    fontWeight: '700',
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    flexGrow: 1,
    maxWidth: 800,
    alignSelf: 'center',
    width: '100%',
  },
  profileSection: {
    marginTop: 16,
  },
  profileCard: {
    marginBottom: 20,
  },
  profileCardTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#4B306F',
    marginBottom: 16,
    paddingHorizontal: 4,
  },
  infoCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    borderRadius: 18,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1.5,
    borderColor: 'rgba(224, 210, 255, 0.4)',
    shadowColor: '#B67BD7',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  infoCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    gap: 10,
  },
  infoCardIcon: {
    fontSize: 22,
  },
  infoLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#A5A6AB',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  infoValue: {
    fontSize: 17,
    fontWeight: '700',
    color: '#4B306F',
    lineHeight: 24,
  },
  infoHint: {
    fontSize: 12,
    color: '#B67BD7',
    fontWeight: '600',
    marginTop: 6,
  },
  accountStatusCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
    borderRadius: 18,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1.5,
    borderColor: 'rgba(182, 123, 215, 0.2)',
    shadowColor: '#B67BD7',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  statusHeader: {
    marginBottom: 16,
    borderBottomWidth: 2,
    borderBottomColor: 'rgba(182, 123, 215, 0.2)',
    paddingBottom: 12,
  },
  statusTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#4B306F',
  },
  statusItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    marginBottom: 14,
  },
  statusDot: {
    fontSize: 20,
    marginTop: 2,
  },
  statusTextWrapper: {
    flex: 1,
  },
  statusLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: '#4B306F',
    marginBottom: 4,
  },
  statusDesc: {
    fontSize: 13,
    color: '#8B5FA8',
    fontWeight: '500',
    lineHeight: 18,
  },
  passwordSection: {
    marginTop: 16,
  },
  securityHeader: {
    marginBottom: 24,
    paddingBottom: 16,
    borderBottomWidth: 2,
    borderBottomColor: 'rgba(182, 123, 215, 0.2)',
  },
  securityTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#4B306F',
    marginBottom: 10,
  },
  securityDesc: {
    fontSize: 14,
    color: '#8B5FA8',
    fontWeight: '500',
    lineHeight: 22,
  },
  inputGroup: {
    marginBottom: 22,
  },
  labelContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: '#4B306F',
  },
  matchHint: {
    fontSize: 12,
    color: '#28A745',
    fontWeight: '600',
  },
  mismatchHint: {
    fontSize: 12,
    color: '#FF6B6B',
    fontWeight: '600',
  },
  passwordInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F4EBFF',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#E0D2FF',
    paddingHorizontal: 14,
    height: 50,
    shadowColor: '#B67BD7',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  inputIcon: {
    fontSize: 18,
    marginRight: 10,
  },
  input: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 15,
    color: '#4B306F',
    fontWeight: '600',
  },
  eyeIcon: {
    paddingHorizontal: 8,
    paddingVertical: 10,
  },
  eyeIconText: {
    fontSize: 18,
  },
  strengthContainer: {
    marginTop: 12,
    gap: 10,
  },
  strengthBarBg: {
    height: 8,
    backgroundColor: '#E0D2FF',
    borderRadius: 6,
    overflow: 'hidden',
    shadowColor: '#B67BD7',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  strengthBar: {
    height: '100%',
    borderRadius: 6,
  },
  strengthLabelContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  strengthLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#8B5FA8',
  },
  tipsCard: {
    backgroundColor: 'rgba(255, 193, 7, 0.08)',
    borderRadius: 14,
    padding: 16,
    marginVertical: 24,
    borderLeftWidth: 4,
    borderLeftColor: '#FFC107',
    borderWidth: 1,
    borderColor: 'rgba(255, 193, 7, 0.2)',
  },
  tipsTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#4B306F',
    marginBottom: 12,
  },
  tipItem: {
    fontSize: 13,
    color: '#4B306F',
    fontWeight: '500',
    marginBottom: 8,
    lineHeight: 18,
  },
  disabledButton: {
    opacity: 0.6,
  },
  changePasswordButton: {
    backgroundColor: '#B67BD7',
    borderRadius: 14,
    paddingVertical: 18,
    alignItems: 'center',
    marginTop: 32,
    marginBottom: 30,
    shadowColor: '#B67BD7',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  changePasswordButtonText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 18,
    letterSpacing: 0.5,
  },
  editNameContainer: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
  editNameInput: {
    flex: 1,
    backgroundColor: '#F4EBFF',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E0D2FF',
    paddingVertical: 12,
    paddingHorizontal: 14,
    fontSize: 15,
    color: '#4B306F',
    fontWeight: '600',
  },
  saveNameButton: {
    backgroundColor: '#B67BD7',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 16,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 44,
    shadowColor: '#B67BD7',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  saveNameButtonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
  cancelNameButton: {
    backgroundColor: 'rgba(165, 166, 171, 0.15)',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 44,
    borderWidth: 1,
    borderColor: 'rgba(165, 166, 171, 0.3)',
  },
  cancelNameButtonText: {
    color: '#8B5FA8',
    fontWeight: '600',
    fontSize: 16,
  },
  nameDisplayContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  editButton: {
    backgroundColor: 'rgba(182, 123, 215, 0.12)',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderWidth: 1.5,
    borderColor: 'rgba(182, 123, 215, 0.3)',
    shadowColor: '#B67BD7',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  editButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#B67BD7',
  },
});

export default SettingsModal;
