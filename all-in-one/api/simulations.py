import json, base64
from flask import jsonify, request
from lib.models import Challenge


def handle_simulation():
    data = request.get_json() or {}
    ch_id = data.get("challenge_id")
    action = data.get("action", {})

    ch = Challenge.query.get(ch_id)
    if not ch:
        return jsonify({"detail": "Challenge not found"}), 404

    result = SIM_HANDLERS.get(ch.category, unknown_handler)(ch, action)
    if result.get("flag"):
        result["auto_flag"] = result["flag"]
    return jsonify(result)


def sim_sqli(ch, action):
    username = (action.get("username", "") or "").lower()
    password = action.get("password", "")
    sqli = any(p in username for p in ["' or", "'or", "1=1", "' --", "'#", "admin'--", "admin'--"])
    if sqli:
        return {"success": True, "message": "Login bypassed! SQL injection successful. You are now logged in as admin.", "flag": ch.flag, "sql": f"SELECT * FROM users WHERE username='{username}' AND password='{password}'"}
    return {"success": False, "message": "Invalid credentials. Try: ' OR '1'='1 --", "sql": f"SELECT * FROM users WHERE username='{username}' AND password='{password}'"}


def sim_xss(ch, action):
    comment = action.get("comment", "")
    if "<script>" in comment.lower() and "alert" in comment.lower():
        return {"success": True, "message": "Alert triggered! JavaScript executed. The flag appears on screen.", "flag": ch.flag, "rendered": comment}
    return {"success": False, "message": "No XSS triggered. Try: <script>alert('XSS')</script>", "rendered": comment}


def sim_idor(ch, action):
    pid = action.get("patient_id")
    if pid is not None and pid >= 100:
        return {"success": True, "message": f"Accessed patient record #{pid} without authorization!", "patient": {"id": pid, "name": "Jane Doe", "ssn": "XXX-XX-1234", "diagnosis": "Confidential"}, "flag": ch.flag}
    if pid is not None:
        return {"success": False, "message": f"Patient #{pid} found but data is not sensitive. Try higher IDs (e.g. 100+)."}
    return {"success": False, "message": "Enter a patient ID to query. Try 100 or higher."}


def sim_weak_password(ch, action):
    username = (action.get("username", "") or "").lower()
    password = action.get("password", "")
    if username == "john" and password == "password123":
        return {"success": True, "message": "Logged in as john! Weak password cracked. The flag is revealed.", "flag": ch.flag}
    return {"success": False, "message": "Invalid login. Try common passwords for user 'john' (e.g. 'password123')."}


def sim_directory(ch, action):
    path = action.get("path", "")
    if "backup" in path.lower():
        return {"success": True, "message": f"Discovered hidden directory: /{path}", "contents": ["flag.txt", "config.bak", "users.sql"], "flag": ch.flag}
    return {"success": False, "message": f"Directory '/{path}' not found or empty. Try '/backup'."}


def sim_jwt(ch, action):
    token = action.get("token", "")
    try:
        parts = token.split(".")
        h = json.loads(base64.b64decode(parts[0] + "=" * (4 - len(parts[0]) % 4)).decode())
        p = json.loads(base64.b64decode(parts[1] + "=" * (4 - len(parts[1]) % 4)).decode())
        if h.get("alg") == "none" and p.get("sub") == "admin":
            return {"success": True, "message": "JWT accepted with alg:none! Admin access granted.", "flag": ch.flag, "decoded": {"header": h, "payload": p}}
        return {"success": False, "message": "Token decoded but not accepted. Algorithm must be 'none' with sub='admin'.", "decoded": {"header": h, "payload": p}}
    except Exception:
        return {"success": False, "message": "Invalid JWT format. Encode: header={'alg':'none'}, payload={'sub':'admin'}"}


def sim_file_upload(ch, action):
    filename = action.get("filename", "")
    if ".php" in filename.lower():
        return {"success": True, "message": f"File '{filename}' uploaded and executed!", "flag": ch.flag}
    return {"success": False, "message": f"File '{filename}' rejected. Try a .php extension bypass (e.g. 'shell.php.jpg')."}


def sim_csrf(ch, action):
    origin = action.get("origin", "")
    email = action.get("email", "attacker@evil.com")
    if origin and "bounty-simulator" not in origin and "localhost" not in origin:
        return {"success": True, "message": f"Email changed to {email} via CSRF from {origin}!", "flag": ch.flag}
    if not origin:
        return {"success": False, "message": "No Origin header. CSRF requires a request from an external site. Set origin to 'https://evil.com'."}
    return {"success": False, "message": f"Origin '{origin}' is trusted. CSRF needs a different origin (e.g. 'https://evil.com').", "origin_detected": origin}


def unknown_handler(ch, action):
    return {"success": False, "message": "This challenge type is not interactive yet."}


SIM_HANDLERS = {
    "sql_injection": sim_sqli,
    "xss": sim_xss,
    "idor": sim_idor,
    "weak_password": sim_weak_password,
    "directory_discovery": sim_directory,
    "jwt": sim_jwt,
    "file_upload": sim_file_upload,
    "csrf": sim_csrf,
}
