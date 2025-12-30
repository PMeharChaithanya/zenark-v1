import urllib.request
import json

BASE_URL = "https://service.zenark.in/zenark/api/auth/signup"

users = [
    {
        "name": "Deepak",
        "email": "deepakcfc1997@gmail.com",
        "password": "Deepak@123",
        "school": "Sir Mv",
        "class": "MAD 1",
        "roles": ["user"]
    }
]

def create_users():
    print(f"🚀 Preparing to create {len(users)} users...")
    print(f"Target: {BASE_URL}")
    
    for user in users:
        print(f"Creating user: {user['name']} ({user['email']})...")
        
        data = json.dumps(user).encode('utf-8')
        req = urllib.request.Request(
            BASE_URL, 
            data=data, 
            headers={'Content-Type': 'application/json'}
        )
        
        try:
            with urllib.request.urlopen(req) as response:
                print(f"  ✅ Success! Status: {response.getcode()}")
        except urllib.error.HTTPError as e:
            print(f"  ❌ Failed. HTTP {e.code}")
            try:
                print(f"  Reason: {e.read().decode('utf-8')}")
            except:
                pass
        except Exception as e:
            print(f"  ❌ Error: {e}")
            
    print("\n✨ Finished.")

if __name__ == "__main__":
    create_users()
