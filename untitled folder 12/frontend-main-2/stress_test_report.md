# 🚀 Zenark Backend Stress Test Report
**Date:** December 8, 2025
**Target:** Zen Chat & Study Buddy API

---

## 1. Executive Summary
We conducted a series of stress tests to evaluate the backend's capacity to handle concurrent users.
*   **Old Server (Render):** Failed to handle 50 concurrent users. High latency (38s+) and connection drops.
*   **New Server (VPS - 72.61.170.25):** Successfully handled **100 concurrent users** with **0% failure rate**.
*   **Current Bottleneck:** The server is processing requests sequentially. Enabling parallel workers will significantly reduce wait times.

---

## 2. Test Environment
*   **Client:** Custom Python Script & Locust Load Testing Tool.
*   **Network:** Simulated concurrent traffic from local machine.
*   **Endpoints Tested:**
    *   `/chat` (Zen Chat)
    *   `/exam_buddy` (Study Buddy)

---

## 3. Test Results

### Scenario A: Legacy Server (Render Free Tier)
*   **Load:** 50 Concurrent Users
*   **Status:** ❌ **FAILED**
*   **Success Rate:** 28% (36/50 requests failed)
*   **Max Latency:** 37.93 seconds
*   **Error Types:** Connection Reset, Timeouts.
*   **Conclusion:** The free tier cannot handle production load.

### Scenario B: New Server (VPS) - 50 Users
*   **Load:** 50 Concurrent Users (Zen Chat)
*   **Status:** ✅ **PASSED**
*   **Success Rate:** 100%
*   **Average Latency:** 3.7s (Locust) / 11s (Script)
*   **Max Latency:** 13 seconds
*   **Conclusion:** Stable. No crashes.

### Scenario C: New Server (VPS) - 100 Users (Mixed Traffic)
*   **Load:** 100 Concurrent Users (50 Zen Chat + 50 Study Buddy)
*   **Status:** ✅ **PASSED**
*   **Success Rate:** 100%
*   **Average Latency:** 10.43 seconds
*   **Max Latency:** 18.71 seconds
*   **Throughput:** ~5.3 requests/second
*   **Observation:** Study Buddy requests take longer due to larger context, but the server remained stable.

---

## 4. Recommendations for Dev Team

### 🔴 Critical: Enable Parallel Processing
The current latency (10-18s) indicates the server is handling requests one by one (Sequential).
**Action:** Update the Gunicorn start command to use multiple workers.

**Command:**
```bash
gunicorn app:app --workers 4 --threads 2 --timeout 60
```

### 🟡 Optimization: Enable Streaming
To improve perceived performance, the backend should stream responses token-by-token instead of waiting for the full answer.

### 🟢 Frontend Update (Completed)
*   Switched API target to New Server via Vercel Proxy.
*   Increased timeout to 60 seconds to prevent client-side errors during heavy load.
