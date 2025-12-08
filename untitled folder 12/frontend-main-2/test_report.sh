#!/bin/bash

# Generate a unique session ID
SESSION_ID="test_$(date +%s)"
echo "🔵 Session ID: $SESSION_ID"
echo ""

# Your token (from previous requests)
TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjY5MTJlMmExYjliNGNkZDNjOWY1MTNiNiIsImlhdCI6MTc2Mjg0NTM0NSwiZXhwIjoxNzYyOTMxNzQ1fQ.iFNPWH7HzonGdFk8CypVXklJe63BNHbFKF0XXbHRuS0"

# Step 1: Send one message to the chat
echo "📤 Step 1: Sending message to chat..."
CHAT_RESPONSE=$(curl -s -X POST "https://srv1116243.hstgr.cloud/chat" \
  -H "Content-Type: application/json" \
  -d "{
    \"text\": \"How can I manage my anxiety?\",
    \"name\": \"TestUser\",
    \"question_index\": 0,
    \"token\": \"$TOKEN\"
  }")

echo "Chat Response:"
echo "$CHAT_RESPONSE" | jq . 2>/dev/null || echo "$CHAT_RESPONSE"
echo ""

# Step 2: Save the chat
echo "💾 Step 2: Saving chat..."
SAVE_RESPONSE=$(curl -s -X POST "https://srv1116243.hstgr.cloud/save_chat" \
  -H "Content-Type: application/json" \
  -d "{
    \"session_id\": \"$SESSION_ID\",
    \"conversation\": [
      {\"user\": \"How can I manage my anxiety?\"},
      $CHAT_RESPONSE
    ],
    \"token\": \"$TOKEN\"
  }")

echo "Save Response:"
echo "$SAVE_RESPONSE" | jq . 2>/dev/null || echo "$SAVE_RESPONSE"
echo ""

# Step 3: Generate report
echo "📊 Step 3: Generating report..."
sleep 2
REPORT_RESPONSE=$(curl -s -X POST "https://srv1116243.hstgr.cloud/generate_report" \
  -H "Content-Type: application/json" \
  -d "{
    \"sessionid\": \"$SESSION_ID\",
    \"token\": \"$TOKEN\"
  }")

echo "Report Response:"
echo "$REPORT_RESPONSE" | jq . 2>/dev/null || echo "$REPORT_RESPONSE"
echo ""
echo "📋 Full Report Length: $(echo "$REPORT_RESPONSE" | wc -c) bytes"

