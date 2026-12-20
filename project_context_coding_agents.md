# Project Context: CanonGuard

> **Usage for Coding Agents (Person A & Person B):** Treat this file as the single source of truth for architecture, schemas, API contracts, current implementation status, and scope boundaries. Do not overwrite completed Week 1 modules, alter locked JSON field names in `openapi.json`, or introduce unrequested microservices, heavy GPU dependencies, or out-of-scope game mechanics.

## 1. Project Overview

**CanonGuard** is an open-source, web-based **Canon-Safe RAG NPC Studio & Real-Time Hallucination Auditor** for 2D games.

- **The Problem:** LLM-driven game NPCs suffer from sycophancy and silent lore hallucinations—even with basic vector RAG—contradicting established story rules when players ask trick questions or reference obscure entities.
- **The Solution:** CanonGuard combines **Hybrid Retrieval (Rank-BM25 + FAISS)** with a real-time **Claim-Verification Auditor** and an **Auto-Correction Loop**. Every NPC draft reply is fact-checked against retrieved World Bible chunks before reaching the player.
- **Hardware Target:** Must run smoothly on a standard laptop (8GB–16GB RAM, CPU-only, zero dedicated GPU). LLM inference uses free-tier APIs (Gemini API / Groq) with a local Ollama fallback.

---

## 2. Current Implementation Status (Updated: Dec 15, 2026)

### Week 1: Architecture, Repo Setup & API Contract

- **Joint Tasks — Completed Together (Person A & Person B):**
  - [x] Initialized the GitHub organization monorepo with `/backend`, `/frontend`, `/sample_data`, and root `.gitignore`.
  - [x] Locked the API contract via Pydantic v2 schemas (`backend/app/models/schemas.py`) and exported the frozen `openapi.json` at the repository root so both tracks use identical JSON field names.
  - [x] Authored and validated the ~1,500-word baseline World Bible (`sample_data/oakhaven_lore.md`) with six `##` section tags (`oakhaven`, `local_history`, `king_aldric`, `weapons`, `forbidden_magic`, `residents`) and the 3-character starter blueprint (`sample_data/default_npcs.json`).
- **Person A (AI & Backend) — Completed:**
  - [x] Configured Python 3.11+ virtual environment (`backend/.venv`), `backend/requirements.txt`, `backend/.env.example`, and `backend/app/config.py`.
  - [x] Built and verified the SQLite database schema (`backend/app/database.py` → `canon_guard.db`) with all 4 tables (`world_bibles`, `lore_chunks`, `npc_configs`, `audit_logs`).
  - [x] Built FastAPI boilerplate (`backend/app/main.py`) with lifespan DB initialization, CORS enabled for `http://localhost:5173` and `http://127.0.0.1:5173`, live `GET /health`, and schema-compliant mocked endpoints for all remaining routes.
- **Person B (Frontend & 2D Game) — Status _(To be updated by Person B)_:**
  - [x] Scaffolded React + TypeScript + Vite project (`frontend/`) with Tailwind CSS (`@tailwindcss/vite`), Lucide Icons (`lucide-react`), Recharts (`recharts`), and Phaser 3 (`phaser`).
  - [x] Created the typed OpenAPI client and TypeScript interfaces (`frontend/src/api/schema.ts`) aligned with root `openapi.json` (`NPCConfig`, `LoreChunk`, `ChatResponse`, `AuditReport`, `StressTestResponse`, `MetricsSummaryResponse`).
  - [x] Built the top-level 3-tab navigation shell (`src/App.tsx`: Studio Setup, 2D Sandbox & Live X-Ray, QA & Benchmark Dashboard), wired `<SetupStudio />` (`src/components/SetupStudio/SetupStudio.tsx`), created `frontend/public/assets/{maps,sprites,tilesets}`, and verified `npm run build` (`tsc -b && vite build`) passes cleanly with zero errors.
  - [x] Populated `frontend/public/assets/` with top-down 2D RPG placeholder PNGs (`tilesets/tavern_tiles.png` and `sprites/{player,blacksmith_idle,innkeeper_idle,archivist_idle}.png`).
  - [x] Merged the `frontend` branch PR into `main` on GitHub and synced local branches.
  - _Integration Note:_ Backend mock endpoints are runnable via `uvicorn app.main:app --reload --port 8000` (Swagger UI at `http://127.0.0.1:8000/docs`). Use root `openapi.json` and `sample_data/default_npcs.json` for TypeScript interfaces, Phaser `sprite_key`s, and `spawn_coords`.
