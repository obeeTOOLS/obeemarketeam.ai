import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Clapperboard,
  ExternalLink,
  Film,
  Layers,
  Scissors,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import { DEFAULT_BUSINESS_MACHINE_URL } from '../lib/businessMachineBridge';
import {
  DEFAULT_CUTFLOW_STUDIO_URL,
  DEFAULT_OBEEMOTION_STUDIO_URL,
  DEFAULT_OBEEMOTION_URL,
} from '../lib/obeeMotionBridge';
import type { WorkspaceTab } from './TopNav';

interface EcosystemGuideSectionProps {
  onNavigate: (tab: WorkspaceTab) => void;
}

const ECOSYSTEM_PILLARS = [
  {
    step: 'APP 01',
    name: 'obee Business Machine',
    role: 'Pabrik Produk Digital & Penawaran',
    accentBorder: 'border-[#0F766E]/45',
    badgeBg: 'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]',
    url: DEFAULT_BUSINESS_MACHINE_URL,
    highlights: [
      'Modul 01: Riset pasar & ideasi produk digital (E-Book, Template, Mini Course).',
      'Modul 02: Susun Landing Page, harga promo/normal & link checkout (Lynk.id / Mayar / Scalev).',
      'Modul 03: Hasilkan copy Meta Ads & Konten Organik Instagram siap ekspor .json.',
    ],
  },
  {
    step: 'APP 02',
    name: 'MARKETEAM',
    role: 'Otak Brand, Antrean Konten & Distribusi',
    accentBorder: 'border-[#162A47]/45',
    badgeBg: 'bg-[#EEF2FF] text-[#162A47] border-[#CBD5E1]',
    url: null,
    highlights: [
      'Brand Brain menyimpan identitas brand, USP, audiens, & katalog produk secara terpusat.',
      'Content Queue menampung hasil impor sebagai Draft aman, dilengkapi Guardrail AI & Visual Studio.',
      'Jadwal WIB 24/7 (Auto-Publish Make.com / QStash), Upload HP via QR, dan Evaluasi Analyst.',
    ],
  },
  {
    step: 'APP 03',
    name: 'KineticFlow',
    role: 'Studio Video Tipografi Kinetik Cepat',
    accentBorder: 'border-[#0F766E]/50',
    badgeBg: 'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]',
    url: DEFAULT_OBEEMOTION_URL,
    highlights: [
      'Terima naskah 1-klik lewat tombol KineticFlow ↗ maupun unggah Video Studio JSON.',
      'Cocok untuk Reels tipografi kinetik cepat 9:16 lengkap dengan Narator AI & BGM ducking.',
      'Hasil render MP4 siap langsung diunggah kembali ke Content Queue MARKETEAM.',
    ],
  },
  {
    step: 'APP 04',
    name: 'obeeMotion',
    role: 'AI Motion Explainer, B-Roll Studio & Narator AI',
    accentBorder: 'border-[#0E7490]/50',
    badgeBg: 'bg-[#ECFEFF] text-[#0E7490] border-[#A5F3FC]',
    url: DEFAULT_OBEEMOTION_STUDIO_URL,
    highlights: [
      'Terima paket naskah & warna aksen brand via tombol obeeMotion ↗ tanpa menimpa proyek aktif.',
      'Bisa 1-klik ke AI Motion Explainer, B-Roll Studio (Gaya Raymond Chin), atau Timeline Track Teks + Narator AI 6 persona.',
      'Dilengkapi panduan Safe-Zone 9:16 yang identik dengan MARKETEAM agar caption aman di Reels/TikTok.',
    ],
  },
  {
    step: 'APP 05',
    name: 'CutFlow Studio',
    role: 'AI Video Editor & Motion Director',
    accentBorder: 'border-[#C2410C]/50',
    badgeBg: 'bg-[#FFF7ED] text-[#C2410C] border-[#FED7AA]',
    url: DEFAULT_CUTFLOW_STUDIO_URL,
    highlights: [
      'Terima naskah & warna aksen brand via tombol CutFlow ↗ atau impor batch Video Studio JSON.',
      '1-klik isi Form Analisis Tab Studio atau buat Draft Timeline instan dengan sorotan kata kunci berwarna brand.',
      'Mendukung panduan Safe-Zone 9:16 serta ekspor SRT, FCPXML, Premiere XML, dan JSON rencana editing.',
    ],
  },
];

