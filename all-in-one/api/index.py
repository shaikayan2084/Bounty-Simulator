import os
import sys
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS

sys.path.insert(0, os.path.dirname(__file__))

from lib.database import db, DATABASE_URL
from lib.models import User, Challenge, Progress, Badge
from lib.auth import hash_password, verify_password, create_token, token_required
from simulations import handle_simulation

app = Flask(__name__)

# On Vercel, use /tmp for writable storage
db_path = "/tmp/bugbounty.db" if os.environ.get("VERCEL") else "bugbounty.db"
DB = DATABASE_URL or f"sqlite:///{db_path}"

app.config["SQLALCHEMY_DATABASE_URI"] = DB
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
CORS(app)

db.init_app(app)

# WSGI middleware to fix PATH_INFO on Vercel (rewrites lose original path)
class VercelPathFix:
    def __init__(self, wsgi_app):
        self.wsgi_app = wsgi_app
    def __call__(self, environ, start_response):
        raw = environ.get("RAW_URI") or environ.get("REQUEST_URI") or environ.get("PATH_INFO")
        if raw:
            qs = environ.get("QUERY_STRING", "")
            path = raw.split("?")[0] if "?" in raw else raw
            environ["PATH_INFO"] = path
        return self.wsgi_app(environ, start_response)

app.wsgi_app = VercelPathFix(app.wsgi_app)

# Auto-seed on first request (for Vercel's ephemeral /tmp)
def seed_if_empty():
    try:
        with app.app_context():
            db.create_all()
            if not User.query.first():
                from lib.seed import seed_all
                seed_all()
    except Exception as e:
        print("Seed error:", str(e))

RANKS = [
    (0, "Newbie"), (200, "Script Kiddie"), (500, "White Hat"),
    (1000, "Bug Hunter"), (2000, "Security Expert"), (3500, "Elite Hacker")
]

BADGE_MILESTONES = [
    (100, "First Blood"), (300, "Learning Hacker"), (600, "Challenge Master"),
    (1200, "Bug Collector"), (2000, "Cyber Guardian"), (3500, "Legend")
]

def get_rank(xp):
    for threshold, rank in reversed(RANKS):
        if xp >= threshold:
            return rank
    return "Newbie"

def check_badges(user):
    for xp, badge in BADGE_MILESTONES:
        if user.xp >= xp and not Badge.query.filter_by(user_id=user.id, badge_name=badge).first():
            db.session.add(Badge(user_id=user.id, badge_name=badge))
    db.session.commit()

# --- Auth Routes ---

@app.before_request
def ensure_seeded():
    if not hasattr(app, "_seeded"):
        seed_if_empty()
        app._seeded = True

@app.route("/api/register", methods=["POST"])
def register():
    data = request.get_json()
    if User.query.filter((User.username == data["username"]) | (User.email == data["email"])).first():
        return jsonify({"detail": "Username or email taken"}), 400
    user = User(username=data["username"], email=data["email"], password_hash=hash_password(data["password"]))
    db.session.add(user)
    db.session.commit()
    return jsonify({"token": create_token(user.id, user.username), "user": {"id": user.id, "username": user.username}})

@app.route("/api/login", methods=["POST"])
def login():
    data = request.get_json()
    user = User.query.filter_by(username=data["username"]).first()
    if not user or not verify_password(data["password"], user.password_hash):
        return jsonify({"detail": "Invalid credentials"}), 401
    return jsonify({"token": create_token(user.id, user.username), "user": {"id": user.id, "username": user.username}})

@app.route("/api/profile")
@token_required
def profile(payload):
    user = User.query.get(int(payload["sub"]))
    badges = Badge.query.filter_by(user_id=user.id).all()
    completed = Progress.query.filter_by(user_id=user.id).count()
    return jsonify({
        "id": user.id, "username": user.username, "email": user.email,
        "xp": user.xp, "rank": user.rank, "created_at": str(user.created_at),
        "badges": [b.badge_name for b in badges],
        "missions_completed": completed
    })

