import React, { useRef, useState, useEffect, useMemo } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Animated,
  Modal,
  ScrollView,
  Dimensions,
  Image
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons, Ionicons, FontAwesome5 } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import SettingsModal from '../components/SettingsModal';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiService } from '../services/apiService';
import { useResponsiveDimensions } from '../hooks/useResponsiveDimensions';
import ChatUI from '../components/ChatUI';
import ProtectedRoute from '../components/ProtectedRoute';
import { renderInlineFormattedText } from '../utils/markdownRenderer';

import ZenMode from './ZenMode';

// --- Constants & Utilities ---

const COLORS = {
  bgGradientStart: '#FDF4FF', // Soft Pink/Purple
  bgGradientEnd: '#FFF8F0',   // Soft Cream
  primaryPurple: '#9370DB',   // Softer Medium Purple (was #8B5CF6)
  secondaryPurple: '#C4B5FD', // Lighter Lavender (was #A78BFA)
  accentBlue: '#818CF8',
  textDark: '#1F2937',
  textLight: '#6B7280',
  white: '#FFFFFF',
};

const randomSessionId = () => Math.random().toString(36).slice(2, 14) + '-' + Math.random().toString(36).slice(2, 8);

const responsiveFontSize = (baseSize: number, width: number) => {
  const scale = Math.max(0.85, Math.min(width / 375, 1.35));
  return Math.round(baseSize * scale);
};

// --- Components ---

// ---------- Report parsing + render helpers ----------
const normalizeReport = (resp: any): { name: string; content: string }[] => {
  if (!resp) return [];
  if (typeof resp === 'string') return [{ name: 'Report', content: resp }];
  if (Array.isArray(resp)) {
    return resp.map((it: any) => ({ name: it?.name || 'Item', content: String(it?.content || '') }));
  }
  if (resp.report && Array.isArray(resp.report)) {
    return resp.report.map((it: any) => ({ name: it?.name || 'Item', content: String(it?.content || '') }));
  }
  if (resp.data && Array.isArray(resp.data)) return resp.data.map((it: any) => ({ name: it?.name || 'Item', content: String(it?.content || '') }));
  if (resp.response && typeof resp.response === 'string') return [{ name: resp.name || 'Report', content: resp.response }];
  return [{ name: resp.name || 'Report', content: String(resp) }];
};

const renderAgentContent = (agentName: string, content: string, stylesObj: any, keyPrefix = ''): React.ReactNode => {
  const lines = content.split('\n');
  const children: React.ReactNode[] = [];
  let listBuffer: { type: 'bullet' | 'number'; items: string[] } | null = null;
  let localIndex = 0;

  const flushList = () => {
    if (!listBuffer) return;
    const listNodes = listBuffer.items.map((it, i) => {
      const isNumber = listBuffer!.type === 'number';
      return (
        <View key={`${keyPrefix}-li-${localIndex++}-${i}`} style={{ flexDirection: 'row', marginBottom: 8, marginLeft: 8 }}>
          <Text style={{ marginRight: 10, fontWeight: '700', fontSize: 16 }}>
            {isNumber ? `${i + 1}.` : '•'}
          </Text>
          <Text style={[stylesObj.reportText, { flex: 1 }]}>{renderInlineFormattedText(it.trim(), stylesObj.reportText, `${keyPrefix}-li-${i}`)}</Text>
        </View>
      );
    });
    children.push(...listNodes);
    listBuffer = null;
  };

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i].replace(/\r/g, '');
    const line = raw.trim();
    if (!line) {
      flushList();
      children.push(<View key={`${keyPrefix}-sp-${localIndex++}`} style={{ height: 8 }} />);
      continue;
    }

    if (/^\*\*.+\*\*$/.test(line)) {
      flushList();
      const inner = line.replace(/^\*\*|\*\*$/g, '').trim();
      children.push(
        <View key={`${keyPrefix}-h-${localIndex++}`} style={{ marginTop: 12, marginBottom: 8 }}>
          <Text style={stylesObj.reportHeader}>{inner}</Text>
        </View>
      );
      continue;
    }

    if (/^.+:\s*$/.test(line)) {
      flushList();
      const headerText = line.replace(/:$/, '').trim();
      children.push(
        <Text key={`${keyPrefix}-sub-${localIndex++}`} style={[stylesObj.reportHeader, { fontSize: 18, marginTop: 10, marginBottom: 6 }]}>{headerText}</Text>
      );
      continue;
    }

    if (/^[-•*]\s+/.test(line)) {
      const item = line.replace(/^[-•*]\s+/, '');
      if (!listBuffer) listBuffer = { type: 'bullet', items: [] };
      listBuffer.items.push(item);
      continue;
    }

    if (/^\d+\.\s+/.test(line)) {
      const match = line.match(/^(\d+)\.\s+(.*)/);
      if (match) {
        const number = match[1];
        const title = match[2];
        flushList();
        children.push(
          <View key={`${keyPrefix}-num-${localIndex++}`} style={{ marginBottom: 12, marginTop: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
              <Text style={{ fontWeight: '700', fontSize: 17, marginRight: 8, color: '#4B306F' }}>{number}.</Text>
              <Text style={{ fontWeight: '700', fontSize: 17, color: '#4B306F', flex: 1 }}>
                {renderInlineFormattedText(title, stylesObj.reportText, `${keyPrefix}-num-title-${number}`)}
              </Text>
            </View>
          </View>
        );
        continue;
      }
    }

    flushList();
    children.push(
      <Text key={`${keyPrefix}-p-${localIndex++}`} style={[stylesObj.reportText, { marginBottom: 12 }]}>
        {renderInlineFormattedText(line, stylesObj.reportText, `${keyPrefix}-p-inner-${localIndex}`)}
      </Text>
    );
  }
  flushList();

  return (
    <View key={`${keyPrefix}-agent-${agentName}`} style={{ marginBottom: 16 }}>
      <Text style={[stylesObj.reportHeader, { fontSize: 18 }]}>{agentName}</Text>
      <View style={{ marginTop: 6 }}>{children}</View>
    </View>
  );
};

