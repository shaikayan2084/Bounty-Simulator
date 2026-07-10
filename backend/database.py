import os
from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()

# Production: use DATABASE_URL env var (PostgreSQL on Render/Railway)
# Local: fallback to SQLite
DATABASE_URL = os.environ.get("DATABASE_URL", "sqlite:///bugbounty.db")

# Render provides "postgres://" but SQLAlchemy needs "postgresql://"
if DATABASE_URL and DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql://", 1)