@app.route("/api/leaderboard")
def leaderboard():
    users = User.query.order_by(User.xp.desc()).limit(50).all()
    return jsonify([{"id": u.id, "username": u.username, "xp": u.xp, "rank": u.rank} for u in users])

@app.route("/api/challenges")
def list_challenges():
    challenges = Challenge.query.all()
    return jsonify([{
        "id": c.id, "name": c.name, "company": c.company, "category": c.category,
        "difficulty": c.difficulty, "description": c.description[:100] + "...",
        "xp_reward": c.xp_reward
    } for c in challenges])

@app.route("/api/challenges/<int:challenge_id>")
def get_challenge(challenge_id):
    ch = Challenge.query.get(challenge_id)
    if not ch:
        return jsonify({"detail": "Challenge not found"}), 404
    return jsonify({
        "id": ch.id, "name": ch.name, "company": ch.company, "category": ch.category,
        "difficulty": ch.difficulty, "description": ch.description,
        "xp_reward": ch.xp_reward,
        "hint1": ch.hint1, "hint2": ch.hint2, "hint3": ch.hint3,
        "solution": ch.solution, "learning": ch.learning, "recon_data": ch.recon_data
    })

@app.route("/api/challenges/<int:challenge_id>/submit", methods=["POST"])
@token_required
def submit_flag(payload, challenge_id):
    user = User.query.get(int(payload["sub"]))
    ch = Challenge.query.get(challenge_id)
    if not ch:
        return jsonify({"detail": "Challenge not found"}), 404
    if Progress.query.filter_by(user_id=user.id, challenge_id=challenge_id).first():
        return jsonify({"detail": "Already completed"}), 400
    data = request.get_json()
    if not data or data.get("flag", "").strip() != ch.flag.strip():
        return jsonify({"detail": "Wrong flag"}), 400
    user.xp += ch.xp_reward
    user.rank = get_rank(user.xp)
    db.session.add(Progress(user_id=user.id, challenge_id=challenge_id, score=ch.xp_reward))
    check_badges(user)
    db.session.commit()
    return jsonify({"message": "Correct!", "xp_earned": ch.xp_reward, "total_xp": user.xp, "new_rank": user.rank})

# --- Simulation Routes (Interactive Challenges) ---

@app.route("/api/simulate", methods=["POST"])
def simulate():
    return handle_simulation()

@app.route("/api/admin/challenges", methods=["POST"])
@token_required
def create_challenge(payload):
    user = User.query.get(int(payload["sub"]))
    if user.username != "admin":
        return jsonify({"detail": "Admin only"}), 403
    data = request.get_json()
    ch = Challenge(
        name=data["name"], company=data["company"], category=data["category"],
        difficulty=data["difficulty"], description=data["description"],
        xp_reward=int(data["xp_reward"]), flag=data["flag"],
        hint1=data.get("hint1", ""), hint2=data.get("hint2", ""), hint3=data.get("hint3", ""),
        solution=data.get("solution", ""), learning=data.get("learning", ""),
        recon_data=data.get("recon_data", "")
    )
    db.session.add(ch); db.session.commit()
    return jsonify({"id": ch.id, "name": ch.name})

@app.route("/api/admin/users")
@token_required
def admin_users(payload):
    user = User.query.get(int(payload["sub"]))
    if user.username != "admin":
        return jsonify({"detail": "Admin only"}), 403
    users = User.query.all()
    return jsonify([{"id": u.id, "username": u.username, "email": u.email, "xp": u.xp, "rank": u.rank} for u in users])

@app.route("/api/admin/reset", methods=["POST"])
@token_required
def reset_scores(payload):
    user = User.query.get(int(payload["sub"]))
    if user.username != "admin":
        return jsonify({"detail": "Admin only"}), 403
    Progress.query.delete(); Badge.query.delete()
    for u in User.query.all():
        u.xp = 0; u.rank = "Newbie"
    db.session.commit()
    return jsonify({"message": "Scores reset"})