export const buildReportNodes = (response: any, stylesObj = styles): React.ReactNode[] => {
  const normalized = normalizeReport(response);
  if (!normalized || normalized.length === 0) return [<Text key="empty" style={styles.reportText}>No report content found.</Text>];
  const therapist = normalized.find(r => r.name === 'TherapistAgent' || r.name.toLowerCase().includes('therapist'));
  const nodes: React.ReactNode[] = [];

  if (therapist) {
    nodes.push(renderAgentContent('Therapist', therapist.content, stylesObj, 'therapist'));
    normalized.filter(r => r !== therapist).forEach((r, idx) => {
      nodes.push(renderAgentContent(r.name || `Agent-${idx + 1}`, r.content || '', stylesObj, `agent-${idx}`));
    });
    return nodes;
  }
  normalized.forEach((r, i) => nodes.push(renderAgentContent(r.name || `Agent-${i + 1}`, r.content || '', stylesObj, `agent-${i}`)));
  return nodes;
};

// 1. Dashboard Chat (Therapist/Daily Zen)
const DashboardChat = ({ user, onQuit }: { user: any; onQuit: () => void }) => {
  const [input, setInput] = useState('');
  const [sessionId, setSessionId] = useState('');
  const [conversation, setConversation] = useState<{ ai?: string; user?: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportData, setReportData] = useState<any>(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [chatEnded, setChatEnded] = useState(false);
  const dimensions = useResponsiveDimensions();
  const isMountedRef = useRef(true);
  const isDesktop = dimensions.width >= 768;

  useEffect(() => {
    return () => { isMountedRef.current = false; };
  }, []);

  useEffect(() => {
    const initializeSession = async () => {
      try {
        const savedSessionId = await AsyncStorage.getItem('sessionId');
        const savedConversation = await AsyncStorage.getItem('chatHistory');
        const savedQuestionIndex = await AsyncStorage.getItem('questionIndex');

        if (savedSessionId && savedConversation) {
          try {
            const parsedConversation = JSON.parse(savedConversation);
            if (!Array.isArray(parsedConversation) || parsedConversation.length === 0) throw new Error('Invalid conversation format');
            if (isMountedRef.current) {
              setSessionId(savedSessionId);
              setConversation(parsedConversation);
              const questionIdx = savedQuestionIndex ? parseInt(savedQuestionIndex) : 0;
              setQuestionIndex((isNaN(questionIdx) || questionIdx < 0 || questionIdx > 10) ? 0 : questionIdx);
            }
          } catch (parseError) {
            const newSessionId = randomSessionId();
            setSessionId(newSessionId);
            await AsyncStorage.setItem('sessionId', newSessionId);
            setConversation([{ ai: `Hi ${user?.name?.split(' ')[0] || ''}, How is your day today?` }]);
            setQuestionIndex(0);
          }
        } else {
          const newSessionId = randomSessionId();
          setSessionId(newSessionId);
          await AsyncStorage.setItem('sessionId', newSessionId);
          setConversation([{ ai: `Hi ${user?.name?.split(' ')[0] || ''}, How is your day today?` }]);
          setQuestionIndex(0);
        }
      } catch (error) {
        const newSessionId = randomSessionId();
        setSessionId(newSessionId);
        setConversation([{ ai: `Hi ${user?.name?.split(' ')[0] || ''}, How is your day today?` }]);
        setQuestionIndex(0);
      }
    };
    initializeSession();
  }, [user?.name]);

  useEffect(() => {
    if (conversation.length <= 1) return;
    const saveSessionData = async () => {
      try {
        const recentConversation = conversation.slice(-20);
        await AsyncStorage.setItem('chatHistory', JSON.stringify(recentConversation));
        await AsyncStorage.setItem('questionIndex', questionIndex.toString());
      } catch (error) { console.error('Error saving session:', error); }
    };
    const timer = setTimeout(saveSessionData, 2000);
    return () => clearTimeout(timer);
  }, [conversation, questionIndex]);

  const handleSend = async () => {
    if (!input.trim() || loading || completed) return;
    const userMessage = input.trim();
    setConversation(prev => [...prev, { user: userMessage }]);
    setInput('');
    setLoading(true);

    try {
      const token = await AsyncStorage.getItem('authToken');
      const userName = user?.name?.split(' ')[0] || '';
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000);

      const reply = await apiService.chat(userMessage, userName, questionIndex, token || undefined, sessionId);
      clearTimeout(timeoutId);
      console.log('🔍 [Dashboard] Raw Reply:', JSON.stringify(reply));

      const aiText = reply?.response || reply?.message || '...';
      console.log('🔍 [Dashboard] Parsed AI Text:', aiText);

      if (isMountedRef.current) {
        setConversation(prev => {
          console.log('🔍 [Dashboard] Updating conversation. Prev length:', prev.length);
          return [...prev, { ai: aiText }];
        });
        const nextIndex = questionIndex + 1;
        setQuestionIndex(nextIndex);

        if (nextIndex >= 10) {
          try {
            await apiService.saveChat({
              conversation: [...conversation, { user: userMessage }, { ai: aiText }],
              session_id: sessionId,
              token: token || ''
            });
          } catch (e) { console.error('Save failed', e); }
          setCompleted(true);
        }
      }
    } catch (e: any) {
      if (isMountedRef.current) {
        let errorMsg = 'Connection error. Please try again.';
        if (e?.message?.includes('timeout')) errorMsg = 'Request took too long. Please check your connection.';
        else if (e?.status === 401) errorMsg = 'Session expired. Please log in again.';
        setConversation(prev => [...prev, { ai: errorMsg }]);
      }
    } finally {
      if (isMountedRef.current) setLoading(false);
    }
  };

  const handleEndChat = async () => {
    if (!sessionId) return;
    setReportLoading(true);
    try {
      const token = await AsyncStorage.getItem('authToken');
      await apiService.saveChat({
        conversation: conversation,
        name: `Chat_${new Date().toISOString()}`,
        session_id: sessionId,
        token: token || ''
      });
      const result = await apiService.generateReport({ token: token || '' });
      if (!result) throw new Error('Empty response');

      if (isMountedRef.current) {
        const reportText = typeof result === 'string'
          ? result
          : (result?.report || result?.message || result?.response || JSON.stringify(result));

        setReportData(reportText);
        setShowReportModal(true);
        setReportLoading(false);
      }
    } catch (e: any) {
      if (isMountedRef.current) {
        setReportData('Error generating report. Please try again.');
        setShowReportModal(true);
        setReportLoading(false);
      }
    }
  };

  const handleQuit = async () => {
    try {
      await AsyncStorage.removeItem('sessionId');
      await AsyncStorage.removeItem('chatHistory');
      await AsyncStorage.removeItem('questionIndex');
    } catch (error) { console.error(error); }
    onQuit();
  };

  const memoReport = useMemo(() => reportData ? buildReportNodes(reportData) : null, [reportData]);

  return (
    <LinearGradient colors={[COLORS.bgGradientStart, COLORS.bgGradientEnd]} style={styles.gradientBg}>
      <SafeAreaView style={{ flex: 1 }}>
        <View style={{ flex: 1, maxWidth: isDesktop ? 900 : '100%', alignSelf: 'center', width: '100%' }}>
          <View style={styles.headerContainer}>
            <Text style={[styles.headerTitle, { fontSize: isDesktop ? 28 : 24 }]}>Daily Zen Chat</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {!chatEnded && conversation.length >= 2 && (
                <TouchableOpacity onPress={() => { setChatEnded(true); }} style={styles.endChatButton}>
                  <Text style={styles.endChatText}>End Chat</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity onPress={handleQuit} style={styles.backButton}>
                <Text style={styles.backButtonText}>Back</Text>
              </TouchableOpacity>
            </View>
          </View>
          <ChatUI
            conversation={conversation}
            onSend={handleSend}
            input={input}
            setInput={setInput}
            loading={loading}
            completed={completed}
            placeholder={completed ? 'Chat completed' : 'Type your reply...'}
          >
            {chatEnded && (
              <View style={{ position: 'absolute', bottom: isDesktop ? 120 : 110, left: 0, right: 0, alignItems: 'center' }}>
                <TouchableOpacity onPress={handleEndChat} disabled={reportLoading} style={[styles.reportButton, { paddingVertical: 16, paddingHorizontal: 32, borderRadius: 20 }]}>
                  {reportLoading ? <ActivityIndicator color="#fff" size={20} /> : <Text style={{ color: '#fff', fontWeight: '800', fontSize: 17 }}>Generate Report</Text>}
                </TouchableOpacity>
              </View>
            )}
          </ChatUI>
        </View>
      </SafeAreaView>
      <Modal visible={showReportModal} animationType="slide" transparent onRequestClose={() => setShowReportModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxWidth: isDesktop ? 900 : '100%', maxHeight: isDesktop ? '90%' : '92%' }]}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>📋 Therapist Report</Text>
                <Text style={{ fontSize: 13, color: '#888', marginTop: 4 }}>Your personalized mental health analysis</Text>
              </View>
              <TouchableOpacity onPress={() => setShowReportModal(false)} style={styles.modalCloseButton}>
                <Text style={styles.modalCloseText}>✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalBody} contentContainerStyle={{ paddingBottom: 32 }}>
              {reportData ? <View style={{ backgroundColor: '#fff', borderRadius: 12, padding: 4 }}>{memoReport}</View> : <Text style={styles.reportText}>No report data available.</Text>}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </LinearGradient>
  );
};