### Active Next Milestone (Week 2)

- **Person A:** Build `services/parser.py` (`.md`/`.txt`/`.pdf` extraction + 300–400 token sentence-aware chunker with 50-token overlap), replace mocked `/api/bible/upload` and `/api/bible/{bible_id}/chunks` with live SQLite persistence in `routers/bible.py`, and add chunking unit tests on `oakhaven_lore.md`.
- **Person B:** Build Tiled 2D tavern/village map (`tavern_map.json`), Phaser 3 `PhaserGame.tsx` + `MainScene.ts` with 4-directional movement and collisions, place the 3 NPCs from `default_npcs.json` with proximity prompts (`Press E to Talk`), and wire the RPG Dialogue Overlay to the backend mock endpoints.

---

## 3. Repository Structure

```text
canonguard/
├── openapi.json                 # [DONE] Exported OpenAPI contract (locked Week 1)
├── .gitignore                   # [DONE] Ignores .venv, .env, *.db, node_modules
├── backend/
│   ├── .env.example             # [DONE] Env var template (GEMINI/GROQ/OLLAMA)
│   ├── requirements.txt         # [DONE] Installed core backend & ML dependencies
│   ├── app/
│   │   ├── main.py              # [DONE] FastAPI app, CORS, /health + mocked routes
│   │   ├── config.py            # [DONE] Env var loader (Settings)
│   │   ├── database.py          # [DONE] SQLite connection & 4-table init_db()
│   │   ├── models/
│   │   │   └── schemas.py       # [DONE] Locked Pydantic v2 schemas for all routes
│   │   ├── routers/             # [NEXT] Live routers replacing mocks (Weeks 2–6)
│   │   └── services/
│   │       ├── parser.py        # [WEEK 2] .md/.txt/.pdf parsing & sentence-aware chunking
│   │       ├── retriever.py     # [WEEK 3] Hybrid Search (FAISS + Rank-BM25 + tag filtering)
│   │       ├── llm_client.py    # [WEEK 3] Unified wrapper for Gemini, Groq, and Ollama
│   │       ├── auditor.py       # [WEEK 4] Claim decomposition & verification judge
│   │       └── pipeline.py      # [WEEK 5] End-to-end chat + audit + auto-correction loop
│   ├── tests/                   # [WEEK 2] Unit tests (parser, retriever, auditor)
│   └── scripts/
│       └── run_benchmark.py     # [WEEK 7] 3-way eval: Plain vs. Vector RAG vs. CanonGuard
├── frontend/
│   ├── public/assets/           # 2D RPG tilesets, Tiled JSON maps, sprites
│   ├── src/
│   │   ├── api/                 # Typed fetch/axios client matching root openapi.json
│   │   ├── components/
│   │   │   ├── SetupStudio/     # Screen 1: World Bible uploader & NPC config cards
│   │   │   ├── Sandbox/         # Screen 2: PhaserGame.tsx, DialogueBox, XRayPanel
│   │   │   └── Dashboard/       # Screen 3: KPIs, Stress Test runner, Benchmark charts
│   │   ├── game/                # Phaser 3 MainScene.ts (movement, collisions, proximity)
│   │   └── App.tsx              # 3-tab navigation shell
│   └── package.json
└── sample_data/
    ├── oakhaven_lore.md         # [DONE] 1,500-word World Bible (6 tagged sections)
    ├── default_npcs.json        # [DONE] 3 validated NPC configs matching NPCConfig
    └── stress_test_20.json      # [WEEK 6] 20 adversarial trap questions across 4 categories
```

---

## 4. Tech Stack

- **Backend:** Python 3.11+, FastAPI, Uvicorn, Pydantic v2, SQLite (`sqlite3`), `python-dotenv`, `python-multipart`, `pypdf`, `sentence-transformers` (`all-MiniLM-L6-v2`), `faiss-cpu`, `rank-bm25`, `google-genai`, `groq`, `httpx` (for Ollama).
- **Frontend:** React 18+, TypeScript, Vite, Tailwind CSS, Lucide React, Recharts (for benchmark charts), Phaser 3 (`phaser`).

