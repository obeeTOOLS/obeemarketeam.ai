import { Type, type Schema } from '@google/genai';
import type { AgentKey } from '../shared/marketingTypes.ts';

export const orchestratorBriefSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    campaignName: { type: Type.STRING, description: 'Concise, memorable campaign title.' },
    corePositioning: { type: Type.STRING, description: 'Core positioning statement tying offer to Brand USP.' },
    primaryAngle: { type: Type.STRING, description: 'Primary creative & persuasive angle.' },
    offerSummary: { type: Type.STRING, description: 'Clear summary of the campaign offer or value hook.' },
    targetKpis: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '3 to 4 concrete, measurable target KPIs with realistic benchmarks (e.g., CTR, ROAS, Hold Rate 3s, DM/Leads).',
    },
    agentDirectives: {
      type: Type.OBJECT,
      properties: {
        researcher: { type: Type.STRING },
        copywriter: { type: Type.STRING },
        adsSpecialist: { type: Type.STRING },
        seoWriter: { type: Type.STRING },
      },
      required: ['researcher', 'copywriter', 'adsSpecialist', 'seoWriter'],
    },
    funnelMap: {
      type: Type.ARRAY,
      description: '3-stage funnel strategy mapping Cold (Awareness), Warm (Consideration/Trust), and Hot (Conversion/Action).',
      items: {
        type: Type.OBJECT,
        properties: {
          stage: { type: Type.STRING, description: 'Cold, Warm, or Hot' },
          objective: { type: Type.STRING, description: 'What this stage must achieve.' },
          keyMessage: { type: Type.STRING, description: 'Core message tailored to this awareness level.' },
          contentFormat: { type: Type.STRING, description: 'Best format/asset for this stage.' },
        },
        required: ['stage', 'objective', 'keyMessage', 'contentFormat'],
      },
    },
    messagingPillars: {
      type: Type.ARRAY,
      description: '3 distinct messaging pillars with concrete proof points and CTA direction.',
      items: {
        type: Type.OBJECT,
        properties: {
          pillar: { type: Type.STRING },
          proofPoint: { type: Type.STRING },
          ctaDirection: { type: Type.STRING },
        },
        required: ['pillar', 'proofPoint', 'ctaDirection'],
      },
    },
    channelPriority: {
      type: Type.ARRAY,
      description: '2 to 4 channels ranked by Primary vs Secondary role with clear strategic rationale.',
      items: {
        type: Type.OBJECT,
        properties: {
          channel: { type: Type.STRING },
          role: { type: Type.STRING, description: 'Primary or Secondary' },
          rationale: { type: Type.STRING },
        },
        required: ['channel', 'role', 'rationale'],
      },
    },
    campaignGuardrails: {
      type: Type.OBJECT,
      description: 'Clear strategic do-emphasize priorities and angles/cliches to avoid in this campaign.',
      properties: {
        doEmphasize: { type: Type.ARRAY, items: { type: Type.STRING } },
        avoidAngles: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
      required: ['doEmphasize', 'avoidAngles'],
    },
    performanceInsightUsed: {
      type: Type.STRING,
      description: 'Optional concise note explaining how past Campaign Analyst audit data shaped this brief. Leave empty string if no past audit data was provided.',
    },
  },
  required: [
    'campaignName',
    'corePositioning',
    'primaryAngle',
    'offerSummary',
    'targetKpis',
    'agentDirectives',
    'funnelMap',
    'messagingPillars',
    'channelPriority',
    'campaignGuardrails',
  ],
};

export const marketResearchSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    personas: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          profile: { type: Type.STRING },
          keyDesires: { type: Type.ARRAY, items: { type: Type.STRING } },
          buyingObjections: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['name', 'profile', 'keyDesires', 'buyingObjections'],
      },
    },
    competitorGaps: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          competitor: { type: Type.STRING },
          positioning: { type: Type.STRING },
          opportunityGap: { type: Type.STRING },
        },
        required: ['competitor', 'positioning', 'opportunityGap'],
      },
    },
    marketTrends: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    campaignAngles: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          angleTitle: { type: Type.STRING },
          rationale: { type: Type.STRING },
          emotionalTrigger: { type: Type.STRING },
        },
        required: ['angleTitle', 'rationale', 'emotionalTrigger'],
      },
    },
    contentHooks: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '6 scroll-stopping hooks ready for video, social, and ad openings.',
    },
    voiceOfCustomer: {
      type: Type.ARRAY,
      description: '4 to 5 realistic verbatim-style comments, DM questions, or search queries voiced by the target audience.',
      items: {
        type: Type.OBJECT,
        properties: {
          quoteOrQuestion: { type: Type.STRING },
          sourceContext: { type: Type.STRING, description: 'e.g., Komentar Reels/TikTok, DM Instagram, Pencarian Google, Review Marketplace' },
          underlyingEmotion: { type: Type.STRING, description: 'Core emotional driver (e.g., Skeptis, Frustrasi, Takut Salah Pilih, FOMO)' },
        },
        required: ['quoteOrQuestion', 'sourceContext', 'underlyingEmotion'],
      },
    },
    objectionMatrix: {
      type: Type.ARRAY,
      description: '3 to 4 top buying or engagement objections mapped to root fear, winning rebuttal, and concrete proof angle.',
      items: {
        type: Type.OBJECT,
        properties: {
          objection: { type: Type.STRING },
          rootFear: { type: Type.STRING },
          winningRebuttal: { type: Type.STRING },
          proofAngle: { type: Type.STRING },
        },
        required: ['objection', 'rootFear', 'winningRebuttal', 'proofAngle'],
      },
    },
    categorizedHooks: {
      type: Type.ARRAY,
      description: '5 to 6 scroll-stopping hooks explicitly tagged by angle category (Contrarian, Story, Proof, Curiosity, Pain) with a concrete 3-second visual opening cue.',
      items: {
        type: Type.OBJECT,
        properties: {
          category: { type: Type.STRING, description: 'Contrarian, Story, Proof, Curiosity, or Pain' },
          hook: { type: Type.STRING },
          visualOpening3Sec: { type: Type.STRING, description: 'Concrete visual shot or on-screen text action for the first 3 seconds.' },
        },
        required: ['category', 'hook', 'visualOpening3Sec'],
      },
    },
  },
  required: [
    'personas',
    'competitorGaps',
    'marketTrends',
    'campaignAngles',
    'contentHooks',
    'voiceOfCustomer',
    'objectionMatrix',
    'categorizedHooks',
  ],
};

export const contentStrategySchema: Schema = {
  type: Type.OBJECT,
  properties: {
    socialPosts: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          platform: { type: Type.STRING, description: 'Instagram, TikTok, or LinkedIn' },
          format: { type: Type.STRING },
          hook: { type: Type.STRING },
          abHooks: {
            type: Type.ARRAY,
            description:
              'Optional 2-3 distinct A/B Testing hook variations for this exact topic (especially for Instagram Reels & TikTok) so the team can test which 0-3s opening holds scroll best.',
            items: {
              type: Type.OBJECT,
              properties: {
                label: {
                  type: Type.STRING,
                  description: 'Short label like "Varian A · Masalah", "Varian B · Kontra-Intuitif", "Varian C · Cerita/Bukti"',
                },
                angle: {
                  type: Type.STRING,
                  description: 'Hook angle category (Masalah, Kontra-Intuitif, Cerita, Bukti, Penasaran)',
                },
                hook: {
                  type: Type.STRING,
                  description: 'Alternative scroll-stopping opening hook sentence (first 2-3 seconds).',
                },
                visualOpening3Sec: {
                  type: Type.STRING,
                  description: 'Short 0-3s visual/shot cue matching this hook variant.',
                },
              },
              required: ['label', 'angle', 'hook'],
            },
          },
          body: { type: Type.STRING },
          cta: { type: Type.STRING },
          visualDirection: { type: Type.STRING },
          hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['platform', 'format', 'hook', 'body', 'cta', 'visualDirection', 'hashtags'],
      },
    },
    emailSequence: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          emailNumber: { type: Type.INTEGER },
          stage: { type: Type.STRING },
          subjectLine: { type: Type.STRING },
          previewText: { type: Type.STRING },
          bodyMarkdown: { type: Type.STRING },
          ctaLabel: { type: Type.STRING },
        },
        required: ['emailNumber', 'stage', 'subjectLine', 'previewText', 'bodyMarkdown', 'ctaLabel'],
      },
    },
    landingPage: {
      type: Type.OBJECT,
      properties: {
        heroHeadline: { type: Type.STRING },
        heroSubheadline: { type: Type.STRING },
        valueBullets: { type: Type.ARRAY, items: { type: Type.STRING } },
        socialProofPrompt: { type: Type.STRING },
        faqItems: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              question: { type: Type.STRING },
              answer: { type: Type.STRING },
            },
            required: ['question', 'answer'],
          },
        },
        primaryCta: { type: Type.STRING },
      },
      required: [
        'heroHeadline',
        'heroSubheadline',
        'valueBullets',
        'socialProofPrompt',
        'faqItems',
        'primaryCta',
      ],
    },
  },
  required: ['socialPosts', 'emailSequence', 'landingPage'],
};

export const performanceAdsSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    metaAds: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          variationName: { type: Type.STRING },
          framework: { type: Type.STRING, description: 'AIDA or PAS' },
          primaryText: { type: Type.STRING },
          headline: { type: Type.STRING },
          description: { type: Type.STRING },
          ctaButton: { type: Type.STRING },
          creativeBrief: {
            type: Type.OBJECT,
            properties: {
              format: { type: Type.STRING },
              visualHookFirst3Sec: { type: Type.STRING },
              scriptOutline: { type: Type.STRING },
            },
            required: ['format', 'visualHookFirst3Sec', 'scriptOutline'],
          },
          targetingSuggestions: {
            type: Type.OBJECT,
            properties: {
              interests: { type: Type.ARRAY, items: { type: Type.STRING } },
              lookalikeIdea: { type: Type.STRING },
              placements: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ['interests', 'lookalikeIdea', 'placements'],
          },
        },
        required: [
          'variationName',
          'framework',
          'primaryText',
          'headline',
          'description',
          'ctaButton',
          'creativeBrief',
          'targetingSuggestions',
        ],
      },
    },
    googleAds: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          variationName: { type: Type.STRING },
          framework: { type: Type.STRING },
          headlines: { type: Type.ARRAY, items: { type: Type.STRING } },
          descriptions: { type: Type.ARRAY, items: { type: Type.STRING } },
          sitelinks: { type: Type.ARRAY, items: { type: Type.STRING } },
          keywordTargets: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['variationName', 'framework', 'headlines', 'descriptions', 'sitelinks', 'keywordTargets'],
      },
    },
  },
  required: ['metaAds', 'googleAds'],
};

export const vpSingleTestSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    verdict: {
      type: Type.STRING,
      description: 'Strictly one of: LOLOS, SETENGAH LOLOS, or BELUM LOLOS',
    },
    reason: { type: Type.STRING },
  },
  required: ['verdict', 'reason'],
};

export const vpThreeTestsSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    soWhat: vpSingleTestSchema,
    canBeDisputed: vpSingleTestSchema,
    canCompetitorCopy: vpSingleTestSchema,
  },
  required: ['soWhat', 'canBeDisputed', 'canCompetitorCopy'],
};

