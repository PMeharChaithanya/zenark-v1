# 🎓 Junior Backend Developer Guide: Taking Over the VPS

**Context:**
The previous senior developer set up a powerful **VPS Server (72.61.170.25)** to replace Render.
Your goal is to stop using Render (it crashes with 50 users) and start managing this VPS (handles 100+ users).

---

## 1. Accessing the Server (The "New Render Dashboard")
Instead of a website, you use the Terminal to control this server.

**Command:**
```bash
ssh root@72.61.170.25
```
**Password:** `GenericPassword123#`

---

## 2. Where is the Code?
Once you log in, the code is likely in a folder named `app`, `backend`, or `fastapi`.
**Find it:**
```bash
ls -F
cd app  # (or whatever the folder is named)
```

---

## 3. How to Deploy New Code (The "Git Push" Replacement)
On Render, you `git push` and it auto-deploys.
On this VPS, you must **pull** the changes manually.

**Step-by-Step Deployment:**
1.  **Push** your changes to GitHub from your local machine.
2.  **SSH** into the server: `ssh root@72.61.170.25`
3.  **Go to folder:** `cd /path/to/your/app`
4.  **Pull changes:** `git pull origin main`
5.  **Restart App:** `sudo systemctl restart fastapi`

---

## 4. CRITICAL TASKS (Do these immediately)

### Task A: Fix the "Report Generation" Crash (500 Error)
The endpoint `/generate_report` is crashing.
1.  SSH into the server.
2.  View the live logs: `sudo journalctl -u fastapi -f`
3.  Trigger the report from the app.
4.  **Read the error** in the terminal. It will tell you exactly why it failed (e.g., "Database connection failed", "Table not found").

### Task B: Enable Parallel Processing (Speed Up the App)
Currently, the app is slow (10s wait) because it handles users one by one.
1.  Find the **Service File** (usually in `/etc/systemd/system/fastapi.service`).
2.  Edit it: `sudo nano /etc/systemd/system/fastapi.service`
3.  Find the line starting with `ExecStart=...`
4.  Add `--workers 4` to the command.
    *   *Example:* `gunicorn -w 4 -k uvicorn.workers.UvicornWorker main:app`
5.  Save and Exit (Ctrl+O, Enter, Ctrl+X).
6.  Reload: `sudo systemctl daemon-reload`
7.  Restart: `sudo systemctl restart fastapi`

---

## 5. Summary
*   **Don't use Render anymore.** It is too weak.
*   **Use this VPS.** It is powerful.
*   **You are now the Server Admin.** You have full control.
