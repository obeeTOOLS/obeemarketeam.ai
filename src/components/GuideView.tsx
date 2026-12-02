import { ArrowRight } from 'lucide-react';
import type { WorkspaceTab } from './TopNav';

interface GuideViewProps {
  onNavigate: (tab: WorkspaceTab) => void;
}

const WORKFLOW_STEPS: Array<{
  step: string;
  title: string;
  accent: 'teal' | 'orange';
  description: string;
  howTo: string[];
  actionLabel: string;
  targetTab: WorkspaceTab;
}> = [
  {
    step: 'Langkah 01',
    title: 'Cloud Sync, Mode Tim (Undang Asisten) & Brand Brain',
    accent: 'teal',
    description:
      'Masuk dengan Google agar data sinkron di Laptop, HP, & Tablet — lalu undang asisten atau klien memakai akun Google mereka sendiri lewat Mode Tim.',
    howTo: [
      'Klik "Sign in with Google" di bar atas untuk menyinkronkan Brand Brain, Content Queue, Kampanye, Kalender 30 Hari, dan Webhook secara real-time lintas perangkat.',
      'Klik tombol "Mode Tim" untuk mengundang email Google Asisten (Editor — bisa edit Queue, Kalender, Visual & Kampanye tanpa akses Webhook/hapus Brand) atau Klien (Viewer — baca saja), lengkap dengan cabut akses instan.',
      'Pilih Mode Bisnis atau Mode Personal Brand di Brand Brain, gunakan Auto-Ingest URL, atur Identitas Visual, isi Showcase Vault, atau ekspor Backup .json kapan saja.',
    ],
    actionLabel: 'Buka Brand Brain',
    targetTab: 'brand',
  },
  {
    step: 'Langkah 02',
    title: 'Buat Strategi: Campaign Studio & Kalender 30 Hari AI',
    accent: 'orange',
    description:
      'Susun paket kampanye penuh atau jadwal konten bulanan 12–30 slot yang seimbang antara Awareness, Engagement, Social Proof, dan Conversion.',
    howTo: [
      'Di Campaign Studio: tulis 1 tujuan kampanye untuk memicu Orchestrator → Researcher (+ Google Search) → Copywriter → Performance Ads, lalu revisi satuan via Refine/Revise.',
      'Di Content Queue → tab Kalender 30 Hari AI: pilih tema, tanggal mulai, dan jumlah slot, lalu klik "1-Klik Poster & Masuk Queue" agar seluruh slot langsung masuk antrean beserta posternya.',
      'Gunakan tombol "Kalender Bulanan" (Senin–Minggu) serta filter cepat "Hari Ini / 7 Hari Ke Depan" di Content Queue untuk memantau jadwal lintas semua klien, pindah tanggal lewat drag & drop (atau tombol Pindah Tanggal di HP/Tablet), dan isi celah hari kosong 1 klik.',
    ],
    actionLabel: 'Buka Campaign Studio',
    targetTab: 'campaign',
  },
  {
    step: 'Langkah 03',
    title: 'Script Video, Teleprompter & Shot List Syuting',
    accent: 'teal',
    description:
      'Ubah slot Content Queue menjadi Artikel SEO, Script YouTube, atau Reels, lalu langsung rekam menggunakan Teleprompter bawaan tanpa pindah aplikasi.',
    howTo: [
      'Klik ikon Clapperboard di Content Queue (atau pilih di SEO Studio), tentukan format (Artikel Blog / Script YouTube / Reels), lalu centang "Reframe ke Angle Otoritas" bila perlu.',
      'Klik "Buka Teleprompter" (di SEO Studio & Editor Queue) untuk layar penuh auto-scroll, atur kecepatan/font, Mirror mode, dan sembunyikan cue B-Roll.',
      'Klik tab "Edit Naskah" di dalam Teleprompter bila ingin menyesuaikan kata/intonasi saat latihan — perubahan langsung tersimpan ke naskah utama & kembali ke posisi baca terakhir, lengkap dengan tab Shot List.',
    ],
    actionLabel: 'Buka SEO & Script Studio',
    targetTab: 'seo',
  },
  {
    step: 'Langkah 04',
    title: 'Visual Studio (Cover Reels 9:16 Safe-Zone, AI Pilih Foto Drive & Carousel)',
    accent: 'orange',
    description:
      'Buat Cover Reels/TikTok 9:16 anti-terpotong, biarkan AI memilihkan foto terbaik dari folder Google Drive Anda, desain Carousel 5–7 slide, dan gandakan ke 4 kanal.',
    howTo: [
      'Gunakan tombol "Preset Cover Reels 9:16" di Kartu Visual untuk mengaktifkan Auto-Safe Layout + garis panduan transparan agar judul & CTA tidak tertutup caption/ikon IG & TikTok dan tetap rapi di Grid Profil 3:4 / 1:1.',
      'Buka "Pustaka Foto" → tab "Google Drive", lalu klik "AI Pilih Foto Cocok" agar AI memindai folder & subfolder Drive dan merekomendasikan foto paling pas untuk Cover maupun seluruh Slide 1–N Carousel.',
      'Gunakan "Optimasi Teks Slide AI" di Carousel 5–7 Slide, lalu klik "Repurpose 4 Kanal" untuk menggandakan 1 konten ke IG Carousel, Script Reels/TikTok, LinkedIn/Threads, dan WhatsApp/Email otomatis masuk Queue.',
      'Filter "Menunggu Produksi" lalu klik "Brief Produksi" untuk menyalin brief siap kirim WhatsApp, mencetak lembar syuting PDF, atau menandai semua Draft menjadi In Production.',
    ],
    actionLabel: 'Buka Content Queue',
    targetTab: 'queue',
  },
  {
    step: 'Langkah 05',
    title: 'Auto-Publish Multi-Klien via Webhook Make.com',
    accent: 'teal',
    description:
      'Kirim konten berstatus Approved/Scheduled secara otomatis ke akun media sosial masing-masing klien tanpa risiko terkirim ganda.',
    howTo: [
      'Pasang URL Webhook HTTPS Make.com / n8n / Zapier di tab Webhook Auto-Publish (otomatis membawa brandName, imageUrl, serta carouselImageUrls bila item memakai Carousel).',
      'Saat kirim batch, sistem hanya mengirim konten berstatus Approved atau Scheduled sesuai klien yang dipilih atau auto-route semua klien.',
      'Begitu Webhook berhasil merespons sukses, status konten otomatis berubah menjadi Published beserta tanggal tayangnya.',
    ],
    actionLabel: 'Buka Webhook Auto-Publish',
    targetTab: 'queue',
  },
  {
    step: 'Langkah 06',
    title: 'Dashboard Progres Lintas Klien, Laporan PDF A4 & Audit AI',
    accent: 'orange',
    description:
      'Pantau progres konten semua klien dalam 1 dashboard, cetak Laporan Performa PDF A4 siap kirim, dan simpan riwayat audit Post-Publish Lab otomatis di Cloud.',
    howTo: [
      'Di tab Campaign Analyst → Dashboard Progres & Klien: filter per klien & periode (7/30 hari, bulan ini, semua), pantau grafik ritme mingguan, distribusi kanal, dan matriks penyelesaian lintas klien.',
      'Klik "Laporan PDF Klien" (atau tombol Laporan PDF di baris klien mana saja) untuk mengedit Catatan Eksekutif, mencetak/simpan PDF A4 rapi, atau menyalin Ringkasan WA siap kirim ke klien.',
      'Di tab Post-Publish Lab & Audit AI: jalankan audit Paid Ads (CSV/Challenger Ads) atau Organik Kreator (3s Hold Rate → 3 Script Re-Hook) — seluruh hasil audit otomatis tersimpan di Cloud & ikut masuk ke Laporan PDF klien.',
    ],
    actionLabel: 'Buka Dashboard & Analyst',
    targetTab: 'analyst',
  },
];