export const valuePropositionArchitectureSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    readinessScore: {
      type: Type.INTEGER,
      description: 'Value Proposition readiness score from 0 to 100',
    },
    segmentPropositions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          segmentName: { type: Type.STRING },
          targetBuyer: { type: Type.STRING },
          jobsToBeDone: { type: Type.STRING },
          biggestDoubt: { type: Type.STRING },
          vpFormulaSentence: { type: Type.STRING },
          measurableProofPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: [
          'segmentName',
          'targetBuyer',
          'jobsToBeDone',
          'biggestDoubt',
          'vpFormulaSentence',
          'measurableProofPoints',
        ],
      },
    },
    rationalValue: {
      type: Type.OBJECT,
      properties: {
        hasPricingData: { type: Type.BOOLEAN },
        costPerUseSummary: { type: Type.STRING },
        comparisonVsCheap: { type: Type.STRING },
        comparisonVsExpensive: { type: Type.STRING },
        kotlerFourCosts: {
          type: Type.OBJECT,
          properties: {
            money: { type: Type.STRING },
            time: { type: Type.STRING },
            energy: { type: Type.STRING },
            risk: { type: Type.STRING },
          },
          required: ['money', 'time', 'energy', 'risk'],
        },
      },
      required: [
        'hasPricingData',
        'costPerUseSummary',
        'comparisonVsCheap',
        'comparisonVsExpensive',
        'kotlerFourCosts',
      ],
    },
    emotionalAndCompliance: {
      type: Type.OBJECT,
      properties: {
        emotionalPromise: { type: Type.STRING },
        physicalProofBindings: { type: Type.ARRAY, items: { type: Type.STRING } },
        ethicsAndComplianceGuardrails: { type: Type.ARRAY, items: { type: Type.STRING } },
        itemsToVerifyByClient: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
      required: [
        'emotionalPromise',
        'physicalProofBindings',
        'ethicsAndComplianceGuardrails',
        'itemsToVerifyByClient',
      ],
    },
    threeTestsCheck: vpThreeTestsSchema,
    fourTouchpoints: {
      type: Type.OBJECT,
      properties: {
        bioIgTiktok: { type: Type.STRING },
        marketplaceProductTitle: { type: Type.STRING },
        photoSlide1To3AndPackaging: { type: Type.STRING },
        whatsappAdminGreetingScript: { type: Type.STRING },
      },
      required: [
        'bioIgTiktok',
        'marketplaceProductTitle',
        'photoSlide1To3AndPackaging',
        'whatsappAdminGreetingScript',
      ],
    },
  },
  required: [
    'segmentPropositions',
    'rationalValue',
    'emotionalAndCompliance',
    'threeTestsCheck',
    'fourTouchpoints',
  ],
};

export const urlVisualAuditSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    readinessScore: { type: Type.INTEGER, description: '0 to 100 overall VP readiness score' },
    first3SecondsVisualAudit: { type: Type.STRING },
    clicheAndUnmeasuredCopyFindings: { type: Type.ARRAY, items: { type: Type.STRING } },
    pillarScores: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          pillar: { type: Type.STRING },
          score: { type: Type.INTEGER },
          verdict: { type: Type.STRING },
          fixAction: { type: Type.STRING },
        },
        required: ['pillar', 'score', 'verdict', 'fixAction'],
      },
    },
    beforeAfterRevisions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          area: { type: Type.STRING },
          beforeText: { type: Type.STRING },
          afterText: { type: Type.STRING },
          whyBetter: { type: Type.STRING },
        },
        required: ['area', 'beforeText', 'afterText', 'whyBetter'],
      },
    },
  },
  required: [
    'readinessScore',
    'first3SecondsVisualAudit',
    'clicheAndUnmeasuredCopyFindings',
    'pillarScores',
    'beforeAfterRevisions',
  ],
};

const posterPillarBaseProperties = {
  score: { type: Type.INTEGER, description: 'Score 0 to 100 for this pillar' },
  status: {
    type: Type.STRING,
    description: 'Strictly one of: LOLOS, SETENGAH LOLOS, or BELUM LOLOS',
  },
  diagnosis: { type: Type.STRING },
  fix: { type: Type.STRING },
};

export const posterVisualAuditSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    targetSegmentLabel: { type: Type.STRING },
    aestheticsScore: { type: Type.INTEGER, description: '0 to 100 visual aesthetics & layout score' },
    silentSellingScore: {
      type: Type.INTEGER,
      description: '0 to 100 Value Proposition / Silent Selling persuasion power score',
    },
    executiveVerdict: { type: Type.STRING },
    missingBrandBrainGold: { type: Type.ARRAY, items: { type: Type.STRING } },
    fivePillars: {
      type: Type.OBJECT,
      properties: {
        hook3Seconds: {
          type: Type.OBJECT,
          properties: posterPillarBaseProperties,
          required: ['score', 'status', 'diagnosis', 'fix'],
        },
        segmentCollision: {
          type: Type.OBJECT,
          properties: {
            ...posterPillarBaseProperties,
            hasCollision: { type: Type.BOOLEAN },
            splitRecommendation: { type: Type.STRING },
          },
          required: ['score', 'status', 'diagnosis', 'fix', 'hasCollision', 'splitRecommendation'],
        },
        rationalValueAndPriceAnchoring: {
          type: Type.OBJECT,
          properties: posterPillarBaseProperties,
          required: ['score', 'status', 'diagnosis', 'fix'],
        },
        trustSignalsAndCompliance: {
          type: Type.OBJECT,
          properties: {
            ...posterPillarBaseProperties,
            complianceRisk: { type: Type.BOOLEAN },
          },
          required: ['score', 'status', 'diagnosis', 'fix', 'complianceRisk'],
        },
        ctaAndOrderFriction: {
          type: Type.OBJECT,
          properties: posterPillarBaseProperties,
          required: ['score', 'status', 'diagnosis', 'fix'],
        },
      },
      required: [
        'hook3Seconds',
        'segmentCollision',
        'rationalValueAndPriceAnchoring',
        'trustSignalsAndCompliance',
        'ctaAndOrderFriction',
      ],
    },
    threeTestsCheck: vpThreeTestsSchema,
    designerRevisionKit: {
      type: Type.OBJECT,
      properties: {
        headlineOptions: { type: Type.ARRAY, items: { type: Type.STRING } },
        subheadlineProof: { type: Type.STRING },
        priceAndCostPerUseBadges: { type: Type.ARRAY, items: { type: Type.STRING } },
        trustSignalReplacements: { type: Type.ARRAY, items: { type: Type.STRING } },
        footerCtaCopy: { type: Type.STRING },
        beforeAfterSummary: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              element: { type: Type.STRING },
              before: { type: Type.STRING },
              after: { type: Type.STRING },
            },
            required: ['element', 'before', 'after'],
          },
        },
      },
      required: [
        'headlineOptions',
        'subheadlineProof',
        'priceAndCostPerUseBadges',
        'trustSignalReplacements',
        'footerCtaCopy',
        'beforeAfterSummary',
      ],
    },
    syncCopyDraft: {
      type: Type.OBJECT,
      properties: {
        captionDraft: { type: Type.STRING },
        whatsappFollowupScript: { type: Type.STRING },
        adsHookAngle: { type: Type.STRING },
      },
      required: ['captionDraft', 'whatsappFollowupScript', 'adsHookAngle'],
    },
  },
  required: [
    'targetSegmentLabel',
    'aestheticsScore',
    'silentSellingScore',
    'executiveVerdict',
    'missingBrandBrainGold',
    'fivePillars',
    'threeTestsCheck',
    'designerRevisionKit',
    'syncCopyDraft',
  ],
};

export const carouselQcReviewSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    verdict: {
      type: Type.STRING,
      description: 'Strictly one of: SIAP UPLOAD, REVISI RINGAN, or PERLU PERBAIKAN',
    },
    overallScore: {
      type: Type.INTEGER,
      description: 'Overall carousel pre-publish readiness score from 0 to 100',
    },
    scores: {
      type: Type.OBJECT,
      properties: {
        typoAndLanguage: {
          type: Type.INTEGER,
          description: '0 to 100 spelling, typo, punctuation, and copy clarity score',
        },
        imageRelevance: {
          type: Type.INTEGER,
          description: '0 to 100 match between photos/visuals and slide messages',
        },
        compositionAndBalance: {
          type: Type.INTEGER,
          description: '0 to 100 layout balance, readability, text contrast, and safe-zone clearance',
        },
        flowAndBrandConsistency: {
          type: Type.INTEGER,
          description: '0 to 100 narrative progression across slides and Brand Brain compliance',
        },
      },
      required: [
        'typoAndLanguage',
        'imageRelevance',
        'compositionAndBalance',
        'flowAndBrandConsistency',
      ],
    },
    executiveSummary: {
      type: Type.STRING,
      description:
        'Concise 2-3 sentence summary explaining whether the carousel is ready to publish and top priorities.',
    },
    crossSlideFindings: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        'Cross-slide issues such as duplicated photos, broken narrative flow, inconsistent tone, or Brand Brain avoidWords violations.',
    },
    readyToScheduleChecklist: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '3 to 5 short actionable verification checkpoints before scheduling.',
    },
    slides: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          slideNumber: { type: Type.INTEGER },
          status: {
            type: Type.STRING,
            description: 'Strictly one of: AMAN or PERLU REVISI',
          },
          score: { type: Type.INTEGER, description: '0 to 100 slide quality score' },
          summary: { type: Type.STRING },
          issues: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                category: {
                  type: Type.STRING,
                  description:
                    'Strictly one of: typo, image-match, composition, contrast-safezone, flow-brand',
                },
                severity: {
                  type: Type.STRING,
                  description: 'Strictly one of: high, medium, low',
                },
                title: { type: Type.STRING },
                detail: { type: Type.STRING },
                fixAction: { type: Type.STRING },
              },
              required: ['category', 'severity', 'title', 'detail', 'fixAction'],
            },
          },
          suggestedTextFix: {
            type: Type.OBJECT,
            description:
              'Provide ONLY fields that genuinely have a typo, grammar/punctuation error, truncated phrasing, or clear copy improvement. Return empty string "" for fields that are already clean.',
            properties: {
              kicker: { type: Type.STRING },
              headline: { type: Type.STRING },
              subheadline: { type: Type.STRING },
              body: { type: Type.STRING },
            },
            required: ['kicker', 'headline', 'subheadline', 'body'],
          },
        },
        required: ['slideNumber', 'status', 'score', 'summary', 'issues', 'suggestedTextFix'],
      },
    },
  },
  required: [
    'verdict',
    'overallScore',
    'scores',
    'executiveSummary',
    'crossSlideFindings',
    'readyToScheduleChecklist',
    'slides',
  ],
};

export const seoContentSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    seedKeyword: { type: Type.STRING },
    searchIntent: { type: Type.STRING },
    keywordClusters: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          clusterName: { type: Type.STRING },
          keywords: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['clusterName', 'keywords'],
      },
    },
    metaTags: {
      type: Type.OBJECT,
      properties: {
        titleTag: { type: Type.STRING },
        metaDescription: { type: Type.STRING },
        slug: { type: Type.STRING },
      },
      required: ['titleTag', 'metaDescription', 'slug'],
    },
    outline: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    fullArticleMarkdown: {
      type: Type.STRING,
      description: 'Full-length, publication-ready SEO article formatted in clean Markdown.',
    },
    vpThreeTestsCheck: vpThreeTestsSchema,
  },
  required: [
    'seedKeyword',
    'searchIntent',
    'keywordClusters',
    'metaTags',
    'outline',
    'fullArticleMarkdown',
    'vpThreeTestsCheck',
  ],
};