// 2. Study Buddy Modal
const StudyBuddyModal = ({ visible, onClose, onFinish }: { visible: boolean; onClose: () => void; onFinish: (data: { exam: string, subjects: string }) => void }) => {
  const [step, setStep] = useState(1);
  const [exam, setExam] = useState('');
  const [subjects, setSubjects] = useState('');
  const dimensions = useResponsiveDimensions();
  const isDesktop = dimensions.width >= 768;

  const handleNext = () => {
    if (step === 1 && exam.trim()) {
      setStep(2);
    } else if (step === 2 && subjects.trim()) {
      onFinish({ exam, subjects });
      setStep(1); setExam(''); setSubjects('');
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { maxWidth: isDesktop ? 600 : '90%' }]}>
          <View style={styles.modalHeader}>
            <View>
              <Text style={styles.modalTitle}>📚 Study Buddy</Text>
              <Text style={{ fontSize: 13, color: '#888', marginTop: 4 }}>Tell us about your goals</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.modalCloseButton}>
              <Text style={styles.modalCloseText}>✕</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.modalBody}>
            {step === 1 ? (
              <>
                <Text style={[styles.reportText, { fontWeight: '600' }]}>1. What exam are you preparing for? (Or which class are you in?)</Text>
                <TextInput
                  style={[styles.inputBox, { padding: 16, borderRadius: 12, borderWidth: 1, marginTop: 12, fontSize: 16 }]}
                  placeholder="e.g., SAT, Grade 10, Medical Finals..."
                  placeholderTextColor="#B8A6D4"
                  value={exam}
                  onChangeText={setExam}
                />
              </>
            ) : (
              <>
                <Text style={[styles.reportText, { fontWeight: '600' }]}>2. What subjects are you strong in?</Text>
                <TextInput
                  style={[styles.inputBox, { padding: 16, borderRadius: 12, borderWidth: 1, marginTop: 12, fontSize: 16 }]}
                  placeholder="e.g., Math, Physics, History..."
                  placeholderTextColor="#B8A6D4"
                  value={subjects}
                  onChangeText={setSubjects}
                />
              </>
            )}
            <TouchableOpacity onPress={handleNext} style={[styles.sendBtn, { marginTop: 24, borderRadius: 16, paddingVertical: 14 }]}>
              <Text style={styles.sendTxt}>{step === 1 ? 'Next' : 'Finish'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

// 3. Study Buddy Chat
const StudyBuddyChat = ({ user, onQuit, studyContext }: { user: any; onQuit: () => void; studyContext: { exam: string; subjects: string } }) => {
  const [input, setInput] = useState('');
  const [conversation, setConversation] = useState<{ ai?: string; user?: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const dimensions = useResponsiveDimensions();
  const [sessionId, setSessionId] = useState('');
  const isMountedRef = useRef(true);
  const isDesktop = dimensions.width >= 768;

  useEffect(() => { return () => { isMountedRef.current = false; }; }, []);

  useEffect(() => {
    const newSessionId = randomSessionId();
    setSessionId(newSessionId);
    const userName = user?.name?.split(' ')[0] || 'there';
    const contextMsg = studyContext.exam ? ` I see you're preparing for ${studyContext.exam}.` : '';
    setConversation([{ ai: `Hi ${userName}, I am your Zen Study Guide.${contextMsg} How can I help you study today?` }]);
  }, [studyContext]);

  const handleSend = async () => {
    if (!input.trim() || loading) return;
    const userMessage = input.trim();
    setConversation(prev => [...prev, { user: userMessage }]);
    setInput('');
    setLoading(true);

    try {
      const userName = user?.name?.split(' ')[0] || '';
      const reply = await apiService.studyBuddyChat(userMessage, userName, studyContext.exam || '', studyContext.subjects || '', undefined, sessionId);
      const aiText = reply?.response || reply?.message || '...';
      if (isMountedRef.current) setConversation(prev => [...prev, { ai: aiText }]);
    } catch (e: any) {
      if (isMountedRef.current) {
        let errorMsg = "Sorry, I'm having trouble connecting. Please try again.";
        if (e?.message?.includes('timeout')) errorMsg = "Request took too long. Please check your connection.";
        setConversation(prev => [...prev, { ai: errorMsg }]);
      }
    } finally {
      if (isMountedRef.current) setLoading(false);
    }
  };

  return (
    <LinearGradient colors={['#EDE3FF', '#F3E8FF', '#FFF1E6']} locations={[0, 0.35, 1]} style={styles.gradientBg}>
      <SafeAreaView style={{ flex: 1 }}>
        {/* Outer Header */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, paddingVertical: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: '#6D5DF6', justifyContent: 'center', alignItems: 'center' }}>
              <MaterialIcons name="self-improvement" size={20} color="#FFF" />
            </View>
            <View>
              <Text style={{ fontSize: 15, fontWeight: '700', color: '#4B306F' }}>Daily Zen</Text>
              <Text style={{ fontSize: 10, color: '#6B7280', fontWeight: '500' }}>Mindful AI • Always here</Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            <TouchableOpacity>
              <Ionicons name="time-outline" size={24} color="#6D5DF6" />
            </TouchableOpacity>
            <TouchableOpacity onPress={onQuit} style={{ backgroundColor: '#FFF', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 }}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: '#4B306F' }}>End Chat</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Main Card Area */}
        {/* Main Card Area */}
        <View style={{ flex: 1, paddingHorizontal: isDesktop ? 48 : 16, paddingBottom: 16 }}>
          <View style={styles.chatCard}>
            <View style={styles.headerContainer}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: '#6D5DF6', justifyContent: 'center', alignItems: 'center' }}>
                  <Ionicons name="school-outline" size={24} color="#FFF" />
                </View>
                <View>
                  <Text style={[styles.headerTitle, { fontSize: 20, marginBottom: 2 }]}>Zen Study Guide</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#22C55E' }} />
                    <Text style={{ fontSize: 11, fontWeight: '700', color: '#6D5DF6', letterSpacing: 0.5 }}>AI TUTOR ACTIVE</Text>
                  </View>
                </View>
              </View>
            </View>
            <ChatUI conversation={conversation} onSend={handleSend} input={input} setInput={setInput} loading={loading} />
          </View>
        </View>

        {/* Visual Bottom Nav Removed */}
      </SafeAreaView>
    </LinearGradient>
  );
};


