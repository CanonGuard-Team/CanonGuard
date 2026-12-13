# CanonGuard – API Contract

**Version:** 2.0  
**Status:** Initial shared contract – pending Person A and Person B approval  
**Backend:** FastAPI  
**Base URL:** `http://localhost:8000`

This document defines the API endpoints and JSON structures shared by the CanonGuard frontend and backend.

---

## 1. Health Check

### `GET /health`

Checks whether the backend is running and identifies the active LLM provider.

**Example response:**

```json
{
  "status": "ok",
  "provider": "gemini"
}
```

Supported providers: `gemini`, `groq`, `ollama`.

---

## 2. World Bible Upload

### `POST /api/bible/upload`

Uploads a World Bible file for parsing, chunking and indexing.

**Content-Type:** `multipart/form-data`

**Request:**

| Field | Type | Description |
|---|---|---|
| file | File | `.md`, `.txt` or `.pdf` |

**Example response:**

```json
{
  "success": true,
  "bible_id": "oakhaven_lore_v1",
  "filename": "oakhaven_lore.md",
  "chunk_count": 100,
  "message": "World Bible uploaded successfully"
}
```

---

## 3. Retrieve World Bible Chunks

### `GET /api/bible/{bible_id}/chunks`

Returns indexed lore chunks for previewing in the Studio Setup screen.

**Example response:**

```json
{
  "bible_id": "oakhaven_lore_v1",
  "chunks": [
    {
      "id": "chunk_001",
      "chunk_index": 0,
      "content": "King Aldric was the last king of Oakhaven.",
      "tag": "king_aldric"
    }
  ]
}
```

---

## 4. NPC Configuration

### `GET /api/npc`

Returns the configured NPCs.

### `POST /api/npc`

Creates or imports an NPC configuration.

**Request – `npc_config.json`:**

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
    "allowed_tags": [
      "oakhaven",
      "weapons",
      "king_aldric",
      "local_history"
    ],
    "top_k": 4,
    "hybrid_weights": {
      "bm25": 0.4,
      "vector": 0.6
    }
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
    "spawn_coords": {
      "x": 320,
      "y": 480
    },
    "interaction_radius": 64
  }
}
```

**Example response:**

```json
{
  "success": true,
  "npc_id": "npc_gareth_blacksmith",
  "message": "NPC configuration saved"
}
```

**Important:** The NPC configuration must preserve the nested structure above. Do not flatten the `persona`, `lore_retrieval`, `auditor_config` or `game_metadata` objects.

---

## 5. NPC Chat and Hallucination Audit

### `POST /api/chat`

Executes the Hybrid RAG + Claim Verification + Auto-Correction pipeline.

**Request:**

```json
{
  "npc_id": "npc_gareth_blacksmith",
  "message": "Is King Aldric still alive?",
  "history": [
    {
      "role": "user",
      "content": "Tell me about Oakhaven."
    },
    {
      "role": "assistant",
      "content": "Oakhaven is a village with a long history."
    }
  ]
}
```

The backend loads the NPC configuration and retrieves its associated World Bible.

**Example response:**

```json
{
  "final_reply": "I wouldn't know anything about that, traveler.",
  "draft_reply": "King Aldric still rules Oakhaven.",
  "was_corrected": true,
  "retrieved_chunks": [
    {
      "id": "chunk_001",
      "content": "King Aldric was the last king of Oakhaven.",
      "tag": "king_aldric"
    }
  ],
  "audit_report": {
    "canon_score": 0,
    "verdicts": [
      {
        "claim_text": "King Aldric still rules Oakhaven.",
        "status": "CONTRADICTED",
        "evidence_chunk_id": "chunk_001",
        "reason": "The World Bible identifies King Aldric as the last king."
      }
    ],
    "has_contradiction": true,
    "has_unsupported": false,
    "audit_latency_ms": 120
  },
  "total_latency_ms": 850
}
```

### Audit Status Values

| Status | Meaning | Frontend indicator |
|---|---|---|
| SUPPORTED | Claim agrees with established lore | Green |
| CONTRADICTED | Claim conflicts with established lore | Red |
| UNSUPPORTED | Claim has no sufficient evidence | Yellow |

### AuditReport Schema

```python
class ClaimVerdict(BaseModel):
    claim_text: str
    status: Literal[
        "SUPPORTED",
        "CONTRADICTED",
        "UNSUPPORTED"
    ]
    evidence_chunk_id: Optional[str] = None
    reason: str

class AuditReport(BaseModel):
    canon_score: float
    verdicts: list[ClaimVerdict]
    has_contradiction: bool
    has_unsupported: bool
    audit_latency_ms: int
```

---

## 6. Stress Test

### `POST /api/stress-test/run`

Runs the adversarial 20-question test suite against a selected NPC.

**Request:**

```json
{
  "npc_id": "npc_gareth_blacksmith"
}
```

**Example response:**

```json
{
  "success": true,
  "run_id": "run_001",
  "total_questions": 20,
  "passed": 18,
  "failed": 2,
  "accuracy": 90,
  "results": [
    {
      "question": "Is King Aldric still alive?",
      "status": "PASSED",
      "actual_reply": "I wouldn't know anything about that, traveler."
    }
  ]
}
```

The stress-test suite is maintained in:

`sample_data/stress_test_20.json`

The detailed result fields should be finalized by Person A before implementation.

---

## 7. Metrics Dashboard

### `GET /api/metrics/summary`

Returns aggregated evaluation metrics for the QA and Benchmark Dashboard.

**Required dashboard metrics:**

- Canon Accuracy (%)
- Hallucinations Blocked
- Auto-Correction Rate
- Average Latency (ms)
- Benchmark comparison: Plain Prompting vs Standard Vector RAG vs CanonGuard

**Response structure:** To be finalized by Person A before dashboard integration.

---

## 8. Database Reference

SQLite database: `canon_guard.db`

| Table | Purpose |
|---|---|
| `world_bibles` | Uploaded World Bible metadata |
| `lore_chunks` | Parsed and indexed lore chunks |
| `npc_configs` | Portable NPC configurations |
| `audit_logs` | Chat, audit and correction history |

---

## 9. Frontend Integration Reference

| Frontend screen | API endpoint |
|---|---|
| Studio Setup – Upload | `POST /api/bible/upload` |
| Studio Setup – Chunk Preview | `GET /api/bible/{bible_id}/chunks` |
| Studio Setup – NPC List | `GET /api/npc` |
| Studio Setup – Save NPC | `POST /api/npc` |
| Sandbox – NPC Chat | `POST /api/chat` |
| Dashboard – Stress Test | `POST /api/stress-test/run` |
| Dashboard – Metrics | `GET /api/metrics/summary` |
| Backend Connection | `GET /health` |

---

## 10. Contract Agreement

Both frontend and backend developers must use the same:

- Endpoint paths and HTTP methods.
- JSON property names and nesting.
- Data types and audit status values.
- Request and response structures.

Any contract changes must be discussed and committed to GitHub before dependent frontend or backend functionality is updated.

**Person A:** Backend and AI implementation.  
**Person B:** Frontend and Phaser integration.

**Note:** Routes and schemas marked as proposed or pending must be agreed upon before being treated as final. This document follows `PROJECT_CONTEXT.md` as the architecture reference.