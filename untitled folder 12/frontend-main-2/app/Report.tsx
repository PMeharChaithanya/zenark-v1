import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, ScrollView, SafeAreaView, TouchableOpacity, Platform } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../contexts/AuthContext';
import { apiService, QuestionnaireReport, ApiError } from '../services/apiService';
import { useResponsiveLayout } from '../hooks/useResponsiveDimensions';
import { isMobileScreen, fontSizes, spacing, getResponsivePadding } from '../Styles/ResponsiveStyles';

// Helpers to improve readability and visual hierarchy
type SectionItem = { type: 'paragraph' | 'bullet'; text: string };
type Section = { title?: string; items: SectionItem[] };

const splitIntoParagraphs = (text: string): string[] => {
  return text
    .replace(/\r/g, '')
    .split(/\n{2,}|(?<=[.!?])\s{2,}/) // split by double newlines or long sentence gaps
    .map(t => t.trim())
    .filter(Boolean);
};

const parseParentReport = (text: string): Section[] => {
  const lines = text.replace(/\r/g, '').split(/\n+/);
  const sections: Section[] = [];
  let current: Section = { items: [] };

  const flushParagraphBuffer = (buffer: string[]) => {
    const paragraph = buffer.join(' ').trim();
    if (paragraph) current.items.push({ type: 'paragraph', text: paragraph });
    buffer.length = 0;
  };

  const paragraphBuffer: string[] = [];

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      // paragraph break
      flushParagraphBuffer(paragraphBuffer);
      continue;
    }

    // Heading detection: short line ending with ':' or an all-caps/Title-like heading
    const isLikelyHeading = /:$/u.test(line) || (/^[A-Z][A-Za-z ][A-Za-z ]{2,}$/u.test(line) && line.length <= 64);
    if (isLikelyHeading) {
      // close previous section if it has content
      flushParagraphBuffer(paragraphBuffer);
      if (current.items.length) sections.push(current);
      current = { title: line.replace(/:$/, '').trim(), items: [] };
      continue;
    }

    // Bullet detection
    const bulletMatch = /^[-•]\s*(.*)$/.exec(line);
    if (bulletMatch) {
      flushParagraphBuffer(paragraphBuffer);
      const bulletText = bulletMatch[1].trim();
      if (bulletText) current.items.push({ type: 'bullet', text: bulletText });
      continue;
    }

    // Accumulate normal lines into paragraph buffer
    paragraphBuffer.push(line);
  }

  // flush remaining
  if (paragraphBuffer.length) flushParagraphBuffer(paragraphBuffer);
  if (current.items.length) sections.push(current);

  // Fallback: if nothing parsed, return a single paragraph section
  if (sections.length === 0) {
    return [{ items: [{ type: 'paragraph', text: text.trim() }] }];
  }
  return sections;
};

