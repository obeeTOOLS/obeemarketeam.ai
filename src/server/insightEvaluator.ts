import { GoogleGenAI } from '@google/genai';
import type {
  BrandBrain,
  InsightBreakthroughIdea,
  InsightChecklistCategory,
  InsightChecklistItem,
  InsightChecklistVerdict,
  InsightEvaluationScope,
  InsightEvaluatorProvider,
  InsightEvaluatorProviderStatus,
  InsightExtractedMetrics,
  InsightPostBreakdownItem,
  InsightWeeklyDecision,
  OrganicInsightEvaluationResult,
  OrganicMetricsInput,
  OrganicSpreadsheetSummary,
  OutputLanguage,
} from '../shared/marketingTypes.ts';
import { formatBrandBrainContext, languageLabel } from './agentPrompts.ts';
import {
  callGroqVisionWithAutoFallback,
  stripReasoningThinkTags,
} from './groqVisionHelper.ts';

const INSIGHT_EVALUATOR_GEMINI_MODEL = 'gemini-helium';

let cachedAiClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please check your API key in Settings > Secrets.'
    );
  }
  if (!cachedAiClient) {
    cachedAiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedAiClient;
}

export function getInsightEvaluatorProvidersStatus(): InsightEvaluatorProviderStatus[] {
  const hasGemini = Boolean((process.env.GEMINI_API_KEY ?? '').trim());
  const hasGroq = Boolean((process.env.GROQ_API_KEY ?? '').trim());
  const hasOpenRouter = Boolean((process.env.OPENROUTER_API_KEY ?? '').trim());
  const hasAnthropic = Boolean((process.env.ANTHROPIC_API_KEY ?? '').trim());

  return [
    {
      id: 'gemini',
      label: 'Gemini AI',
      configured: hasGemini,
      engineHint: 'Gemini Helium Vision (Default)',
    },
    {
      id: 'meta-ai',
      label: 'Meta / Groq AI',
      configured: hasGroq || hasOpenRouter,
      engineHint: hasGroq
        ? 'Groq Vision Auto (Gratis)'
        : hasOpenRouter
          ? 'Meta Vision · OpenRouter'
          : 'Butuh GROQ_API_KEY atau OPENROUTER_API_KEY',
    },
    {
      id: 'claude',
      label: 'Claude AI',
      configured: hasAnthropic || hasOpenRouter,
      engineHint: hasAnthropic
        ? 'Claude Sonnet · Anthropic'
        : hasOpenRouter
          ? 'Claude Sonnet · OpenRouter'
          : 'Butuh ANTHROPIC_API_KEY atau OPENROUTER_API_KEY',
    },
  ];
}

const ALLOWED_IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp']);

interface ParsedImageBlock {
  label: string;
  mime_type: 'image/png' | 'image/jpeg' | 'image/webp';
  data: string;
  dataUrl: string;
}

function parseDataUrlImage(dataUrl: string, label: string): ParsedImageBlock | null {
  const trimmed = dataUrl.trim();
  const match = trimmed.match(/^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=\s]+)$/i);
  if (!match) return null;
  const rawMime = match[1].toLowerCase();
  const mime = (rawMime === 'image/jpg' ? 'image/jpeg' : rawMime) as
    | 'image/png'
    | 'image/jpeg'
    | 'image/webp';
  if (!ALLOWED_IMAGE_MIMES.has(mime)) return null;
  const data = match[2].replace(/\s+/g, '');
  if (!data || data.length > 3_800_000) return null;
  return {
    label,
    mime_type: mime,
    data,
    dataUrl: `data:${mime};base64,${data}`,
  };
}

