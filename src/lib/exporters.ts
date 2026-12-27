import type {
  ArticleToReelsEpisode,
  ArticleToReelsMode,
  CampaignKit,
  ContentQueueItem,
  EmailSequenceItem,
  GoogleAdVariation,
  InsightBreakthroughIdea,
  LandingPageCopy,
  MetaAdVariation,
  OrganicRehookVariation,
  RepurposedAssetItem,
  SeoContentOutput,
  SocialPostItem,
  VoiceOfCustomerItem,
} from '../shared/marketingTypes';

function triggerDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function escapeCsvCell(value: string): string {
  const normalized = value.replace(/\r\n/g, '\n');
  if (/[",\n]/.test(normalized)) {
    return `"${normalized.replace(/"/g, '""')}"`;
  }
  return normalized;
}

export function exportQueueToCsv(items: ContentQueueItem[], filename = 'content-queue.csv'): void {
  const headers = [
    'ID',
    'Brand',
    'Title',
    'Agent',
    'Channel',
    'Content Type',
    'Status',
    'Scheduled For',
    'Image URL',
    'Revisions',
    'Updated At',
    'Body',
  ];

  const rows = items.map((item) =>
    [
      item.id,
      item.brandName,
      item.title,
      item.agentSource,
      item.channel,
      item.contentType,
      item.status,
      item.scheduledFor || '',
      item.imageUrl || '',
      String(item.revisionCount),
      item.updatedAt,
      item.body,
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  const csv = [headers.join(','), ...rows].join('\n');
  triggerDownload(filename, csv, 'text/csv;charset=utf-8;');
}

export function exportQueueToMarkdown(
  items: ContentQueueItem[],
  filename = 'content-queue.md'
): void {
  const sections = items.map((item, idx) => {
    const lines = [
      `## ${idx + 1}. ${item.title}`,
      `- **Brand:** ${item.brandName}`,
      `- **Channel:** ${item.channel} (${item.contentType})`,
      `- **Status:** ${item.status}${item.scheduledFor ? ` | Scheduled: ${item.scheduledFor}` : ''}`,
      `- **Source Agent:** ${item.agentSource} | Revisions: ${item.revisionCount}`,
    ];
    if (item.imageUrl) {
      lines.push(`- **Image URL:** ${item.imageUrl}`);
    }
    lines.push('', item.body, '', '---', '');
    return lines.join('\n');
  });

  const md = `# 24/7 Content Queue Export\n\nGenerated: ${new Date().toISOString()}\nTotal Items: ${items.length}\n\n---\n\n${sections.join('\n')}`;
  triggerDownload(filename, md, 'text/markdown;charset=utf-8;');
}

export function exportJsonFile(data: unknown, filename: string): void {
  triggerDownload(filename, JSON.stringify(data, null, 2), 'application/json;charset=utf-8;');
}

export function exportCampaignKitToMarkdown(kit: CampaignKit): void {
  const lines: string[] = [
    `# Campaign Kit: ${kit.orchestratorBrief?.campaignName ?? kit.goal}`,
    `- **Brand:** ${kit.brandName}`,
    `- **Goal:** ${kit.goal}`,
    `- **Ad Objective:** ${kit.adObjective} | **Language:** ${kit.language.toUpperCase()}`,
    `- **Created At:** ${kit.createdAt}`,
    '',
  ];

  if (kit.orchestratorBrief) {
    const b = kit.orchestratorBrief;
    lines.push(
      '## 1. Strategic Brief (Orchestrator)',
      `- **Positioning:** ${b.corePositioning}`,
      `- **Primary Angle:** ${b.primaryAngle}`,
      `- **Offer:** ${b.offerSummary}`,
      `- **Target KPIs:** ${b.targetKpis.join(' | ')}`
    );
    if (b.performanceInsightUsed?.trim()) {
      lines.push(`- **Performance Memory Applied:** ${b.performanceInsightUsed.trim()}`);
    }
    if (b.funnelMap && b.funnelMap.length > 0) {
      lines.push('', '### Funnel Strategy (Cold -> Warm -> Hot)');
      b.funnelMap.forEach((f) =>
        lines.push(`- **${f.stage}** (${f.contentFormat}): ${f.objective} — *${f.keyMessage}*`)
      );
    }
    if (b.messagingPillars && b.messagingPillars.length > 0) {
      lines.push('', '### Messaging Pillars');
      b.messagingPillars.forEach((p, i) =>
        lines.push(`${i + 1}. **${p.pillar}** — Proof: ${p.proofPoint} | CTA: ${p.ctaDirection}`)
      );
    }
    if (b.channelPriority && b.channelPriority.length > 0) {
      lines.push('', '### Channel Priority');
      b.channelPriority.forEach((c) => lines.push(`- **${c.channel} (${c.role}):** ${c.rationale}`));
    }
    if (b.campaignGuardrails) {
      lines.push(
        '',
        '### Campaign Guardrails',
        `- **Do Emphasize:** ${b.campaignGuardrails.doEmphasize.join(' | ')}`,
        `- **Avoid Angles:** ${b.campaignGuardrails.avoidAngles.join(' | ')}`
      );
    }
    lines.push('');
  }

  if (kit.marketResearch) {
    const r = kit.marketResearch;
    lines.push('## 2. Market & Trend Research');
    if (r.marketRegion || r.groundingSummary) {
      lines.push(
        `- **Region:** ${r.marketRegion || 'Global'}${r.groundingSummary ? ` | **Grounding:** ${r.groundingSummary}` : ''}`
      );
    }
    if (r.voiceOfCustomer && r.voiceOfCustomer.length > 0) {
      lines.push('', '### Voice of Customer (VoC)');
      r.voiceOfCustomer.forEach((v) =>
        lines.push(`- "${v.quoteOrQuestion}" *(${v.sourceContext} · ${v.underlyingEmotion})*`)
      );
    }
    if (r.objectionMatrix && r.objectionMatrix.length > 0) {
      lines.push('', '### Objection-Handling Matrix');
      r.objectionMatrix.forEach((o) =>
        lines.push(
          `- **Objection:** ${o.objection} | **Root Fear:** ${o.rootFear} | **Rebuttal:** ${o.winningRebuttal} | **Proof:** ${o.proofAngle}`
        )
      );
    }
    if (r.categorizedHooks && r.categorizedHooks.length > 0) {
      lines.push('', '### Categorized Hooks + 3s Visual Opening');
      r.categorizedHooks.forEach((h) =>
        lines.push(`- **[${h.category}]** ${h.hook} _(3s Visual: ${h.visualOpening3Sec})_`)
      );
    } else {
      lines.push('', '### Content Hooks');
      r.contentHooks.forEach((h) => lines.push(`- ${h}`));
    }
    lines.push('', '### Market Trends');
    r.marketTrends.forEach((t) => lines.push(`- ${t}`));
    if (r.sources && r.sources.length > 0) {
      lines.push('', '### Live Web Sources');
      r.sources.forEach((s) => lines.push(`- [${s.title}](${s.uri})`));
    }
    lines.push('');
  }

  if (kit.contentStrategy) {
    lines.push('## 3. Content Strategy & Copy');
    kit.contentStrategy.socialPosts.forEach((post) => {
      lines.push(
        `### ${post.platform} — ${post.format}`,
        `**Hook:** ${post.hook}`,
        '',
        post.body,
        '',
        `**CTA:** ${post.cta}`,
        `**Visual Direction:** ${post.visualDirection}`,
        `**Hashtags:** ${post.hashtags.join(' ')}`,
        ''
      );
    });
    kit.contentStrategy.emailSequence.forEach((email) => {
      lines.push(
        `### Email #${email.emailNumber} (${email.stage})`,
        `**Subject:** ${email.subjectLine}`,
        `**Preview:** ${email.previewText}`,
        '',
        email.bodyMarkdown,
        '',
        `**CTA:** ${email.ctaLabel}`,
        ''
      );
    });
  }

  if (kit.performanceAds) {
    lines.push('## 4. Performance Ads');
    kit.performanceAds.metaAds.forEach((ad) => {
      lines.push(
        `### Meta Ad: ${ad.variationName} (${ad.framework})`,
        `**Headline:** ${ad.headline}`,
        `**Primary Text:**\n${ad.primaryText}`,
        `**Creative Brief (3s Hook):** ${ad.creativeBrief.visualHookFirst3Sec}`,
        ''
      );
    });
    kit.performanceAds.googleAds.forEach((ad) => {
      lines.push(
        `### Google Ad: ${ad.variationName} (${ad.framework})`,
        `**Headlines:** ${ad.headlines.join(' | ')}`,
        `**Descriptions:** ${ad.descriptions.join(' | ')}`,
        `**Keywords:** ${ad.keywordTargets.join(', ')}`,
        ''
      );
    });
  }

  if (kit.seoContent) {
    lines.push(
      '## 5. SEO & Blog Article',
      `**Title Tag:** ${kit.seoContent.metaTags.titleTag}`,
      `**Meta Description:** ${kit.seoContent.metaTags.metaDescription}`,
      `**Slug:** /${kit.seoContent.metaTags.slug}`,
      '',
      kit.seoContent.fullArticleMarkdown
    );
  }

  const slug = (kit.orchestratorBrief?.campaignName || 'campaign-kit')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  triggerDownload(`${slug}.md`, lines.join('\n'), 'text/markdown;charset=utf-8;');
}

function defaultScheduleSlot(offsetHours: number): string {
  const date = new Date(Date.now() + offsetHours * 3600 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:00`;
}

export function buildQueueItemFromSocial(
  post: SocialPostItem,
  meta: { campaignId?: string; brandName: string; revisionCount?: number }
): ContentQueueItem {
  const combined = `${post.platform} ${post.format}`.toLowerCase();
  const isCarousel = combined.includes('carousel') || combined.includes('slide');
  const isVideo =
    !isCarousel &&
    (combined.includes('tiktok') ||
      combined.includes('reels') ||
      combined.includes('video') ||
      combined.includes('shorts'));

  return {
    id: `q_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    campaignId: meta.campaignId,
    brandName: meta.brandName,
    title: `${post.platform} — ${post.hook.slice(0, 64)}`,
    agentSource: 'copywriter',
    channel: post.platform,
    contentType: post.format,
    mediaType: isCarousel ? 'carousel' : isVideo ? 'video' : 'image',
    imageAspectRatio: isVideo ? '9:16' : '4:5',
    body: [
      `HOOK:\n${post.hook}`,
      `BODY:\n${post.body}`,
      `CTA:\n${post.cta}`,
      `VISUAL DIRECTION:\n${post.visualDirection}`,
      `HASHTAGS:\n${post.hashtags.join(' ')}`,
    ].join('\n\n'),
    metadataSummary: `${post.platform} · ${post.format}`,
    status: 'Draft',
    scheduledFor: defaultScheduleSlot(24),
    revisionCount: meta.revisionCount ?? 0,
    updatedAt: new Date().toISOString(),
  };
}

export function buildQueueItemFromVoiceOfCustomer(
  voc: VoiceOfCustomerItem,
  meta: { campaignId?: string; brandName: string; revisionCount?: number }
): ContentQueueItem {
  const cleanQuote = (voc.quoteOrQuestion || '')
    .replace(/^[“"'\s]+|[”"'\s]+$/g, '')
    .trim();
  const sourceContext = (voc.sourceContext || 'Voice of Customer').trim();
  const emotion = (voc.underlyingEmotion || '').trim();
  const nowIso = new Date().toISOString();
  const shortTitle = cleanQuote.length > 62 ? `${cleanQuote.slice(0, 62).trim()}…` : cleanQuote;

  const badgeLabel = sourceContext
    .replace(/[^\p{L}\p{N}\s/&+-]/gu, '')
    .trim()
    .slice(0, 28)
    .toUpperCase();

  return {
    id: `q_voc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    campaignId: meta.campaignId,
    brandName: meta.brandName,
    title: `VoC Hook — ${shortTitle || sourceContext}`,
    agentSource: 'researcher',
    channel: 'Instagram',
    contentType: 'Cover Hook / Carousel (VoC)',
    mediaType: 'image',
    imageAspectRatio: '4:5',
    body: [
      `HOOK (VOICE OF CUSTOMER):\n“${cleanQuote}”`,
      `SUMBER & KONTEKS AUDIENS:\n${sourceContext}${emotion ? ` · Emosi: ${emotion}` : ''}`,
      [
        'KERANGKA KONTEN & JAWABAN:',
        '- Slide 1 (Cover Hook): Tampilkan kutipan asli audiens di atas sebagai pertanyaan / bubble DM yang langsung terasa relate.',
        emotion
          ? `- Slide 2–4 (Bedah Masalah & Solusi): Validasi rasa "${emotion}", lalu berikan 2–3 langkah praktis penyelesaiannya.`
          : '- Slide 2–4 (Bedah Masalah & Solusi): Validasi masalah audiens, lalu berikan 2–3 langkah praktis penyelesaiannya.',
        '- Penutup (CTA): Ajak audiens berkomentar atau ketik kata kunci DM untuk akses solusi/panduan lengkap.',
      ].join('\n'),
      'VISUAL DIRECTION:\nGunakan kutipan VoC sebagai Headline Cover Poster / Slide 1 di Visual Studio dengan gaya bubble komentar atau quote card agar audiens langsung berhenti scroll.',
    ].join('\n\n'),
    metadataSummary: `Voice of Customer · ${sourceContext}${emotion ? ` · Emosi: ${emotion}` : ''}`,
    visualDraft: {
      mode: 'studio',
      theme: 'brand-guideline',
      layoutStyle: 'editorial-card',
      fontStyle: 'modern-sans',
      single: {
        aspectRatio: '4:5',
        badgeText: badgeLabel || 'VOICE OF CUSTOMER',
        headline: `“${cleanQuote}”`,
        subcopy: emotion ? `Emosi audiens: ${emotion}` : `Sumber: ${sourceContext}`,
        ctaText: 'Geser untuk solusinya →',
        reelsSafeZone: false,
        bgOverlayTone: 'dark-cinematic',
        bgOverlayOpacity: 55,
        bgTextTone: 'auto',
      },
      savedAt: nowIso,
    },
    status: 'Draft',
    scheduledFor: defaultScheduleSlot(24),
    revisionCount: meta.revisionCount ?? 0,
    updatedAt: nowIso,
  };
}

export function isSavedSeoQueueItem(item: ContentQueueItem): boolean {
  const channelLower = (item.channel || '').toLowerCase();
  const typeLower = (item.contentType || '').toLowerCase();
  const bodyLen = (item.body || '').trim().length;

  // Never treat Facebook Editorial summary posts as full SEO articles
  if (channelLower.includes('facebook') || typeLower.includes('editorial micro-post')) {
    return false;
  }

  if (item.agentSource === 'seo' && bodyLen >= 80) {
    return true;
  }

  if (
    (channelLower.includes('blog') ||
      channelLower.includes('seo') ||
      typeLower.includes('seo article') ||
      typeLower.includes('artikel')) &&
    bodyLen >= 160
  ) {
    return true;
  }

  return false;
}

export function parseSeoContentFromQueueItem(
  item: ContentQueueItem,
  matchedCampaignSeo?: SeoContentOutput | null
): SeoContentOutput {
  const rawBody = (item.body || '').replace(/\r\n/g, '\n').trim();
  const lines = rawBody.split('\n');

  let parsedTitle = '';
  let parsedMeta = '';
  let parsedSlug = '';
  let parsedSeed = '';
  let parsedIntent = '';
  let bodyStartIdx = 0;

  for (let i = 0; i < Math.min(lines.length, 8); i += 1) {
    const trimmed = lines[i].trim();
    if (!trimmed) {
      if (parsedTitle || parsedMeta || parsedSlug || parsedSeed) {
        bodyStartIdx = i + 1;
        break;
      }
      continue;
    }
    const titleMatch = trimmed.match(/^JUDUL\s*\/\s*TITLE:\s*(.+)$/i);
    if (titleMatch) {
      parsedTitle = titleMatch[1].trim();
      bodyStartIdx = i + 1;
      continue;
    }
    const metaMatch = trimmed.match(/^DESKRIPSI\s*\/\s*META:\s*(.+)$/i);
    if (metaMatch) {
      parsedMeta = metaMatch[1].trim();
      bodyStartIdx = i + 1;
      continue;
    }
    const slugMatch = trimmed.match(/^SLUG:\s*\/?(.+)$/i);
    if (slugMatch) {
      parsedSlug = slugMatch[1].trim();
      bodyStartIdx = i + 1;
      continue;
    }
    const formatMatch = trimmed.match(/^FORMAT:\s*(.+)$/i);
    if (formatMatch) {
      bodyStartIdx = i + 1;
      continue;
    }
    const topicMatch = trimmed.match(/^TOPIK:\s*(.+)$/i);
    if (topicMatch) {
      const topicVal = topicMatch[1].trim();
      const parenMatch = topicVal.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
      if (parenMatch) {
        parsedSeed = parenMatch[1].trim();
        parsedIntent = parenMatch[2].trim();
      } else {
        parsedSeed = topicVal;
      }
      bodyStartIdx = i + 1;
      continue;
    }
    break;
  }

  const pureMarkdown = lines.slice(bodyStartIdx).join('\n').trim() || rawBody;

  const channelLower = (item.channel || '').toLowerCase();
  const typeLower = (item.contentType || '').toLowerCase();
  const inferredFormat: SeoContentOutput['outputFormat'] =
    channelLower.includes('youtube') || typeLower.includes('youtube')
      ? 'youtube-script'
      : channelLower.includes('reel') ||
        channelLower.includes('short') ||
        channelLower.includes('tiktok') ||
        typeLower.includes('video pendek')
      ? 'short-video-script'
      : 'blog-article';

  const titleTag = parsedTitle || item.title.trim() || 'Artikel SEO';
  const slugFromMetaSummary =
    item.metadataSummary?.match(/\/([a-z0-9-]+)/i)?.[1] || '';
  const fallbackSlug = titleTag
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-{2,}/g, '-')
    .slice(0, 64);

  const extractedOutline = pureMarkdown
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => /^#{1,3}\s+/.test(line))
    .map((line) => line.replace(/^#{1,3}\s+/, '').trim())
    .slice(0, 18);

  const firstParagraph =
    pureMarkdown
      .split(/\n{2,}/)
      .map((block) => block.trim())
      .find((block) => block && !block.startsWith('#') && !block.startsWith('|'))
      ?.replace(/[*_`>#]/g, '')
      .replace(/\s+/g, ' ')
      .slice(0, 158) || titleTag;

  if (matchedCampaignSeo) {
    return {
      ...matchedCampaignSeo,
      outputFormat: matchedCampaignSeo.outputFormat ?? inferredFormat,
      metaTags: {
        titleTag: parsedTitle || matchedCampaignSeo.metaTags.titleTag || titleTag,
        metaDescription:
          parsedMeta || matchedCampaignSeo.metaTags.metaDescription || firstParagraph,
        slug: parsedSlug || matchedCampaignSeo.metaTags.slug || slugFromMetaSummary || fallbackSlug,
      },
      outline:
        extractedOutline.length > 0 ? extractedOutline : matchedCampaignSeo.outline,
      fullArticleMarkdown: pureMarkdown || matchedCampaignSeo.fullArticleMarkdown,
    };
  }

  return {
    seedKeyword: parsedSeed || titleTag,
    searchIntent: parsedIntent || 'Informational (Edukasi & Panduan)',
    outputFormat: inferredFormat,
    keywordClusters: [],
    metaTags: {
      titleTag,
      metaDescription: parsedMeta || firstParagraph,
      slug: parsedSlug || slugFromMetaSummary || fallbackSlug || 'artikel-seo',
    },
    outline: extractedOutline.length > 0 ? extractedOutline : [titleTag],
    fullArticleMarkdown: pureMarkdown,
  };
}

export function buildQueueItemFromEmail(
  email: EmailSequenceItem,
  meta: { campaignId?: string; brandName: string; revisionCount?: number }
): ContentQueueItem {
  return {
    id: `q_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    campaignId: meta.campaignId,
    brandName: meta.brandName,
    title: `Email #${email.emailNumber}: ${email.subjectLine}`,
    agentSource: 'copywriter',
    channel: 'Email',
    contentType: email.stage,
    body: [
      `SUBJECT: ${email.subjectLine}`,
      `PREVIEW: ${email.previewText}`,
      '',
      email.bodyMarkdown,
      '',
      `CTA: ${email.ctaLabel}`,
    ].join('\n'),
    metadataSummary: `Email Sequence #${email.emailNumber} · ${email.stage}`,
    status: 'Draft',
    scheduledFor: defaultScheduleSlot(24 * email.emailNumber),
    revisionCount: meta.revisionCount ?? 0,
    updatedAt: new Date().toISOString(),
  };
}

export function buildQueueItemFromLandingPage(
  lp: LandingPageCopy,
  meta: { campaignId?: string; brandName: string; revisionCount?: number }
): ContentQueueItem {
  return {
    id: `q_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    campaignId: meta.campaignId,
    brandName: meta.brandName,
    title: `Landing Page — ${lp.heroHeadline.slice(0, 60)}`,
    agentSource: 'copywriter',
    channel: 'Landing Page',
    contentType: 'Conversion Copy',
    body: [
      `HERO HEADLINE:\n${lp.heroHeadline}`,
      `SUBHEADLINE:\n${lp.heroSubheadline}`,
      `VALUE BULLETS:\n${lp.valueBullets.map((b) => `- ${b}`).join('\n')}`,
      `SOCIAL PROOF:\n${lp.socialProofPrompt}`,
      `FAQ:\n${lp.faqItems.map((f) => `Q: ${f.question}\nA: ${f.answer}`).join('\n\n')}`,
      `PRIMARY CTA: ${lp.primaryCta}`,
    ].join('\n\n'),
    metadataSummary: 'Landing Page · Full Wireframe Copy',
    status: 'Draft',
    scheduledFor: defaultScheduleSlot(12),
    revisionCount: meta.revisionCount ?? 0,
    updatedAt: new Date().toISOString(),
  };
}

export function buildQueueItemFromMetaAd(
  ad: MetaAdVariation,
  meta: { campaignId?: string; brandName: string; revisionCount?: number }
): ContentQueueItem {
  return {
    id: `q_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    campaignId: meta.campaignId,
    brandName: meta.brandName,
    title: `Meta Ad (${ad.framework}) — ${ad.variationName}`,
    agentSource: 'ads',
    channel: 'Meta Ads',
    contentType: `${ad.framework} · ${ad.creativeBrief.format}`,
    body: [
      `HEADLINE: ${ad.headline}`,
      `DESCRIPTION: ${ad.description}`,
      `CTA BUTTON: ${ad.ctaButton}`,
      '',
      `PRIMARY TEXT:\n${ad.primaryText}`,
      '',
      `CREATIVE BRIEF (${ad.creativeBrief.format}):`,
      `First 3s Hook: ${ad.creativeBrief.visualHookFirst3Sec}`,
      `Script Outline: ${ad.creativeBrief.scriptOutline}`,
      '',
      `TARGETING:\nInterests: ${ad.targetingSuggestions.interests.join(', ')}\nLookalike: ${ad.targetingSuggestions.lookalikeIdea}\nPlacements: ${ad.targetingSuggestions.placements.join(', ')}`,
    ].join('\n'),
    metadataSummary: `Meta Ads · ${ad.framework}`,
    status: 'Draft',
    scheduledFor: defaultScheduleSlot(18),
    revisionCount: meta.revisionCount ?? 0,
    updatedAt: new Date().toISOString(),
  };
}

export function buildQueueItemFromGoogleAd(
  ad: GoogleAdVariation,
  meta: { campaignId?: string; brandName: string; revisionCount?: number }
): ContentQueueItem {
  return {
    id: `q_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    campaignId: meta.campaignId,
    brandName: meta.brandName,
    title: `Google Search Ad (${ad.framework}) — ${ad.variationName}`,
    agentSource: 'ads',
    channel: 'Google Ads',
    contentType: `Search Ad · ${ad.framework}`,
    body: [
      `HEADLINES:\n${ad.headlines.map((h) => `- ${h}`).join('\n')}`,
      `DESCRIPTIONS:\n${ad.descriptions.map((d) => `- ${d}`).join('\n')}`,
      `SITELINKS:\n${ad.sitelinks.join(' | ')}`,
      `KEYWORDS:\n${ad.keywordTargets.join(', ')}`,
    ].join('\n\n'),
    metadataSummary: `Google Ads · ${ad.framework}`,
    status: 'Draft',
    scheduledFor: defaultScheduleSlot(18),
    revisionCount: meta.revisionCount ?? 0,
    updatedAt: new Date().toISOString(),
  };
}

export function buildQueueItemFromSeo(
  seo: SeoContentOutput,
  meta: { campaignId?: string; brandName: string; revisionCount?: number }
): ContentQueueItem {
  const format = seo.outputFormat ?? 'blog-article';
  const channel =
    format === 'youtube-script'
      ? 'YouTube'
      : format === 'short-video-script'
      ? 'Reels / Shorts'
      : 'Blog / SEO';
  const contentType =
    format === 'youtube-script'
      ? 'Script Video YouTube'
      : format === 'short-video-script'
      ? 'Script Video Pendek'
      : 'Long-Form SEO Article';
  const summaryPrefix =
    format === 'youtube-script'
      ? 'Script YouTube'
      : format === 'short-video-script'
      ? 'Script Reels/Shorts'
      : 'SEO Article';

  return {
    id: `q_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    campaignId: meta.campaignId,
    brandName: meta.brandName,
    title: seo.metaTags.titleTag,
    agentSource: 'seo',
    channel,
    contentType,
    body: [
      `JUDUL / TITLE: ${seo.metaTags.titleTag}`,
      `DESKRIPSI / META: ${seo.metaTags.metaDescription}`,
      format === 'blog-article' ? `SLUG: /${seo.metaTags.slug}` : `FORMAT: ${contentType}`,
      `TOPIK: ${seo.seedKeyword} (${seo.searchIntent})`,
      '',
      seo.fullArticleMarkdown,
    ].join('\n'),
    metadataSummary: `${summaryPrefix} · /${seo.metaTags.slug}`,
    status: 'Draft',
    scheduledFor: defaultScheduleSlot(48),
    revisionCount: meta.revisionCount ?? 0,
    updatedAt: new Date().toISOString(),
  };
}

export function buildQueueItemFromArticleReelsEpisode(
  episode: ArticleToReelsEpisode,
  meta: {
    brandName: string;
    sourceTitle: string;
    mode: ArticleToReelsMode;
    staggerIndex?: number;
  }
): ContentQueueItem {
  const idx = meta.staggerIndex ?? 0;
  const partPrefix =
    meta.mode === 'series-3-part' ? `Part ${episode.partNumber}/3 · ` : '';
  const bodySections = [episode.fullScriptMarkdown.trim()];
  if (episode.caption.trim()) {
    bodySections.push(`CAPTION REELS / TIKTOK:\n${episode.caption.trim()}`);
  }
  if (episode.hashtags.length > 0) {
    bodySections.push(`HASHTAGS:\n${episode.hashtags.join(' ')}`);
  }

  return {
    id: `q_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
    brandName: meta.brandName,
    title: `${partPrefix}${episode.title}`,
    agentSource: 'seo',
    channel: 'Instagram Reels & TikTok',
    contentType: `Script Reels/TikTok · ~${episode.estimatedDurationSec} dtk`,
    body: bodySections.join('\n\n'),
    metadataSummary: `Konversi Artikel SEO (${episode.partLabel}) · dari: ${meta.sourceTitle.slice(0, 34)}`,
    status: 'Draft',
    scheduledFor: defaultScheduleSlot(24 * (idx + 1)),
    mediaType: 'video',
    videoDurationSec: episode.estimatedDurationSec,
    publishTargets: ['instagram_reels', 'tiktok'],
    tiktokCaption: [episode.caption.trim(), episode.hashtags.join(' ')].filter(Boolean).join('\n\n').slice(0, 2200),
    revisionCount: 0,
    updatedAt: new Date().toISOString(),
  };
}

export function buildQueueItemFromOrganicRehook(
  variation: OrganicRehookVariation,
  meta: { brandName: string; platform: string; sourceTitle: string }
): ContentQueueItem {
  const shortSource = meta.sourceTitle.trim().slice(0, 46);
  return {
    id: `q_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    brandName: meta.brandName,
    title: `Re-Hook (${variation.variationName}) — ${shortSource}`,
    agentSource: 'analyst',
    channel: meta.platform || 'Instagram Reels',
    contentType: `Script Re-Hook · ${variation.hookAngle.slice(0, 32)}`,
    body: [
      `ANGLE HOOK: ${variation.hookAngle}`,
      `OPENING 3 DETIK:\n${variation.opening3SecScript}`,
      `VISUAL 3 DETIK PERTAMA:\n[VISUAL: ${variation.visualCue3Sec}]`,
      `SCRIPT LENGKAP (SIAP TELEPROMPTER):\n${variation.fullRevisedScript}`,
      `CTA PENUTUP:\n${variation.ctaLine}`,
    ].join('\n\n'),
    metadataSummary: `Closed-Loop Re-Hook · ${meta.platform}`,
    status: 'Draft',
    scheduledFor: defaultScheduleSlot(24),
    revisionCount: 0,
    updatedAt: new Date().toISOString(),
  };
}

export function buildQueueItemFromInsightIdea(
  idea: InsightBreakthroughIdea,
  meta: { brandName: string; staggerIndex?: number }
): ContentQueueItem {
  const isVideo = idea.format === 'Instagram Reels' || idea.format === 'TikTok';
  const isCarousel = idea.format === 'Instagram Carousel';
  const stagger = meta.staggerIndex ?? 0;

  const body = [
    `[TARGET TOOL: ${idea.targetTool} · SOLUSI: ${idea.bottleneckSolved}]`,
    `HOOK 3 DETIK:\n${idea.hook3Sec}`,
    `NASKAH UTAMA:\n${idea.scriptBody}`,
    `CTA: ${idea.ctaLine}`,
  ]
    .filter(Boolean)
    .join('\n\n')
    .slice(0, 1950);

  return {
    id: `q_ins_${Date.now()}_${stagger}_${Math.random().toString(36).slice(2, 6)}`,
    brandName: meta.brandName,
    title: `${idea.title} (${idea.targetTool})`,
    agentSource: 'analyst',
    channel: idea.format,
    contentType: isVideo
      ? `Reels Evaluasi Insight · ${idea.targetTool}`
      : isCarousel
        ? 'Carousel Evaluasi Insight'
        : 'Threads Evaluasi Insight',
    body,
    metadataSummary: `Insight Evaluator · Keyword ${idea.ctaKeyword} · ${idea.targetTool}`,
    status: 'Draft',
    scheduledFor: defaultScheduleSlot(24 * (stagger + 1)),
    mediaType: isVideo ? 'video' : isCarousel ? 'image' : undefined,
    imageAspectRatio: isVideo ? '9:16' : isCarousel ? '4:5' : undefined,
    videoDurationSec: isVideo ? idea.estimatedDurationSec : undefined,
    publishTargets: isVideo ? ['instagram_reels', 'tiktok'] : undefined,
    leadCtaKeyword: idea.ctaKeyword || undefined,
    tiktokCaption: idea.tiktokCaption || undefined,
    revisionCount: 0,
    updatedAt: new Date().toISOString(),
  };
}

export function buildQueueItemFromRepurposed(
  asset: RepurposedAssetItem,
  meta: { brandName: string; sourceTitle: string; staggerIndex: number }
): ContentQueueItem {
  const sections: string[] = [];
  if (asset.targetKey === 'ig-carousel') {
    // Keep body clean and paragraph-separated so Carousel 5-7 Slide splits smoothly
    sections.push(asset.body);
    if (asset.visualCue) sections.push(`VISUAL DIRECTION:\n${asset.visualCue}`);
    if (asset.hashtags.length > 0) sections.push(`HASHTAGS:\n${asset.hashtags.join(' ')}`);
  } else {
    if (asset.hook) sections.push(`HOOK:\n${asset.hook}`);
    sections.push(asset.body);
    if (asset.cta) sections.push(`CTA:\n${asset.cta}`);
    if (asset.visualCue) sections.push(`VISUAL DIRECTION:\n${asset.visualCue}`);
    if (asset.hashtags.length > 0) sections.push(`HASHTAGS:\n${asset.hashtags.join(' ')}`);
  }

  return {
    id: `q_${Date.now()}_${meta.staggerIndex}_${Math.random().toString(36).slice(2, 6)}`,
    brandName: meta.brandName,
    title: asset.title,
    agentSource: 'copywriter',
    channel: asset.channel,
    contentType: asset.contentType,
    body: sections.join('\n\n'),
    metadataSummary: `Repurpose · ${asset.contentType} (dari: ${meta.sourceTitle.slice(0, 32)})`,
    status: 'Draft',
    scheduledFor: defaultScheduleSlot(24 * (meta.staggerIndex + 1)),
    revisionCount: 0,
    updatedAt: new Date().toISOString(),
  };
}

export function extractVisualCuesFromBody(body: string): string[] {
  const cues: string[] = [];
  const bracketMatches = body.match(/\[(?:VISUAL|B-ROLL|SHOT|SCREEN|TEXT ON SCREEN|CUT TO|CAMERA|AUDIO)[^\]]*\]/gi);
  if (bracketMatches) {
    for (const match of bracketMatches) {
      const cleaned = match.replace(/^\[|\]$/g, '').trim();
      if (cleaned && !cues.includes(cleaned)) cues.push(cleaned);
    }
  }
  const dirMatch = body.match(/VISUAL DIRECTION:\s*([^\n]+(?:\n(?!HASHTAGS:|CTA:|HOOK:|BODY:)[^\n]+)*)/i);
  if (dirMatch?.[1]) {
    const cleaned = dirMatch[1].replace(/\s+/g, ' ').trim();
    if (cleaned && !cues.includes(cleaned)) cues.push(`Arah Visual: ${cleaned}`);
  }
  return cues.slice(0, 8);
}

export function formatProductionBriefForWhatsApp(
  items: ContentQueueItem[],
  options: {
    briefTitle: string;
    includeFullScript: boolean;
    includeShotList: boolean;
    includeChecklist: boolean;
  }
): string {
  const dateLabel = new Date().toLocaleDateString('id-ID', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
  const lines: string[] = [
    `*${options.briefTitle.toUpperCase()}*`,
    `Tanggal: ${dateLabel} | Total: ${items.length} Konten`,
    '================================',
    '',
  ];

  items.forEach((item, idx) => {
    const schedule = item.scheduledFor
      ? item.scheduledFor.replace('T', ' ')
      : 'Belum dijadwalkan';
    const cues = extractVisualCuesFromBody(item.body);
    const hasVisual =
      item.carouselImageUrls && item.carouselImageUrls.length > 0
        ? `Carousel ${item.carouselImageUrls.length} slide siap`
        : item.imageUrl
        ? 'Poster siap'
        : 'Belum ada visual';

    lines.push(`*${idx + 1}. ${item.title}*`);
    lines.push(`Klien: ${item.brandName} | Kanal: ${item.channel} (${item.contentType})`);
    lines.push(`Status: ${item.status} | Jadwal: ${schedule} | Aset: ${hasVisual}`);

    if (options.includeShotList && cues.length > 0) {
      lines.push('*Shot List / Cue Visual:*');
      cues.forEach((cue, cIdx) => lines.push(`  ${cIdx + 1}) ${cue}`));
    }

    if (options.includeFullScript) {
      lines.push('*Naskah:*');
      lines.push(item.body.trim());
    }

    if (options.includeChecklist) {
      lines.push('*Checklist Produksi:*');
      lines.push('[ ] Naskah & intonasi final');
      lines.push('[ ] Foto / footage aset siap');
      lines.push('[ ] Rekam / desain selesai');
      lines.push('[ ] Siap jadwal & tayang');
    }

    lines.push('--------------------------------');
    lines.push('');
  });

  return lines.join('\n').trim();
}

export function exportProductionBriefToMarkdown(
  items: ContentQueueItem[],
  options: {
    briefTitle: string;
    includeFullScript: boolean;
    includeShotList: boolean;
    includeChecklist: boolean;
  }
): void {
  const dateStamp = new Date().toISOString().slice(0, 10);
  const lines: string[] = [
    `# ${options.briefTitle}`,
    `- **Tanggal:** ${dateStamp}`,
    `- **Total Konten:** ${items.length}`,
    '',
    '---',
    '',
  ];

  items.forEach((item, idx) => {
    const cues = extractVisualCuesFromBody(item.body);
    lines.push(`## ${idx + 1}. ${item.title}`);
    lines.push(
      `- **Brand:** ${item.brandName} | **Kanal:** ${item.channel} (${item.contentType}) | **Status:** ${item.status}`
    );
    if (item.scheduledFor) {
      lines.push(`- **Target Jadwal:** ${item.scheduledFor.replace('T', ' ')}`);
    }
    if (options.includeShotList && cues.length > 0) {
      lines.push('', '### Shot List & Cue Visual');
      cues.forEach((cue) => lines.push(`- ${cue}`));
    }
    if (options.includeFullScript) {
      lines.push('', '### Naskah & Copy', '', item.body.trim());
    }
    if (options.includeChecklist) {
      lines.push(
        '',
        '### Checklist Produksi',
        '- [ ] Naskah & intonasi final',
        '- [ ] Foto / footage aset siap',
        '- [ ] Rekam / desain selesai',
        '- [ ] Siap jadwal & tayang'
      );
    }
    lines.push('', '---', '');
  });

  triggerDownload(
    `brief-produksi-${dateStamp}.md`,
    lines.join('\n'),
    'text/markdown;charset=utf-8;'
  );
}

