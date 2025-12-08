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
  Dimensions
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import SettingsModal from '../components/SettingsModal';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiService } from '../services/apiService';
import { useResponsiveDimensions } from '../hooks/useResponsiveDimensions';
import ChatUI from '../components/ChatUI';
import ProtectedRoute from '../components/ProtectedRoute';
import { renderInlineFormattedText } from '../utils/markdownRenderer';

// --- Constants & Utilities ---

const COLORS = {
  gradient: ['#EBD5FF', '#FFF1E8'],
  bg: '#F9F7FF',
  bubbleAI: '#ffffff',
  bubbleUser: '#F4EBFF',
  aiText: '#995AE0',
  userText: '#8B5FA8',
  inputBg: '#F4EBFF',
  send: '#B67BD7',
  border: '#E0D2FF',
};

const randomSessionId = () => Math.random().toString(36).slice(2, 14) + '-' + Math.random().toString(36).slice(2, 8);



const responsiveFontSize = (baseSize: number, width: number) => {
  const scale = Math.max(0.85, Math.min(width / 375, 1.35));
  return Math.round(baseSize * scale);
};

// --- Components ---

// ---------- Report parsing + render helpers ----------
// Input: either a string, or an object like the console output you pasted:
// { name, timestamp, report: [ { name: 'TherapistAgent', content: '...'}, ... ], ... }
// Output: React nodes to render the full report cleanly.

// Normalize various shapes into an array: [{ name, content }]
const normalizeReport = (resp: any): { name: string; content: string }[] => {
  if (!resp) return [];

  // If it's already a string -> single unnamed piece
  if (typeof resp === 'string') return [{ name: 'Report', content: resp }];

  // If resp itself is an array of pieces
  if (Array.isArray(resp)) {
    return resp.map((it: any) => ({ name: it?.name || 'Item', content: String(it?.content || '') }));
  }

  // If resp.report exists and is array (your example)
  if (resp.report && Array.isArray(resp.report)) {
    return resp.report.map((it: any) => ({ name: it?.name || 'Item', content: String(it?.content || '') }));
  }

  // If resp.data or resp.response is present, try to normalize
  if (resp.data && Array.isArray(resp.data)) return resp.data.map((it: any) => ({ name: it?.name || 'Item', content: String(it?.content || '') }));
  if (resp.response && typeof resp.response === 'string') return [{ name: resp.name || 'Report', content: resp.response }];

  // Fallback: stringify object
  return [{ name: resp.name || 'Report', content: String(resp) }];
};



// Build React nodes for a single agent content string
const renderAgentContent = (agentName: string, content: string, stylesObj: any, keyPrefix = ''): React.ReactNode => {
  // Split lines and handle bullets / numbered lists with basic grouping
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
      // blank line => flush any open list and add spacing
      flushList();
      children.push(<View key={`${keyPrefix}-sp-${localIndex++}`} style={{ height: 8 }} />);
      continue;
    }

    // handle headings that are fully bolded: e.g. **Personal Wellness Guide**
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

    // handle lines that end with ":" -> treat as subheader
    if (/^.+:\s*$/.test(line)) {
      flushList();
      const headerText = line.replace(/:$/, '').trim();
      children.push(
        <Text key={`${keyPrefix}-sub-${localIndex++}`} style={[stylesObj.reportHeader, { fontSize: 18, marginTop: 10, marginBottom: 6 }]}>{headerText}</Text>
      );
      continue;
    }

    // bullets starting with - or • or *
    if (/^[-•*]\s+/.test(line)) {
      const item = line.replace(/^[-•*]\s+/, '');
      if (!listBuffer) listBuffer = { type: 'bullet', items: [] };
      listBuffer.items.push(item);
      continue;
    }

    // numbered list (1. Something)
    if (/^\d+\.\s+/.test(line)) {
      const match = line.match(/^(\d+)\.\s+(.*)/);
      if (match) {
        const number = match[1];
        const title = match[2];

        flushList();

        children.push(
          <View
            key={`${keyPrefix}-num-${localIndex++}`}
            style={{ marginBottom: 12, marginTop: 12 }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
              <Text
                style={{
                  fontWeight: '700',
                  fontSize: 17,
                  marginRight: 8,
                  color: '#4B306F'
                }}
              >
                {number}.
              </Text>

              {/* Title (bold + italic preserved) */}
              <Text
                style={{
                  fontWeight: '700',
                  fontSize: 17,
                  color: '#4B306F',
                  flex: 1
                }}
              >
                {renderInlineFormattedText(title, stylesObj.reportText, `${keyPrefix}-num-title-${number}`)}
              </Text>
            </View>
          </View>
        );

        continue;
      }
    }

    // paragraph line
    flushList();
    children.push(
      <Text
        key={`${keyPrefix}-p-${localIndex++}`}
        style={[stylesObj.reportText, { marginBottom: 12 }]}
      >
        {renderInlineFormattedText(line, stylesObj.reportText, `${keyPrefix}-p-inner-${localIndex}`)}
      </Text>
    );
  }
  flushList();

  // Wrap agent section
  return (
    <View key={`${keyPrefix}-agent-${agentName}`} style={{ marginBottom: 16 }}>
      <Text style={[stylesObj.reportHeader, { fontSize: 18 }]}>{agentName}</Text>
      <View style={{ marginTop: 6 }}>
        {children}
      </View>
    </View>
  );
};

