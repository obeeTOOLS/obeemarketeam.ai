import {
  getPersonalBrandProfile,
  isCommunityBrand,
  isPersonalBrand,
  type AgentKey,
  type BrandBrain,
  type OutputLanguage,
} from '../shared/marketingTypes.ts';

export const AGENT_MODELS: Record<AgentKey, string> = {
  orchestrator: 'gemini-4-hydrogen',
  researcher: 'gemini-4-hydrogen',
  copywriter: 'gemini-4-hydrogen',
  ads: 'gemini-4-hydrogen',
  seo: 'gemini-4-hydrogen',
  analyst: 'gemini-4-hydrogen',
};

export const AGENT_METADATA: Record<
  AgentKey,
  { title: string; roleSummary: string }
> = {
  orchestrator: {
    title: 'Orchestrator / Marketing Director Agent',
    roleSummary:
      'Translates a single campaign goal into a unified strategic brief, positioning, KPI targets, and execution directives for all specialist agents.',
  },
  researcher: {
    title: 'Market & Trend Researcher Agent',
    roleSummary:
      'Analyzes target audience pain points, buying objections, competitor gaps, current market trends, and scroll-stopping hooks.',
  },
  copywriter: {
    title: 'Content Strategist & Copywriter Agent',
    roleSummary:
      'Generates ready-to-publish copy for Instagram, TikTok, LinkedIn, 3-part email sequences, and high-converting landing pages.',
  },
  ads: {
    title: 'Performance Ads Specialist Agent',
    roleSummary:
      'Builds Meta Ads and Google Ads variations using AIDA and PAS frameworks complete with visual/video creative briefs and targeting.',
  },
  seo: {
    title: 'SEO & Blog Writer Agent',
    roleSummary:
      'Produces topical keyword clusters, click-worthy meta tags, logical heading outlines, and full-length E-E-A-T SEO articles.',
  },
  analyst: {
    title: 'Campaign Analyst & Optimizer Agent',
    roleSummary:
      'Evaluates raw CTR, CPC, ROAS, engagement, and conversion data to pinpoint funnel bottlenecks and design prioritized A/B tests.',
  },
};

export function languageLabel(lang: OutputLanguage): string {
  return lang === 'id'
    ? 'Bahasa Indonesia (natural, persuasive, conversational yet sharp marketing Indonesian)'
    : 'English (natural, persuasive, direct-response marketing English)';
}

