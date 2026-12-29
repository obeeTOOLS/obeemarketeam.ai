/**
 * Shared Groq Vision model resolver & resilient caller.
 *
 * Groq periodically retires preview vision models (e.g., Llama 4 Maverick retired Mar 2026,
 * Llama 4 Scout retired Jul 2026), which causes hardcoded model IDs to fail with HTTP 404.
 *
 * This helper dynamically inspects `GET https://api.groq.com/openai/v1/models` (cached 10 min)
 * and selects the best currently active vision-capable model available for the user's GROQ_API_KEY,
 * with automatic retry across candidate vision models if one returns 404/403/model_not_found.
 */

export interface GroqVisionCallParams {
  apiKey: string;
  messages: Array<{
    role: 'system' | 'user' | 'assistant';
    content:
      | string
      | Array<
          | { type: 'text'; text: string }
          | { type: 'image_url'; image_url: { url: string } }
        >;
  }>;
  temperature?: number;
  maxCompletionTokens?: number;
  jsonObjectMode?: boolean;
  timeoutMs?: number;
  preferredModel?: string;
}

export interface GroqVisionCallResult {
  content: string;
  modelUsed: string;
  label: string;
}

const GROQ_CHAT_URL = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODELS_URL = 'https://api.groq.com/openai/v1/models';

const RETIRED_GROQ_VISION_MODELS = new Set<string>([
  'meta-llama/llama-4-scout-17b-16e-instruct',
  'meta-llama/llama-4-maverick-17b-128e-instruct',
  'llama-3.2-11b-vision-preview',
  'llama-3.2-90b-vision-preview',
]);

/**
 * Default ordered preference of active Groq multimodal vision models.
 * `qwen/qwen3.8-27b` is widely available on Groq Free Tier; `meta-models/muse-spark-open`
 * is Meta's multimodal MoE model (limited preview / enterprise).
 */
const PREFERRED_GROQ_VISION_MODELS = [
  'meta-models/muse-spark-open',
  'qwen/qwen3.8-27b',
];

const MODEL_CACHE_TTL_MS = 10 * 60 * 1000;
let cachedGroqModelIds: { keyHash: string; ids: string[]; fetchedAt: number } | null = null;

function quickKeyHash(apiKey: string): string {
  const trimmed = apiKey.trim();
  return `${trimmed.slice(0, 8)}:${trimmed.slice(-4)}:${trimmed.length}`;
}

export function formatGroqVisionLabel(modelId: string): string {
  const lower = modelId.toLowerCase();
  if (lower.includes('muse-spark')) return 'Meta AI (Muse Spark · Groq)';
  if (lower.includes('llama-4-scout')) return 'Meta AI (Llama 4 Scout · Groq)';
  if (lower.includes('llama-4-maverick')) return 'Meta AI (Llama 4 Maverick · Groq)';
  if (lower.includes('llama') || lower.includes('meta-')) return 'Meta AI (Groq Vision)';
  if (lower.includes('qwen3.8')) return 'Groq Vision (Qwen 3.8 · Gratis)';
  if (lower.includes('qwen')) return 'Groq Vision (Qwen · Gratis)';
  const shortName = modelId.split('/').pop() || modelId;
  return `Groq Vision (${shortName})`;
}

function isLikelyGroqVisionModel(modelId: string): boolean {
  const lower = modelId.toLowerCase();
  if (RETIRED_GROQ_VISION_MODELS.has(lower)) return false;
  if (lower.includes('whisper') || lower.includes('tts') || lower.includes('guard')) return false;
  return (
    lower.includes('muse-spark') ||
    lower.includes('qwen3.8') ||
    lower.includes('qwen3.5') ||
    lower.includes('-vl') ||
    lower.includes('vision') ||
    lower.includes('llama-4')
  );
}

function isReasoningGroqModel(modelId: string): boolean {
  const lower = modelId.toLowerCase();
  return lower.includes('qwen3.8') || lower.includes('muse-spark') || lower.includes('qwen3');
}