const INSIGHT_EVALUATOR_SCHEMA = {
  type: 'object',
  properties: {
    detectedScope: {
      type: 'string',
      enum: ['account-dashboard', 'single-post'],
    },
    scopeLabel: { type: 'string' },
    overallScore: { type: 'integer' },
    verdict: {
      type: 'string',
      enum: ['SEHAT', 'PERLU_REVISI', 'KRITIS'],
    },
    headlineDiagnosis: { type: 'string' },
    executiveSummary: { type: 'string' },
    extractedMetrics: {
      type: 'object',
      properties: {
        platform: { type: 'string' },
        periodLabel: { type: 'string' },
        views: { type: 'number' },
        viewsDeltaPct: { type: 'string' },
        reach: { type: 'number' },
        followersCount: { type: 'number' },
        newFollows: { type: 'number' },
        followerSharePct: { type: 'number' },
        nonFollowerSharePct: { type: 'number' },
        holdRate3sPct: { type: 'number' },
        avgWatchPct: { type: 'number' },
        likes: { type: 'number' },
        comments: { type: 'number' },
        commentRatePct: { type: 'number' },
        dmShares: { type: 'number' },
        saves: { type: 'number' },
        savesExceedLikes: { type: 'boolean' },
        profileVisits: { type: 'number' },
        topFormatSummary: { type: 'string' },
        postingFrequencySummary: { type: 'string' },
      },
      required: ['platform', 'periodLabel'],
    },
    checklist: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          label: { type: 'string' },
          category: {
            type: 'string',
            enum: ['Akun', 'Hook', 'Retensi', 'Non-Pengikut', 'Otoritas', 'Konversi'],
          },
          observedValue: { type: 'string' },
          targetBenchmark: { type: 'string' },
          score: { type: 'integer' },
          verdict: {
            type: 'string',
            enum: ['SEHAT', 'PERLU_REVISI', 'KRITIS'],
          },
          diagnosis: { type: 'string' },
          recommendation: { type: 'string' },
        },
        required: [
          'id',
          'label',
          'category',
          'observedValue',
          'targetBenchmark',
          'score',
          'verdict',
          'diagnosis',
          'recommendation',
        ],
      },
    },
    topWinningPosts: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          format: { type: 'string' },
          viewsLabel: { type: 'string' },
          reason: { type: 'string' },
        },
        required: ['title', 'format', 'viewsLabel', 'reason'],
      },
    },
    bottomLosingPosts: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          format: { type: 'string' },
          viewsLabel: { type: 'string' },
          reason: { type: 'string' },
        },
        required: ['title', 'format', 'viewsLabel', 'reason'],
      },
    },
    weeklyDecision: {
      type: 'object',
      properties: {
        duplicateContent: { type: 'string' },
        stopHabit: { type: 'string' },
        fixOneMetricLabel: { type: 'string' },
        fixOneMetricAction: { type: 'string' },
        recommendedCta: { type: 'string' },
        postingPatternVerdict: { type: 'string' },
        recommendedSchedule: {
          type: 'array',
          items: { type: 'string' },
        },
      },
      required: [
        'duplicateContent',
        'stopHabit',
        'fixOneMetricLabel',
        'fixOneMetricAction',
        'recommendedCta',
        'postingPatternVerdict',
        'recommendedSchedule',
      ],
    },
    weeklyReportTemplateText: { type: 'string' },
    strengths: {
      type: 'array',
      items: { type: 'string' },
    },
    priorityFixes: {
      type: 'array',
      items: { type: 'string' },
    },
    breakthroughIdeas: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          title: { type: 'string' },
          format: {
            type: 'string',
            enum: ['Instagram Reels', 'TikTok', 'Instagram Carousel', 'Threads'],
          },
          targetTool: {
            type: 'string',
            enum: ['KinetikFlow', 'obeeMotion', 'CutFlow', 'Visual Studio'],
          },
          bottleneckSolved: { type: 'string' },
          hook3Sec: { type: 'string' },
          scriptBody: { type: 'string' },
          ctaKeyword: { type: 'string' },
          ctaLine: { type: 'string' },
          tiktokCaption: { type: 'string' },
          estimatedDurationSec: { type: 'integer' },
        },
        required: [
          'id',
          'title',
          'format',
          'targetTool',
          'bottleneckSolved',
          'hook3Sec',
          'scriptBody',
          'ctaKeyword',
          'ctaLine',
          'tiktokCaption',
          'estimatedDurationSec',
        ],
      },
    },
  },
  required: [
    'detectedScope',
    'scopeLabel',
    'overallScore',
    'verdict',
    'headlineDiagnosis',
    'executiveSummary',
    'extractedMetrics',
    'checklist',
    'topWinningPosts',
    'bottomLosingPosts',
    'weeklyDecision',
    'weeklyReportTemplateText',
    'strengths',
    'priorityFixes',
    'breakthroughIdeas',
  ],
};

function clampScore(value: unknown, fallback = 60): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(100, Math.round(num)));
}

function optionalNumber(value: unknown): number | undefined {
  if (value === null || value === undefined || value === '') return undefined;
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return undefined;
  return Math.round(num * 100) / 100;
}

function normalizeVerdict(raw: unknown, score: number): InsightChecklistVerdict {
  if (raw === 'SEHAT' || raw === 'PERLU_REVISI' || raw === 'KRITIS') return raw;
  if (score >= 75) return 'SEHAT';
  if (score >= 50) return 'PERLU_REVISI';
  return 'KRITIS';
}

const VALID_CATEGORIES = new Set<InsightChecklistCategory>([
  'Akun',
  'Hook',
  'Retensi',
  'Non-Pengikut',
  'Otoritas',
  'Konversi',
]);

const VALID_FORMATS = new Set<InsightBreakthroughIdea['format']>([
  'Instagram Reels',
  'TikTok',
  'Instagram Carousel',
  'Threads',
]);

const VALID_TOOLS = new Set<InsightBreakthroughIdea['targetTool']>([
  'KinetikFlow',
  'obeeMotion',
  'CutFlow',
  'Visual Studio',
]);

function extractJsonObjectFromText(rawText: string): Record<string, unknown> {
  const cleaned = stripReasoningThinkTags(rawText)
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned) as Record<string, unknown>;
  } catch {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1)) as Record<string, unknown>;
    }
    throw new Error('Respons model bukan JSON yang valid.');
  }
}

async function runWithGemini(params: {
  systemInstruction: string;
  promptText: string;
  images: ParsedImageBlock[];
}): Promise<{ parsed: Record<string, unknown>; label: string }> {
  const inputBlocks: Array<
    | { type: 'image'; mime_type: 'image/png' | 'image/jpeg' | 'image/webp'; data: string }
    | { type: 'text'; text: string }
  > = [];

  for (const img of params.images) {
    inputBlocks.push({ type: 'text', text: `[UPLOADED INSIGHT SCREENSHOT: ${img.label}]` });
    inputBlocks.push({
      type: 'image',
      mime_type: img.mime_type,
      data: img.data,
    });
  }
  inputBlocks.push({ type: 'text', text: params.promptText });

  const ai = getAiClient();
  const interaction = await ai.interactions.create({
    model: INSIGHT_EVALUATOR_GEMINI_MODEL,
    input: inputBlocks,
    system_instruction: params.systemInstruction,
    generation_config: {
      thinking_level: 'low',
    },
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: INSIGHT_EVALUATOR_SCHEMA,
    },
    store: false,
  });

  const rawText = interaction.output_text?.trim();
  if (!rawText) {
    throw new Error('Gemini tidak mengembalikan hasil evaluasi insight. Silakan coba lagi.');
  }
  return {
    parsed: extractJsonObjectFromText(rawText),
    label: 'Gemini AI (Helium Vision)',
  };
}

