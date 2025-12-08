import urllib.request
import json
import time
import concurrent.futures
import statistics
import random
import sys

# Configuration
BASE_URL_CHAT = "http://72.61.170.25:8000/chat"
BASE_URL_STUDY = "http://72.61.170.25:8000/exam_buddy"
TOTAL_REQUESTS = 100  # Total number of requests to send
CONCURRENT_USERS = 100 # Number of simultaneous threads

def send_request(request_id):
    # Randomly choose between Chat and Study Buddy
    is_study_buddy = random.choice([True, False])
    
    session_id = f"session_{request_id}"
    token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEyMzQ1Njc4OTAifQ.dozjgNryP4J3jVmNHl0w5N_XgL0n3I9PlFUP0THsR8U"
    
    if is_study_buddy:
        url = BASE_URL_STUDY
        payload = {
            "question": "Help me study for exams",
            "name": f"Student_{request_id}",
            "exam": "JEE",
            "subjects": "Physics",
            "token": token,
            "session_id": session_id
        }
        endpoint_name = "StudyBuddy"
    else:
        url = BASE_URL_CHAT
        payload = {
            "text": "Hello Zen AI",
            "name": f"User_{request_id}",
            "question_index": "0",
            "token": token,
            "session_id": session_id
        }
        endpoint_name = "ZenChat"
    
    data = json.dumps(payload).encode('utf-8')
    req = urllib.request.Request(
        url, 
        data=data, 
        headers={'Content-Type': 'application/json', 'User-Agent': 'StressTestBot/1.0'}
    )
    
    start_time = time.time()
    try:
        with urllib.request.urlopen(req, timeout=60) as response:
            status_code = response.getcode()
            response_body = response.read()
            end_time = time.time()
            duration = end_time - start_time
            return {
                "id": request_id,
                "type": endpoint_name,
                "status": status_code,
                "duration": duration,
                "success": 200 <= status_code < 300,
                "error": None
            }
    except urllib.error.HTTPError as e:
        end_time = time.time()
        try:
            error_body = e.read().decode('utf-8')
        except:
            error_body = "Could not read error body"
        return {
            "id": request_id,
            "type": endpoint_name,
            "status": e.code,
            "duration": end_time - start_time,
            "success": False,
            "error": f"{e.reason} - {error_body}"
        }
    except Exception as e:
        end_time = time.time()
        return {
            "id": request_id,
            "type": endpoint_name,
            "status": 0,
            "duration": end_time - start_time,
            "success": False,
            "error": str(e)
        }

def run_stress_test(num_requests, concurrency):
    print(f"🚀 Starting Mixed Stress Test: {num_requests} requests with {concurrency} concurrent users...")
    print(f"Targets: {BASE_URL_CHAT} & {BASE_URL_STUDY}")
    
    results = []
    start_total = time.time()
    
    with concurrent.futures.ThreadPoolExecutor(max_workers=concurrency) as executor:
        # Submit all tasks
        futures = [executor.submit(send_request, i) for i in range(num_requests)]
        
        # Process results as they complete
        completed = 0
        for future in concurrent.futures.as_completed(futures):
            result = future.result()
            results.append(result)
            completed += 1
            sys.stdout.write(f"\rProgress: {completed}/{num_requests} requests completed")
            sys.stdout.flush()
            
    end_total = time.time()
    total_duration = end_total - start_total
    
    print("\n\n📊 Test Results:")
    print(f"Total Time: {total_duration:.2f} seconds")
    
    successful = [r for r in results if r['success']]
    failed = [r for r in results if not r['success']]
    
    print(f"Successful Requests: {len(successful)}")
    print(f"Failed Requests: {len(failed)}")
    
    if successful:
        durations = [r['duration'] for r in successful]
        avg_latency = statistics.mean(durations)
        max_latency = max(durations)
        min_latency = min(durations)
        rps = len(successful) / total_duration
        
        print(f"Average Latency: {avg_latency:.2f}s")
        print(f"Max Latency: {max_latency:.2f}s")
        print(f"Min Latency: {min_latency:.2f}s")
        print(f"Throughput: {rps:.2f} requests/second")

    print("\n📋 Individual Response Times (Top 20 Slowest):")
    # Sort by duration for better readability
    successful.sort(key=lambda x: x['duration'], reverse=True)
    for i, r in enumerate(successful[:20]):
        print(f"  {r['type']} User {r['id']}: {r['duration']:.2f} seconds")
    
    if failed:
        print("\n⚠️ Error Breakdown:")
        errors = {}
        for r in failed:
            err = r['error'] or f"HTTP {r['status']}"
            errors[err] = errors.get(err, 0) + 1
        for err, count in errors.items():
            print(f"  - {err}: {count}")

if __name__ == "__main__":
    run_stress_test(TOTAL_REQUESTS, CONCURRENT_USERS)
