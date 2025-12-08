import urllib.request
import json
import time

# Configuration
BASE_URL = "https://service.zenark.in/zenark"

def test_audio():
    # Test genres endpoint instead
    url = f"{BASE_URL}/api/meditation/genres"
    
    print(f"🔵 Testing Audio Endpoint: {url}")
    
    # Valid token from signup
    TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjY5MzY5MTFlZGE1MjM1OTk4ZDFjYTQ3YyIsImlhdCI6MTc2NTE4Mzc3NCwiZXhwIjoxNzY1MjcwMTc0fQ.ilOjUFQT0eAaHGJB63F-Y73xeBp3D537tLLSAcW-PcI"
    
    req = urllib.request.Request(
        url, 
        headers={
            'Content-Type': 'application/json',
            'x-auth-token': TOKEN # Try lowercase again, as apiService uses it
        }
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
            
            data = json.loads(body)
            if isinstance(data, dict) and 'data' in data:
                audios = data['data']
                print(f"\n🎵 Found {len(audios)} audios.")
                for audio in audios:
                    print(f"   - {audio.get('title', 'Untitled')} ({audio.get('duration', '?')}s)")
            else:
                print("\n⚠️ Unexpected response format.")
            
    except urllib.error.HTTPError as e:
        print(f"    HTTP Error: {e.code}")
        print(e.read().decode('utf-8'))
    except Exception as e:
        print(f"    Error: {e}")

if __name__ == "__main__":
    test_audio()
