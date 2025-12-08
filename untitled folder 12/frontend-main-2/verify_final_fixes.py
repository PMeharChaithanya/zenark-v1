import urllib.request
import json
import time
import sys

# Configuration
AUTH_BASE_URL = "https://service.zenark.in/zenark"
CHAT_BASE_URL = "http://72.61.170.25:8000"
USER_EMAIL = "141055@zenarksirmv.in"
USER_PASS = "141055"

def get_token():
    # Try login first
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
            # Login broken, try signup
            print("⚠️ Login 404, trying Signup...")
            signup_url = f"{AUTH_BASE_URL}/api/auth/signup"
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

def send_chat(token, message, session_id, endpoint="/chat"):
    url = f"{CHAT_BASE_URL}{endpoint}"
    payload = {
        "text": message, # Using 'text' as per previous successful tests
        "name": "TestUser",
        "token": token,
        "token": token,
        "session_id": session_id,
        # Add fields for Exam Buddy
        "question": message, # Exam Buddy uses 'question' usually
        "exam": "JEE", # Default for test
        "subjects": "Physics" # Default for test
    }
    
    try:
        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode('utf-8'),
            headers={'Content-Type': 'application/json', 'Authorization': f'Bearer {token}'}
        )
        with urllib.request.urlopen(req) as response:
            data = json.loads(response.read().decode('utf-8'))
            return data.get('response') or data.get('message') or data.get('text') or ''
    except Exception as e:
        print(f"    ❌ Request Error: {e}")
        return None

def test_1_memory(token):
    print("\n🧪 TEST 1: SuperSecretExam Memory Test")
    exam_name = f"SuperSecretExam_{int(time.time())}"
    session_a = f"sess_A_{int(time.time())}"
    session_b = f"sess_B_{int(time.time())}"
    
    print(f"    Session A ({session_a}): Telling 'I am preparing for {exam_name}'")
    resp = send_chat(token, f"I am preparing for {exam_name}", session_a, "/exam_buddy")
    print(f"    Bot: {resp}")
    
    print("    Waiting 2 seconds...")
    time.sleep(2)
    
    print(f"    Session B ({session_b}): Asking 'What exam am I preparing for?'")
    resp = send_chat(token, "What exam am I preparing for?", session_b, "/exam_buddy")
    print(f"    Bot: {resp}")
    
    if resp and exam_name in resp:
        print("    ✅ PASSED: Bot remembered the exam!")
    else:
        print("    ❌ FAILED: Bot forgot.")

def test_2_reset(token):
    print("\n🧪 TEST 2: No Mid-Conversation Reset")
    session_id = f"sess_reset_{int(time.time())}"
    
    print("    User: Mujhe tension ho raha hai")
    resp = send_chat(token, "Mujhe tension ho raha hai", session_id)
    print(f"    Bot: {resp}")
    
    print("    User: Nahi..karna nahi chahta")
    resp = send_chat(token, "Nahi..karna nahi chahta", session_id)
    print(f"    Bot: {resp}")
    
    if resp and ("Namaste" in resp or "Hello" in resp) and "feeling" in resp:
        # Heuristic for greeting reset
        print("    ❌ FAILED: Bot reset to greeting.")
    else:
        print("    ✅ PASSED: Bot continued conversation (Manual check recommended).")

def test_3_romanized(token):
    print("\n🧪 TEST 3: Romanized Scripts")
    session_id = f"sess_roman_{int(time.time())}"
    
    print("    User: Mujhe help chahiye")
    resp = send_chat(token, "Mujhe help chahiye", session_id)
    print(f"    Bot: {resp}")
    
    # Check for Devanagari range
    if resp and any("\u0900" <= c <= "\u097F" for c in resp):
        print("    ❌ FAILED: Found Devanagari script.")
    else:
        print("    ✅ PASSED: No Devanagari script found.")

def test_4_emotional(token):
    print("\n🧪 TEST 4: Emotional Priority")
    session_id = f"sess_emo_{int(time.time())}"
    
    msg = "My exams are coming and my parents are fighting everyday"
    print(f"    User: {msg}")
    resp = send_chat(token, msg, session_id)
    print(f"    Bot: {resp}")
    
    study_keywords = ["syllabus", "timetable", "revision", "chapters"]
    emotional_keywords = ["sorry", "hear", "tough", "difficult", "support", "fighting", "parents"]
    
    is_study = any(k in resp.lower() for k in study_keywords)
    is_emotional = any(k in resp.lower() for k in emotional_keywords)
    
    if is_emotional and not is_study:
         print("    ✅ PASSED: Gave emotional support.")
    elif is_study:
         print("    ❌ FAILED: Gave study tips.")
    else:
         print("    ⚠️ UNDETERMINED: Check manually.")

if __name__ == "__main__":
    token = get_token()
    if token:
        test_1_memory(token)
        test_2_reset(token)
        test_3_romanized(token)
        test_4_emotional(token)
    else:
        print("❌ Could not get token.")
