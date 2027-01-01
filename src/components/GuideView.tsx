import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Bot,
  Check,
  CheckCircle2,
  Clapperboard,
  FileDown,
  Layers,
  Link2,
  Loader2,
  Presentation,
} from 'lucide-react';
import type { SaasBillingConfig } from '../shared/saasTypes';
import type { WorkspaceTab } from './TopNav';
import { EcosystemGuideSection } from './EcosystemGuideSection';
import { HermesGuideSection } from './HermesGuideSection';

interface GuideViewProps {
  onNavigate: (tab: WorkspaceTab) => void;
  isSuperAdmin?: boolean;
  billingConfig?: SaasBillingConfig;
  onInsertMarketeamSaasSeries?: () => Promise<{
    added: number;
    skipped: number;
    brandName: string;
    blocked?: boolean;
  }>;
  existingSaasSeriesCount?: number;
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
    title: 'Visual Studio: Reels 9:16, Carousel, IG Story & AI Auto-Match Drive',
    accent: 'orange',
    description:
      'Unggah video Reels/TikTok MP4 hingga 100 MB, desain Cover 9:16, Carousel 5–7 slide, atau buat rangkaian IG Story Harian AI (9:16) lengkap dengan pencocokan foto Google Drive otomatis 1 klik.',
    howTo: [
      'Di editor Content Queue, buka "Studio Video Reels & TikTok" untuk unggah video MP4/MOV/WebM hingga 100 MB, pasang Cover Reels 9:16 anti-terpotong, dan sisipkan preset CTA komentar pemancing lead.',
      'Klik "Story Harian AI" di Content Queue (atau klik nama brand di pengingat Fokus Hari Ini) untuk menghasilkan 3–5 frame IG Story 9:16 siap pakai lengkap dengan ide stiker Polling, Quiz, Versus, Q&A, atau Link.',
      'Di Visual Studio Carousel/Story, klik "AI Auto-Match Drive" agar AI otomatis membaca folder Google Drive milik brand dan memasangkan foto unik ke semua slide (termasuk 2 foto otomatis untuk layout Versus, Before-After, & Torn Paper).',
      'Filter "Menunggu Produksi" lalu klik "Brief Produksi" untuk menyalin brief WA, mencetak lembar syuting PDF, atau gandakan konten ke 4 kanal lewat "Repurpose 4 Kanal".',
    ],
    actionLabel: 'Buka Content Queue',
    targetTab: 'queue',
  },
  {
    step: 'Langkah 05',
    title: 'Auto-Publish Make.com (Feed/Reels) & Upload HP via QR (Story/Manual)',
    accent: 'teal',
    description:
      'Jadwalkan postingan Feed, Carousel, dan Reels otomatis via Make.com sesuai jam WIB, atau kirim paket visual + stiker IG Story ke HP lewat QR Code untuk upload manual super cepat.',
    howTo: [
      'Pantau antrean harian lewat panel "Fokus Hari Ini" di atas Content Queue: lihat jadwal hari ini, konten yang masih perlu visual, konten siap upload HP, serta brand yang belum punya IG Story hari ini.',
      'Untuk IG Story atau upload manual dengan stiker/musik asli Instagram, klik "Buka di HP (QR)" → scan QR dengan kamera HP → simpan semua frame ke galeri → salin teks stiker & caption 1 tap → klik "Tandai Sudah Published" agar sinkron real-time ke laptop.',
      'Untuk auto-publish Feed, Carousel, & Reels: pasang URL Webhook HTTPS Make.com di tab Webhook Auto-Publish dengan 3 cabang per akun (Foto Tunggal, Carousel, Reels) dan aktifkan jadwal jam WIB (seluruh tanggal/jam aplikasi terkunci ke Asia/Jakarta GMT+7).',
      'Status konten Cloud 24/7 baru berubah menjadi Published setelah konfirmasi Delivered asli dari server QStash (atau setelah ditandai Published dari layar HP). Konten Published otomatis masuk tab Arsip setelah 7/14/30 hari agar tabel tetap ringkas, sementara Kalender Pantau tetap menampilkannya utuh.',
    ],
    actionLabel: 'Buka Content Queue & Fokus Hari Ini',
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
    output:
      'Script TikTok, IG, LinkedIn, Email Drip, Kalender 30 Hari, Story Harian AI, Carousel AI, AI Auto-Match Foto Drive & Repurpose 4 Kanal',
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

const PAID_METRICS_GLOSSARY = [
  {
    term: 'Ad Spend',
    meaning: 'Total biaya iklan yang dikeluarkan pada kampanye tersebut.',
    benchmark: 'Bandingkan dengan ROAS untuk menilai untung/rugi.',
  },
  {
    term: 'CTR (%)',
    meaning: 'Click-Through Rate — persentase orang yang mengklik iklan setelah melihatnya (Klik ÷ Tayangan).',
    benchmark: '<1% hook/visual lemah · 1,5%–3%+ sehat.',
  },
  {
    term: 'CPC',
    meaning: 'Cost Per Click — biaya rata-rata untuk 1 kali klik iklan.',
    benchmark: 'Makin kecil makin hemat; CPC mahal + CTR rendah → perbaiki visual/hook.',
  },
  {
    term: 'Engagement (%)',
    meaning: 'Persentase interaksi (like, komentar, share, save, klik) dibanding total tayangan.',
    benchmark: 'Mengukur apakah pesan iklan relevan dengan target audiens.',
  },
  {
    term: 'Conv. Rate (%)',
    meaning: 'Conversion Rate (CVR) — persentase klik yang benar-benar jadi aksi utama (beli, form, WA).',
    benchmark: 'CTR tinggi tapi CVR <1,5% → masalah di landing page, harga, atau alur checkout.',
  },
  {
    term: 'ROAS (x)',
    meaning: 'Return on Ad Spend — kelipatan omzet dibanding biaya iklan (Omzet ÷ Ad Spend).',
    benchmark: '<1x rugi iklan · 2x–3x+ umumnya mulai sehat (tergantung margin).',
  },
  {
    term: 'Frekuensi',
    meaning: 'Rata-rata berapa kali 1 orang yang sama melihat iklan tersebut.',
    benchmark: '>3,0–3,5 disertai penurunan CTR menandakan audiens jenuh (ganti materi iklan).',
  },
];

const ORGANIC_METRICS_GLOSSARY = [
  {
    term: 'Total Views',
    meaning: 'Total jumlah penayangan konten organik (Reels, TikTok, Shorts, Carousel).',
    benchmark: 'Pantau bersama Non-Follower Reach untuk melihat daya jangkau baru.',
  },
  {
    term: '3s Hold Rate (%)',
    meaning: 'Persentase penonton yang bertahan melewati 3 detik pertama tanpa swipe.',
    benchmark: '<55% ditandai merah (Perlu Re-Hook) · ≥60% hook pembuka kuat.',
  },
  {
    term: 'Avg Watch (%)',
    meaning: 'Rata-rata persentase durasi video yang ditonton audiens hingga selesai.',
    benchmark: 'Hold Rate tinggi tapi Avg Watch <35% → isi tengah terlalu panjang/lambat.',
  },
  {
    term: 'Non-Follower Reach (%)',
    meaning: 'Persentase penonton yang berasal dari audiens baru (bukan pengikut akun).',
    benchmark: '>40%–50% menandakan algoritma aktif mendorong konten ke audiens baru.',
  },
  {
    term: 'DM Shares / 1K Views',
    meaning: 'Rata-rata berapa kali konten dibagikan lewat DM per 1.000 penayangan.',
    benchmark: 'Sinyal viralitas terkuat; 5–10+ per 1K views berpeluang naik jangkauan.',
  },
  {
    term: 'Saves & Save Rate (%)',
    meaning: 'Jumlah & persentase penonton yang menyimpan konten (Saves ÷ Views).',
    benchmark: 'Save Rate >1%–2% menunjukkan konten edukatif dan bernilai tinggi.',
  },
  {
    term: 'Profile → Follow Conv.',
    meaning: 'Persentase pengunjung profil yang akhirnya menekan tombol Follow.',
    benchmark: 'Profile Visits tinggi tapi konversi <8%–10% → rapikan Bio, Highlight, & Grid.',
  },
];

const AUDIT_READING_STEPS = [
  {
    code: '01',
    title: 'Overall Health & Ringkasan',
    desc: 'Status cepat apakah performa sehat, perlu optimasi ringan, atau butuh perbaikan segera.',
  },
  {
    code: '02',
    title: 'Severity High (Bottleneck)',
    desc: 'Prioritaskan baris berwarna merah (High) di tabel diagnosis karena itulah titik kebocoran terbesar.',
  },
  {
    code: '03',
    title: 'Variant A vs Variant B',
    desc: 'Bandingkan materi lama (Kontrol A) dengan usulan uji tanding (Challenger B) berdasarkan KPI utamanya.',
  },
  {
    code: '04',
    title: 'Closed-Loop 1 Klik & PDF',
    desc: 'Ubah hasil audit jadi Iklan Challenger / 3 Script Re-Hook, lalu cetak ke Laporan PDF Klien A4.',
  },
];

const MAKE_MULTI_PAGE_CHECKLIST = [
  {
    code: '01',
    title: '1 Facebook Page = 1 Akun IG',
    desc: 'Pastikan akun Instagram klien bertipe Business atau Creator dan sudah terhubung (Linked) ke Facebook Page milik klien tersebut.',
  },
  {
    code: '02',
    title: 'Centang Page & IG di Pop-Up Meta',
    desc: 'Saat klik Add atau Reauthorize di Make.com, wajib centang keduanya: Facebook Page klien DAN akun Instagram klien agar tidak error.',
  },
  {
    code: '03',
    title: 'Filter brandName & 3 Cabang Per Akun',
    desc: 'Samakan nilai filter 2. brandName (atau 1. brandName) di Router dengan Nama Brand di Brand Brain. Pisahkan 3 cabang per akun: Foto Tunggal, Carousel, dan Reels, lalu klik Clone untuk akun lain.',
  },
];

const DAILY_PRODUCTION_PLAYBOOK: Array<{
  badge: string;
  title: string;
  accent: 'navy' | 'purple' | 'teal' | 'orange';
  summary: string;
  steps: string[];
  tip: string;
}> = [
  {
    badge: '01 · Pusat Kendali',
    title: 'Panel "Fokus Hari Ini" (Daily Command Center)',
    accent: 'navy',
    summary:
      'Ringkasan eksekutif di bagian paling atas Content Queue agar Anda langsung tahu pekerjaan prioritas hari ini tanpa perlu menyaring tabel manual.',
    steps: [
      'Ganti cakupan antara "Semua Brand" (pantau seluruh klien agensi sekaligus) atau "Brand Aktif" saja, dan lipat/buka panel kapan pun.',
      'Pantau 4 kartu indikator utama: Jadwal Hari Ini (klik untuk langsung menyaring tabel ke hari ini), Perlu Visual (jadwal hari ini s.d. 3 hari ke depan yang belum punya media), Siap Upload HP (visual selesai & siap tayang), dan IG Story Hari Ini.',
      'Jika ada brand yang belum punya rencana IG Story hari ini, klik nama brand di baris pengingat untuk langsung membuka Generator Story Harian AI dengan brand tersebut sudah terpilih otomatis.',
      'Eksekusi langsung 5 tugas teratas lewat tombol pintas Visual, QR HP, atau tanda Published dari satu layar.',
    ],
    tip: 'Buka tab Content Queue setiap pagi dan cek baris pengingat IG Story agar semua akun klien tetap aktif harian.',
  },
  {
    badge: '02 · Visual Otomatis',
    title: 'Story Harian AI (9:16) & AI Auto-Match Foto Google Drive',
    accent: 'purple',
    summary:
      'Buat paket IG Story 3–5 frame siap pakai lalu pasangkan foto terbaik dari Google Drive ke seluruh slide Carousel atau Story hanya dengan 1 klik.',
    steps: [
      'Klik "Story Harian AI" di Content Queue, pilih brand & 1 dari 6 tema (Kejutan Harian AI, Polling/Versus, Kuis Mitos vs Fakta, Diary BTS, Teaser + Link, atau Q&A), lalu simpan langsung ke Visual Studio.',
      'Di Visual Studio (mode Carousel atau IG Story 9:16), klik tombol ungu "AI Auto-Match Drive" tepat di samping tombol Pustaka Foto.',
      'Saat pertama kali dipakai di sesi browser, login Google Drive sekali — sistem otomatis mencari folder aset milik brand aktif (termasuk subfolder di dalamnya).',
      'AI membaca konteks teks tiap slide lalu memasangkan foto unik ke masing-masing slide, termasuk otomatis memilih 2 foto berbeda untuk layout ganda (Story Versus, Before-After, & Torn Paper).',
    ],
    tip: 'Beri nama file atau subfolder Google Drive yang deskriptif (mis. "BTS_Workshop", "Produk_Utama") agar hasil pencocokan AI makin presisi.',
  },
  {
    badge: '03 · Laptop ke HP',
    title: 'Paket Upload HP via QR Code (Mobile Handoff)',
    accent: 'teal',
    summary:
      'Kirim semua slide visual, caption bersih, dan teks stiker IG Story dari laptop ke HP dalam hitungan detik tanpa perlu kirim file manual lewat chat.',
    steps: [
      'Klik tombol "Buka di HP (QR)" dari panel Fokus Hari Ini, Editor Content Queue, atau footer Visual Studio. Jika masih ada slide yang belum tersimpan ke Cloud, klik tombol sinkronkan 1 klik di dalam modal.',
      'Scan QR Code memakai kamera HP (atau klik Unduh Paket .ZIP jika ingin arsip gambar + file 00_caption_dan_stiker.txt di laptop).',
      'Di layar khusus HP, tap "Bagikan / Simpan Semua ke Galeri" (atau unduh per frame) lalu tap Salin pada kartu Stiker IG Asli (Polling, Quiz, Question Box, Link) dan Caption.',
      'Setelah selesai posting di aplikasi Instagram dengan stiker & musik asli, tap "Tandai Sudah Published" di bawah layar HP — status di laptop & seluruh tim langsung ikut ter-update real-time.',
    ],
    tip: 'Untuk IG Story, upload manual via QR HP jauh lebih efektif dibanding auto-publish API karena Anda bisa memasang stiker interaktif (Poll/Quiz/Link) dan musik tren asli Instagram.',
  },
  {
    badge: '04 · Riset & Radar',
    title: 'Radar Algoritma, Kompetitor & Suara Audiens (Closed-Loop)',
    accent: 'orange',
    summary:
      'Pusat riset live berbasis pencarian web real-time untuk memantau perubahan algoritma media sosial, menemukan celah konten kompetitor, dan menggali pertanyaan asli audiens Indonesia — lalu menyalurkan aturan algoritma aktif otomatis ke semua agen AI.',
    steps: [
      'Buka tab "Riset & Radar" lalu jalankan "Radar Algoritma" pada Instagram, TikTok, YouTube Shorts, LinkedIn, atau Threads. Setiap temuan otomatis dipisah menjadi Resmi Platform, Observasi Kreator, atau Mitos Lama.',
      'Klik "Aktifkan Jadi Aturan AI" pada strategi yang cocok (atau tambah aturan manual). Aturan aktif otomatis ikut terbaca di latar belakang saat Anda membuat Campaign, Copywriter, Kalender 30 Hari, Story Harian AI, Rapikan Caption IG, dan Audit Guardrail.',
      'Gunakan "Kompetitor & Celah" untuk memindai pola kompetitor dari Brand Brain dan melahirkan 5–6 sudut konten yang belum digarap lawan — klik 1 tombol untuk mengirimnya ke Content Queue.',
      'Gunakan "Tren & Suara Audiens" untuk menangkap pertanyaan, keluhan, dan frasa asli audiens Indonesia, lalu ubah langsung menjadi draf Feed, Carousel, Reels, atau IG Story Q&A 9:16 di Content Queue.',
    ],
    tip: 'Cukup lakukan scan Radar Algoritma 1–2 minggu sekali; jika suatu saat ingin membuat konten tanpa panduan algoritma, cukup nonaktifkan toggle utama di panel kanan tanpa menghapus daftar aturan Anda.',
  },
];

export function GuideView({
  onNavigate,
  isSuperAdmin = false,
  billingConfig,
  onInsertMarketeamSaasSeries,
  existingSaasSeriesCount = 0,
}: GuideViewProps) {
  const [activeGuideTab, setActiveGuideTab] = useState<'marketeam' | 'ecosystem' | 'hermes'>(
    'marketeam'
  );
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportingPitchFormat, setExportingPitchFormat] = useState<'pptx' | 'pdf' | null>(null);
  const [copiedPitchLink, setCopiedPitchLink] = useState(false);
  const [insertingSaasSeries, setInsertingSaasSeries] = useState(false);
  const [saasSeriesFeedback, setSaasSeriesFeedback] = useState<string | null>(null);
  const [lastDownloadedPdf, setLastDownloadedPdf] = useState<string | null>(null);
  const showHermesTab = isSuperAdmin && activeGuideTab === 'hermes';
  const showEcosystemTab = activeGuideTab === 'ecosystem';

  async function handleDownloadGuidePdf() {
    if (exportingPdf) return;
    setExportingPdf(true);
    setLastDownloadedPdf(null);
    try {
      const { exportGuideToPdf } = await import('../lib/guidePdfExporter');
      const scope = showHermesTab ? 'hermes' : showEcosystemTab ? 'ecosystem' : 'complete';
      const filename = await exportGuideToPdf({ scope, isSuperAdmin });
      setLastDownloadedPdf(filename);
      window.setTimeout(() => setLastDownloadedPdf(null), 5000);
    } catch (err) {
      console.error('Gagal mengekspor Buku Panduan PDF:', err);
    } finally {
      setExportingPdf(false);
    }
  }

  async function handleDownloadSaasPitchDeck(format: 'pptx' | 'pdf') {
    if (exportingPitchFormat) return;
    setExportingPitchFormat(format);
    setLastDownloadedPdf(null);
    try {
      const mod = await import('../lib/marketeamSaasPitchDeckExporter');
      const appUrl =
        typeof window !== 'undefined' && window.location.origin.startsWith('http')
          ? window.location.origin
          : 'https://obeemarketeamai.vercel.app';
      const filename =
        format === 'pptx'
          ? await mod.exportMarketeamSaasPitchDeckPptx({ billingConfig, appUrl })
          : await mod.exportMarketeamSaasPitchDeckPdf({ billingConfig, appUrl });
      setLastDownloadedPdf(filename);
      window.setTimeout(() => setLastDownloadedPdf(null), 6000);
    } catch (err) {
      console.error('Gagal mengekspor SaaS Commercial Pitch Deck:', err);
    } finally {
      setExportingPitchFormat(null);
    }
  }

  async function handleCopyPitchDeckDirectLink() {
    const publicBase =
      typeof window !== 'undefined' &&
      window.location.origin.startsWith('http') &&
      !window.location.hostname.includes('localhost') &&
      !window.location.hostname.includes('127.0.0.1') &&
      !window.location.hostname.includes('.run.app')
        ? window.location.origin
        : 'https://obeemarketeamai.vercel.app';
    const directUrl = `${publicBase.replace(/\/+$/, '')}/api/download-pitch-deck`;
    try {
      await navigator.clipboard.writeText(directUrl);
      setCopiedPitchLink(true);
      window.setTimeout(() => setCopiedPitchLink(false), 3000);
    } catch {
      window.prompt('Salin link Direct Download Pitch Deck (.PDF):', directUrl);
    }
  }

  async function handleInsertSaasSeries() {
    if (!onInsertMarketeamSaasSeries || insertingSaasSeries) return;
    setInsertingSaasSeries(true);
    setSaasSeriesFeedback(null);
    try {
      const result = await onInsertMarketeamSaasSeries();
      if (!result.blocked) {
        setSaasSeriesFeedback(
          result.added > 0
            ? `${result.added} episode berhasil masuk ke Content Queue ${result.brandName}${result.skipped > 0 ? ` (${result.skipped} episode sebelumnya tetap aman)` : ''}.`
            : `Seluruh 10 episode sudah tersedia di Content Queue ${result.brandName}.`
        );
      }
    } catch (err) {
      console.error('Gagal memasukkan Seri Konten MARKETEAM SaaS ke Queue:', err);
    } finally {
      setInsertingSaasSeries(false);
    }
  }

  return (
    <div className="w-full space-y-6">
      {/* Main Ecosystem Navy-Header Feature Card */}
      <section className="bg-white border border-[#E6DFD5] rounded-2xl overflow-hidden shadow-[0_2px_12px_rgba(22,42,71,0.05)]">
        <div className="bg-[#162A47] px-6 py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              {showHermesTab
                ? 'Panduan Setting & Cara Pakai Hermes Agent'
                : showEcosystemTab
                  ? 'Panduan Ekosistem 5 Aplikasi Terhubung'
                  : 'Panduan Cara Kerja Marketeam'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              {showHermesTab
                ? 'Panduan khusus Super Admin: langkah setting lengkap dari nol (Telegram, Vercel, WSL2 Ubuntu, Hermes Gratis Rp 0), perintah harian, katalog chat Telegram 2 arah, troubleshooting cepat, & roadmap agensi.'
                : showEcosystemTab
                  ? 'Cara kerja terhubung end-to-end antara obee Business Machine (ide produk & iklan) → MARKETEAM (Brand Brain, Content Queue, QC & jadwal) → 3 Studio Video (KineticFlow, obeeMotion & CutFlow).'
                  : 'Alur kerja lengkap dari Brand Brain, Riset & Radar, Fokus Hari Ini, Kalender 30 Hari, Story Harian AI (9:16), Carousel + Review QC (Gemini & Meta AI), AI Auto-Match Drive, Upload HP via QR, Teleprompter, Webhook Auto-Publish, hingga Ekosistem 3 Studio Video.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0 self-start lg:self-center">
            <button
              type="button"
              disabled={exportingPdf}
              onClick={handleDownloadGuidePdf}
              title="Unduh buku panduan rapi siap cetak dalam format PDF A4"
              className="inline-flex items-center gap-2 h-9 px-4 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] border border-[#2DD4BF]/35 rounded-lg transition-colors whitespace-nowrap disabled:opacity-60 cursor-pointer"
            >
              {exportingPdf ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FileDown className="w-3.5 h-3.5 text-[#99F6E4]" />
              )}
              <span>
                {exportingPdf
                  ? 'Menyusun PDF...'
                  : showHermesTab
                    ? 'Unduh Panduan Hermes (.PDF)'
                    : showEcosystemTab
                      ? 'Unduh Panduan Ekosistem (.PDF)'
                      : 'Unduh Buku Panduan (.PDF)'}
              </span>
            </button>
            <button
              type="button"
              onClick={() =>
                onNavigate(showHermesTab || showEcosystemTab ? 'queue' : 'campaign')
              }
              className="inline-flex items-center gap-2 h-9 px-4 text-xs font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg transition-colors whitespace-nowrap"
            >
              <span>
                {showHermesTab
                  ? 'Buka Content Queue & Agency Hub'
                  : showEcosystemTab
                    ? 'Buka Content Queue'
                    : 'Mulai Buat Kampanye'}
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {lastDownloadedPdf && (
          <div className="px-6 py-2.5 bg-[#EEF7F4] border-b border-[#B6DDD2] flex items-center gap-2 text-xs font-medium text-[#14634F]">
            <CheckCircle2 className="w-4 h-4 text-[#1A7A62] shrink-0" aria-hidden="true" />
            <span>
              Dokumen berhasil diunduh:{' '}
              <strong className="font-mono">{lastDownloadedPdf}</strong>
            </span>
          </div>
        )}

        {/* Sub-Tab Switcher: Panduan Utama, Ekosistem 5 Aplikasi, & Hermes (Super Admin) */}
        <div className="px-6 pt-4 bg-[#FAF6F0] border-b border-[#E6DFD5] flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveGuideTab('marketeam')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-t-xl border-x border-t transition-colors ${
              activeGuideTab === 'marketeam'
                ? 'bg-white text-[#162A47] border-[#E6DFD5] -mb-px'
                : 'bg-transparent text-[#64748B] border-transparent hover:text-[#162A47]'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Buku Panduan Marketeam</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveGuideTab('ecosystem')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-t-xl border-x border-t transition-colors ${
              activeGuideTab === 'ecosystem'
                ? 'bg-white text-[#0F766E] border-[#E6DFD5] -mb-px'
                : 'bg-transparent text-[#64748B] border-transparent hover:text-[#0F766E]'
            }`}
          >
            <Layers className="w-3.5 h-3.5 text-[#0F766E]" />
            <span>Ekosistem: Business Machine → Marketeam → 3 Studio Video</span>
          </button>
          {isSuperAdmin && (
            <button
              type="button"
              onClick={() => setActiveGuideTab('hermes')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-t-xl border-x border-t transition-colors ${
                activeGuideTab === 'hermes'
                  ? 'bg-white text-[#14634F] border-[#E6DFD5] -mb-px'
                  : 'bg-transparent text-[#64748B] border-transparent hover:text-[#14634F]'
              }`}
            >
              <Bot className="w-3.5 h-3.5 text-[#1A7A62]" />
              <span>Panduan Setting &amp; Cara Pakai Hermes</span>
              <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#EEF7F4] text-[#14634F] border border-[#B6DDD2]">
                Super Admin
              </span>
            </button>
          )}
        </div>

        <div className="p-6 space-y-8">
          {showHermesTab ? (
            <HermesGuideSection onNavigate={onNavigate} />
          ) : showEcosystemTab ? (
            <EcosystemGuideSection onNavigate={onNavigate} />
          ) : (
            <>
              {/* Commercial SaaS Pitch Deck & 10-Episode Launch Series Executive Strip */}
              <div className="bg-[#FAF6F0] border border-[#DDD4C7] rounded-xl p-5 space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#1A7A62]">
                      <Presentation className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Dokumen Penawaran Resmi</span>
                      <span aria-hidden="true" className="text-[#CBD5E1]">
                        ·
                      </span>
                      <span className="text-[#64748B]">14 Slide (11 + 3 Lampiran)</span>
                      <span aria-hidden="true" className="text-[#CBD5E1]">
                        ·
                      </span>
                      <span className="text-[#64748B]">Harga Live Billing</span>
                    </div>
                    <h2 className="text-base font-bold text-[#162A47]">
                      MARKETEAM SaaS Commercial Pitch Deck (.PPTX &amp; .PDF)
                    </h2>
                    <p className="text-xs text-[#475569] leading-relaxed max-w-3xl">
                      Presentasi siap kirim (link download ManyChat tetap sama) mencakup masalah pasar, 9 modul inti, fitur baru Closed-Loop AI (A/B Hook &amp; Log KPI), Auto-Publish IG + TikTok, 29 Layout Visual HD, ekosistem 5 aplikasi, perbandingan biaya, skema paket live, hingga jalur B2C, Agensi &amp; B2B.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={exportingPitchFormat !== null}
                      onClick={() => void handleDownloadSaasPitchDeck('pptx')}
                      aria-label="Unduh MARKETEAM SaaS Commercial Pitch Deck format PowerPoint PPTX"
                      className="inline-flex items-center justify-center gap-2 h-10 px-4 text-xs font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg transition-colors whitespace-nowrap disabled:opacity-60 cursor-pointer"
                    >
                      {exportingPitchFormat === 'pptx' ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Presentation className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>
                        {exportingPitchFormat === 'pptx'
                          ? 'Menyusun .PPTX...'
                          : 'Unduh Pitch Deck (.PPTX)'}
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={exportingPitchFormat !== null}
                      onClick={() => void handleDownloadSaasPitchDeck('pdf')}
                      aria-label="Unduh MARKETEAM SaaS Commercial Pitch Deck format PDF 16:9"
                      className="inline-flex items-center justify-center gap-2 h-10 px-4 text-xs font-semibold text-[#162A47] bg-white hover:bg-[#F2EAE0] border border-[#162A47]/25 rounded-lg transition-colors whitespace-nowrap disabled:opacity-60 cursor-pointer"
                    >
                      {exportingPitchFormat === 'pdf' ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <FileDown className="w-3.5 h-3.5 text-[#1A7A62]" aria-hidden="true" />
                      )}
                      <span>
                        {exportingPitchFormat === 'pdf'
                          ? 'Menyusun .PDF...'
                          : 'Unduh Pitch Deck (.PDF)'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleCopyPitchDeckDirectLink()}
                      aria-label="Salin link direct download Pitch Deck PDF untuk ManyChat dan Bio"
                      className="inline-flex items-center justify-center gap-2 h-10 px-3.5 text-xs font-semibold text-[#1A7A62] bg-white hover:bg-[#EEF7F4] border border-[#1A7A62]/35 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {copiedPitchLink ? (
                        <Check className="w-3.5 h-3.5 text-[#1A7A62]" aria-hidden="true" />
                      ) : (
                        <Link2 className="w-3.5 h-3.5 text-[#1A7A62]" aria-hidden="true" />
                      )}
                      <span>
                        {copiedPitchLink ? 'Link Disalin!' : 'Salin Link Auto-Download'}
                      </span>
                    </button>
                  </div>
                </div>

                {onInsertMarketeamSaasSeries && (
                  <div className="pt-4 border-t border-[#E6DFD5] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#162A47]">
                        <Clapperboard className="w-3.5 h-3.5 text-[#E87D1E] shrink-0" aria-hidden="true" />
                        <span>Seri Konten Edukasi &amp; Konversi SaaS</span>
                        <span aria-hidden="true" className="text-[#CBD5E1]">
                          ·
                        </span>
                        <span className="text-[#64748B]">5 Reels 9:16 + 5 Carousel 4:5 (7 Slide)</span>
                        <span aria-hidden="true" className="text-[#CBD5E1]">
                          ·
                        </span>
                        <span className="text-[#1A7A62] font-semibold">
                          {existingSaasSeriesCount >= 10
                            ? '10/10 sudah di Queue'
                            : existingSaasSeriesCount > 0
                              ? `${existingSaasSeriesCount}/10 sudah di Queue`
                              : 'Siap masuk Content Queue @lalumahendra'}
                        </span>
                      </div>
                      <p className="text-xs text-[#475569] leading-relaxed max-w-3xl">
                        10 episode bergantian Reels &amp; Carousel berbasis problem-first hook untuk <strong>@lalumahendra</strong> berkolaborasi dengan <strong>@obeecreatives</strong> &amp; <strong>@obeeacademy</strong> — lengkap dengan naskah Teleprompter, visual cover &amp; 7 slide Carousel, collaborator IG, keyword ManyChat, dan harga paket live. Aman: tidak menimpa antrean konten yang sudah ada.
                      </p>
                      {saasSeriesFeedback && (
                        <p className="text-xs font-medium text-[#14634F] pt-0.5">
                          {saasSeriesFeedback}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={insertingSaasSeries}
                        onClick={() => void handleInsertSaasSeries()}
                        aria-label="Masukkan 10 seri konten Reels dan Carousel MARKETEAM SaaS ke Content Queue Lalu Mahendra"
                        className="inline-flex items-center justify-center gap-2 h-10 px-4 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg transition-colors whitespace-nowrap disabled:opacity-60 cursor-pointer"
                      >
                        {insertingSaasSeries ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <Clapperboard className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>
                          {insertingSaasSeries
                            ? 'Memasukkan ke Queue...'
                            : existingSaasSeriesCount >= 10
                              ? 'Sinkronkan 10 Seri di Queue'
                              : existingSaasSeriesCount > 0
                                ? `Lengkapi ${10 - existingSaasSeriesCount} Episode ke Queue`
                                : 'Masukkan 10 Seri ke Queue (@lalumahendra)'}
                        </span>
                      </button>
                      {(existingSaasSeriesCount > 0 || saasSeriesFeedback) && (
                        <button
                          type="button"
                          onClick={() => onNavigate('queue')}
                          aria-label="Buka Content Queue untuk melihat seri konten MARKETEAM SaaS"
                          className="inline-flex items-center justify-center gap-1.5 h-10 px-3.5 text-xs font-semibold text-[#162A47] bg-white hover:bg-[#F2EAE0] border border-[#162A47]/25 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <span>Buka Content Queue</span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>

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

          {/* Daily Production Playbook: Fokus Hari Ini, Story AI, AI Auto-Match Drive & Mobile Handoff QR */}
          <div className="pt-6 border-t border-[#E6DFD5] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#162A47]">
                  Panduan Produksi &amp; Riset Cepat: Fokus Hari Ini · Auto-Match Drive · Upload HP (QR) · Riset &amp; Radar
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Empat alur kerja praktis untuk mempercepat rutinitas riset algoritma, pantauan jadwal harian, pemasangan foto Google Drive otomatis, hingga kirim paket upload ke HP.
                </p>
              </div>
              <div className="flex items-center gap-3 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => onNavigate('research')}
                  className="text-xs font-semibold text-[#D26D14] hover:underline whitespace-nowrap"
                >
                  Buka Riset &amp; Radar →
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('queue')}
                  className="text-xs font-semibold text-[#6D28D9] hover:underline whitespace-nowrap"
                >
                  Buka Content Queue →
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {DAILY_PRODUCTION_PLAYBOOK.map((guide) => {
                const borderClass =
                  guide.accent === 'purple'
                    ? 'border-[#6D28D9]/40'
                    : guide.accent === 'teal'
                      ? 'border-[#1A7A62]/45'
                      : guide.accent === 'orange'
                        ? 'border-[#E87D1E]/55'
                        : 'border-[#162A47]/35';
                const barClass =
                  guide.accent === 'purple'
                    ? 'bg-[#6D28D9]'
                    : guide.accent === 'teal'
                      ? 'bg-[#1A7A62]'
                      : guide.accent === 'orange'
                        ? 'bg-[#E87D1E]'
                        : 'bg-[#162A47]';
                const badgeTextClass =
                  guide.accent === 'purple'
                    ? 'text-[#6D28D9]'
                    : guide.accent === 'teal'
                      ? 'text-[#1A7A62]'
                      : guide.accent === 'orange'
                        ? 'text-[#D26D14]'
                        : 'text-[#162A47]';

                return (
                  <div
                    key={guide.badge}
                    className={`bg-white border ${borderClass} rounded-xl p-5 flex flex-col justify-between gap-4`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          aria-hidden="true"
                          className={`block w-8 h-1.5 rounded-full ${barClass}`}
                        />
                        <span className={`font-mono text-xs font-semibold ${badgeTextClass}`}>
                          {guide.badge}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-[#162A47] leading-snug">
                        {guide.title}
                      </h3>
                      <p className="text-xs text-[#475569] leading-relaxed">{guide.summary}</p>
                      <ol className="space-y-1.5 text-xs text-[#162A47] list-decimal pl-4 pt-1">
                        {guide.steps.map((step, idx) => (
                          <li key={idx} className="leading-relaxed">
                            {step}
                          </li>
                        ))}
                      </ol>
                    </div>
                    <div className="p-3 bg-[#FAF6F0] border border-[#E6DFD5] rounded-lg text-[11px] text-[#334155] leading-relaxed">
                      <strong className="text-[#162A47]">Tips Praktis:</strong> {guide.tip}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Make.com Multi-Client & Different Facebook Page Guide */}
          <div className="pt-6 border-t border-[#E6DFD5] space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#162A47]">
                  Panduan Webhook Make.com Multi-Klien (Facebook Page Berbeda)
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Cara menghubungkan banyak akun Instagram klien yang berada pada Facebook Page berbeda — tetap rapi cukup dengan 1 Scenario &amp; 1 Webhook URL, atau dipisah per klien bila diperlukan.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('queue')}
                className="text-xs font-semibold text-[#1A7A62] hover:underline self-start sm:self-auto whitespace-nowrap"
              >
                Buka Webhook Auto-Publish →
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Scenario 1 */}
              <div className="bg-white border border-[#1A7A62]/45 rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span aria-hidden="true" className="block w-8 h-1.5 rounded-full bg-[#1A7A62]" />
                  <span className="font-mono text-xs font-semibold text-[#1A7A62]">
                    Skenario 01 · Paling Disarankan
                  </span>
                </div>
                <h3 className="text-sm font-bold text-[#162A47] leading-snug">
                  Facebook Page Berbeda, tapi Akun FB-mu Admin di Semua Page Klien
                </h3>
                <p className="text-xs text-[#475569] leading-relaxed">
                  Kamu cukup memakai <strong>1 Scenario, 1 Webhook URL, dan 1 Connection Facebook</strong> yang sama untuk seluruh klien.
                </p>
                <ol className="space-y-2 text-xs text-[#162A47] list-decimal pl-4">
                  <li className="leading-relaxed">
                    Pastikan akun Instagram klien bertipe <strong>Business / Creator</strong> dan sudah terhubung (<em>Linked</em>) ke Facebook Page klien tersebut.
                  </li>
                  <li className="leading-relaxed">
                    Di <strong>Router</strong> Make.com, tambahkan 3 cabang per klien (Foto Tunggal, Carousel, dan Reels) dengan filter{' '}
                    <code className="font-mono text-[11px] bg-[#FAF6F0] px-1.5 py-0.5 rounded border border-[#E6DFD5]">
                      2. brandName
                    </code>{' '}
                    sama persis dengan Nama Brand di Brand Brain (lihat rincian lengkap 3 cabang di bawah).
                  </li>
                  <li className="leading-relaxed">
                    Buka modul <strong>Instagram for Business (Facebook login)</strong> di cabang klien itu → pakai <strong>Connection</strong> Facebook utamamu → lalu di dropdown <strong>Page</strong> pilih <strong>Facebook Page milik klien</strong> tersebut.
                  </li>
                  <li className="leading-relaxed">
                    <strong>Jika Page klien baru belum muncul di dropdown:</strong> buka menu{' '}
                    <strong>Connections</strong> di sidebar kiri Make.com → klik <strong>Reauthorize</strong> pada koneksi Facebook-mu → di pop-up Meta klik <strong>Edit previous settings</strong> → centang Facebook Page &amp; akun IG klien baru → simpan → lalu klik ikon refresh di sebelah kolom <strong>Page</strong>.
                  </li>
                </ol>
              </div>

              {/* Scenario 2 */}
              <div className="bg-white border border-[#E87D1E]/55 rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span aria-hidden="true" className="block w-8 h-1.5 rounded-full bg-[#E87D1E]" />
                  <span className="font-mono text-xs font-semibold text-[#D26D14]">
                    Skenario 02 · Akun Login Terpisah
                  </span>
                </div>
                <h3 className="text-sm font-bold text-[#162A47] leading-snug">
                  Facebook Page Klien Ada di Akun Facebook Login yang Berbeda
                </h3>
                <p className="text-xs text-[#475569] leading-relaxed">
                  Jika kamu mengelola Page klien dengan akun FB berbeda, atau klien memegang akunnya sendiri, pilih salah satu dari 2 cara berikut:
                </p>
                <div className="space-y-3 pt-1">
                  <div className="p-3.5 bg-[#FAF6F0] border border-[#E6DFD5] rounded-lg space-y-1">
                    <div className="text-xs font-bold text-[#162A47]">
                      Opsi A — Tetap 1 Scenario &amp; 1 Webhook (Multi-Connection)
                    </div>
                    <p className="text-xs text-[#334155] leading-relaxed">
                      Di modul <strong>Instagram for Business (Facebook login)</strong> khusus cabang klien tersebut, klik tombol <strong>Add</strong> di kolom <strong>Connection</strong> → login dengan akun Facebook pengelola Page klien → beri nama jelas (misal{' '}
                      <code className="font-mono text-[11px] bg-white px-1 py-0.5 rounded border border-[#E6DFD5]">
                        IG Klien B
                      </code>
                      ) → pilih <strong>Page</strong> klien tersebut. Dalam 1 Scenario, tiap cabang Router boleh memakai Connection berbeda.
                    </p>
                  </div>

                  <div className="p-3.5 bg-[#FAF6F0] border border-[#E6DFD5] rounded-lg space-y-1">
                    <div className="text-xs font-bold text-[#162A47]">
                      Opsi B — Pisah Webhook URL Khusus Klien (Akun Make.com Sendiri)
                    </div>
                    <p className="text-xs text-[#334155] leading-relaxed">
                      Buat Scenario terpisah di akun Make.com klien, lalu di Marketeam buka{' '}
                      <strong>Content Queue → Webhook Auto-Publish → Override Khusus Brand</strong> untuk klien itu dan tempel Webhook URL miliknya. Konten klien tersebut otomatis terkirim ke Webhook khusus tanpa mengganggu klien lain.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Complete 3-Branch Make.com Setup Reference (Foto Tunggal, Carousel Multi-Slide, Reels) */}
            <div className="bg-[#FAF6F0]/75 border border-[#E6DFD5] rounded-xl p-5 space-y-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#162A47]">
                    Panduan Lengkap 3 Cabang Instagram per Akun di Make.com (Foto · Carousel · Reels)
                  </h3>
                  <span className="font-mono text-[11px] font-semibold text-[#1A7A62]">
                    Webhook #1 → Iterator #2 (1. items[]) → Router
                  </span>
                </div>
                <p className="text-xs text-[#475569] leading-relaxed">
                  <strong>Persiapan 1x di Awal:</strong> Jika field baru belum muncul saat mapping, buka{' '}
                  <strong>Webhook #1 → Detect new values</strong> (hingga muncul kotak biru <em>Listening for data</em>) → klik{' '}
                  <strong>Tes Struktur Reels &amp; TikTok</strong> di tab <em>Webhook Auto-Publish</em> Marketeam → setelah hijau klik{' '}
                  <strong>Save</strong>.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* Branch 1: Single Photo */}
                <div className="bg-white border border-[#162A47]/25 rounded-xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#162A47]">
                      Cabang 1 — Foto Tunggal
                    </span>
                    <span className="font-mono text-[11px] font-semibold text-[#64748B]">
                      Photo Post
                    </span>
                  </div>
                  <div className="text-xs text-[#334155] space-y-1">
                    <div className="font-semibold text-[#162A47]">
                      Modul: Instagram for Business → Create a photo post
                    </div>
                    <div>• <strong>Page:</strong> Pilih akun Instagram target</div>
                    <div>• <strong>Photo URL:</strong> <code className="font-mono text-[11px] bg-[#FAF6F0] px-1 py-0.5 rounded border border-[#E6DFD5]">2. imageUrl</code></div>
                    <div>• <strong>Caption:</strong> <code className="font-mono text-[11px] bg-[#FAF6F0] px-1 py-0.5 rounded border border-[#E6DFD5]">2. body</code></div>
                    <div className="text-[11px] text-[#64748B]">• <em>Opsional User Tags (Advanced):</em> <code className="font-mono">2. userTags</code></div>
                  </div>
                  <div className="pt-2 border-t border-[#E6DFD5] text-xs text-[#334155] space-y-1">
                    <div className="font-semibold text-[#162A47]">Filter (5 syarat AND):</div>
                    <div>1. <code className="font-mono text-[11px]">2. brandName</code> → <em>Equal to (case insensitive)</em> → Nama Brand</div>
                    <div>2. <code className="font-mono text-[11px]">2. channel</code> → <em>Equal to (case insensitive)</em> → <code className="font-mono text-[11px]">Instagram</code></div>
                    <div>3. <code className="font-mono text-[11px]">2. imageUrl</code> → <em>Basic: Exists</em></div>
                    <div>4. <code className="font-mono text-[11px]">2. isVideo</code> → <strong><em>Boolean: Is false</em></strong></div>
                    <div>5. <code className="font-mono text-[11px]">2. isCarousel</code> → <strong><em>Boolean: Is false</em></strong></div>
                  </div>
                </div>

                {/* Branch 2: Carousel Multi-Slide */}
                <div className="bg-white border border-[#E87D1E]/45 rounded-xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#B45309]">
                      Cabang 2 — Carousel Multi-Slide
                    </span>
                    <span className="font-mono text-[11px] font-semibold text-[#D26D14]">
                      Carousel Post
                    </span>
                  </div>
                  <div className="text-xs text-[#334155] space-y-1">
                    <div className="font-semibold text-[#162A47]">
                      Modul: Instagram for Business → Create a Carousel Post
                    </div>
                    <div>• <strong>Page:</strong> Pilih akun Instagram target</div>
                    <div>• <strong>Files:</strong> Nyalakan saklar <strong>Map</strong>, lalu masukkan <code className="font-mono text-[11px] bg-[#FAF6F0] px-1 py-0.5 rounded border border-[#E6DFD5]">2. carouselAttachments[]</code></div>
                    <div>• <strong>Caption:</strong> <code className="font-mono text-[11px] bg-[#FAF6F0] px-1 py-0.5 rounded border border-[#E6DFD5]">2. body</code></div>
                  </div>
                  <div className="pt-2 border-t border-[#E6DFD5] text-xs text-[#334155] space-y-1">
                    <div className="font-semibold text-[#162A47]">Filter (3 syarat AND):</div>
                    <div>1. <code className="font-mono text-[11px]">2. brandName</code> → <em>Equal to (case insensitive)</em> → Nama Brand</div>
                    <div>2. <code className="font-mono text-[11px]">2. channel</code> → <em>Equal to (case insensitive)</em> → <code className="font-mono text-[11px]">Instagram</code></div>
                    <div>3. <code className="font-mono text-[11px]">2. isCarousel</code> → <strong><em>Boolean: Is true</em></strong></div>
                  </div>
                </div>

                {/* Branch 3: Instagram Reels */}
                <div className="bg-white border border-[#1A7A62]/45 rounded-xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#1A7A62]">
                      Cabang 3 — Instagram Reels
                    </span>
                    <span className="font-mono text-[11px] font-semibold text-[#1A7A62]">
                      Reel Post
                    </span>
                  </div>
                  <div className="text-xs text-[#334155] space-y-1">
                    <div className="font-semibold text-[#162A47]">
                      Modul: Instagram for Business → Create a reel post
                    </div>
                    <div>• <strong>Page:</strong> Pilih akun Instagram target</div>
                    <div>• <strong>Video URL:</strong> <code className="font-mono text-[11px] bg-[#FAF6F0] px-1 py-0.5 rounded border border-[#E6DFD5]">2. videoUrl</code></div>
                    <div>• <strong>Caption:</strong> <code className="font-mono text-[11px] bg-[#FAF6F0] px-1 py-0.5 rounded border border-[#E6DFD5]">2. body</code></div>
                    <div>• <strong>Cover Frame:</strong> <strong className="text-[#DF5B42]">KOSONGKAN</strong> · <strong>Share to Feed:</strong> <strong>Yes</strong></div>
                  </div>
                  <div className="pt-2 border-t border-[#E6DFD5] text-xs text-[#334155] space-y-1">
                    <div className="font-semibold text-[#162A47]">Filter (3 syarat AND):</div>
                    <div>1. <code className="font-mono text-[11px]">2. brandName</code> → <em>Equal to (case insensitive)</em> → Nama Brand</div>
                    <div>2. <code className="font-mono text-[11px]">2. publishToInstagramReels</code> → <strong><em>Boolean: Is true</em></strong></div>
                    <div>3. <code className="font-mono text-[11px]">2. videoUrl</code> → <em>Basic: Exists</em></div>
                  </div>
                </div>
              </div>

              <div className="p-3 bg-white border border-[#E6DFD5] rounded-lg text-xs text-[#334155] leading-relaxed">
                <strong className="text-[#162A47]">Tips Cepat Multi-Akun:</strong> Beri label filter yang jelas (mis. <em>Gekrafs - Foto / Carousel / Reels</em>), klik kanan modul → <strong>Clone</strong> untuk akun lain lalu cukup ganti <strong>Page</strong> &amp; <strong>brandName</strong>, gunakan ikon <strong>Auto-align (tongkat sihir)</strong> di toolbar bawah untuk merapikan kanvas, dan selalu klik <strong>Save</strong> sebelum tes kirim.
              </div>
            </div>

            {/* 3-Point Meta & Make.com Quick Checklist */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {MAKE_MULTI_PAGE_CHECKLIST.map((item) => (
                <div
                  key={item.code}
                  className="p-3.5 bg-[#FAF6F0]/80 border border-[#E6DFD5] rounded-xl space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#162A47]">{item.title}</span>
                    <span className="font-mono text-[11px] font-semibold text-[#1A7A62] tabular-nums">
                      {item.code}
                    </span>
                  </div>
                  <p className="text-xs text-[#475569] leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Metrics Glossary & Data Reading Guide (Paid Ads + Organic Post-Publish Lab) */}
          <div className="pt-6 border-t border-[#E6DFD5] space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#162A47]">
                  Kamus Istilah &amp; Cara Membaca Data (Dashboard &amp; Campaign Analyst)
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Panduan cepat membaca angka iklan berbayar (Paid Ads), konten organik (Post-Publish Lab), dan hasil audit AI bersama tim maupun klien.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('analyst')}
                className="text-xs font-semibold text-[#1A7A62] hover:underline self-start sm:self-auto whitespace-nowrap"
              >
                Buka Dashboard &amp; Analyst →
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Paid Ads Glossary Table */}
              <div className="border border-[#E6DFD5] rounded-xl overflow-hidden">
                <div className="px-4 py-2.5 bg-[#162A47] text-white text-xs font-bold flex items-center justify-between gap-2">
                  <span>Mode Iklan &amp; Funnel (Paid Ads)</span>
                  <span className="font-mono text-[11px] text-[#5EEAD4]">Meta &amp; Google Ads</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#FAF6F0] border-b border-[#E6DFD5] text-[#475569]">
                        <th className="py-2 px-3.5 font-semibold whitespace-nowrap">Istilah</th>
                        <th className="py-2 px-3.5 font-semibold">Arti &amp; Cara Membaca</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6DFD5]">
                      {PAID_METRICS_GLOSSARY.map((item) => (
                        <tr key={item.term} className="hover:bg-[#FAF6F0]/60">
                          <td className="py-2.5 px-3.5 font-mono font-bold text-[#162A47] whitespace-nowrap align-top">
                            {item.term}
                          </td>
                          <td className="py-2.5 px-3.5 space-y-0.5 align-top">
                            <div className="text-[#162A47] leading-snug">{item.meaning}</div>
                            <div className="text-[11px] text-[#1A7A62] font-medium leading-snug">
                              Patokan: {item.benchmark}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Organic Creator Post-Publish Lab Glossary Table */}
              <div className="border border-[#E6DFD5] rounded-xl overflow-hidden">
                <div className="px-4 py-2.5 bg-[#1A7A62] text-white text-xs font-bold flex items-center justify-between gap-2">
                  <span>Mode Organik Kreator (Post-Publish Lab)</span>
                  <span className="font-mono text-[11px] text-[#CCFBF1]">Reels, TikTok &amp; Shorts</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#FAF6F0] border-b border-[#E6DFD5] text-[#475569]">
                        <th className="py-2 px-3.5 font-semibold whitespace-nowrap">Istilah</th>
                        <th className="py-2 px-3.5 font-semibold">Arti &amp; Cara Membaca</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6DFD5]">
                      {ORGANIC_METRICS_GLOSSARY.map((item) => (
                        <tr key={item.term} className="hover:bg-[#FAF6F0]/60">
                          <td className="py-2.5 px-3.5 font-mono font-bold text-[#162A47] whitespace-nowrap align-top">
                            {item.term}
                          </td>
                          <td className="py-2.5 px-3.5 space-y-0.5 align-top">
                            <div className="text-[#162A47] leading-snug">{item.meaning}</div>
                            <div className="text-[11px] text-[#D26D14] font-medium leading-snug">
                              Patokan: {item.benchmark}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* 4-Step Audit Reading Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {AUDIT_READING_STEPS.map((item) => (
                <div
                  key={item.code}
                  className="p-3.5 bg-[#FAF6F0]/80 border border-[#E6DFD5] rounded-xl space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#162A47]">{item.title}</span>
                    <span className="font-mono text-[11px] font-semibold text-[#D26D14] tabular-nums">
                      {item.code}
                    </span>
                  </div>
                  <p className="text-xs text-[#475569] leading-relaxed">{item.desc}</p>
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
          {/* Super Admin Shortcut Banner to Dedicated Hermes Guide Tab */}
          {isSuperAdmin && (
            <div className="pt-6 border-t border-[#E6DFD5]">
              <div className="bg-[#162A47] text-white rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold text-[#5EEAD4]">
                    <Bot className="w-3.5 h-3.5" />
                    <span>DOKUMEN KHUSUS SUPER ADMIN · HERMES AGENT × TELEGRAM 2 ARAH</span>
                  </div>
                  <h2 className="text-base font-bold tracking-tight">
                    Panduan Lengkap Setting, Cara Pakai Harian &amp; Troubleshooting Hermes Agent
                  </h2>
                  <p className="text-xs text-slate-300 leading-relaxed max-w-2xl">
                    Tersedia pada tab terpisah di atas — lengkap dengan 6 langkah setting dari nol, 4 perintah harian siap salin, katalog prompt Telegram 2 arah, troubleshooting, &amp; status Roadmap Tahap 01–04.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveGuideTab('hermes');
                    if (typeof window !== 'undefined') {
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                  }}
                  className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-semibold text-[#162A47] bg-[#5EEAD4] hover:bg-[#2DD4BF] rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
                >
                  <span>Buka Panduan Hermes</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}
