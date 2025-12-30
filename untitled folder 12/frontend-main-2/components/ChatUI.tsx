import React, { useRef, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, FlatList, KeyboardAvoidingView, Platform, ActivityIndicator, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useResponsiveDimensions } from '../hooks/useResponsiveDimensions';
import { renderMarkdown } from '../utils/markdownRenderer';
import MathBubble from './MathBubble';

interface ChatUIProps {
    conversation: { ai?: string; user?: string }[];
    onSend: () => void;
    input: string;
    setInput: (text: string) => void;
    loading: boolean;
    completed?: boolean;
    placeholder?: string;
    children?: React.ReactNode;
}

const COLORS = {
    bubbleAI: '#F6F3FF',
    bubbleUser: '#7A74C6',
    aiText: '#1F2937',
    userText: '#FFFFFF',
    inputBg: '#FFFFFF',
    send: '#6D5DF6', // Primary Brand Purple
    border: 'transparent',
};

const ChatUI: React.FC<ChatUIProps> = ({
    conversation,
    onSend,
    input,
    setInput,
    loading,
    completed = false,
    placeholder = "Ask a question or type '/' for commands...",
    children
}) => {
    const flatListRef = useRef<FlatList>(null);
    const dimensions = useResponsiveDimensions();
    const isDesktop = dimensions.width >= 768;

    const scrollToBottom = () => {
        if (flatListRef.current) {
            requestAnimationFrame(() => {
                flatListRef.current?.scrollToEnd({ animated: false });
            });
        }
    };

    useEffect(() => {
        scrollToBottom();
    }, [conversation]);

    const renderBubble = ({ item, index }: { item: { ai?: string; user?: string }; index: number }) => {
        const bubbleFontSize = isDesktop ? 16 : 15;
        const bubblePadding = isDesktop ? 20 : 16;
        const bubbleRadius = 24;

        if (item.ai) {
            const stylesObj = {
                text: { ...styles.bubbleAITxt, fontSize: bubbleFontSize, lineHeight: bubbleFontSize * 1.5 },
                header: { ...styles.bubbleAITxt, fontSize: bubbleFontSize + 2, fontWeight: '700', color: COLORS.aiText }
            };
            const hasMath = /(\$\$|\\\[|\\\(|\$)/.test(item.ai);

            return (
                <View style={[styles.bubbleWrapAI, { paddingHorizontal: isDesktop ? 32 : 16 }]} key={index}>
                    <View style={styles.avatarAI}>
                        <Ionicons name="sparkles" size={14} color="#FFF" />
                    </View>
                    <View style={{ flex: 1, maxWidth: isDesktop ? '75%' : '85%' }}>
                        <Text style={styles.senderName}>Zen Guide</Text>
                        <View style={[styles.bubbleAI, { padding: bubblePadding, borderRadius: bubbleRadius, borderTopLeftRadius: 4 }]}>
                            {hasMath ? <MathBubble content={item.ai} isDesktop={isDesktop} /> : renderMarkdown(item.ai, stylesObj)}
                        </View>
                        {/* Specific Suggestions for First Message Only */}
                        {index === 0 && (
                            <View style={styles.suggestionsContainer}>
                                {['Create Study Plan', 'Biology Summary', 'Math Practice'].map((s, i) => (
                                    <TouchableOpacity key={i} style={styles.suggestionChip}>
                                        <Text style={styles.suggestionText}>{['📅', '🧬', '✏️'][i]} {s}</Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        )}
                    </View>
                </View>
            );
        }
        if (item.user) {
            return (
                <View style={[styles.bubbleWrapUser, { paddingHorizontal: isDesktop ? 32 : 16 }]} key={index}>
                    <View style={[styles.bubbleUser, { padding: bubblePadding, borderRadius: bubbleRadius, borderBottomRightRadius: 4, maxWidth: isDesktop ? '75%' : '85%' }]}>
                        <Text style={[styles.bubbleUserTxt, { fontSize: bubbleFontSize, lineHeight: bubbleFontSize * 1.5 }]}>{item.user}</Text>
                    </View>
                    <View style={styles.avatarUser}>
                        <Ionicons name="person" size={14} color="#A78BFA" />
                    </View>
                </View>
            );
        }
        return null;
    };

    return (
        <View style={{ flex: 1, width: '100%' }}>
            <FlatList
                ref={flatListRef}
                data={conversation}
                keyExtractor={(_, idx) => idx.toString()}
                renderItem={renderBubble}
                style={{ flex: 1 }}
                contentContainerStyle={{ paddingBottom: completed ? 220 : 180, paddingTop: isDesktop ? 32 : 24, flexGrow: 1 }}
                onContentSizeChange={scrollToBottom}
                onLayout={scrollToBottom}
                ListHeaderComponent={
                    <View style={{ alignItems: 'center', marginBottom: 24, marginTop: 8 }}>
                        <View style={{ backgroundColor: '#EFEAFF', paddingVertical: 4, paddingHorizontal: 10, borderRadius: 999 }}>
                            <Text style={{ fontSize: 11, fontWeight: '700', color: '#6D5DF6' }}>TODAY'S SESSION</Text>
                        </View>
                    </View>
                }
            />

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' || Platform.OS === 'web' ? 'padding' : 'height'}
                style={styles.inputBarRow}
                keyboardVerticalOffset={Platform.OS === 'web' ? 0 : 20}
            >
                <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 12, paddingHorizontal: isDesktop ? 32 : 16, maxWidth: 1000, alignSelf: 'center', width: '100%' }}>
                    {/* Floating Input Pill */}
                    <View style={[styles.floatingInputContainer, { flex: 1 }]}>
                        <TextInput
                            placeholder={placeholder}
                            placeholderTextColor="#9CA3AF"
                            value={input}
                            onChangeText={setInput}
                            style={[styles.inputBox, { fontSize: 16 }]}
                            multiline
                            editable={!completed && !loading}
                            onKeyPress={(e: any) => {
                                if (e.nativeEvent.key === 'Enter' && !e.nativeEvent.shiftKey) {
                                    e.preventDefault();
                                    onSend();
                                }
                            }}
                        />

                        <TouchableOpacity style={styles.micButton}>
                            <Ionicons name="mic-outline" size={22} color="#9CA3AF" />
                        </TouchableOpacity>
                    </View>

                    {/* Send FAB */}
                    <TouchableOpacity
                        style={styles.sendFab}
                        onPress={onSend}
                        disabled={completed || loading || !input.trim()}
                    >
                        {loading ? <ActivityIndicator color="#fff" size={20} /> : <Ionicons name="arrow-up" size={24} color="#FFF" />}
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
            {children}
        </View>
    );
};

const styles = StyleSheet.create({
    bubbleWrapAI: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 24, paddingLeft: 8 },
    avatarAI: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#6D5DF6', justifyContent: 'center', alignItems: 'center', marginRight: 12, marginTop: 4 },
    senderName: { fontSize: 12, fontWeight: '600', color: '#6D5DF6', marginBottom: 6, marginLeft: 4 },
    bubbleAI: { backgroundColor: COLORS.bubbleAI, borderRadius: 20, borderTopLeftRadius: 4, borderLeftWidth: 3, borderLeftColor: '#6D5DF6', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 1 },
    bubbleAITxt: { color: COLORS.aiText, fontWeight: '400' },

    // User Bubble
    bubbleWrapUser: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'flex-start', marginBottom: 24, paddingRight: 8 },
    bubbleUser: { backgroundColor: COLORS.bubbleUser, borderRadius: 20 },
    bubbleUserTxt: { color: COLORS.userText, fontWeight: '500' },
    avatarUser: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#EDE9FE', justifyContent: 'center', alignItems: 'center', marginLeft: 12, marginTop: 4 },

    // Input Area
    inputBarRow: { width: '100%', paddingVertical: 16, backgroundColor: 'transparent' },
    floatingInputContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', borderRadius: 999, paddingVertical: 6, paddingHorizontal: 8, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 12, elevation: 4 },
    inputBox: { flex: 1, color: '#1F2937', maxHeight: 100, paddingHorizontal: 12, paddingTop: Platform.OS === 'ios' ? 8 : 0 },
    attachButton: { padding: 8 },
    micButton: { padding: 8 },
    sendFab: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#6D5DF6', justifyContent: 'center', alignItems: 'center', shadowColor: '#6D5DF6', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 6 },

    // Suggestions
    suggestionsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
    suggestionChip: { backgroundColor: '#F3E8FF', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 12 },
    suggestionText: { fontSize: 13, color: '#6B21A8', fontWeight: '600' },
});

export default ChatUI;