// Top-level builder: accepts either the response object or string and returns React nodes
export const buildReportNodes = (response: any, stylesObj = styles): React.ReactNode[] => {
  const normalized = normalizeReport(response); // array of { name, content }

  if (!normalized || normalized.length === 0) return [<Text key="empty" style={styles.reportText}>No report content found.</Text>];

  // Prefer TherapistAgent content as a single main piece if present
  const therapist = normalized.find(r => r.name === 'TherapistAgent' || r.name.toLowerCase().includes('therapist'));
  const nodes: React.ReactNode[] = [];

  if (therapist) {
    // Make TherapistAgent the first big block
    nodes.push(renderAgentContent('Therapist', therapist.content, stylesObj, 'therapist'));
    // Then add others
    normalized.filter(r => r !== therapist).forEach((r, idx) => {
      nodes.push(renderAgentContent(r.name || `Agent-${idx + 1}`, r.content || '', stylesObj, `agent-${idx}`));
    });
    return nodes;
  }

  // If no therapist, combine all agent sections in order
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
        // Only store the last 20 messages to save space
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

      const aiText = reply?.response || reply?.message || '...';

      if (isMountedRef.current) {
        setConversation(prev => [...prev, { ai: aiText }]);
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
        // Handle object response (e.g. { report: "..." } or { message: "..." })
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
    <LinearGradient colors={COLORS.gradient as [string, string]} style={styles.gradientBg}>
      <SafeAreaView style={{ flex: 1 }}>
        <View style={{ flex: 1, maxWidth: isDesktop ? 900 : '100%', alignSelf: 'center', width: '100%' }}>
          {/* Header */}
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

          {/* Chat UI */}
          <ChatUI
            conversation={conversation}
            onSend={handleSend}
            input={input}
            setInput={setInput}
            loading={loading}
            completed={completed}
            placeholder={completed ? 'Chat completed' : 'Type your reply...'}
          >
            {/* Generate Report Button */}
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

      {/* Report Modal */}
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
const StudyBuddyModal = ({
  visible,
  onClose,
  onFinish
}: {
  visible: boolean;
  onClose: () => void;
  onFinish: (data: { exam: string, subjects: string }) => void
}) => {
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
      // Reset for next time
      setStep(1);
      setExam('');
      setSubjects('');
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
                <Text style={[styles.reportText, { fontWeight: '600' }]}>
                  1. What exam are you preparing for? (Or which class are you in?)
                </Text>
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
                <Text style={[styles.reportText, { fontWeight: '600' }]}>
                  2. What subjects are you strong in?
                </Text>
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
const StudyBuddyChat = ({
  user,
  onQuit,
  studyContext
}: {
  user: any;
  onQuit: () => void;
  studyContext: { exam: string; subjects: string }
}) => {
  const [input, setInput] = useState('');
  const [conversation, setConversation] = useState<{ ai?: string; user?: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const dimensions = useResponsiveDimensions();
  const [sessionId, setSessionId] = useState('');


  const isMountedRef = useRef(true);
  const isDesktop = dimensions.width >= 768;

  useEffect(() => {
    return () => { isMountedRef.current = false; };
  }, []);

  // Initial Greeting & Session
  useEffect(() => {
    const newSessionId = randomSessionId();
    setSessionId(newSessionId);

    const userName = user?.name?.split(' ')[0] || 'there';
    // Incorporate exam/subject context into greeting if available
    const contextMsg = studyContext.exam
      ? ` I see you're preparing for ${studyContext.exam}.`
      : '';

    setConversation([{
      ai: `Hi ${userName}, I am your Zen Study Guide.${contextMsg} How can I help you study today?`
    }]);
  }, [studyContext]);



  const handleSend = async () => {
    if (!input.trim() || loading) return;

    const userMessage = input.trim();
    setConversation(prev => [...prev, { user: userMessage }]);
    setInput('');
    setLoading(true);

    try {
      const userName = user?.name?.split(' ')[0] || '';
      // Pass the collected studyContext to the API
      const reply = await apiService.studyBuddyChat(
        userMessage,
        userName,
        studyContext.exam || '',
        studyContext.subjects || '',
        undefined,
        sessionId
      );

      const aiText = reply?.response || reply?.message || '...';

      if (isMountedRef.current) {
        setConversation(prev => [...prev, { ai: aiText }]);
      }
    } catch (e: any) {
      console.error('Study Buddy API Error:', e);
      if (isMountedRef.current) {
        let errorMsg = "Sorry, I'm having trouble connecting. Please try again.";
        if (e?.message?.includes('timeout')) {
          errorMsg = "Request took too long. Please check your connection.";
        }
        setConversation(prev => [...prev, { ai: errorMsg }]);
      }
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  };



  return (
    <LinearGradient colors={COLORS.gradient as [string, string]} style={styles.gradientBg}>
      <SafeAreaView style={{ flex: 1 }}>
        <View style={{ flex: 1, maxWidth: isDesktop ? 900 : '100%', alignSelf: 'center', width: '100%' }}>
          {/* Header */}
          <View style={styles.headerContainer}>
            <Text style={[styles.headerTitle, { fontSize: isDesktop ? 28 : 24 }]}>Zen Study Guide</Text>
            <TouchableOpacity onPress={onQuit} style={styles.backButton}>
              <Text style={styles.backButtonText}>Back</Text>
            </TouchableOpacity>
          </View>

          {/* Chat UI */}
          <ChatUI
            conversation={conversation}
            onSend={handleSend}
            input={input}
            setInput={setInput}
            loading={loading}
          />
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
};

// 4. Dashboard Home
const DashboardHome = ({
  user,
  onStartChat,
  onStartStudyBuddy
}: {
  user: any;
  onStartChat: () => void;
  onStartStudyBuddy: () => void
}) => {
  const router = require('expo-router').router;
  const { logout } = useAuth();
  const dimensions = useResponsiveDimensions();
  const [fadeAnim] = useState(new Animated.Value(0));
  const [buttonScale] = useState(new Animated.Value(1));
  const [showSettings, setShowSettings] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);

  const isDesktop = dimensions.width >= 768;



  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }).start();
  }, []);

  const handleButtonPressIn = () => {
    Animated.spring(buttonScale, { toValue: 0.95, useNativeDriver: true, tension: 100, friction: 8 }).start();
  };

  const handleButtonPressOut = () => {
    Animated.spring(buttonScale, { toValue: 1, useNativeDriver: true, tension: 100, friction: 8 }).start();
  };



  const handleNavPress = (idx: number, route: string) => {
    router.push(route);
  };

  return (
    <LinearGradient colors={COLORS.gradient as [string, string]} style={styles.gradientBg}>
      <SafeAreaView style={{ flex: 1, width: '100%' }}>
        <View style={{ flex: 1, maxWidth: isDesktop ? 800 : '100%', alignSelf: 'center', width: '100%', paddingHorizontal: isDesktop ? 40 : 0 }}>
          <Animated.View style={{ opacity: fadeAnim, width: '100%', flex: 1 }}>

            {/* Header/Greeting */}
            <View style={{ maxWidth: 600, alignSelf: 'center', paddingHorizontal: 30, marginTop: isDesktop ? 50 : 40, marginBottom: 0 }}>
              <View style={{ alignItems: 'center', marginBottom: 20, marginTop: isDesktop ? 20 : 10 }}>
                <Text style={{ fontSize: 16, fontWeight: '600', color: '#6B4C8C', letterSpacing: 1 }}>
                  ZENARK 🌿 <Text style={{ fontWeight: '400', fontSize: 14 }}>| Your Daily Calm</Text>
                </Text>
              </View>

              <TouchableOpacity
                onPress={() => setShowDropdown(!showDropdown)}
                style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 }}
              >
                <Text style={{ fontSize: responsiveFontSize(32, dimensions.width), fontWeight: '800', color: COLORS.userText, textAlign: 'center', letterSpacing: 0.5 }}>
                  Hey {user?.name?.split(' ')[0] || 'Zen User'} 👋
                </Text>
                <MaterialIcons name="keyboard-arrow-down" size={28} color="#8B5FA8" />
              </TouchableOpacity>

              <Text style={{ color: '#6B5B7B', fontSize: responsiveFontSize(16, dimensions.width), marginBottom: 12, marginTop: 8, textAlign: 'center', lineHeight: responsiveFontSize(24, dimensions.width), fontWeight: '500', opacity: 0.8 }}>
                Welcome to your daily well-being dashboard.
              </Text>

              {/* Dropdown Menu */}
              {showDropdown && (
                <View style={styles.dropdownMenu}>
                  <TouchableOpacity
                    onPress={() => { setShowSettings(true); setShowDropdown(false); }}
                    style={{ paddingVertical: 14, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: 'rgba(224, 210, 255, 0.3)' }}
                  >
                    <Text style={{ fontSize: 15, color: '#4B306F', fontWeight: '600' }}>⚙️ Settings</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={async () => {
                      setShowDropdown(false);
                      try { await logout(); router.replace('/(auth)/Login'); } catch (error) { console.error('Logout error:', error); }
                    }}
                    style={{ paddingVertical: 14, paddingHorizontal: 16 }}
                  >
                    <Text style={{ fontSize: 15, color: '#E74C3C', fontWeight: '600' }}>🚪 Logout</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>

            {/* Start Chat Button */}
            <Animated.View style={{ transform: [{ scale: buttonScale }], width: isDesktop ? '70%' : '90%', maxWidth: 500, alignSelf: 'center', marginTop: 20, marginBottom: 28 }}>
              <View style={{
                shadowColor: COLORS.send,
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: 0.3,
                shadowRadius: 16,
                elevation: 8,
                borderRadius: 20, // Fix: Match button radius so shadow is rounded
              }}>
                <TouchableOpacity
                  onPress={onStartChat}
                  onPressIn={handleButtonPressIn}
                  onPressOut={handleButtonPressOut}
                  activeOpacity={0.9}
                  style={styles.startChatBtn}
                >
                  <Text style={{ color: '#fff', fontWeight: '700', fontSize: responsiveFontSize(18, dimensions.width), zIndex: 1, letterSpacing: 0.5 }}>
                    Start Daily Zen Chat
                  </Text>
                </TouchableOpacity>
              </View>
            </Animated.View>

            {/* Study Buddy Button */}
            <Animated.View style={{ transform: [{ scale: buttonScale }], width: isDesktop ? '70%' : '90%', maxWidth: 500, alignSelf: 'center', marginBottom: 28 }}>
              <TouchableOpacity
                onPress={onStartStudyBuddy}
                activeOpacity={0.9}
                style={[styles.startChatBtn, { marginTop: 0, backgroundColor: '#9E86C8' }]}
              >
                <Text style={{ color: '#fff', fontWeight: '700', fontSize: responsiveFontSize(18, dimensions.width), zIndex: 1, letterSpacing: 0.5 }}>
                  Zen Study Guide
                </Text>
              </TouchableOpacity>
              <Text style={{ color: '#6B5B7B', fontSize: responsiveFontSize(14, dimensions.width), textAlign: 'center', marginTop: 12, maxWidth: '85%', alignSelf: 'center', lineHeight: 20, opacity: 0.7 }}>
                Get personalized study tips and exam preparation guidance.
              </Text>
            </Animated.View>

            <View style={{ flexGrow: 1 }} />

            {/* Navigation Bar */}
            <View style={{ position: 'absolute', bottom: 40, left: 0, right: 0, alignItems: 'center' }}>
              <View style={styles.navBar}>
                {[
                  { icon: 'spa', lib: MaterialIcons, label: 'Zen Mode', route: '/ZenMode' },
                  { icon: 'home', lib: Ionicons, label: 'Home', route: '/Dashboard' },
                  { icon: 'medical-services', lib: MaterialIcons, label: 'Doctor', route: '/Doctor' }
                ].map((item, idx) => (
                  <TouchableOpacity
                    key={idx}
                    onPress={() => handleNavPress(idx, item.route)}
                    activeOpacity={0.8}
                    style={[styles.navItem, idx === 1 && styles.navItemActive]}
                  >
                    <item.lib name={item.icon as any} size={28} color={idx === 1 ? '#8B5FA8' : '#A58BCC'} style={{ marginBottom: 4 }} />
                    <Text style={{ fontSize: responsiveFontSize(12, dimensions.width), color: idx === 1 ? '#8B5FA8' : '#A58BCC', fontWeight: idx === 1 ? '700' : '600', textAlign: 'center' }}>
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </Animated.View>
        </View>
      </SafeAreaView>

      <SettingsModal
        visible={showSettings}
        onClose={() => setShowSettings(false)}
        userName={user?.name || 'User'}
        userEmail={user?.email || 'user@example.com'}
      />
    </LinearGradient >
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
      <LinearGradient colors={COLORS.gradient as any} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.gradientBg}>
        <SafeAreaView style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={COLORS.send} />
        </SafeAreaView>
      </LinearGradient>
    );
  }

  if (!user) return null;

  // Handler for Study Buddy Flow
  const handleStartStudyBuddy = () => {
    // Skip modal, go directly to chat
    setStudyContext({ exam: '', subjects: '' });
    setActiveMode('studyBuddy');
  };

  return (
    <ProtectedRoute>
      {activeMode === 'home' && (
        <>
          <DashboardHome
            user={user}
            onStartChat={() => setActiveMode('zenChat')}
            onStartStudyBuddy={handleStartStudyBuddy}
          />

        </>
      )}

      {activeMode === 'zenChat' && (
        <DashboardChat
          user={user}
          onQuit={() => setActiveMode('home')}
        />
      )}

      {activeMode === 'studyBuddy' && (
        <StudyBuddyChat
          user={user}
          studyContext={studyContext}
          onQuit={() => setActiveMode('home')}
        />
      )}
    </ProtectedRoute>
  );
}

// --- Styles ---

const SHARED_STYLES = {
  shadow: {
    shadowColor: COLORS.send,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  modalShadow: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 15 },
    shadowOpacity: 0.4,
    shadowRadius: 25,
    elevation: 25,
  },
  center: { justifyContent: 'center', alignItems: 'center' } as const,
};

const styles = StyleSheet.create({
  gradientBg: { flex: 1 },
  // Headers
  headerContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(224, 210, 255, 0.4)'
  },
  headerTitle: { fontWeight: '800', color: COLORS.userText, letterSpacing: 0.5 },
  endChatButton: {
    backgroundColor: '#7C3AED',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#6D28D9',
    paddingHorizontal: 16,
    paddingVertical: 10,
    ...SHARED_STYLES.shadow
  },
  endChatText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  backButton: {
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: COLORS.border,
    paddingHorizontal: 20,
    paddingVertical: 10,
    ...SHARED_STYLES.shadow,
    shadowOpacity: 0.15,
  },
  backButtonText: { color: COLORS.aiText, fontWeight: '700', fontSize: 15 },
  // Chat Bubbles (Styles moved to ChatUI, keeping these for reference if needed or cleanup)
  bubbleWrapAI: { alignItems: 'flex-start', width: '100%', marginVertical: 8 },
  bubbleWrapUser: { alignItems: 'flex-end', width: '100%', marginVertical: 8 },
  bubbleAI: {
    backgroundColor: '#FFFFFF',
    borderColor: '#D8C5F0',
    borderWidth: 2.5,
    ...SHARED_STYLES.shadow,
    shadowColor: COLORS.aiText,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
  },
  bubbleAITxt: { color: COLORS.aiText, fontWeight: '600' },
  bubbleUser: {
    backgroundColor: '#F4EBFF',
    borderColor: '#C8A5E8',
    borderWidth: 2.5,
    ...SHARED_STYLES.shadow,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
  },
  bubbleUserTxt: { color: '#7047AA', fontWeight: '600' },
  // Input
  inputBarRow: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 20 : 16,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    paddingTop: 20,
    paddingBottom: Platform.OS === 'ios' ? 24 : 20,
    borderTopWidth: 2,
    borderTopColor: 'rgba(224, 210, 255, 0.5)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 10
  },
  inputBox: { backgroundColor: '#F9F5FF', color: '#4B306F', borderColor: '#D8C5F0', fontWeight: '600' },
  sendBtn: {
    backgroundColor: COLORS.send,
    ...SHARED_STYLES.center,
    borderWidth: 2.5,
    borderColor: '#9E6BC8',
    ...SHARED_STYLES.shadow,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8
  },
  sendTxt: { color: '#fff', fontWeight: '800', letterSpacing: 0.5 },
  reportButton: {
    backgroundColor: COLORS.send,
    borderWidth: 2.5,
    borderColor: '#9E6BC8',
    alignItems: 'center',
    ...SHARED_STYLES.shadow,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 14,
    elevation: 10
  },
  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.6)', ...SHARED_STYLES.center, padding: 20 },
  modalContent: { backgroundColor: '#fff', borderRadius: 28, width: '100%', ...SHARED_STYLES.modalShadow, overflow: 'hidden' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 24, borderBottomWidth: 2, borderBottomColor: COLORS.border, backgroundColor: 'rgba(212, 197, 240, 0.08)' },
  modalTitle: { fontSize: 24, fontWeight: '800', color: COLORS.userText, letterSpacing: 0.3 },
  modalCloseButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.inputBg, ...SHARED_STYLES.center, borderWidth: 1.5, borderColor: COLORS.border },
  modalCloseText: { fontSize: 20, color: COLORS.aiText, fontWeight: 'bold' },
  modalBody: { flex: 1, padding: 28, backgroundColor: '#fafbff' },
  reportText: { fontSize: 16, lineHeight: 26, color: '#4B306F', fontWeight: '400', marginBottom: 12 },
  reportHeader: { fontSize: 22, fontWeight: '800', color: COLORS.userText, marginBottom: 12, marginTop: 16, letterSpacing: 0.3 },
  // Home
  dropdownMenu: {
    backgroundColor: 'rgba(255, 255, 255, 0.97)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(182, 123, 215, 0.2)',
    ...SHARED_STYLES.shadow,
    shadowColor: '#B67BD7',
    shadowOffset: { width: 0, height: 12 },
    shadowRadius: 24,
    elevation: 12,
    minWidth: 180,
    alignSelf: 'center',
    overflow: 'hidden',
    marginBottom: 20,
    zIndex: 105
  },
  startChatBtn: {
    backgroundColor: COLORS.send,
    borderRadius: 20,
    paddingVertical: 16,
    ...SHARED_STYLES.center,
    // overflow: 'hidden', // Fix: Allow shadow to be visible
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 6
  },
  navBar: {
    flexDirection: 'row',
    backgroundColor: Platform.OS === 'ios' ? undefined : 'rgba(255,255,255,0.95)',
    borderRadius: 24,
    paddingVertical: 12,
    paddingHorizontal: 30,
    gap: 40,
    minWidth: 320,
    borderWidth: 1,
    borderColor: 'rgba(224, 210, 255, 0.3)',
    ...SHARED_STYLES.shadow,
    shadowColor: '#B67BD7',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 8
  },
  navItem: { alignItems: 'center', minWidth: 75, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 20, backgroundColor: 'rgba(182, 123, 215, 0.08)', borderWidth: 1, borderColor: 'rgba(182, 123, 215, 0.15)' },
  navItemActive: { backgroundColor: 'rgba(182, 123, 215, 0.18)', borderColor: 'rgba(182, 123, 215, 0.4)', borderWidth: 1.5 },
});