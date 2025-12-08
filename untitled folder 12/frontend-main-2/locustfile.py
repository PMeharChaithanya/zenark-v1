from locust import HttpUser, task, between
import json
import random

class ZenarkUser(HttpUser):
    wait_time = between(1, 5)  # Simulate user thinking time between 1 and 5 seconds

    @task
    def chat(self):
        session_id = f"locust_session_{random.randint(1, 10000)}"
        payload = {
            "text": "Locust Stress Test Hello",
            "name": "LocustUser",
            "question_index": "0",
            "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEyMzQ1Njc4OTAifQ.dozjgNryP4J3jVmNHl0w5N_XgL0n3I9PlFUP0THsR8U",
            "session_id": session_id
        }
        
        headers = {'Content-Type': 'application/json'}
        
        with self.client.post("/chat", data=json.dumps(payload), headers=headers, catch_response=True) as response:
            if response.status_code == 200:
                response.success()
            else:
                response.failure(f"Status code: {response.status_code}")
