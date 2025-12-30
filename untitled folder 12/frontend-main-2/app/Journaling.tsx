import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, ScrollView, TextInput, Dimensions, Platform, Alert, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, useNavigation } from 'expo-router';
import { Ionicons, MaterialIcons, Feather } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';

const COLORS = {
    bgGradient: ['#FDF4FF', '#FFF8F0'], // Soft Pink -> Cream
    primary: '#8B5CF6',
    secondary: '#A78BFA',
    text: '#1F2937',
    textLight: '#6B7280',
    white: '#FFFFFF',
    purpleLight: '#F3E8FF',
    purpleDark: '#7C3AED',
};

const API_BASE = 'https://srv1116243.hstgr.cloud/journal';

const Journaling = () => {
    const router = useRouter();
    const navigation = useNavigation();
    const { user } = useAuth();
    const { width } = Dimensions.get('window');
    const isDesktop = width >= 768;

    // Data State
    const [prompt, setPrompt] = useState<{ text: string, prompt_id: string } | null>(null);
    const [recentEntries, setRecentEntries] = useState<any[]>([]);
    const [streak, setStreak] = useState(0);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    // Form State
    const [mood, setMood] = useState<string | null>(null);
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [activeTab, setActiveTab] = useState('New Entry');
    const [saving, setSaving] = useState(false);

    // Timer Ref
    const startTime = useRef(Date.now());

    const moods = ['😊', '😃', '😐', '😢']; // Supported emojis

    useEffect(() => {
        if (user?.id) {
            fetchData();
            // Reset timer on mount (or when user loads)
            startTime.current = Date.now();
        }
    }, [user]);

    const fetchData = async () => {
        if (!user?.id) return;

        try {
            // Don't set loading true if refreshing after save, only initial
            if (recentEntries.length === 0) setLoading(true);
            setErrorMsg(null);

            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 10000); // 10s Timeout

            const fetchWithTimeout = (url: string) => fetch(url, { signal: controller.signal }).then(r => r.json());

            const [promptRes, entriesRes, streakRes] = await Promise.all([
                fetchWithTimeout(`${API_BASE}/daily-prompt`),
                fetchWithTimeout(`${API_BASE}/recent-entries?user_id=${user.id}&limit=5`),
                fetchWithTimeout(`${API_BASE}/streak?user_id=${user.id}`)
            ]);

            clearTimeout(timeoutId);

            if (promptRes.success && promptRes.prompt) setPrompt(promptRes.prompt);
            if (entriesRes.success) setRecentEntries(entriesRes.recent_entries);
            if (streakRes.success) setStreak(streakRes.current_streak);
        } catch (error: any) {
            console.error("Failed to fetch data", error);
            setErrorMsg(error.name === 'AbortError' ? "Network timed out. Server unreachable." : "Failed to load journal data.");
        } finally {
            setLoading(false);
        }
    };

    const handleSaveEntry = async () => {
        if (!user?.id) {
            Alert.alert("Authentication Error", "You must be logged in to save entries.");
            return;
        }
        if (!mood) {
            Alert.alert("Missing Mood", "Please select how you are feeling.");
            return;
        }
        if (title.length < 3) {
            Alert.alert("Title too short", "Please give your entry a title (min 3 chars).");
            return;
        }
        if (content.length < 10) {
            Alert.alert("Keep writing...", "Please write a bit more content (min 10 chars).");
            return;
        }

        setSaving(true);
        const timeSpent = Math.floor((Date.now() - startTime.current) / 1000);

        try {
            const payload = {
                user_id: user.id,
                mood: mood,
                title: title,
                content: content,
                tags: ["#journal"], // Default tag
                time_spent: timeSpent
            };
            console.log("Saving Entry:", payload);

            const response = await fetch(`${API_BASE}/entry`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const data = await response.json();

            if (data.success) {
                Alert.alert("Saved!", `Entry saved successfully.\nCurrent Streak: ${data.current_streak} days 🔥`);

                // Clear Form
                setMood(null);
                setTitle('');
                setContent('');
                startTime.current = Date.now(); // Reset timer for next entry

                // Refresh Data to show new entry in list
                fetchData();
            } else {
                Alert.alert("Error", data.error || "Failed to save entry.");
            }
        } catch (error) {
            Alert.alert("Network Error", "Could not connect to the server.");
        } finally {
            setSaving(false);
        }
    };

    return (
        <View style={{ flex: 1 }}>
            <LinearGradient colors={['#FFF0F5', '#F3E8FF']} style={{ flex: 1 }}>
                <SafeAreaView style={{ flex: 1 }}>
                    <ScrollView contentContainerStyle={{ padding: 24, paddingBottom: 100 }} showsVerticalScrollIndicator={false}>

                        {/* Header Row */}
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                            <TouchableOpacity
                                onPress={() => {
                                    if (navigation.canGoBack()) {
                                        navigation.goBack();
                                    } else {
                                        router.replace('/ZenMode');
                                    }
                                }}
                                style={styles.iconBtn}
                            >
                                <Ionicons name="arrow-back" size={20} color="#4B5563" />
                            </TouchableOpacity>

                            <View style={styles.brandPill}>
                                <Text style={{ fontSize: 12, fontWeight: '800', color: '#7C3AED', letterSpacing: 0.5 }}>ZENARK</Text>
                                <MaterialIcons name="eco" size={14} color="#22C55E" />
                                <View style={{ width: 1, height: 12, backgroundColor: '#E5E7EB' }} />
                                <Text style={{ fontSize: 12, fontWeight: '500', color: '#8B5CF6' }}>Meditation Space</Text>
                            </View>

                            <TouchableOpacity style={styles.iconBtn}>
                                <Ionicons name="moon-outline" size={20} color="#4B5563" />
                            </TouchableOpacity>
                        </View>

                        {/* Title & Streak Section */}
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 32, flexWrap: 'wrap', gap: 16 }}>
                            <View>
                                <Text style={{ fontSize: 36, fontWeight: '900', color: '#7C3AED', marginBottom: 8 }}>Journaling</Text>
                                <Text style={{ fontSize: 15, color: '#6B7280' }}>Reflect on your day and clear your mind.</Text>
                            </View>

                            <View style={styles.streakPill}>
                                <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: '#FAF5FF', justifyContent: 'center', alignItems: 'center' }}>
                                    <MaterialIcons name="local-fire-department" size={20} color="#8B5CF6" />
                                </View>
                                <View>
                                    <Text style={{ fontSize: 10, fontWeight: '700', color: '#9CA3AF', letterSpacing: 0.5 }}>CURRENT STREAK</Text>
                                    {loading && !streak ? (
                                        <ActivityIndicator size="small" color="#4B306F" />
                                    ) : (
                                        <Text style={{ fontSize: 16, fontWeight: '800', color: '#4B306F' }}>{streak} Days</Text>
                                    )}
                                </View>
                            </View>
                        </View>

                        {/* Tabs */}
                        <View style={{ flexDirection: 'row', gap: 12, marginBottom: 32 }}>
                            {['New Entry', 'Past Reflections', 'Gratitude', 'Favorites'].map(tab => (
                                <TouchableOpacity
                                    key={tab}
                                    style={[styles.tab, activeTab === tab && styles.activeTab]}
                                    onPress={() => setActiveTab(tab)}
                                >
                                    <Text style={[styles.tabText, activeTab === tab && styles.activeTabText]}>{tab}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>

                        {errorMsg && (
                            <View style={{ backgroundColor: '#FEE2E2', padding: 16, borderRadius: 12, marginBottom: 24, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                                <Text style={{ color: '#DC2626', fontWeight: '600' }}>{errorMsg}</Text>
                                <TouchableOpacity onPress={fetchData} style={{ backgroundColor: '#FFF', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 }}>
                                    <Text style={{ color: '#DC2626', fontWeight: '700', fontSize: 12 }}>Retry</Text>
                                </TouchableOpacity>
                            </View>
                        )}

                        {/* Main Content Area */}
                        <View style={{ flexDirection: isDesktop ? 'row' : 'column', gap: 32 }}>

                            {/* Left Column: Editor */}
                            <View style={{ flex: 1.5 }}>
                                <View style={styles.editorCard}>
                                    <Text style={{ fontSize: 14, color: '#6B7280', marginBottom: 16 }}>How are you feeling right now?</Text>
                                    <View style={{ flexDirection: 'row', gap: 16, marginBottom: 32 }}>
                                        {moods.map((m) => (
                                            <TouchableOpacity
                                                key={m}
                                                style={[styles.moodBtn, mood === m && styles.moodBtnActive]}
                                                onPress={() => setMood(m)}
                                            >
                                                <Text style={{ fontSize: 24 }}>{m}</Text>
                                            </TouchableOpacity>
                                        ))}
                                    </View>

                                    <TextInput
                                        value={title}
                                        onChangeText={setTitle}
                                        placeholder="Title your thought..."
                                        placeholderTextColor="#9CA3AF"
                                        style={{ fontSize: 24, fontWeight: '800', color: '#1F2937', marginBottom: 16 }}
                                    />

                                    <TextInput
                                        value={content}
                                        onChangeText={setContent}
                                        multiline
                                        placeholder="Start writing here..."
                                        placeholderTextColor="#D1D5DB"
                                        style={{ fontSize: 16, color: '#4B5563', lineHeight: 26, minHeight: 200, textAlignVertical: 'top' }}
                                    />

                                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 32 }}>
                                        <View style={{ flexDirection: 'row', gap: 24 }}>
                                            <TouchableOpacity style={styles.toolBtn}><Feather name="image" size={18} color="#9CA3AF" /><Text style={styles.toolText}>Image</Text></TouchableOpacity>
                                            <TouchableOpacity style={styles.toolBtn}><Feather name="mic" size={18} color="#9CA3AF" /><Text style={styles.toolText}>Mic</Text></TouchableOpacity>
                                            <TouchableOpacity style={styles.toolBtn}><Feather name="tag" size={18} color="#9CA3AF" /><Text style={styles.toolText}>Label</Text></TouchableOpacity>
                                        </View>
                                        <TouchableOpacity
                                            style={[styles.saveBtn, (saving || !user) && { opacity: 0.7 }]}
                                            onPress={handleSaveEntry}
                                            disabled={saving}
                                        >
                                            {saving ? <ActivityIndicator color="#FFF" size="small" /> : <Ionicons name="arrow-forward" size={16} color="#FFF" />}
                                            <Text style={{ color: '#FFF', fontWeight: '700' }}>{saving ? "Saving..." : "Save Entry"}</Text>
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            </View>

                            {/* Right Column: Sidebar */}
                            <View style={{ flex: 1, gap: 24 }}>

                                {/* Daily Prompt */}
                                {prompt ? (
                                    <View style={styles.promptCard}>
                                        <View style={styles.promptTag}><Text style={styles.promptTagText}>Daily Prompt</Text></View>
                                        <Text style={{ fontSize: 18, fontWeight: '800', color: '#1F2937', lineHeight: 26, marginBottom: 12 }}>"{prompt.text}"</Text>
                                        <TouchableOpacity onPress={() => {
                                            setTitle(prompt.text);
                                            setContent('');
                                        }}>
                                            <Text style={{ color: '#7C3AED', fontWeight: '700', fontSize: 14 }}>Answer this</Text>
                                        </TouchableOpacity>
                                    </View>
                                ) : (
                                    <View style={[styles.promptCard, { justifyContent: 'center', alignItems: 'center', height: 150 }]}>
                                        {loading ? <ActivityIndicator color="#7C3AED" /> : <Text style={{ color: '#9CA3AF', textAlign: 'center' }}>Prompt unavailable.{'\n'}Check your connection.</Text>}
                                    </View>
                                )}

                                {/* Recent Entries */}
                                <View>
                                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                                        <Text style={{ fontSize: 16, fontWeight: '800', color: '#1F2937' }}>Recent Entries</Text>
                                        <Text style={{ fontSize: 12, fontWeight: '700', color: '#7C3AED' }}>View All</Text>
                                    </View>

                                    {loading && recentEntries.length === 0 ? (
                                        <ActivityIndicator color="#8B5CF6" style={{ marginTop: 20 }} />
                                    ) : (
                                        <>
                                            {recentEntries.length === 0 && <Text style={{ color: '#9CA3AF', fontStyle: 'italic', marginTop: 8 }}>{user ? (errorMsg ? "Failed to load entries." : "No entries yet.") : "Please login to see entries."}</Text>}
                                            {recentEntries.map((entry) => (
                                                <View key={entry.id} style={[styles.entryCard, { marginBottom: 16 }]}>
                                                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                                                        <Text style={{ fontSize: 12, color: '#9CA3AF', fontWeight: '600' }}>{entry.date}</Text>
                                                        <Text>{entry.mood}</Text>
                                                    </View>
                                                    <Text style={{ fontSize: 15, fontWeight: '700', color: '#1F2937', marginBottom: 8 }} numberOfLines={1}>{entry.title || "Untitled"}</Text>
                                                    <Text style={{ fontSize: 13, color: '#6B7280', lineHeight: 20, marginBottom: 12 }} numberOfLines={2}>{entry.preview || "No content."}</Text>

                                                    <View style={{ flexDirection: 'row', gap: 8 }}>
                                                        {entry.tags && entry.tags.map((tag: string, i: number) => (
                                                            <View key={i} style={[styles.tag, { backgroundColor: '#EFF6FF' }]}>
                                                                <Text style={{ fontSize: 10, fontWeight: '700', color: '#3B82F6' }}>{tag.replace('#', '').toUpperCase()}</Text>
                                                            </View>
                                                        ))}
                                                    </View>
                                                </View>
                                            ))}
                                        </>
                                    )}
                                </View>

                            </View>
                        </View>

                        {/* Bottom Recommendations */}
                        <View style={{ marginTop: 48 }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 24 }}>
                                <View style={{ width: 4, height: 24, backgroundColor: '#7C3AED', borderRadius: 2 }} />
                                <Text style={{ fontSize: 18, fontWeight: '800', color: '#1F2937' }}>Recommended for Journaling</Text>
                            </View>

                            <View style={{ flexDirection: 'row', gap: 16, flexWrap: 'wrap' }}>
                                {[
                                    { title: 'Lo-Fi Beats', desc: 'Focus & Write', icon: 'headphones', color: '#FEF3C7' },
                                    { title: 'Ocean Sounds', desc: 'Deep Relaxation', icon: 'umbrella', color: '#CCFBF1' },
                                    { title: 'Forest Rain', desc: 'Calm Atmosphere', icon: 'cloud-rain', color: '#FCE7F3' }
                                ].map((track, i) => (
                                    <TouchableOpacity key={i} style={styles.recCard}>
                                        <View style={[styles.recIcon, { backgroundColor: track.color }]}>
                                            {/* Placeholder Icon */}
                                        </View>
                                        <View>
                                            <Text style={{ fontSize: 14, fontWeight: '700', color: '#1F2937' }}>{track.title}</Text>
                                            <Text style={{ fontSize: 12, color: '#6B7280' }}>{track.desc}</Text>
                                        </View>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>

                    </ScrollView>
                </SafeAreaView>
            </LinearGradient>
        </View>
    );
};

const styles = StyleSheet.create({
    iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FFF', justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
    brandPill: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FFF', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, shadowColor: '#8B5CF6', shadowOpacity: 0.1, shadowRadius: 10, elevation: 4 },
    streakPill: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#FFF', padding: 8, paddingRight: 20, borderRadius: 24, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },

    tab: { paddingVertical: 10, paddingHorizontal: 20, borderRadius: 20, backgroundColor: '#FFF' },
    activeTab: { backgroundColor: '#8B5CF6' },
    tabText: { fontWeight: '600', color: '#6B7280' },
    activeTabText: { color: '#FFF' },

    editorCard: { backgroundColor: '#FFF', borderRadius: 24, padding: 32, shadowColor: '#8B5CF6', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.05, shadowRadius: 24, elevation: 4, minHeight: 500 },
    moodBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#F9FAFB', justifyContent: 'center', alignItems: 'center' },
    moodBtnActive: { backgroundColor: '#F3E8FF', borderWidth: 2, borderColor: '#8B5CF6' },

    toolBtn: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    toolText: { fontSize: 12, fontWeight: '600', color: '#9CA3AF' },
    saveBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#8B5CF6', paddingVertical: 12, paddingHorizontal: 24, borderRadius: 20 },

    promptCard: { backgroundColor: '#F3E8FF', padding: 24, borderRadius: 24, alignItems: 'flex-start', minHeight: 120, justifyContent: 'center' },
    promptTag: { backgroundColor: '#FFF', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, marginBottom: 12 },
    promptTagText: { fontSize: 10, fontWeight: '700', color: '#7C3AED' },

    entryCard: { backgroundColor: '#FFF', padding: 20, borderRadius: 20, shadowColor: '#000', shadowOpacity: 0.03, shadowRadius: 8, elevation: 2 },
    tag: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, alignSelf: 'flex-start' },

    recCard: { flex: 1, minWidth: 200, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#FFF', padding: 16, borderRadius: 16 },
    recIcon: { width: 40, height: 40, borderRadius: 12 },
});

export default Journaling;