const PIPELINE_STAGES = [
  {
    status: 'Draft',
    color: 'text-[#D26D14]',
    meaning: 'Ide / naskah awal baru dibuat. Masuk filter "Menunggu Produksi".',
  },
  {
    status: 'In Production',
    color: 'text-[#B45309]',
    meaning: 'Sedang proses syuting, desain poster, atau editing. Masuk filter "Menunggu Produksi".',
  },
  {
    status: 'Approved',
    color: 'text-[#0F766E]',
    meaning: 'Naskah & visual sudah final, lolos Guardrail, siap dikirim ke Webhook.',
  },
  {
    status: 'Scheduled',
    color: 'text-[#162A47]',
    meaning: 'Sudah memiliki tanggal & jam tayang, siap dipublikasikan atau dikirim via Webhook.',
  },
  {
    status: 'Published',
    color: 'text-[#1A7A62]',
    meaning: 'Sudah tayang (otomatis dari Webhook sukses atau 1-klik "Tandai Tayang"). Aman dari kirim ganda & siap diaudit di Post-Publish Lab.',
  },
];

const AGENT_ROLES = [
  {
    code: '00',
    name: 'Orchestrator / Marketing Director',
    model: 'gemini-4-hydrogen (High Thinking)',
    output: 'Strategic Brief, Positioning, Target KPI, Delegasi Tugas (termasuk Showcase Vault)',
  },
  {
    code: '01',
    name: 'Market & Trend Researcher',
    model: 'gemini-4-hydrogen (High + Search)',
    output: 'Audience Persona, Celah Kompetitor, Tren Pasar Live, Hooks',
  },
  {
    code: '02',
    name: 'Content Strategist & Copywriter',
    model: 'gemini-4-hydrogen (Fast)',
    output: 'Script TikTok, IG, LinkedIn, Email Drip, Kalender 30 Hari, Carousel AI & Repurpose 4 Kanal',
  },
  {
    code: '03',
    name: 'Performance Ads Specialist',
    model: 'gemini-4-hydrogen (Fast)',
    output: 'Meta Ads & Google Ads (AIDA/PAS), Creative Brief, Targeting & Challenger Ads',
  },
  {
    code: '04',
    name: 'SEO, Artikel & Video Script Writer',
    model: 'gemini-4-hydrogen (Fast)',
    output: 'Artikel Blog SEO, Script YouTube, Script Reels/Shorts + Authority Reframer',
  },
  {
    code: '05',
    name: 'Campaign & Organic Content Analyst',
    model: 'gemini-4-hydrogen (High Thinking)',
    output: 'Audit Paid Ads (CSV/Challenger Ads) & Organik Lab (3s Hold Rate → 3 Script Re-Hook)',
  },
];