const END_TO_END_STEPS: Array<{
  code: string;
  routeLabel: string;
  title: string;
  accent: 'teal' | 'navy' | 'orange';
  summary: string;
  actions: string[];
  navButton?: { label: string; tab: WorkspaceTab };
}> = [
  {
    code: '01',
    routeLabel: 'MARKETEAM (Brand Brain) → obee Business Machine',
    title: 'Kirim Konteks Brand dengan 1 Klik',
    accent: 'teal',
    summary:
      'Mulai dari profil brand yang sudah matang di MARKETEAM agar produk digital yang dirancang tidak melenceng dari audiens & USP Anda.',
    actions: [
      'Buka tab Brand Brain dan pilih brand yang ingin dibuatkan produk digitalnya.',
      'Di toolbar atas Brand Brain, klik tombol "Buat Produk Digital (Business Machine) ↗".',
      'Konteks Brand (nama brand, niche, audiens, USP, pain points, gaya bahasa) otomatis terkirim lewat URL ke obee Business Machine dan ringkasannya disalin ke clipboard sebagai cadangan.',
    ],
    navButton: { label: 'Buka Brand Brain', tab: 'brand' },
  },
  {
    code: '02',
    routeLabel: 'Di dalam obee Business Machine (Modul 01 → 03)',
    title: 'Rancang Produk Digital, Offer & Paket Promo',
    accent: 'navy',
    summary:
      'Gunakan alur Modul 01–03 di obee Business Machine dari validasi ide hingga naskah iklan & konten organik.',
    actions: [
      'Modul 01 (Ideator & Creator): validasi ide produk digital sesuai konteks brand dari MARKETEAM.',
      'Modul 02 (Landing Page & Offer): tentukan harga promo/normal, ringkasan nilai utama, dan tempel link checkout (Lynk.id / Mayar / Scalev).',
      'Modul 03 (Meta Ads & Konten IG): generate variasi copy iklan Meta Ads dan konten organik Instagram, lalu klik "Ekspor ke MARKETEAM (.json)" (atau Salin JSON).',
    ],
  },
  {
    code: '03',
    routeLabel: 'obee Business Machine → MARKETEAM (Content Queue)',
    title: 'Impor Paket .JSON ke Content Queue (Mode Draft Aman)',
    accent: 'orange',
    summary:
      'Pindahkan seluruh hasil Modul 02–03 ke MARKETEAM dalam hitungan detik tanpa mengganggu jadwal atau konten yang sedang berjalan.',
    actions: [
      'Buka tab Content Queue di MARKETEAM lalu klik tombol "Impor Business Machine".',
      'Unggah file .json dari Business Machine (atau tempel langsung teks JSON), lalu pilih Target Brand Brain.',
      'Centang opsi "Tambahkan info produk & link checkout ke Brand Brain" agar katalog produk & Showcase Brand otomatis bertambah tanpa menimpa data lama.',
      'Pilih konten yang diinginkan lalu klik "Impor ke Content Queue (Draft)". Semua item masuk dengan status Draft & Auto-Publish nonaktif.',
    ],
    navButton: { label: 'Buka Content Queue', tab: 'queue' },
  },
  {
    code: '04',
    routeLabel: 'MARKETEAM (Content Queue) → KineticFlow / obeeMotion / CutFlow',
    title: 'Ubah Naskah Terpilih Menjadi Video 9:16 di 3 Studio Video',
    accent: 'teal',
    summary:
      'Pilih konten video pendek (Reels / TikTok / Shorts) lalu kirim langsung ke studio yang paling sesuai gaya produksinya tanpa copy-paste manual.',
    actions: [
      'Mode 1 Konten (Deep-Link 1-Klik): buka editor item di Content Queue → klik tombol "KineticFlow ↗", "obeeMotion ↗", atau "CutFlow ↗". Brand, judul, naskah, tagline, warna aksen brand, dan CTA langsung terisi otomatis.',
      'Mode Produksi Massal (Batch JSON): centang beberapa konten di Content Queue → klik "Video Studio JSON" → unggah file .json di tombol MARKETEAM (.json) pada KineticFlow, obeeMotion, maupun CutFlow.',
      'Gunakan KineticFlow untuk video teks cepat, obeeMotion untuk AI Motion Explainer / B-Roll / Narator AI 6 persona, atau CutFlow untuk editing segmen & ekspor SRT/FCPXML/Premiere.',
      'Untuk konten non-video (Carousel 4:5 + Review QC Gemini/Meta AI, Feed, atau IG Story 9:16), olah langsung di Visual Studio MARKETEAM.',
    ],
  },
  {
    code: '05',
    routeLabel: 'Studio Video → MARKETEAM (Jadwal Tayang & Evaluasi)',
    title: 'Pasang Video, Jadwalkan WIB & Pantau Performa',
    accent: 'orange',
    summary:
      'Tutup alur produksi di Content Queue agar seluruh aset siap tayang otomatis atau via HP, lalu evaluasi hasilnya untuk iterasi berikutnya.',
    actions: [
      'Buka kembali item konten terkait di Content Queue → unggah video hasil render di panel "Studio Video Reels & TikTok" (tambahkan Cover 9:16 & cek Guardrail AI).',
      'Ubah status ke Approved / Scheduled lalu atur Tanggal & Jam Tayang WIB (GMT+7).',
      'Pilih distribusi: aktifkan Auto-Publish (Make.com / QStash Cloud 24/7) untuk Feed/Carousel/Reels, atau klik "Buka di HP (QR)" untuk upload manual cepat dengan musik/stiker asli Instagram.',
      'Setelah tayang, evaluasi metrik organik & iklan di Campaign Analyst MARKETEAM (serta Modul 04 Ads Metric Analyzer di Business Machine) untuk bahan iterasi konten berikutnya.',
    ],
    navButton: { label: 'Buka Campaign Analyst', tab: 'analyst' },
  },
];