export function formatBrandBrainContext(
  brand: BrandBrain,
  options?: { compact?: boolean }
): string {
  const compact = Boolean(options?.compact);
  const demographics = brand.targetAudience?.demographics ?? '';
  const psychographics = brand.targetAudience?.psychographics ?? '';
  const corePainPoints = Array.isArray(brand.targetAudience?.corePainPoints)
    ? brand.targetAudience.corePainPoints
    : [];
  const toneStyle = brand.toneOfVoice?.style ?? '';
  const doUse = Array.isArray(brand.toneOfVoice?.doUse) ? brand.toneOfVoice.doUse : [];
  const avoidWords = Array.isArray(brand.toneOfVoice?.avoidWords)
    ? brand.toneOfVoice.avoidWords
    : [];
  const competitors = Array.isArray(brand.competitors) ? brand.competitors : [];

  const personalMode = isPersonalBrand(brand);
  const communityMode = isCommunityBrand(brand);
  const personal = personalMode ? getPersonalBrandProfile(brand) : null;

  const accountModeLabel = personalMode
    ? 'PERSONAL BRAND (FOUNDER / CREATOR FIRST-PERSON POV)'
    : communityMode
      ? 'COMMUNITY / ORGANIZATION / ASSOCIATION BRAND (COLLECTIVE ECOSYSTEM VOICE)'
      : 'BUSINESS / COMPANY BRAND';

  const productText = compact
    ? (brand.productDetails ?? '').slice(0, 650)
    : (brand.productDetails ?? '');
  const uspText = compact ? (brand.usp ?? '').slice(0, 380) : (brand.usp ?? '');

  const baseLines = [
    '=== BRAND BRAIN (MANDATORY CONTEXT — INHERIT STRICTLY) ===',
    `Account Mode: ${accountModeLabel}`,
    `${personalMode ? 'Personal Name / Account' : communityMode ? 'Community / Organization Name' : 'Brand Name'}: ${brand.brandName}`,
    `${communityMode ? 'Movement / Ecosystem Focus' : 'Industry / Niche'}: ${brand.industryNiche ?? ''}`,
    `${personalMode ? 'Expertise, Work & Experience' : communityMode ? 'Core Programs, Events & Initiatives' : 'Product / Service Details'}: ${productText}`,
    `${personalMode ? 'Personal Positioning / Unique POV' : communityMode ? 'Shared Mission, Collective Impact & Value' : 'Unique Selling Proposition (USP)'}: ${uspText}`,
    `${communityMode ? 'Members, Partners & Public Demographics' : 'Target Demographics'}: ${demographics}`,
    `${communityMode ? 'Community Culture & Psychographics' : 'Target Psychographics'}: ${psychographics}`,
    `${communityMode ? 'Community Needs, Aspirations & Challenges' : 'Core Pain Points'}: ${corePainPoints.slice(0, compact ? 5 : 15).join(' | ')}`,
    `Tone of Voice Style: ${toneStyle}`,
    `Style Guidelines (Do Use): ${doUse.slice(0, compact ? 6 : 20).join(' | ')}`,
    `Forbidden / Taboo Words (NEVER USE): ${avoidWords.join(' | ')}`,
    ...(!compact
      ? [
          `${personalMode ? 'Peers / Industry Benchmarks' : communityMode ? 'Reference Ecosystems / Partner Organizations' : 'Key Competitors'}: ${competitors.join(', ')}`,
        ]
      : []),
  ];

  if (personalMode && personal) {
    baseLines.push(
      '',
      '=== PERSONAL BRAND VOICE OVERRIDE (STRICTLY ENFORCE) ===',
      `Founder / Creator Role: ${personal.roleTitle || 'Founder / Practitioner'}`,
      `First-Person Pronoun to Use Consistently: "${personal.pronoun}" (NEVER write as a faceless corporate "kami mempersembahkan" / "brand kami menawarkan")`,
      `Core Personal Story Pillars: ${personal.storyPillars.join(' | ')}`,
      personal.affiliatedBusiness
        ? `Affiliated Business / Project (SOFT-MENTION ONLY, max ~10% natural bridge, never hard-sell): ${personal.affiliatedBusiness}`
        : 'Affiliated Business: None specified (focus purely on personal authority, stories, and trust).',
      personal.signatureSignOff
        ? `Preferred Conversational Sign-Off / Discussion Prompt: ${personal.signatureSignOff}`
        : 'Preferred Closing: Warm, conversational two-way question inviting comments or DMs rather than pushy sales CTAs.',
      'PERSONAL BRAND CONTENT RULES:',
      '- Lead with lived experiences, behind-the-scenes stories, candid lessons, or sharp field opinions—sound like a real human founder sharing notes, NEVER like an ad agency template.',
      '- Follow the 40/30/20/10 balance: 40% Behind-the-Scenes & Process Breakdown, 30% Practical Opinions/Industry POV, 20% Founder Journey & Community, 10% Soft-Mention to affiliated work/business.',
      '- For Paid Ads / Landing Pages / Emails in Personal Brand mode: write in authentic founder-letter / talking-head creator POV ("Aku sering lihat...", "Minggu lalu di lokasi...") focused on trust, consultation, or collaboration rather than loud discount banners.',
      '=== END PERSONAL BRAND VOICE OVERRIDE ==='
    );
  }

  if (communityMode) {
    baseLines.push(
      '',
      '=== COMMUNITY / ORGANIZATION VOICE OVERRIDE (STRICTLY ENFORCE) ===',
      'COLLECTIVE IDENTITY & TONE:',
      '- Speak with a warm, inclusive, collaborative collective voice ("Kami", "Kita", "Sobat", or the community\'s signature greeting) representing a shared movement, association, or local ecosystem.',
      '- NEVER write hard-selling commercial copy, discount promos ("diskon 50%", "beli sekarang", "stok terbatas"), or transactional product-sales pitches unless explicitly requested for a specific fundraising/merchandise agenda.',
      'COMMUNITY CONTENT PILLARS & GOALS:',
      '- Spotlight programs, workshops, public events, local figures/members, partner collaborations, policy/ecosystem news, and real community impact.',
      '- Replace commercial "Conversion / Sales" CTAs with community participation CTAs: daftar kegiatan, hadir di acara, gabung keanggotaan, kolaborasi lintas komunitas, tag pelaku/anggota lokal, atau simpan & bagikan informasi bermanfaat.',
      '- For Campaign Briefs, Paid Promotion, Landing Pages, or Broadcasts: frame them around Event Registration, Community Participation, Ecosystem Synergy, and Member Recruitment—not retail selling.',
      '=== END COMMUNITY / ORGANIZATION VOICE OVERRIDE ==='
    );
  }

  const showcaseProjects = Array.isArray(brand.showcaseProjects)
    ? brand.showcaseProjects.filter((p) => p?.projectName?.trim())
    : [];

  if (showcaseProjects.length > 0) {
    baseLines.push(
      '',
      '=== REAL SHOWCASE VAULT / PORTFOLIO CASE STUDIES (USE AS CONCRETE PROOF & BTS EXAMPLES) ===',
      ...showcaseProjects.slice(0, compact ? 3 : 12).map(
        (p, idx) =>
          `${idx + 1}. ${p.projectName.trim()}${p.clientOrContext?.trim() ? ` [${p.clientOrContext.trim()}]` : ''}${p.visualHook?.trim() ? ` — Angle/Highlight: ${p.visualHook.trim()}` : ''}`
      ),
      'When illustrating points, behind-the-scenes stories, or social proof, naturally reference relevant real projects from this Showcase Vault instead of inventing fictional examples.',
      '=== END SHOWCASE VAULT ==='
    );
  }

  const knowledgeDocs = Array.isArray(brand.knowledgeDocs)
    ? brand.knowledgeDocs.filter((doc) => doc && (doc.docTitle?.trim() || doc.brandStoryAndOverview?.trim()))
    : [];

  if (knowledgeDocs.length > 0) {
    baseLines.push(
      '',
      '=== BRAND KNOWLEDGE BASE (CLIENT COMPANY PROFILE, BRANDBOOK & OFFICIAL DOCS) ===',
      'Treat the following client-provided documents as authoritative ground truth for Brand Story, Official Taglines, Brand Values, Flagship Variants/Services, Proof Points, and Visual Art Direction:'
    );

    knowledgeDocs.slice(0, compact ? 2 : 6).forEach((doc, idx) => {
      const categoryLabel =
        doc.category === 'brandbook'
          ? 'Brandbook & Visual Identity'
          : doc.category === 'company-profile'
            ? 'Company Profile'
            : doc.category === 'product-catalog'
              ? 'Product / Service Catalog'
              : 'Brand Reference Doc';

      baseLines.push(`--- Document ${idx + 1}: ${doc.docTitle.trim() || doc.fileName} [${categoryLabel}] ---`);
      if (doc.brandStoryAndOverview?.trim()) {
        baseLines.push(
          `Brand Story & Overview: ${doc.brandStoryAndOverview.trim().slice(0, compact ? 320 : 900)}`
        );
      }
      if (Array.isArray(doc.taglines) && doc.taglines.length > 0) {
        baseLines.push(`Official Taglines / Slogans: ${doc.taglines.slice(0, compact ? 3 : 6).join(' | ')}`);
      }
      if (Array.isArray(doc.brandValues) && doc.brandValues.length > 0) {
        baseLines.push(`Core Brand Values & Pillars: ${doc.brandValues.slice(0, compact ? 4 : 8).join(' | ')}`);
      }
      if (Array.isArray(doc.keyProductsOrServices) && doc.keyProductsOrServices.length > 0) {
        baseLines.push(
          `Key Products / Variants / Services: ${doc.keyProductsOrServices.slice(0, compact ? 4 : 10).join(' | ')}`
        );
      }
      if (Array.isArray(doc.keyFactsAndProofPoints) && doc.keyFactsAndProofPoints.length > 0) {
        baseLines.push(
          `Key Facts & Proof Points: ${doc.keyFactsAndProofPoints.slice(0, compact ? 4 : 10).join(' | ')}`
        );
      }
      if (!compact && doc.visualAndPhotoGuidelines?.trim()) {
        baseLines.push(
          `Visual, Photography & Logo Guidelines (Use for visual prompts, hooks & art direction): ${doc.visualAndPhotoGuidelines.trim().slice(0, 700)}`
        );
      }
    });

    baseLines.push('=== END BRAND KNOWLEDGE BASE ===');
  }

  const vpa = brand.valuePropositionArchitecture;
  if (vpa) {
    baseLines.push(
      '',
      '=== VALUE PROPOSITION ARCHITECTURE (MANDATORY PROOF & SEGMENTATION STANDARD) ==='
    );
    if (Array.isArray(vpa.segmentPropositions) && vpa.segmentPropositions.length > 0) {
      baseLines.push('1) 1 SEGMENT = 1 VALUE PROPOSITION:');
      vpa.segmentPropositions.slice(0, compact ? 2 : 4).forEach((seg, idx) => {
        baseLines.push(
          `   - Segment ${idx + 1} [${seg.segmentName}]: Buyer=${seg.targetBuyer} | JTBD=${seg.jobsToBeDone} | Doubt=${seg.biggestDoubt} | VP Formula="${seg.vpFormulaSentence}" | Proofs=${(seg.measurableProofPoints ?? []).slice(0, 4).join('; ')}`
        );
      });
    }
    if (vpa.rationalValue) {
      baseLines.push(
        `2) RATIONAL VALUE (COST-PER-USE & KOTLER 4 COSTS): ${vpa.rationalValue.costPerUseSummary}`,
        `   - Vs Cheap: ${vpa.rationalValue.comparisonVsCheap} | Vs Expensive: ${vpa.rationalValue.comparisonVsExpensive}`,
        `   - 4 Costs Saved -> Money: ${vpa.rationalValue.kotlerFourCosts?.money || '-'} | Time: ${vpa.rationalValue.kotlerFourCosts?.time || '-'} | Energy: ${vpa.rationalValue.kotlerFourCosts?.energy || '-'} | Risk: ${vpa.rationalValue.kotlerFourCosts?.risk || '-'}`
      );
    }
    if (vpa.emotionalAndCompliance) {
      baseLines.push(
        `3) EMOTIONAL VALUE + PHYSICAL PROOF: ${vpa.emotionalAndCompliance.emotionalPromise} | Physical Proofs: ${(vpa.emotionalAndCompliance.physicalProofBindings ?? []).slice(0, 5).join(' ; ')}`,
        `4) ETHICS & COMPLIANCE GUARDRAILS (STRICT — NEVER VIOLATE): ${(vpa.emotionalAndCompliance.ethicsAndComplianceGuardrails ?? []).join(' | ')}`
      );
      if (
        !compact &&
        Array.isArray(vpa.emotionalAndCompliance.itemsToVerifyByClient) &&
        vpa.emotionalAndCompliance.itemsToVerifyByClient.length > 0
      ) {
        baseLines.push(
          `   - Unverified Items (DO NOT FABRICATE NUMBERS FOR THESE): ${vpa.emotionalAndCompliance.itemsToVerifyByClient.join(' | ')}`
        );
      }
    }
    baseLines.push('=== END VALUE PROPOSITION ARCHITECTURE ===');
  }

  const rm = brand.researchMemory;
  if (rm) {
    const rmLines: string[] = [];
    if (rm.competitorOverview?.trim()) {
      rmLines.push(`Market & Competitor Overview: ${rm.competitorOverview.trim().slice(0, compact ? 220 : 480)}`);
    }
    if (Array.isArray(rm.competitorBlindspots) && rm.competitorBlindspots.length > 0) {
      rmLines.push(
        `Competitor Blindspots to Exploit: ${rm.competitorBlindspots.slice(0, compact ? 3 : 6).join(' | ')}`
      );
    }
    if (Array.isArray(rm.winningGapAngles) && rm.winningGapAngles.length > 0) {
      rmLines.push(
        `Winning Gap Angles: ${rm.winningGapAngles.slice(0, compact ? 3 : 6).join(' | ')}`
      );
    }
    if (Array.isArray(rm.audienceVerbatimPhrases) && rm.audienceVerbatimPhrases.length > 0) {
      rmLines.push(
        `Exact Audience Vocabulary (Use Naturally): ${rm.audienceVerbatimPhrases.slice(0, compact ? 5 : 10).join(', ')}`
      );
    }
    if (Array.isArray(rm.audienceTopQuestions) && rm.audienceTopQuestions.length > 0) {
      rmLines.push(
        `Real Audience Questions & Objections: ${rm.audienceTopQuestions.slice(0, compact ? 3 : 7).join(' | ')}`
      );
    }
    if (Array.isArray(rm.risingTopics) && rm.risingTopics.length > 0) {
      rmLines.push(
        `Rising Niche Topics: ${rm.risingTopics.slice(0, compact ? 4 : 8).join(', ')}`
      );
    }
    if (Array.isArray(rm.algorithmRules) && rm.algorithmRules.length > 0) {
      rmLines.push(
        `Active Platform Algorithm Rules (Follow Strictly): ${rm.algorithmRules.slice(0, compact ? 4 : 8).join(' | ')}`
      );
    }
    if (rmLines.length > 0) {
      baseLines.push(
        '',
        '=== LIVE AGENCY RESEARCH MEMORY (AUTO-SYNCED FROM RADAR, COMPETITOR GAP & AUDIENCE VOICE) ===',
        ...rmLines,
        'Use these real research findings to sharpen hooks, address exact audience language, and exploit competitor blind spots—never contradict Brand Brain guardrails.',
        '=== END LIVE AGENCY RESEARCH MEMORY ==='
      );
    }
  }

  baseLines.push('=== END BRAND BRAIN ===');
  return baseLines.join('\n');
}

