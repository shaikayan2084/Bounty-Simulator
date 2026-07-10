# 🔒 Bug Bounty Simulator — Ethical Hacking Training Platform

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Python](https://img.shields.io/badge/Python-3.14-blue)](backend/)
[![React](https://img.shields.io/badge/React-18-61DAFB)](frontend/)
[![Flask](https://img.shields.io/badge/Flask-3.0-black)](backend/)

> **Learn ethical hacking by attacking intentionally vulnerable fictional companies — inside a safe, legal sandbox.**  
> No real websites are scanned or attacked. Everything is simulated.

---

## 🔗 Live Demo

| Service | URL | Tech |
|---------|-----|------|
| **All-in-One App** | [https://bounty-simulator.vercel.app](https://bounty-simulator.vercel.app) | Flask + React + Vite |
| **GitHub** | [https://github.com/shaikayan2084/Bounty-Simulator](https://github.com/shaikayan2084/Bounty-Simulator) | Source code |

**Demo Login:** `admin` / `admin123`

> Just visit the URL above — no setup required. Start hacking immediately.

---

## 🌟 Features

### 🎯 8 Real Vulnerability Challenges
| Challenge | Company | Difficulty | XP |
|-----------|---------|------------|-----|
| SQL Injection Login Bypass | Secure Bank | Easy | 50 |
| Cross-Site Scripting (XSS) | SocialNet | Easy | 50 |
| Insecure Direct Object Reference | HealthCare Plus | Medium | 100 |
| Weak Password Attack | CorpNet Systems | Medium | 100 |
| Hidden Directory Discovery | OnlineShop | Easy | 50 |
| JWT Token Manipulation | APIGateway | Hard | 250 |
| Malicious File Upload | CloudStorage Pro | Medium | 100 |
| Cross-Site Request Forgery | EmailService Inc | Hard | 250 |

### 🏆 Gamification
- **XP System** — Earn points for every solved challenge
- **6 Rank Tiers** — Newbie → Script Kiddie → White Hat → Bug Hunter → Security Expert → Elite Hacker
- **6 Achievement Badges** — First Blood → Legend (unlocked at XP milestones)
- **Leaderboard** — See who's on top

### 🔍 Reconnaissance Simulation
Each challenge includes fake recon data:
- `robots.txt` with disallowed paths
- HTTP headers analysis
- Discovered hidden pages
- Technology stack fingerprinting
- Server banner grabbing

### 📚 Learning Built-In
Every challenge teaches:
- **What** the vulnerability is
- **Why** it matters
- **How** to exploit it (3 progressive hints)
- **How** to fix it
- **Real-world impact**

### 🔧 Admin Panel
- Create new challenges
- View all users
- Reset scores
- Built-in admin account (`admin` / `admin123`)

---

## 🛠️ Tech Stack

### Frontend
| Technology | Purpose |
|------------|---------|
| **React 18** | UI component library — declarative, fast, widely used in industry |
| **Vite** | Build tool — instant hot-reload, smaller bundles vs Create React App |
| **React Router v6** | Client-side routing — no page reloads on navigation |
| **CSS (no framework)** | Zero-dependency styling — keeps bundle under 8KB, full control |

### Backend
| Technology | Purpose |
|------------|---------|
| **Flask 3.0** | Lightweight Python web framework — minimal boilerplate, perfect for REST APIs |
| **SQLAlchemy** | ORM — maps Python classes to DB tables, prevents SQL injection automatically |
| **SQLite** | Zero-config file-based database — no server needed, great for demos |
| **PyJWT** | JSON Web Tokens — stateless authentication, no server-side sessions |
| **bcrypt** | Password hashing — industry-standard, constant-time comparison |

### Why these choices?
- **Flask over FastAPI**: Zero Rust dependencies (FastAPI's pydantic-core requires Rust on Python 3.14), simpler deployment
- **SQLite over PostgreSQL**: No Docker or external DB server required — runs fresh from clone
- **React over vanilla JS**: Component reusability, state management, ecosystem
- **CSS over Tailwind**: Zero build config, under 8KB, no utility class explosion

---

## 📁 Project Structure

```
bug-bounty-simulator/
│
├── backend/                    # Flask REST API
│   ├── main.py                 # App entry point — all 12 API routes
│   ├── database.py             # SQLAlchemy + SQLite setup
│   ├── models.py               # User, Challenge, Progress, Badge ORM models
│   ├── auth.py                 # bcrypt hashing + JWT create/decode + @token_required
│   ├── seed.py                 # Seeds 8 challenges + admin user
│   └── requirements.txt        # Python dependencies
│
├── frontend/                   # React SPA
│   ├── src/
│   │   ├── main.jsx            # React DOM entry + BrowserRouter
│   │   ├── App.jsx             # 6 components: Login, Register, Dashboard, Missions, Challenge, Admin
│   │   └── App.css             # Full dark-theme stylesheet
│   ├── index.html
│   ├── package.json
│   └── vite.config.js          # Dev proxy /api → localhost:8000
│
├── all-in-one/                 # Combined Vercel deployment
│   ├── api/index.py            # Flask app (Python serverless function)
│   ├── api/lib/                # Models, auth, database, seed
│   ├── public/                 # Built React frontend
│   └── vercel.json             # Routes /api/* → Python, /* → index.html
│
├── render.yaml                 # Alternative Render deployment config
├── README.md                   # ← You are here
├── LICENSE                     # MIT — free for everyone
└── .gitignore                  # Excludes .env, node_modules, __pycache__, *.db
```

---

## 🚀 Quick Start

### Live Demo (No Setup Required)

Visit **[https://bounty-simulator.vercel.app](https://bounty-simulator.vercel.app)**  
Login with `admin` / `admin123`

### Local Development

### Prerequisites
- Python 3.10+
- Node.js 18+

### 1. Clone and install

```bash
git clone https://github.com/shaikayan2084/Bounty-Simulator.git
cd Bounty-Simulator
```

### 2. Backend setup

```bash
cd backend
pip install -r requirements.txt
python seed.py          # Creates database with 8 challenges + admin user
python main.py          # Starts Flask on http://localhost:8000
```

### 3. Frontend setup (new terminal)

```bash
cd frontend
npm install
npm run dev             # Starts Vite on http://localhost:3000
```

### 4. Open browser

```
http://localhost:3000
```

**Demo login:** `admin` / `admin123`

---

## 🔌 API Reference

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/register` | No | Create account (username, email, password) |
| POST | `/api/login` | No | Login, returns JWT |
| GET | `/api/profile` | Yes | Current user profile + badges + stats |
| GET | `/api/leaderboard` | No | Top 50 users by XP |
| GET | `/api/challenges` | No | List all challenges |
| GET | `/api/challenges/:id` | No | Challenge detail + hints + recon data |
| POST | `/api/challenges/:id/submit` | Yes | Submit flag `{"flag": "..."}` |
| POST | `/api/admin/challenges` | Admin | Create new challenge |
| GET | `/api/admin/users` | Admin | View all users |
| POST | `/api/admin/reset` | Admin | Reset all scores |

---

## 🌐 Deployment

### Option 1: All-in-One Vercel (current live setup)

The frontend and API are served from the same domain — no CORS issues.

```bash
cd all-in-one
vercel --prod
```

The `all-in-one/` folder contains:
- `api/index.py` — Flask app (routes at `/api/*`)
- `public/` — Built frontend (served at all other paths)
- `vercel.json` — Routes config

### Option 2: Render (separate services)

```bash
# Deploy API + frontend separately
render.yaml            # Configured for Render deployment
```

Set environment variables on your hosting platform:
```
SECRET_KEY=your_secret_key_here
```

**Important:** Set `VITE_API_URL` on your frontend host to point to your deployed backend URL.

### Option 3: Local Development

See Quick Start above.

---

## 🧪 Testing the Backend

```python
import requests

# Login
r = requests.post('http://localhost:8000/api/login',
    json={'username': 'admin', 'password': 'admin123'})
token = r.json()['token']

# Submit a flag
r = requests.post('http://localhost:8000/api/challenges/1/submit',
    json={'flag': 'FLAG{sql_injection_master}'},
    headers={'Authorization': f'Bearer {token}'})
print(r.json())  # {'message': 'Correct!', 'xp_earned': 50, ...}
```

---

## 📄 License

This project is **free for everyone** under the [MIT License](LICENSE).  
Use it, modify it, deploy it — no restrictions.

---

## 🤝 Contributing

This is an open educational project. Feel free to:
- Fork and add new challenges
- Improve the UI
- Write additional vulnerability simulations
- Translate learning content

---

## 🙏 Acknowledgements

- Inspired by OWASP Top 10, PortSwigger Web Security Academy, and HackTheBox
- Built as a final-year cybersecurity portfolio project
- Special thanks to the open-source community

---

## 📬 Contact

**Author:** Shaik Ayan  
**GitHub:** [shaikayan2084](https://github.com/shaikayan2084)  
**Project:** [Bounty-Simulator](https://github.com/shaikayan2084/Bounty-Simulator)

---

> ⚠️ **Disclaimer:** This platform is for **educational purposes only**. All challenges target fictional companies within the application. No real systems are tested or attacked. Always practice ethical hacking responsibly.