async function fetchActiveGroqModelIds(apiKey: string): Promise<string[] | null> {
  const keyHash = quickKeyHash(apiKey);
  if (
    cachedGroqModelIds &&
    cachedGroqModelIds.keyHash === keyHash &&
    Date.now() - cachedGroqModelIds.fetchedAt < MODEL_CACHE_TTL_MS
  ) {
    return cachedGroqModelIds.ids;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5_000);
  try {
    const resp = await fetch(GROQ_MODELS_URL, {
      method: 'GET',
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: controller.signal,
    });
    if (!resp.ok) return null;
    const json = (await resp.json()) as {
      data?: Array<{ id?: string; active?: boolean }>;
    };
    const ids = (json.data ?? [])
      .filter((item) => item && typeof item.id === 'string' && item.active !== false)
      .map((item) => (item.id as string).trim())
      .filter(Boolean);
    cachedGroqModelIds = { keyHash, ids, fetchedAt: Date.now() };
    return ids;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function resolveGroqVisionCandidateModels(
  apiKey: string,
  preferredModel?: string
): Promise<string[]> {
  const envPreferred = (preferredModel ?? process.env.META_AI_QC_MODEL ?? '').trim();
  const activeIds = await fetchActiveGroqModelIds(apiKey);
  const candidates: string[] = [];
  const pushUnique = (id: string) => {
    const clean = id.trim();
    if (!clean || candidates.includes(clean)) return;
    candidates.push(clean);
  };

  if (activeIds && activeIds.length > 0) {
    const activeSet = new Set(activeIds);

    // 1. User-configured model if it is actually active on this Groq key
    if (envPreferred && activeSet.has(envPreferred)) {
      pushUnique(envPreferred);
    }

    // 2. Known preferred vision models that are active on this key
    // Prefer qwen/qwen3.8-27b over limited-preview models when both appear, unless env overrides
    const orderedActiveKnown = [
      'meta-models/muse-spark-open',
      'qwen/qwen3.8-27b',
    ];
    for (const known of orderedActiveKnown) {
      if (activeSet.has(known)) pushUnique(known);
    }

    // 3. Any other vision-capable model dynamically advertised by Groq for this account
    for (const id of activeIds) {
      if (isLikelyGroqVisionModel(id)) {
        pushUnique(id);
      }
    }
  }

  // Fallback static candidates when /models lookup failed or returned nothing matching
  if (candidates.length === 0) {
    if (envPreferred && !RETIRED_GROQ_VISION_MODELS.has(envPreferred.toLowerCase())) {
      pushUnique(envPreferred);
    }
    for (const fallback of PREFERRED_GROQ_VISION_MODELS) {
      pushUnique(fallback);
    }
  }

  return candidates;
}

export function stripReasoningThinkTags(rawText: string): string {
  return rawText.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
}

export async function callGroqVisionWithAutoFallback(
  params: GroqVisionCallParams
): Promise<GroqVisionCallResult> {
  const candidates = await resolveGroqVisionCandidateModels(params.apiKey, params.preferredModel);
  let lastError: Error | null = null;

  for (const model of candidates) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), params.timeoutMs ?? 32_000);

    try {
      const buildBody = (includeReasoningEffort: boolean, includeJsonMode: boolean) => {
        const body: Record<string, unknown> = {
          model,
          temperature: params.temperature ?? 0.2,
          max_completion_tokens: params.maxCompletionTokens ?? 3600,
          messages: params.messages,
        };
        if (includeJsonMode) {
          body.response_format = { type: 'json_object' };
        }
        if (includeReasoningEffort && isReasoningGroqModel(model)) {
          body.reasoning_effort = 'low';
        }
        return body;
      };

      const sendOnce = async (includeReasoningEffort: boolean, includeJsonMode: boolean) =>
        fetch(GROQ_CHAT_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${params.apiKey}`,
          },
          body: JSON.stringify(buildBody(includeReasoningEffort, includeJsonMode)),
          signal: controller.signal,
        });

      let resp = await sendOnce(true, Boolean(params.jsonObjectMode));

      // If a model rejects optional parameters (reasoning_effort or response_format), retry cleanly once
      if (resp.status === 400) {
        const errBody400 = await resp.text().catch(() => '');
        const lowerErr = errBody400.toLowerCase();
        if (
          lowerErr.includes('reasoning_effort') ||
          lowerErr.includes('response_format') ||
          lowerErr.includes('json_object')
        ) {
          resp = await sendOnce(false, false);
        } else {
          // Could be a non-vision model rejecting image_url; try next candidate
          lastError = new Error(
            `HTTP 400 (${model})${errBody400 ? `: ${errBody400.slice(0, 180)}` : ''}`
          );
          continue;
        }
      }

      if (!resp.ok) {
        const errBody = await resp.text().catch(() => '');
        const err = new Error(
          `HTTP ${resp.status} (${model})${errBody ? `: ${errBody.slice(0, 180)}` : ''}`
        );
        // On 404 (model retired/not found) or 403 (tier restricted for preview model), try next candidate!
        if (resp.status === 404 || resp.status === 403) {
          lastError = err;
          continue;
        }
        throw err;
      }

      const json = (await resp.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const rawContent = json.choices?.[0]?.message?.content;
      const content = typeof rawContent === 'string' ? stripReasoningThinkTags(rawContent) : '';
      if (!content) {
        lastError = new Error(`Model ${model} mengembalikan respons kosong.`);
        continue;
      }

      return {
        content,
        modelUsed: model,
        label: formatGroqVisionLabel(model),
      };
    } catch (err) {
      if (err instanceof Error && /HTTP (404|403|400)/i.test(err.message)) {
        lastError = err;
        continue;
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError ?? new Error('HTTP 404: Tidak ada model Vision aktif pada kunci Groq saat ini.');
}
