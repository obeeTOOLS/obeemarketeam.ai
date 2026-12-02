import {
  Bookmark,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Heart,
  MessageCircle,
  Send,
  Smartphone,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  getBrandVisualIdentity,
  type ApprovalState,
  type BrandBrain,
  type ContentQueueItem,
} from '../shared/marketingTypes';

type PreviewPlatform = 'instagram_feed' | 'reels_tiktok' | 'linkedin';

interface SocialFeedPreviewModalProps {
  item: ContentQueueItem;
  brand: BrandBrain;
  canEdit: boolean;
  onSubmitReview?: (
    itemId: string,
    review: {
      approvalState: ApprovalState;
      reviewNotes: string;
      alsoPromoteStatus?: boolean;
    }
  ) => void;
  onCopyWhatsAppPackage: (item: ContentQueueItem) => void;
  onClose: () => void;
}

function inferDefaultPlatform(item: ContentQueueItem): PreviewPlatform {
  const ch = (item.channel || '').toLowerCase();
  if (item.videoUrl || ch.includes('tiktok') || ch.includes('reel')) {
    return 'reels_tiktok';
  }
  if (ch.includes('linkedin') || ch.includes('email') || ch.includes('blog')) {
    return 'linkedin';
  }
  return 'instagram_feed';
}

function resolveAccountHandle(brand: BrandBrain): string {
  const visual = getBrandVisualIdentity(brand);
  if (visual.watermarkHandle?.trim()) {
    return visual.watermarkHandle.trim().replace(/^@+/, '');
  }
  return brand.brandName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, 24) || 'brand';
}

