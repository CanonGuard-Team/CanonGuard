import sqlite3
from pathlib import Path
from app.config import settings

DB_PATH = Path(settings.DATABASE_PATH)

def get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn

def init_db() -> None:
    with get_connection() as conn:
        cursor = conn.cursor()

        # 1. Uploaded World Bibles
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS world_bibles (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                filename TEXT NOT NULL,
                chunk_count INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            );
        """)

        # 2. Parsed & tagged lore chunks
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS lore_chunks (
                id TEXT PRIMARY KEY,
                bible_id TEXT NOT NULL,
                chunk_index INTEGER NOT NULL,
                content TEXT NOT NULL,
                tag TEXT NOT NULL,
                FOREIGN KEY (bible_id) REFERENCES world_bibles(id) ON DELETE CASCADE
            );
        """)

        # 3. Portable NPC character configs (stored as JSON)
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS npc_configs (
                npc_id TEXT PRIMARY KEY,
                world_bible_id TEXT NOT NULL,
                config_json TEXT NOT NULL,
                updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            );
        """)

        # 4. Per-turn chat & hallucination audit logs
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS audit_logs (
                id TEXT PRIMARY KEY,
                npc_id TEXT NOT NULL,
                user_message TEXT NOT NULL,
                draft_reply TEXT NOT NULL,
                final_reply TEXT NOT NULL,
                was_corrected INTEGER NOT NULL DEFAULT 0,
                canon_score REAL NOT NULL,
                audit_json TEXT NOT NULL,
                latency_ms INTEGER NOT NULL,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            );
        """)

        conn.commit()