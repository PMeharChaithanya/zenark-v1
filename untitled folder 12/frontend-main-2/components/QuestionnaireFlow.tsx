import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert, SafeAreaView, ActivityIndicator } from 'react-native';
import { apiService, Questionnaire, QuestionnaireReport } from '../services/apiService';

interface CompletionMeta { id: string; week?: number; isInitial?: boolean }
interface QuestionnaireFlowProps {
  questionnaire?: Questionnaire | null;
  onCompleted: (meta: CompletionMeta) => void;
  onCancel: () => void;
}

const QuestionnaireFlow: React.FC<QuestionnaireFlowProps> = ({ questionnaire: propQuestionnaire, onCompleted, onCancel }) => {
  const [questionnaire, setQuestionnaire] = useState<Questionnaire | null>(propQuestionnaire || null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(!propQuestionnaire);
  const [submitting, setSubmitting] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [report, setReport] = useState<QuestionnaireReport | null>(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  useEffect(() => {
    if (propQuestionnaire) {
      setQuestionnaire(propQuestionnaire);
      setLoading(false);
    } else {
      const fetchQuestionnaire = async () => {
        try {
          const nextQuestionnaire = await apiService.getNextQuestionnaire();
          setQuestionnaire(nextQuestionnaire);
        } catch (error) {
          Alert.alert('Error', 'Failed to load questionnaire.');
        } finally {
          setLoading(false);
        }
      };

      fetchQuestionnaire();
    }
  }, [propQuestionnaire]);

  const handleAnswer = async (questionId: string, answerValue: number) => {
    setAnswers(prev => ({ ...prev, [questionId]: answerValue }));
    try {
      await apiService.submitOrUpdateAnswer(questionId, String(answerValue), questionnaire?.id);
    } catch (error) {
      console.error('Failed to save answer:', error);
    }
  };

  const handleNext = async () => {
    if (!questionnaire) return;
    const current = questionnaire.questions[currentQuestionIndex];
    // Enforce selection before moving ahead
    if (typeof answers[current.id] === 'undefined') {
      Alert.alert('Select an answer', 'Please choose an option to continue.');
      return;
    }
    if (currentQuestionIndex < questionnaire.questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    } else {
      await handleSubmit();
    }
  };

  const handleBack = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
    }
  };

  const fetchReport = async (qid: string) => {
    setReportLoading(true);
    setReportError(null);
    try {
      const r = await apiService.getReportForQuestionnaire(qid);
      setReport(r);
    } catch (e: any) {
      setReportError(e?.message || 'Failed to load report');
    } finally {
      setReportLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!questionnaire) return;

    try {
      setSubmitting(true);
      for (const questionId in answers) {
        await apiService.submitOrUpdateAnswer(questionId, String(answers[questionId]), questionnaire.id);
      }
      await apiService.markQuestionnaireCompleted(questionnaire.id);
      setCompleted(true);
      fetchReport(questionnaire.id);
    } catch (error) {
      Alert.alert('Error', 'Failed to submit questionnaire.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <Text>Loading questionnaire...</Text>;
  }

  if (!questionnaire) {
    return <Text>No questionnaire available.</Text>;
  }

  if (completed) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.successWrap}>
          <Text style={styles.successEmoji}>🎉</Text>
          <Text style={styles.successTitle}>All done!</Text>
          <Text style={styles.successText}>Your responses were submitted successfully.</Text>

          <View style={styles.reportCard}>
            <Text style={styles.reportTitle}>Report</Text>
            {reportLoading ? (
              <ActivityIndicator />
            ) : reportError ? (
              <Text style={styles.reportError}>{reportError}</Text>
            ) : report ? (
              <>
                {report.title ? <Text style={styles.reportLine}>{String(report.title)}</Text> : null}
                {report.summary ? <Text style={styles.reportLine}>{String(report.summary)}</Text> : null}
                {typeof report.score !== 'undefined' ? (
                  <Text style={styles.reportLine}>Score: {typeof report.score === 'number' ? report.score : JSON.stringify(report.score)}</Text>
                ) : null}
              </>
            ) : (
              <Text style={styles.reportLine}>No report yet. Please check later.</Text>
            )}
          </View>

          <View style={styles.actionsRow}>
            <TouchableOpacity style={[styles.button, styles.doneButton]} onPress={() => onCompleted({ id: questionnaire.id, week: questionnaire.week, isInitial: questionnaire.isInitial })}>
              <Text style={styles.buttonText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  const currentQuestion = questionnaire.questions[currentQuestionIndex];
  const progress = questionnaire ? (currentQuestionIndex + 1) / questionnaire.questions.length : 0;

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <View style={styles.headerPlaceholder} />
        <Text style={styles.headerTitle}>Questionnaire</Text>
        <TouchableOpacity style={styles.closeButton} onPress={onCancel}>
          <Text style={styles.closeButtonText}>✕</Text>
        </TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.progressBarContainer}>
          <View style={[styles.progressBar, { width: `${progress * 100}%` }]} />
        </View>
        <Text style={styles.question}>{currentQuestion.question}</Text>

        {currentQuestion.type === 'options' && currentQuestion.optionValues?.map(option => {
          const isSelected = answers[currentQuestion.id] === option.value;
          return (
            <TouchableOpacity
              key={option.label}
              style={[styles.option, isSelected && styles.optionSelected]}
              onPress={() => handleAnswer(currentQuestion.id, option.value)}
            >
              <Text style={[styles.optionText, isSelected && styles.optionTextSelected]}>{option.label}</Text>
            </TouchableOpacity>
          );
        })}

        <View style={styles.navigationButtons}>
          {currentQuestionIndex > 0 && (
            <TouchableOpacity style={[styles.button, styles.backButton]} onPress={handleBack}>
              <Text style={[styles.buttonText, { color: '#333' }]}>Back</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={[styles.button, submitting && { opacity: 0.7 }]} onPress={handleNext} disabled={submitting}>
            <Text style={styles.buttonText}>{currentQuestionIndex < questionnaire.questions.length - 1 ? 'Next' : (submitting ? 'Submitting…' : 'Submit')}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F7F7F7',
  },
  container: {
    flexGrow: 1,
    padding: 20,
    justifyContent: 'center',
    backgroundColor: '#F7F7F7',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
    backgroundColor: '#FFFFFF',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  headerPlaceholder: {
    width: 30,
  },
  closeButton: {
    padding: 5,
  },
  closeButtonText: {
    fontSize: 24,
    color: '#888',
    fontWeight: '400',
  },
  question: {
    fontSize: 20,
    marginBottom: 30,
    textAlign: 'center',
    color: '#555',
  },
  option: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 12,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  optionSelected: {
    backgroundColor: '#B67BD7',
    borderColor: '#A057C4',
  },
  optionText: {
    textAlign: 'center',
    fontSize: 18,
    color: '#333',
  },
  optionTextSelected: {
    color: 'white',
    fontWeight: 'bold',
  },
  button: {
    backgroundColor: '#B67BD7',
    paddingVertical: 18,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 20,
    flex: 1,
    shadowColor: '#B67BD7',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 5,
  },
  backButton: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  navigationButtons: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 20,
    gap: 15,
  },
  progressBarContainer: {
    height: 12,
    backgroundColor: '#e0e0e0',
    borderRadius: 6,
    overflow: 'hidden',
    marginBottom: 30,
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#B67BD7',
    borderRadius: 6,
  },
  buttonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 18,
  },
  successWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  successEmoji: { fontSize: 48, marginBottom: 8 },
  successTitle: { fontSize: 24, fontWeight: '800', marginBottom: 6, color: '#2E2A67' },
  successText: { fontSize: 16, color: '#4B5563', textAlign: 'center', marginBottom: 16 },
  reportCard: {
    width: '100%',
    maxWidth: 460,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#E5E7EB',
    marginBottom: 14,
  },
  reportTitle: { fontSize: 16, fontWeight: '800', marginBottom: 8, color: '#111827' },
  reportLine: { fontSize: 14, color: '#374151', marginBottom: 6 },
  reportError: { fontSize: 14, color: '#DC2626' },
  actionsRow: { flexDirection: 'row', gap: 12 },
  doneButton: { backgroundColor: '#111827' },
});

export default QuestionnaireFlow;