export function SocialFeedPreviewModal({
  item,
  brand,
  canEdit,
  onSubmitReview,
  onCopyWhatsAppPackage,
  onClose,
}: SocialFeedPreviewModalProps) {
  const [platform, setPlatform] = useState<PreviewPlatform>(() => inferDefaultPlatform(item));
  const [slideIdx, setSlideIdx] = useState(0);
  const [reviewNotes, setReviewNotes] = useState(item.reviewNotes || '');
  const [copiedWa, setCopiedWa] = useState(false);

  const visual = useMemo(() => getBrandVisualIdentity(brand), [brand]);
  const handle = useMemo(() => resolveAccountHandle(brand), [brand]);

  const slides = useMemo(() => {
    if (Array.isArray(item.carouselImageUrls) && item.carouselImageUrls.length > 0) {
      return item.carouselImageUrls;
    }
    if (item.imageUrl) return [item.imageUrl];
    return [];
  }, [item.carouselImageUrls, item.imageUrl]);

  const activeSlideUrl = slides[Math.min(slideIdx, Math.max(0, slides.length - 1))];
  const collabNames = item.instagramCollaborators ?? [];

  const captionText =
    platform === 'reels_tiktok' && item.tiktokCaption?.trim()
      ? item.tiktokCaption.trim()
      : item.body;

  function triggerReview(nextState: ApprovalState) {
    if (!onSubmitReview) return;
    onSubmitReview(item.id, {
      approvalState: nextState,
      reviewNotes,
      alsoPromoteStatus: canEdit && nextState === 'approved',
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F1E33]/65 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`Pratinjau konten ${item.title}`}
    >
      <div className="bg-white border border-[#E6DFD5] rounded-2xl w-full max-w-4xl max-h-[92vh] overflow-y-auto shadow-xl">
        {/* Header */}
        <div className="px-6 py-4 bg-[#FAF6F0] border-b border-[#E6DFD5] flex flex-wrap items-center justify-between gap-3 sticky top-0 z-10">
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#1A7A62]">
              Pratinjau Tampilan HP · {item.brandName} · {item.channel}
            </div>
            <h2 className="text-base font-bold text-[#162A47] truncate">{item.title}</h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex items-center p-0.5 bg-white border border-[#DDD4C7] rounded-lg">
              {(
                [
                  { id: 'instagram_feed', label: 'IG Feed' },
                  { id: 'reels_tiktok', label: 'Reels / TikTok' },
                  { id: 'linkedin', label: 'LinkedIn / Teks' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPlatform(tab.id)}
                  className={`h-7 px-2.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    platform === tab.id
                      ? 'bg-[#162A47] text-white'
                      : 'text-[#475569] hover:text-[#162A47]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pratinjau"
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white border border-[#DDD4C7] text-[#475569] hover:text-[#162A47]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body Split: Mobile Preview + Client Approval Panel */}
        <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Phone Mockup */}
          <div className="lg:col-span-6 flex justify-center">
            {platform === 'instagram_feed' && (
              <div className="w-full max-w-[340px] bg-white border border-[#DDD4C7] rounded-2xl overflow-hidden shadow-sm">
                {/* IG Header */}
                <div className="px-3.5 py-2.5 flex items-center justify-between border-b border-[#F1ECE4]">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {visual.logoDataUrl ? (
                      <img
                        src={visual.logoDataUrl}
                        alt={brand.brandName}
                        className="w-8 h-8 rounded-full object-cover border border-[#E6DFD5] shrink-0"
                      />
                    ) : (
                      <div
                        className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                        style={{ backgroundColor: visual.primaryColor }}
                      >
                        {brand.brandName.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#0F172A] truncate">
                        {handle}
                        {collabNames.length > 0 && (
                          <span className="font-normal text-[#475569]">
                            {' '}
                            dan @{collabNames[0]}
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-[#64748B] truncate">
                        {item.scheduledFor ? `Jadwal: ${item.scheduledFor}` : item.contentType}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs text-[#64748B] font-mono">•••</span>
                </div>

                {/* IG Media Area */}
                <div className="relative bg-[#0F172A] aspect-[4/5] flex items-center justify-center overflow-hidden">
                  {activeSlideUrl ? (
                    <img
                      src={activeSlideUrl}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : item.videoUrl ? (
                    <video
                      src={item.videoUrl}
                      controls
                      muted
                      playsInline
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="p-6 text-center text-white/80 space-y-2">
                      <Smartphone className="w-8 h-8 mx-auto opacity-60" />
                      <div className="text-xs font-semibold">Belum ada poster atau video terpasang</div>
                    </div>
                  )}

                  {slides.length > 1 && (
                    <>
                      <div className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md bg-black/65 text-white font-mono text-[11px] tabular-nums">
                        {slideIdx + 1}/{slides.length}
                      </div>
                      {slideIdx > 0 && (
                        <button
                          type="button"
                          onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}
                          aria-label="Slide sebelumnya"
                          className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                      )}
                      {slideIdx < slides.length - 1 && (
                        <button
                          type="button"
                          onClick={() => setSlideIdx((i) => Math.min(slides.length - 1, i + 1))}
                          aria-label="Slide berikutnya"
                          className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      )}
                    </>
                  )}
                </div>

                {/* IG Action Bar */}
                <div className="px-3.5 pt-2.5 pb-1.5 flex items-center justify-between text-[#0F172A]">
                  <div className="flex items-center gap-3.5">
                    <Heart className="w-5 h-5" />
                    <MessageCircle className="w-5 h-5" />
                    <Send className="w-5 h-5" />
                  </div>
                  <Bookmark className="w-5 h-5" />
                </div>

                {/* IG Caption */}
                <div className="px-3.5 pb-4 text-xs text-[#0F172A] leading-relaxed whitespace-pre-wrap max-h-48 overflow-y-auto">
                  <span className="font-bold mr-1.5">{handle}</span>
                  {captionText}
                </div>
              </div>
            )}

            {platform === 'reels_tiktok' && (
              <div className="w-full max-w-[300px] bg-[#0B1220] border border-[#1E293B] rounded-[28px] overflow-hidden shadow-md relative aspect-[9/16] flex flex-col justify-end">
                {item.videoUrl ? (
                  <video
                    src={item.videoUrl}
                    poster={activeSlideUrl}
                    controls
                    muted
                    playsInline
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                ) : activeSlideUrl ? (
                  <img
                    src={activeSlideUrl}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center text-white/75 space-y-2">
                    <Smartphone className="w-8 h-8 opacity-60" />
                    <div className="text-xs font-semibold">
                      Belum ada video 9:16 atau cover terpasang
                    </div>
                  </div>
                )}

                <div className="relative z-10 p-4 pt-12 bg-gradient-to-t from-black/85 via-black/45 to-transparent text-white space-y-1.5 pointer-events-none">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold">@{handle}</span>
                    {collabNames.length > 0 && (
                      <span className="text-[11px] text-white/80">
                        · +@{collabNames[0]}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] leading-snug text-white/95 line-clamp-4 whitespace-pre-wrap">
                    {captionText}
                  </p>
                  {item.leadCtaKeyword && (
                    <div className="text-[11px] font-semibold text-[#5EEAD4]">
                      Lead CTA: Komen &ldquo;{item.leadCtaKeyword}&rdquo;
                    </div>
                  )}
                </div>
              </div>
            )}

            {platform === 'linkedin' && (
              <div className="w-full max-w-[380px] bg-white border border-[#DDD4C7] rounded-2xl overflow-hidden shadow-sm">
                <div className="px-4 py-3 flex items-center gap-2.5 border-b border-[#F1ECE4]">
                  <div
                    className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                    style={{ backgroundColor: visual.primaryColor }}
                  >
                    {brand.brandName.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#0F172A] truncate">
                      {brand.brandName}
                    </div>
                    <div className="text-[11px] text-[#64748B] truncate">
                      {item.channel} · {item.contentType}
                    </div>
                  </div>
                </div>
                <div className="p-4 text-xs text-[#1E293B] leading-relaxed whitespace-pre-wrap max-h-60 overflow-y-auto">
                  {captionText}
                </div>
                {activeSlideUrl && (
                  <img
                    src={activeSlideUrl}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className="w-full max-h-56 object-cover border-t border-[#E6DFD5]"
                  />
                )}
              </div>
            )}
          </div>

          {/* Right: Approval & Client Review Panel */}
          <div className="lg:col-span-6 space-y-4">
            <div className="p-4 bg-[#FAF6F0] border border-[#E6DFD5] rounded-xl space-y-2">
              <div className="text-xs font-bold text-[#162A47]">Ringkasan Status Konten</div>
              <div className="text-xs text-[#475569] space-y-1">
                <div>
                  Status Pipeline: <strong className="text-[#162A47]">{item.status}</strong> · Revisi{' '}
                  <span className="font-mono tabular-nums">{item.revisionCount}</span>
                </div>
                <div>
                  Jadwal Tayang:{' '}
                  <strong className="font-mono tabular-nums text-[#162A47]">
                    {item.scheduledFor || 'Belum dijadwalkan'}
                    {item.scheduledTime ? ` · ${item.scheduledTime} WIB` : ''}
                  </strong>
                </div>
                <div>
                  Status Persetujuan:{' '}
                  <strong
                    className={
                      item.approvalState === 'approved'
                        ? 'text-[#1A7A62]'
                        : item.approvalState === 'changes_requested'
                          ? 'text-[#DF5B42]'
                          : item.approvalState === 'pending_review'
                            ? 'text-[#D26D14]'
                            : 'text-[#64748B]'
                    }
                  >
                    {item.approvalState === 'approved'
                      ? 'Disetujui'
                      : item.approvalState === 'changes_requested'
                        ? 'Perlu Revisi'
                        : item.approvalState === 'pending_review'
                          ? 'Menunggu Review Klien'
                          : 'Belum Direview'}
                  </strong>
                  {item.reviewedBy && (
                    <span className="text-[#64748B]"> · oleh {item.reviewedBy}</span>
                  )}
                </div>
              </div>
            </div>

            {onSubmitReview && (
              <div className="p-4 bg-white border border-[#E6DFD5] rounded-xl space-y-3">
                <div>
                  <label
                    htmlFor="preview-review-notes"
                    className="block text-xs font-bold text-[#162A47] mb-1"
                  >
                    Catatan Review / Feedback Klien
                  </label>
                  <textarea
                    id="preview-review-notes"
                    rows={4}
                    maxLength={2000}
                    value={reviewNotes}
                    onChange={(e) => setReviewNotes(e.target.value)}
                    placeholder="Tulis catatan revisi (mis. ganti CTA, ubah kalimat pembuka, atau ACC langsung)..."
                    className="w-full p-3 text-xs text-[#162A47] bg-[#FAF6F0]/60 border border-[#DDD4C7] rounded-lg focus:bg-white focus:border-[#1A7A62] focus:outline-none leading-relaxed"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => triggerReview('approved')}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg whitespace-nowrap"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Setujui Konten (ACC)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => triggerReview('changes_requested')}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-[#DF5B42] bg-[#FEF2F0] hover:bg-[#FDE4DF] border border-[#DF5B42]/35 rounded-lg whitespace-nowrap"
                  >
                    <span>Minta Revisi</span>
                  </button>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => triggerReview('pending_review')}
                      className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold text-[#162A47] bg-[#FAF6F0] hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-lg whitespace-nowrap"
                    >
                      <span>Tandai Menunggu Review</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="p-4 bg-[#FAF6F0] border border-[#E6DFD5] rounded-xl flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-[#475569]">
                <div className="font-bold text-[#162A47]">Kirim ke WhatsApp Klien?</div>
                <div>Salin ringkasan rapi (judul, jadwal, link media &amp; caption) untuk persetujuan cepat via WA.</div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onCopyWhatsAppPackage(item);
                  setCopiedWa(true);
                  setTimeout(() => setCopiedWa(false), 1800);
                }}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#162A47] hover:bg-[#1E3A63] rounded-lg whitespace-nowrap shrink-0"
              >
                {copiedWa ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#5EEAD4]" />
                    <span>Tersalin untuk WA!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Salin Paket WA</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