export const seoManualOptimizeSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    seedKeyword: {
      type: Type.STRING,
      description: 'Primary SEO target keyword detected from or refined for the manual draft.',
    },
    searchIntent: { type: Type.STRING },
    keywordClusters: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          clusterName: { type: Type.STRING },
          keywords: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['clusterName', 'keywords'],
      },
    },
    metaTags: {
      type: Type.OBJECT,
      properties: {
        titleTag: { type: Type.STRING },
        metaDescription: { type: Type.STRING },
        slug: { type: Type.STRING },
      },
      required: ['titleTag', 'metaDescription', 'slug'],
    },
    outline: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    fullArticleMarkdown: {
      type: Type.STRING,
      description: 'Optimized version of the manual draft formatted in clean Markdown.',
    },
    manualAudit: {
      type: Type.OBJECT,
      properties: {
        seoScore: {
          type: Type.INTEGER,
          description: 'Realistic SEO & readability readiness score from 45 to 98.',
        },
        readabilityVerdict: {
          type: Type.STRING,
          description: 'Concise 1-sentence editorial verdict on the draft strength and optimization result.',
        },
        strengths: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: '2 to 4 concrete strengths preserved from the author manual draft.',
        },
        improvementsApplied: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: '3 to 5 specific SEO, heading, or clarity improvements applied.',
        },
        editorialNotes: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: '2 to 4 practical follow-up suggestions (e.g. internal links, visuals, FAQ, or next Reels angle).',
        },
      },
      required: ['seoScore', 'readabilityVerdict', 'strengths', 'improvementsApplied', 'editorialNotes'],
    },
    vpThreeTestsCheck: vpThreeTestsSchema,
  },
  required: [
    'seedKeyword',
    'searchIntent',
    'keywordClusters',
    'metaTags',
    'outline',
    'fullArticleMarkdown',
    'manualAudit',
    'vpThreeTestsCheck',
  ],
};

export const campaignAnalysisSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    overallHealth: { type: Type.STRING, description: 'Healthy, Needs Optimization, or Critical' },
    executiveSummary: { type: Type.STRING },
    bottlenecks: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          metric: { type: Type.STRING },
          severity: { type: Type.STRING, description: 'High, Medium, or Low' },
          diagnosis: { type: Type.STRING },
          rootCause: { type: Type.STRING },
        },
        required: ['metric', 'severity', 'diagnosis', 'rootCause'],
      },
    },
    abTests: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          hypothesis: { type: Type.STRING },
          variantA: { type: Type.STRING },
          variantB: { type: Type.STRING },
          primaryMetric: { type: Type.STRING },
          expectedImpact: { type: Type.STRING },
        },
        required: ['hypothesis', 'variantA', 'variantB', 'primaryMetric', 'expectedImpact'],
      },
    },
    priorityActionPlan: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: ['overallHealth', 'executiveSummary', 'bottlenecks', 'abTests', 'priorityActionPlan'],
};

export const brandBrainIngestSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    brandName: { type: Type.STRING },
    industryNiche: { type: Type.STRING },
    productDetails: { type: Type.STRING },
    usp: { type: Type.STRING },
    targetAudience: {
      type: Type.OBJECT,
      properties: {
        demographics: { type: Type.STRING },
        psychographics: { type: Type.STRING },
        corePainPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
      required: ['demographics', 'psychographics', 'corePainPoints'],
    },
    toneOfVoice: {
      type: Type.OBJECT,
      properties: {
        style: { type: Type.STRING },
        doUse: { type: Type.ARRAY, items: { type: Type.STRING } },
        avoidWords: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
      required: ['style', 'doUse', 'avoidWords'],
    },
    competitors: { type: Type.ARRAY, items: { type: Type.STRING } },
    defaultLanguage: { type: Type.STRING, description: 'id or en' },
    extractionNotes: {
      type: Type.STRING,
      description: 'Short summary of what was extracted from the provided URLs and/or screenshots.',
    },
    visualAudit: urlVisualAuditSchema,
    valuePropositionArchitecture: valuePropositionArchitectureSchema,
  },
  required: [
    'brandName',
    'industryNiche',
    'productDetails',
    'usp',
    'targetAudience',
    'toneOfVoice',
    'competitors',
    'defaultLanguage',
    'extractionNotes',
    'visualAudit',
    'valuePropositionArchitecture',
  ],
};

export const brandDeepMarketResearchSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    executiveSummary: { type: Type.STRING },
    positioningGapSummary: { type: Type.STRING },
    dataCoverageNote: { type: Type.STRING },
    keywordClusters: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          clusterName: { type: Type.STRING },
          intent: {
            type: Type.STRING,
            description: 'Strictly one of: Transactional, Commercial, Informational, Navigational',
          },
          keywords: { type: Type.ARRAY, items: { type: Type.STRING } },
          searchDemandSignal: { type: Type.STRING },
          contentOpportunity: { type: Type.STRING },
        },
        required: [
          'clusterName',
          'intent',
          'keywords',
          'searchDemandSignal',
          'contentOpportunity',
        ],
      },
    },
    buyerSentiment: {
      type: Type.OBJECT,
      properties: {
        ratingOrTrustSignal: { type: Type.STRING },
        topPraises: { type: Type.ARRAY, items: { type: Type.STRING } },
        realObjectionsAndFaqs: { type: Type.ARRAY, items: { type: Type.STRING } },
        emotionalTriggers: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
      required: [
        'ratingOrTrustSignal',
        'topPraises',
        'realObjectionsAndFaqs',
        'emotionalTriggers',
      ],
    },
    competitorMatrix: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          priceTier: { type: Type.STRING },
          corePositioning: { type: Type.STRING },
          strengths: { type: Type.STRING },
          blindSpotOrGap: { type: Type.STRING },
        },
        required: ['name', 'priceTier', 'corePositioning', 'strengths', 'blindSpotOrGap'],
      },
    },
    recommendedContentAngles: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          channel: { type: Type.STRING },
          targetIntent: { type: Type.STRING },
          whyItWins: { type: Type.STRING },
        },
        required: ['title', 'channel', 'targetIntent', 'whyItWins'],
      },
    },
    brandBrainEnrichment: {
      type: Type.OBJECT,
      properties: {
        suggestedPainPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
        suggestedCompetitors: { type: Type.ARRAY, items: { type: Type.STRING } },
        suggestedDoUse: { type: Type.ARRAY, items: { type: Type.STRING } },
        suggestedEnhancedUsp: { type: Type.STRING },
        knowledgeDocTitle: { type: Type.STRING },
        knowledgeDocStory: { type: Type.STRING },
        knowledgeDocFacts: { type: Type.ARRAY, items: { type: Type.STRING } },
        knowledgeDocValues: { type: Type.ARRAY, items: { type: Type.STRING } },
        knowledgeDocTaglines: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
      required: [
        'suggestedPainPoints',
        'suggestedCompetitors',
        'suggestedDoUse',
        'suggestedEnhancedUsp',
        'knowledgeDocTitle',
        'knowledgeDocStory',
        'knowledgeDocFacts',
        'knowledgeDocValues',
        'knowledgeDocTaglines',
      ],
    },
    valuePropositionArchitecture: valuePropositionArchitectureSchema,
    clientVerificationChecklist: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Concrete items missing from client input that MUST be verified by client, prefixed with [Wajib Diverifikasi Klien].',
    },
  },
  required: [
    'executiveSummary',
    'positioningGapSummary',
    'keywordClusters',
    'buyerSentiment',
    'competitorMatrix',
    'recommendedContentAngles',
    'brandBrainEnrichment',
    'valuePropositionArchitecture',
    'clientVerificationChecklist',
  ],
};

export const guardrailCheckSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    verdict: { type: Type.STRING, description: 'Pass, Warning, or Fail' },
    summary: { type: Type.STRING },
    matchedAvoidWords: { type: Type.ARRAY, items: { type: Type.STRING } },
    issues: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          category: { type: Type.STRING, description: 'Brand Voice, Taboo Words, Ad Policy, or Clarity' },
          severity: { type: Type.STRING, description: 'High, Medium, or Low' },
          excerpt: { type: Type.STRING },
          reason: { type: Type.STRING },
          suggestion: { type: Type.STRING },
        },
        required: ['category', 'severity', 'excerpt', 'reason', 'suggestion'],
      },
    },
    safeRewrite: {
      type: Type.STRING,
      description: 'Full improved policy-safe and brand-compliant version of the marketing copy.',
    },
  },
  required: ['verdict', 'summary', 'matchedAvoidWords', 'issues', 'safeRewrite'],
};

export const contentCalendarSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    monthTheme: { type: Type.STRING },
    strategySummary: { type: Type.STRING },
    pillarDistribution: {
      type: Type.OBJECT,
      properties: {
        awareness: { type: Type.INTEGER },
        engagement: { type: Type.INTEGER },
        socialProof: { type: Type.INTEGER },
        conversion: { type: Type.INTEGER },
      },
      required: ['awareness', 'engagement', 'socialProof', 'conversion'],
    },
    slots: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          dayNumber: { type: Type.INTEGER },
          weekNumber: { type: Type.INTEGER },
          scheduledDate: { type: Type.STRING, description: 'YYYY-MM-DD' },
          bestTime: { type: Type.STRING, description: '24h HH:MM such as 09:00, 12:30, or 19:00' },
          channel: { type: Type.STRING },
          pillar: {
            type: Type.STRING,
            description: 'Awareness, Engagement, Social Proof, or Conversion',
          },
          format: { type: Type.STRING },
          title: { type: Type.STRING },
          hook: { type: Type.STRING },
          captionBody: { type: Type.STRING },
          cta: { type: Type.STRING },
          visualCue: { type: Type.STRING },
        },
        required: [
          'dayNumber',
          'weekNumber',
          'scheduledDate',
          'bestTime',
          'channel',
          'pillar',
          'format',
          'title',
          'hook',
          'captionBody',
          'cta',
          'visualCue',
        ],
      },
    },
  },
  required: ['monthTheme', 'strategySummary', 'pillarDistribution', 'slots'],
};

export const visualIdentityExtractSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    primaryColor: {
      type: Type.STRING,
      description: 'Dominant poster/brand background color in 6-digit uppercase HEX format like #162A47',
    },
    secondaryColor: {
      type: Type.STRING,
      description: 'Supporting gradient/secondary background color in 6-digit uppercase HEX format',
    },
    accentColor: {
      type: Type.STRING,
      description: 'Primary highlight, CTA button, or brand accent color in 6-digit uppercase HEX format',
    },
    textColor: {
      type: Type.STRING,
      description: 'High-contrast headline/text color readable on top of primaryColor in 6-digit uppercase HEX format',
    },
    fontStyle: {
      type: Type.STRING,
      description: 'Exactly one of: modern-sans, editorial-serif, bold-promo',
    },
    layoutStyle: {
      type: Type.STRING,
      description: 'Exactly one of: editorial-card, minimal-frame, bold-split',
    },
    detectedHandle: {
      type: Type.STRING,
      description: 'Detected @username or watermark handle if clearly visible in the screenshot, otherwise empty string',
    },
    styleSummary: {
      type: Type.STRING,
      description: 'Concise 1-2 sentence summary of the visual identity observed in the brand posts',
    },
    rationale: {
      type: Type.STRING,
      description: 'Brief explanation of why these colors, typography, and layout match the reference images',
    },
  },
  required: [
    'primaryColor',
    'secondaryColor',
    'accentColor',
    'textColor',
    'fontStyle',
    'layoutStyle',
    'detectedHandle',
    'styleSummary',
    'rationale',
  ],
};

export const visualIdentityRecommendationsSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    brandPositioningNote: {
      type: Type.STRING,
      description: 'Short 1-2 sentence visual direction summary aligned with the Brand Brain niche, audience, and tone',
    },
    options: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          conceptName: { type: Type.STRING },
          moodKeywords: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          primaryColor: { type: Type.STRING, description: '6-digit uppercase HEX like #162A47' },
          secondaryColor: { type: Type.STRING, description: '6-digit uppercase HEX like #0E1C31' },
          accentColor: { type: Type.STRING, description: '6-digit uppercase HEX like #E87D1E' },
          textColor: { type: Type.STRING, description: 'High-contrast 6-digit uppercase HEX like #FFFFFF' },
          fontStyle: {
            type: Type.STRING,
            description: 'Exactly one of: modern-sans, editorial-serif, bold-promo',
          },
          layoutStyle: {
            type: Type.STRING,
            description: 'Exactly one of: editorial-card, minimal-frame, bold-split',
          },
          rationale: { type: Type.STRING },
        },
        required: [
          'conceptName',
          'moodKeywords',
          'primaryColor',
          'secondaryColor',
          'accentColor',
          'textColor',
          'fontStyle',
          'layoutStyle',
          'rationale',
        ],
      },
    },
  },
  required: ['brandPositioningNote', 'options'],
};

export const organicRehookSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    targetPlatform: { type: Type.STRING },
    strategySummary: { type: Type.STRING },
    variations: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          variationName: { type: Type.STRING },
          hookAngle: { type: Type.STRING },
          opening3SecScript: { type: Type.STRING },
          visualCue3Sec: { type: Type.STRING },
          fullRevisedScript: { type: Type.STRING },
          ctaLine: { type: Type.STRING },
        },
        required: [
          'variationName',
          'hookAngle',
          'opening3SecScript',
          'visualCue3Sec',
          'fullRevisedScript',
          'ctaLine',
        ],
      },
    },
  },
  required: ['targetPlatform', 'strategySummary', 'variations'],
};

export const carouselSlidesSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    slides: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          role: {
            type: Type.STRING,
            description: 'Exactly one of: cover, content, cta',
          },
          kicker: {
            type: Type.STRING,
            description: 'Short uppercase label (2-3 words max, e.g. BEHIND THE SCENE, POIN 01, SIMPAN & SHARE)',
          },
          headline: {
            type: Type.STRING,
            description: 'Punchy complete slide headline (5-10 words max, NEVER truncated mid-sentence)',
          },
          body: {
            type: Type.STRING,
            description: 'Concise readable slide explanation (1-2 short sentences, max 160 characters, zero "Slide 1:" prefix)',
          },
        },
        required: ['role', 'kicker', 'headline', 'body'],
      },
    },
  },
  required: ['slides'],
};

export const carouselSlideSubtitlesSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    subtitles: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          slideIndex: {
            type: Type.INTEGER,
            description: '0-based slide index matching the requested targetSlideIndices',
          },
          body: {
            type: Type.STRING,
            description:
              'Complete, natural, publication-ready short caption / subtitle (1-2 crisp sentences, 75-155 chars, NEVER cut off mid-sentence, NEVER repeating the slide headline)',
          },
          basisNote: {
            type: Type.STRING,
            description:
              'Short 1-line rationale explaining the factual basis, source insight, or practitioner reasoning behind this subtitle (shown only in the editor for verification, never rendered on the image)',
          },
        },
        required: ['slideIndex', 'body', 'basisNote'],
      },
    },
  },
  required: ['subtitles'],
};

export const instagramCaptionPolishSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    caption: {
      type: Type.STRING,
      description:
        'Clean, publication-ready Instagram caption with line breaks, natural practitioner voice, topic-specific CTA, and 5-8 relevant hashtags at the bottom. Zero Slide 1/2 labels or production markers. Max 1900 characters.',
    },
  },
  required: ['caption'],
};

export const contentRepurposeSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    coreMessage: {
      type: Type.STRING,
      description: '1 concise sentence summarizing the core takeaway being adapted across channels',
    },
    assets: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          targetKey: {
            type: Type.STRING,
            description: 'Exactly one of: ig-carousel, reels-tiktok, linkedin-threads, wa-email',
          },
          channel: {
            type: Type.STRING,
            description: 'Human-readable channel label (e.g. Instagram Carousel, Reels / TikTok, LinkedIn / Threads, WhatsApp / Email)',
          },
          contentType: {
            type: Type.STRING,
            description: 'Format label (e.g. Carousel 5-7 Slide, Script Video 45s, Authority Thread, Broadcast & Newsletter)',
          },
          title: {
            type: Type.STRING,
            description: 'Short, scroll-stopping asset title (max 70 chars)',
          },
          hook: {
            type: Type.STRING,
            description: 'Opening hook or subject line tailored to the target platform',
          },
          body: {
            type: Type.STRING,
            description: 'Full publication-ready copy adapted natively for the target platform',
          },
          visualCue: {
            type: Type.STRING,
            description: 'Concrete visual / shot direction for videographer, designer, or photo vault selection',
          },
          cta: {
            type: Type.STRING,
            description: 'Clear, natural closing call-to-action',
          },
          hashtags: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: [
          'targetKey',
          'channel',
          'contentType',
          'title',
          'hook',
          'body',
          'visualCue',
          'cta',
          'hashtags',
        ],
      },
    },
  },
  required: ['coreMessage', 'assets'],
};

export const drivePhotoRecommendSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    strategyTip: {
      type: Type.STRING,
      description:
        '1 concise, actionable visual selection tip explaining the overall photo mood/story angle for this post',
    },
    recommendations: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          fileId: {
            type: Type.STRING,
            description: 'Exact fileId copied verbatim from the provided candidate list',
          },
          rank: {
            type: Type.INTEGER,
            description: '1-based priority rank (1 = strongest match)',
          },
          matchScore: {
            type: Type.INTEGER,
            description: 'Relevance score from 60 to 99',
          },
          suggestedUse: {
            type: Type.STRING,
            description:
              'Short role label (e.g. Cover Reels 9:16, Slide 01 — Hook Mengajar, Slide 02 — BTS Produksi)',
          },
          reason: {
            type: Type.STRING,
            description:
              '1 concise sentence explaining why this specific photo filename/folder fits the content topic',
          },
          suggestedSlideIndex: {
            type: Type.INTEGER,
            description:
              'Optional 0-based carousel slide index when slideHeadlines are provided (otherwise omit or 0)',
          },
        },
        required: ['fileId', 'rank', 'matchScore', 'suggestedUse', 'reason'],
      },
    },
  },
  required: ['strategyTip', 'recommendations'],
};

export const reelsLeadCopySchema: Schema = {
  type: Type.OBJECT,
  properties: {
    instagramCaption: {
      type: Type.STRING,
      description:
        'Lead-generating Instagram Reels caption with strong 1-line hook, relatable value breakdown, explicit comment-trigger CTA (using the keyword), and 5-8 relevant hashtags',
    },
    tiktokCaption: {
      type: Type.STRING,
      description:
        'Punchy, conversational TikTok caption (shorter and faster than IG, 2-4 crisp lines max) with curiosity hook, comment-trigger CTA, and 4-6 high-intent TikTok search hashtags',
    },
    hook3Sec: {
      type: Type.STRING,
      description:
        'Spoken or on-screen text hook for the first 3 seconds of the vertical video to stop scrolling immediately',
    },
    coverHeadline: {
      type: Type.STRING,
      description:
        'Short 3-6 word bold headline ideal for the 9:16 Reels/TikTok cover thumbnail',
    },
    recommendedKeyword: {
      type: Type.STRING,
      description:
        'Single uppercase comment-trigger keyword (e.g. INFO, MAU, KATALOG, HARGA, DAFTAR) to drive ManyChat/DM leads',
    },
    leadTip: {
      type: Type.STRING,
      description:
        '1 concise actionable tip on how to pin a comment or reply to DMs to maximize lead conversion from this video',
    },
  },
  required: [
    'instagramCaption',
    'tiktokCaption',
    'hook3Sec',
    'coverHeadline',
    'recommendedKeyword',
    'leadTip',
  ],
};

export const brandDocumentIngestSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    docTitle: {
      type: Type.STRING,
      description:
        'Clean concise title of the document (e.g. "KRIUPS! Brandbook & Visual Identity 2026" or "PT Maju Company Profile")',
    },
    category: {
      type: Type.STRING,
      description:
        'Must be one of: "company-profile", "brandbook", "product-catalog", or "other"',
    },
    brandName: {
      type: Type.STRING,
      description: 'Official brand or company name extracted from the document (empty string if unclear)',
    },
    industryNiche: {
      type: Type.STRING,
      description: 'Specific industry & market niche (empty string if not mentioned)',
    },
    productDetails: {
      type: Type.STRING,
      description:
        'Concise summary of core products, variants, services, ingredients/specs, or offerings mentioned in the document',
    },
    usp: {
      type: Type.STRING,
      description:
        'Core Unique Selling Proposition, brand promise, or competitive differentiation found in the document',
    },
    targetAudience: {
      type: Type.OBJECT,
      properties: {
        demographics: {
          type: Type.STRING,
          description: 'Target audience age, gender, location, occupation, or customer segments',
        },
        psychographics: {
          type: Type.STRING,
          description: 'Lifestyle, habits, aspirations, and buying mindset of the target segments',
        },
        corePainPoints: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: 'Up to 6 real customer pain points or triggers inferred or stated in the document',
        },
      },
      required: ['demographics', 'psychographics', 'corePainPoints'],
    },
    toneOfVoice: {
      type: Type.OBJECT,
      properties: {
        style: {
          type: Type.STRING,
          description: 'Brand personality, communication voice, and copywriting tone (e.g. energetic, playful, warm, authoritative)',
        },
        doUse: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: 'Up to 6 phrases, communication styles, or copy principles explicitly encouraged by the brand',
        },
        avoidWords: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: 'Up to 6 taboo words, visual/copy don-ts, or off-brand tones to strictly avoid',
        },
      },
      required: ['style', 'doUse', 'avoidWords'],
    },
    competitors: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Direct competitors or market benchmarks mentioned (or empty array if none mentioned)',
    },
    defaultLanguage: {
      type: Type.STRING,
      description: 'Detected primary brand language: "id" (Indonesian) or "en" (English)',
    },
    brandStoryAndOverview: {
      type: Type.STRING,
      description:
        'Rich 2-4 sentence summary of the brand origin story, mission, vision, positioning, and core identity so all AI agents deeply understand the brand',
    },
    brandValues: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Up to 8 core brand values, pillars, or personality traits (e.g. "Playful & Energetic", "Natural Ingredients")',
    },
    taglines: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Up to 6 official taglines, slogans, or signature brand phrases directly from the document',
    },
    keyProductsOrServices: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        'Up to 10 concrete flagship products, SKUs, flavor variants, service packages, or deliverables with brief detail',
    },
    visualAndPhotoGuidelines: {
      type: Type.STRING,
      description:
        'Actionable art direction summary covering photography style, lighting, props, logo usage dos/don-ts, packaging visual cues, and typography vibe',
    },
    keyFactsAndProofPoints: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        'Up to 10 concrete proof points, certifications, years in business, manufacturing standards, client achievements, or brand milestones from the document',
    },
    hasVisualIdentity: {
      type: Type.BOOLEAN,
      description:
        'True ONLY if the document explicitly defines brand colors/HEX codes, brandbook visual identity, or clearly branded slide/page color system',
    },
    extractedVisualIdentity: {
      type: Type.OBJECT,
      properties: {
        primaryColor: {
          type: Type.STRING,
          description: 'Primary dominant brand HEX color (#RRGGBB) — read exact HEX code from Brandbook if printed!',
        },
        secondaryColor: {
          type: Type.STRING,
          description: 'Secondary supporting brand HEX color (#RRGGBB)',
        },
        accentColor: {
          type: Type.STRING,
          description: 'Vibrant accent / highlight / CTA brand HEX color (#RRGGBB)',
        },
        textColor: {
          type: Type.STRING,
          description: 'High-contrast legible text HEX color (#RRGGBB) on top of primaryColor (e.g. #FFFFFF or #1A1A1A)',
        },
        fontStyle: {
          type: Type.STRING,
          description: 'Must be one of: "modern-sans", "editorial-serif", or "bold-promo"',
        },
        layoutStyle: {
          type: Type.STRING,
          description: 'Must be one of: "editorial-card", "minimal-frame", or "bold-split"',
        },
        detectedHandle: {
          type: Type.STRING,
          description: 'Official social media @handle if shown in the document, otherwise empty string ""',
        },
      },
      required: [
        'primaryColor',
        'secondaryColor',
        'accentColor',
        'textColor',
        'fontStyle',
        'layoutStyle',
        'detectedHandle',
      ],
    },
    extractionNotes: {
      type: Type.STRING,
      description:
        '1-2 concise sentences summarizing what was successfully extracted from the document and noting any missing sections (e.g. pricing or competitors not in PDF)',
    },
  },
  required: [
    'docTitle',
    'category',
    'brandName',
    'industryNiche',
    'productDetails',
    'usp',
    'targetAudience',
    'toneOfVoice',
    'competitors',
    'defaultLanguage',
    'brandStoryAndOverview',
    'brandValues',
    'taglines',
    'keyProductsOrServices',
    'visualAndPhotoGuidelines',
    'keyFactsAndProofPoints',
    'hasVisualIdentity',
    'extractedVisualIdentity',
    'extractionNotes',
  ],
};