function buildCompactJsonContractHint(): string {
  return [
    'STRICT JSON OUTPUT ONLY (no markdown fences, no commentary outside JSON):',
    JSON.stringify({
      detectedScope: 'account-dashboard|single-post',
      scopeLabel: 'string',
      overallScore: 72,
      verdict: 'SEHAT|PERLU_REVISI|KRITIS',
      headlineDiagnosis: 'string',
      executiveSummary: 'string',
      extractedMetrics: {
        platform: 'Instagram',
        periodLabel: '7/30 Hari',
        views: 799,
        viewsDeltaPct: '+70%',
        reach: 450,
        followersCount: 103,
        newFollows: 16,
        followerSharePct: 88,
        nonFollowerSharePct: 12,
        holdRate3sPct: 52,
        avgWatchPct: 48,
        likes: 45,
        comments: 3,
        commentRatePct: 0.38,
        dmShares: 12,
        saves: 54,
        savesExceedLikes: true,
        profileVisits: 60,
        topFormatSummary: 'string',
        postingFrequencySummary: 'string',
      },
      checklist: [
        {
          id: 'chk_1',
          label: 'string',
          category: 'Akun|Hook|Retensi|Non-Pengikut|Otoritas|Konversi',
          observedValue: 'string',
          targetBenchmark: 'string',
          score: 65,
          verdict: 'SEHAT|PERLU_REVISI|KRITIS',
          diagnosis: 'string',
          recommendation: 'string',
        },
      ],
      topWinningPosts: [{ title: 'string', format: 'Reels', viewsLabel: '620 views', reason: 'string' }],
      bottomLosingPosts: [{ title: 'string', format: 'Carousel', viewsLabel: '88 views', reason: 'string' }],
      weeklyDecision: {
        duplicateContent: 'string',
        stopHabit: 'string',
        fixOneMetricLabel: 'string',
        fixOneMetricAction: 'string',
        recommendedCta: 'string',
        postingPatternVerdict: 'string',
        recommendedSchedule: ['Selasa 19.00 WIB', 'Kamis 19.00 WIB', 'Sabtu 10.00 WIB'],
      },
      weeklyReportTemplateText: 'string',
      strengths: ['string'],
      priorityFixes: ['string'],
      breakthroughIdeas: [
        {
          id: 'idea_1',
          title: 'string',
          format: 'Instagram Reels|TikTok|Instagram Carousel|Threads',
          targetTool: 'KinetikFlow|obeeMotion|CutFlow|Visual Studio',
          bottleneckSolved: 'string',
          hook3Sec: 'string',
          scriptBody: 'string',
          ctaKeyword: 'AUDIT',
          ctaLine: 'string',
          tiktokCaption: 'string',
          estimatedDurationSec: 30,
        },
      ],
    }),
  ].join('\n');
}

