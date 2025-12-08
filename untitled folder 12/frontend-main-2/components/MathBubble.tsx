import React, { useState, useEffect } from 'react';
import { View, ActivityIndicator, Platform } from 'react-native';
import { WebView } from 'react-native-webview';

interface MathBubbleProps {
  content: string;
  isDesktop?: boolean;
}

const MathBubble: React.FC<MathBubbleProps> = ({ content, isDesktop = false }) => {
  const [height, setHeight] = useState(100);

  // Basic Markdown to HTML conversion (simple replacement for bold/italic)
  // For complex markdown + math, we rely on MathJax to handle the math, 
  // and simple regex for basic formatting.
  const formatContent = (text: string) => {
    let html = text
      // Escape HTML characters
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      // Bold
      .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
      // Italic
      .replace(/\*(.*?)\*/g, "<em>$1</em>")
      // Newlines to <br>
      .replace(/\n/g, "<br/>");
    return html;
  };

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
      <script src="https://polyfill.io/v3/polyfill.min.js?features=es6"></script>
      <script>
        window.MathJax = {
          tex: {
            inlineMath: [['$', '$'], ['\\\\(', '\\\\)']],
            displayMath: [['$$', '$$'], ['\\\\[', '\\\\]']],
            processEscapes: true,
            packages: {'[+]': ['noerrors', 'noundefined', 'mhchem', 'ams', 'color']}
          },
          loader: {load: ['[tex]/noerrors', '[tex]/noundefined', '[tex]/mhchem', '[tex]/ams', '[tex]/color']}
        };
      </script>
      <script id="MathJax-script" async src="https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-mml-chtml.js"></script>
      <style>
        body { 
            font-family: -apple-system, system-ui, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; 
            font-size: ${isDesktop ? '18px' : '17px'}; 
            color: #995AE0; 
            padding: 0; 
            margin: 0; 
            background-color: transparent;
            line-height: 1.6;
        }
        strong { font-weight: 800; color: #8B5FA8; }
        em { font-style: italic; }
      </style>
    </head>
    <body>
      <div id="content">${formatContent(content)}</div>
      <script>
        // Send height update
        function sendHeight() {
            if (window.ReactNativeWebView) {
                window.ReactNativeWebView.postMessage(document.body.scrollHeight);
            } else {
                window.parent.postMessage(document.body.scrollHeight, '*');
            }
        }
        
        // Wait for MathJax to render
        window.addEventListener('load', sendHeight);
        // Also check periodically in case of dynamic loading
        setInterval(sendHeight, 500);
      </script>
    </body>
    </html>
    `;

  if (Platform.OS === 'web') {
    return (
      <View style={{ width: '100%', overflow: 'hidden', backgroundColor: 'transparent' }}>
        <iframe
          srcDoc={htmlContent}
          style={{
            width: '100%',
            height: `${height}px`,
            border: 'none',
            backgroundColor: 'transparent',
            overflow: 'hidden'
          }}
          scrolling="no"
          onLoad={(e) => {
            // Listen for messages from iframe
            window.addEventListener('message', (event) => {
              // Verify origin if needed, but here we use srcDoc so origin is null/opaque
              const h = Number(event.data);
              if (h > 0 && h !== height) {
                setHeight(h + 20);
              }
            });
          }}
        />
      </View>
    );
  }

  return (
    <View style={{ height: height, width: '100%', overflow: 'hidden', backgroundColor: 'transparent' }}>
      <WebView
        originWhitelist={['*']}
        source={{ html: htmlContent }}
        style={{ backgroundColor: 'transparent' }}
        scrollEnabled={false}
        onMessage={(event) => {
          const h = Number(event.nativeEvent.data);
          if (h > 0 && h !== height) {
            setHeight(h + 20); // Add buffer
          }
        }}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
};

export default MathBubble;
