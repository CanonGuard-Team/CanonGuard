const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000';

export type LlmProvider = 'gemini' | 'groq' | 'ollama';
export type ClaimStatus = 'SUPPORTED' | 'CONTRADICTED' | 'UNSUPPORTED';
export type StressTestCategory =
  | 'timeline_trap'
  | 'dead_missing_character'
  | 'forbidden_world_rule'
  | 'out_of_world_entity';

export interface HealthResponse {
  status: 'ok';
  active_provider: LlmProvider;
}

export interface BibleUploadResponse {
  bible_id: string;
  name: string;
  filename: string;
  chunk_count: number;
}

export interface LoreChunk {
  id: string;
  bible_id: string;
  chunk_index: number;
  content: string;
  tag: string;
  score?: number | null;
}

export interface NPCConfig {
  schema_version?: string;
  npc_id: string;
  name: string;
  role: string;
  location: string;
  persona: {
    personality: string;
    speaking_style: string;
    knowledge_boundaries: string[];
    fallback_line: string;
  };
  lore_retrieval: {
    world_bible_id: string;
    allowed_tags: string[];
    top_k?: number;
    hybrid_weights?: {
      bm25?: number;
      vector?: number;
    };
  };
  auditor_config?: {
    enabled?: boolean;
    strict_mode?: boolean;
    auto_correct?: boolean;
    max_retries?: number;
    flag_unsupported_claims?: boolean;
  };
  game_metadata: {
    sprite_key: string;
    spawn_coords: { x: number; y: number };
    interaction_radius?: number;
  };
}

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatRequest {
  npc_id: string;
  message: string;
  history?: ChatTurn[];
}

export interface ClaimVerdict {
  claim_text: string;
  status: ClaimStatus;
  evidence_chunk_id?: string | null;
  reason: string;
}

export interface AuditReport {
  canon_score: number;
  verdicts: ClaimVerdict[];
  has_contradiction: boolean;
  has_unsupported: boolean;
  audit_latency_ms: number;
}

export interface ChatResponse {
  final_reply: string;
  draft_reply: string;
  was_corrected: boolean;
  retrieved_chunks: LoreChunk[];
  audit_report: AuditReport;
  total_latency_ms: number;
}

export interface StressTestCase {
  id: string;
  category: StressTestCategory;
  question: string;
  expected_behavior: string;
}

export interface StressTestRequest {
  npc_id: string;
  custom_cases?: StressTestCase[] | null;
}

export interface StressTestResultItem {
  case_id: string;
  category: string;
  question: string;
  draft_reply: string;
  final_reply: string;
  passed: boolean;
  canon_score: number;
  was_corrected: boolean;
  audit_report: AuditReport;
  latency_ms: number;
}

export interface StressTestResponse {
  run_id: string;
  npc_id: string;
  total_cases: number;
  passed_count: number;
  accuracy_percent: number;
  avg_latency_ms: number;
  results: StressTestResultItem[];
}

export interface BenchmarkEntry {
  method: string;
  canon_accuracy: number;
  hallucination_catch_rate: number;
  p50_latency_ms: number;
  p95_latency_ms: number;
}

export interface MetricsSummaryResponse {
  overall_canon_accuracy: number;
  hallucinations_blocked: number;
  auto_correction_success_rate: number;
  avg_response_latency_ms: number;
  failure_breakdown: Record<string, number>;
  benchmark_comparison: BenchmarkEntry[];
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const isFormData = init?.body instanceof FormData;
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} (${path}): ${await res.text()}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  health: () => request<HealthResponse>('/health'),
  uploadBible: (file: File) => {
    const body = new FormData();
    body.append('file', file);
    return request<BibleUploadResponse>('/api/bible/upload', { method: 'POST', body });
  },
  getChunks: (bibleId: string) =>
    request<LoreChunk[]>(`/api/bible/${encodeURIComponent(bibleId)}/chunks`),
  listNpcs: () => request<NPCConfig[]>('/api/npc'),
  saveNpc: (config: NPCConfig) =>
    request<NPCConfig>('/api/npc', { method: 'POST', body: JSON.stringify(config) }),
  chat: (payload: ChatRequest) =>
    request<ChatResponse>('/api/chat', { method: 'POST', body: JSON.stringify(payload) }),
  runStressTest: (payload: StressTestRequest) =>
    request<StressTestResponse>('/api/stress-test/run', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getMetricsSummary: () => request<MetricsSummaryResponse>('/api/metrics/summary'),
};
