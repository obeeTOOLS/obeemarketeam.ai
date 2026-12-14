import {
  doc,
  onSnapshot,
  serverTimestamp,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import type { ContentQueueItem, QueueVisualDraft } from '../shared/marketingTypes';

export interface ParsedMobileHandoffTarget {
  workspaceId: string;
  itemId: string;
}

export interface HandoffImageAsset {
  index: number;
  label: string;
  url: string;
  filename: string;
  stickerHint?: string;
}

export interface HandoffStickerItem {
  frameNumber: number;
  headline: string;
  stickerHint: string;
}

const VALID_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;

export function isValidHandoffId(id: string): boolean {
  return VALID_ID_RE.test(id);
}

export function buildMobileHandoffUrl(workspaceId: string, itemId: string): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const pathname = typeof window !== 'undefined' ? window.location.pathname : '/';
  const params = new URLSearchParams();
  params.set('handoffWorkspace', workspaceId);
  params.set('handoffItem', itemId);
  return `${origin}${pathname}?${params.toString()}`;
}

export function parseMobileHandoffParams(search: string): ParsedMobileHandoffTarget | null {
  try {
    const params = new URLSearchParams(search);
    const workspaceId = (params.get('handoffWorkspace') || '').trim();
    const itemId = (params.get('handoffItem') || '').trim();
    if (isValidHandoffId(workspaceId) && isValidHandoffId(itemId)) {
      return { workspaceId, itemId };
    }
  } catch {
    // ignore malformed search
  }
  return null;
}

function isSafeMediaUrl(url: unknown): url is string {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/api/media/') ||
    /^data:image\/(png|jpeg|jpg|webp);base64,/i.test(trimmed)
  );
}

export function isStoryQueueItem(item: ContentQueueItem): boolean {
  const combined = `${item.channel || ''} ${item.contentType || ''}`.toLowerCase();
  if (combined.includes('story') || combined.includes('stories')) return true;
  if (item.imageAspectRatio === '9:16' && (item.carouselImageUrls?.length ?? 0) > 1) return true;
  if (item.visualDraft?.carousel?.aspectRatio === '9:16') return true;
  return false;
}

export function extractHandoffImages(item: ContentQueueItem): HandoffImageAsset[] {
  const story = isStoryQueueItem(item);
  const slug = (item.title || item.brandName || 'marketeam')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32) || 'konten';

  const draftSlides = item.visualDraft?.carousel?.slides ?? [];
  const urls: string[] = [];
  if (Array.isArray(item.carouselImageUrls) && item.carouselImageUrls.length > 0) {
    for (const u of item.carouselImageUrls) {
      if (isSafeMediaUrl(u)) urls.push(u.trim());
    }
  }
  if (urls.length === 0 && isSafeMediaUrl(item.imageUrl)) {
    urls.push(item.imageUrl.trim());
  }

  return urls.map((url, idx) => {
    const num = String(idx + 1).padStart(2, '0');
    const prefix = story ? 'Frame' : urls.length > 1 ? 'Slide' : 'Poster';
    const stickerHint = draftSlides[idx]?.storyStickerHint?.trim() || undefined;
    return {
      index: idx,
      label: `${prefix} ${num}`,
      url,
      filename: `${slug}_${prefix.toLowerCase()}_${num}.jpg`,
      stickerHint,
    };
  });
}

export function extractHandoffStickers(item: ContentQueueItem): HandoffStickerItem[] {
  const slides = item.visualDraft?.carousel?.slides ?? [];
  const fromDraft: HandoffStickerItem[] = [];
  slides.forEach((s, idx) => {
    const hint = s.storyStickerHint?.trim();
    if (hint) {
      fromDraft.push({
        frameNumber: idx + 1,
        headline: s.headline?.trim() || `Frame 0${idx + 1}`,
        stickerHint: hint,
      });
    }
  });
  if (fromDraft.length > 0) return fromDraft;

  // Fallback: parse [STIKER IG: ...] markers from body text
  const rawBody = item.body || '';
  const matches = Array.from(rawBody.matchAll(/\[(?:STIKER\s*IG|STICKER)\s*:\s*([^\]]+)\]/gi));
  return matches.map((m, idx) => ({
    frameNumber: idx + 1,
    headline: `Frame 0${idx + 1}`,
    stickerHint: m[1].trim(),
  }));
}

export function extractCleanCaptionForCopy(item: ContentQueueItem): string {
  const raw = (item.body || '').trim();
  if (!raw) return item.title || '';
  // Strip internal production checklist block if present so user copies clean publish text
  return raw.replace(/\n*CHECKLIST UPLOAD MANUAL IG STORY:[\s\S]*$/i, '').trim();
}