// 4. New Dashboard Home (Grid Layout)
const DashboardHome = ({ user, onStartChat, onStartStudyBuddy }: { user: any; onStartChat: () => void; onStartStudyBuddy: () => void }) => {
  const router = require('expo-router').router;
  const { logout } = useAuth();
  const dimensions = useResponsiveDimensions();
  const isDesktop = dimensions.width >= 1024;
  const isTablet = dimensions.width >= 768 && dimensions.width < 1024;
  const [pulseAnim] = useState(new Animated.Value(1));
  const [buttonScale] = useState(new Animated.Value(1)); // New animation for Open Guide button
  const [activeTab, setActiveTab] = useState('home');
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.05, duration: 1000, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 1000, useNativeDriver: true })
      ])
    ).start();
  }, []);

  // Rotating Quotes Logic
  const quotes = [
    { text: "Peace comes from within. Do not seek it without.", author: "Buddha" },
    { text: "The mind is everything. What you think you become.", author: "Buddha" },
    { text: "Smile, breathe and go slowly.", author: "Thich Nhat Hanh" },
    { text: "Act without expectation.", author: "Lao Tzu" },
    { text: "Happiness depends upon ourselves.", author: "Aristotle" }
  ];
  const [currentQuoteIndex, setCurrentQuoteIndex] = useState(0);
  const [fadeAnim] = useState(new Animated.Value(1));

  useEffect(() => {
    const interval = setInterval(() => {
      Animated.sequence([
        Animated.timing(fadeAnim, { toValue: 0, duration: 500, useNativeDriver: true }),
        Animated.delay(100),
        Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true })
      ]).start();

      setTimeout(() => {
        setCurrentQuoteIndex((prev) => (prev + 1) % quotes.length);
      }, 500); // Change quote halfway through fade
    }, 6000); // Change every 6 seconds

    return () => clearInterval(interval);
  }, []);

  // Status Cards Data
  const statusItems = [
    { icon: 'spa', label: 'Meditation', value: '10 min', color: '#FBCFE8', iconColor: '#DB2777', progress: 0.5 },
    { icon: 'water-drop', label: 'Hydration', value: '4/8 cups', color: '#BAE6FD', iconColor: '#0284C7', progress: 0.5 },
    { icon: 'directions-walk', label: 'Steps', value: '2,430', color: '#BBF7D0', iconColor: '#16A34A', progress: 0.25 },
    { icon: 'nightlight-round', label: 'Sleep', value: '7h 20m', color: '#FED7AA', iconColor: '#EA580C', progress: 0.9 },
  ];

  return (
    <View style={{ flex: 1 }}>
      {activeTab === 'home' && (
        <LinearGradient
          colors={[COLORS.bgGradientStart, COLORS.bgGradientEnd]}
          style={styles.gradientBg}
        >
          <SafeAreaView style={{ flex: 1 }}>
            <ScrollView contentContainerStyle={{ paddingBottom: 100 }}>
              <View style={styles.container}>

                {/* Top Pill Header & Logout */}
                <View style={{ marginBottom: 24 }}>
                  <View style={styles.topPill}>
                    <Text style={styles.topPillText}>ZENARK</Text>
                    <MaterialIcons name="spa" size={14} color={COLORS.primaryPurple} />
                  </View>

                  <TouchableOpacity
                    onPress={() => logout().then(() => router.replace('/(auth)/Login'))}
                    style={{
                      position: 'absolute',
                      right: 0,
                      top: 0,
                      width: 40,
                      height: 40,
                      borderRadius: 20,
                      backgroundColor: '#FFF',
                      justifyContent: 'center',
                      alignItems: 'center',
                      shadowColor: '#000',
                      shadowOffset: { width: 0, height: 2 },
                      shadowOpacity: 0.05,
                      shadowRadius: 4,
                      elevation: 2
                    }}
                  >
                    <MaterialIcons name="logout" size={20} color={COLORS.primaryPurple} />
                  </TouchableOpacity>
                </View>

                {/* Main Header / Greeting */}
                <View style={styles.greetingContainer}>
                  <View>
                    <Text style={styles.greetingTitle}>Good Morning, {user?.name?.split(' ')[0] || 'Zen User'}</Text>
                    <Text style={styles.greetingSubtitle}>Ready to find your balance today? Here is your daily overview.</Text>
                  </View>


                  {/* Streak Pill */}
                  <View style={styles.streakPill}>
                    <Ionicons name="flame" size={20} color="#F59E0B" />
                    <View style={{ marginLeft: 8 }}>
                      <Text style={styles.streakLabel}>STREAK</Text>
                      <Text style={styles.streakValue}>5 Days</Text>
                    </View>
                  </View>
                </View>

                {/* Main Content Grid */}
                <View style={[styles.gridContainer, isDesktop ? { flexDirection: 'row' } : { flexDirection: 'column' }]}>

                  {/* Left Column: Daily Zen Chat */}
                  <TouchableOpacity
                    activeOpacity={0.9}
                    onPress={onStartChat}
                    style={[styles.bigCard, isDesktop ? { flex: 1 } : { width: '100%', aspectRatio: 1.4 }]}
                  >
                    <LinearGradient
                      colors={['#C4B5FD', '#8B5CF6']} // Softer gradient start
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={[styles.cardGradient, { paddingBottom: 48 }]}
                    >
                      <View style={styles.cardHeader}>
                        <View style={styles.iconBox}>
                          <Ionicons name="chatbubbles-outline" size={24} color="#FFF" />
                        </View>
                        <View style={styles.pillLabel}>
                          <Text style={styles.pillLabelText}>FEATURED</Text>
                        </View>
                      </View>

                      <View style={styles.cardContent}>
                        <Text style={styles.cardTitle}>Daily Zen Chat</Text>
                        <Text style={styles.cardDesc}>Clear your mind. Start a conversation with your AI companion for mental clarity and focus.</Text>

                        <Animated.View style={[styles.premiumButton, { transform: [{ scale: pulseAnim }] }]}>
                          <Text style={[styles.premiumButtonText, { color: '#8B5CF6' }]}>Start Zen Chat</Text>
                          <View style={[styles.premiumButtonIcon, { backgroundColor: '#8B5CF6' }]}>
                            <Ionicons name="arrow-forward" size={14} color="#FFF" />
                          </View>
                        </Animated.View>
                      </View>
                    </LinearGradient>
                  </TouchableOpacity>

                  {/* Right Column: Stacked Cards */}
                  <View style={[styles.rightColumn, isDesktop ? { flex: 1 } : { width: '100%' }]}>

                    {/* Study Guide Card */}
                    <TouchableOpacity
                      activeOpacity={0.9}
                      onPress={onStartStudyBuddy}
                      onPressIn={() => Animated.spring(buttonScale, { toValue: 0.97, useNativeDriver: true }).start()}
                      onPressOut={() => Animated.spring(buttonScale, { toValue: 1, useNativeDriver: true }).start()}
                      style={styles.mediumCard}
                    >
                      <LinearGradient
                        colors={['#818CF8', '#6366F1']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={[styles.cardGradient, { paddingBottom: 48 }]}
                      >
                        <View style={styles.cardHeader}>
                          <View style={[styles.iconBox, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
                            <Ionicons name="school-outline" size={20} color="#FFF" />
                          </View>
                          <View style={[styles.pillLabel, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
                            <Text style={styles.pillLabelText}>EDUCATION</Text>
                          </View>
                        </View>

                        <View>
                          <Text style={[styles.cardTitle, { fontSize: 22 }]}>Zen Study Guide</Text>
                          <Text style={[styles.cardDesc, { marginTop: 4, opacity: 0.9, marginBottom: 24 }]}>Personalized study tips and exam prep guidance.</Text>
                          <Animated.View style={[styles.premiumButton, { transform: [{ scale: buttonScale }] }]}>
                            <Text style={[styles.premiumButtonText, { color: '#818CF8' }]}>Open Guide</Text>
                            <View style={[styles.premiumButtonIcon, { backgroundColor: '#818CF8' }]}>
                              <Ionicons name="arrow-forward" size={14} color="#FFF" />
                            </View>
                          </Animated.View>
                        </View>
                      </LinearGradient>
                    </TouchableOpacity>

                    {/* Daily Inspiration */}
                    <View style={styles.inspirationCard}>
                      <LinearGradient
                        colors={['#FFFFFF', '#F3E8FF']} // Very soft purple tint to blend
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={{ flex: 1, padding: 24, justifyContent: 'center' }}
                      >
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12, gap: 6 }}>
                          <MaterialIcons name="auto-awesome" size={14} color="#A78BFA" />
                          <Text style={styles.cardLabel}>DAILY INSPIRATION</Text>
                        </View>
                        <Animated.View style={{ opacity: fadeAnim }}>
                          <Text style={styles.quoteText}>“{quotes[currentQuoteIndex].text}”</Text>
                          <Text style={styles.quoteAuthor}>- {quotes[currentQuoteIndex].author}</Text>
                        </Animated.View>
                        <TouchableOpacity style={{ alignSelf: 'flex-end', marginTop: 16 }}>
                          <MaterialIcons name="share" size={20} color="#9CA3AF" />
                        </TouchableOpacity>
                      </LinearGradient>
                    </View>

                  </View>
                </View>

                {/* Status Row */}
                <View style={[styles.statusRow, isDesktop ? { flexDirection: 'row' } : { flexWrap: 'wrap' }]}>
                  {statusItems.map((item, index) => (
                    <TouchableOpacity
                      key={index}
                      activeOpacity={0.7}
                      style={[styles.statusCard, isDesktop ? { flex: 1, marginBottom: 0 } : { width: '47%', marginBottom: 16 }]}
                    >
                      <View style={[styles.statusIcon, { backgroundColor: item.color }]}>
                        <MaterialIcons name={item.icon as any} size={24} color={item.iconColor} />
                      </View>
                      <View style={{ flex: 1, gap: 4 }}>
                        <Text style={styles.statusLabel}>{item.label}</Text>
                        <Text style={styles.statusValue}>{item.value}</Text>
                        {/* Micro Progress Bar */}
                        <View style={styles.progressBarBg}>
                          <View style={[styles.progressBarFill, { width: `${item.progress * 100}%`, backgroundColor: item.iconColor }]} />
                        </View>
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>

              </View>
            </ScrollView>
          </SafeAreaView>
        </LinearGradient>
      )}

      {activeTab === 'care' && <ZenMode />}

      {/* Floating Bottom Navigation */}
      <View style={styles.bottomNavContainer}>
        <View style={styles.floatingNav}>
          {/* Other Items */}
          {[
            { id: 'home', icon: 'home-outline', label: 'HOME', type: 'ion' },
            { id: 'care', icon: 'medical-services', label: 'CARE', type: 'mat' },
            { id: 'me', icon: 'person-outline', label: 'ME', type: 'ion' }
          ].map((tab) => (
            <TouchableOpacity
              key={tab.id}
              style={styles.navItem}
              onPress={() => {
                if (tab.id === 'me') {
                  setShowSettings(true);
                } else {
                  setActiveTab(tab.id);
                }
              }}
            >
              {tab.type === 'ion' ? (
                <Ionicons name={tab.icon as any} size={22} color={activeTab === tab.id ? COLORS.primaryPurple : "#9CA3AF"} />
              ) : (
                <MaterialIcons name={tab.icon as any} size={22} color={activeTab === tab.id ? COLORS.primaryPurple : "#9CA3AF"} />
              )}
              <Text style={[styles.navText, activeTab === tab.id && { color: COLORS.primaryPurple, fontWeight: '800' }]}>{tab.label}</Text>
              {activeTab === tab.id && <View style={styles.activeDot} />}
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <SettingsModal visible={showSettings} onClose={() => setShowSettings(false)} userName={user?.name || 'User'} userEmail={user?.email || 'user@example.com'} />
    </View>
  );
};


// 5. Main Dashboard Controller
export default function Dashboard() {
  const { user, isLoading, isAuthenticated } = useAuth();
  const [activeMode, setActiveMode] = useState<'home' | 'zenChat' | 'studyBuddy'>('home');
  const [studyContext, setStudyContext] = useState({ exam: '', subjects: '' });
  const router = require('expo-router').router;

  useEffect(() => {
    if (isLoading) {
      const timeout = setTimeout(() => router.replace('/(auth)/Login'), 10000);
      return () => clearTimeout(timeout);
    }
  }, [isLoading]);

  useEffect(() => {
    if (!isAuthenticated && !isLoading) router.replace('/(auth)/Login');
  }, [isAuthenticated, isLoading]);

  if (isLoading) {
    return (
      <LinearGradient colors={[COLORS.bgGradientStart, COLORS.bgGradientEnd]} style={styles.gradientBg}>
        <SafeAreaView style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={COLORS.primaryPurple} />
        </SafeAreaView>
      </LinearGradient>
    );
  }

  if (!user) return null;

  const handleStartStudyBuddy = () => {
    setStudyContext({ exam: '', subjects: '' });
    setActiveMode('studyBuddy');
  };

  return (
    <ProtectedRoute>
      {activeMode === 'home' && (
        <DashboardHome user={user} onStartChat={() => setActiveMode('zenChat')} onStartStudyBuddy={handleStartStudyBuddy} />
      )}
      {activeMode === 'zenChat' && <DashboardChat user={user} onQuit={() => setActiveMode('home')} />}
      {activeMode === 'studyBuddy' && <StudyBuddyChat user={user} studyContext={studyContext} onQuit={() => setActiveMode('home')} />}
    </ProtectedRoute>
  );
}


// --- Styles ---
const styles = StyleSheet.create({
  gradientBg: { flex: 1 },
  container: { padding: 20, maxWidth: 1200, alignSelf: 'center', width: '100%' },

  // Header Elements
  topPill: {
    flexDirection: 'row',
    alignSelf: 'center',
    backgroundColor: '#FFFFFF',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    gap: 6,
    alignItems: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
    marginBottom: 24,
  },
  topPillText: { fontSize: 12, fontWeight: '700', color: COLORS.primaryPurple, letterSpacing: 1 },

  greetingContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 32, flexWrap: 'wrap', gap: 20 },
  greetingTitle: { fontSize: 32, fontWeight: '800', color: '#1F2937', marginBottom: 8, letterSpacing: -0.5 },
  greetingSubtitle: { fontSize: 16, color: '#6B7280', maxWidth: 400, lineHeight: 24 },

  streakPill: { flexDirection: 'row', backgroundColor: '#FFF', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2, height: 50 },
  streakLabel: { fontSize: 9, fontWeight: '700', color: '#9CA3AF', letterSpacing: 0.5 },
  streakValue: { fontSize: 13, fontWeight: '700', color: '#4B5563' },



  // Grid
  gridContainer: { gap: 24, marginBottom: 24 },

  // Cards
  bigCard: { borderRadius: 32, overflow: 'hidden', shadowColor: '#8B5CF6', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.15, shadowRadius: 12, elevation: 5 },
  cardGradient: { flex: 1, padding: 32, justifyContent: 'space-between' },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  iconBox: { width: 44, height: 44, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center' },
  pillLabel: { paddingVertical: 8, paddingHorizontal: 16, backgroundColor: 'rgba(255,255,255,0.25)', borderRadius: 20 },
  pillLabelText: { color: '#FFF', fontSize: 12, fontWeight: '700', letterSpacing: 0.5 },
  cardContent: {},
  cardTitle: { fontSize: 36, fontWeight: '800', color: '#FFF', marginBottom: 8 },
  cardDesc: { fontSize: 16, color: 'rgba(255,255,255,0.9)', marginBottom: 24, lineHeight: 24 },
  premiumButton: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.95)', paddingVertical: 12, paddingHorizontal: 24, borderRadius: 999, alignSelf: 'flex-start', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 4 },
  premiumButtonText: { fontWeight: '600', fontSize: 15, letterSpacing: 0.2 },
  premiumButtonIcon: { width: 24, height: 24, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },

  // Right Column
  rightColumn: { gap: 24, justifyContent: 'space-between' },
  mediumCard: { flex: 1, borderRadius: 28, overflow: 'hidden', minHeight: 260, shadowColor: '#6366F1', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 3 },

  inspirationCard: { flex: 1, borderRadius: 28, overflow: 'hidden', minHeight: 200, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 1 },
  cardLabel: { fontSize: 11, fontWeight: '700', color: '#9CA3AF', letterSpacing: 0.5, alignSelf: 'center' },
  quoteText: { fontSize: 18, fontWeight: '700', color: '#1F2937', lineHeight: 26, marginBottom: 8 },
  quoteAuthor: { fontSize: 14, color: '#6B7280', fontWeight: '500' },
  saveAction: { fontSize: 12, color: COLORS.primaryPurple, fontWeight: '600' },

  // Status Row
  statusRow: { gap: 16, width: '100%' },
  statusCard: { flexDirection: 'row', backgroundColor: '#FFF', padding: 16, borderRadius: 24, alignItems: 'center', gap: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.03, shadowRadius: 8, elevation: 2 },
  statusIcon: { width: 48, height: 48, borderRadius: 16, justifyContent: 'center', alignItems: 'center' }, // Increased size
  statusLabel: { fontSize: 11, fontWeight: '600', color: '#6B7280' },
  statusValue: { fontSize: 15, fontWeight: '700', color: '#1F2937', marginBottom: 2 },
  progressBarBg: { height: 4, backgroundColor: '#F3F4F6', borderRadius: 2, width: '100%' },
  progressBarFill: { height: '100%', borderRadius: 2 },

  // Floating Nav
  // Floating Nav
  bottomNavContainer: { position: 'absolute', bottom: 30, left: 0, right: 0, alignItems: 'center' },
  floatingNav: { flexDirection: 'row', backgroundColor: '#FFF', borderRadius: 40, paddingVertical: 12, paddingHorizontal: 32, gap: 36, alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.08, shadowRadius: 16, elevation: 8 },
  navItem: { alignItems: 'center', justifyContent: 'center', gap: 3 },
  navText: { fontSize: 10, fontWeight: '600', color: '#9CA3AF', letterSpacing: 0.5 },
  activeDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: COLORS.primaryPurple, marginTop: 2 },



  // Legacy Chat Styles (Preserved for ChatUI)
  headerContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 32, paddingVertical: 24, backgroundColor: '#FFF', borderBottomWidth: 0 }, // Updated for clean look
  headerTitle: { fontWeight: '800', color: '#4B306F', letterSpacing: 0.5 },
  endChatButton: { backgroundColor: '#7C3AED', borderRadius: 16, borderWidth: 2, borderColor: '#6D28D9', paddingHorizontal: 16, paddingVertical: 10, shadowColor: '#B67BD7', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 4 },
  endChatText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  backButton: { backgroundColor: '#fff', borderRadius: 16, borderWidth: 2, borderColor: '#E0D2FF', paddingHorizontal: 20, paddingVertical: 10, shadowColor: '#B67BD7', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 4 },
  backButtonText: { color: '#995AE0', fontWeight: '700', fontSize: 15 },
  reportButton: { backgroundColor: '#B67BD7', borderWidth: 2.5, borderColor: '#9E6BC8', alignItems: 'center', shadowColor: '#B67BD7', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 14, elevation: 10 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.6)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalContent: { backgroundColor: '#fff', borderRadius: 28, width: '100%', shadowColor: '#000', shadowOffset: { width: 0, height: 15 }, shadowOpacity: 0.4, shadowRadius: 25, elevation: 25, overflow: 'hidden' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 24, borderBottomWidth: 2, borderBottomColor: '#E0D2FF', backgroundColor: 'rgba(212, 197, 240, 0.08)' },
  modalTitle: { fontSize: 24, fontWeight: '800', color: '#8B5FA8', letterSpacing: 0.3 },
  modalCloseButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F4EBFF', justifyContent: 'center', alignItems: 'center', borderWidth: 1.5, borderColor: '#E0D2FF' },
  modalCloseText: { fontSize: 20, color: '#995AE0', fontWeight: 'bold' },
  modalBody: { flex: 1, padding: 28, backgroundColor: '#fafbff' },
  reportText: { fontSize: 16, lineHeight: 26, color: '#4B306F', fontWeight: '400', marginBottom: 12 },
  reportHeader: { fontSize: 22, fontWeight: '800', color: '#8B5FA8', marginBottom: 12, marginTop: 16, letterSpacing: 0.3 },
  inputBox: { backgroundColor: '#F9F5FF', color: '#4B306F', borderColor: '#D8C5F0', fontWeight: '600' },
  sendBtn: { backgroundColor: '#B67BD7', justifyContent: 'center', alignItems: 'center', borderWidth: 2.5, borderColor: '#9E6BC8', shadowColor: '#B67BD7', shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.3, shadowRadius: 12, elevation: 8 },
  sendTxt: { color: '#fff', fontWeight: '800', letterSpacing: 0.5 },

  // Chat Card (Role-Based Shadow: 6C46BF is ~#6D5DF6 hue)
  chatCard: { flex: 1, maxWidth: 1000, width: '100%', alignSelf: 'center', backgroundColor: 'rgba(255, 255, 255, 0.92)', borderRadius: 28, shadowColor: '#6C46BF', shadowOffset: { width: 0, height: 20 }, shadowOpacity: 0.12, shadowRadius: 40, elevation: 12, overflow: 'hidden' },
  iconButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FFF', justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 6, elevation: 2 },
});
