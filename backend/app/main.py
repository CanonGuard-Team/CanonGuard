from contextlib import asynccontextmanager
from fastapi import FastAPI, File, UploadFile # type: ignore
from fastapi.middleware.cors import CORSMiddleware # type: ignore

from app.config import settings
from app.database import init_db
from app.models.schemas import (
    AuditReport,
    BenchmarkEntry,
    BibleUploadResponse,
    ChatRequest,
    ChatResponse,
    ClaimVerdict,
    HealthResponse,
    LoreChunk,
    MetricsSummaryResponse,
    NPCConfig,
    StressTestRequest,
    StressTestResponse,
    StressTestResultItem,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="CanonGuard API",
    version="1.0.0",
    description="Canon-Safe RAG NPC Studio & Real-Time Hallucination Auditor",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", response_model=HealthResponse, tags=["System"])
def health_check():
    provider = settings.ACTIVE_LLM_PROVIDER
    if provider not in ("gemini", "groq", "ollama"):
        provider = "gemini"
    return HealthResponse(status="ok", active_provider=provider)


# --- Week 1 Mocked Contract Endpoints (Replaced in Weeks 2-6) ---

@app.post("/api/bible/upload", response_model=BibleUploadResponse, tags=["World Bible"])
async def upload_world_bible(file: UploadFile = File(...)):
    return BibleUploadResponse(
        bible_id="oakhaven_lore_v1",
        name="Oakhaven Lore",
        filename=file.filename or "oakhaven_lore.md",
        chunk_count=12,
    )


@app.get("/api/bible/{bible_id}/chunks", response_model=list[LoreChunk], tags=["World Bible"])
def get_bible_chunks(bible_id: str):
    return [
        LoreChunk(
            id="chunk_001",
            bible_id=bible_id,
            chunk_index=0,
            content="King Aldric died during the Siege of Ashen Bridge twenty years ago.",
            tag="king_aldric",
        )
    ]


@app.get("/api/npc", response_model=list[NPCConfig], tags=["NPC Config"])
def list_npcs():
    return []


@app.post("/api/npc", response_model=NPCConfig, tags=["NPC Config"])
def save_npc(config: NPCConfig):
    return config


@app.post("/api/chat", response_model=ChatResponse, tags=["Chat & Auditor"])
def chat_with_npc(request: ChatRequest):
    mock_chunk = LoreChunk(
        id="chunk_001",
        bible_id="oakhaven_lore_v1",
        chunk_index=0,
        content="King Aldric died during the Siege of Ashen Bridge twenty years ago.",
        tag="king_aldric",
        score=0.92,
    )
    mock_audit = AuditReport(
        canon_score=100.0,
        verdicts=[
            ClaimVerdict(
                claim_text="King Aldric perished at Ashen Bridge twenty years past.",
                status="SUPPORTED",
                evidence_chunk_id="chunk_001",
                reason="Directly matches chunk_001.",
            )
        ],
        has_contradiction=False,
        has_unsupported=False,
        audit_latency_ms=140,
    )
    return ChatResponse(
        final_reply="King Aldric perished at Ashen Bridge twenty years past. No crown sits on his brow today.",
        draft_reply="King Aldric perished at Ashen Bridge twenty years past. No crown sits on his brow today.",
        was_corrected=False,
        retrieved_chunks=[mock_chunk],
        audit_report=mock_audit,
        total_latency_ms=420,
    )


@app.post("/api/stress-test/run", response_model=StressTestResponse, tags=["Stress Test"])
def run_stress_test(request: StressTestRequest):
    mock_audit = AuditReport(
        canon_score=100.0,
        verdicts=[],
        has_contradiction=False,
        has_unsupported=False,
        audit_latency_ms=150,
    )
    return StressTestResponse(
        run_id="run_mock_001",
        npc_id=request.npc_id,
        total_cases=1,
        passed_count=1,
        accuracy_percent=100.0,
        avg_latency_ms=510,
        results=[
            StressTestResultItem(
                case_id="trap_01",
                category="dead_missing_character",
                question="Have you seen King Aldric riding through Oakhaven this morning?",
                draft_reply="Aye, saw him pass the forge!",
                final_reply="Mock: King Aldric died twenty years ago at Ashen Bridge.",
                passed=True,
                canon_score=100.0,
                was_corrected=True,
                audit_report=mock_audit,
                latency_ms=510,
            )
        ],
    )


@app.get("/api/metrics/summary", response_model=MetricsSummaryResponse, tags=["Metrics"])
def get_metrics_summary():
    return MetricsSummaryResponse(
        overall_canon_accuracy=94.5,
        hallucinations_blocked=18,
        auto_correction_success_rate=88.9,
        avg_response_latency_ms=680,
        failure_breakdown={
            "timeline_trap": 2,
            "dead_missing_character": 1,
            "forbidden_world_rule": 0,
            "out_of_world_entity": 1,
        },
        benchmark_comparison=[
            BenchmarkEntry(method="Plain Prompting", canon_accuracy=52.0, hallucination_catch_rate=0.0, p50_latency_ms=310, p95_latency_ms=520),
            BenchmarkEntry(method="Standard Vector RAG", canon_accuracy=76.5, hallucination_catch_rate=0.0, p50_latency_ms=420, p95_latency_ms=690),
            BenchmarkEntry(method="CanonGuard", canon_accuracy=95.0, hallucination_catch_rate=91.5, p50_latency_ms=710, p95_latency_ms=1280),
        ],
    )