const QUICK_DECISION_MATRIX = [
  {
    need: 'Ingin merancang produk digital baru untuk brand yang sudah ada',
    where: 'Brand Brain → Buat Produk Digital (Business Machine) ↗',
    output: 'Konteks Brand otomatis terisi di Modul 01 Business Machine',
  },
  {
    need: 'Ingin memasukkan hasil Meta Ads & Konten IG Modul 03 ke antrean',
    where: 'Content Queue → Impor Business Machine (.json)',
    output: 'Masuk sebagai Draft aman + info produk/checkout opsional ke Brand Brain',
  },
  {
    need: 'Ingin video tipografi kinetik cepat 9:16 dari 1 naskah Queue',
    where: 'Editor Content Queue → KineticFlow ↗',
    output: 'Deep-link otomatis mengisi form KineticFlow (clipboard ikut terisi)',
  },
  {
    need: 'Ingin AI Motion Explainer, B-Roll Studio, atau Narator AI 6 persona',
    where: 'Editor Content Queue → obeeMotion ↗',
    output: 'Banner MARKETEAM muncul non-destruktif + tombol Safe-Zone 9:16',
  },
  {
    need: 'Ingin analisis video/transkrip & Draft Timeline segmen (ekspor XML/SRT)',
    where: 'Editor Content Queue → CutFlow ↗',
    output: 'Bisa isi Form Tab Studio atau buat Draft Timeline instan berwarna aksen brand',
  },
  {
    need: 'Ingin mengirim 5–10 ide konten sekaligus untuk produksi video batch',
    where: 'Centang item di Content Queue → Video Studio JSON',
    output: 'File .json standar siap diunggah ke KineticFlow, obeeMotion, maupun CutFlow',
  },
  {
    need: 'Domain Vercel salah satu studio berubah suatu saat',
    where: 'Klik ikon pengaturan (⚙) di sisi kanan tombol CutFlow / Business Machine',
    output: 'URL target baru langsung tersimpan lokal tanpa perlu ubah kode',
  },
];

