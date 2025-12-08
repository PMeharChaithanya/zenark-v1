import urllib.request
import json
import time

# Configuration
BASE_URL = "http://72.61.170.25:8000"
TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEyMzQ1Njc4OTAifQ.dozjgNryP4J3jVmNHl0w5N_XgL0n3I9PlFUP0THsR8U"

def test_study_buddy():
    session_id = f"test_study_{int(time.time())}"
    print(f"🔵 Starting Study Buddy Test: {session_id}")

    payload = {
        "question": "How do I study for Physics?",
        "name": "TestStudent",
        "exam": "JEE",
        "subjects": "Physics",
        "token": TOKEN,
        "session_id": session_id
    }
    
    req = urllib.request.Request(
        f"{BASE_URL}/exam_buddy", 
        data=json.dumps(payload).encode('utf-8'), 
        headers={'Content-Type': 'application/json'}
    )
    
    try:
        start = time.time()
        with urllib.request.urlopen(req, timeout=60) as response:
            end = time.time()
            print(f"    Status: {response.getcode()}")
            print(f"    Time: {end - start:.2f}s")
            body = response.read().decode('utf-8')
            print("\n📋 RAW RESPONSE:")
            print(body)
            
    except urllib.error.HTTPError as e:
        print(f"    HTTP Error: {e.code}")
        print(e.read().decode('utf-8'))
    except Exception as e:
        print(f"    Error: {e}")

if __name__ == "__main__":
    test_study_buddy()
