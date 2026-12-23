import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Cloud,
  Code2,
  CreditCard,
  Download,
  ExternalLink,
  Loader2,
  Lock,
  LogOut,
  Menu,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  User,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { CloudSyncVerificationReport } from '../lib/cloudSync';
import { isCommunityBrand, isPersonalBrand, type BrandBrain } from '../shared/marketingTypes';
import type { SubscriptionAccessEvaluation } from '../shared/saasTypes';
import { PWAInstallButton } from './PWAInstallButton';

export type WorkspaceTab =
  | 'campaign'
  | 'brand'
  | 'research'
  | 'seo'
  | 'analyst'
  | 'queue'
  | 'blueprint'
  | 'guide'
  | 'admin';

export type CloudSyncStatus = 'signed-out' | 'syncing' | 'synced' | 'error';

export interface CloudSyncNavProps {
  status: CloudSyncStatus;
  userEmail: string | null;
  userName: string | null;
  errorMessage: string | null;
  unauthorizedDomainHost?: string | null;
  unauthorizedDomainUrl?: string | null;
  syncCounts?: {
    brands: number;
    campaigns: number;
    queue: number;
  };
  popupHelpNeeded?: boolean;
  isBusy: boolean;
  onSignIn: () => void;
  onSignInRedirect?: () => void;
  onExportBackup?: () => void;
  onSignOut: () => void;
  onForceSync: () => void;
  onRunVerification?: () => Promise<CloudSyncVerificationReport>;
  onOpenTeamModal?: () => void;
  teamPendingInvites?: number;
  teamMembersCount?: number;
  sharedWorkspaceLabel?: string | null;
  sharedWorkspaceRole?: 'owner' | 'editor' | 'viewer';
}

export interface SaasNavProps {
  isSuperAdmin: boolean;
  isSignedIn: boolean;
  isSharedWorkspace?: boolean;
  isPureTeamAssistant?: boolean;
  isAssistantOutsideWorkspace?: boolean;
  sharedWorkspaceUnlimited?: boolean;
  sharedWorkspaceOwnerName?: string;
  access: SubscriptionAccessEvaluation;
  onOpenUpgrade: (reason?: string) => void;
}

interface TopNavProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  brands: BrandBrain[];
  activeBrand: BrandBrain;
  onSelectBrand: (id: string) => void;
  queueCount: number;
  activeAlgorithmRulesCount?: number;
  mobileOpen: boolean;
  onOpenMobile: () => void;
  onCloseMobile: () => void;
  onOpenRemoteScanner?: () => void;
  onQuickInstallKaidahKerja?: () => void;
  onNotify?: (message: string) => void;
  cloudSync: CloudSyncNavProps;
  saas?: SaasNavProps;
}

const PRIMARY_NAV_ITEMS: Array<{ id: WorkspaceTab; label: string }> = [
  { id: 'campaign', label: 'Campaign Studio' },
  { id: 'brand', label: 'Brand Brain' },
  { id: 'research', label: 'Riset & Radar' },
  { id: 'seo', label: 'SEO Studio' },
  { id: 'analyst', label: 'Campaign Analyst' },
  { id: 'queue', label: 'Content Queue' },
];