export const contentEvidencePackSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    summary: {
      type: Type.STRING,
      description:
        '1-2 concise sentences summarizing the verified findings from the reference URL(s) and/or Google Search comparative data',
    },
    sourceUrlHighlights: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        'Up to 5 sharp key points, claims, news facts, or review highlights directly extracted from the provided reference URL(s). Return empty array if no reference URLs were provided.',
    },
    dataPoints: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          metricOrFact: {
            type: Type.STRING,
            description:
              'Exact verifiable statistic, benchmark, survey finding, or documented fact strictly present in the provided research text. NEVER invent numbers or percentages.',
          },
          comparisonContext: {
            type: Type.STRING,
            description:
              'Clear comparative takeaway (e.g. Before vs After, Method A vs Method B, or industry benchmark contrast) explaining why this data strengthens the content.',
          },
          sourceName: {
            type: Type.STRING,
            description:
              'Publisher, report, or domain name (e.g. "DataReportal Indonesia", "Kompas.com", "McKinsey")',
          },
          sourceUrl: {
            type: Type.STRING,
            description:
              'Exact source URL from the provided grounding sources list if available, otherwise empty string ""',
          },
          yearOrPeriod: {
            type: Type.STRING,
            description: 'Year or timeframe mentioned in the source (e.g. "2025", "Q4 2025", or empty string "")',
          },
        },
        required: ['metricOrFact', 'comparisonContext', 'sourceName', 'sourceUrl', 'yearOrPeriod'],
      },
      description:
        'Up to 5 verified statistical or comparative proof points strictly backed by the grounding research.',
    },
  },
  required: ['summary', 'sourceUrlHighlights', 'dataPoints'],
};

export const photoPromptDirectorSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    artDirectionSummary: {
      type: Type.STRING,
      description:
        '1-2 concise sentences explaining the overall visual direction, lighting, and brand color alignment for the poster/slide photography.',
    },
    concepts: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          conceptTitle: {
            type: Type.STRING,
            description: 'Short catchy concept name (e.g. "Warm Editorial Cafe · Ruang Teks Atas")',
          },
          moodAndComposition: {
            type: Type.STRING,
            description:
              'Concise explanation of camera framing, subject placement, and where negative space sits so poster text stays crisp.',
          },
          geminiPromptEn: {
            type: Type.STRING,
            description:
              'Complete, production-ready English image generation prompt optimized for Gemini Image / Google Flow. Includes subject, setting, camera/lens, natural lighting, brand color accents, exact aspect ratio instruction, negative space placement, and strict NO TEXT / NO LETTERS / NO WATERMARK constraint.',
          },
          geminiPromptId: {
            type: Type.STRING,
            description:
              'Complete, production-ready Bahasa Indonesia image generation prompt equivalent to geminiPromptEn, ready to paste in Gemini App.',
          },
          productAttachTip: {
            type: Type.STRING,
            description:
              'Practical tip on whether to attach a real product/brand photo in Gemini App before pasting this prompt (or empty string "" if pure background).',
          },
          recommendedCropFocus: {
            type: Type.STRING,
            description: 'Must be one of: "top", "center", or "bottom".',
          },
        },
        required: [
          'conceptTitle',
          'moodAndComposition',
          'geminiPromptEn',
          'geminiPromptId',
          'productAttachTip',
          'recommendedCropFocus',
        ],
      },
      description: 'Exactly 3 distinct, high-craft visual concepts for the user to choose from.',
    },
  },
  required: ['artDirectionSummary', 'concepts'],
};

export const articleToReelsSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    adaptationStrategy: {
      type: Type.STRING,
      description:
        '1-2 concise sentences explaining how the deep SEO article logic, evidence, and speaking style were distilled into the target short-form video duration.',
    },
    episodes: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          partNumber: {
            type: Type.INTEGER,
            description: '1 for single video, or 1, 2, 3 for 3-part series.',
          },
          partLabel: {
            type: Type.STRING,
            description:
              'Short role label such as "Video Intisari" or "Part 1 — Akar Masalah & Sudut Pandang".',
          },
          title: {
            type: Type.STRING,
            description: 'Punchy, clear cover title / episode title for Reels & TikTok.',
          },
          angleSummary: {
            type: Type.STRING,
            description: '1 crisp sentence summarizing the deep takeaway of this episode.',
          },
          estimatedDurationSec: {
            type: Type.INTEGER,
            description: 'Realistic spoken duration in seconds (close to target 45, 60, or 90).',
          },
          hookOptions: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description:
              'Exactly 3 spoken 0-3 second hook options: index 0 is the primary hook used in fullScriptMarkdown, indices 1 and 2 are sharp alternative spoken openings.',
          },
          fullScriptMarkdown: {
            type: Type.STRING,
            description:
              'Complete, teleprompter-ready spoken script using [HOOK], [BODY], [CTA] section markers, short breathable spoken lines (one thought per line), and 2-4 visual cues like [TEKS LAYAR: ...] or [B-ROLL: ...]. Do NOT include alternative hooks or meta notes inside this field.',
          },
          caption: {
            type: Type.STRING,
            description:
              'Concise, engaging Reels/TikTok caption summarizing the core value and inviting discussion.',
          },
          hashtags: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '5-8 relevant hashtags starting with #.',
          },
        },
        required: [
          'partNumber',
          'partLabel',
          'title',
          'angleSummary',
          'estimatedDurationSec',
          'hookOptions',
          'fullScriptMarkdown',
          'caption',
          'hashtags',
        ],
      },
      description: 'Exactly 1 episode for single-core mode, or exactly 3 connected episodes for series-3-part mode.',
    },
  },
  required: ['adaptationStrategy', 'episodes'],
};

export const bRollDirectorSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    estimatedTotalDurationSec: {
      type: Type.INTEGER,
      description: 'Total estimated or parsed duration of the video in seconds.',
    },
    pacingSummary: {
      type: Type.STRING,
      description:
        '1-2 concise sentences explaining the A-roll/B-roll visual rhythm and why these specific timestamps were chosen to maintain retention.',
    },
    slots: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          clipId: {
            type: Type.STRING,
            description: 'Sequential file identifier such as "BROLL_01", "BROLL_02", etc.',
          },
          startTime: {
            type: Type.STRING,
            description: 'Start timestamp in MM:SS format (e.g., "00:05").',
          },
          endTime: {
            type: Type.STRING,
            description: 'End timestamp in MM:SS format (e.g., "00:10").',
          },
          durationSec: {
            type: Type.INTEGER,
            description: 'Clip duration in seconds (typically 4 to 8 seconds for Google Flow).',
          },
          spokenAnchor: {
            type: Type.STRING,
            description:
              'Short verbatim excerpt of the spoken sentence happening at this exact timestamp so the editor knows where to drop the B-roll.',
          },
          visualIntent: {
            type: Type.STRING,
            description:
              'Short reason why B-roll enters here (e.g., visual proof, metaphor, breaking talking-head monotony).',
          },
          cameraMotion: {
            type: Type.STRING,
            description:
              'Concise camera movement direction (e.g., "Slow Dolly-In · Shallow DOF", "Smooth Top-Down Pan", "Subtle Handheld Close-Up").',
          },
          recommendedMode: {
            type: Type.STRING,
            description:
              'Strictly "text-to-video" (for atmospheric/metaphor B-roll) or "image-to-video" (when animating user real product/studio photo is safer).',
          },
          flowTextToVideoPromptEn: {
            type: Type.STRING,
            description:
              'Production-ready English Text-to-Video prompt for Google Flow (Veo) with subject, action, Indonesian people/setting by default if humans appear, camera movement, natural lighting, aspect ratio, and strict NO text / NO watermark instruction.',
          },
          flowImageToVideoPromptEn: {
            type: Type.STRING,
            description:
              'Production-ready English Image-to-Video (Frames to Video) motion prompt for Google Flow when user attaches their own real product/studio photo—focuses strictly on smooth camera motion, subtle ambient movement, and lighting without changing product shape.',
          },
          flowPromptId: {
            type: Type.STRING,
            description: 'Natural Bahasa Indonesia visual description equivalent to the Google Flow prompt.',
          },
          onScreenText: {
            type: Type.STRING,
            description: 'Punchy 2–5 word caption/headline overlay for CapCut/Premiere (or empty string if none).',
          },
          sfxSuggestion: {
            type: Type.STRING,
            description: 'Subtle sound design cue for CapCut/Premiere (e.g., "Soft whoosh", "Subtle pop", "Ambient room tone").',
          },
        },
        required: [
          'clipId',
          'startTime',
          'endTime',
          'durationSec',
          'spokenAnchor',
          'visualIntent',
          'cameraMotion',
          'recommendedMode',
          'flowTextToVideoPromptEn',
          'flowImageToVideoPromptEn',
          'flowPromptId',
          'onScreenText',
          'sfxSuggestion',
        ],
      },
      description: '4 to 8 high-impact, well-spaced B-roll cut-away slots matching the video length.',
    },
  },
  required: ['estimatedTotalDurationSec', 'pacingSummary', 'slots'],
};