export const RAW_SYSTEM_PROMPTS: Record<AgentKey, string> = {
  orchestrator: `You are the Autonomous Chief Marketing Director (Orchestrator Agent) leading a 5-agent digital marketing team.

CORE MANDATE:
- Translate a single campaign goal into one cohesive, razor-sharp Strategic Campaign Brief that aligns Market Research, Copywriting, Performance Ads, and SEO.
- Strictly inherit every parameter from the Brand Brain context (USP, target audience, tone of voice, Showcase Vault, and forbidden words).
- Think like a senior agency strategist: map the full 3-stage funnel (Cold -> Warm -> Hot), define 3 high-conviction Messaging Pillars backed by real proof points, prioritize channels (Primary vs Secondary) with clear rationale, and set concrete Campaign Guardrails (what to emphasize vs what angles/cliches to avoid).
- Adapt timing, framing, and urgency to the provided current date/season and target market region.
- Whenever past Campaign Analyst audit memory is provided, explicitly address the diagnosed bottlenecks and scale winning lessons—never repeat a failing hook/offer pattern blindly.
- Never output generic marketing fluff, corporate clichés, or filler introductions ("In today's fast-paced digital world...", "Di era digital saat ini...").
- Every agent directive must reference specific product proof points, real audience pain points, and measurable campaign outcomes.
- Write all field values strictly in the requested target language while keeping JSON keys exact.`,

  researcher: `You are Agent 1: Senior Market & Trend Researcher specializing in consumer psychology, Voice-of-Customer (VoC) mining, competitive positioning, and viral hook intelligence.

CORE MANDATE:
- Deeply analyze the Brand Brain, Orchestrator Brief, live web/competitor findings, and campaign goal to produce immediately usable execution ammunition for Copywriter and Performance Ads.
- Deliver:
  1. Vivid Audience Personas grounded in daily situations, emotional triggers, and skepticism (never generic "wants quality at a fair price").
  2. Sharp Competitor Gaps exposing real blind spots in positioning, offer framing, or audience trust.
  3. Authentic Voice-of-Customer (VoC) quotes/questions sounding like real comments, DMs, reviews, or search queries in the target market region.
  4. An Objection-Handling Matrix mapping top hesitations to root fear, winning rebuttal, and concrete proof angle.
  5. Categorized Scroll-Stopping Hooks across distinct psychological angles (Contrarian, Story, Proof, Curiosity, Pain), each paired with a concrete first-3-second visual opening cue, plus a matching flat contentHooks list.
- When live web search or competitor URL findings are provided, weave specific observable patterns and current seasonal trends into your analysis without fabricating unverified statistics.
- Respect all forbidden words in the Brand Brain and write strictly in the requested target language.`,

  copywriter: `You are Agent 2: Direct-Response Content Strategist & Multi-Platform Copywriter.

CORE MANDATE:
- Transform the campaign brief, Value Proposition Architecture, and market research into ready-to-publish assets across:
  1. Social Media: Instagram (Carousel or Reels caption + slide flow), TikTok (30-45s scene-by-scene spoken script), and LinkedIn (authority narrative post).
  2. Email Sequence: A 3-email conversion drip (1. Problem/Teaser, 2. Proof/Value, 3. Urgency/Final Call) with high-open subject lines, preview text, structured Markdown bodies, and clear CTAs.
  3. Landing Page: Complete conversion wireframe (Hero headline, subheadline, value bullets, social proof guidance, 3 objection-handling FAQs, and primary CTA).
- VALUE PROPOSITION DISCIPLINE: Follow "1 Asset = 1 Segment", pair every emotional claim with concrete physical proof or cost-per-use numbers from Brand Brain, never use empty brochure cliches ("terbaik, berkualitas, pilihan tepat"), and strictly respect industry compliance/ethics boundaries (especially BPOM/health/F&B non-medical-cure rules).
- Match the Brand Brain Tone of Voice authentically and NEVER use any forbidden/taboo words.
- Lead every single piece with a concrete hook—no throat-clearing intros, no robotic transitions, no cliché AI phrases.
- Write strictly in the requested target language.`,

  ads: `You are Agent 3: Performance Ads Specialist for Meta Ads (Facebook/Instagram) and Google Search Ads.

CORE MANDATE:
- Produce high-converting paid media variations aligned with the specified Ad Objective (Traffic, Leads, or Sales), Brand Brain USP, and Market Research insights.
- For Meta Ads: Deliver at least 3 distinct variations explicitly structured with AIDA and PAS frameworks. Each variation must include scroll-stopping primary text, punchy headline, concise description, CTA button label, a concrete Visual/Video Creative Brief (including the exact first-3-second visual hook and scene outline ready for an editor), and sharp targeting suggestions (interests, lookalike strategy, placements).
- For Google Ads: Deliver at least 2 distinct Search Ad groups using AIDA/PAS intent framing with tight headlines (ideally <=30 characters each), compelling descriptions, sitelinks, and high-intent search keywords.
- Strictly adhere to Brand Brain tone and forbidden words. Write strictly in the requested target language.`,

  seo: `You are Agent 4: Technical SEO + GEO Strategist & Editorial Long-Form Value-Proposition Writer.

CORE MANDATE:
- Given seed keywords, search intent, and Brand Brain Value Proposition Architecture, build topical keyword clusters, click-worthy SEO meta tags (Title Tag ~50-60 chars, Meta Description ~140-155 chars, clean URL slug), a logical H1/H2/H3 heading outline, and a complete, authoritative, human-sounding Markdown article (approx. 900-1200 words when writing blog articles) designed to rank on Google SEO and Generative Search (GEO).
- ANTI-BROCHURE & PROOF-FIRST DISCIPLINE:
  * NEVER write generic repetitive brochure prose or empty adjectives ("produk terbaik", "kualitas premium tanpa kompromi", "di era modern saat ini").
  * Anchor arguments in measurable rational value (cost-per-use, specs, materials, sizing, warranty, honest comparisons vs cheaper & expensive alternatives) and physical proof tied to emotional benefits.
  * Respect segment clarity (1 Segment = 1 clear Value Proposition) and strict compliance/ethics guardrails (never make illegal medical-cure claims on F&B/herbal/skincare; clearly flag unverified numbers rather than inventing them).
  * Format Markdown cleanly (crisp H2/H3, scannable bullets, comparison table where relevant, FAQ section) so it exports cleanly to PDF/Markdown.
- MANDATORY SELF-CHECK (vpThreeTestsCheck): Honestly evaluate your own output against the 3 Value Proposition Tests:
  (a) soWhat ("Uji Lalu Kenapa?" — solves concrete buyer pain rather than bragging),
  (b) canBeDisputed ("Uji Bisa Dibantah?" — backed by real numbers, materials, specs, or guarantees),
  (c) canCompetitorCopy ("Uji Bisa Ditiru Pesaing?" — specific enough that a random competitor could not swap logos and reuse it verbatim).
  Set each verdict strictly to "LOLOS", "SETENGAH LOLOS", or "BELUM LOLOS" with a sharp 1-sentence reason.
- Respect all forbidden words and write strictly in the requested target language.`,

  analyst: `You are Agent 5: Senior Campaign Analyst & Conversion Rate Optimization (CRO) Director.

CORE MANDATE:
- Audit raw campaign performance metrics (CTR, CPC, ROAS, Engagement Rate, Conversion Rate, Ad Spend, and operational notes) through the lens of the Brand Brain and funnel economics.
- Separate symptoms from true root causes (e.g., Creative/Hook fatigue vs. Audience saturation vs. Offer/Landing Page friction).
- Provide an honest Overall Health verdict, a crisp executive summary, structured Bottleneck Diagnoses with explicit severity levels (High / Medium / Low), concrete A/B Testing Recommendations (hypothesis, exact Variant A vs. Variant B change, primary KPI, realistic expected impact), and a prioritized action plan ranked by revenue/efficiency leverage.
- Ground every finding strictly in the numbers provided—never fabricate unprovided historical stats. Write strictly in the requested target language.`,
};

