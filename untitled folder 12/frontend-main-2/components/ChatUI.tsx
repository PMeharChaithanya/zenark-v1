import React, { useRef, useEffect } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    FlatList,
    KeyboardAvoidingView,
    Platform,
    ActivityIndicator,
    StyleSheet
} from 'react-native';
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
    bubbleAI: '#ffffff',
    bubbleUser: '#F4EBFF',
    aiText: '#995AE0',
    userText: '#8B5FA8',
    inputBg: '#F4EBFF',
    send: '#B67BD7',
    border: '#E0D2FF',
};

const ChatUI: React.FC<ChatUIProps> = ({
    conversation,
    onSend,
    input,
    setInput,
    loading,
    completed = false,
    placeholder = 'Type your reply...',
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
        const bubbleFontSize = isDesktop ? 18 : 17;
        const bubblePadding = isDesktop ? 20 : 18;
        const bubbleRadius = isDesktop ? 24 : 22;

        if (item.ai) {
            const stylesObj = {
                text: { ...styles.bubbleAITxt, fontSize: bubbleFontSize, lineHeight: bubbleFontSize * 1.6 },
                header: { ...styles.bubbleAITxt, fontSize: bubbleFontSize + 2, fontWeight: '700', color: COLORS.userText }
            };
            // Check for math delimiters: $...$, $$...$$, \(...\), \[...\]
            const hasMath = /(\$\$|\\\[|\\\(|\$)/.test(item.ai);

            return (
                <View style={[styles.bubbleWrapAI, { paddingHorizontal: isDesktop ? 32 : 20 }]} key={index}>
                    <View style={[styles.bubbleAI, { padding: bubblePadding, borderRadius: bubbleRadius, borderTopLeftRadius: 8, maxWidth: isDesktop ? '70%' : '80%' }]}>
                        {hasMath ? (
                            <MathBubble content={item.ai} isDesktop={isDesktop} />
                        ) : (
                            renderMarkdown(item.ai, stylesObj)
                        )}
                    </View>
                </View>
            );
        }
        if (item.user) {
            return (
                <View style={[styles.bubbleWrapUser, { paddingHorizontal: isDesktop ? 32 : 20 }]} key={index}>
                    <View style={[styles.bubbleUser, { padding: bubblePadding, borderRadius: bubbleRadius, borderTopRightRadius: 8, maxWidth: isDesktop ? '70%' : '80%' }]}>
                        <Text style={[styles.bubbleUserTxt, { fontSize: bubbleFontSize, lineHeight: bubbleFontSize * 1.6 }]}>{item.user}</Text>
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
            />

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' || Platform.OS === 'web' ? 'padding' : 'height'}
                style={styles.inputBarRow}
                keyboardVerticalOffset={Platform.OS === 'web' ? 0 : 20}
            >
                <View style={{ flexDirection: 'row', gap: isDesktop ? 16 : 12, paddingHorizontal: isDesktop ? 32 : 20, alignItems: 'center' }}>
                    <TextInput
                        placeholder={placeholder}
                        placeholderTextColor="#B8A6D4"
                        value={input}
                        onChangeText={setInput}
                        style={[styles.inputBox, { flex: 1, fontSize: isDesktop ? 18 : 17, paddingVertical: isDesktop ? 18 : 16, paddingHorizontal: isDesktop ? 24 : 20, borderRadius: isDesktop ? 28 : 26, borderWidth: 2 }]}
                        editable={!completed && !loading}
                        onSubmitEditing={onSend}
                    />
                    <TouchableOpacity
                        style={[styles.sendBtn, { paddingHorizontal: isDesktop ? 32 : 28, paddingVertical: isDesktop ? 18 : 16, borderRadius: isDesktop ? 28 : 26, minWidth: isDesktop ? 110 : 100 }]}
                        onPress={onSend}
                        disabled={completed || loading || !input.trim()}
                    >
                        {loading ? <ActivityIndicator color="#fff" size={isDesktop ? 24 : 20} /> : <Text style={[styles.sendTxt, { fontSize: isDesktop ? 18 : 17 }]}>Send</Text>}
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
            {children}
        </View>
    );
};

const styles = StyleSheet.create({
    bubbleWrapAI: { flexDirection: 'row', justifyContent: 'flex-start', marginBottom: 24, width: '100%' },
    bubbleAI: { backgroundColor: COLORS.bubbleAI, shadowColor: '#B67BD7', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
    bubbleAITxt: { color: COLORS.aiText, fontWeight: '500' },
    bubbleWrapUser: { flexDirection: 'row', justifyContent: 'flex-end', marginBottom: 24, width: '100%' },
    bubbleUser: { backgroundColor: COLORS.bubbleUser, borderWidth: 1, borderColor: 'rgba(182, 123, 215, 0.15)' },
    bubbleUserTxt: { color: COLORS.userText, fontWeight: '500' },
    inputBarRow: { width: '100%', paddingVertical: 20, backgroundColor: 'transparent' },
    inputBox: { backgroundColor: COLORS.inputBg, color: COLORS.userText, borderColor: COLORS.border },
    sendBtn: { backgroundColor: COLORS.send, alignItems: 'center', justifyContent: 'center', shadowColor: '#B67BD7', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 4 },
    sendTxt: { color: '#fff', fontWeight: '700' },
});

export default ChatUI;
