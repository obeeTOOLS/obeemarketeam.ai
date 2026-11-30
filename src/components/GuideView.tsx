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
    title: 'Isi Brand Brain (Otak Merek)',
    accent: 'teal',
    description:
      'Semua agen AI membaca konteks merek dari Brand Brain secara otomatis. Cukup isi satu kali agar setiap riset, caption, iklan, dan artikel SEO tetap konsisten dengan suara merek Anda.',
    howTo: [
      'Gunakan fitur Auto-Ingest dari URL Website atau Media Sosial (Instagram/TikTok) — plus kolom opsional Bio & contoh caption — agar AI mengisi Brand Brain otomatis.',
      'Lengkapi Detail Produk/Harga, USP utama, Target Audiens, dan daftar kompetitor.',
      'Tetapkan Tone of Voice, kata wajib, serta kata pantangan yang diawasi oleh Guardrail Checker.',
    ],
    actionLabel: 'Buka Brand Brain',
    targetTab: 'brand',
  },
  {
    step: 'Langkah 02',
    title: 'Jalankan One-Click Campaign Generator',
    accent: 'orange',
    description:
      'Masukkan satu tujuan kampanye singkat (contoh: "Launch promo akhir tahun diskon 35%"). Orchestrator akan memicu sub-agen secara berantai menghasilkan paket kampanye lengkap.',
    howTo: [
      'Pilih Ad Objective (Sales / Leads / Traffic) dan Bahasa Output (ID / EN).',
      'Centang Live Google Search Grounding agar Market Researcher menarik referensi web terbaru.',
      'Pantau progres real-time: Orchestrator → Researcher → Copywriter → Performance Ads → (opsional SEO).',
    ],
    actionLabel: 'Buka Campaign Studio',
    targetTab: 'campaign',
  },
  {
    step: 'Langkah 03',
    title: 'Sempurnakan dengan Refine / Revise',
    accent: 'teal',
    description:
      'Tidak perlu mengulang seluruh kampanye jika hanya satu bagian yang kurang pas. Setiap hasil agen memiliki kolom Refine / Revise terisolasi.',
    howTo: [
      'Buka tab agen yang ingin diubah (misal Copywriter atau Performance Ads).',
      'Ketik arahan revisi spesifik, misal "Buat hook 3 detik pertama lebih tajam & fokus ke masalah kulit kering".',
      'Klik Terapkan Revisi — sistem hanya memproses ulang agen tersebut sambil mempertahankan struktur JSON.',
    ],
    actionLabel: 'Coba di Campaign Studio',
    targetTab: 'campaign',
  },
  {
    step: 'Langkah 04',
    title: 'Gunakan SEO Studio & Campaign Analyst Mandiri',
    accent: 'orange',
    description:
      'Selain pipeline 1-klik, Anda dapat mengaktifkan Agent 4 (SEO Writer) untuk trafik organik dan Agent 5 (Campaign Analyst) untuk mengevaluasi data iklan berjalan.',
    howTo: [
      'Di SEO Studio: masukkan seed keyword & search intent untuk menghasilkan klaster kata kunci, meta tags SERP, dan artikel Markdown.',
      'Di Campaign Analyst: input manual atau unggah CSV laporan Meta/Google Ads untuk audit bottleneck, lalu klik "Buat Variasi Iklan Optimasi" (Closed-Loop Challenger Ads) untuk langsung menghasilkan iklan tandingan ke Queue.',
    ],
    actionLabel: 'Buka Campaign Analyst',
    targetTab: 'analyst',
  },
  {
    step: 'Langkah 05',
    title: 'Kalender 30 Hari, Guardrail & Webhook Auto-Publish',
    accent: 'teal',
    description:
      'Susun jadwal konten 1 bulan penuh, kumpulkan naskah dalam status Draft/Approved/Scheduled, audit kepatuhan iklan, lalu ekspor atau kirim otomatis via Webhook.',
    howTo: [
      'Gunakan tab "Kalender 30 Hari AI" untuk membuat 12–30 slot konten terjadwal lalu masukkan semuanya ke Queue dalam 1 klik.',
      'Jalankan Cek Guardrail AI (dan pemindai kata pantangan instan) lalu klik "Terapkan Versi Aman" sebelum tayang.',
      'Hubungkan URL HTTPS Make.com / n8n / Zapier di tab "Webhook Auto-Publish" untuk mengirim konten Approved/Scheduled otomatis, atau ekspor CSV/Markdown/JSON.',
    ],
    actionLabel: 'Buka Content Queue',
    targetTab: 'queue',
  },
];

const AGENT_ROLES = [
  {
    code: '00',
    name: 'Orchestrator / Marketing Director',
    model: 'gemini-4-hydrogen (High Thinking)',
    output: 'Strategic Brief, Positioning, Target KPI, Delegasi Tugas',
  },
  {
    code: '01',
    name: 'Market & Trend Researcher',
    model: 'gemini-4-hydrogen (High + Search)',
    output: 'Audience Persona, Celah Kompetitor, Tren Pasar, Hooks',
  },
  {
    code: '02',
    name: 'Content Strategist & Copywriter',
    model: 'gemini-4-hydrogen (Fast)',
    output: 'Script TikTok, IG, LinkedIn, 3 Email Drip, Landing Page',
  },
  {
    code: '03',
    name: 'Performance Ads Specialist',
    model: 'gemini-4-hydrogen (Fast)',
    output: 'Meta Ads & Google Ads (AIDA/PAS), Creative Brief, Targeting',
  },
  {
    code: '04',
    name: 'SEO & Blog Writer',
    model: 'gemini-4-hydrogen (Fast)',
    output: 'Keyword Clusters, Meta Tags SERP, Outline, Artikel SEO',
  },
  {
    code: '05',
    name: 'Campaign Analyst & Optimizer',
    model: 'gemini-4-hydrogen (High Thinking)',
    output: 'Diagnosis Bottleneck Funnel, Matriks A/B Test, Action Plan',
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
              Alur kerja lengkap mengoperasikan tim digital marketing multi-agen otonom dari setup merek hingga ekspor jadwal konten.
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
          {/* 5 Step Cards matching the Ecosystem Teal & Orange Top-Bar Card Motif */}
          <div>
            <p className="text-sm font-semibold text-[#162A47] mb-4">
              Ikuti 5 tahapan operasional berikut untuk mendapatkan hasil kampanye yang tajam dan konsisten:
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

          {/* Agent Matrix Reference Table */}
          <div className="pt-6 border-t border-[#E6DFD5]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <h2 className="text-base font-bold text-[#162A47]">
                Pembagian Tugas & Model AI (Orchestrator + 5 Sub-Agen)
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('blueprint')}
                className="text-xs font-semibold text-[#1A7A62] hover:underline self-start sm:self-auto"
              >
                Lihat System Prompts & JSON Schema Lengkap →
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
