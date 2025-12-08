import urllib.request
import json

BASE_URL = "https://service.zenark.in/zenark"

def get_token():
    url = f"{BASE_URL}/api/auth/login"
    payload = {
        "email": "141055@zenarksirmv.in",
        "password": "141055"
    }
    
    print(f"🔵 Logging in to: {url}")
    
    req = urllib.request.Request(
        url, 
        data=json.dumps(payload).encode('utf-8'),
        headers={'Content-Type': 'application/json'}
    )
    
    try:
        with urllib.request.urlopen(req) as response:
            body = response.read().decode('utf-8')
            data = json.loads(body)
            token = data.get('token')
            if token:
                print(f"✅ Got Token: {token}")
                return token
            else:
                print("❌ Login successful but no token found.")
                print(body)
    except urllib.error.HTTPError as e:
        print(f"❌ Login Failed: {e.code}")
        print(e.read().decode('utf-8'))
    except Exception as e:
        print(f"❌ Error: {e}")

if __name__ == "__main__":
    get_token()
