import { ArrowRight, Check, ExternalLink, Loader2, LogIn, ShieldCheck } from 'lucide-react';
import type { SaasBillingConfig, SubscriptionPlanId } from '../shared/saasTypes';
import {
  TRIAL_CREDIT_LIMIT,
  TRIAL_DURATION_DAYS,
  TRIAL_MAX_BRANDS,
} from '../shared/saasTypes';

export interface WelcomeGateViewProps {
  billingConfig: SaasBillingConfig;
  isBusy: boolean;
  errorMessage: string | null;
  popupHelpNeeded: boolean;
  unauthorizedDomainHost: string | null;
  hasPendingInvite: boolean;
  inviteWorkspaceName?: string | null;
  onSignIn: () => void;
  onSignInRedirect: () => void;
  onOpenPricing: () => void;
}

const WORKFLOW_STEPS = [
  {
    number: '01',
    title: 'Brand Brain',
    description:
      'Susun DNA merek, gaya bahasa, target audiens, USP, dan pantangan kata sekali saja sebagai acuan seluruh tim.',
  },
  {
    number: '02',
    title: 'Campaign Studio',
    description:
      'Buat brief kampanye, riset kompetitor, artikel SEO, caption, dan naskah Reels/Threads dari satu konteks brand.',
  },
  {
    number: '03',
    title: 'Visual & Teleprompter',
    description:
      'Rancang carousel & Story HD siap unduh dengan 29 layout serta baca naskah video langsung dari Teleprompter HP.',
  },
  {
    number: '04',
    title: 'Queue & Evaluasi',
    description:
      'Kelola antrean konten, jadwalkan publikasi otomatis, dan pantau performa kampanye agar konten berikutnya makin tepat sasaran.',
  },
];

const CAPABILITY_ROWS = [
  {
    index: '01',
    label: 'Konsisten untuk Semua Brand',
    detail:
      'Cocok untuk bisnis F&B, UMKM, kreator personal, konsultan, hingga agensi yang memegang banyak klien dengan suara merek berbeda.',
  },
  {
    index: '02',
    label: 'Visual Carousel & Story Siap Pakai',
    detail:
      'Atur posisi teks, ukuran huruf custom, warna brand, dan ekspor PNG HD tanpa perlu pindah aplikasi desain.',
  },
  {
    index: '03',
    label: 'Riset & Audit Terarah',
    detail:
      'Tersedia alur audit profil Instagram, evaluasi poster visual, serta radar tren algoritma untuk mempercepat produksi ide konten.',
  },
  {
    index: '04',
    label: 'Data Tersimpan Aman per Akun',
    detail:
      'Setiap workspace terpisah per akun Google di cloud dengan opsi ekspor cadangan JSON, Markdown, dan CSV kapan saja.',
  },
];

function formatRupiah(amount: number): string {
  return `Rp ${Math.round(amount).toLocaleString('id-ID')}`;
}

