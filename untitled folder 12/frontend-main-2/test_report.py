import urllib.request
import json
import time

# Configuration
BASE_URL = "http://72.61.170.25:8000"
TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEyMzQ1Njc4OTAifQ.dozjgNryP4J3jVmNHl0w5N_XgL0n3I9PlFUP0THsR8U"

def test_report_generation():
    session_id = f"test_session_{int(time.time())}"
    print(f"🔵 Starting Test Session: {session_id}")

    # 1. Send a few chat messages to build context
    messages = ["Hello", "I feel stressed about exams", "How can I relax?"]
    
    for i, msg in enumerate(messages):
        print(f"  Sending message {i+1}: {msg}")
        payload = {
            "text": msg,
            "name": "TestUser",
            "question_index": str(i),
            "token": TOKEN,
            "session_id": session_id
        }
        
        req = urllib.request.Request(
            f"{BASE_URL}/chat", 
            data=json.dumps(payload).encode('utf-8'), 
            headers={'Content-Type': 'application/json'}
        )
        try:
            with urllib.request.urlopen(req) as response:
                print(f"    Response: {response.getcode()}")
        except Exception as e:
            print(f"    Error: {e}")

    # 2. Save Chat (Simulate what frontend does before report)
    print("🔵 Saving Chat...")
    save_payload = {
        "conversation": [{"user": m} for m in messages],
        "name": "Test Chat",
        "session_id": session_id,
        "token": TOKEN
    }
    req = urllib.request.Request(
        f"{BASE_URL}/save_chat", 
        data=json.dumps(save_payload).encode('utf-8'), 
        headers={'Content-Type': 'application/json'}
    )
    try:
        with urllib.request.urlopen(req) as response:
            print(f"    Save Status: {response.getcode()}")
    except Exception as e:
        print(f"    Save Error: {e}")

    # 3. Generate Report
    print("🔵 Generating Report...")
    report_payload = {
        "token": TOKEN
    }
    req = urllib.request.Request(
        f"{BASE_URL}/generate_report", 
        data=json.dumps(report_payload).encode('utf-8'), 
        headers={'Content-Type': 'application/json'}
    )
    
    try:
        with urllib.request.urlopen(req) as response:
            print(f"    Report Status: {response.getcode()}")
            body = response.read().decode('utf-8')
            print("\n📋 RAW REPORT RESPONSE:")
            print(body)
            
            try:
                json_body = json.loads(body)
                print("\n✅ Parsed JSON Keys:", json_body.keys())
                if 'report' in json_body:
                    print("✅ Found 'report' key.")
                elif 'message' in json_body:
                    print("✅ Found 'message' key.")
                else:
                    print("⚠️ No standard key found.")
            except:
                print("⚠️ Response is not JSON.")
                
    except Exception as e:
        print(f"    Report Error: {e}")

if __name__ == "__main__":
    test_report_generation()
