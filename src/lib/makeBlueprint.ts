import { exportJsonFile } from './exporters';

export type MakeBlueprintMode = 'multi_brand' | 'single_brand';

interface MakeFilterCondition {
  a: string;
  b?: string;
  o: string;
}

function buildBrandFilterCondition(brandName: string): MakeFilterCondition {
  return {
    a: '{{1.brandName}}',
    b: brandName,
    o: 'text:equal:ci',
  };
}

export function buildMakeScenarioBlueprint(params: {
  brandName: string;
  mode: MakeBlueprintMode;
}): Record<string, unknown> {
  const safeBrand = params.brandName.trim() || 'Marketeam Brand';
  const includeBrandFilter = params.mode === 'multi_brand';
  const brandSuffix = includeBrandFilter ? ` — ${safeBrand}` : '';

  const photoConditions: MakeFilterCondition[] = [
    ...(includeBrandFilter ? [buildBrandFilterCondition(safeBrand)] : []),
    { a: '{{2.channel}}', b: 'Instagram', o: 'text:equal:ci' },
    { a: '{{2.imageUrl}}', o: 'exist' },
    { a: '{{2.isVideo}}', b: 'false', o: 'boolean:equal' },
    { a: '{{2.isCarousel}}', b: 'false', o: 'boolean:equal' },
  ];

  const carouselConditions: MakeFilterCondition[] = [
    ...(includeBrandFilter ? [buildBrandFilterCondition(safeBrand)] : []),
    { a: '{{2.channel}}', b: 'Instagram', o: 'text:equal:ci' },
    { a: '{{2.isCarousel}}', b: 'true', o: 'boolean:equal' },
  ];

  const reelsConditions: MakeFilterCondition[] = [
    ...(includeBrandFilter ? [buildBrandFilterCondition(safeBrand)] : []),
    { a: '{{2.publishToInstagramReels}}', b: 'true', o: 'boolean:equal' },
    { a: '{{2.videoUrl}}', o: 'exist' },
  ];

  return {
    name: includeBrandFilter
      ? `Marketeam AI Auto-Publish (Multi-Brand: ${safeBrand})`
      : `Marketeam AI Auto-Publish (1 Akun: ${safeBrand})`,
    flow: [
      {
        id: 1,
        module: 'gateway:CustomWebHook',
        version: 1,
        parameters: {},
        mapper: {},
        metadata: {
          designer: { x: 0, y: 0 },
          restore: {
            parameters: {
              hook: {
                label: `Marketeam AI Webhook (${safeBrand})`,
              },
            },
          },
          expect: [],
        },
      },
      {
        id: 2,
        module: 'builtin:BasicFeeder',
        version: 1,
        parameters: {},
        mapper: {
          array: '{{1.items}}',
        },
        metadata: {
          designer: { x: 300, y: 0 },
          restore: {},
        },
      },
      {
        id: 3,
        module: 'builtin:BasicRouter',
        version: 1,
        mapper: null,
        metadata: {
          designer: { x: 600, y: 0 },
        },
        routes: [
          {
            flow: [
              {
                id: 4,
                module: 'instagram-business:createPhotoPost',
                version: 1,
                parameters: {},
                filter: {
                  name: `Foto Tunggal${brandSuffix}`,
                  conditions: [photoConditions],
                },
                mapper: {
                  photo_url: '{{2.imageUrl}}',
                  caption: '{{2.body}}',
                },
                metadata: {
                  designer: { x: 960, y: -220 },
                  restore: {},
                },
              },
            ],
          },
          {
            flow: [
              {
                id: 5,
                module: 'instagram-business:createCarouselPost',
                version: 1,
                parameters: {},
                filter: {
                  name: `Carousel Multi-Slide${brandSuffix}`,
                  conditions: [carouselConditions],
                },
                mapper: {
                  files: '{{2.carouselAttachments}}',
                  caption: '{{2.body}}',
                },
                metadata: {
                  designer: { x: 960, y: 0 },
                  restore: {},
                },
              },
            ],
          },
          {
            flow: [
              {
                id: 6,
                module: 'instagram-business:createReelPost',
                version: 1,
                parameters: {},
                filter: {
                  name: `Instagram Reels${brandSuffix}`,
                  conditions: [reelsConditions],
                },
                mapper: {
                  video_url: '{{2.videoUrl}}',
                  caption: '{{2.body}}',
                  share_to_feed: true,
                },
                metadata: {
                  designer: { x: 960, y: 220 },
                  restore: {},
                },
              },
            ],
          },
        ],
      },
    ],
    metadata: {
      instant: true,
      version: 1,
      scenario: {
        roundtrips: 1,
        maxErrors: 3,
        autoCommit: true,
        autoCommitTriggerLast: true,
        sequential: false,
        confidential: false,
        dataloss: false,
        dlq: false,
        freshVariables: false,
      },
      designer: {
        orphans: [],
      },
      zone: 'eu1.make.com',
    },
  };
}

export function downloadMakeScenarioBlueprint(params: {
  brandName: string;
  mode: MakeBlueprintMode;
}): string {
  const blueprint = buildMakeScenarioBlueprint(params);
  const slug =
    params.brandName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'brand';
  const modeSlug = params.mode === 'multi_brand' ? 'multi-brand' : '1-akun';
  const filename = `marketeam-make-blueprint-${slug}-${modeSlug}.json`;
  exportJsonFile(blueprint, filename);
  return filename;
}