const ReportScreen = () => {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isAuthenticated, isLoading } = useAuth();

  const [loading, setLoading] = useState(true);
  const [report, setReport] = useState<QuestionnaireReport | null>(null);
  const [error, setError] = useState<string>('');
  const [showDebug, setShowDebug] = useState(false);

  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated) {
      router.replace('/(auth)/Login' as any);
      return;
    }
    if (!id) {
      setError('Missing questionnaire id for report');
      setLoading(false);
      return;
    }
    const t0 = Date.now();
    (async () => {
      try {
        setLoading(true);
        setError('');
        console.log('[Report] Fetching report for questionnaire:', id);
        const data = await apiService.getReportForQuestionnaire(String(id));
        console.log('[Report] Report fetch OK in', Date.now() - t0, 'ms');
        setReport(data);
      } catch (err) {
        const apiErr = err as ApiError;
        console.error('[Report] Fetch failed:', apiErr?.status, apiErr?.message, err);
        if (apiErr?.status === 401) {
          setError('Unauthorized. Please login again.');
          router.replace('/(auth)/Login' as any);
        } else if (apiErr?.status === 404) {
          setError('No report found for this questionnaire yet.');
        } else if (apiErr?.status === 0) {
          setError('Network error. Check your connection.');
        } else {
          setError(apiErr?.message || 'Failed to load report.');
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [isAuthenticated, isLoading, id]);

  const goHome = () => router.replace('/Dashboard' as any);

  if (loading) {
    return (
      <LinearGradient colors={['#E0D2FF', '#FFF8E1']} style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.center}>
            <ActivityIndicator size="large" color="#7C3AED" />
            <Text style={styles.helper}>Preparing your report…</Text>
          </View>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  if (error) {
    return (
      <LinearGradient colors={['#E0D2FF', '#FFF8E1']} style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.center}>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={goHome}>
              <Text style={styles.primaryBtnText}>Back to Home</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient colors={['#E0D2FF', '#FFF8E1']} style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.scroll} bounces={true}>
          <View style={styles.headerCard}>
            <Text style={styles.title}>Your Report</Text>
            {report?.title ? (
              <Text style={styles.subtitle}>{report.title}</Text>
            ) : null}
          </View>

          {/* Child-Friendly Report */}
          {report?.report?.childReport ? (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Your Personal Message</Text>
              {splitIntoParagraphs(report.report.childReport).map((p, idx) => (
                <Text key={idx} style={styles.paragraphText}>{p}</Text>
              ))}
            </View>
          ) : null}

          {/* Parent Report */}
          {report?.report?.parentReport ? (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Detailed Assessment</Text>
              {parseParentReport(report.report.parentReport).map((section, sIdx) => (
                <View key={sIdx} style={sIdx > 0 ? styles.sectionBlock : undefined}>
                  {section.title ? <Text style={styles.sectionTitle}>{section.title}</Text> : null}
                  {section.items.map((it, iIdx) =>
                    it.type === 'bullet' ? (
                      <View key={iIdx} style={styles.bulletItem}>
                        <Text style={styles.bulletDot}>•</Text>
                        <Text style={styles.bulletText}>{it.text}</Text>
                      </View>
                    ) : (
                      <Text key={iIdx} style={styles.paragraphText}>{it.text}</Text>
                    )
                  )}
                  {sIdx < parseParentReport(report.report.parentReport).length - 1 ? (
                    <View style={styles.divider} />
                  ) : null}
                </View>
              ))}
            </View>
          ) : null}

          {/* Legacy Summary */}
          {report?.summary && !report?.report?.parentReport ? (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Summary</Text>
              <Text style={styles.cardText}>{report.summary}</Text>
            </View>
          ) : null}

          {/* Score */}
          {typeof report?.score !== 'undefined' ? (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Assessment Scores</Text>
              <Text style={styles.scoreText}>{typeof report.score === 'number' ? report.score : JSON.stringify(report.score, null, 2)}</Text>
            </View>
          ) : null}

          {/* Legacy Insights */}
          {Array.isArray(report?.insights) && report!.insights!.length > 0 ? (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Key Insights</Text>
              {report!.insights!.map((item, idx) => (
                <View key={idx} style={styles.insightItem}>
                  {typeof item === 'string' ? (
                    <Text style={styles.cardText}>• {item}</Text>
                  ) : (
                    <>
                      {item.title ? <Text style={styles.insightTitle}>{item.title}</Text> : null}
                      {item.detail ? <Text style={styles.cardText}>{item.detail}</Text> : null}
                    </>
                  )}
                </View>
              ))}
            </View>
          ) : null}

          {/* Debug Toggle */}
          <TouchableOpacity 
            style={[styles.secondaryBtn, { marginTop: 8 }]} 
            onPress={() => setShowDebug(!showDebug)}
          >
            <Text style={styles.secondaryBtnText}>{showDebug ? 'Hide' : 'Show'} Debug Info</Text>
          </TouchableOpacity>

          {/* Debug JSON - Only show when toggled */}
          {showDebug ? (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Debug: Raw Report JSON</Text>
              <View style={styles.debugBox}>
                <Text selectable style={styles.debugText}>{JSON.stringify(report, null, 2)}</Text>
              </View>
            </View>
          ) : null}

          <TouchableOpacity style={[styles.primaryBtn, { marginTop: 8, marginBottom: 32 }]} onPress={goHome}>
            <Text style={styles.primaryBtnText}>Back to Home</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  helper: { marginTop: 10, color: '#4B5563', fontWeight: '600' },
  scroll: { padding: 16, paddingBottom: 48 },
  errorText: { color: '#B91C1C', fontWeight: '700', textAlign: 'center', marginBottom: 12 },
  headerCard: {
    backgroundColor: 'rgba(255,255,255,0.6)',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
  },
  title: { fontSize: 22, fontWeight: '800', color: '#111827' },
  subtitle: { marginTop: 4, fontSize: 14, color: '#374151' },
  card: {
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 3,
  },
  cardTitle: { fontSize: 16, fontWeight: '800', color: '#111827', marginBottom: 8 },
  cardText: { fontSize: 14, color: '#111827' },
  paragraphText: { fontSize: 14, color: '#111827', lineHeight: 20, marginBottom: 8 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#1F2937', marginTop: 4, marginBottom: 6 },
  bulletItem: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 6 },
  bulletDot: { fontSize: 18, lineHeight: 22, color: '#4B5563', marginRight: 8 },
  bulletText: { flex: 1, fontSize: 14, color: '#111827', lineHeight: 20 },
  sectionBlock: { marginTop: 4 },
  divider: { height: 1, backgroundColor: 'rgba(0,0,0,0.06)', marginVertical: 8 },
  scoreText: { fontSize: 18, fontWeight: '800', color: '#1F2937' },
  insightItem: { marginBottom: 8 },
  insightTitle: { fontSize: 14, fontWeight: '700', color: '#111827', marginBottom: 2 },
  debugBox: { backgroundColor: '#0B1020', borderRadius: 10, padding: 12 },
  debugText: { color: '#E5E7EB', fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', fontSize: 12 },
  primaryBtn: {
    alignSelf: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 999,
    backgroundColor: '#7C3AED',
  },
  primaryBtnText: { color: '#fff', fontWeight: '800' },
  secondaryBtn: {
    alignSelf: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 999,
    backgroundColor: 'rgba(124, 58, 237, 0.1)',
    borderWidth: 1,
    borderColor: '#7C3AED',
  },
  secondaryBtnText: { color: '#7C3AED', fontWeight: '600', fontSize: 12 },
});

export default ReportScreen;