export function subscribeHandoffQueueItem(
  workspaceId: string,
  itemId: string,
  onData: (item: ContentQueueItem | null) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const ref = doc(db, 'workspaces', workspaceId, 'queue', itemId);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const d = snap.data() as Record<string, unknown>;
      const updatedAtField = d.updatedAt as { toDate?: () => Date } | string | undefined;
      const updatedAtIso =
        typeof updatedAtField === 'string'
          ? updatedAtField
          : typeof updatedAtField?.toDate === 'function'
            ? updatedAtField.toDate().toISOString()
            : new Date().toISOString();

      const mapped: ContentQueueItem = {
        id: String(d.id || snap.id),
        campaignId: typeof d.campaignId === 'string' ? d.campaignId : undefined,
        brandName: String(d.brandName || ''),
        title: String(d.title || ''),
        agentSource: (d.agentSource as ContentQueueItem['agentSource']) || 'copywriter',
        channel: String(d.channel || 'Instagram'),
        contentType: String(d.contentType || 'Post'),
        body: String(d.body || ''),
        metadataSummary: String(d.metadataSummary || ''),
        status: (d.status as ContentQueueItem['status']) || 'Draft',
        scheduledFor: String(d.scheduledFor || ''),
        scheduledTime: typeof d.scheduledTime === 'string' ? d.scheduledTime : undefined,
        publishedAt: typeof d.publishedAt === 'string' ? d.publishedAt : undefined,
        publishedUrl: typeof d.publishedUrl === 'string' ? d.publishedUrl : undefined,
        mediaType: d.mediaType as ContentQueueItem['mediaType'],
        videoUrl: typeof d.videoUrl === 'string' ? d.videoUrl : undefined,
        imageUrl: typeof d.imageUrl === 'string' ? d.imageUrl : undefined,
        carouselImageUrls: Array.isArray(d.carouselImageUrls)
          ? (d.carouselImageUrls.filter((x): x is string => typeof x === 'string'))
          : undefined,
        imageAspectRatio: d.imageAspectRatio as ContentQueueItem['imageAspectRatio'],
        visualDraft:
          d.visualDraft && typeof d.visualDraft === 'object'
            ? (d.visualDraft as QueueVisualDraft)
            : undefined,
        tiktokCaption: typeof d.tiktokCaption === 'string' ? d.tiktokCaption : undefined,
        revisionCount: typeof d.revisionCount === 'number' ? d.revisionCount : 0,
        updatedAt: updatedAtIso,
      };
      onData(mapped);
    },
    (err) => {
      onError?.(err);
    }
  );
}

export async function markHandoffQueueItemPublished(
  workspaceId: string,
  itemId: string
): Promise<void> {
  const path = `workspaces/${workspaceId}/queue/${itemId}`;
  const ref = doc(db, 'workspaces', workspaceId, 'queue', itemId);
  try {
    await updateDoc(ref, {
      status: 'Published',
      publishedAt: new Date().toISOString(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// --- Zero-dependency Pure TypeScript Uncompressed ZIP (STORE method) Builder ---
// Produces a standard .zip archive compatible with macOS, Windows, iOS Files, and Android.

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function computeCrc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export interface ZipEntryInput {
  filename: string;
  data: Uint8Array;
}

export function buildStoredZipBlob(entries: ZipEntryInput[]): Blob {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  const now = new Date();
  const dosTime =
    ((now.getHours() & 0x1f) << 11) |
    ((now.getMinutes() & 0x3f) << 5) |
    ((now.getSeconds() >> 1) & 0x1f);
  const dosDate =
    (((Math.max(1980, now.getFullYear()) - 1980) & 0x7f) << 9) |
    (((now.getMonth() + 1) & 0x0f) << 5) |
    (now.getDate() & 0x1f);

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.filename);
    const data = entry.data;
    const crc = computeCrc32(data);

    // Local file header (30 bytes + filename)
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true); // signature
    lv.setUint16(4, 20, true); // version needed
    lv.setUint16(6, 0x0800, true); // UTF-8 flag
    lv.setUint16(8, 0, true); // compression: STORE (0)
    lv.setUint16(10, dosTime, true);
    lv.setUint16(12, dosDate, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, data);

    // Central directory header (46 bytes + filename)
    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true); // signature
    cv.setUint16(4, 20, true); // version made by
    cv.setUint16(6, 20, true); // version needed
    cv.setUint16(8, 0x0800, true); // UTF-8 flag
    cv.setUint16(10, 0, true); // STORE
    cv.setUint16(12, dosTime, true);
    cv.setUint16(14, dosDate, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + data.length;
  }

  const centralSize = centralParts.reduce((sum, p) => sum + p.length, 0);
  const endRecord = new Uint8Array(22);
  const ev = new DataView(endRecord.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  return new Blob(
    [
      ...(localParts as BlobPart[]),
      ...(centralParts as BlobPart[]),
      endRecord as BlobPart,
    ],
    { type: 'application/zip' }
  );
}

export async function downloadHandoffZipBundle(item: ContentQueueItem): Promise<number> {
  const images = extractHandoffImages(item);
  const entries: ZipEntryInput[] = [];
  const encoder = new TextEncoder();

  // Include clean caption + native IG sticker guide text file
  const stickers = extractHandoffStickers(item);
  const captionText = extractCleanCaptionForCopy(item);
  const guideLines = [
    `JUDUL: ${item.title}`,
    `BRAND: ${item.brandName}`,
    `KANAL: ${item.channel} (${item.contentType})`,
    '',
    '=== CAPTION / NASKAH SIAP TEMPEL ===',
    captionText,
  ];
  if (stickers.length > 0) {
    guideLines.push('', '=== CATATAN STIKER NATIVE IG STORY ===');
    for (const s of stickers) {
      guideLines.push(`Frame 0${s.frameNumber} (${s.headline}): ${s.stickerHint}`);
    }
  }
  entries.push({
    filename: '00_caption_dan_stiker.txt',
    data: encoder.encode(guideLines.join('\n')),
  });

  let imageCount = 0;
  for (const img of images) {
    try {
      const res = await fetch(img.url);
      if (!res.ok) continue;
      const buf = new Uint8Array(await res.arrayBuffer());
      entries.push({
        filename: img.filename,
        data: buf,
      });
      imageCount += 1;
    } catch {
      // skip unreachable image
    }
  }

  const zipBlob = buildStoredZipBlob(entries);
  const slug =
    (item.title || item.brandName || 'marketeam')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 36) || 'paket-konten';

  const objectUrl = URL.createObjectURL(zipBlob);
  const a = document.createElement('a');
  a.href = objectUrl;
  a.download = `MARKETEAM_${slug}.zip`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
  return imageCount;
}
