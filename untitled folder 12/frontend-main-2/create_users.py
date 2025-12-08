import urllib.request
import json

BASE_URL = "https://service.zenark.in/zenark/api/auth/signup"

users = [
    {
        "name": "Charitha",
        "email": "141055@zenarksirmv.in",
        "password": "141055",
        "school": "Sir Mv",
        "class": "MAD 1",
        "roles": ["user"]
    },
    {
        "name": "Mandira",
        "email": "441456@zenarksirmv.in",
        "password": "441456",
        "school": "Sir Mv",
        "class": "MAD 1",
        "roles": ["user"]
    },
    {
        "name": "nanditha s",
        "email": "441520@zenarksirmv.in",
        "password": "441520",
        "school": "Sir Mv",
        "class": "MAD 1",
        "roles": ["user"]
    },
    {
        "name": "k chinmayi",
        "email": "346029@zenarksirmv.in",
        "password": "346029",
        "school": "Sir Mv",
        "class": "MAD 1",
        "roles": ["user"]
    },
    {
        "name": "TK Varshini",
        "email": "440198@zenarksirmv.in",
        "password": "440198",
        "school": "Sir Mv",
        "class": "MAD 1",
        "roles": ["user"]
    },
    {
        "name": "Amit",
        "email": "Amit@sirmv.in",
        "password": "Amit@123",
        "school": "Sir Mv",
        "class": "MAD 1",
        "roles": ["user"]
    },
    {
        "name": "Yukta",
        "email": "140459@zenarksirmv.in",
        "password": "140459",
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