async function runWithMetaAi(params: {
  systemInstruction: string;
  promptText: string;
  images: ParsedImageBlock[];
}): Promise<{ parsed: Record<string, unknown>; label: string }> {
  const groqKey = (process.env.GROQ_API_KEY ?? '').trim();
  const openRouterKey = (process.env.OPENROUTER_API_KEY ?? '').trim();

  if (!groqKey && !openRouterKey) {
    throw new Error(
      'Meta AI belum aktif di server. Tambahkan GROQ_API_KEY (gratis di console.groq.com) atau OPENROUTER_API_KEY pada environment variable.'
    );
  }

  const useGroq = Boolean(groqKey);

  const userContent: Array<
    { type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string } }
  > = [
    {
      type: 'text',
      text: `${params.promptText}\n\n${buildCompactJsonContractHint()}`,
    },
  ];
  for (const img of params.images) {
    userContent.push({ type: 'text', text: `[SCREENSHOT: ${img.label}]` });
    userContent.push({ type: 'image_url', image_url: { url: img.dataUrl } });
  }

  if (useGroq) {
    const groqResult = await callGroqVisionWithAutoFallback({
      apiKey: groqKey,
      messages: [
        { role: 'system', content: params.systemInstruction },
        { role: 'user', content: userContent },
      ],
      temperature: 0.2,
      maxCompletionTokens: 4096,
      jsonObjectMode: true,
      timeoutMs: 40_000,
      preferredModel: (process.env.META_AI_QC_MODEL ?? '').trim() || undefined,
    });
    return {
      parsed: extractJsonObjectFromText(groqResult.content),
      label: groqResult.label,
    };
  }

  const url = 'https://openrouter.ai/api/v1/chat/completions';
  const model = (process.env.META_AI_QC_MODEL ?? '').trim() || 'meta-llama/llama-4-scout:free';
  const label = 'Meta AI (OpenRouter)';

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${openRouterKey}`,
    'HTTP-Referer': (process.env.APP_URL ?? 'https://obeemarketeamai.vercel.app').trim(),
    'X-Title': 'MARKETEAM Insight Evaluator',
  };

  const response = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model,
      temperature: 0.2,
      max_tokens: 4096,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: params.systemInstruction },
        { role: 'user', content: userContent },
      ],
    }),
  });

  if (!response.ok) {
    const errText = (await response.text()).slice(0, 260);
    throw new Error(`Meta AI gagal memproses (${response.status}): ${errText}`);
  }

  const json = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = json.choices?.[0]?.message?.content?.trim();
  if (!content) {
    throw new Error('Meta AI mengembalikan respons kosong. Silakan coba lagi.');
  }
  return {
    parsed: extractJsonObjectFromText(content),
    label,
  };
}

async function runWithClaudeAi(params: {
  systemInstruction: string;
  promptText: string;
  images: ParsedImageBlock[];
}): Promise<{ parsed: Record<string, unknown>; label: string }> {
  const anthropicKey = (process.env.ANTHROPIC_API_KEY ?? '').trim();
  const openRouterKey = (process.env.OPENROUTER_API_KEY ?? '').trim();

  if (!anthropicKey && !openRouterKey) {
    throw new Error(
      'Claude AI belum aktif di server. Tambahkan ANTHROPIC_API_KEY atau OPENROUTER_API_KEY pada environment variable.'
    );
  }

  if (anthropicKey) {
    const model = (process.env.CLAUDE_INSIGHT_MODEL ?? '').trim() || 'claude-sonnet-4-20250514';
    const contentBlocks: Array<
      | { type: 'text'; text: string }
      | {
          type: 'image';
          source: { type: 'base64'; media_type: 'image/png' | 'image/jpeg' | 'image/webp'; data: string };
        }
    > = [];

    for (const img of params.images) {
      contentBlocks.push({ type: 'text', text: `[SCREENSHOT: ${img.label}]` });
      contentBlocks.push({
        type: 'image',
        source: {
          type: 'base64',
          media_type: img.mime_type,
          data: img.data,
        },
      });
    }
    contentBlocks.push({
      type: 'text',
      text: `${params.promptText}\n\n${buildCompactJsonContractHint()}`,
    });

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': anthropicKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model,
        max_tokens: 4096,
        temperature: 0.2,
        system: params.systemInstruction,
        messages: [{ role: 'user', content: contentBlocks }],
      }),
    });

    if (!response.ok) {
      const errText = (await response.text()).slice(0, 260);
      throw new Error(`Claude AI gagal memproses (${response.status}): ${errText}`);
    }

    const json = (await response.json()) as {
      content?: Array<{ type?: string; text?: string }>;
    };
    const textOut = (json.content ?? [])
      .filter((b) => b.type === 'text' && typeof b.text === 'string')
      .map((b) => b.text)
      .join('\n')
      .trim();

    if (!textOut) {
      throw new Error('Claude AI mengembalikan respons kosong. Silakan coba lagi.');
    }
    return {
      parsed: extractJsonObjectFromText(textOut),
      label: `Claude AI (${model})`,
    };
  }

  // Fallback via OpenRouter when ANTHROPIC_API_KEY is absent but OPENROUTER_API_KEY is present
  const model = (process.env.CLAUDE_INSIGHT_MODEL ?? '').trim() || 'anthropic/claude-sonnet-4';
  const userContent: Array<
    { type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string } }
  > = [
    {
      type: 'text',
      text: `${params.promptText}\n\n${buildCompactJsonContractHint()}`,
    },
  ];
  for (const img of params.images) {
    userContent.push({ type: 'text', text: `[SCREENSHOT: ${img.label}]` });
    userContent.push({ type: 'image_url', image_url: { url: img.dataUrl } });
  }

  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${openRouterKey}`,
      'HTTP-Referer': (process.env.APP_URL ?? 'https://obeemarketeamai.vercel.app').trim(),
      'X-Title': 'MARKETEAM Insight Evaluator',
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      max_tokens: 4096,
      messages: [
        { role: 'system', content: params.systemInstruction },
        { role: 'user', content: userContent },
      ],
    }),
  });

  if (!response.ok) {
    const errText = (await response.text()).slice(0, 260);
    throw new Error(`Claude AI via OpenRouter gagal (${response.status}): ${errText}`);
  }
  const json = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = json.choices?.[0]?.message?.content?.trim();
  if (!content) {
    throw new Error('Claude AI mengembalikan respons kosong.');
  }
  return {
    parsed: extractJsonObjectFromText(content),
    label: 'Claude AI (Sonnet · OpenRouter)',
  };
}