function GoogleLogoSvg() {
  return (
    <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

export function TopNav({
  activeTab,
  onSelectTab,
  brands,
  activeBrand,
  onSelectBrand,
  queueCount,
  activeAlgorithmRulesCount = 0,
  mobileOpen,
  onOpenMobile,
  onCloseMobile,
  onOpenRemoteScanner,
  onQuickInstallKaidahKerja,
  onNotify,
  cloudSync,
  saas,
}: TopNavProps) {
  const [cloudMenuOpen, setCloudMenuOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [verifyingCloud, setVerifyingCloud] = useState(false);
  const [verificationReport, setVerificationReport] =
    useState<CloudSyncVerificationReport | null>(null);
  const cloudMenuRef = useRef<HTMLDivElement | null>(null);
  const moreMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (cloudSync.status === 'signed-out') {
      setVerificationReport(null);
    }
  }, [cloudSync.status]);

  useEffect(() => {
    if (cloudSync.unauthorizedDomainHost || cloudSync.popupHelpNeeded) {
      setCloudMenuOpen(true);
    }
  }, [cloudSync.unauthorizedDomainHost, cloudSync.popupHelpNeeded]);

  useEffect(() => {
    if (!cloudMenuOpen && !moreMenuOpen) return;
    function handleClickOutside(e: MouseEvent) {
      if (cloudMenuRef.current && !cloudMenuRef.current.contains(e.target as Node)) {
        setCloudMenuOpen(false);
      }
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setMoreMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [cloudMenuOpen, moreMenuOpen]);

  return (
    <>
      {/* Signature Deep Navy Ecosystem Header */}
      <header className="sticky top-0 z-40 bg-[#162A47] text-white border-b border-[#243E63] pwa-safe-top">
        <div className="pwa-header-bar pwa-safe-x w-full max-w-[1600px] mx-auto h-16 flex items-center justify-between gap-2 xl:gap-5">
          {/* Zone 1: Crisp Brand Wordmark */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenMobile}
              aria-label="Buka menu navigasi"
              className="lg:hidden p-2 -ml-2 text-slate-200 hover:text-white rounded-md"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('campaign')}
              className="font-display text-base xl:text-lg font-extrabold tracking-[0.06em] uppercase text-white whitespace-nowrap shrink-0"
            >
              MARKETEAM
            </button>
          </div>

          {/* Zone 2: Clean Single-Line Navigation Links with Warm Orange Active Underline */}
          <nav
            className="hidden lg:flex items-center gap-3.5 xl:gap-5 2xl:gap-6 h-full min-w-0"
            aria-label="Navigasi Utama"
          >
            {!saas?.isAssistantOutsideWorkspace &&
              PRIMARY_NAV_ITEMS.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectTab(item.id)}
                    className={`relative h-full inline-flex items-center gap-1 text-[13px] xl:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'text-[#F59E3F]'
                        : 'text-slate-200 hover:text-white'
                    }`}
                  >
                    <span>{item.label}</span>
                    {item.id === 'queue' && queueCount > 0 && (
                      <span className="font-mono text-[11px] xl:text-xs tabular-nums text-[#5EEAD4]">
                        ({queueCount})
                      </span>
                    )}
                    {item.id === 'research' && activeAlgorithmRulesCount > 0 && (
                      <span
                        title={`${activeAlgorithmRulesCount} aturan algoritma aktif diterapkan otomatis ke agen AI`}
                        className="font-mono text-[11px] xl:text-xs tabular-nums text-[#5EEAD4]"
                      >
                        ({activeAlgorithmRulesCount})
                      </span>
                    )}
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#E87D1E] rounded-t-full"
                      />
                    )}
                  </button>
                );
              })}
          </nav>

          {/* Zone 3: Install App (PWA) & Secondary Utilities Menu */}
          <div className="flex items-center gap-1.5 xl:gap-2 shrink-0">
            <PWAInstallButton
              variant="header"
              onInstalled={() =>
                onNotify?.('Marketeam berhasil di-install ke perangkat Anda.')
              }
            />
            <div className="relative" ref={moreMenuRef}>
              <button
                type="button"
                onClick={() => setMoreMenuOpen((prev) => !prev)}
                aria-expanded={moreMenuOpen}
                aria-label="Menu utilitas & panduan"
                className={`inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'guide' || activeTab === 'blueprint' || activeTab === 'admin'
                    ? 'bg-[#E87D1E] text-white border-[#E87D1E]'
                    : 'bg-[#1E385D] hover:bg-[#274775] text-white border-[#325484]'
                }`}
              >
                <span>Menu</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${
                    moreMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {moreMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white text-[#162A47] border border-[#E6DFD5] rounded-xl shadow-xl z-50 py-1.5 text-left">
                  <button
                    type="button"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      onSelectTab('guide');
                    }}
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium transition-colors ${
                      activeTab === 'guide'
                        ? 'bg-[#FFF7ED] text-[#C65F0E] font-semibold'
                        : 'text-[#162A47] hover:bg-[#FAF6F0]'
                    }`}
                  >
                    <BookOpen className="w-3.5 h-3.5 text-[#E87D1E] shrink-0" />
                    <span>Buku Panduan</span>
                  </button>
                  {onOpenRemoteScanner && (
                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        onOpenRemoteScanner();
                      }}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-[#162A47] hover:bg-[#FAF6F0] transition-colors"
                    >
                      <QrCode className="w-3.5 h-3.5 text-[#1A7A62] shrink-0" />
                      <span>Remote Teleprompter</span>
                    </button>
                  )}
                  {!saas?.isAssistantOutsideWorkspace && (
                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        onSelectTab('blueprint');
                      }}
                      className={`w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium transition-colors ${
                        activeTab === 'blueprint'
                          ? 'bg-[#FFF7ED] text-[#C65F0E] font-semibold'
                          : 'text-[#162A47] hover:bg-[#FAF6F0]'
                      }`}
                    >
                      <Code2 className="w-3.5 h-3.5 text-[#475569] shrink-0" />
                      <span>Schema &amp; Prompts</span>
                    </button>
                  )}
                  {saas?.isSuperAdmin && (
                    <>
                      <div className="my-1 border-t border-[#F0EAE1]" />
                      <button
                        type="button"
                        onClick={() => {
                          setMoreMenuOpen(false);
                          onSelectTab('admin');
                        }}
                        className={`w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold transition-colors ${
                          activeTab === 'admin'
                            ? 'bg-[#162A47] text-white'
                            : 'text-[#162A47] hover:bg-[#FAF6F0]'
                        }`}
                      >
                        <ShieldCheck className="w-3.5 h-3.5 text-[#E87D1E] shrink-0" />
                        <span>Panel Admin SaaS</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Ecosystem White Floating Brand Context Bar */}
      <div className="pwa-safe-x w-full max-w-[1600px] mx-auto pt-2.5 sm:pt-5">
        <div className="bg-white border border-[#E6DFD5] rounded-xl px-3 py-2.5 sm:px-4 sm:py-3 shadow-[0_2px_10px_rgba(22,42,71,0.04)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3">
          <div className="flex flex-wrap items-center gap-x-2 sm:gap-x-3 gap-y-1.5 min-w-0">
            {saas?.isAssistantOutsideWorkspace ? (
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#1E3A8A]">
                <Lock className="w-3.5 h-3.5 shrink-0" />
                <span>Mode Asisten Terbatas · Pilih / Terima Undangan Workspace Tim</span>
              </div>
            ) : (
              <>
                <label
                  htmlFor="topbar-brand-switcher"
                  className="text-xs font-semibold text-[#64748B] whitespace-nowrap"
                >
                  <span className="sm:hidden">Brand:</span>
                  <span className="hidden sm:inline">Brand Brain Aktif:</span>
                </label>
                <select
                  id="topbar-brand-switcher"
                  value={activeBrand.id}
                  onChange={(e) => onSelectBrand(e.target.value)}
                  className="flex-1 sm:flex-initial min-w-0 h-8 px-2.5 text-xs font-semibold text-[#162A47] bg-[#FAF6F0] border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none sm:max-w-[220px]"
                >
                  {brands.map((brand) => (
                    <option key={brand.id} value={brand.id}>
                      {brand.brandName}
                      {isPersonalBrand(brand)
                        ? ' · Personal'
                        : isCommunityBrand(brand)
                        ? ' · Komunitas'
                        : ''}{' '}
                      ({brand.defaultLanguage.toUpperCase()})
                    </option>
                  ))}
                </select>
                {onQuickInstallKaidahKerja && (
                  <button
                    type="button"
                    onClick={onQuickInstallKaidahKerja}
                    title="Pasang Brand Brain Kaidah Kerja (@kaidahkerja), 2 opsi logo minimalis & 8 draft peluncuran ke Content Queue"
                    className="inline-flex items-center gap-1.5 h-8 px-2.5 text-xs font-bold text-[#F5F4F0] bg-[#172B45] hover:bg-[#0F1E32] rounded-lg whitespace-nowrap transition-colors shadow-xs"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#F19A38] shrink-0" />
                    <span>+ Pasang @kaidahkerja</span>
                  </button>
                )}
                {isPersonalBrand(activeBrand) && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FFF5EA] border border-[#E87D1E]/40 text-[11px] font-semibold text-[#C65F0E] whitespace-nowrap">
                    <User className="w-3 h-3" />
                    <span>Personal Brand</span>
                  </span>
                )}
                {isCommunityBrand(activeBrand) && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F0FBF7] border border-[#1A7A62]/40 text-[11px] font-semibold text-[#14634F] whitespace-nowrap">
                    <Users className="w-3 h-3" />
                    <span>Komunitas</span>
                  </span>
                )}
                <span className="hidden xl:inline text-[#CBD5E1]" aria-hidden="true">
                  ·
                </span>
                <span className="hidden xl:inline text-xs text-[#475569] truncate max-w-xs">
                  {activeBrand.industryNiche}
                </span>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {/* Cross-Device Cloud Sync Control */}
            <div className="relative" ref={cloudMenuRef}>
              {cloudSync.status === 'signed-out' ? (
                <>
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={cloudSync.onSignIn}
                      disabled={cloudSync.isBusy}
                      title="Masuk dengan akun Google untuk sinkronisasi otomatis antar Laptop, HP, dan Tablet"
                      className="inline-flex items-center gap-2 h-8 px-3 text-xs font-semibold text-[#1F1F1F] bg-white hover:bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 shadow-xs"
                    >
                      {cloudSync.isBusy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#162A47]" />
                      ) : (
                        <GoogleLogoSvg />
                      )}
                      <span>Sign in with Google</span>
                    </button>
                    {cloudSync.popupHelpNeeded && (
                      <button
                        type="button"
                        onClick={() => setCloudMenuOpen((prev) => !prev)}
                        className="h-8 px-2.5 text-[11px] font-semibold text-[#C65F0E] bg-[#FFF7ED] hover:bg-[#FFEDD5] border border-[#FED7AA] rounded-lg transition-colors whitespace-nowrap shrink-0"
                      >
                        Popup macet?
                      </button>
                    )}
                  </div>

                  {cloudMenuOpen && cloudSync.popupHelpNeeded && (
                    <div className="absolute left-0 sm:left-auto sm:right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] bg-white border border-[#E6DFD5] rounded-xl shadow-xl z-50 p-3.5 space-y-2.5 text-left">
                      <div className="text-xs font-bold text-[#162A47]">
                        Popup login Google macet / layar putih?
                      </div>
                      <p className="text-[11px] text-[#475569] leading-relaxed">
                        Ini biasanya terjadi di browser kantor jika <strong>Third-party cookies</strong> diblokir atau ekstensi <strong>AdBlock / Brave Shields</strong> menahan jendela popup. Coba login tanpa popup di bawah:
                      </p>
                      <div className="flex flex-col gap-1.5 pt-1">
                        {cloudSync.onSignInRedirect && (
                          <button
                            type="button"
                            onClick={() => {
                              setCloudMenuOpen(false);
                              cloudSync.onSignInRedirect?.();
                            }}
                            className="w-full inline-flex items-center justify-center gap-2 h-8 px-3 text-xs font-semibold text-white bg-[#162A47] hover:bg-[#1E385D] rounded-lg transition-colors"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>Login Tanpa Popup (Mode Redirect)</span>
                          </button>
                        )}
                        {cloudSync.onExportBackup && (
                          <button
                            type="button"
                            onClick={() => {
                              setCloudMenuOpen(false);
                              cloudSync.onExportBackup?.();
                            }}
                            className="w-full inline-flex items-center justify-center gap-2 h-8 px-3 text-xs font-semibold text-[#162A47] bg-[#FAF6F0] hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-lg transition-colors"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Unduh Backup .JSON (Pindah Cepat)</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setCloudMenuOpen((prev) => !prev)}
                    className={`inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                      cloudSync.status === 'error'
                        ? 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA] hover:bg-[#FEE2E2]'
                        : cloudSync.status === 'syncing'
                        ? 'bg-[#FFF7ED] text-[#C65F0E] border-[#FED7AA] hover:bg-[#FFEDD5]'
                        : 'bg-[#EEF7F4] text-[#14634F] border-[#B6DDD2] hover:bg-[#E1F2EC]'
                    }`}
                  >
                    {cloudSync.status === 'syncing' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : cloudSync.status === 'error' ? (
                      <AlertCircle className="w-3.5 h-3.5" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {cloudSync.status === 'syncing'
                        ? 'Menyinkronkan...'
                        : cloudSync.status === 'error'
                        ? 'Cloud Sync Perlu Cek'
                        : 'Cloud Sync Aktif'}
                    </span>
                  </button>

                  {cloudMenuOpen && (
                    <div className="absolute left-0 sm:left-auto sm:right-0 mt-2 w-72 max-w-[calc(100vw-2rem)] bg-white border border-[#E6DFD5] rounded-xl shadow-xl z-50 p-3.5 space-y-3 text-left">
                      <div className="flex items-start gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-[#EEF7F4] text-[#1A7A62] flex items-center justify-center shrink-0">
                          <Cloud className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#162A47] truncate">
                            {cloudSync.userName || 'Akun Google Terhubung'}
                          </p>
                          <p className="text-[11px] text-[#64748B] truncate">
                            {cloudSync.userEmail ||
                              (cloudSync.status === 'error'
                                ? 'Email sesi Google belum terbaca'
                                : 'Sinkronisasi real-time aktif')}
                          </p>
                        </div>
                      </div>

                      {cloudSync.errorMessage || cloudSync.status === 'error' ? (
                        <div className="text-[11px] text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-2.5 py-2 leading-relaxed space-y-2">
                          <p>
                            {cloudSync.errorMessage ||
                              'Sesi Google belum menyertakan alamat email terverifikasi. Klik "Masuk Ulang dengan Google" di bawah untuk menyegarkan izin email.'}
                          </p>
                          {cloudSync.unauthorizedDomainUrl && (
                            <a
                              href={cloudSync.unauthorizedDomainUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-[#162A47] hover:bg-[#1E385D] text-white font-semibold rounded-md transition-colors"
                            >
                              <ExternalLink className="w-3 h-3" />
                              <span>Buka Firebase Authorized Domains</span>
                            </a>
                          )}
                        </div>
                      ) : (
                        <div className="text-[11px] text-[#475569] bg-[#FAF6F0] border border-[#E6DFD5] rounded-lg px-2.5 py-2 leading-relaxed space-y-1.5">
                          {cloudSync.syncCounts && (
                            <div className="font-mono text-[11px] font-semibold text-[#162A47]">
                              Cloud: {cloudSync.syncCounts.brands} Brand · {cloudSync.syncCounts.campaigns} Kampanye · {cloudSync.syncCounts.queue} Queue
                            </div>
                          )}
                          <p>
                            Masuk dengan akun Google yang sama di perangkat lain (mis. laptop kantor, HP, &amp; tablet) agar data dari perangkat tersebut otomatis bergabung ke Cloud.
                          </p>
                        </div>
                      )}

                      {verificationReport && (
                        <div
                          className={`text-[11px] rounded-lg px-2.5 py-2 border space-y-1.5 ${
                            verificationReport.ok
                              ? 'bg-[#EEF7F4] border-[#B6DDD2] text-[#14634F]'
                              : 'bg-[#FFF7ED] border-[#FED7AA] text-[#9A3412]'
                          }`}
                        >
                          <p className="font-semibold leading-snug">{verificationReport.summary}</p>
                          <ul className="space-y-1">
                            {verificationReport.checks.map((chk) => (
                              <li key={chk.label} className="flex items-start gap-1.5 leading-snug">
                                <span className="shrink-0 font-bold">
                                  {chk.ok ? '✓' : '✕'}
                                </span>
                                <span>
                                  <strong className="font-semibold">{chk.label}:</strong>{' '}
                                  {chk.detail}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      <div className="flex flex-col gap-1.5 pt-1 border-t border-[#F0EAE1]">
                        {cloudSync.onRunVerification && (
                          <button
                            type="button"
                            onClick={async () => {
                              if (verifyingCloud || !cloudSync.onRunVerification) return;
                              setVerifyingCloud(true);
                              try {
                                const res = await cloudSync.onRunVerification();
                                setVerificationReport(res);
                              } finally {
                                setVerifyingCloud(false);
                              }
                            }}
                            disabled={verifyingCloud || cloudSync.isBusy}
                            className="w-full inline-flex items-center justify-center gap-2 h-8 px-3 text-xs font-semibold text-[#14634F] bg-[#EEF7F4] hover:bg-[#E1F2EC] border border-[#B6DDD2] rounded-lg transition-colors disabled:opacity-60"
                          >
                            {verifyingCloud ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <ShieldCheck className="w-3.5 h-3.5" />
                            )}
                            <span>
                              {verifyingCloud
                                ? 'Memverifikasi Cloud Sync...'
                                : 'Verifikasi & Perbaiki Cloud Sync'}
                            </span>
                          </button>
                        )}
                        {cloudSync.userEmail ? (
                          !saas?.isPureTeamAssistant && !saas?.isSharedWorkspace && (
                            <button
                              type="button"
                              onClick={() => {
                                setCloudMenuOpen(false);
                                cloudSync.onForceSync();
                              }}
                              disabled={cloudSync.isBusy}
                              className="w-full inline-flex items-center justify-center gap-2 h-8 px-3 text-xs font-semibold text-[#162A47] bg-[#FAF6F0] hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-lg transition-colors disabled:opacity-60"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              <span>Sinkronkan Data Perangkat Ini → Cloud</span>
                            </button>
                          )
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setCloudMenuOpen(false);
                              cloudSync.onSignIn();
                            }}
                            disabled={cloudSync.isBusy}
                            className="w-full inline-flex items-center justify-center gap-2 h-8 px-3 text-xs font-semibold text-[#1F1F1F] bg-white hover:bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg transition-colors disabled:opacity-60"
                          >
                            <GoogleLogoSvg />
                            <span>Masuk Ulang dengan Google</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setCloudMenuOpen(false);
                            cloudSync.onSignOut();
                          }}
                          className="w-full inline-flex items-center justify-center gap-2 h-8 px-3 text-xs font-medium text-[#B91C1C] hover:bg-[#FEF2F2] rounded-lg transition-colors"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          <span>Keluar / Ganti Akun Google</span>
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {cloudSync.status !== 'signed-out' && cloudSync.onOpenTeamModal && (
              <button
                type="button"
                onClick={cloudSync.onOpenTeamModal}
                title="Mode Tim: Undang Asisten atau pindah ke Workspace Bersama"
                className={`relative inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                  cloudSync.sharedWorkspaceLabel
                    ? 'bg-[#EEF2FF] text-[#1E3A8A] border-[#C7D2FE] hover:bg-[#E0E7FF]'
                    : (cloudSync.teamPendingInvites ?? 0) > 0
                    ? 'bg-[#FFF7ED] text-[#C65F0E] border-[#F59E3F] hover:bg-[#FFEDD5]'
                    : 'bg-white text-[#162A47] border-[#DDD4C7] hover:bg-[#FAF6F0]'
                }`}
              >
                <Users className="w-3.5 h-3.5 shrink-0" />
                <span className="max-w-[140px] truncate">
                  {cloudSync.sharedWorkspaceLabel
                    ? `${cloudSync.sharedWorkspaceLabel} (${
                        cloudSync.sharedWorkspaceRole === 'viewer' ? 'Viewer' : 'Editor'
                      })`
                    : (cloudSync.teamMembersCount ?? 0) > 0
                    ? `Tim (${cloudSync.teamMembersCount})`
                    : 'Mode Tim'}
                </span>
                {(cloudSync.teamPendingInvites ?? 0) > 0 && (
                  <span className="inline-flex items-center justify-center min-w-[16px] h-4 px-1 rounded-full bg-[#E87D1E] text-white text-[10px] font-mono font-bold">
                    {cloudSync.teamPendingInvites}
                  </span>
                )}
              </button>
            )}

            {saas && (
              saas.isSuperAdmin ? (
                <div className="inline-flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onSelectTab('admin')}
                    title="Panel Super Admin SaaS — Kelola langganan klien, pre-login grant, dan harga paket"
                    className={`inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                      activeTab === 'admin'
                        ? 'bg-[#162A47] text-white border-[#162A47]'
                        : 'bg-[#FAF6F0] text-[#162A47] border-[#CBD5E1] hover:bg-[#F2EAE0]'
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-[#E87D1E]" />
                    <span>Admin SaaS</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => saas.onOpenUpgrade()}
                    title="Pratinjau modal daftar paket & link pembayaran klien"
                    className="inline-flex items-center gap-1.5 h-8 px-2.5 text-xs font-medium text-[#475569] bg-white hover:bg-[#FAF6F0] border border-[#DDD4C7] rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    <span className="hidden xl:inline">Paket</span>
                  </button>
                </div>
              ) : saas.isSignedIn && saas.isSharedWorkspace ? (
                <div
                  title={
                    saas.sharedWorkspaceUnlimited
                      ? `Akses tim aktif mengikuti Workspace ${saas.sharedWorkspaceOwnerName || 'Pemilik'} (tanpa batas tanggal pribadi)`
                      : saas.access.isLocked
                      ? `Paket Pemilik Workspace (${saas.sharedWorkspaceOwnerName || 'Pemilik'}) sedang berakhir/kuota habis. Hubungi pemilik workspace.`
                      : `Akses tim mengikuti paket ${saas.access.planLabel} milik ${saas.sharedWorkspaceOwnerName || 'Pemilik Workspace'}: sisa ${saas.access.remainingCredits}/${saas.access.monthlyCreditLimit} kredit AI`
                  }
                  className={`inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold rounded-lg border whitespace-nowrap shrink-0 ${
                    saas.sharedWorkspaceUnlimited
                      ? 'bg-[#EEF7F4] text-[#14634F] border-[#B6DDD2]'
                      : saas.access.isLocked
                      ? 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'
                      : 'bg-[#EEF2FF] text-[#1E3A8A] border-[#C7D2FE]'
                  }`}
                >
                  {saas.sharedWorkspaceUnlimited ? (
                    <>
                      <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-[#1A7A62]" />
                      <span>Akses Tim · Aktif</span>
                    </>
                  ) : saas.access.isLocked ? (
                    <>
                      <Lock className="w-3.5 h-3.5 shrink-0" />
                      <span>Paket Pemilik Berakhir</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-[#1E3A8A]" />
                      <span>Tim · {saas.access.planLabel}</span>
                      <span className="text-[#94A3B8]" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono tabular-nums">
                        {saas.access.remainingCredits}/{saas.access.monthlyCreditLimit}
                      </span>
                    </>
                  )}
                </div>
              ) : saas.isSignedIn && saas.isPureTeamAssistant ? (
                <div
                  title="Akun Asisten hanya beroperasi di Workspace Tim yang disediakan pemilik"
                  className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold rounded-lg border bg-[#EEF2FF] text-[#1E3A8A] border-[#C7D2FE] whitespace-nowrap shrink-0"
                >
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  <span>Mode Asisten</span>
                </div>
              ) : saas.isSignedIn ? (
                <button
                  type="button"
                  onClick={() => saas.onOpenUpgrade()}
                  title={
                    saas.access.isLocked
                      ? `${saas.access.lockTitle} — Klik untuk upgrade atau perpanjang paket`
                      : `Paket ${saas.access.planLabel}: sisa ${saas.access.remainingCredits} dari ${saas.access.monthlyCreditLimit} kredit AI · ${saas.access.daysRemaining} hari tersisa`
                  }
                  className={`inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                    saas.access.isLocked
                      ? 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA] hover:bg-[#FEE2E2]'
                      : saas.access.isLowCredit || saas.access.isExpiringSoon
                      ? 'bg-[#FFF7ED] text-[#C65F0E] border-[#F59E3F]/60 hover:bg-[#FFEDD5]'
                      : 'bg-[#FAF6F0] text-[#162A47] border-[#DDD4C7] hover:border-[#E87D1E]'
                  }`}
                >
                  {saas.access.isLocked ? (
                    <>
                      <Lock className="w-3.5 h-3.5 shrink-0" />
                      <span>Terkunci</span>
                      <span className="text-[#991B1B] underline underline-offset-2 ml-0.5">
                        Upgrade
                      </span>
                    </>
                  ) : (
                    <>
                      <CreditCard className="w-3.5 h-3.5 shrink-0 text-[#E87D1E]" />
                      <span>{saas.access.planLabel}</span>
                      <span className="text-[#94A3B8]" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono tabular-nums">
                        {saas.access.remainingCredits}/{saas.access.monthlyCreditLimit}
                      </span>
                      <span className="hidden xl:inline text-[11px] font-medium text-[#64748B]">
                        kredit
                      </span>
                    </>
                  )}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => saas.onOpenUpgrade()}
                  className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-[#162A47] bg-[#FAF6F0] hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <CreditCard className="w-3.5 h-3.5 text-[#E87D1E]" />
                  <span>Paket &amp; Harga</span>
                </button>
              )
            )}

          </div>
        </div>
      </div>

      {/* Mobile Drawer Navigation */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#162A47]/50"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative w-72 max-w-[85vw] h-full bg-[#162A47] text-white z-10 flex flex-col pwa-safe-top">
            <div className="flex items-center justify-between px-5 h-14 sm:h-16 border-b border-[#243E63] shrink-0">
              <span className="font-display text-lg font-extrabold tracking-[0.06em] uppercase">
                MARKETEAM
              </span>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Tutup menu"
                className="p-2 -mr-2 text-slate-300 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {[
                ...(saas?.isAssistantOutsideWorkspace
                  ? []
                  : [
                      ...PRIMARY_NAV_ITEMS,
                      { id: 'blueprint' as WorkspaceTab, label: 'Schema & Prompts' },
                    ]),
                { id: 'guide' as WorkspaceTab, label: 'Buku Panduan' },
                ...(saas?.isSuperAdmin
                  ? [{ id: 'admin' as WorkspaceTab, label: 'Admin SaaS' }]
                  : []),
              ].map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectTab(item.id);
                      onCloseMobile();
                    }}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#E87D1E] text-white'
                        : 'text-slate-200 hover:bg-[#1E385D]'
                    }`}
                  >
                    <span>{item.label}</span>
                    {item.id === 'queue' && queueCount > 0 && (
                      <span className="font-mono text-xs tabular-nums">{queueCount}</span>
                    )}
                    {item.id === 'research' && activeAlgorithmRulesCount > 0 && (
                      <span className="font-mono text-xs tabular-nums text-[#5EEAD4]">
                        {activeAlgorithmRulesCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
            <div className="p-3 border-t border-[#243E63] shrink-0 space-y-2 pwa-safe-bottom">
              {saas && !(saas.isSignedIn && (saas.isSharedWorkspace || saas.isPureTeamAssistant)) && (
                <button
                  type="button"
                  onClick={() => {
                    onCloseMobile();
                    saas.onOpenUpgrade();
                  }}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs font-semibold text-white bg-[#1E385D] hover:bg-[#274775] border border-[#325484] transition-colors"
                >
                  <span className="inline-flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-[#F59E3F]" />
                    <span>
                      {saas.isSuperAdmin
                        ? 'Pratinjau Paket SaaS'
                        : saas.isSignedIn
                        ? `Paket ${saas.access.planLabel}`
                        : 'Lihat Paket & Harga'}
                    </span>
                  </span>
                  {saas.isSignedIn && !saas.isSuperAdmin && (
                    <span className="font-mono tabular-nums text-[#5EEAD4]">
                      {saas.access.remainingCredits}/{saas.access.monthlyCreditLimit}
                    </span>
                  )}
                </button>
              )}
              {onOpenRemoteScanner && (
                <button
                  type="button"
                  onClick={() => {
                    onCloseMobile();
                    onOpenRemoteScanner();
                  }}
                  className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg text-sm font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] transition-colors"
                >
                  <QrCode className="w-4 h-4" />
                  <span>Remote Teleprompter (Scan QR)</span>
                </button>
              )}
              <PWAInstallButton
                variant="drawer"
                onInstalled={() => {
                  onCloseMobile();
                  onNotify?.('Marketeam berhasil di-install ke perangkat Anda.');
                }}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
