# Project Context: CanonGuard

> **Usage for Coding Agents:** Treat this file as the single source of truth for architecture, schemas, API contracts, and scope boundaries. Do not introduce unrequested microservices, heavy GPU dependencies, or out-of-scope game mechanics.

## 1. Project Overview
**CanonGuard** is an open-source, web-based **Canon-Safe RAG NPC Studio & Real-Time Hallucination Auditor** for 2D games.

* **The Problem:** LLM-driven game NPCs suffer from sycophancy and silent lore hallucinations—even with basic vector RAG—contradicting established story rules when players ask trick questions or reference obscure entities.
* **The Solution:** CanonGuard combines **Hybrid Retrieval (Rank-BM25 + FAISS)** with a real-time **Claim-Verification Auditor** and an **Auto-Correction Loop**. Every NPC draft reply is fact-checked against retrieved World Bible chunks before reaching the player.
* **Hardware Target:** Must run smoothly on a standard laptop (8GB–16GB RAM, CPU-only, zero dedicated GPU). LLM inference uses free-tier APIs (Gemini API / Groq) with a local Ollama fallback.

---

## 2. Repository Structure
```text
canonguard/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI entrypoint, CORS, router mounting
│   │   ├── config.py            # Env vars (GEMINI_API_KEY, GROQ_API_KEY, OLLAMA_URL)
│   │   ├── database.py          # SQLite connection & table initialization
│   │   ├── models/              # Pydantic schemas (npc_config, chat, audit, stress_test)
│   │   ├── routers/             # /api/bible, /api/npc, /api/chat, /api/stress-test, /api/metrics
│   │   └── services/
│   │       ├── parser.py        # .md/.txt/.pdf parsing & sentence-aware chunking
│   │       ├── retriever.py     # Hybrid Search (FAISS + Rank-BM25 + tag filtering)
│   │       ├── llm_client.py    # Unified wrapper for Gemini, Groq, and Ollama
│   │       ├── auditor.py       # Claim decomposition & NLI/verification judge
│   │       └── pipeline.py      # End-to-end chat + audit + auto-correction loop
│   ├── scripts/
│   │   └── run_benchmark.py     # 3-way eval: Plain vs. Vector RAG vs. CanonGuard
│   └── requirements.txt
├── frontend/
│   ├── public/assets/           # Pre-made 2D RPG tilesets, Tiled JSON maps, sprites
│   ├── src/
│   │   ├── api/                 # Typed fetch/axios client matching backend OpenAPI
│   │   ├── components/
│   │   │   ├── SetupStudio/     # Screen 1: World Bible uploader & NPC config cards
│   │   │   ├── Sandbox/         # Screen 2: PhaserGame.tsx, DialogueBox, XRayPanel
│   │   │   └── Dashboard/       # Screen 3: KPIs, Stress Test runner, Benchmark charts
│   │   ├── game/                # Phaser 3 MainScene.ts (movement, collisions, proximity)
│   │   └── App.tsx              # 3-tab navigation shell
│   └── package.json
└── sample_data/
    ├── oakhaven_lore.md         # Default 1,500-word fantasy World Bible
    ├── default_npcs.json        # Pre-configured NPCs (e.g., Gareth the Blacksmith)
    └── stress_test_20.json      # 20 adversarial trap questions across 4 categories
```

---

## 3. Tech Stack
* **Backend:** Python 3.11+, FastAPI, Uvicorn, Pydantic v2, SQLite (`sqlite3` or SQLAlchemy), `pypdf`, `sentence-transformers` (`all-MiniLM-L6-v2`), `faiss-cpu`, `rank-bm25`, `google-genai`, `groq`, `httpx` (for Ollama).
* **Frontend:** React 18+, TypeScript, Vite, Tailwind CSS, Lucide React, Recharts (for benchmark charts), Phaser 3 (`phaser`).

---

## 4. Core Data Schemas

### A. `npc_config.json` (Portable Character Blueprint)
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

### B. Claim-Verification Audit Schema (`AuditReport`)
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

### C. SQLite Tables (`canon_guard.db`)
1. `world_bibles` (`id`, `name`, `filename`, `chunk_count`, `created_at`)
2. `lore_chunks` (`id`, `bible_id`, `chunk_index`, `content`, `tag`)
3. `npc_configs` (`npc_id`, `world_bible_id`, `config_json`, `updated_at`)
4. `audit_logs` (`id`, `npc_id`, `user_message`, `draft_reply`, `final_reply`, `was_corrected`, `canon_score`, `audit_json`, `latency_ms`, `created_at`)