---

## 5. Core Data Schemas & Sample Testbed Reference

### A. Locked World Bible Tags & Default NPCs (`sample_data/`)

- **World Bible ID:** `oakhaven_lore_v1` (`sample_data/oakhaven_lore.md`)
- **Section Metadata Tags:** `oakhaven`, `local_history`, `king_aldric`, `weapons`, `forbidden_magic`, `residents`
- **Default NPCs (`sample_data/default_npcs.json`):**
  1. `npc_gareth_blacksmith` — **Gareth Ironhand** (Village Blacksmith, `sprite_key: "blacksmith_idle"`, spawn `{ x: 320, y: 480 }`, tags: `oakhaven`, `weapons`, `king_aldric`, `local_history`)
  2. `npc_maren_innkeeper` — **Maren Vale** (Tavern Innkeeper, `sprite_key: "innkeeper_idle"`, spawn `{ x: 512, y: 360 }`, tags: `oakhaven`, `residents`, `local_history`)
  3. `npc_vance_archivist` — **Elder Vance** (Village Archivist & Herbalist, `sprite_key: "archivist_idle"`, spawn `{ x: 640, y: 240 }`, tags: `local_history`, `king_aldric`, `forbidden_magic`, `residents`)

### B. `npc_config.json` (Portable Character Blueprint)

```json
{
  "schema_version": "1.0",
  "npc_id": "npc_gareth_blacksmith",
  "name": "Gareth Ironhand",
  "role": "Village Blacksmith",
  "location": "Oakhaven Forge",
  "persona": {
    "personality": "Gruff, honest, fiercely loyal to Oakhaven, dislikes nobles.",
    "speaking_style": "Short sentences, medieval tone.",
    "knowledge_boundaries": [
      "Has never left the village of Oakhaven.",
      "Knows local history and weaponsmithing, not royal palace politics."
    ],
    "fallback_line": "I wouldn't know anything about that, traveler. Ask someone who leaves the forge."
  },
  "lore_retrieval": {
    "world_bible_id": "oakhaven_lore_v1",
    "allowed_tags": ["oakhaven", "weapons", "king_aldric", "local_history"],
    "top_k": 4,
    "hybrid_weights": { "bm25": 0.4, "vector": 0.6 }
  },
  "auditor_config": {
    "enabled": true,
    "strict_mode": true,
    "auto_correct": true,
    "max_retries": 2,
    "flag_unsupported_claims": true
  },
  "game_metadata": {
    "sprite_key": "blacksmith_idle",
    "spawn_coords": { "x": 320, "y": 480 },
    "interaction_radius": 64
  }
}
```

### C. Claim-Verification Audit Schema (`AuditReport`)

```python
class ClaimVerdict(BaseModel):
    claim_text: str
    status: Literal["SUPPORTED", "CONTRADICTED", "UNSUPPORTED"]
    evidence_chunk_id: Optional[str] = None
    reason: str

class AuditReport(BaseModel):
    canon_score: float  # 0.0 to 100.0 (% of SUPPORTED claims)
    verdicts: list[ClaimVerdict]
    has_contradiction: bool
    has_unsupported: bool
    audit_latency_ms: int
```

### D. SQLite Tables (`backend/canon_guard.db` — Implemented)

1. `world_bibles` (`id`, `name`, `filename`, `chunk_count`, `created_at`)
2. `lore_chunks` (`id`, `bible_id`, `chunk_index`, `content`, `tag`)
3. `npc_configs` (`npc_id`, `world_bible_id`, `config_json`, `updated_at`)
4. `audit_logs` (`id`, `npc_id`, `user_message`, `draft_reply`, `final_reply`, `was_corrected`, `canon_score`, `audit_json`, `latency_ms`, `created_at`)

---

## 6. Core Backend Pipeline (`services/pipeline.py`)

When `POST /api/chat` receives `{ npc_id, message, history }`:

1. **Load Config:** Fetch `npc_config` from SQLite.
2. **Hybrid Retrieval:** Query both `BM25Okapi` and `FAISS` filtered by `world_bible_id` and `allowed_tags`. Fuse scores using `hybrid_weights` and return top-$k$ chunks.
3. **Draft Generation:** Prompt the LLM with `persona`, conversation `history` (last 6 turns), retrieved lore chunks, and `message` to produce `draft_reply`.
4. **Claim-Verification Audit:** If `auditor_config.enabled` is true, pass `draft_reply` + retrieved chunks to `auditor.py` using structured JSON output to obtain `AuditReport`.
5. **Auto-Correction Loop:**
   - If `auto_correct` is true and (`has_contradiction` or (`flag_unsupported_claims` and `has_unsupported`)):
   - Regenerate the reply by feeding `draft_reply` + the judge's `reason` back to the LLM with a strict correction instruction (up to `max_retries`).
   - Re-audit the new draft. If it still fails after `max_retries`, return `persona.fallback_line`.
6. **Log & Return:** Save the turn to `audit_logs` and return `{ final_reply, draft_reply, was_corrected, retrieved_chunks, audit_report, total_latency_ms }`.

---

## 7. API Contract Summary (Frozen in `openapi.json`)

- `GET /health` — **[LIVE]** Returns `{ status: "ok", active_provider: "gemini" | "groq" | "ollama" }`.
- `POST /api/bible/upload` — **[MOCKED → LIVE WEEK 2]** Multipart file upload (`.md`, `.txt`, `.pdf`); parses, chunks, indexes in BM25 + FAISS, and saves to SQLite.
- `GET /api/bible/{bible_id}/chunks` — **[MOCKED → LIVE WEEK 2]** Returns indexed chunks for previewing on Screen 1.
- `GET /api/npc` & `POST /api/npc` — **[MOCKED → LIVE WEEK 3]** List, create, update, or import/export `npc_config.json`.
- `POST /api/chat` — **[MOCKED → LIVE WEEKS 3–5]** Executes the full Hybrid RAG + Auditor + Auto-Correction pipeline.
- `POST /api/stress-test/run` — **[MOCKED → LIVE WEEK 6]** Runs the 20-question adversarial suite against a selected `npc_id`.
- `GET /api/metrics/summary` — **[MOCKED → LIVE WEEK 6]** Returns aggregated KPIs and benchmark data for Screen 3.

---

## 8. Frontend Architecture (3 Screens)

1. **Screen 1: World Bible & NPC Studio**
   - Left Panel: Drag-and-drop uploader for `.md`/`.pdf`, chunk count badge, searchable chunk preview.
   - Right Panel: Editable NPC cards with `strict_mode` and `auto_correct` toggles + Import/Export `npc_config.json`.
2. **Screen 2: Playable 2D Sandbox + Live Auditor (50/50 Split-Screen)**
   - Left Half: Pre-built 2D top-down Phaser 3 tilemap (selectable themes: _Medieval Tavern_, _Detective Mansion_, _Sci-Fi Outpost_). Player moves with WASD/Arrows, presses `E` near an NPC to chat.
   - Right Half (Live X-Ray): Displays retrieved lore chunks, color-coded sentence badges (`SUPPORTED` green, `CONTRADICTED` red, `UNSUPPORTED` yellow) with hover reasons, and an **Auto-Correction Diff** (red strikethrough draft → clean final line).
3. **Screen 3: Writer's Evaluation & Stress-Test Dashboard**
   - Top KPI cards: Canon Accuracy (%), Hallucinations Blocked, Auto-Correction Rate, Avg Latency (ms).
   - Interactive 20-question "Run Lore Stress Test" button + filterable results table + CSV/PDF export.
   - 3-Way Benchmark Bar Chart (_Plain Prompting vs. Standard Vector RAG vs. CanonGuard_).

---

## 9. Strict Scope Boundaries (Non-Goals)

- **Do NOT** build procedural map generation from lore text; maps in Screen 2 are pre-built static Tiled JSON maps.
- **Do NOT** add RPG combat, inventories, quests, or custom pixel-art pipelines.
- **Do NOT** require Docker, Redis, PostgreSQL, or multi-service architectures (keep everything in one FastAPI process + SQLite + Vite React app).
- **Always** ensure keyboard focus is cleanly separated between the Phaser 3 canvas and React text inputs so typing in chat does not move the player sprite.