export function EcosystemGuideSection({ onNavigate }: EcosystemGuideSectionProps) {
  return (
    <div className="space-y-8">
      {/* Intro Banner */}
      <div className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-3xl">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0F766E]">
            <Layers className="w-3.5 h-3.5" />
            <span>Peta Kerja Ekosistem Terhubung</span>
          </div>
          <h2 className="text-base sm:text-lg font-bold text-[#162A47]">
            obee Business Machine → MARKETEAM → KineticFlow · obeeMotion · CutFlow
          </h2>
          <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
            Kelima aplikasi memiliki peran spesifik yang saling melengkapi tanpa tumpang tindih:{' '}
            <strong>Business Machine</strong> menciptakan produk &amp; penawaran,{' '}
            <strong>MARKETEAM</strong> menjadi pusat kendali brand, antrean konten, visual, QC, &amp;
            penjadwalan, dan <strong>3 Studio Video</strong> (KineticFlow, obeeMotion, CutFlow)
            mempercepat produksi video vertikal 9:16.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href={DEFAULT_BUSINESS_MACHINE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-xs font-semibold text-white whitespace-nowrap transition-colors"
          >
            <Briefcase className="w-3.5 h-3.5 text-[#99F6E4]" />
            <span>Business Machine</span>
            <ExternalLink className="w-3 h-3 opacity-85" />
          </a>
          <a
            href={DEFAULT_OBEEMOTION_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-[#162A47] hover:bg-[#1F3A5F] text-xs font-semibold text-white whitespace-nowrap transition-colors"
          >
            <Film className="w-3.5 h-3.5 text-[#99F6E4]" />
            <span>KineticFlow</span>
            <ExternalLink className="w-3 h-3 opacity-85" />
          </a>
          <a
            href={DEFAULT_OBEEMOTION_STUDIO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-[#0E7490] hover:bg-[#155E75] text-xs font-semibold text-white whitespace-nowrap transition-colors"
          >
            <Clapperboard className="w-3.5 h-3.5 text-[#A5F3FC]" />
            <span>obeeMotion</span>
            <ExternalLink className="w-3 h-3 opacity-85" />
          </a>
          <a
            href={DEFAULT_CUTFLOW_STUDIO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-[#C2410C] hover:bg-[#9A3412] text-xs font-semibold text-white whitespace-nowrap transition-colors"
          >
            <Scissors className="w-3.5 h-3.5 text-[#FED7AA]" />
            <span>CutFlow</span>
            <ExternalLink className="w-3 h-3 opacity-85" />
          </a>
        </div>
      </div>

      {/* 3-App Role Architecture Cards */}
      <div>
        <h3 className="text-sm font-bold text-[#162A47] mb-3">
          Peran Masing-Masing Aplikasi dalam 1 Siklus Kerja
        </h3>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {ECOSYSTEM_PILLARS.map((pillar) => (
            <div
              key={pillar.step}
              className={`rounded-xl border ${pillar.accentBorder} bg-white p-4 flex flex-col justify-between gap-3`}
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded border ${pillar.badgeBg}`}
                  >
                    {pillar.step}
                  </span>
                  {pillar.url ? (
                    <a
                      href={pillar.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0F766E] hover:underline"
                    >
                      <span>Buka App</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <span className="text-[11px] font-semibold text-[#162A47]">
                      Pusat Kendali Utama
                    </span>
                  )}
                </div>
                <div>
                  <h4 className="text-sm font-bold text-[#162A47]">{pillar.name}</h4>
                  <p className="text-xs font-medium text-[#64748B] mt-0.5">{pillar.role}</p>
                </div>
                <ul className="space-y-1.5 pt-1">
                  {pillar.highlights.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2 text-xs text-[#334155] leading-relaxed"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#0F766E] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 5-Step End-to-End Playbook */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[#162A47]">
            Alur Operasional 5 Langkah (Dari Ide Produk Sampai Video Tayang)
          </h3>
          <span className="font-mono text-[11px] font-semibold text-[#64748B]">
            5 TAHAP TERINTEGRASI
          </span>
        </div>

        <div className="space-y-3.5">
          {END_TO_END_STEPS.map((step) => {
            const topBarColor =
              step.accent === 'teal'
                ? 'bg-[#0F766E]'
                : step.accent === 'orange'
                  ? 'bg-[#E87D1E]'
                  : 'bg-[#162A47]';
            const badgeStyle =
              step.accent === 'teal'
                ? 'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]'
                : step.accent === 'orange'
                  ? 'bg-[#FFF7ED] text-[#C65F0E] border-[#FED7AA]'
                  : 'bg-[#EEF2FF] text-[#162A47] border-[#CBD5E1]';

            return (
              <div
                key={step.code}
                className="rounded-xl border border-[#E6DFD5] bg-white overflow-hidden"
              >
                <div className={`h-1 w-full ${topBarColor}`} />
                <div className="p-4 sm:p-5 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`font-mono text-[11px] font-bold px-2 py-0.5 rounded border ${badgeStyle}`}
                        >
                          LANGKAH {step.code}
                        </span>
                        <span className="text-[11px] font-semibold text-[#64748B]">
                          {step.routeLabel}
                        </span>
                      </div>
                      <h4 className="text-sm sm:text-base font-bold text-[#162A47]">
                        {step.title}
                      </h4>
                    </div>
                    {step.navButton && (
                      <button
                        type="button"
                        onClick={() => onNavigate(step.navButton!.tab)}
                        className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] hover:bg-[#EEF2FF] text-xs font-semibold text-[#162A47] whitespace-nowrap self-start sm:self-center"
                      >
                        <span>{step.navButton.label}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <p className="text-xs text-[#475569] leading-relaxed">{step.summary}</p>

                  <ol className="space-y-1.5 pt-1">
                    {step.actions.map((action, idx) => (
                      <li
                        key={action}
                        className="flex items-start gap-2.5 text-xs text-[#1E293B] leading-relaxed"
                      >
                        <span className="font-mono text-[10px] font-bold text-[#64748B] bg-[#F1F5F9] rounded px-1.5 py-0.5 shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        <span>{action}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Quick Cheat Sheet Table */}
      <div className="rounded-xl border border-[#E6DFD5] bg-white overflow-hidden">
        <div className="px-4 py-3 bg-[#FAF6F0] border-b border-[#E6DFD5] flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#E87D1E]" />
          <h3 className="text-xs sm:text-sm font-bold text-[#162A47]">
            Panduan Cepat: Tombol Mana yang Dipakai?
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E6DFD5] bg-[#F8FAFC] text-[#475569]">
                <th className="py-2.5 px-4 font-semibold">Kebutuhan Harian</th>
                <th className="py-2.5 px-4 font-semibold">Lokasi Tombol</th>
                <th className="py-2.5 px-4 font-semibold">Hasil Otomatis</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6DFD5]">
              {QUICK_DECISION_MATRIX.map((row) => (
                <tr key={row.need} className="hover:bg-[#FAF8F5]">
                  <td className="py-2.5 px-4 font-medium text-[#162A47]">{row.need}</td>
                  <td className="py-2.5 px-4 font-semibold text-[#0F766E]">{row.where}</td>
                  <td className="py-2.5 px-4 text-[#475569]">{row.output}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Zero-Damage Safety Guarantee */}
      <div className="rounded-xl border border-[#99F6E4] bg-[#F0FDFA] p-4 flex flex-col sm:flex-row sm:items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-[#0F766E] shrink-0 mt-0.5" />
        <div className="space-y-1 text-xs text-[#134E4A] leading-relaxed">
          <p className="font-bold text-[#162A47]">
            Prinsip Aman (Zero-Damage) di Semua Jalur Integrasi
          </p>
          <p>
            Setiap impor dari obee Business Machine selalu masuk sebagai{' '}
            <strong>Draft baru</strong> dengan Auto-Publish nonaktif sehingga tidak akan menimpa
            konten lama atau mengganggu jadwal tayang QStash/Make.com yang sedang aktif. Opsi
            pembaruan Brand Brain juga bekerja secara <strong>append-only</strong> (hanya menambah
            ringkasan produk &amp; link checkout baru bila belum ada, tanpa menghapus data lama).
          </p>
        </div>
      </div>

      {/* Quick Footer CTA */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E6DFD5]">
        <p className="text-xs text-[#64748B]">
          Siap mencoba alur penuh? Mulai dari memilih brand di Brand Brain atau langsung impor paket{' '}
          <code>.json</code> di Content Queue.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('brand')}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-semibold text-[#162A47]"
          >
            <Briefcase className="w-3.5 h-3.5 text-[#0F766E]" />
            <span>Ke Brand Brain</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('queue')}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#E87D1E] hover:bg-[#D26D14] text-xs font-semibold text-white"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Ke Content Queue</span>
          </button>
        </div>
      </div>
    </div>
  );
}
