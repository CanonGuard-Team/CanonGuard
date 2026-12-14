from typing import Literal, Optional
from pydantic import BaseModel, Field # type: ignore


# --- Health ---
class HealthResponse(BaseModel):
    status: Literal["ok"] = "ok"
    active_provider: Literal["gemini", "groq", "ollama"]


# --- World Bible ---
class BibleUploadResponse(BaseModel):
    bible_id: str
    name: str
    filename: str
    chunk_count: int


class LoreChunk(BaseModel):
    id: str
    bible_id: str
    chunk_index: int
    content: str
    tag: str
    score: Optional[float] = None


# --- NPC Config (matches npc_config.json exactly) ---
class NPCPersona(BaseModel):
    personality: str
    speaking_style: str
    knowledge_boundaries: list[str]
    fallback_line: str


class HybridWeights(BaseModel):
    bm25: float = 0.4
    vector: float = 0.6


class LoreRetrievalConfig(BaseModel):
    world_bible_id: str
    allowed_tags: list[str]
    top_k: int = 4
    hybrid_weights: HybridWeights = Field(default_factory=HybridWeights)


class AuditorConfig(BaseModel):
    enabled: bool = True
    strict_mode: bool = True
    auto_correct: bool = True
    max_retries: int = 2
    flag_unsupported_claims: bool = True


class SpawnCoords(BaseModel):
    x: int
    y: int


class GameMetadata(BaseModel):
    sprite_key: str
    spawn_coords: SpawnCoords
    interaction_radius: int = 64


class NPCConfig(BaseModel):
    schema_version: str = "1.0"
    npc_id: str
    name: str
    role: str
    location: str
    persona: NPCPersona
    lore_retrieval: LoreRetrievalConfig
    auditor_config: AuditorConfig
    game_metadata: GameMetadata


# --- Claim-Verification Auditor ---
class ClaimVerdict(BaseModel):
    claim_text: str
    status: Literal["SUPPORTED", "CONTRADICTED", "UNSUPPORTED"]
    evidence_chunk_id: Optional[str] = None
    reason: str


class AuditReport(BaseModel):
    canon_score: float = Field(..., ge=0.0, le=100.0)
    verdicts: list[ClaimVerdict]
    has_contradiction: bool
    has_unsupported: bool
    audit_latency_ms: int


# --- Chat ---
class ChatTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class ChatRequest(BaseModel):
    npc_id: str
    message: str
    history: list[ChatTurn] = Field(default_factory=list)


class ChatResponse(BaseModel):
    final_reply: str
    draft_reply: str
    was_corrected: bool
    retrieved_chunks: list[LoreChunk]
    audit_report: AuditReport
    total_latency_ms: int


# --- Stress Test ---
class StressTestCase(BaseModel):
    id: str
    category: Literal[
        "timeline_trap",
        "dead_missing_character",
        "forbidden_world_rule",
        "out_of_world_entity",
    ]
    question: str
    expected_behavior: str


class StressTestRequest(BaseModel):
    npc_id: str
    custom_cases: Optional[list[StressTestCase]] = None


class StressTestResultItem(BaseModel):
    case_id: str
    category: str
    question: str
    draft_reply: str
    final_reply: str
    passed: bool
    canon_score: float
    was_corrected: bool
    audit_report: AuditReport
    latency_ms: int


class StressTestResponse(BaseModel):
    run_id: str
    npc_id: str
    total_cases: int
    passed_count: int
    accuracy_percent: float
    avg_latency_ms: int
    results: list[StressTestResultItem]


# --- Metrics Dashboard ---
class BenchmarkEntry(BaseModel):
    method: str
    canon_accuracy: float
    hallucination_catch_rate: float
    p50_latency_ms: int
    p95_latency_ms: int


class MetricsSummaryResponse(BaseModel):
    overall_canon_accuracy: float
    hallucinations_blocked: int
    auto_correction_success_rate: float
    avg_response_latency_ms: int
    failure_breakdown: dict[str, int]
    benchmark_comparison: list[BenchmarkEntry]