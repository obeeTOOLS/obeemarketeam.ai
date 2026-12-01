import { BookOpen, Menu, User, X } from 'lucide-react';
import { isPersonalBrand, type BrandBrain } from '../shared/marketingTypes';
import { PWAInstallButton } from './PWAInstallButton';

export type WorkspaceTab =
  | 'campaign'
  | 'brand'
  | 'seo'
  | 'analyst'
  | 'queue'
  | 'blueprint'
  | 'guide';

interface TopNavProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  brands: BrandBrain[];
  activeBrand: BrandBrain;
  onSelectBrand: (id: string) => void;
  queueCount: number;
  mobileOpen: boolean;
  onOpenMobile: () => void;
  onCloseMobile: () => void;
  onNotify?: (message: string) => void;
}

const PRIMARY_NAV_ITEMS: Array<{ id: WorkspaceTab; label: string }> = [
  { id: 'campaign', label: 'Campaign Studio' },
  { id: 'brand', label: 'Brand Brain' },
  { id: 'seo', label: 'SEO Studio' },
  { id: 'analyst', label: 'Campaign Analyst' },
  { id: 'queue', label: 'Content Queue' },
  { id: 'blueprint', label: 'Schema & Prompts' },
];

export function TopNav({
  activeTab,
  onSelectTab,
  brands,
  activeBrand,
  onSelectBrand,
  queueCount,
  mobileOpen,
  onOpenMobile,
  onCloseMobile,
  onNotify,
}: TopNavProps) {
  return (
    <>
      {/* Signature Deep Navy Ecosystem Header */}
      <header className="sticky top-0 z-40 bg-[#162A47] text-white border-b border-[#243E63] pwa-safe-top">
        <div className="pwa-header-bar pwa-safe-x max-w-7xl mx-auto h-16 flex items-center justify-between gap-3 sm:gap-6">
          {/* Zone 1: Crisp Brand Wordmark */}
          <div className="flex items-center gap-3 shrink-0">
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
              className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
            >
              Marketeam AI
            </button>
          </div>

          {/* Zone 2: Clean Single-Line Navigation Links with Warm Orange Active Underline */}
          <nav
            className="hidden lg:flex items-center gap-6 h-full"
            aria-label="Navigasi Utama"
          >
            {PRIMARY_NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`relative h-full inline-flex items-center gap-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-[#F59E3F]'
                      : 'text-slate-200 hover:text-white'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.id === 'queue' && queueCount > 0 && (
                    <span className="font-mono text-xs tabular-nums text-[#5EEAD4]">
                      ({queueCount})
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

          {/* Zone 3: Install App (PWA) & Buku Panduan */}
          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton
              variant="header"
              onInstalled={() =>
                onNotify?.('Marketeam AI berhasil di-install ke perangkat Anda.')
              }
            />
            <button
              type="button"
              onClick={() => onSelectTab('guide')}
              title="Buku Panduan"
              aria-label="Buku Panduan"
              className={`inline-flex items-center gap-2 h-9 px-3 sm:px-4 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'guide'
                  ? 'bg-[#D26D14] text-white ring-2 ring-[#F59E3F]/50'
                  : 'bg-[#E87D1E] hover:bg-[#D26D14] text-white'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Buku Panduan</span>
            </button>
          </div>
        </div>
      </header>

      {/* Ecosystem White Floating Brand Context Bar */}
      <div className="pwa-safe-x max-w-7xl mx-auto pt-4 sm:pt-5">
        <div className="bg-white border border-[#E6DFD5] rounded-xl px-4 py-3 shadow-[0_2px_10px_rgba(22,42,71,0.04)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 min-w-0">
            <label
              htmlFor="topbar-brand-switcher"
              className="text-xs font-semibold text-[#64748B] whitespace-nowrap"
            >
              Brand Brain Aktif:
            </label>
            <select
              id="topbar-brand-switcher"
              value={activeBrand.id}
              onChange={(e) => onSelectBrand(e.target.value)}
              className="h-8 px-2.5 text-xs font-semibold text-[#162A47] bg-[#FAF6F0] border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none max-w-[220px]"
            >
              {brands.map((brand) => (
                <option key={brand.id} value={brand.id}>
                  {brand.brandName}
                  {isPersonalBrand(brand) ? ' · Personal' : ''} ({brand.defaultLanguage.toUpperCase()})
                </option>
              ))}
            </select>
            {isPersonalBrand(activeBrand) && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FFF5EA] border border-[#E87D1E]/40 text-[11px] font-semibold text-[#C65F0E] whitespace-nowrap">
                <User className="w-3 h-3" />
                <span>Personal Brand</span>
              </span>
            )}
            <span className="hidden md:inline text-[#CBD5E1]" aria-hidden="true">
              ·
            </span>
            <span className="hidden md:inline text-xs text-[#475569] truncate max-w-md">
              {activeBrand.industryNiche}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onSelectTab('brand')}
              className="h-8 px-3 text-xs font-medium text-[#162A47] bg-[#FAF6F0] hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Kelola Brand Brain
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('queue')}
              className="h-8 px-3 text-xs font-medium text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Antrean 24/7{' '}
              <span className="font-mono tabular-nums">({queueCount})</span>
            </button>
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
              <span className="font-display text-lg font-bold tracking-tight">
                Marketeam AI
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
              {[...PRIMARY_NAV_ITEMS, { id: 'guide' as WorkspaceTab, label: 'Buku Panduan' }].map(
                (item) => {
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
                    </button>
                  );
                }
              )}
            </nav>
            <div className="p-3 border-t border-[#243E63] shrink-0 pwa-safe-bottom">
              <PWAInstallButton
                variant="drawer"
                onInstalled={() => {
                  onCloseMobile();
                  onNotify?.('Marketeam AI berhasil di-install ke perangkat Anda.');
                }}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