---

## 5. Core Backend Pipeline (`services/pipeline.py`)
When `POST /api/chat` receives `{ npc_id, message, history }`:
1. **Load Config:** Fetch `npc_config` from SQLite.
2. **Hybrid Retrieval:** Query both `BM25Okapi` and `FAISS` filtered by `world_bible_id` and `allowed_tags`. Fuse scores using `hybrid_weights` and return top-$k$ chunks.
3. **Draft Generation:** Prompt the LLM with `persona`, conversation `history` (last 6 turns), retrieved lore chunks, and `message` to produce `draft_reply`.
4. **Claim-Verification Audit:** If `auditor_config.enabled` is true, pass `draft_reply` + retrieved chunks to `auditor.py` using structured JSON output to obtain `AuditReport`.
5. **Auto-Correction Loop:**
   * If `auto_correct` is true and (`has_contradiction` or (`flag_unsupported_claims` and `has_unsupported`)):
   * Regenerate the reply by feeding `draft_reply` + the judge's `reason` back to the LLM with a strict correction instruction (up to `max_retries`).
   * Re-audit the new draft. If it still fails after `max_retries`, return `persona.fallback_line`.
6. **Log & Return:** Save the turn to `audit_logs` and return `{ final_reply, draft_reply, was_corrected, retrieved_chunks, audit_report, total_latency_ms }`.

---

## 6. API Contract Summary
* `GET /health` — Returns status and active LLM provider (`gemini`, `groq`, or `ollama`).
* `POST /api/bible/upload` — Multipart file upload (`.md`, `.txt`, `.pdf`); parses, chunks, indexes in BM25 + FAISS, and saves to SQLite.
* `GET /api/bible/{bible_id}/chunks` — Returns indexed chunks for previewing on Screen 1.
* `GET /api/npc` & `POST /api/npc` — List, create, update, or import/export `npc_config.json`.
* `POST /api/chat` — Executes the full Hybrid RAG + Auditor + Auto-Correction pipeline.
* `POST /api/stress-test/run` — Runs the 20-question adversarial suite against a selected `npc_id`.
* `GET /api/metrics/summary` — Returns aggregated KPIs and benchmark data for Screen 3.

---

## 7. Frontend Architecture (3 Screens)
1. **Screen 1: World Bible & NPC Studio**
   * Left Panel: Drag-and-drop uploader for `.md`/`.pdf`, chunk count badge, searchable chunk preview.
   * Right Panel: Editable NPC cards with `strict_mode` and `auto_correct` toggles + Import/Export `npc_config.json`.
2. **Screen 2: Playable 2D Sandbox + Live Auditor (50/50 Split-Screen)**
   * Left Half: Pre-built 2D top-down Phaser 3 tilemap (selectable themes: *Medieval Tavern*, *Detective Mansion*, *Sci-Fi Outpost*). Player moves with WASD/Arrows, presses `E` near an NPC to chat.
   * Right Half (Live X-Ray): Displays retrieved lore chunks, color-coded sentence badges (`SUPPORTED` green, `CONTRADICTED` red, `UNSUPPORTED` yellow) with hover reasons, and an **Auto-Correction Diff** (red strikethrough draft → clean final line).
3. **Screen 3: Writer's Evaluation & Stress-Test Dashboard**
   * Top KPI cards: Canon Accuracy (%), Hallucinations Blocked, Auto-Correction Rate, Avg Latency (ms).
   * Interactive 20-question "Run Lore Stress Test" button + filterable results table + CSV/PDF export.
   * 3-Way Benchmark Bar Chart (*Plain Prompting vs. Standard Vector RAG vs. CanonGuard*).

---

## 8. Strict Scope Boundaries (Non-Goals)
* **Do NOT** build procedural map generation from lore text; maps in Screen 2 are pre-built static Tiled JSON maps.
* **Do NOT** add RPG combat, inventories, quests, or custom pixel-art pipelines.
* **Do NOT** require Docker, Redis, PostgreSQL, or multi-service architectures (keep everything in one FastAPI process + SQLite + Vite React app).
* **Always** ensure keyboard focus is cleanly separated between the Phaser 3 canvas and React text inputs so typing in chat does not move the player sprite.