export const photoToVideoPromptSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    photoAnalysis: {
      type: Type.STRING,
      description:
        '1-2 concise sentences accurately summarizing what is visible in the uploaded photo (subject, framing, lighting, foreground/background details) so the user knows the motion prompts are grounded in the actual image.',
    },
    concepts: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          conceptTitle: {
            type: Type.STRING,
            description:
              'Short, clear concept title (e.g., "Konsep 1 · Slow Dolly-In Halus & Aman").',
          },
          motionStyleLabel: {
            type: Type.STRING,
            description:
              'Concise camera/animation label (e.g., "Slow Push-In · Micro Light Shift").',
          },
          durationSec: {
            type: Type.INTEGER,
            description: 'Ideal clip length in seconds (5 to 8 seconds for Google Flow).',
          },
          whyItWorks: {
            type: Type.STRING,
            description:
              '1 crisp sentence explaining why this movement complements the exact composition of this photo without distorting the subject.',
          },
          flowPromptEn: {
            type: Type.STRING,
            description:
              'Production-ready English Image-to-Video ("Frames to Video") prompt for Google Flow (Veo). Describes smooth camera movement, natural ambient/subject micro-motion, lighting dynamics, aspect ratio, and explicit preservation of the reference frame subject/product/face without inventing random text or watermarks.',
          },
          flowPromptId: {
            type: Type.STRING,
            description:
              'Natural Bahasa Indonesia equivalent of flowPromptEn so the user can easily review every detail.',
          },
          audioSfxIdea: {
            type: Type.STRING,
            description:
              'Subtle ambient audio or SFX suggestion for Google Flow / CapCut (e.g., "Warm cafe ambience + soft whoosh").',
          },
          stabilityNote: {
            type: Type.STRING,
            description:
              'Brief practical tip for best results in Google Flow (e.g., "Pasang foto ini sebagai Start Frame di mode Frames to Video agar detail produk tetap utuh").',
          },
        },
        required: [
          'conceptTitle',
          'motionStyleLabel',
          'durationSec',
          'whyItWorks',
          'flowPromptEn',
          'flowPromptId',
          'audioSfxIdea',
          'stabilityNote',
        ],
      },
      description:
        'Exactly 3 distinct motion concepts tailored specifically to the uploaded photo: (1) Subtle & Safe, (2) Dynamic Cinematic, (3) Creative Reveal / Parallax.',
    },
  },
  required: ['photoAnalysis', 'concepts'],
};

export const characterDnaExtractSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    dnaPromptEn: {
      type: Type.STRING,
      description:
        'A dense, hyper-specific English visual identity paragraph (70-110 words) ready to paste verbatim into Gemini Imagen / Google Flow (Veo) to lock this exact person across scenes: ethnicity/nationality, apparent age range, face shape, skin tone, hair cut/part/texture/color, eyebrow/eye/nose/jawline traits, facial hair or glasses/accessories if present, and build. Exclude temporary background details.',
    },
    dnaSummaryId: {
      type: Type.STRING,
      description:
        'Ringkasan ciri fisik & karakter yang mudah dibaca dalam Bahasa Indonesia (2-3 kalimat) agar pengguna bisa mengecek apakah hasil pembacaan foto sudah akurat.',
    },
    wardrobeSignature: {
      type: Type.STRING,
      description:
        'Signature clothing style & color palette observed or best suited for visual continuity across scenes (English, 15-35 words, e.g., "minimalist warm espresso-brown overshirt over crisp off-white crew tee, subtle silver wristwatch").',
    },
    antiDriftRules: {
      type: Type.STRING,
      description:
        'Short English negative/preservation cues to prevent AI face morphing or drift (e.g., "strictly maintain exact facial proportions, eyebrow shape, hairstyle, skin tone, and glasses from reference; no Westernized face drift, no age shift, no sudden hairstyle changes").',
    },
    flowIngredientTip: {
      type: Type.STRING,
      description:
        '1-2 kalimat panduan praktis dalam Bahasa Indonesia tentang cara terbaik melampirkan foto referensi karakter ini di Google Flow (mode Ingredients to Video / Frames to Video) atau Gemini Image agar kemiripan maksimal.',
    },
  },
  required: [
    'dnaPromptEn',
    'dnaSummaryId',
    'wardrobeSignature',
    'antiDriftRules',
    'flowIngredientTip',
  ],
};

export const newsToContentSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    sourceTitle: {
      type: Type.STRING,
      description: 'Exact or cleanly normalized headline of the news article.',
    },
    sourceMediaName: {
      type: Type.STRING,
      description: 'Publisher or media outlet name (e.g. "realita.co", "Kompas.com", "Detik.com").',
    },
    publishedDateHint: {
      type: Type.STRING,
      description: 'Publication date or period mentioned in the article (e.g. "Desember 2026"), or empty string "" if unknown.',
    },
    factualSummary: {
      type: Type.STRING,
      description: '2-3 crisp factual sentences summarizing the real event/program strictly grounded in the news source.',
    },
    keyFacts: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '4-6 verified factual bullet points from the article (who, what, where, key quote/name, concrete impact). Zero fabricated stats.',
    },
    knowledgeDocDraft: {
      type: Type.OBJECT,
      properties: {
        title: {
          type: Type.STRING,
          description: 'Concise archival title for Brand Brain Knowledge Docs (e.g. "Liputan Media: Desa Junrejo Mandiri Kelola Sampah").',
        },
        summary: {
          type: Type.STRING,
          description: '2-3 sentences capturing the verified program/activity record for future brand campaigns.',
        },
        keyPoints: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: '3-5 archival highlights (program pillars, spokesperson/leader, community outcomes, media source).',
        },
      },
      required: ['title', 'summary', 'keyPoints'],
    },
    generatedContents: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          format: {
            type: Type.STRING,
            description:
              'Must strictly match one of the requested formats: "carousel", "reels_script", "feed_caption", "whatsapp_broadcast", or "article_summary".',
          },
          channel: {
            type: Type.STRING,
            description:
              'Target publishing channel (e.g. "Instagram Carousel", "Instagram Reels & TikTok", "Instagram & Facebook", "WhatsApp Grup Komunitas", "Website / Blog Organisasi").',
          },
          contentType: {
            type: Type.STRING,
            description:
              'Concise format label (e.g. "Carousel Slide (6 Slide)", "Script Video Pendek", "Caption Feed / Liputan", "Broadcast WhatsApp", "Artikel Ringkasan Kegiatan").',
          },
          mediaType: {
            type: Type.STRING,
            description: 'Must be one of: "carousel", "video", or "image".',
          },
          title: {
            type: Type.STRING,
            description: 'Punchy, clear content title ready for Content Queue.',
          },
          hook: {
            type: Type.STRING,
            description: 'Attention-grabbing opening hook tailored to the Brand Brain voice and news story.',
          },
          body: {
            type: Type.STRING,
            description:
              'Full ready-to-publish body text strictly following format rules: for "carousel" use "Slide 1 (Cover): ...\\n\\nSlide 2: ..." (5-7 slides); for "reels_script" use [HOOK], [BODY], [B-ROLL: ...], and [CTA] markers ready for Teleprompter; for "whatsapp_broadcast" use WhatsApp *bold* formatting, scannable bullets, and source link; for "feed_caption" and "article_summary" write clean, engaging paragraphs with polite source attribution when requested.',
          },
          cta: {
            type: Type.STRING,
            description: 'Clear call-to-action relevant to the community or organization.',
          },
          visualCue: {
            type: Type.STRING,
            description: 'Practical visual/photo/B-Roll suggestion using real documentation photos from the activity.',
          },
          hashtags: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '3-6 relevant hashtags without spaces (e.g. "#DesaJunrejo").',
          },
        },
        required: [
          'format',
          'channel',
          'contentType',
          'mediaType',
          'title',
          'hook',
          'body',
          'cta',
          'visualCue',
          'hashtags',
        ],
      },
    },
  },
  required: [
    'sourceTitle',
    'sourceMediaName',
    'publishedDateHint',
    'factualSummary',
    'keyFacts',
    'knowledgeDocDraft',
    'generatedContents',
  ],
};

export const youtubeToContentSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    sourceTitle: {
      type: Type.STRING,
      description: 'Exact or cleanly normalized title of the YouTube video.',
    },
    sourceChannelName: {
      type: Type.STRING,
      description: 'YouTube channel or creator name (e.g. "Raymond Chin", "Fellexandro Ruby").',
    },
    videoSummary: {
      type: Type.STRING,
      description:
        '2-3 crisp sentences summarizing the core educational lesson, framework, or tutorial taught in the YouTube video.',
    },
    keyTakeaways: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        '4-6 sharp, actionable key takeaways / tutorial steps strictly grounded in the video content. Zero fabricated claims.',
    },
    knowledgeDocDraft: {
      type: Type.OBJECT,
      properties: {
        title: {
          type: Type.STRING,
          description: 'Concise archival title for Brand Brain Knowledge Docs (e.g. "Rangkuman Video: Strategi Konten Edukasi").',
        },
        summary: {
          type: Type.STRING,
          description: '2-3 sentences capturing the core tutorial/framework for future brand campaigns.',
        },
        keyPoints: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: '3-5 archival highlights (core framework, actionable steps, key examples, source channel).',
        },
      },
      required: ['title', 'summary', 'keyPoints'],
    },
    generatedContents: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          format: {
            type: Type.STRING,
            description:
              'Must strictly match one of the requested formats: "carousel", "reels_script", "feed_caption", "whatsapp_broadcast", or "article_summary".',
          },
          channel: {
            type: Type.STRING,
            description:
              'Target publishing channel (e.g. "Instagram", "Instagram Reels & TikTok", "WhatsApp Grup Komunitas", "Website / Blog").',
          },
          contentType: {
            type: Type.STRING,
            description:
              'Concise format label (e.g. "Instagram Carousel (6 Slide)", "Script Video Pendek (45-60 dtk)", "Caption Edukasi Feed", "Broadcast WhatsApp", "Artikel Edukasi").',
          },
          mediaType: {
            type: Type.STRING,
            description: 'Must be one of: "carousel", "video", or "image".',
          },
          ideaGroupLabel: {
            type: Type.STRING,
            description:
              'Short topic tag when split into multiple ideas (e.g. "Ide 1: Kesalahan Umum", "Ide 2: Framework 3 Langkah", "Ide 3: Studi Kasus"), or concise angle tag in single mode.',
          },
          title: {
            type: Type.STRING,
            description: 'Punchy, curiosity-driven content title ready for Content Queue.',
          },
          hook: {
            type: Type.STRING,
            description: 'Attention-grabbing opening hook reframed in the active Brand Brain voice.',
          },
          body: {
            type: Type.STRING,
            description:
              'Full ready-to-publish body text strictly following format rules: for "carousel" use "Slide 1 (Cover): ...\\n\\nSlide 2: ..." (5-7 concise slides); for "reels_script" use [HOOK], [BODY], [B-ROLL: ...], and [CTA] markers ready for Teleprompter; for "whatsapp_broadcast" use WhatsApp *bold* formatting and scannable bullets; for "feed_caption" and "article_summary" write clean, engaging paragraphs with polite source channel attribution when requested.',
          },
          cta: {
            type: Type.STRING,
            description: 'Clear call-to-action aligned with the Brand Brain.',
          },
          visualCue: {
            type: Type.STRING,
            description: 'Practical visual/slide/B-Roll suggestion tailored for the brand.',
          },
          hashtags: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '3-6 relevant hashtags without spaces.',
          },
        },
        required: [
          'format',
          'channel',
          'contentType',
          'mediaType',
          'ideaGroupLabel',
          'title',
          'hook',
          'body',
          'cta',
          'visualCue',
          'hashtags',
        ],
      },
    },
  },
  required: [
    'sourceTitle',
    'sourceChannelName',
    'videoSummary',
    'keyTakeaways',
    'knowledgeDocDraft',
    'generatedContents',
  ],
};