export async function runOrganicInsightEvaluator(params: {
  brand: BrandBrain;
  reviewer?: InsightEvaluatorProvider;
  insightImages?: Array<{ dataUrl: string; label?: string }>;
  spreadsheetSummary?: OrganicSpreadsheetSummary;
  manualMetrics?: Partial<OrganicMetricsInput>;
  scope?: InsightEvaluationScope;
  contextNote?: string;
  language: OutputLanguage;
}): Promise<OrganicInsightEvaluationResult> {
  const reviewer: InsightEvaluatorProvider =
    params.reviewer === 'meta-ai' || params.reviewer === 'claude' ? params.reviewer : 'gemini';

  const scope: InsightEvaluationScope =
    params.scope === 'account-dashboard' || params.scope === 'single-post'
      ? params.scope
      : 'auto';

  const parsedImages = (params.insightImages ?? [])
    .slice(0, 4)
    .map((img, idx) =>
      parseDataUrlImage(
        img.dataUrl,
        img.label?.trim().slice(0, 80) || `Screenshot Insight ${idx + 1}`
      )
    )
    .filter((item): item is ParsedImageBlock => Boolean(item));

  const sheet = params.spreadsheetSummary;
  const hasSpreadsheet = Boolean(sheet && sheet.totalPosts > 0);
  const hasManualMetrics = Boolean(
    params.manualMetrics &&
      (Number(params.manualMetrics.views) > 0 ||
        Number(params.manualMetrics.holdRate3s) > 0 ||
        Number(params.manualMetrics.nonFollowerPct) > 0 ||
        (params.manualMetrics.contentTitle && params.manualMetrics.contentTitle.trim().length > 0))
  );
  const cleanNote = (params.contextNote ?? '').trim().slice(0, 700);

  if (parsedImages.length === 0 && !hasSpreadsheet && !hasManualMetrics && cleanNote.length < 15) {
    throw new Error(
      'Unggah minimal 1 screenshot Insights, file CSV/Excel dari Meta Business Suite, atau isi data metrik organik untuk dievaluasi.'
    );
  }

  const avoidWords = (params.brand.toneOfVoice?.avoidWords ?? []).filter(Boolean);
  const doUseWords = (params.brand.toneOfVoice?.doUse ?? []).filter(Boolean);

  const systemInstruction = [
    'You are MARKETEAM Insight Evaluator — a ruthless, practical Organic Social Growth & Content QC Auditor for Instagram, TikTok, and Threads.',
    'Follow the complete 4-Part Weekly Insight Checklist (A-D) rigorously across uploaded screenshots AND/OR Meta Business Suite CSV/Excel spreadsheet summaries:',
    '',
    formatBrandBrainContext(params.brand),
    '',
    '=== STRICT ANTI-HALLUCINATION RULES ===',
    '1. Read EVERY visible number accurately from screenshots and/or the parsed CSV/Excel spreadsheet summary.',
    '2. NEVER fabricate metrics or post titles that do not exist in the input. If a metric is absent, leave the numeric field omitted and write "Belum tampak di data — cek di Insights" in `observedValue`.',
    '3. Respect Brand Brain guardrails in all 3 `breakthroughIdeas`:',
    avoidWords.length > 0
      ? `   - STRICTLY FORBIDDEN PHRASES (NEVER USE): ${avoidWords.join(', ')}`
      : '   - Avoid empty clickbait or generic fluff.',
    doUseWords.length > 0
      ? `   - PREFERRED BRAND VOCABULARY / TONE: ${doUseWords.join(', ')}`
      : '',
    '',
    '=== MANDATORY 4-PART CHECKLIST RUBRIC (A–D) — ADAPTIVE FOR ANY BRAND BRAIN ===',
    'Tailor ALL diagnoses, CTAs, and 3 content scripts strictly to the ACTIVE BRAND BRAIN above (whether Physical Product/UMKM, Education/Academy, Career/Work, B2B/Services, Personal Brand, or Community).',
    'PART A — ANGKA WAJIB CEK (reflect in `extractedMetrics` & 6-7 items in `checklist`):',
    '1. [Akun] Tayangan & Tren Pertumbuhan — Target sehat: naik >=20% tiap minggu dibanding periode sebelumnya.',
    '2. [Non-Pengikut] Jangkauan/Pemirsa vs Tayangan & Rasio Non-Pengikut — Jika Jangkauan jauh lebih kecil dari Tayangan atau Non-Pengikut <30%, konten belum menyebar ke audiens baru (echo chamber).',
    '3. [Akun] Pertumbuhan Pengikut Baru — Sesuaikan benchmark dengan skala akun yang terbaca (akun rintisan <500 follower: +10 s/d +20/minggu = SEHAT; akun tumbuh 500–5.000 follower: +3–8%/minggu; akun besar >5.000 follower: +2–5%/minggu).',
    '4. [Konversi] Rasio Komen (`Komen / Tayangan x 100`) — Target: >=1% (100 tayangan = 1 komen). Jika Komen = 0 terus, beri verdict KRITIS (ALARM MERAH!) dan rekomendasikan CTA ringan yang cocok dengan karakter brand (mis. pilih 1/2, pendapat singkat, atau 1 kata kunci).',
    '5. [Otoritas] Sinyal Simpan vs Like & Share — Jika Simpan > Like, tandai sebagai sinyal kuat konten sangat berguna & wajib dibuat sekuelnya; cek juga DM Shares sebagai mesin sebar dingin.',
    '6. [Hook / Retensi] Daya Henti 3 Detik (target >=55%), Retensi Tonton (>=60%), dan Pola Posting (deteksi jika upload menumpuk 4-6x dalam 1 hari atau ada 3+ hari kosong yang membuat grafik datar).',
    '',
    'PART B — ANALISA 3 TERATAS & 3 TERBAWAH (`topWinningPosts`, `bottomLosingPosts`):',
    '- Identify top 2-3 winning posts & bottom 1-3 losing posts from CSV/Excel or screenshots. For EVERY winning post, explicitly answer: apakah judulnya mengangkat MASALAH nyata atau sekadar TEORI? Apakah thumbnail/cover terbaca dalam 1 detik? Format apa (Reels/Carousel)?',
    '- For losing posts, state the crisp root cause (e.g., judul serial abstrak tanpa masalah, upload terlalu rapat, CTA berat, atau pengumuman internal).',
    '- If only account summary screenshots are uploaded (without individual post rows), provide 1 concise placeholder guidance item explaining how to upload Meta CSV/Excel or post list screenshot next week.',
    '',
    'PART C — KEPUTUSAN MINGGU DEPAN (`weeklyDecision`):',
    '- `duplicateContent`: 1 konten menang tertinggi yang WAJIB dibuat sekuelnya (beri contoh judul sekuel konkret).',
    '- `stopHabit`: 1 kebiasaan/format yang HARUS DIHENTIKAN minggu depan.',
    '- `fixOneMetricLabel` & `fixOneMetricAction`: Pilih HANYA 1 angka paling lemah (mis. Komen 0 jadi minimal 5, atau Non-Pengikut 12% jadi 35%) + langkah konkret memperbaikinya.',
    '- `recommendedCta`: 1 CTA ringan yang mudah dijawab (contoh: "Tulis 1 atau 2 di komentar" atau 1 kata kunci spesifik brand).',
    '- `postingPatternVerdict`: Evaluasi konsistensi jadwal (ideal: 1 konten utama/hari atau 3-5x/minggu teratur + 2-3 Story, hindari 6x sehari atau 3 hari kosong).',
    '- `recommendedSchedule`: Array berisi 3 slot jadwal upload minggu depan (Hari + Jam WIB).',
    '',
    'PART D — RENCANA 3 KONTEN MINGGU DEPAN (`breakthroughIdeas`) & TEMPLATE LAPORAN MINGGUAN (`weeklyReportTemplateText`):',
    '- Generate EXACTLY 3 concrete, ready-to-produce content scripts (`breakthroughIdeas`) that execute the DUPLIKASI + PERBAIKI 1 ANGKA decisions above. Distribute `targetTool` across KinetikFlow, obeeMotion, CutFlow, or Visual Studio. Keep `scriptBody` crisp (~90-150 words, under 1,400 chars) with clear `ctaKeyword`, `ctaLine`, and `tiktokCaption`.',
    '- Fill `weeklyReportTemplateText` as a clean, copy-ready plain-text Weekly Insight Report summarizing: Tayangan minggu ini, Konten Menang + Kenapa Menang, Konten Kalah + Kenapa Kalah, Pola Posting, 1 Angka yang Diperbaiki + Cara Perbaikinya, Konten Duplikasi, dan 3 Rencana Konten + Jadwal Upload.',
    `Write EVERY output field strictly in ${languageLabel(params.language)}.`,
  ]
    .filter(Boolean)
    .join('\n');

  const promptLines: string[] = [
    `REQUESTED EVALUATION SCOPE: ${scope}`,
    `UPLOADED SCREENSHOTS COUNT: ${parsedImages.length}`,
  ];

  if (hasSpreadsheet && sheet) {
    promptLines.push(
      `PARSED META/ORGANIC SPREADSHEET (${sheet.fileName}):\n${JSON.stringify(sheet, null, 2)}`
    );
  }
  if (hasManualMetrics && params.manualMetrics) {
    promptLines.push(
      `MANUAL METRICS PROVIDED:\n${JSON.stringify(params.manualMetrics, null, 2)}`
    );
  }
  if (cleanNote) {
    promptLines.push(`USER FIELD NOTES / CONTEXT:\n${cleanNote}`);
  }

  promptLines.push(
    'Analyze all provided screenshots and/or spreadsheet rows thoroughly using Parts A, B, C, and D of the checklist. Return the complete OrganicInsightEvaluationResult JSON now.'
  );

  const promptText = promptLines.join('\n\n');

  let providerOutcome: { parsed: Record<string, unknown>; label: string };
  if (reviewer === 'meta-ai') {
    providerOutcome = await runWithMetaAi({
      systemInstruction,
      promptText,
      images: parsedImages,
    });
  } else if (reviewer === 'claude') {
    providerOutcome = await runWithClaudeAi({
      systemInstruction,
      promptText,
      images: parsedImages,
    });
  } else {
    providerOutcome = await runWithGemini({
      systemInstruction,
      promptText,
      images: parsedImages,
    });
  }

  const parsed = providerOutcome.parsed;
  const overallScore = clampScore(parsed.overallScore, 62);
  const verdict = normalizeVerdict(parsed.verdict, overallScore);
  const detectedScope: InsightEvaluationScope =
    parsed.detectedScope === 'account-dashboard' || parsed.detectedScope === 'single-post'
      ? parsed.detectedScope
      : scope === 'auto'
        ? 'account-dashboard'
        : scope;

  const rawExtracted = (parsed.extractedMetrics ?? {}) as Record<string, unknown>;
  const viewsNum = optionalNumber(rawExtracted.views ?? sheet?.totalViews ?? params.manualMetrics?.views);
  const likesNum = optionalNumber(rawExtracted.likes ?? sheet?.totalLikes);
  const commentsNum = optionalNumber(rawExtracted.comments ?? sheet?.totalComments);
  const savesNum = optionalNumber(rawExtracted.saves ?? sheet?.totalSaves ?? params.manualMetrics?.saves);
  const computedCommentRate =
    optionalNumber(rawExtracted.commentRatePct) ??
    (sheet ? sheet.commentRatePct : undefined) ??
    (viewsNum && viewsNum > 0 && commentsNum !== undefined
      ? Math.round((commentsNum / viewsNum) * 10000) / 100
      : undefined);

  const extractedMetrics: InsightExtractedMetrics = {
    platform:
      typeof rawExtracted.platform === 'string' && rawExtracted.platform.trim()
        ? rawExtracted.platform.trim().slice(0, 60)
        : sheet?.platformDetected || params.manualMetrics?.platform || 'Instagram',
    periodLabel:
      typeof rawExtracted.periodLabel === 'string' && rawExtracted.periodLabel.trim()
        ? rawExtracted.periodLabel.trim().slice(0, 60)
        : sheet?.dateRangeLabel || '7–30 Hari Terakhir',
    views: viewsNum,
    viewsDeltaPct:
      typeof rawExtracted.viewsDeltaPct === 'string' && rawExtracted.viewsDeltaPct.trim()
        ? rawExtracted.viewsDeltaPct.trim().slice(0, 40)
        : undefined,
    reach: optionalNumber(rawExtracted.reach ?? (sheet && sheet.totalReach > 0 ? sheet.totalReach : undefined)),
    followersCount: optionalNumber(rawExtracted.followersCount),
    newFollows: optionalNumber(
      rawExtracted.newFollows ?? (sheet && sheet.totalFollows > 0 ? sheet.totalFollows : undefined) ?? params.manualMetrics?.newFollows
    ),
    followerSharePct: optionalNumber(rawExtracted.followerSharePct),
    nonFollowerSharePct: optionalNumber(
      rawExtracted.nonFollowerSharePct ?? params.manualMetrics?.nonFollowerPct
    ),
    holdRate3sPct: optionalNumber(rawExtracted.holdRate3sPct ?? params.manualMetrics?.holdRate3s),
    avgWatchPct: optionalNumber(rawExtracted.avgWatchPct ?? params.manualMetrics?.avgWatchPct),
    likes: likesNum,
    comments: commentsNum,
    commentRatePct: computedCommentRate,
    dmShares: optionalNumber(rawExtracted.dmShares ?? sheet?.totalShares ?? params.manualMetrics?.dmShares),
    saves: savesNum,
    savesExceedLikes:
      typeof rawExtracted.savesExceedLikes === 'boolean'
        ? rawExtracted.savesExceedLikes
        : sheet
          ? sheet.savesExceedLikes
          : savesNum !== undefined && likesNum !== undefined
            ? savesNum > likesNum && savesNum > 0
            : undefined,
    profileVisits: optionalNumber(rawExtracted.profileVisits ?? params.manualMetrics?.profileVisits),
    topFormatSummary:
      typeof rawExtracted.topFormatSummary === 'string' && rawExtracted.topFormatSummary.trim()
        ? rawExtracted.topFormatSummary.trim().slice(0, 180)
        : undefined,
    postingFrequencySummary:
      typeof rawExtracted.postingFrequencySummary === 'string' &&
      rawExtracted.postingFrequencySummary.trim()
        ? rawExtracted.postingFrequencySummary.trim().slice(0, 180)
        : sheet?.postingPatternSummary,
  };

  const rawChecklist = Array.isArray(parsed.checklist) ? parsed.checklist : [];
  const checklist: InsightChecklistItem[] = rawChecklist.slice(0, 8).map((entry, idx) => {
    const item = (entry ?? {}) as Record<string, unknown>;
    const score = clampScore(item.score, 60);
    const cat =
      typeof item.category === 'string' &&
      VALID_CATEGORIES.has(item.category as InsightChecklistCategory)
        ? (item.category as InsightChecklistCategory)
        : 'Akun';
    return {
      id:
        typeof item.id === 'string' && item.id.trim()
          ? item.id.trim().slice(0, 40)
          : `chk_${idx + 1}`,
      label:
        typeof item.label === 'string' && item.label.trim()
          ? item.label.trim().slice(0, 110)
          : `Pilar Evaluasi ${idx + 1}`,
      category: cat,
      observedValue:
        typeof item.observedValue === 'string' && item.observedValue.trim()
          ? item.observedValue.trim().slice(0, 120)
          : 'Belum tampak di data',
      targetBenchmark:
        typeof item.targetBenchmark === 'string' && item.targetBenchmark.trim()
          ? item.targetBenchmark.trim().slice(0, 120)
          : '-',
      score,
      verdict: normalizeVerdict(item.verdict, score),
      diagnosis: typeof item.diagnosis === 'string' ? item.diagnosis.trim().slice(0, 380) : '',
      recommendation:
        typeof item.recommendation === 'string' ? item.recommendation.trim().slice(0, 380) : '',
    };
  });

  const cleanList = (raw: unknown, maxItems = 5, maxLen = 240): string[] => {
    if (!Array.isArray(raw)) return [];
    return raw
      .map((s) => (typeof s === 'string' ? s.trim().slice(0, maxLen) : ''))
      .filter(Boolean)
      .slice(0, maxItems);
  };

  const normalizePostBreakdown = (raw: unknown): InsightPostBreakdownItem[] => {
    if (!Array.isArray(raw)) return [];
    return raw
      .slice(0, 3)
      .map((entry) => {
        const obj = (entry ?? {}) as Record<string, unknown>;
        return {
          title: typeof obj.title === 'string' ? obj.title.trim().slice(0, 130) : '',
          format: typeof obj.format === 'string' ? obj.format.trim().slice(0, 40) : 'Post',
          viewsLabel: typeof obj.viewsLabel === 'string' ? obj.viewsLabel.trim().slice(0, 40) : '-',
          reason: typeof obj.reason === 'string' ? obj.reason.trim().slice(0, 320) : '',
        };
      })
      .filter((item) => item.title.length > 0);
  };

  const rawDecision = (parsed.weeklyDecision ?? {}) as Record<string, unknown>;
  const weeklyDecision: InsightWeeklyDecision = {
    duplicateContent:
      typeof rawDecision.duplicateContent === 'string'
        ? rawDecision.duplicateContent.trim().slice(0, 320)
        : '',
    stopHabit:
      typeof rawDecision.stopHabit === 'string' ? rawDecision.stopHabit.trim().slice(0, 320) : '',
    fixOneMetricLabel:
      typeof rawDecision.fixOneMetricLabel === 'string'
        ? rawDecision.fixOneMetricLabel.trim().slice(0, 120)
        : '',
    fixOneMetricAction:
      typeof rawDecision.fixOneMetricAction === 'string'
        ? rawDecision.fixOneMetricAction.trim().slice(0, 320)
        : '',
    recommendedCta:
      typeof rawDecision.recommendedCta === 'string'
        ? rawDecision.recommendedCta.trim().slice(0, 220)
        : '',
    postingPatternVerdict:
      typeof rawDecision.postingPatternVerdict === 'string'
        ? rawDecision.postingPatternVerdict.trim().slice(0, 260)
        : sheet?.postingPatternSummary || '',
    recommendedSchedule: cleanList(rawDecision.recommendedSchedule, 4, 80),
  };

  const defaultTools: Array<InsightBreakthroughIdea['targetTool']> = [
    'KinetikFlow',
    'obeeMotion',
    'CutFlow',
  ];
  const rawIdeas = Array.isArray(parsed.breakthroughIdeas) ? parsed.breakthroughIdeas : [];
  const breakthroughIdeas: InsightBreakthroughIdea[] = rawIdeas.slice(0, 3).map((entry, idx) => {
    const idea = (entry ?? {}) as Record<string, unknown>;
    const format =
      typeof idea.format === 'string' &&
      VALID_FORMATS.has(idea.format as InsightBreakthroughIdea['format'])
        ? (idea.format as InsightBreakthroughIdea['format'])
        : 'Instagram Reels';
    const targetTool =
      typeof idea.targetTool === 'string' &&
      VALID_TOOLS.has(idea.targetTool as InsightBreakthroughIdea['targetTool'])
        ? (idea.targetTool as InsightBreakthroughIdea['targetTool'])
        : defaultTools[idx % defaultTools.length];
    const durRaw = Number(idea.estimatedDurationSec);
    const estimatedDurationSec =
      Number.isFinite(durRaw) && durRaw >= 15 && durRaw <= 90 ? Math.round(durRaw) : 30;
    return {
      id:
        typeof idea.id === 'string' && idea.id.trim()
          ? idea.id.trim().slice(0, 48)
          : `idea_${Date.now()}_${idx + 1}`,
      title:
        typeof idea.title === 'string' && idea.title.trim()
          ? idea.title.trim().slice(0, 140)
          : `Ide Perbaikan #${idx + 1}`,
      format,
      targetTool,
      bottleneckSolved:
        typeof idea.bottleneckSolved === 'string'
          ? idea.bottleneckSolved.trim().slice(0, 160)
          : 'Meningkatkan jangkauan Non-Pengikut & Komentar',
      hook3Sec: typeof idea.hook3Sec === 'string' ? idea.hook3Sec.trim().slice(0, 240) : '',
      scriptBody: typeof idea.scriptBody === 'string' ? idea.scriptBody.trim().slice(0, 1500) : '',
      ctaKeyword:
        typeof idea.ctaKeyword === 'string' && idea.ctaKeyword.trim()
          ? idea.ctaKeyword.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 24)
          : 'INFO',
      ctaLine: typeof idea.ctaLine === 'string' ? idea.ctaLine.trim().slice(0, 260) : '',
      tiktokCaption:
        typeof idea.tiktokCaption === 'string' ? idea.tiktokCaption.trim().slice(0, 500) : '',
      estimatedDurationSec,
    };
  });

  return {
    evaluatedAt: new Date().toISOString(),
    reviewerUsed: reviewer,
    reviewerLabel: providerOutcome.label,
    analyzedFileName: sheet?.fileName,
    scope: detectedScope,
    scopeLabel:
      typeof parsed.scopeLabel === 'string' && parsed.scopeLabel.trim()
        ? parsed.scopeLabel.trim().slice(0, 100)
        : hasSpreadsheet
          ? `Audit Laporan CSV/Excel (${sheet?.totalPosts} Konten)`
          : detectedScope === 'account-dashboard'
            ? 'Evaluasi Dasbor Akun'
            : 'Evaluasi Kinerja Postingan',
    analyzedImagesCount: parsedImages.length,
    overallScore,
    verdict,
    headlineDiagnosis:
      typeof parsed.headlineDiagnosis === 'string' && parsed.headlineDiagnosis.trim()
        ? parsed.headlineDiagnosis.trim().slice(0, 220)
        : 'Evaluasi kinerja konten selesai.',
    executiveSummary:
      typeof parsed.executiveSummary === 'string' && parsed.executiveSummary.trim()
        ? parsed.executiveSummary.trim().slice(0, 750)
        : '',
    extractedMetrics,
    checklist,
    topWinningPosts: normalizePostBreakdown(parsed.topWinningPosts),
    bottomLosingPosts: normalizePostBreakdown(parsed.bottomLosingPosts),
    weeklyDecision,
    weeklyReportTemplateText:
      typeof parsed.weeklyReportTemplateText === 'string'
        ? parsed.weeklyReportTemplateText.trim().slice(0, 2400)
        : undefined,
    strengths: cleanList(parsed.strengths, 5, 220),
    priorityFixes: cleanList(parsed.priorityFixes, 5, 240),
    breakthroughIdeas,
  };
}
