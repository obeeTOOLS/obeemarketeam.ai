import {
  Check,
  ChevronDown,
  ExternalLink,
  Lock,
  MessageCircle,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useState } from 'react';
import {
  AI_CREDIT_WEIGHT_GUIDE,
  buildWhatsAppUpgradeUrl,
  formatIdr,
  formatShortIdDate,
  type PaidPlanId,
  type SaasBillingConfig,
  type SubscriptionAccessEvaluation,
} from '../shared/saasTypes';

interface SubscriptionUpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  access: SubscriptionAccessEvaluation;
  billingConfig: SaasBillingConfig;
  userEmail: string;
  reasonMessage?: string | null;
  onSignInGoogle?: () => void;
}

const PAID_TIERS: PaidPlanId[] = ['starter', 'pro', 'agency'];

export function SubscriptionUpgradeModal({
  isOpen,
  onClose,
  access,
  billingConfig,
  userEmail,
  reasonMessage,
  onSignInGoogle,
}: SubscriptionUpgradeModalProps) {
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [showCreditGuide, setShowCreditGuide] = useState(false);

  if (!isOpen) return null;

  const isSignedOut = !userEmail;
  const cycleLabel = billingCycle === 'yearly' ? 'Tahunan' : 'Bulanan';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#0F172A]/65 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upgrade-modal-title"
    >
      <div className="w-full max-w-5xl max-h-[92vh] bg-[#FAF6F0] border border-[#E6DFD5] rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 bg-white border-b border-[#E6DFD5] flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#1A7A62]">
              Paket Berlangganan Marketeam AI
            </div>
            <h2
              id="upgrade-modal-title"
              className="text-lg sm:text-xl font-bold text-[#162A47] mt-0.5 leading-snug"
            >
              Pilih Paket Sesuai Skala Produksi Konten Anda
            </h2>
            <p className="text-xs text-[#64748B] mt-1">
              {isSignedOut ? (
                <span>Masuk dengan Google untuk memulai Trial Gratis 7 hari (10 Kredit AI).</span>
              ) : (
                <span>
                  Akun aktif: <strong className="text-[#162A47]">{userEmail}</strong> · Paket:{' '}
                  <strong className="text-[#162A47]">{access.planLabel}</strong>
                  {!access.isSuperAdmin && (
                    <>
                      {' '}
                      · Sisa kredit:{' '}
                      <strong className="font-mono tabular-nums text-[#162A47]">
                        {access.remainingCredits}/{access.monthlyCreditLimit}
                      </strong>
                      {access.expiresAtIso && (
                        <>
                          {' '}
                          · s.d.{' '}
                          <strong className="font-mono tabular-nums text-[#162A47]">
                            {formatShortIdDate(access.expiresAtIso)}
                          </strong>
                        </>
                      )}
                    </>
                  )}
                </span>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal paket"
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-[#DDD4C7] bg-white text-[#475569] hover:text-[#162A47] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {/* Specific Lock / Limit Banner */}
          {(reasonMessage || access.isLocked) && (
            <div className="p-3.5 bg-[#FEF2F0] border border-[#DF5B42]/40 rounded-xl flex items-start gap-3">
              <Lock className="w-4 h-4 text-[#B91C1C] shrink-0 mt-0.5" />
              <div className="text-xs text-[#7F1D1D] space-y-0.5">
                <div className="font-bold">
                  {access.isLocked ? access.lockTitle : 'Batas Paket atau Kuota AI Tercapai'}
                </div>
                <p className="leading-relaxed">
                  {reasonMessage || access.lockDescription}
                </p>
              </div>
            </div>
          )}

          {isSignedOut && onSignInGoogle && (
            <div className="p-4 bg-white border border-[#E6DFD5] rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs text-[#475569]">
                <strong className="text-[#162A47]">Belum masuk dengan akun Google?</strong> Login
                sekarang untuk langsung mengaktifkan <strong>Trial Gratis 7 Hari (10 Kredit AI)</strong>{' '}
                tanpa kartu kredit.
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSignInGoogle();
                }}
                className="h-9 px-4 text-xs font-semibold text-white bg-[#162A47] hover:bg-[#1E385D] rounded-lg whitespace-nowrap shrink-0"
              >
                Masuk Google &amp; Mulai Trial
              </button>
            </div>
          )}

          {/* Billing Cycle Toggle & Announcement */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="inline-flex items-center p-1 bg-white border border-[#E6DFD5] rounded-lg self-start">
              <button
                type="button"
                onClick={() => setBillingCycle('monthly')}
                className={`h-8 px-3.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  billingCycle === 'monthly'
                    ? 'bg-[#162A47] text-white'
                    : 'text-[#475569] hover:text-[#162A47]'
                }`}
              >
                Bulanan (30 Hari)
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle('yearly')}
                className={`h-8 px-3.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  billingCycle === 'yearly'
                    ? 'bg-[#1A7A62] text-white'
                    : 'text-[#475569] hover:text-[#162A47]'
                }`}
              >
                Tahunan · Hemat 2 Bulan
              </button>
            </div>

            {billingConfig.announcementNote && (
              <p className="text-xs text-[#475569] max-w-md sm:text-right">
                {billingConfig.announcementNote}
              </p>
            )}
          </div>

          {/* 3 Tier Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
            {PAID_TIERS.map((tierId) => {
              const plan = billingConfig.plans[tierId];
              const isPopular = tierId === 'pro';
              const isCurrentPlan = !access.isSuperAdmin && access.planId === tierId && !access.isLocked;
              const priceIdr =
                billingCycle === 'yearly' ? plan.yearlyPriceIdr : plan.monthlyPriceIdr;
              const mayarUrl =
                billingCycle === 'yearly' ? plan.mayarYearlyUrl : plan.mayarMonthlyUrl;
              const lynkUrl =
                billingCycle === 'yearly' ? plan.lynkYearlyUrl : plan.lynkMonthlyUrl;
              const waUrl = buildWhatsAppUpgradeUrl({
                whatsappNumber: billingConfig.whatsappNumber,
                template: billingConfig.whatsappTemplate,
                planName: plan.name,
                cycleLabel,
                userEmail,
              });

              return (
                <div
                  key={tierId}
                  className={`flex flex-col justify-between p-5 bg-white rounded-xl border transition-colors ${
                    isPopular
                      ? 'border-[#1A7A62] ring-1 ring-[#1A7A62]/20'
                      : 'border-[#E6DFD5]'
                  }`}
                >
                  <div className="space-y-4">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-base font-bold text-[#162A47]">{plan.name}</h3>
                        {isCurrentPlan ? (
                          <span className="text-[11px] font-semibold text-[#1A7A62]">
                            Paket Aktif
                          </span>
                        ) : isPopular ? (
                          <span className="text-[11px] font-semibold text-[#C65F0E]">
                            Paling Populer
                          </span>
                        ) : null}
                      </div>
                      <p className="text-xs text-[#64748B] mt-0.5">{plan.audienceLabel}</p>
                    </div>

                    <div className="pb-3.5 border-b border-[#EFE9E0]">
                      <div className="flex items-baseline gap-1">
                        <span className="text-2xl font-bold font-mono tabular-nums text-[#162A47]">
                          {formatIdr(priceIdr)}
                        </span>
                        <span className="text-xs text-[#64748B]">
                          /{billingCycle === 'yearly' ? 'tahun' : 'bulan'}
                        </span>
                      </div>
                      {billingCycle === 'yearly' && (
                        <div className="text-[11px] text-[#1A7A62] font-medium mt-0.5 font-mono tabular-nums">
                          Setara {formatIdr(Math.round(plan.yearlyPriceIdr / 12))}/bulan
                        </div>
                      )}
                    </div>

                    {/* Concrete Limits Matrix */}
                    <div className="grid grid-cols-3 gap-2 py-2 border-b border-[#EFE9E0] text-center">
                      <div>
                        <div className="font-mono tabular-nums text-sm font-bold text-[#162A47]">
                          {plan.monthlyCreditLimit.toLocaleString('id-ID')}
                        </div>
                        <div className="text-[11px] text-[#64748B]">Kredit AI/bln</div>
                      </div>
                      <div className="border-x border-[#EFE9E0]">
                        <div className="font-mono tabular-nums text-sm font-bold text-[#162A47]">
                          {plan.maxBrands}
                        </div>
                        <div className="text-[11px] text-[#64748B]">Brand Brain</div>
                      </div>
                      <div>
                        <div className="font-mono tabular-nums text-sm font-bold text-[#162A47]">
                          {plan.maxTeamMembers}
                        </div>
                        <div className="text-[11px] text-[#64748B]">Anggota Tim</div>
                      </div>
                    </div>

                    <ul className="space-y-2 text-xs text-[#334155]">
                      {plan.highlights.map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-[#1A7A62] shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Checkout & Confirmation Actions */}
                  <div className="pt-5 mt-5 border-t border-[#EFE9E0] space-y-2">
                    {mayarUrl && (
                      <a
                        href={mayarUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`w-full inline-flex items-center justify-center gap-1.5 h-9 px-3 text-xs font-semibold rounded-lg transition-colors ${
                          isPopular
                            ? 'bg-[#1A7A62] hover:bg-[#14634F] text-white'
                            : 'bg-[#162A47] hover:bg-[#1E385D] text-white'
                        }`}
                      >
                        <span>Bayar via Mayar</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                    {lynkUrl && (
                      <a
                        href={lynkUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`w-full inline-flex items-center justify-center gap-1.5 h-9 px-3 text-xs font-semibold rounded-lg border transition-colors ${
                          !mayarUrl && isPopular
                            ? 'bg-[#1A7A62] hover:bg-[#14634F] text-white border-[#1A7A62]'
                            : !mayarUrl
                            ? 'bg-[#162A47] hover:bg-[#1E385D] text-white border-[#162A47]'
                            : 'bg-white hover:bg-[#FAF6F0] text-[#162A47] border-[#DDD4C7]'
                        }`}
                      >
                        <span>Bayar via Lynk.id</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                    {waUrl ? (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`w-full inline-flex items-center justify-center gap-1.5 h-9 px-3 text-xs font-semibold rounded-lg border transition-colors ${
                          !mayarUrl && !lynkUrl
                            ? isPopular
                              ? 'bg-[#1A7A62] hover:bg-[#14634F] text-white border-[#1A7A62]'
                              : 'bg-[#E87D1E] hover:bg-[#D26D14] text-white border-[#E87D1E]'
                            : 'bg-[#FAF6F0] hover:bg-[#F2EAE0] text-[#162A47] border-[#DDD4C7]'
                        }`}
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>
                          {mayarUrl || lynkUrl
                            ? 'Konfirmasi Aktivasi via WA'
                            : `Order ${plan.name} via WhatsApp`}
                        </span>
                      </a>
                    ) : !mayarUrl && !lynkUrl ? (
                      <div className="text-[11px] text-[#64748B] text-center py-2 bg-[#FAF6F0] rounded-lg border border-[#E6DFD5]">
                        Hubungi Admin Marketeam AI untuk aktivasi paket {plan.name}.
                      </div>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Transparent AI Credit Weight Guide */}
          <div className="bg-white border border-[#E6DFD5] rounded-xl overflow-hidden">
            <button
              type="button"
              onClick={() => setShowCreditGuide((prev) => !prev)}
              aria-expanded={showCreditGuide}
              className="w-full px-4 py-3 flex items-center justify-between gap-2 text-left hover:bg-[#FAF6F0]/60 transition-colors"
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-[#162A47]">
                <ShieldCheck className="w-4 h-4 text-[#1A7A62]" />
                <span>Panduan Transparan Bobot Pemakaian Kredit AI (1 – 3 Kredit)</span>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-[#64748B] transition-transform ${
                  showCreditGuide ? 'rotate-180' : ''
                }`}
              />
            </button>
            {showCreditGuide && (
              <div className="px-4 pb-4 pt-1 border-t border-[#EFE9E0]">
                <div className="divide-y divide-[#EFE9E0] text-xs">
                  {AI_CREDIT_WEIGHT_GUIDE.map((row) => (
                    <div
                      key={row.label}
                      className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5"
                    >
                      <div className="font-semibold text-[#162A47] min-w-[180px]">{row.label}</div>
                      <div className="text-[#475569] flex-1">{row.examples}</div>
                      <div className="font-mono tabular-nums font-bold text-[#1A7A62] sm:text-right whitespace-nowrap">
                        {row.cost} kredit / aksi
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
