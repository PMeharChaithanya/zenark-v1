import urllib.request
import json
import ssl

# Allow self-signed certs if needed (though we use https://service.zenark.in)
ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

AUTH_URL = "https://service.zenark.in/zenark/api/auth/signin"

def try_login(username_val, email_val, password_val):
    print(f"\n🔑 Trying Login: username='{username_val}', email='{email_val}'")
    payload = {
        "username": username_val,
        "email": email_val,
        "password": password_val
    }
    
    try:
        req = urllib.request.Request(
            AUTH_URL,
            data=json.dumps(payload).encode('utf-8'),
            headers={'Content-Type': 'application/json'}
        )
        with urllib.request.urlopen(req, context=ctx) as response:
            print(f"  ✅ SUCCESS! Status: {response.getcode()}")
            data = json.loads(response.read().decode('utf-8'))
            print(f"  Token received: {data.get('token')[:20]}...")
            return True
    except urllib.error.HTTPError as e:
        print(f"  ❌ FAILED. HTTP {e.code}")
        try:
            print(f"  Reason: {e.read().decode('utf-8')}")
        except:
            pass
        return False
    except Exception as e:
        print(f"  ❌ ERROR: {e}")
        return False

print("--- DEBUGGING LOGIN FOR 'Amit' ---")

# Attempt 1: Standard (Email as Username)
try_login("Amit@sirmv.in", "Amit@sirmv.in", "Amit@123")

# Attempt 2: Name as Username
try_login("Amit", "Amit@sirmv.in", "Amit@123")

# Attempt 3: Just Email (empty username)
try_login("", "Amit@sirmv.in", "Amit@123")

# Attempt 4: Lowercase Email (Simulating Frontend)
try_login("amit@sirmv.in", "amit@sirmv.in", "Amit@123")