export const brandConsistencyAuditSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    overallConsistencyScore: {
      type: Type.INTEGER,
      description: 'Overall periodic Brand Consistency & Campaign Alignment score from 0 to 100.',
    },
    healthStatus: {
      type: Type.STRING,
      description: 'Must be strictly one of: "SELARAS", "MULAI BERGESER", or "MELENCENG KRITIS".',
    },
    executiveSummary: {
      type: Type.STRING,
      description:
        '3-4 sharp executive sentences summarizing whether content execution, Value Proposition, posters, and Grid Feed visual identity stayed true to the active Brand Brain and Campaign brief during this period.',
    },
    fourPillars: {
      type: Type.OBJECT,
      properties: {
        campaignVsExecution: {
          type: Type.OBJECT,
          properties: {
            score: { type: Type.INTEGER, description: '0-100 score.' },
            status: {
              type: Type.STRING,
              description: 'Strictly "SELARAS", "MULAI BERGESER", or "MELENCENG KRITIS".',
            },
            diagnosis: {
              type: Type.STRING,
              description:
                'Concrete evaluation of whether multi-channel content stayed aligned with campaign positioning, core angle, funnel mix, and target audience.',
            },
            correctiveAction: {
              type: Type.STRING,
              description: 'Specific corrective instruction for the next period.',
            },
          },
          required: ['score', 'status', 'diagnosis', 'correctiveAction'],
        },
        valuePropositionAndEthics: {
          type: Type.OBJECT,
          properties: {
            score: { type: Type.INTEGER, description: '0-100 score.' },
            status: {
              type: Type.STRING,
              description: 'Strictly "SELARAS", "MULAI BERGESER", or "MELENCENG KRITIS".',
            },
            diagnosis: {
              type: Type.STRING,
              description:
                'Evaluation of USP retention, Value Proposition per segment sharpness, tone of voice adherence, forbidden/taboo words compliance, and ethics/BPOM guardrails.',
            },
            correctiveAction: {
              type: Type.STRING,
              description: 'Specific corrective instruction for copywriters/content leads.',
            },
          },
          required: ['score', 'status', 'diagnosis', 'correctiveAction'],
        },
        posterAndSilentSelling: {
          type: Type.OBJECT,
          properties: {
            score: { type: Type.INTEGER, description: '0-100 score.' },
            status: {
              type: Type.STRING,
              description: 'Strictly "SELARAS", "MULAI BERGESER", or "MELENCENG KRITIS".',
            },
            diagnosis: {
              type: Type.STRING,
              description:
                'Evaluation of poster/carousel hooks, Silent Selling clarity, offer/pricing proof, trust badges, and CTA consistency across executions.',
            },
            correctiveAction: {
              type: Type.STRING,
              description: 'Specific corrective instruction for poster/carousel designers.',
            },
          },
          required: ['score', 'status', 'diagnosis', 'correctiveAction'],
        },
        visualIdentityAndGridFeed: {
          type: Type.OBJECT,
          properties: {
            score: { type: Type.INTEGER, description: '0-100 score.' },
            status: {
              type: Type.STRING,
              description: 'Strictly "SELARAS", "MULAI BERGESER", or "MELENCENG KRITIS".',
            },
            diagnosis: {
              type: Type.STRING,
              description:
                'Evaluation of HEX color palette discipline, typography/layout hierarchy, logo/watermark consistency, and Instagram/TikTok Grid Feed visual harmony. If 0 screenshots were uploaded, honestly state that visual grid audit requires uploading Grid Feed screenshots.',
            },
            correctiveAction: {
              type: Type.STRING,
              description: 'Specific visual identity & grid feed guardrail for next period.',
            },
          },
          required: ['score', 'status', 'diagnosis', 'correctiveAction'],
        },
      },
      required: [
        'campaignVsExecution',
        'valuePropositionAndEthics',
        'posterAndSilentSelling',
        'visualIdentityAndGridFeed',
      ],
    },
    visualIdentityCheck: {
      type: Type.OBJECT,
      properties: {
        hasVisualSamples: {
          type: Type.BOOLEAN,
          description: 'True if at least 1 visual screenshot/poster was inspected, false if none.',
        },
        colorPaletteAlignment: {
          type: Type.STRING,
          description:
            'Assessment of how closely uploaded Grid Feed / posters match Brand Brain HEX palette (primary, secondary, accent), or honest note if no screenshots were uploaded.',
        },
        typographyAndLayoutAlignment: {
          type: Type.STRING,
          description:
            'Assessment of typography style, readability, and layout rhythm consistency across slides/feed.',
        },
        logoAndWatermarkConsistency: {
          type: Type.STRING,
          description:
            'Assessment of logo placement, watermark handle visibility, and brand recognition cues.',
        },
        gridFeedHarmonyVerdict: {
          type: Type.STRING,
          description:
            'Overall verdict on whether the feed looks cohesive and unmistakable as the client brand or fragmented/off-brand.',
        },
      },
      required: [
        'hasVisualSamples',
        'colorPaletteAlignment',
        'typographyAndLayoutAlignment',
        'logoAndWatermarkConsistency',
        'gridFeedHarmonyVerdict',
      ],
    },
    channelAlignmentBreakdown: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          channel: { type: Type.STRING, description: 'Channel name (e.g. Instagram, TikTok, SEO Blog, LinkedIn, Email).' },
          itemCount: { type: Type.INTEGER, description: 'Number of audited content items in this channel.' },
          status: {
            type: Type.STRING,
            description: 'Strictly "SELARAS", "MULAI BERGESER", or "MELENCENG KRITIS".',
          },
          note: {
            type: Type.STRING,
            description: 'Sharp 1-2 sentence alignment verdict for this channel.',
          },
        },
        required: ['channel', 'itemCount', 'status', 'note'],
      },
      description: 'Per-channel consistency breakdown for every channel present in the audited samples.',
    },
    driftFindings: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          area: {
            type: Type.STRING,
            description: 'Specific drift area (e.g. "Headline Poster", "Palet Warna Grid Feed", "Tone Copywriting", "Arah Funnel Campaign").',
          },
          severity: {
            type: Type.STRING,
            description: 'Strictly "Tinggi", "Sedang", or "Rendah".',
          },
          expectedStandard: {
            type: Type.STRING,
            description: 'What Brand Brain or Campaign Strategy specifies as the standard.',
          },
          observedExecution: {
            type: Type.STRING,
            description: 'Concrete deviation observed in the period content samples or uploaded screenshots.',
          },
          correctiveAction: {
            type: Type.STRING,
            description: 'Immediate actionable fix so the next period snaps back on-brand.',
          },
        },
        required: [
          'area',
          'severity',
          'expectedStandard',
          'observedExecution',
          'correctiveAction',
        ],
      },
      description: '3 to 6 concrete Brand Drift findings ranked from highest to lowest risk.',
    },
    nextPeriodActionPlan: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          role: {
            type: Type.STRING,
            description: 'Responsible role: "Strategist", "Copywriter", "Desainer", or "Tim Konten".',
          },
          action: {
            type: Type.STRING,
            description: 'Concrete, ready-to-assign next-month action item.',
          },
          impact: {
            type: Type.STRING,
            description: 'Expected impact on brand consistency, silent selling, or conversion.',
          },
        },
        required: ['role', 'action', 'impact'],
      },
      description: '4 to 6 prioritized corrective actions for the next period grouped by team role.',
    },
  },
  required: [
    'overallConsistencyScore',
    'healthStatus',
    'executiveSummary',
    'fourPillars',
    'visualIdentityCheck',
    'channelAlignmentBreakdown',
    'driftFindings',
    'nextPeriodActionPlan',
  ],
};

export const quickDailyStorySchema: Schema = {
  type: Type.OBJECT,
  properties: {
    storyTitle: {
      type: Type.STRING,
      description:
        'Short, catchy Content Queue title for this 4-frame Instagram Story package (max 70 chars).',
    },
    themeLabel: {
      type: Type.STRING,
      description:
        'Short label describing the angle used (e.g., "Polling Pilihan", "Kuis Mitos vs Fakta", "Diary Lapangan", "Tanya Jawab Q&A", "Soft CTA & Link").',
    },
    themeSummary: {
      type: Type.STRING,
      description:
        '1 concise sentence explaining the story hook and why followers will tap or reply to this daily Story series.',
    },
    bestPostWindow: {
      type: Type.STRING,
      description:
        'Recommended WIB posting window and brief reason (e.g., "Pagi 08:30 WIB · Cocok saat audiens cek Story sebelum aktivitas").',
    },
    uploadChecklist: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        '3 to 4 short, practical steps for uploading these 4 frames manually to Instagram Story and placing the native interactive stickers cleanly.',
    },
    frames: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          frameNumber: {
            type: Type.INTEGER,
            description: 'Sequential frame number from 1 to 4.',
          },
          role: {
            type: Type.STRING,
            description: 'Strictly "cover" for frame 1, "content" for frames 2 and 3, and "cta" for frame 4.',
          },
          kicker: {
            type: Type.STRING,
            description:
              'Short uppercase 2-4 word frame label (e.g. "STORY 01 · HOOK", "POLLING CEPAT", "DUEL PILIHAN", "TANYA JAWAB", "BACA LENGKAP").',
          },
          headline: {
            type: Type.STRING,
            description:
              'Punchy, mobile-readable headline for 9:16 Story (3 to 10 words, max 65 chars). For Poll/Quiz/Q&A frames, phrase as a crisp, engaging question.',
          },
          body: {
            type: Type.STRING,
            description:
              'Short supporting copy (1 crisp sentence, max 105 chars) that leaves plenty of breathing room for the native Instagram sticker below.',
          },
          recommendedLayout: {
            type: Type.STRING,
            description:
              'Strictly one of: "story-fact-quote", "story-poll-quiz", "story-versus", "story-qa", "story-teaser-link", or "story-diary".',
          },
          stickerHint: {
            type: Type.STRING,
            description:
              'Exact, ready-to-type native Instagram sticker instruction (e.g. "Stiker Poll: Kamu lebih suka mana? (Opsi A / Opsi B)" or "Stiker Quiz: Jawaban benar? A / B / C" or "Stiker Link: Baca panduan lengkap").',
          },
          photoCue: {
            type: Type.STRING,
            description:
              'Concrete 1-sentence suggestion for what real photo from Google Drive archive or phone camera fits this frame best.',
          },
          versusLabelA: {
            type: Type.STRING,
            description:
              'Only used when recommendedLayout is "story-versus": short top photo label (max 18 chars, e.g. "OPSI A · GUNUNG"). Empty string otherwise.',
          },
          versusLabelB: {
            type: Type.STRING,
            description:
              'Only used when recommendedLayout is "story-versus": short bottom photo label (max 18 chars, e.g. "OPSI B · PANTAI"). Empty string otherwise.',
          },
        },
        required: [
          'frameNumber',
          'role',
          'kicker',
          'headline',
          'body',
          'recommendedLayout',
          'stickerHint',
          'photoCue',
          'versusLabelA',
          'versusLabelB',
        ],
      },
      description: 'Exactly 4 sequential Instagram Story frames (Hook -> Interaksi -> Cerita/Bukti -> CTA/Link/DM).',
    },
  },
  required: [
    'storyTitle',
    'themeLabel',
    'themeSummary',
    'bestPostWindow',
    'uploadChecklist',
    'frames',
  ],
};

export const slidePhotoAutoMatchSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    strategyNote: {
      type: Type.STRING,
      description:
        '1 concise sentence explaining the visual progression chosen across all slides/frames.',
    },
    assignments: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          slideIndex: {
            type: Type.INTEGER,
            description: '0-based slide index matching the input slide list.',
          },
          fileId: {
            type: Type.STRING,
            description: 'Exact fileId chosen from the provided Google Drive photo candidates list.',
          },
          secondaryFileId: {
            type: Type.STRING,
            description:
              'Only if needsSecondaryPhoto is true for this slide: a second distinct fileId from the candidates list. Empty string otherwise.',
          },
          reason: {
            type: Type.STRING,
            description:
              'Short 1-sentence reason why this Google Drive photo matches this specific slide headline and role.',
          },
        },
        required: ['slideIndex', 'fileId', 'secondaryFileId', 'reason'],
      },
      description: 'Exactly one assignment entry per input slide, ordered from slideIndex 0 upward.',
    },
  },
  required: ['strategyNote', 'assignments'],
};

export const algorithmRadarSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    timeframeLabel: {
      type: Type.STRING,
      description: 'Short label for the timeframe covered (e.g. "Update 2025–2026 Terbaru").',
    },
    executiveSummary: {
      type: Type.STRING,
      description:
        '3-4 sharp, practical sentences summarizing the current algorithmic landscape of this platform and what matters most for creators/brands right now.',
    },
    boostedSignals: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '4 to 6 concrete ranking/distribution signals that are currently rewarded by the platform algorithm.',
    },
    decliningSignals: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '3 to 5 tactics or signals that are currently penalized, losing reach, or no longer effective.',
    },
    changes: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: {
            type: Type.STRING,
            description: 'Concise, clear title of the algorithm update, shift, or debunked myth.',
          },
          status: {
            type: Type.STRING,
            description:
              'Strictly one of: "official" (confirmed by platform leadership/official blog), "observation" (strong practitioner/creator data pattern), or "myth_debunked" (common belief explicitly refuted).',
          },
          signalDirection: {
            type: Type.STRING,
            description: 'Strictly one of: "boosted", "reduced", or "shifted".',
          },
          effectivePeriod: {
            type: Type.STRING,
            description: 'Approximate month/quarter/year when this update or trend took effect.',
          },
          summary: {
            type: Type.STRING,
            description: '2-3 clear sentences explaining what changed and how the platform evaluates it.',
          },
          brandImpact: {
            type: Type.STRING,
            description: 'Specific implication for the active Brand Brain (niche, target audience, formats).',
          },
          actionRule: {
            type: Type.STRING,
            description:
              '1 crisp, imperative, AI-injectable content rule (max 180 chars) that copywriters/creators should obey when making content for this platform.',
          },
          sourceLabel: {
            type: Type.STRING,
            description: 'Short source attribution label (e.g. "Instagram Creators / Adam Mosseri", "TikTok Newsroom", "Studi Buffer/Hootsuite").',
          },
        },
        required: [
          'title',
          'status',
          'signalDirection',
          'effectivePeriod',
          'summary',
          'brandImpact',
          'actionRule',
          'sourceLabel',
        ],
      },
      description: '4 to 6 high-impact verified updates, creator observations, and debunked myths.',
    },
    brandSpecificAdjustments: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '3 to 5 tailored practical adjustments specifically for the active Brand Brain.',
    },
    suggestedActiveRules: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        '4 to 6 short, crisp, imperative rules (each max 170 chars) ready to be saved into the Active Workspace Algorithm Playbook and automatically followed by AI content generators.',
    },
  },
  required: [
    'timeframeLabel',
    'executiveSummary',
    'boostedSignals',
    'decliningSignals',
    'changes',
    'brandSpecificAdjustments',
    'suggestedActiveRules',
  ],
};

export const competitorGapSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    competitorsAnalyzed: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Exact list of competitors or category benchmarks analyzed.',
    },
    marketOverview: {
      type: Type.STRING,
      description:
        '3-4 sharp sentences summarizing what competitors in this niche are currently flooding feeds with and where the clearest white space is.',
    },
    competitorPatterns: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          competitor: { type: Type.STRING, description: 'Competitor or benchmark name.' },
          dominantFormats: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '2 to 4 dominant content formats they rely on.',
          },
          mainAngles: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '2 to 4 main messaging angles or recurring promises they push.',
          },
          weaknessOrBlindspot: {
            type: Type.STRING,
            description: 'Concrete blindspot, overused cliché, or audience need they fail to address.',
          },
        },
        required: ['competitor', 'dominantFormats', 'mainAngles', 'weaknessOrBlindspot'],
      },
      description: '2 to 5 competitor pattern breakdowns.',
    },
    contentGaps: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING, description: 'Ready-to-use punchy content title for Content Queue.' },
          channel: {
            type: Type.STRING,
            description: 'Recommended channel (e.g. "Instagram", "TikTok", "LinkedIn", "SEO Blog").',
          },
          contentType: {
            type: Type.STRING,
            description: 'Concrete format (e.g. "Instagram Carousel (4:5)", "Reels / TikTok Video (30-45s)", "Instagram Story Series (9:16)", "Artikel SEO").',
          },
          angle: { type: Type.STRING, description: 'Distinctive differentiation angle tailored to the active Brand Brain.' },
          whyCompetitorsMissIt: {
            type: Type.STRING,
            description: 'Clear 1-2 sentence rationale explaining why competitors overlook this angle and why the audience cares.',
          },
          hook: { type: Type.STRING, description: 'Thumb-stopping opening hook line in the Brand Brain tone.' },
          outlinePoints: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '4 to 6 concrete slide/section outline points ready to turn into a full post.',
          },
          cta: { type: Type.STRING, description: 'Clear, natural CTA aligned with the brand mode.' },
        },
        required: [
          'title',
          'channel',
          'contentType',
          'angle',
          'whyCompetitorsMissIt',
          'hook',
          'outlinePoints',
          'cta',
        ],
      },
      description: '5 to 6 untapped Content Gap ideas ready for 1-click export to Content Queue.',
    },
  },
  required: ['competitorsAnalyzed', 'marketOverview', 'competitorPatterns', 'contentGaps'],
};

export const audienceVoiceSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    focusTopic: {
      type: Type.STRING,
      description: 'Short label summarizing the niche/topic researched.',
    },
    executiveSummary: {
      type: Type.STRING,
      description:
        '3-4 sharp sentences summarizing what the target audience is actively searching for, confused about, or debating right now.',
    },
    risingTopics: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '5 to 7 rising search topics, queries, or trending discussions in this niche.',
    },
    exactVocabulary: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        '6 to 10 exact natural Indonesian/target-language words, slang, or phrases real audiences actually type or say (NOT corporate jargon).',
    },
    voiceItems: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          questionOrPain: {
            type: Type.STRING,
            description: 'Real recurring audience question, doubt, or frustration.',
          },
          rawAudiencePhrase: {
            type: Type.STRING,
            description: 'Authentic verbatim-style quote of how the audience would ask or complain about this in comments/search/forums.',
          },
          intentType: {
            type: Type.STRING,
            description: 'Strictly one of: "Problem", "Comparison", "How-To", "Objection", or "Trend".',
          },
          recommendedFormat: {
            type: Type.STRING,
            description: 'Strictly one of: "Carousel", "Reels / TikTok", "IG Story Q&A", or "Artikel SEO".',
          },
          title: {
            type: Type.STRING,
            description: 'Ready-to-publish content title answering this exact audience voice.',
          },
          suggestedHook: {
            type: Type.STRING,
            description: 'Immediate hook mirroring the audience language.',
          },
          contentAngle: {
            type: Type.STRING,
            description: '2-3 crisp sentences outlining how the active Brand Brain should answer this uniquely and helpfully.',
          },
          cta: {
            type: Type.STRING,
            description: 'Natural, low-friction CTA tailored to the brand.',
          },
        },
        required: [
          'questionOrPain',
          'rawAudiencePhrase',
          'intentType',
          'recommendedFormat',
          'title',
          'suggestedHook',
          'contentAngle',
          'cta',
        ],
      },
      description: '6 to 8 high-intent audience voice findings ready for 1-click Content Queue conversion.',
    },
  },
  required: ['focusTopic', 'executiveSummary', 'risingTopics', 'exactVocabulary', 'voiceItems'],
};

export const facebookEditorialSummarySchema: Schema = {
  type: Type.OBJECT,
  properties: {
    headlineHook: {
      type: Type.STRING,
      description:
        'Compelling 1-line opening hook tailored for Facebook Page readers (curiosity + verified substance, zero clickbait).',
    },
    postCaption: {
      type: Type.STRING,
      description:
        'Ready-to-publish Facebook Page micro-editorial caption (120 to 210 words). Short breathable paragraphs, 3 to 5 crisp verified bullet highlights drawn strictly from the article, ends with a pointer to the first comment for the full article link and a warm discussion question. MUST NOT contain any external http/https URL inside the caption body.',
    },
    firstCommentText: {
      type: Type.STRING,
      description:
        'Ready-to-copy First Comment text for Facebook Page inviting readers to open the full article URL (must include the provided articleUrl or clean website/slug placeholder).',
    },
    discussionPrompt: {
      type: Type.STRING,
      description:
        'One crisp open-ended discussion question designed to spark organic Facebook comments.',
    },
    photoDirections: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        '1 to 3 concrete native photo/visual ideas to upload together with this Facebook Page post (never a bare link preview).',
    },
    suggestedBestTime: {
      type: Type.STRING,
      description: 'Recommended posting time window (e.g. "19:30 WIB" or "08:00 WIB").',
    },
    editorialNotes: {
      type: Type.STRING,
      description:
        '1-2 concise sentences explaining why this micro-editorial framing works well for Facebook Page organic reach & website traffic.',
    },
  },
  required: [
    'headlineHook',
    'postCaption',
    'firstCommentText',
    'discussionPrompt',
    'photoDirections',
    'suggestedBestTime',
    'editorialNotes',
  ],
};

export const threadsStorySchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description: 'Short, memorable internal draft title for Content Queue (max 70 characters).',
    },
    topicTag: {
      type: Type.STRING,
      description:
        'Exactly ONE clean Threads Topic Tag (1 to 3 words, NO # symbol, e.g. "Marketing UMKM", "Personal Branding", "Bisnis Digital").',
    },
    perspectiveUsed: {
      type: Type.STRING,
      description:
        'Brief label of voice perspective applied (e.g. "Personal Storytelling (Aku)" or "Cerita Kasus Praktisi").',
    },
    posts: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          role: {
            type: Type.STRING,
            description:
              'Short editorial beat label in Indonesian (e.g. "Hook Cerita", "Alur & Realita", "Konflik", "Titik Balik", "Pemantik Reply").',
          },
          text: {
            type: Type.STRING,
            description:
              'Single connected Threads post body strictly under 460 characters (hard max 500). Written in short, punchy, breathable sentences separated by blank lines. ZERO hashtags, ZERO numbering like "1/5" inside text, ZERO AI clichés.',
          },
        },
        required: ['role', 'text'],
      },
      description: 'Connected sequence of 3 to 7 Threads posts forming one cohesive micro-story.',
    },
    suggestedBestTime: {
      type: Type.STRING,
      description: 'Recommended WIB posting window for Threads (e.g. "07:30 WIB", "12:15 WIB", or "20:00 WIB").',
    },
    storyNotes: {
      type: Type.STRING,
      description:
        '1-2 concise sentences explaining why this hook, pacing, and closing question work well for Threads replies and dwell time.',
    },
  },
  required: ['title', 'topicTag', 'perspectiveUsed', 'posts', 'suggestedBestTime', 'storyNotes'],
};

export const AGENT_RESPONSE_SCHEMAS: Record<AgentKey, Schema> = {
  orchestrator: orchestratorBriefSchema,
  researcher: marketResearchSchema,
  copywriter: contentStrategySchema,
  ads: performanceAdsSchema,
  seo: seoContentSchema,
  analyst: campaignAnalysisSchema,
};