export function WelcomeGateView({
  billingConfig,
  isBusy,
  errorMessage,
  popupHelpNeeded,
  unauthorizedDomainHost,
  hasPendingInvite,
  inviteWorkspaceName,
  onSignIn,
  onSignInRedirect,
  onOpenPricing,
}: WelcomeGateViewProps) {
  const planOrder: Exclude<SubscriptionPlanId, 'trial'>[] = ['starter', 'pro', 'agency'];

  return (
    <div className="min-h-dvh flex flex-col bg-[#FAF6F0] text-[#162A47]">
      {/* Clean 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-[#162A47] border-b border-[#253D61] pwa-safe-top">
        <div className="pwa-safe-x max-w-6xl mx-auto h-16 flex items-center justify-between gap-6">
          <a
            href="#beranda"
            className="font-display text-base sm:text-lg font-extrabold tracking-[0.06em] uppercase text-white whitespace-nowrap shrink-0"
          >
            MARKETEAM
          </a>

          <nav
            aria-label="Navigasi Halaman Utama"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-200"
          >
            <a href="#alur-kerja" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Alur Kerja
            </a>
            <a href="#kapabilitas" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Kapabilitas
            </a>
            <a href="#paket" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Paket
            </a>
          </nav>

          <button
            type="button"
            disabled={isBusy}
            onClick={onSignIn}
            className="inline-flex items-center justify-center gap-2 h-10 px-4 text-xs sm:text-sm font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isBusy ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            ) : (
              <LogIn className="w-4 h-4 shrink-0" />
            )}
            <span>Masuk Google</span>
          </button>
        </div>
      </header>

      <main id="beranda" className="flex-1">
        {/* Hero Section */}
        <section className="pwa-safe-x max-w-6xl mx-auto pt-12 pb-16 sm:pt-16 sm:pb-20 lg:pt-20 lg:pb-24">
          {hasPendingInvite && (
            <div className="mb-8 p-4 rounded-xl bg-[#E6F4F0] border border-[#1A7A62]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#145344]">
                  Undangan Workspace Tim Menunggu
                </p>
                <p className="text-xs text-[#1A5D4D] mt-0.5 leading-relaxed">
                  Masuk dengan akun Google yang diundang untuk langsung bergabung ke{' '}
                  <strong>{inviteWorkspaceName || 'Workspace Tim'}</strong>.
                </p>
              </div>
              <button
                type="button"
                disabled={isBusy}
                onClick={onSignIn}
                className="inline-flex items-center justify-center gap-2 h-10 px-4 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] disabled:opacity-60 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Masuk &amp; Terima Undangan</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            {/* Left: Primary Value Proposition & Single Primary CTA */}
            <div className="lg:col-span-7 flex flex-col justify-center">
              <p className="text-xs sm:text-sm font-medium text-[#1A7A62] tracking-wide">
                Workspace Pemasaran Digital · Berbasis Brand Brain
              </p>

              <h1
                className="mt-4 font-display font-extrabold tracking-tight text-[#162A47] leading-[1.08]"
                style={{ fontSize: 'clamp(2rem, 4.4vw, 3.5rem)' }}
              >
                Satu meja kerja untuk menyusun strategi, konten, dan visual brand Anda.
              </h1>

              <p className="mt-5 text-[15px] sm:text-base text-[#475569] leading-[1.68] max-w-[60ch]">
                MARKETEAM membantu pemilik usaha, kreator, dan tim pemasaran mengubah identitas
                merek menjadi kampanye terarah, naskah siap rekam, dan desain carousel HD dalam
                satu alur yang konsisten.
              </p>

              <div className="mt-8 flex flex-col sm:flex-row sm:items-center gap-3">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={onSignIn}
                  className="inline-flex items-center justify-center gap-2.5 h-12 px-6 text-sm font-bold text-white bg-[#162A47] hover:bg-[#1E385D] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isBusy ? (
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  ) : (
                    <LogIn className="w-4 h-4 shrink-0" />
                  )}
                  <span>Mulai Trial Gratis dengan Google</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenPricing}
                  className="inline-flex items-center justify-center gap-1.5 h-12 px-5 text-sm font-semibold text-[#162A47] bg-white hover:bg-[#F7F3EC] border border-[#DDD4C7] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Lihat Paket &amp; Harga</span>
                </button>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#64748B]">
                <span>Trial {TRIAL_DURATION_DAYS} hari</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{TRIAL_CREDIT_LIMIT} Kredit AI gratis</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">Maksimal {TRIAL_MAX_BRANDS} Brand Brain</span>
              </div>

              {(errorMessage || popupHelpNeeded || unauthorizedDomainHost) && (
                <div className="mt-5 p-4 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B] space-y-2 max-w-xl">
                  {errorMessage && <p className="leading-relaxed">{errorMessage}</p>}
                  {unauthorizedDomainHost && (
                    <p className="leading-relaxed">
                      Domain <strong className="font-mono">{unauthorizedDomainHost}</strong> belum
                      terdaftar pada daftar domain resmi login Google aplikasi ini.
                    </p>
                  )}
                  {popupHelpNeeded && (
                    <div className="pt-1 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={onSignInRedirect}
                        className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#162A47] hover:bg-[#1E385D] rounded-md whitespace-nowrap cursor-pointer"
                      >
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        <span>Lanjutkan via Mode Redirect</span>
                      </button>
                      <span className="text-[11px] text-[#7F1D1D]">
                        Jika membuka dari WhatsApp, pilih menu titik tiga lalu buka di Chrome.
                      </span>
                    </div>
                  )}
                </div>
              )}

              <p className="mt-5 inline-flex items-center gap-2 text-xs text-[#64748B]">
                <ShieldCheck className="w-4 h-4 text-[#1A7A62] shrink-0" />
                <span>
                  Setiap workspace bersifat privat dan hanya bisa diakses oleh pemilik akun Google
                  terkait.
                </span>
              </p>
            </div>

            {/* Right: Crisp Product Workflow Preview Card (Static Typographic Composition) */}
            <aside className="lg:col-span-5 flex flex-col justify-between bg-[#162A47] text-white rounded-2xl p-6 sm:p-8 border border-[#243B5E]">
              <div>
                <p className="text-xs font-medium text-[#F59E3F] tracking-wide">
                  Alur Kerja Utama
                </p>
                <h2 className="mt-2 font-display text-xl sm:text-2xl font-bold leading-snug text-white">
                  Mulai dari identitas merek, bukan dari layar kosong.
                </h2>
              </div>

              <ol className="mt-7 divide-y divide-white/10">
                {WORKFLOW_STEPS.map((step) => (
                  <li key={step.number} className="py-4 first:pt-0 last:pb-0 flex gap-4">
                    <span className="font-mono text-xs font-semibold text-[#5EEAD4] tabular-nums pt-0.5 shrink-0">
                      {step.number}.
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-white">{step.title}</h3>
                      <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                        {step.description}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </aside>
          </div>
        </section>

        {/* Mechanism / Capabilities Section */}
        <section
          id="alur-kerja"
          className="border-t border-[#E6DFD5] bg-white py-16 sm:py-20"
        >
          <div id="kapabilitas" className="pwa-safe-x max-w-6xl mx-auto">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-[#1A7A62]">Kapabilitas Workspace</p>
              <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#162A47]">
                Dirancang agar pesan brand tetap rapi walau dikerjakan tim.
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8 border-t border-[#E6DFD5] pt-8">
              {CAPABILITY_ROWS.map((item) => (
                <div key={item.index} className="flex gap-4">
                  <span className="font-mono text-xs font-semibold text-[#E87D1E] tabular-nums pt-1 shrink-0">
                    {item.index}.
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-base font-bold text-[#162A47]">{item.label}</h3>
                    <p className="mt-1.5 text-sm text-[#475569] leading-relaxed">{item.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Pricing Overview Section (Trial-First, Calm Comparison) */}
        <section id="paket" className="border-t border-[#E6DFD5] py-16 sm:py-20">
          <div className="pwa-safe-x max-w-6xl mx-auto">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold text-[#1A7A62]">Pilihan Paket</p>
                <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#162A47]">
                  Coba gratis dulu, pilih paket saat sudah cocok.
                </h2>
              </div>
              <p className="text-xs text-[#64748B] max-w-sm leading-relaxed">
                Akun baru otomatis mendapat Trial {TRIAL_DURATION_DAYS} hari dengan{' '}
                {TRIAL_CREDIT_LIMIT} Kredit AI. Paket berbayar mulai{' '}
                <strong className="font-semibold text-[#162A47] tabular-nums">
                  {formatRupiah(billingConfig.plans.starter.monthlyPriceIdr)}/bln
                </strong>{' '}
                — tanpa biaya otomatis.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
              {planOrder.map((planId) => {
                const plan = billingConfig.plans[planId];
                const isFeatured = planId === 'pro';
                return (
                  <div
                    key={plan.id}
                    className={`flex flex-col justify-between p-6 rounded-2xl bg-white text-[#162A47] border ${
                      isFeatured ? 'border-[#1A7A62]/45' : 'border-[#E6DFD5]'
                    }`}
                  >
                    <div>
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="font-display text-lg font-bold">{plan.name}</h3>
                        {isFeatured && (
                          <span className="text-xs font-semibold text-[#1A7A62]">
                            {plan.badgeText || 'Paling Populer'}
                          </span>
                        )}
                      </div>
                      <p className="mt-1.5 text-xs text-[#64748B] leading-relaxed pb-5 border-b border-[#E6DFD5]">
                        {plan.audienceLabel}
                      </p>

                      <ul className="mt-5 space-y-2.5 text-xs leading-relaxed">
                        {plan.highlights.map((line) => (
                          <li key={line} className="flex items-start gap-2.5">
                            <Check className="w-4 h-4 text-[#1A7A62] shrink-0 mt-0.5" />
                            <span className="text-[#334155]">{line}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={onSignIn}
                      className={`mt-7 w-full inline-flex items-center justify-center gap-2 h-11 px-4 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                        isFeatured
                          ? 'bg-[#162A47] hover:bg-[#1E385D] text-white'
                          : 'bg-[#FAF6F0] hover:bg-[#F1EAE0] text-[#162A47] border border-[#DDD4C7]'
                      }`}
                    >
                      <span>Mulai Trial Gratis</span>
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="mt-8 p-5 sm:p-6 rounded-2xl bg-[#F7F3EC] border border-[#E6DFD5] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#162A47]">
                  Tersedia jalur harga khusus UMKM Binaan &amp; Alumni
                </p>
                <p className="mt-1 text-xs text-[#475569] leading-relaxed max-w-xl">
                  Silakan coba Trial {TRIAL_DURATION_DAYS} hari terlebih dahulu. Setelah merasakan
                  alur kerjanya, Anda dapat melihat rincian harga lengkap atau menghubungi admin
                  untuk program binaan, alumni, dan komunitas.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenPricing}
                className="inline-flex items-center justify-center gap-1.5 h-10 px-4 text-xs font-semibold text-[#162A47] bg-white hover:bg-[#FAF6F0] border border-[#DDD4C7] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Lihat Rincian Harga</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-[#E6DFD5] bg-white">
        <div className="pwa-safe-x max-w-6xl mx-auto py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#64748B]">
          <p className="font-display font-bold tracking-[0.06em] uppercase text-[#162A47]">
            MARKETEAM
          </p>
          <div className="flex items-center gap-5">
            <a href="/privacy.html" className="hover:text-[#162A47] transition-colors">
              Kebijakan Privasi
            </a>
            <a href="/terms.html" className="hover:text-[#162A47] transition-colors">
              Syarat Layanan
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
