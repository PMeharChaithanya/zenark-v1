import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

// Render inline markdown-like formatting for **bold** and *italic*
// Returns an array of React <Text> nodes (safe for RN)
export const renderInlineFormattedText = (text: string, style?: any, keyPrefix = ''): React.ReactNode[] => {
    if (!text) return [<Text key={`${keyPrefix}-empty`} style={style} />];

    // Split around bold tokens (**...**). Keep tokens.
    // Fix: Use non-greedy match (.*?) to handle multiple bold sections or complex content
    const tokens = text.split(/(\*\*.*?\*\*)/g).filter(Boolean);
    const nodes: React.ReactNode[] = [];

    let idx = 0;
    for (const token of tokens) {
        if (/^\*\*.*?\*\*$/.test(token)) {
            const inner = token.slice(2, -2);
            nodes.push(
                <Text key={`${keyPrefix}-b-${idx++}`} style={[style, { fontWeight: '800' }]}>{inner}</Text>
            );
        } else {
            // inside this token, replace *italic* tokens
            const subtokens = token.split(/(\*[^*]+\*)/g).filter(Boolean);
            for (const st of subtokens) {
                if (/^\*[^*]+\*$/.test(st)) {
                    const inner = st.slice(1, -1);
                    nodes.push(
                        <Text key={`${keyPrefix}-i-${idx++}`} style={[style, { fontStyle: 'italic' }]}>{inner}</Text>
                    );
                } else {
                    nodes.push(<Text key={`${keyPrefix}-t-${idx++}`} style={style}>{st}</Text>);
                }
            }
        }
    }

    return nodes;
};

// General Markdown Renderer for Chat and Reports
export const renderMarkdown = (content: string, stylesObj: any, keyPrefix = ''): React.ReactNode => {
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
                    <Text style={{ marginRight: 10, fontWeight: '700', fontSize: 16, color: stylesObj.text?.color || '#4B306F' }}>
                        {isNumber ? `${i + 1}.` : '•'}
                    </Text>
                    <Text style={[stylesObj.text, { flex: 1 }]}>{renderInlineFormattedText(it.trim(), stylesObj.text, `${keyPrefix}-li-${i}`)}</Text>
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

        // handle headings: ### Heading or **Heading**
        if (line.startsWith('### ')) {
            flushList();
            const inner = line.replace(/^###\s*/, '').trim();
            children.push(
                <View key={`${keyPrefix}-h3-${localIndex++}`} style={{ marginTop: 12, marginBottom: 8 }}>
                    <Text style={[stylesObj.header, { fontSize: 18 }]}>{inner}</Text>
                    <View style={{ height: 2, backgroundColor: stylesObj.header?.color || '#B67BD7', marginTop: 4, opacity: 0.3, width: 40 }} />
                </View>
            );
            continue;
        }

        // handle headings that are fully bolded: e.g. **Personal Wellness Guide**
        if (/^\*\*.*\*\*$/.test(line)) {
            flushList();
            const inner = line.replace(/^\*\*|\*\*$/g, '').trim();
            children.push(
                <View key={`${keyPrefix}-h-${localIndex++}`} style={{ marginTop: 12, marginBottom: 8 }}>
                    <Text style={stylesObj.header}>{inner}</Text>
                </View>
            );
            continue;
        }

        // handle lines that end with ":" -> treat as subheader
        if (/^.+:\s*$/.test(line) && !line.includes('**')) { // Avoid conflict if it's just a bolded line
            flushList();
            const headerText = line.replace(/:$/, '').trim();
            children.push(
                <Text key={`${keyPrefix}-sub-${localIndex++}`} style={[stylesObj.header, { fontSize: 17, marginTop: 10, marginBottom: 6 }]}>{headerText}</Text>
            );
            continue;
        }

        // bullets starting with - or • or *
        // Fix: Allow bullet with no space or weird spacing
        if (/^[-•*](\s+|$)/.test(line) || line === '•' || line === '-') {
            const item = line.replace(/^[-•*]\s*/, '');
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
                                    color: stylesObj.text?.color || '#4B306F'
                                }}
                            >
                                {number}.
                            </Text>

                            {/* Title (bold + italic preserved) */}
                            <Text
                                style={{
                                    fontWeight: '700',
                                    fontSize: 17,
                                    color: stylesObj.text?.color || '#4B306F',
                                    flex: 1
                                }}
                            >
                                {renderInlineFormattedText(title, stylesObj.text, `${keyPrefix}-num-title-${number}`)}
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
                style={[stylesObj.text, { marginBottom: 8 }]}
            >
                {renderInlineFormattedText(line, stylesObj.text, `${keyPrefix}-p-inner-${localIndex}`)}
            </Text>
        );
    }
    flushList();

    return <View>{children}</View>;
};
