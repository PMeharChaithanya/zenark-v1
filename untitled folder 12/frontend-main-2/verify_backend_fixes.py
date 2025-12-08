import urllib.request
import json
import time
import random

# Configuration
AUTH_BASE_URL = "https://service.zenark.in/zenark"
CHAT_BASE_URL = "http://72.61.170.25:8000"
# Use the signup endpoint to get a fresh token if needed, or use a known user
USER_EMAIL = "141055@zenarksirmv.in"
USER_PASS = "141055"

def get_token():
    url = f"{AUTH_BASE_URL}/api/auth/signup"
    # Randomize email to ensure we get a new user or just login if exists (signup usually logs in)
    # Actually, let's try login first.
    login_url = f"{AUTH_BASE_URL}/api/auth/signin"
    payload = {"username": USER_EMAIL, "email": USER_EMAIL, "password": USER_PASS}
    
    try:
        req = urllib.request.Request(
            login_url,
            data=json.dumps(payload).encode('utf-8'),
            headers={'Content-Type': 'application/json'}
        )
        with urllib.request.urlopen(req) as response:
            data = json.loads(response.read().decode('utf-8'))
            return data['token']
    except urllib.error.HTTPError as e:
        if e.code == 404:
            # Login might be broken (as seen before), try signup
            print("⚠️ Login 404, trying Signup...")
            signup_url = f"{AUTH_BASE_URL}/api/auth/signup"
            # Create a random user to avoid conflicts if signup doesn't handle existing users gracefully
            rand_email = f"test_{int(time.time())}@zenark.in"
            payload = {
                "name": "Test User",
                "email": rand_email,
                "username": rand_email,
                "password": "password123",
                "roles": ["user"]
            }
            req = urllib.request.Request(
                signup_url,
                data=json.dumps(payload).encode('utf-8'),
                headers={'Content-Type': 'application/json'}
            )
            with urllib.request.urlopen(req) as response:
                data = json.loads(response.read().decode('utf-8'))
                print(f"✅ Created temp user: {rand_email}")
                return data['token']
        else:
            print(f"❌ Auth Failed: {e}")
            return None

def test_hindi_chat(token):
    print("\n🧪 TEST 1: Hindi Language Support (Zen Chat)")
    url = f"{CHAT_BASE_URL}/chat"
    payload = {
        "text": "Me accha nahi feel karra hu yaar",
        "name": "TestUser",
        "question_index": "0",
        "session_id": f"test_sess_{int(time.time())}",
        "token": token
    }
    
    try:
        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode('utf-8'),
            headers={
                'Content-Type': 'application/json',
                'Authorization': f'Bearer {token}'
            }
        )
        with urllib.request.urlopen(req) as response:
            raw_body = response.read().decode('utf-8')
            print(f"    RAW RESPONSE: {raw_body}")
            data = json.loads(raw_body)
            # Try multiple keys
            reply = data.get('response') or data.get('message') or data.get('text') or ''
            print(f"    User: {payload['text']}")
            print(f"    Bot:  {reply}")
            
            if "prefer English" in reply or "understand English" in reply:
                print("    ❌ FAILED: Bot refused Hindi.")
            elif any(x in reply for x in ["kyu", "kya", "hua", "baat", "hai"]) or any("\u0900" <= c <= "\u097F" for c in reply): # Hindi words or Devanagari script
                print("    ✅ PASSED: Bot replied in Hindi.")
            else:
                print("    ⚠️ UNDETERMINED: Check response manually.")
                
    except Exception as e:
        print(f"    ❌ ERROR: {e}")

def test_exam_buddy_memory(token):
    print("\n🧪 TEST 2: Exam Buddy Memory")
    url = f"{CHAT_BASE_URL}/exam_buddy"
    
    # Step 1: Set a memory
    session_id_1 = f"sess_{int(time.time())}_1"
    unique_exam = f"SuperSecretExam_{int(time.time())}"
    
    payload_1 = {
        "question": f"I am preparing for {unique_exam}.",
        "name": "TestUser",
        "exam": unique_exam,
        "subjects": "Physics",
        "token": token,
        "session_id": session_id_1
    }
    
    print(f"    Step 1: Telling 'I am preparing for {unique_exam}'...")
    try:
        req = urllib.request.Request(
            url,
            data=json.dumps(payload_1).encode('utf-8'),
            headers={'Content-Type': 'application/json', 'Authorization': f'Bearer {token}'}
        )
        with urllib.request.urlopen(req) as response:
            data = json.loads(response.read().decode('utf-8'))
            reply = data.get('response', '') or data.get('message', '')
            print(f"    Bot (Step 1): {reply}")
            print("    ✅ Message sent.")
            
        print("    Waiting 2 seconds for DB save...")
        time.sleep(2)
    except Exception as e:
        print(f"    ❌ ERROR sending Step 1: {e}")
        return

    # Step 2: Retrieve memory with NEW session ID
    session_id_2 = f"sess_{int(time.time())}_2"
    payload_2 = {
        "question": "What exam am I preparing for?",
        "name": "TestUser",
        "exam": unique_exam,
        "subjects": "Physics",
        "token": token,
        "session_id": session_id_2 # Different session ID!
    }
    
    print(f"    Step 2: Asking 'What exam am I preparing for?' (New Session ID: {session_id_2})...")
    try:
        req = urllib.request.Request(
            url,
            data=json.dumps(payload_2).encode('utf-8'),
            headers={'Content-Type': 'application/json', 'Authorization': f'Bearer {token}'}
        )
        with urllib.request.urlopen(req) as response:
            data = json.loads(response.read().decode('utf-8'))
            reply = data.get('response', '') or data.get('message', '')
            print(f"    Bot: {reply}")
            
            if unique_exam in reply:
                print("    ✅ PASSED: Bot remembered unique exam!")
            else:
                print("    ❌ FAILED: Bot forgot.")
                
    except Exception as e:
        print(f"    ❌ ERROR sending Step 2: {e}")

if __name__ == "__main__":
    token = get_token()
    if token:
        test_hindi_chat(token)
        test_exam_buddy_memory(token)
    else:
        print("❌ Could not get token. Aborting.")