export function GuideView({ onNavigate }: GuideViewProps) {
  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Main Ecosystem Navy-Header Feature Card */}
      <section className="bg-white border border-[#E6DFD5] rounded-2xl overflow-hidden shadow-[0_2px_12px_rgba(22,42,71,0.05)]">
        <div className="bg-[#162A47] px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              Panduan Cara Kerja Marketeam AI
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Alur kerja lengkap dari Brand Brain, Showcase Vault &amp; Backup Workspace, Kalender, Poster &amp; Carousel 5–7 Slide, Repurpose 4 Kanal, Script + Teleprompter, Brief Produksi Asisten, Webhook Auto-Publish, hingga Closed-Loop Organik Re-Hook.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('campaign')}
            className="inline-flex items-center gap-2 h-9 px-4 text-xs font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
          >
            <span>Mulai Buat Kampanye</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="p-6 space-y-8">
          {/* 6 Step Cards matching the Ecosystem Teal & Orange Top-Bar Card Motif */}
          <div>
            <p className="text-sm font-semibold text-[#162A47] mb-4">
              Ikuti 6 tahapan operasional berikut untuk menjalankan mesin konten &amp; kampanye secara konsisten dari ide hingga evaluasi performa:
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {WORKFLOW_STEPS.map((item) => {
                const isTeal = item.accent === 'teal';
                return (
                  <div
                    key={item.step}
                    className={`bg-white rounded-xl p-5 border flex flex-col justify-between gap-4 ${
                      isTeal ? 'border-[#1A7A62]/45' : 'border-[#E87D1E]/55'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          aria-hidden="true"
                          className={`block w-8 h-1.5 rounded-full ${
                            isTeal ? 'bg-[#1A7A62]' : 'bg-[#E87D1E]'
                          }`}
                        />
                        <span className="font-mono text-xs font-medium text-[#64748B]">
                          {item.step}
                        </span>
                      </div>

                      <h2 className="text-base font-bold text-[#162A47] leading-snug">
                        {item.title}
                      </h2>

                      <p className="text-xs text-[#475569] leading-relaxed">
                        {item.description}
                      </p>

                      <ul className="space-y-1.5 text-xs text-[#162A47] pt-1">
                        {item.howTo.map((point, idx) => (
                          <li key={idx} className="leading-relaxed">
                            • {point}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-3 border-t border-[#E6DFD5]">
                      <button
                        type="button"
                        onClick={() => onNavigate(item.targetTab)}
                        className={`inline-flex items-center gap-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                          isTeal
                            ? 'text-[#1A7A62] hover:text-[#14634F]'
                            : 'text-[#D26D14] hover:text-[#B4590B]'
                        }`}
                      >
                        <span>{item.actionLabel}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 5-Stage Production Pipeline Quick Reference */}
          <div className="pt-6 border-t border-[#E6DFD5]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <h2 className="text-base font-bold text-[#162A47]">
                Panduan Status Produksi 5 Tahap di Content Queue
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('queue')}
                className="text-xs font-semibold text-[#1A7A62] hover:underline self-start sm:self-auto"
              >
                Kelola Antrean Sekarang →
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {PIPELINE_STAGES.map((stage, idx) => (
                <div
                  key={stage.status}
                  className="p-3.5 bg-[#FAF6F0]/80 border border-[#E6DFD5] rounded-xl space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-xs font-bold ${stage.color}`}>{stage.status}</span>
                    <span className="font-mono text-[11px] text-[#64748B] tabular-nums">
                      0{idx + 1}
                    </span>
                  </div>
                  <p className="text-xs text-[#475569] leading-relaxed">{stage.meaning}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Agent Matrix Reference Table */}
          <div className="pt-6 border-t border-[#E6DFD5]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <h2 className="text-base font-bold text-[#162A47]">
                Pembagian Tugas &amp; Model AI (Orchestrator + 5 Sub-Agen)
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('blueprint')}
                className="text-xs font-semibold text-[#1A7A62] hover:underline self-start sm:self-auto"
              >
                Lihat System Prompts &amp; JSON Schema Lengkap →
              </button>
            </div>
            <div className="overflow-x-auto border border-[#E6DFD5] rounded-xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F7F3EC] border-b border-[#E6DFD5] text-[#475569]">
                    <th className="py-2.5 px-4 font-semibold">Kode</th>
                    <th className="py-2.5 px-4 font-semibold">Peran Agen</th>
                    <th className="py-2.5 px-4 font-semibold">Model Gemini</th>
                    <th className="py-2.5 px-4 font-semibold">Output Terstruktur (JSON)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6DFD5]">
                  {AGENT_ROLES.map((agent) => (
                    <tr key={agent.code} className="hover:bg-[#FAF6F0]/70">
                      <td className="py-3 px-4 font-mono font-semibold text-[#64748B] tabular-nums">
                        {agent.code}
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#162A47] whitespace-nowrap">
                        {agent.name}
                      </td>
                      <td className="py-3 px-4 font-mono text-[#1A7A62] whitespace-nowrap">
                        {agent.model}
                      </td>
                      <td className="py-3 px-4 text-[#334155]">{agent.output}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