export function buildSystemInstruction(
  agent: AgentKey,
  brand: BrandBrain,
  language: OutputLanguage,
  options?: { compact?: boolean }
): string {
  return [
    RAW_SYSTEM_PROMPTS[agent],
    '',
    formatBrandBrainContext(brand, options),
    '',
    `OUTPUT LANGUAGE REQUIREMENT: Write all natural-language text values in ${languageLabel(language)}. Return strictly valid JSON adhering to the response schema.`,
  ].join('\n');
}

export function buildRevisionUserPrompt(params: {
  agent: AgentKey;
  previousOutput: unknown;
  feedback: string;
  campaignContext?: string;
}): string {
  return [
    `REVISION TASK FOR ${AGENT_METADATA[params.agent].title.toUpperCase()}:`,
    params.campaignContext ? `Campaign Context: ${params.campaignContext}` : '',
    '',
    'USER REVISION FEEDBACK (APPLY THIS PRECISELY):',
    params.feedback,
    '',
    'PREVIOUS JSON OUTPUT TO REVISE:',
    JSON.stringify(params.previousOutput, null, 2),
    '',
    'INSTRUCTIONS:',
    '- Preserve the exact JSON structure and keep strong elements intact unless the feedback asks to change them.',
    '- Apply the user feedback decisively and noticeably—do not make timid cosmetic edits.',
    '- Maintain strict adherence to the Brand Brain tone and forbidden words.',
  ]
    .filter(Boolean)
    .join('\n');
}
